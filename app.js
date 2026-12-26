const T = {
 lo:{login:'ເຂົ້າສູ່ລະບົບ',name:'ຊື່',pin:'ລະຫັດ PIN',temperature:'ອຸນຫະພູມ',redox:'Redox Potential',height:'ຄວາມສູງ ແລະ ການແຕກກໍ',flowering:'ວັນອອກດອກ',general:'ຂໍ້ມູນຕິດຕາມທົ່ວໄປ',date:'ວັນທີ',round:'ຄັ້ງທີ່',label:'ປ້າຍກຳກັບ',min:'ນາທີ',problem:'ບັນຫາ',report:'ລາຍງານ',redoxv:'ຄ່າ Redox',soil_temp:'ອຸນຫະພູມດິນ',water:'ລະດັບນ້ຳ (cm)',soil:'ລັກສະນະດິນ',plant:'ຕົ້ນທີ່',hcm:'ຄວາມສູງ (cm)',tiller:'ການແຕກກໍ',percent:'ການອອກດອກ (%)',add:'+ ເພີ່ມຕົວຢ່າງ',remove:'ລົບຕົວຢ່າງ',upload:'ອັບໂຫລດຂໍ້ມູນ',all:'ເລືອກທັງໝົດ',logout:'ອອກຈາກລະບົບ',pending:'ລໍຖ້າອັບໂຫລດ',badLabel:'ກະລຸນາເລືອກປ້າຍກຳກັບຈາກລາຍການ',badNum:'ກະລຸນາກວດຕົວເລກ',pinErr:'PIN ບໍ່ຖືກ',locked:'ລອງຜິດຫຼາຍເກີນໄປ ລໍ 10 ນາທີ',net:'ເຊື່ອມຕໍ່ບໍ່ໄດ້'},
 en:{login:'Log in',name:'Name',pin:'PIN',temperature:'Temperature',redox:'Redox Potential',height:'Height and tillering',flowering:'Flowering date',general:'General monitoring',date:'Date',round:'Round',label:'Plot label',min:'min',problem:'Problem',report:'Report',redoxv:'Redox value',soil_temp:'Soil temperature',water:'Water level (cm)',soil:'Soil condition',plant:'Plant',hcm:'Height (cm)',tiller:'Tillers',percent:'Flowering (%)',add:'+ Add sample',remove:'Remove sample',upload:'Upload data',all:'Select all',logout:'Log out',pending:'Waiting to upload',badLabel:'Choose a plot label from the list',badNum:'Check the numbers',pinErr:'Wrong PIN',locked:'Too many tries. Wait 10 minutes',net:'Cannot connect'}
};
const $ = s => document.querySelector(s), app = $('#app');
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } };
const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let lang = get('lang','lo'), user = get('user', null), view = get('view','menu');
const t = k => T[lang][k] || k;
const today = () => new Date().toLocaleDateString('en-CA');
const uid = () => crypto.randomUUID();
const api = body => fetch(API_URL, { method:'POST', body:JSON.stringify(body) }).then(r => r.json());

// [key, ຊື່, ປະເພດ, ຈຳເປັນ]
const FORMS = {
 temperature: () => [0,10,20,30].map(m => ['temp_'+m+'min', `${t('time')} ${String(m).padStart(2,'0')} ${t('min')}`,'num',1]),
 redox: () => [['redox',t('redoxv'),'num',1],['soil_temp',t('soil_temp'),'num',1],['water_level_cm',t('water'),'num',1],['soil_condition',t('soil'),['ປຽກ','ແຊະ','ຊຸ່ມ','ແຫ້ງ','ແຂງ'],1]],
 height: () => [1,2,3,4,5].flatMap(i => [['h'+i+'_cm',`${t('plant')} ${i} ${t('hcm')}`,'num',1],['tiller'+i,`${t('plant')} ${i} ${t('tiller')}`,'num',1]]),
 flowering: () => [['flowering_percent',t('percent'),'num',1]],
 general: () => [['report',t('report'),'text',1]]
};
const HAS_ROUND = ['temperature','redox','flowering'];

