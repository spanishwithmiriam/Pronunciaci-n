/* Tests de orientación · Spanish with Miriam
   Guarda cada resultado en esta hoja de Google y te avisa por correo.
   Cómo usarlo: mira LEEME.md en esta misma carpeta. */
const HOJA = 'Resultados';
const CAB = ['Fecha', 'Nombre', 'Correo', 'Perfil', 'Test', 'Aciertos', 'Foco', 'Por áreas', 'Al hablar', 'Fallos', 'Notas', 'Dispositivo'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const d = JSON.parse(e.postData.contents), u = d.user || {};
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sh = ss.getSheetByName(HOJA);
    if (!sh) { sh = ss.insertSheet(HOJA); sh.appendRow(CAB); sh.getRange(1, 1, 1, CAB.length).setFontWeight('bold').setBackground('#FBE6B0'); sh.setFrozenRows(1); }
    const t = x => String(x == null ? '' : x).slice(0, 5000).replace(/^[=+\-@]/, "'$&"); // texto plano, nunca fórmulas
    const lista = a => (a || []).map(t).join('\n');
    sh.appendRow([new Date(), t(u.name), t(u.email), t(d.perfil), t(d.test), t(d.aciertos), lista(d.foco), lista(d.areas), lista(d.hablar), lista(d.fallos), t(d.notas), t(d.device)]);
    try {
      MailApp.sendEmail(Session.getEffectiveUser().getEmail(),
        'Test de orientación: ' + t(u.name) + ' · ' + t(d.test),
        [t(u.name) + ' <' + t(u.email) + '>', 'Perfil: ' + t(d.perfil), 'Test: ' + t(d.test), 'Aciertos: ' + t(d.aciertos), '',
         'FOCO', lista(d.foco), '', 'POR ÁREAS', lista(d.areas), '', 'AL HABLAR', lista(d.hablar), '', 'FALLOS', lista(d.fallos), '', 'NOTAS', t(d.notas)].join('\n'));
    } catch (err) { /* si el correo falla, el resultado ya está en la hoja */ }
    return json({ ok: true });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally { lock.releaseLock(); }
}
function doGet() { return json({ ok: true, app: 'Tests de orientación · Spanish with Miriam' }); }
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
