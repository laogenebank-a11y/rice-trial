const APP_VERSION = '1.7.0';
const X = {
 lo:{update:'ອັບເດດຂໍ້ມູນ',camera:'ກ້ອງຖ່າຍພາບ',layout:'ຮູບແບບແປງທົດລອງ',viewdata:'ເບິ່ງຂໍ້ມູນ',notes:'ການແຈ້ງເຕືອນ',settings:'ຕັ້ງຄ່າ',overview:'ຖ່າຍພາບລວມ',weekly:'ຖ່າຍປະຈຳອາທິດ',issue:'ຖ່າຍບັນຫາ',take:'ເປີດກ້ອງ',pick:'ເລືອກພາບຈາກເຄື່ອງ',note:'ໝາຍເຫດ',save:'ບັນທຶກ',close:'ປິດ',edit:'ແກ້ໄຂ',variety:'ແນວພັນເຂົ້າ',seed:'ວັນຕົກກ້າ',trans:'ວັນປັກດຳ',search:'ພິມປ້າຍກຳກັບ',scan:'ສະແກນ QR',zoom:'ຂະຫຍາຍ',contact:'ຕິດຕໍ່ຜູ້ພັດທະນາ',photo:'ຮູບໂປຟາຍ',full:'ບ່ອນເກັບເຕັມ ກະລຸນາເຊື່ອມເນັດເພື່ອອັບໂຫລດກ່ອນ',empty:'ຍັງບໍ່ມີຂໍ້ມູນ',image:'ຮູບພາບ'},
 en:{update:'Update data',camera:'Camera',layout:'Field layout',viewdata:'View data',notes:'Notifications',settings:'Settings',overview:'Overview photo',weekly:'Weekly photo',issue:'Problem photo',take:'Open camera',pick:'Choose from device',note:'Note',save:'Save',close:'Close',edit:'Edit',variety:'Rice variety',seed:'Seeding date',trans:'Transplant date',search:'Type a plot label',scan:'Scan QR',zoom:'Zoom',contact:'Contact developer',photo:'Profile photo',full:'Storage is full. Connect to upload first',empty:'No data yet',image:'Photo'}
};
Object.assign(X.lo, {time:'ເວລາ',average:'ຄ່າສະເລ່ຍ',problem:'ບັນທຶກບັນຫາ',flip:'ສະຫຼັບກ້ອງໜ້າ/ຫຼັງ',camErr:'ເປີດກ້ອງບໍ່ໄດ້ ກະລຸນາອະນຸຍາດກ້ອງ',noQr:'ບໍ່ພົບ QR ໃນຮູບ'});
Object.assign(X.en, {time:'Time',average:'Average',problem:'Problem notes',flip:'Switch front/back camera',camErr:'Cannot open camera. Allow camera access',noQr:'No QR found in the image'});
X.lo.saveImg = 'ບັນທຶກເປັນຮູບ (5×3 cm)'; X.en.saveImg = 'Save as image (5×3 cm)';
Object.assign(T.lo, X.lo); Object.assign(T.en, X.en);
const dlg = $('#dlg');
const nav = (ids, icons) => `<div class="menu">${ids.map((k, i) => `<button class="neu card" data-go="${k}">${icons?.[i] || ''} ${t(k)}</button>`).join('')}</div>`;
const bind = () => app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
const modal = html => { dlg.ontouchstart = dlg.ontouchend = null; dlg.innerHTML = html + `<button class="neu wide" id="x">${t('close')}</button>`; if (!dlg.open) dlg.showModal(); $('#x').onclick = () => dlg.close(); };
const table = (head, rows) => rows.length ? `<div class="scroll"><table><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>` : `<p>${t('empty')}</p>`;
const avg = a => { const n = a.filter(v => v !== '').map(Number); return n.length ? (n.reduce((x, y) => x + y, 0) / n.length).toFixed(2) : '-'; };

