const TYPES = {
  temperature: { sheet: 'Temperature', req: ['date','round','label','temp_0min','temp_10min','temp_20min','temp_30min'] },
  redox: { sheet: 'Redox', req: ['date','round','label','redox','soil_temp','water_level_cm','soil_condition'] },
  height: { sheet: 'Height_Tiller', req: ['date','label'].concat([1,2,3,4,5].reduce((a,i) => a.concat('h'+i+'_cm','tiller'+i), [])) },
  flowering: { sheet: 'Flowering', req: ['date','round','label','flowering_percent'] },
  general: { sheet: 'General_Log', req: ['date','labels','report'] }
};

function db_() {
  return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID'));
}
function rows_(name) {
  const [head, ...rows] = db_().getSheetByName(name).getDataRange().getValues();
  return rows.map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
function activeUsers_() {
  return rows_('Users').filter(u => u.name && u.active === true);
}
function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    const q = JSON.parse(e.postData.contents);
    const props = PropertiesService.getScriptProperties();
    if (q.action === 'names') return out_({ ok: true, names: activeUsers_().map(u => u.name) });
    if (q.action === 'login') {
      const cache = CacheService.getScriptCache(), key = 'fail_' + q.name;
      const fails = Number(cache.get(key) || 0);
      if (fails >= 5) return out_({ ok: false, error: 'locked' });
      const u = activeUsers_().find(x => x.name === q.name);
      if (!u || (String(u.pin) !== '' && String(u.pin) !== String(q.pin))) {
        cache.put(key, String(fails + 1), 600);
        return out_({ ok: false, error: 'pin' });
      }
      const token = Utilities.getUuid();
      props.setProperty('T_' + token, u.name);
      return out_({ ok: true, token: token, name: u.name });
    }
    const user = props.getProperty('T_' + q.token);
    if (!user || !activeUsers_().some(u => u.name === user)) return out_({ ok: false, error: 'auth' });
    if (q.action === 'labels') return out_({ ok: true, labels: rows_('Plots').map(p => String(p.label)) });
    if (q.action === 'save') return out_(q.type === 'photo' ? savePhoto_(q, user) : save_(q, user));
    return out_(more_(q, user));
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  }
}

function save_(q, user) {
  const type = TYPES[q.type];
  if (!type || !q.records || !q.records.length) return { ok: false, error: 'type' };
  const bad = q.records.some(r => type.req.concat('record_id').some(k => r[k] === undefined || r[k] === ''));
  if (bad) return { ok: false, error: 'required' };

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = db_().getSheetByName(type.sheet);
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    const seen = new Set(sh.getRange(1, 1, sh.getLastRow(), 1).getValues().flat());
    q.records.filter(r => !seen.has(r.record_id)).forEach(r => {
      const rec = Object.assign({}, r, { recorded_by: user, uploaded_at: new Date() });
      sh.appendRow(head.map(h => {
        const v = rec[h] === undefined ? '' : rec[h];
        // ປ້ອງກັນບໍ່ໃຫ້ຂໍ້ຄວາມກາຍເປັນສູດ
        return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;
      }));
      if (q.type === 'general') {
        db_().getSheetByName('Notifications').appendRow(
          [Utilities.getUuid(), new Date(), 'general', "'" + r.report, type.sheet, r.record_id, user, '']);
      }
    });
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}
