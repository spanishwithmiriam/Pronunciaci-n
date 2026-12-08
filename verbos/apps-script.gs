/* ============================================================
   Juego de verbos · Spanish with Miriam
   Registro de alumnos en Google Sheets (Apps Script)
   Pega este código en la hoja «Juego de verbos · Registro»
   (Extensiones → Apps Script) y publícalo como aplicación web.
   ============================================================ */

const HOJA_ALUMNOS = 'Alumnos';
const HOJA_SESIONES = 'Sesiones';
const HOJA_PROGRESO = 'Progreso';
const MAX_CELDA = 49000; // límite de caracteres de una celda de Sheets

const CAB_ALUMNOS = ['Alumno', 'Correo', 'Primer acceso', 'Último acceso', 'Dispositivo', 'Sesiones', 'Minutos en total', '% aciertos', 'Días seguidos', 'ID'];
const CAB_SESIONES = ['Fecha', 'Alumno', 'Correo', 'Qué practicó', 'Bloque', 'Tipo', 'Minutos', 'Elegir (bien/total)', 'Escribir (bien/total)', '% aciertos', 'Para repasar', 'Terminada', 'Dispositivo', 'ID sesión', 'ID'];
const CAB_PROGRESO = ['ID', 'Actualizado', 'Progreso (no tocar)'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.action === 'login') guardarAlumno(data.user, data.device, data.ts);
    if (data.action === 'session') guardarSesion(data);
    return json({ ok: true });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  const p = e.parameter || {};
  if (p.action === 'progress' && p.id) {
    const fila = buscarFila(hoja(HOJA_PROGRESO, CAB_PROGRESO), 1, p.id);
    if (!fila) return json({ ok: true, progress: null });
    const txt = hoja(HOJA_PROGRESO, CAB_PROGRESO).getRange(fila, 3).getValue();
    try { return json({ ok: true, progress: JSON.parse(txt) }); } catch (err) { return json({ ok: true, progress: null }); }
  }
  return json({ ok: true, app: 'Juego de verbos · Spanish with Miriam' });
}

/* ---------- Alumnos ---------- */
function guardarAlumno(user, device, ts) {
  if (!user || !user.id) return;
  const sh = hoja(HOJA_ALUMNOS, CAB_ALUMNOS);
  const ahora = ts ? new Date(ts) : new Date();
  const fila = buscarFila(sh, 10, user.id);
  if (fila) {
    sh.getRange(fila, 1, 1, 2).setValues([[user.name || '', user.email || '']]);
    sh.getRange(fila, 4, 1, 2).setValues([[ahora, device || '']]);
  } else {
    sh.appendRow([user.name || '', user.email || '', ahora, ahora, device || '', 0, 0, '', 0, user.id]);
  }
}

/* ---------- Sesiones ---------- */
function guardarSesion(d) {
  const u = d.user || {};
  guardarAlumno(u, d.device, d.end);
  const sh = hoja(HOJA_SESIONES, CAB_SESIONES);
  const n = (d.cN || 0) + (d.wN || 0), ok = (d.cOk || 0) + (d.wOk || 0);
  const filaDatos = [
    new Date(d.start || new Date()), u.name || '', u.email || '', d.section || '', d.block || '', tipo(d.kind),
    Math.round((d.activeSec || 0) / 6) / 10,
    (d.cOk || 0) + '/' + (d.cN || 0), (d.wOk || 0) + '/' + (d.wN || 0),
    n ? Math.round(ok / n * 100) / 100 : '',
    d.review || '', d.completed ? 'Sí' : 'No', d.device || '', d.sessionId || '', u.id || ''
  ];
  const fila = d.sessionId ? buscarFila(sh, 14, d.sessionId) : null;
  if (fila) sh.getRange(fila, 1, 1, filaDatos.length).setValues([filaDatos]);
  else sh.appendRow(filaDatos);
  sh.getRange(fila || sh.getLastRow(), 10).setNumberFormat('0%');

  // Totales del alumno a partir de su progreso
  const P = d.progress;
  if (P && P.tot) {
    const sa = hoja(HOJA_ALUMNOS, CAB_ALUMNOS);
    const fa = buscarFila(sa, 10, u.id);
    if (fa) {
      const acc = P.tot.n ? Math.round(P.tot.ok / P.tot.n * 100) / 100 : '';
      sa.getRange(fa, 6, 1, 4).setValues([[P.tot.sessions || 0, Math.round((P.tot.sec || 0) / 60), acc, racha(P.days || {})]]);
      sa.getRange(fa, 8).setNumberFormat('0%');
    }
    guardarProgreso(u.id, P);
  }
}

function guardarProgreso(id, P) {
  if (!id) return;
  const txt = JSON.stringify(P);
  if (txt.length > MAX_CELDA) return;
  const sh = hoja(HOJA_PROGRESO, CAB_PROGRESO);
  const fila = buscarFila(sh, 1, id);
  if (fila) sh.getRange(fila, 2, 1, 2).setValues([[new Date(), txt]]);
  else sh.appendRow([id, new Date(), txt]);
}

/* ---------- Utilidades ---------- */
function hoja(nombre, cabecera) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(nombre);
  if (!sh) {
    sh = ss.insertSheet(nombre);
    sh.appendRow(cabecera);
    sh.getRange(1, 1, 1, cabecera.length).setFontWeight('bold').setBackground('#FBE6B0');
    sh.setFrozenRows(1);
  }
  return sh;
}
function buscarFila(sh, col, valor) {
  const last = sh.getLastRow();
  if (last < 2) return null;
  const vals = sh.getRange(2, col, last - 1, 1).getValues();
  for (let i = 0; i < vals.length; i++) if (String(vals[i][0]) === String(valor)) return i + 2;
  return null;
}
function racha(days) {
  let n = 0; const d = new Date();
  const k = x => Utilities.formatDate(x, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  if (!(days[k(d)] >= 60)) d.setDate(d.getDate() - 1);
  while (days[k(d)] >= 60) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function tipo(k) { return k === 'stage' ? 'Etapa' : k === 'gym' ? 'Irregulares' : k === 'review' ? 'Repaso' : (k || ''); }
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* Ejecuta esta función una vez desde el editor para crear las pestañas y dar permisos. */
function prepararHoja() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss.getSheetByName(HOJA_ALUMNOS)) {
    const primera = ss.getSheets()[0];
    primera.setName(HOJA_ALUMNOS);
    primera.getRange(1, 1, 1, CAB_ALUMNOS.length).setValues([CAB_ALUMNOS]).setFontWeight('bold').setBackground('#FBE6B0');
    primera.setFrozenRows(1);
  }
  hoja(HOJA_ALUMNOS, CAB_ALUMNOS);
  hoja(HOJA_SESIONES, CAB_SESIONES);
  hoja(HOJA_PROGRESO, CAB_PROGRESO);
}