function reveal() {
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')));
  app.querySelectorAll('.card').forEach(c => { c.classList.add('rv'); io.observe(c); });
}
// ອ່ານຈາກ server, ຖ້າບໍ່ມີເນັດໃຊ້ຂໍ້ມູນທີ່ເກັບໄວ້
async function call(action, data = {}, cache) {
  try {
    const r = await api({action, token: user.token, ...data});
    if (r.error === 'auth') { user = null; set('user', null); render(); }
    if (r.ok && cache) try { set(cache, r); } catch {}
    return r;
  } catch { return (cache && get(cache)) || {ok: false, error: 'net'}; }
}
async function load(page, action, cache, draw) {
  app.innerHTML = '<div class="skel"></div>'.repeat(4);
  const r = await call(action, {}, cache);
  if (view !== page || !user) return;
  if (!r.ok) return app.innerHTML = `<p>${t('net')}</p>`;
  draw(r); reveal();
}
// ເກັບສຳເນົາຂະໜາດນ້ອຍໄວ້ໃນມືຖື, ໄຟລ໌ຄົມຊັດຢູ່ໃນ Drive
async function keepAvatar(src) {
  try { set('avatar_' + user.name, await shrink(await (await fetch(src)).blob(), 480, .92)); } catch {}
}
function navUser() {
  const src = get('avatar_' + user?.name, '');
  $('#me').hidden = !user;
  $('#me').innerHTML = src.startsWith('data:image/') ? `<img class="av" src="${esc(src)}" alt="">` : '👤';
  $('#pop').innerHTML = user ? `<b>${esc(user.name)}</b><button class="neu wide">${t('settings')}</button>` : '';
  if (user) $('#pop button').onclick = () => { $('#pop').hidePopover(); go('settings'); };
}
function shrink(file, max, q) {
  return new Promise((ok, no) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = img.width * s; c.height = img.height * s;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src); ok(c.toDataURL('image/jpeg', q));
    };
    img.onerror = no; img.src = URL.createObjectURL(file);
  });
}

function photoForm(type) {
  const key = `draft_${user.name}_${type}`, d = get(key, {date: today()}), labels = get('labels', []);
  app.innerHTML = `<h2>${t(type === 'problem' ? 'issue' : type)}</h2><form class="glass card">
   <label class="f">${t('date')}<input type="date" name="date" required value="${esc(d.date)}"></label>
   <label class="f"><span class="req">${t('label')}</span><input name="label" list="ls" required value="${esc(d.label)}"></label>
   <datalist id="ls">${labels.map(l => `<option value="${esc(l)}">`).join('')}</datalist>
   <label class="f">📷 ${t('take')}<input type="file" accept="image/*" capture="environment"></label>
   <label class="f">🖼 ${t('pick')}<input type="file" accept="image/*"></label>
   <img id="pv" class="pv" alt="" hidden>
   <label class="f">${t('note')}<textarea name="note">${esc(d.note)}</textarea></label>
   <button class="neu wide">${t('upload')}</button><p id="err"></p></form>`;
  const f = app.querySelector('form'), pv = $('#pv');
  const show = () => { if (d.data) { pv.src = d.data; pv.hidden = false; } };
  const keep = () => { try { set(key, d); } catch { $('#err').textContent = t('full'); } };
  f.oninput = async e => {
    if (e.target.type === 'file') { if (!e.target.files[0]) return; d.data = await shrink(e.target.files[0], 1280, .7); show(); }
    else d[e.target.name] = e.target.value;
    keep();
  };
  f.onsubmit = e => {
    e.preventDefault();
    if (!labels.includes(d.label) || !d.data) return $('#err').textContent = t(d.data ? 'badLabel' : 'image');
    localStorage.removeItem(key);
    try { set('queue', [...get('queue', []), {id: uid(), type: 'photo', user: user.name, records: [{...d, record_id: uid(), photo_type: type}]}]); }
    catch { keep(); return $('#err').textContent = t('full'); }
    $('#done').hidden = false; setTimeout(() => $('#done').hidden = true, 1200);
    go('menu'); flush();
  };
  show(); reveal();
}

