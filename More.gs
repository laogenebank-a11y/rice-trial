function table_(name) {
  const [head, ...rows] = db_().getSheetByName(name).getDataRange().getDisplayValues();
  return rows.map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
const safe_ = v => /^[=+\-@]/.test(String(v || '')) ? "'" + v : String(v || '');

function more_(q, user) {
  if (q.action === 'plots') return { ok: true, plots: table_('Plots') };
  if (q.action === 'view') return { ok: true, rows: db_().getSheetByName('View_Data').getDataRange().getDisplayValues().slice(1) };
  if (q.action === 'detail') {
    const of = n => table_(n).filter(r => r.label === q.label);
    return { ok: true, temp: of('Temperature'), redox: of('Redox'), height: of('Height_Tiller') };
  }
  if (q.action === 'editPlot') {
    const sh = db_().getSheetByName('Plots');
    const i = table_('Plots').findIndex(p => p.label === q.label);
    if (i < 0) return { ok: false, error: 'label' };
    sh.getRange(i + 2, 5, 1, 3).setValues([[safe_(q.variety), safe_(q.seeding_date), safe_(q.transplant_date)]]);
    return { ok: true };
  }
  if (q.action === 'notes') {
    const photos = table_('Photos');
    return { ok: true, notes: table_('Notifications').slice(-50).reverse().map(n =>
      Object.assign(n, { photo: photos.find(p => p.record_id === n.ref_id) || null })) };
  }
  if (q.action === 'image') {
    if (!table_('Photos').some(p => p.file_id === q.file_id)) return { ok: false, error: 'file' };
    const b = DriveApp.getFileById(q.file_id).getBlob();
    return { ok: true, src: 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes()) };
  }
  if (q.action === 'me' || q.action === 'avatar') {
    const users = table_('Users'), i = users.findIndex(u => u.name === user);
    if (q.action === 'me') {
      let v = users[i].profile_image_url;
      if (v && !v.startsWith('data:')) {
        const b = DriveApp.getFileById(v).getBlob();
        v = 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes());
      }
      return { ok: true, avatar: v };
    }
    if (!/^data:image\/jpeg;base64,/.test(q.src) || q.src.length > 3000000) return { ok: false, error: 'image' };
    const folder = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('FOLDER_OVERVIEW'));
    const file = folder.createFile(Utilities.newBlob(Utilities.base64Decode(q.src.split(',')[1]), 'image/jpeg', 'profile_' + user + '_' + Date.now() + '.jpg'));
    db_().getSheetByName('Users').getRange(i + 2, 6).setValue(file.getId());
    return { ok: true };
  }
  return { ok: false, error: 'action' };
}

function savePhoto_(q, user) {
  const r = q.records[0];
  const folder = { overview: 'FOLDER_OVERVIEW', weekly: 'FOLDER_WEEKLY', problem: 'FOLDER_PROBLEM' }[r.photo_type];
  if (!folder || !r.data) return { ok: false, error: 'photo' };
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    if (table_('Photos').some(p => p.record_id === r.record_id)) return { ok: true };
    const blob = Utilities.newBlob(Utilities.base64Decode(r.data.split(',')[1]), 'image/jpeg',
      r.date + '_' + r.label + '_' + r.record_id.slice(0, 6) + '.jpg');
    const file = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty(folder)).createFile(blob);
    db_().getSheetByName('Photos').appendRow([r.record_id, r.date, r.photo_type, safe_(r.label), safe_(r.note),
      file.getId(), file.getUrl(), user, new Date()]);
    if (r.photo_type === 'problem') {
      db_().getSheetByName('Notifications').appendRow(
        [Utilities.getUuid(), new Date(), 'photo', safe_(r.note), 'Photos', r.record_id, user, '']);
    }
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}