function status() {
  const n = get('queue', []).length;
  $('#status').textContent = (navigator.onLine ? '🟢' : '🔴 Offline') + (n ? ` ${t('pending')}: ${n}` : '');
}
function go(v) { view = v; set('view', v); render(); guard(); scrollTo(0,0); }
function render() {
  $('#lang').checked = lang === 'en'; document.documentElement.lang = lang; status(); navUser();
  $('#back').hidden = !user || view === 'menu';
  if (!user) return login();
  if (FORMS[view]) return form(view);
  (PAGES[view] || PAGES.menu)();
  reveal();
}

async function login() {
  app.innerHTML = '<div class="skel"></div>'.repeat(3);
  let names = get('names', []);
  try { const r = await api({action:'names'}); if (r.ok) set('names', names = r.names); } catch {}
  if (user) return;
  app.innerHTML = `<form class="glass card"><label class="f">${t('name')}<select id="n">${names.map(n => `<option>${esc(n)}</option>`).join('')}</select></label>
    <label class="f">${t('pin')}<input id="p" type="password" inputmode="numeric"></label><button class="neu wide">${t('login')}</button><p id="err"></p></form>`;
  app.firstChild.onsubmit = async e => {
    e.preventDefault();
    try {
      const r = await api({action:'login', name:$('#n').value, pin:$('#p').value});
      if (!r.ok) return $('#err').textContent = t(r.error === 'locked' ? 'locked' : 'pinErr');
      user = {name:r.name, token:r.token}; set('user', user);
      await loadLabels(); render(); flush();
    } catch { $('#err').textContent = t('net'); }
  };
}
async function loadLabels() {
  try { const r = await api({action:'labels', token:user.token}); if (r.ok) set('labels', r.labels); } catch {}
}

