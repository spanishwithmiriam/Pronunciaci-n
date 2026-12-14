/* Spanish with Miriam · utilidades comunes de la plataforma por niveles */
const ORDEN = ['A0', 'A1', 'A2', 'B1', 'B2'];
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const deacc = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '');
const norm = s => deacc(String(s).toLowerCase()).replace(/[¿?¡!.,;:«»"]/g, '').replace(/\s+/g, ' ').trim();
/* respuesta exacta con tildes; si solo falla la tilde, se marca como «casi» */
function checkAnswer(val, ans) {
  const v = String(val).trim().toLowerCase().replace(/\s+/g, ' ');
  const opts = String(ans).split('|').map(x => x.trim().toLowerCase());
  if (opts.includes(v)) return 'ok';
  if (opts.some(o => deacc(o) === deacc(v))) return 'tilde';
  return 'no';
}
const store = {
  get(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { } }
};
/* Voz de España para escuchar */
let VOZ = null;
function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const vs = speechSynthesis.getVoices();
  VOZ = vs.find(v => v.lang === 'es-ES' && /female|mujer|Mónica|Monica|Elena|Lucia|Lucía|Google/i.test(v.name)) || vs.find(v => v.lang === 'es-ES') || vs.find(v => /^es/.test(v.lang)) || null;
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function speak(t, rate) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(String(t).replace(/___/g, '…').replace(/—/g, ''));
  u.lang = 'es-ES'; if (VOZ) u.voice = VOZ; u.rate = rate || 0.9;
  speechSynthesis.speak(u);
}
const playBtn = t => '<button class="play" data-say="' + esc(t) + '" aria-label="Escuchar">▶</button>';
document.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) speak(b.dataset.say); });
/* Subtítulos en inglés */
const EN_KEY = 'swm-niveles:en';
function setEn(on) { document.body.classList.toggle('en-on', on); store.set(EN_KEY, on); $$('[data-en-btn]').forEach(b => b.setAttribute('aria-pressed', on ? 'true' : 'false')); }
const en = (t, tag) => t ? '<' + (tag || 'span') + ' class="en">' + esc(t) + '</' + (tag || 'span') + '>' : '';
/* Unidades */
const nivel = k => window.NIVELES[k];
function findUnit(id) { for (const k of ORDEN) { const L = nivel(k); const i = L.uds.findIndex(u => u.id === id); if (i >= 0) return { k, L, u: L.uds[i], i }; } return null; }
/* Panel de notas */
function initNotes(titleFn, keyFn) {
  const btn = $('#nbtn'), box = $('#notes'), ta = $('#ntext'), saved = $('#nsaved');
  let tm;
  const load = () => { ta.value = store.get(keyFn()) || ''; $('#ntitle').textContent = titleFn(); saved.textContent = ''; };
  btn.onclick = () => { const open = box.hidden; box.hidden = !open; btn.setAttribute('aria-expanded', open); if (open) { load(); ta.focus(); } };
  $('#nclose').onclick = () => { box.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  ta.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { store.set(keyFn(), ta.value); saved.textContent = 'Guardado'; }, 400); };
  $('#ncopy').onclick = () => { navigator.clipboard && navigator.clipboard.writeText(ta.value); saved.textContent = 'Copiado'; };
  $('#nclear').onclick = () => { if (confirmBox('¿Borrar las notas?')) { ta.value = ''; store.set(keyFn(), ''); saved.textContent = 'Borrado'; } };
  return { refresh() { if (!box.hidden) load(); } };
}
function confirmBox(msg) { try { return window.confirm(msg); } catch (e) { return true; } }
const fmt = s => { s = Math.max(0, Math.round(s)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
