/* Alumnos, seguimiento y notas flotantes */
(() => {
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch (e) { return d } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} };
  let alumnos = get('swm-dele-alumnos', []), quien = get('swm-dele-quien', ''), actual = null;
  const $ = s => document.querySelector(s);
  const de = n => 'swm-dele-' + (n ? n + '-' : '');
  const pre = () => de(quien);

  const css = document.createElement('style');
  css.textContent = `#nbtn{position:fixed;right:16px;bottom:16px;z-index:40;border-radius:99px}#nbtn[hidden],#np[hidden]{display:none}
#np{position:fixed;z-index:50;background:#fff;display:flex;flex-direction:column;border:2px solid var(--gold);box-shadow:0 0 24px rgba(0,0,0,.12)}
#nh{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;background:var(--cream);color:var(--red);padding:6px 12px;user-select:none;touch-action:none}
#nh button{font-size:12px;font-weight:600;min-height:30px;padding:2px 8px;border-width:1px;color:var(--red);margin-left:4px}#nh button.act{background:var(--red);color:#fff}
#np textarea{flex:1;min-height:0;border:0;border-radius:0;resize:none;padding:10px 14px}
#np.lado{top:0;right:0;bottom:0;width:min(330px,85vw);border-width:0 0 0 3px}
#np.abajo{left:0;right:0;bottom:0;height:200px;border-width:3px 0 0}
#np.flot{right:16px;bottom:16px;width:min(380px,calc(100vw - 32px));height:320px;border-radius:14px;overflow:hidden;resize:both}#np.flot #nh{cursor:move}
.al{border:2px solid var(--line);border-radius:14px;padding:12px 16px;margin:12px 0}.al h3{margin-top:0}.al .cl{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
.al .cl button[aria-pressed=true]{background:#d9f2df;border-color:var(--ok);color:#134d24;font-weight:600}
#quien{font:inherit;font-size:15px;min-height:42px;padding:4px 10px;border-radius:10px;border:2px solid var(--gold);background:#fff;color:var(--ink)}`;
  document.head.appendChild(css);
  document.body.insertAdjacentHTML('beforeend', `<button id="nbtn" class="btn-red" hidden>📝 Notas</button>
<aside id="np" hidden aria-label="Notas de clase"><div id="nh"><b>📝 Notas</b><span><button data-m="lado">◫ Al lado</button><button data-m="abajo">⬓ Abajo</button><button data-m="flot">❐ Encima</button><button id="nx" aria-label="Cerrar notas">✕</button></span></div><textarea id="notes" aria-label="Notas" placeholder="Palabras nuevas, frases, dudas…"></textarea></aside>`);
  $('.hbtns').insertAdjacentHTML('beforeend', '<select id="quien" aria-label="Alumno"></select><button id="bSeg">Seguimiento</button>');

  /* ── Notas: una por clase y alumno ── */
  let modo = get('swm-dele-nm', 'lado'), abierto = get('swm-dele-no', false);
  const notas = () => get(pre() + 'notas', {});
  function pintar() {
    const P = $('#np'), on = actual !== null && abierto;
    P.hidden = !on; $('#nbtn').hidden = actual === null || abierto;
    const m = innerWidth <= 900 && modo === 'lado' ? 'abajo' : modo; P.className = m; P.style.cssText = '';
    P.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('act', b.dataset.m === modo));
    document.body.style.paddingRight = on && m === 'lado' ? P.offsetWidth + 'px' : '';
    document.body.style.paddingBottom = on && m === 'abajo' ? P.offsetHeight + 'px' : '';
  }
  const ver = v => { abierto = v; set('swm-dele-no', v); pintar() };
  $('#nbtn').onclick = () => ver(true); $('#nx').onclick = () => ver(false); addEventListener('resize', pintar);
  document.querySelectorAll('#np [data-m]').forEach(b => b.onclick = () => { modo = b.dataset.m; set('swm-dele-nm', modo); pintar() });
  $('#notes').oninput = e => { const n = notas(); n[actual] = e.target.value; set(pre() + 'notas', n) };
  $('#nh').onpointerdown = e => {
    if (modo !== 'flot' || e.target.closest('button')) return;
    const P = $('#np'), r = P.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    const mv = v => { P.style.left = Math.max(0, Math.min(v.clientX - dx, innerWidth - r.width)) + 'px'; P.style.top = Math.max(0, Math.min(v.clientY - dy, innerHeight - 50)) + 'px'; P.style.right = P.style.bottom = 'auto' };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up) };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  };

  /* ── Alumnos y seguimiento (se guarda en este navegador) ── */
  function selector() {
    $('#quien').replaceChildren(new Option('Sin nombre', ''), ...alumnos.map(n => new Option(n, n, false, n === quien)));
  }
  function usar(n) { quien = n; set('swm-dele-quien', n); selector(); window.route() }
  $('#quien').onchange = e => usar(e.target.value);
  function seguimiento() {
    actual = null; pintar(); const app = $('#app');
    app.innerHTML = `<button onclick="location.hash=''">← Volver</button><h2>Seguimiento de alumnos</h2>
    <form id="nf"><input id="nn" placeholder="Nombre del alumno" aria-label="Nombre del alumno" maxlength="40" required> <button class="btn-red">Añadir</button></form>
    <p>Toca una clase para marcarla como hecha. Se guarda en este navegador.</p>
    ${alumnos.map((n, i) => { const h = get(de(n) + 'done', []); return `<div class="al" data-i="${i}"><h3>${esc(n)} · ${h.filter(x => C.some(c => c.n === x && !c.extra)).length} de ${C.filter(c => !c.extra).length}</h3>
      <div class="cl">${C.map(c => `<button data-n="${c.n}" aria-pressed="${h.includes(c.n)}" title="${esc(c.tema)}">${h.includes(c.n) ? '✓ ' : ''}${c.extra ? 'Extra' : c.n}. ${esc(c.tema)}</button>`).join('')}</div>
      <button data-dar class="btn-red">Dar clase con este alumno</button></div>` }).join('')}`;
    $('#nf').onsubmit = e => {
      e.preventDefault(); const n = $('#nn').value.trim(); if (!n) return;
      if (!alumnos.includes(n)) { alumnos = alumnos.concat(n); set('swm-dele-alumnos', alumnos) }
      selector(); seguimiento();
    };
    app.querySelectorAll('.al').forEach(el => {
      const n = alumnos[el.dataset.i];
      el.querySelectorAll('[data-n]').forEach(b => b.onclick = () => {
        const c = +b.dataset.n, h = get(de(n) + 'done', []);
        set(de(n) + 'done', h.includes(c) ? h.filter(x => x !== c) : h.concat(c)); seguimiento();
      });
      el.querySelector('[data-dar]').onclick = () => { location.hash = ''; usar(n) };
    });
  }
  $('#bSeg').onclick = () => location.hash = 'seguimiento';
  selector();

  window.SWM = {
    pre, seguimiento,
    notas(n) { actual = n; if (n !== null) $('#notes').value = notas()[n] || ''; pintar() }
  };
})();