// ປ້າຍ 5 x 3 cm ທີ່ 600 dpi
async function drawTag(c, qr, p) {
  await document.fonts.load("700 80px 'Noto Sans Lao Looped'", 'ກ').catch(() => {});
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 1181, 709);
  g.strokeStyle = '#1f3057'; g.lineWidth = 16; g.strokeRect(8, 8, 1165, 693);
  const n = qr.getModuleCount(), size = 637, cell = Math.floor(size / (n + 6)), off = 36 + Math.floor((size - cell * n) / 2);
  g.fillStyle = '#fff'; g.fillRect(36, 36, size, size);
  g.fillStyle = '#000';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) g.fillRect(off + x * cell, off + y * cell, cell, cell);
  const words = [...new Intl.Segmenter('lo', {granularity: 'word'}).segment(p.variety || '-')].map(s => s.segment);
  const font = s => g.font = `700 ${s}px 'Noto Sans Lao Looped', sans-serif`;
  let s = 84, lines;
  do {
    font(s);
    lines = [p.label, ''];
    for (const w of words) {
      if (lines.at(-1) && g.measureText(lines.at(-1) + w).width > 450) lines.push('');
      lines[lines.length - 1] += w;
    }
    s -= 4;
  } while (s > 30 && (lines.length > 4 || lines.some(l => g.measureText(l).width > 450)));
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const h = (s + 4) * 1.7;
  lines.forEach((l, i) => g.fillText(l.trim(), 917, 354 + (i - (lines.length - 1) / 2) * h));
}
// ໃສ່ຄ່າ DPI ໃນ PNG ເພື່ອໃຫ້ພິມອອກໄດ້ຂະໜາດຈິງ
function withDpi(png, dpi) {
  const ppm = Math.round(dpi / 0.0254), chunk = new Uint8Array(21), v = new DataView(chunk.buffer);
  v.setUint32(0, 9); chunk.set([112, 72, 89, 115], 4); v.setUint32(8, ppm); v.setUint32(12, ppm); chunk[16] = 1;
  let crc = -1;
  for (const b of chunk.subarray(4, 17)) { crc ^= b; for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (0xEDB88320 & -(crc & 1)); }
  v.setUint32(17, (crc ^ -1) >>> 0);
  return new Blob([png.slice(0, 33), chunk, png.slice(33)], {type: 'image/png'});
}
function saveTag(c, label) {
  c.toBlob(async blob => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(withDpi(new Uint8Array(await blob.arrayBuffer()), 600));
    a.download = `QR_${label}_5x3cm.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
}

// ແປງວັນທີແບບ 12/27/2026 ເປັນ 2026-12-27
const iso = v => String(v || '').replace(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/, (_, m, d, y) => `${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`);
let plotList = [];

function plot(p, dir) {
  p.seeding_date = iso(p.seeding_date); p.transplant_date = iso(p.transplant_date);
  const at = plotList.indexOf(p);
  const move = step => { const next = plotList[at + step]; if (next) plot(next, step > 0 ? 'from-r' : 'from-l'); };
  const text = [p.label, `${t('variety')}: ${p.variety}`, `${t('seed')}: ${p.seeding_date}`, `${t('trans')}: ${p.transplant_date}`].join('\n');
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
  const qr = qrcode(0, 'M'); qr.addData(text, 'Byte'); qr.make();
  modal(`<h3>${esc(p.label)}</h3><p class="pre">${esc(text)}</p><canvas id="tag" class="pv ${dir || ''}" width="1181" height="709"></canvas><div class="pager"><button class="neu" id="prev" aria-label="Previous">‹</button><span>${at + 1} / ${plotList.length}</span><button class="neu" id="next" aria-label="Next">›</button></div><button class="neu wide" id="dl">${t('saveImg')}</button>
   <details><summary>${t('edit')}</summary><form id="ed">
   <label class="f">${t('variety')}<input name="variety" value="${esc(p.variety)}"></label>
   <label class="f">${t('seed')}<input type="date" name="seeding_date" value="${esc(p.seeding_date)}"></label>
   <label class="f">${t('trans')}<input type="date" name="transplant_date" value="${esc(p.transplant_date)}"></label>
   <button class="neu wide">${t('save')}</button></form></details>`);
  drawTag($('#tag'), qr, p);
  $('#prev').disabled = at <= 0; $('#next').disabled = at >= plotList.length - 1;
  $('#prev').onclick = () => move(-1); $('#next').onclick = () => move(1);
  let start = null;
  dlg.ontouchstart = e => { start = e.target.closest('input') ? null : e.touches[0]; };
  dlg.ontouchend = e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX, dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
  };
  $('#dl').onclick = () => saveTag($('#tag'), p.label);
  $('#ed').onsubmit = async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    const r = await call('editPlot', {label: p.label, ...data});
    if (!r.ok) return alert(t('net'));
    Object.assign(p, data); plot(p);
  };
}

async function detail(label, row) {
  modal('<div class="skel"></div>');
  const r = await call('detail', {label}, 'c_detail_' + label);
  if (!r.ok) return modal(`<p>${t('net')}</p>`);
  modal(`<h3>${esc(label)}</h3><p class="pre">${esc(`10%: ${row[8] || '-'}\n50%: ${row[9] || '-'}\n100%: ${row[10] || '-'}\n${t('viewdata')} 🌾: ${row[11] || '-'}`)}</p>
   <h4>${t('temperature')}</h4>${table([t('round'), t('date'), '°C'], r.temp.map(x => [esc(x.round), esc(x.date), avg([0,10,20,30].map(m => x['temp_' + m + 'min']))]))}
   <h4>Redox</h4>${table([t('round'), t('date'), 'Redox'], r.redox.map(x => [esc(x.round), esc(x.date), esc(x.redox)]))}
   <h4>${t('height')}</h4>${table([t('date'), t('hcm'), t('tiller')], r.height.map(x => [esc(x.date), avg([1,2,3,4,5].map(i => x['h' + i + '_cm'])), avg([1,2,3,4,5].map(i => x['tiller' + i]))]))}`);
}

const PAGES = {
  menu: () => { app.innerHTML = nav(['update','camera','layout','viewdata','notes','settings']); bind(); },
  update: () => { app.innerHTML = nav(Object.keys(FORMS)); bind(); },
  camera: () => { app.innerHTML = nav(['overview','weekly','issue']); bind(); },
  overview: () => photoForm('overview'),
  weekly: () => photoForm('weekly'),
  issue: () => photoForm('problem'),
  layout: () => load('layout', 'plots', 'c_plots', r => {
    app.innerHTML = [1,2,3].map(rep => `<section class="glass card"><h2>Rap ${rep}</h2><div class="grid">${r.plots.map((p, i) => p.rep == rep ? `<button class="neu" data-p="${i}">${esc(p.label)}</button>` : '').join('')}</div></section>`).join('');
    app.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { plotList = r.plots; plot(r.plots[b.dataset.p]); });
  }),
  viewdata: () => load('viewdata', 'view', 'c_view', r => {
    app.innerHTML = `<div class="glass card"><input id="q" placeholder="${t('search')}"><button class="neu wide" id="all">All</button><button class="neu wide" id="scan">${t('scan')}</button></div><div id="res" class="glass card"></div>`;
    const head = ['Rap', t('label'), t('variety'), t('seed'), t('trans'), 'F1', 'F2', 'F3', '10%', '50%', '100%', '🌾'];
    const show = s => {
      const rows = r.rows.filter(x => x[1].toLowerCase().includes(s.toLowerCase()));
      $('#res').innerHTML = table(head, rows.map(x => x.slice(0, 12).map((c, i) => i === 1 ? `<a href="#" data-l="${esc(c)}">${esc(c)}</a>` : esc(c))));
      $('#res').querySelectorAll('a').forEach(a => a.onclick = e => { e.preventDefault(); detail(a.dataset.l, r.rows.find(x => x[1] === a.dataset.l)); });
    };
    $('#q').oninput = e => show(e.target.value);
    $('#all').onclick = () => { $('#q').value = ''; show(''); };
    $('#scan').onclick = () => {
      modal(`<div id="reader"></div><button class="neu wide" id="flip">${t('flip')}</button><label class="f">${t('pick')}<input type="file" accept="image/*" id="qf"></label><p id="qe"></p>`);
      const s = new Html5Qrcode('reader');
      let face = 'environment';
      const done = text => { if (!dlg.open) return; const l = text.split('\n')[0]; dlg.close(); $('#q').value = l; show(l); };
      const start = () => s.start({facingMode: face}, {fps: 10, qrbox: 220}, done).catch(() => { $('#qe').textContent = t('camErr'); });
      let job = start();
      const stop = () => job.then(() => s.isScanning ? s.stop() : null).catch(() => {});
      $('#flip').onclick = () => { job = stop().then(() => { face = face === 'user' ? 'environment' : 'user'; return start(); }); };
      $('#qf').onchange = e => { const file = e.target.files[0]; if (file) job = stop().then(() => s.scanFile(file, false).then(done).catch(() => { $('#qe').textContent = t('noQr'); })); };
      dlg.addEventListener('close', stop, {once: true});
    };
  }),
  notes: () => load('notes', 'notes', 'c_notes', r => {
    app.innerHTML = r.notes.map((n, i) => `<button class="neu card wide" data-n="${i}">${n.source === 'photo' ? '📷 ' + t('image') : '⚠️ ' + t('report')}<br><small>${esc(n.created_at)} · ${esc(n.sent_by)}</small></button>`).join('') || `<p>${t('empty')}</p>`;
    app.querySelectorAll('[data-n]').forEach(b => b.onclick = async () => {
      const n = r.notes[b.dataset.n], p = n.photo;
      modal(`<p class="pre">${esc(n.created_at)}\n${esc(n.sent_by)}\n${esc(p?.label)}\n${esc(n.message)}</p>${p ? '<div id="im" class="skel"></div>' : ''}`);
      if (!p) return;
      const x = await call('image', {file_id: p.file_id});
      if ($('#im')) $('#im').outerHTML = x.ok ? `<img class="pv" alt="" src="${esc(x.src)}">` : `<p>${t('net')}</p>`;
    });
  }),
  settings: () => {
    const saved = get('avatar_' + user.name, '');
    app.innerHTML = `<div class="glass card profile"><div class="photo"><div id="big">${saved.startsWith('data:image/') ? `<img src="${esc(saved)}" alt="">` : '👤'}</div>
     <label class="cam" aria-label="${t('photo')}">📷<input type="file" accept="image/*" id="file"></label></div><h2>${esc(user.name)}</h2>
     <div id="crop" hidden><canvas width="1024" height="1024" class="pv"></canvas>
     ${[['z', t('zoom'), 1, 3, 1], ['px', '↔', 0, 1, .5], ['py', '↕', 0, 1, .5]].map(([id, n, a, b, v]) => `<label class="f">${n}<input type="range" id="${id}" min="${a}" max="${b}" step="0.01" value="${v}"></label>`).join('')}
     <button class="neu wide" id="ok">${t('save')}</button></div></div>
     <a class="neu wide btn" target="_blank" rel="noopener" href="https://wa.me/Raymond_PHOMMA?s=t">WhatsApp: ${t('contact')}</a>
     <button class="neu wide" id="out">${t('logout')}</button><p>v${APP_VERSION}</p>`;
    const img = new Image(), c = app.querySelector('canvas');
    const paint = () => {
      const side = Math.min(img.width, img.height) / $('#z').value;
      c.getContext('2d').drawImage(img, (img.width - side) * $('#px').value, (img.height - side) * $('#py').value, side, side, 0, 0, 1024, 1024);
    };
    img.onload = () => { $('#crop').hidden = false; paint(); };
    $('#file').onchange = e => { if (e.target.files[0]) img.src = URL.createObjectURL(e.target.files[0]); };
    ['z','px','py'].forEach(id => $('#' + id).oninput = paint);
    $('#ok').onclick = async () => {
      const src = c.toDataURL('image/jpeg', .92);
      if (!(await call('avatar', {src})).ok) return alert(t('net'));
      await keepAvatar(src); navUser(); $('#crop').hidden = true; $('#big').innerHTML = `<img src="${src}" alt="">`;
    };
    $('#out').onclick = () => { user = null; set('user', null); go('menu'); };
  }
};

// ໜ້າຍ່ອຍກັບໄປໜ້າແມ່, ໜ້າອື່ນກັບໄປເມນູຫຼັກ
const parentOf = v => FORMS[v] ? 'update' : ['overview','weekly','issue'].includes(v) ? 'camera' : 'menu';
function guard() { if (view !== 'menu' && !history.state) history.pushState(1, ''); }
$('#back').onclick = () => go(parentOf(view));
addEventListener('popstate', () => { if (view !== 'menu') go(parentOf(view)); });

render(); guard();
if (user) loadLabels().then(flush).then(() => call('me')).then(async r => { if (r?.ok && r.avatar) { await keepAvatar(r.avatar); navUser(); } });
