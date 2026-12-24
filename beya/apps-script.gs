/* Preparación DELE · alumnos, clases abiertas y notas · Spanish with Miriam
   1) Crea una hoja de Google nueva > Extensiones > Apps Script y pega este archivo.
   2) Cambia CLAVE por tu contraseña (mínimo 8 caracteres). No la subas a GitHub.
   3) Implementar > Nueva implementación > Aplicación web
      Ejecutar como: yo · Quién tiene acceso: cualquier usuario.
   4) Copia la dirección /exec en beya/config.js. */
const CLAVE = 'CAMBIA-ESTA-CLAVE';
const CAB = ['Alumno', 'Código', 'Clases abiertas', 'Clases hechas', 'Última vez', 'Notas (no tocar)'];

function hoja() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName('DELE');
  if (!sh) { sh = ss.insertSheet('DELE'); sh.appendRow(CAB); sh.setFrozenRows(1); sh.getRange('C:D').setNumberFormat('@'); }
  return sh;
}
function filas() {
  const sh = hoja(), n = sh.getLastRow();
  return n < 2 ? [] : sh.getRange(2, 1, n - 1, CAB.length).getValues().map((v, i) => ({
    fila: i + 2, nombre: String(v[0]), codigo: String(v[1]), abiertas: lista(v[2]), hechas: lista(v[3]),
    vista: v[4] ? new Date(v[4]).toISOString() : '', notas: leer(v[5])
  }));
}
const lista = s => String(s).split(',').map(Number).filter(Boolean);
const leer = s => { try { return JSON.parse(s) || {}; } catch (e) { return {}; } };
const texto = s => /^[=+\-@]/.test(s) ? "'" + s : s;   // evita que se lea como fórmula
const json = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);

/* El alumno consulta lo suyo con el código de su enlace */
function doGet(e) {
  const a = filas().find(x => x.codigo === (e.parameter || {}).a);
  return json(a ? { ok: true, nombre: a.nombre, abiertas: a.abiertas, hechas: a.hechas, notas: a.notas } : { ok: false });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const d = JSON.parse(e.postData.contents), sh = hoja();
    if (d.op === 'guardar') {
      const a = filas().find(x => x.codigo === d.a);
      if (!a) return json({ ok: false });
      const notas = JSON.stringify(d.notas || {});
      if (notas.length < 45000) sh.getRange(a.fila, 6).setValue(notas);
      sh.getRange(a.fila, 4, 1, 2).setValues([[(d.hechas || []).map(Number).join(','), new Date()]]);
      return json({ ok: true });
    }
    /* A partir de aquí, solo la profesora */
    const cache = CacheService.getScriptCache(), fallos = Number(cache.get('fallos') || 0);
    if (CLAVE === 'CAMBIA-ESTA-CLAVE' || CLAVE.length < 8) return json({ ok: false, error: 'Cambia la contraseña en Apps Script (mínimo 8 caracteres).' });
    if (fallos >= 10) return json({ ok: false, error: 'Demasiados intentos. Espera 10 minutos.' });
    if (d.clave !== CLAVE) { cache.put('fallos', String(fallos + 1), 600); return json({ ok: false, error: 'Contraseña incorrecta.' }); }
    if (d.op === 'nuevo' && String(d.nombre || '').trim()) {
      sh.appendRow([texto(String(d.nombre).trim().slice(0, 40)), Utilities.getUuid().replace(/-/g, '').slice(0, 12), '1', '', '', '{}']);
    }
    if (d.op === 'abrir') {
      const a = filas().find(x => x.codigo === d.a);
      if (a) sh.getRange(a.fila, 3).setNumberFormat('@').setValue((d.abiertas || []).map(Number).join(','));
    }
    return json({ ok: true, alumnos: filas().map(({ fila, ...x }) => x) });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