function form(type) {
  const key = `draft_${user.name}_${type}`, labels = get('labels', []);
  const draft = get(key, {date: today(), round: '1', items: [{}]});
  const save = () => set(key, draft);
  const field = ([k, name, kind, req], it, i) => {
    const a = `data-i="${i}" data-k="${k}" ${req ? 'required' : ''}`, v = esc(it[k]);
    const input = Array.isArray(kind) ? `<select ${a}><option value=""></option>${kind.map(o => `<option ${o === it[k] ? 'selected' : ''}>${o}</option>`).join('')}</select>`
      : kind === 'text' ? `<textarea ${a} rows="3">${v}</textarea>`
      : `<input ${a} ${k === 'redox' ? 'type="text"' : 'type="number" step="any" inputmode="decimal"'} value="${v}">`;
    return `<label class="f"><span class="${req ? 'req' : ''}">${name}</span>${input}</label>`;
  };
  const draw = () => {
    const picker = it => type === 'general'
      ? `<p class="req">${t('label')}</p><label><input type="checkbox" id="all"> ${t('all')}</label><div class="chips">${labels.map(l => `<label><input type="checkbox" class="pl" value="${esc(l)}" ${(it.picked || []).includes(l) ? 'checked' : ''}> ${esc(l)}</label>`).join('')}</div>` : '';
    app.innerHTML = `<h2>${t(type)}</h2><form>
      <div class="glass card"><label class="f">${t('date')}<input type="date" id="date" required value="${esc(draft.date)}"></label>
      ${HAS_ROUND.includes(type) ? `<label class="f">${t('round')}<select id="round">${[1,2,3,4,5,6].map(n => `<option ${n == draft.round ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}</div>
      ${draft.items.map((it, i) => `<div class="glass card">
        ${type === 'general' ? picker(it) : `<label class="f"><span class="req">${t('label')}</span><input data-i="${i}" data-k="label" list="labels" required value="${esc(it.label)}"></label>`}
        <div class="two">${FORMS[type]().map(f => field(f, it, i)).join('')}</div>
        ${type === 'temperature' ? `<label class="f">${t('average')}<output class="avg" data-avg="${i}">-</output></label>` : ''}
        ${type !== 'general' ? field(['problem', t('problem'), 'text', 0], it, i) : ''}
        ${draft.items.length > 1 ? `<button type="button" class="neu wide" data-del="${i}">${t('remove')}</button>` : ''}</div>`).join('')}
      <datalist id="labels">${labels.map(l => `<option value="${esc(l)}">`).join('')}</datalist>
      ${type === 'temperature' && draft.items.length < 5 ? `<button type="button" class="neu wide" id="add">${t('add')}</button>` : ''}
      <button class="neu wide">${t('upload')}</button><p id="err"></p></form>`;
    const f = app.querySelector('form');
    const avgs = () => f.querySelectorAll('[data-avg]').forEach(o => {
      const v = [0,10,20,30].map(m => draft.items[o.dataset.avg]['temp_'+m+'min'] ?? '');
      o.textContent = v.every(x => x !== '') ? (v.reduce((a,b) => a + Number(b), 0) / 4).toFixed(2) + ' °C' : '-';
    });
    avgs();
    f.oninput = e => {
      const el = e.target;
      if (el.id === 'all') f.querySelectorAll('.pl').forEach(c => c.checked = el.checked);
      if (el.id === 'all' || el.className === 'pl') draft.items[0].picked = [...f.querySelectorAll('.pl:checked')].map(c => c.value);
      else if (el.dataset.k) draft.items[el.dataset.i][el.dataset.k] = el.value;
      else draft[el.id] = el.value;
      save(); avgs();
    };
    f.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { draft.items.splice(b.dataset.del, 1); save(); draw(); });
    if ($('#add')) $('#add').onclick = () => { draft.items.push({}); save(); draw(); };
    f.onsubmit = e => {
      e.preventDefault();
      const fail = k => $('#err').textContent = t(k);
      const records = [];
      for (const it of draft.items) {
        const r = {record_id: uid(), date: draft.date, problem: it.problem || ''};
        if (HAS_ROUND.includes(type)) r.round = draft.round || '1';
        if (type === 'general') {
          if (!it.picked?.length) return fail('badLabel');
          r.labels = it.picked.length === labels.length ? 'All' : it.picked.join(', ');
        } else {
          if (!labels.includes(it.label)) return fail('badLabel');
          r.label = it.label;
        }
        for (const [k, , kind] of FORMS[type]()) {
          r[k] = kind === 'num' ? Number(it[k]) : it[k];
          if (kind === 'num' && (!String(it[k]).trim() || !Number.isFinite(r[k]))) return fail('badNum');
          if (k === 'flowering_percent' && (r[k] < 0 || r[k] > 100)) return fail('badNum');
        }
        records.push(r);
      }
      set('queue', [...get('queue', []), {id: uid(), type, records, user: user.name}]);
      localStorage.removeItem(key);
      $('#done').hidden = false; setTimeout(() => $('#done').hidden = true, 1200);
      go('menu'); flush();
    };
  };
  draw(); reveal();
}

let sending = false;
async function flush() {
  if (sending || !user || !navigator.onLine) return status();
  sending = true;
  try {
    for (const job of get('queue', []).filter(j => j.user === user.name)) {
      const r = await api({action:'save', token:user.token, type:job.type, records:job.records});
      if (r.error === 'auth') { user = null; set('user', null); render(); break; }
      if (!r.ok) { alert('Upload error: ' + r.error); break; }
      set('queue', get('queue', []).filter(j => j.id !== job.id));
    }
  } catch {} // ບໍ່ມີເນັດ: ເກັບໄວ້ສົ່ງພາຍຫຼັງ
  sending = false; status();
}

$('#home').onclick = () => go('menu');
$('#lang').onchange = e => { lang = e.target.checked ? 'en' : 'lo'; set('lang', lang); render(); };
addEventListener('online', flush); addEventListener('offline', status);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
