/* Alumnos, notas flotantes y panel de la profesora */
(() => {
  const URL_S = window.SERVIDOR || '';
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch (e) { return d } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} };
  const q = new URLSearchParams(location.search);
  if (q.get('a')) set('swm-dele-alumno', q.get('a'));
  let cod = URL_S ? get('swm-dele-alumno', '') : '';
  let ficha = cod ? get('swm-dele-' + cod + '-ficha', null) : null;
  let clave = '', lista = [], timer = null, actual = null;
  const $ = s => document.querySelector(s);
  const pre = () => 'swm-dele-' + (cod ? cod + '-' : '');
  const post = d => fetch(URL_S, { method: 'POST', body: JSON.stringify(d) }).then(r => r.json());

  const css = document.createElement('style');
  css.textContent = `#nbtn{position:fixed;right:16px;bottom:16px;z-index:40;border-radius:99px}#nbtn[hidden],#np[hidden]{display:none}
#np{position:fixed;z-index:50;background:#fff;display:flex;flex-direction:column;border:2px solid var(--gold);box-shadow:0 0 24px rgba(0,0,0,.12)}
#nh{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;background:var(--cream);color:var(--red);padding:6px 12px;user-select:none;touch-action:none}
#nh button{font-size:12px;font-weight:600;min-height:30px;padding:2px 8px;border-width:1px;color:var(--red);margin-left:4px}#nh button.act{background:var(--red);color:#fff}
#np textarea{flex:1;min-height:0;border:0;border-radius:0;resize:none;padding:10px 14px}
#np.lado{top:0;right:0;bottom:0;width:min(330px,85vw);border-width:0 0 0 3px}
#np.abajo{left:0;right:0;bottom:0;height:200px;border-width:3px 0 0}
#np.flot{right:16px;bottom:16px;width:min(380px,calc(100vw - 32px));height:320px;border-radius:14px;overflow:hidden;resize:both}#np.flot #nh{cursor:move}
.al{border:2px solid var(--line);border-radius:14px;padding:12px 16px;margin:12px 0}.al button[aria-pressed=true]{background:var(--red);color:#fff;border-color:var(--red)}
.al .cl{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.al pre{white-space:pre-wrap;font:inherit;background:var(--cream);border-radius:8px;padding:8px 12px}`;
  document.head.appendChild(css);
  document.body.insertAdjacentHTML('beforeend', `<button id="nbtn" class="btn-red" hidden>📝 Notas</button>
<aside id="np" hidden aria-label="Notas de clase"><div id="nh"><b>📝 Notas</b><span><button data-m="lado">◫ Al lado</button><button data-m="abajo">⬓ Abajo</button><button data-m="flot">❐ Encima</button><button id="nx" aria-label="Cerrar notas">✕</button></span></div><textarea id="notes" aria-label="Notas" placeholder="Palabras nuevas, frases, dudas…"></textarea></aside>`);
  $('.hbtns').insertAdjacentHTML('beforeend', '<span id="quien" class="pill" hidden></span><button id="bProfe">Profesora</button>');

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
  $('#notes').oninput = e => { const n = notas(); n[actual] = e.target.value; set(pre() + 'notas', n); guardar() };
  $('#nh').onpointerdown = e => {
    if (modo !== 'flot' || e.target.closest('button')) return;
    const P = $('#np'), r = P.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    const mv = v => { P.style.left = Math.max(0, Math.min(v.clientX - dx, innerWidth - r.width)) + 'px'; P.style.top = Math.max(0, Math.min(v.clientY - dy, innerHeight - 50)) + 'px'; P.style.right = P.style.bottom = 'auto' };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up) };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  };

  /* ── Seguimiento en tu hoja de Google ── */
  function enviar() {
    if (!timer) return; clearTimeout(timer); timer = null;
    post({ op: 'guardar', a: cod, hechas: get(pre() + 'done', []), notas: notas() }).catch(() => {});
  }
  function guardar() { if (!URL_S || !cod) return; clearTimeout(timer); timer = setTimeout(enviar, 1500) }
  addEventListener('pagehide', enviar);
  function nombre() { const e = $('#quien'); e.hidden = !ficha; e.textContent = ficha ? '👤 ' + ficha.nombre : '' }
  async function cargar() {
    if (!URL_S || !cod) return;
    try {
      const r = await (await fetch(URL_S + '?a=' + encodeURIComponent(cod))).json(); if (!r.ok) return;
      ficha = { nombre: r.nombre, abiertas: r.abiertas }; set(pre() + 'ficha', ficha);
      /* al cargar manda la hoja: recoge lo escrito en otro dispositivo */
      set(pre() + 'done', r.hechas);
      set(pre() + 'notas', Object.assign(notas(), r.notas));
      nombre(); window.route();
    } catch (e) {}
  }
  function usar(a) {
    enviar(); cod = a; set('swm-dele-alumno', a); ficha = a ? get(pre() + 'ficha', null) : null; nombre();
    location.hash = ''; cargar();
  }

  /* ── Panel de la profesora ── */
  const enlace = a => location.origin + location.pathname + '?a=' + a;
  async function pedir(d) {
    const m = $('#pm'); if (m) m.textContent = 'Un momento…';
    try {
      const r = await post(Object.assign({ clave }, d));
      if (!r.ok) { if (m) m.textContent = r.error || 'No ha funcionado.'; return }
      lista = r.alumnos; admin();
    } catch (e) { if (m) m.textContent = 'No se ha podido conectar.' }
  }
  function admin() {
    actual = null; pintar(); const app = $('#app');
    if (!URL_S) { app.innerHTML = '<button onclick="location.hash=\'\'">← Volver</button><h2>Panel de la profesora</h2><div class="box rec">Falta activarlo una vez: hay que pegar <b>apps-script.gs</b> en una hoja de Google, poner allí tu contraseña y copiar la dirección en <b>config.js</b>.</div>'; return }
    if (!clave || !lista) {
      app.innerHTML = '<button onclick="location.hash=\'\'">← Volver</button><h2>Panel de la profesora</h2><form id="pf"><input type="password" id="pc" placeholder="Tu contraseña" autocomplete="current-password" aria-label="Contraseña"> <button class="btn-red">Entrar</button></form><p id="pm" role="status"></p>';
      $('#pf').onsubmit = e => { e.preventDefault(); clave = $('#pc').value; lista = null; pedir({ op: 'lista' }) }; return;
    }
    app.innerHTML = `<button onclick="location.hash=''">← Volver</button> <button id="salir">Cerrar sesión</button><h2>Mis alumnos</h2>
    <form id="nf"><input id="nn" placeholder="Nombre del alumno" aria-label="Nombre del alumno" required> <button class="btn-red">Añadir</button></form><p id="pm" role="status"></p>
    ${lista.map((a, i) => `<div class="al" data-i="${i}"><h3>${esc(a.nombre)}</h3>
      <div>Clases hechas: ${a.hechas.length} de ${C.length}${a.vista ? ' · última vez ' + new Date(a.vista).toLocaleDateString('es-ES') : ''}</div>
      <div>Toca una clase para abrirla o cerrarla:</div>
      <div class="cl">${C.map(c => `<button data-n="${c.n}" aria-pressed="${a.abiertas.includes(c.n)}" title="${esc(c.tema)}">${c.n}${a.hechas.includes(c.n) ? ' ✓' : ''}</button>`).join('')}</div>
      <button data-link>Copiar su enlace</button> <button data-dar>Dar clase con este alumno</button>
      ${Object.entries(a.notas).filter(x => x[1]).map(([n, t]) => `<details><summary>Notas de la clase ${esc(n)}</summary><pre>${esc(t)}</pre></details>`).join('')}</div>`).join('')}`;
    $('#salir').onclick = () => { clave = ''; lista = []; location.hash = '' };
    $('#nf').onsubmit = e => { e.preventDefault(); pedir({ op: 'nuevo', nombre: $('#nn').value }) };
    app.querySelectorAll('.al').forEach(el => {
      const a = lista[el.dataset.i];
      el.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { const n = +b.dataset.n; pedir({ op: 'abrir', a: a.codigo, abiertas: a.abiertas.includes(n) ? a.abiertas.filter(x => x !== n) : a.abiertas.concat(n) }) });
      el.querySelector('[data-link]').onclick = async e => { try { await navigator.clipboard.writeText(enlace(a.codigo)); e.target.textContent = '✓ Copiado' } catch (x) { prompt('Copia el enlace:', enlace(a.codigo)) } };
      el.querySelector('[data-dar]').onclick = () => usar(a.codigo);
    });
  }
  $('#bProfe').onclick = () => location.hash = 'profe';
  nombre();

  window.SWM = {
    activo: !!URL_S, pre, admin, cargar, guardar,
    abiertas: () => ficha ? ficha.abiertas : null,
    notas(n) { actual = n; if (n !== null) $('#notes').value = notas()[n] || ''; pintar() }
  };
})();
