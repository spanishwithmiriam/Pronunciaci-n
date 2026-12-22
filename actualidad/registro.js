// Registro de alumnos. Los nombres y el progreso se guardan SOLO en este navegador, nunca en la web pública.
const R=(()=>{
const KEY='swm-alumnos';
let db={al:{},sel:''},msg='';
try{db=JSON.parse(localStorage.getItem(KEY))||db}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){msg='Este navegador no permite guardar.'}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const cur=()=>db.al[db.sel];
const hoy=()=>new Date().toLocaleDateString('es-ES',{day:'numeric',month:'short',year:'numeric'});
const badge=t=>cur()&&cur().dadas[t]?'<span class="ok">✓ dada</span>':'';
const count=l=>{if(!cur())return'';const n=l.filter(x=>cur().dadas[x.t]).length;return n?`<span class="ok">${n} de ${l.length} dadas</span>`:''};
const opts=()=>`<option value="">Elige alumno…</option>`+Object.keys(db.al).sort().map(n=>`<option ${n===db.sel?'selected':''}>${esc(n)}</option>`).join('');
const bar=t=>{const d=cur()&&cur().dadas[t];return Object.keys(db.al).length?`<div class="bar"><select id="sel" aria-label="Alumno">${opts()}</select>${cur()?`<button data-dada="${esc(t)}" aria-pressed="${!!d}">${d?'✓ Dada el '+d:'Marcar como dada'}</button>`:''}</div>`:''};
const activity=(t,k)=>{const a=ACT[t];if(!a)return'';
 return `<h3>Después de la clase</h3><div class="al">${a.q.map((q,i)=>{const o=[q[1],q[2]];if((i+t.length)%2)o.reverse();
 return `<div class="q">${i+1}. ${q[0]} (${o.map(x=>`<button data-op="${x===q[1]?1:0}">${x}</button>`).join(' / ')})</div>`}).join('')}<p><b>Ahora tú:</b> ${a.w}</p><textarea id="tarea" aria-label="Mi respuesta"></textarea></div>`};
const page=()=>{const ts=S.flatMap(s=>s[3].map(x=>x.t));
 return `<button data-go="">← Temas</button><h2>Mis alumnos</h2><p>Los datos se guardan solo en este navegador. Haz una copia de vez en cuando.</p>
 <div class="bar"><input id="nuevo" placeholder="Nombre del alumno" aria-label="Nombre del alumno"><button data-add>Añadir</button></div>
 ${Object.keys(db.al).sort().map(n=>{const a=db.al[n],d=Object.entries(a.dadas);return `<div class="al"><b>${esc(n)}</b> ${n===db.sel?'<span class="ok">en clase</span>':''}<div>${d.length} de ${ts.length} temas dados</div><progress max="${ts.length}" value="${d.length}"></progress>
 <ul>${d.map(([t,f])=>`<li>${esc(t)} · ${esc(f)}</li>`).join('')}</ul><div class="bar"><button data-sel="${esc(n)}">Dar clase</button><button data-del="${esc(n)}">Borrar</button></div></div>`}).join('')}
 <h3>Copia de seguridad</h3><div class="bar"><button data-exp>Ver copia</button><button data-imp>Restaurar copia</button></div><textarea id="copia" aria-label="Copia de seguridad" placeholder="Aquí aparece la copia, o pega una para restaurarla."></textarea><p role="status">${msg}</p>`};
const click=(b,render)=>{const d=b.dataset;msg='';
 if('op' in d){b.className=d.op==='1'?'si':'no';return true}
 if('add' in d){const n=document.getElementById('nuevo').value.trim();if(n&&!Object.hasOwn(db.al,n)){db.al[n]={dadas:{}};db.sel=n}}
 else if('sel' in d){db.sel=d.sel;save();location.hash='';return true}
 else if('del' in d){if(b.textContent!=='¿Seguro? Borrar'){b.textContent='¿Seguro? Borrar';return true}delete db.al[d.del];if(db.sel===d.del)db.sel=''}
 else if('dada' in d){const a=cur().dadas;a[d.dada]?delete a[d.dada]:a[d.dada]=hoy()}
 else if('exp' in d){const c=document.getElementById('copia');c.value=JSON.stringify(db);c.select();return true}
 else if('imp' in d){try{const x=JSON.parse(document.getElementById('copia').value);if(!x.al||!Object.values(x.al).every(a=>a&&a.dadas))throw 0;db=x}catch(e){msg='Esa copia no es válida.'}}
 else return false;
 save();const y=scrollY;render();scrollTo(0,y);return true};
const bind=k=>{const s=document.getElementById('sel');if(s)s.onchange=()=>{db.sel=s.value;save();dispatchEvent(new Event('hashchange'))};
 const t=document.getElementById('tarea');if(t){const key='tarea-'+(db.sel||'')+'-'+k;try{t.value=localStorage.getItem(key)||''}catch(e){}t.oninput=()=>{try{localStorage.setItem(key,t.value)}catch(e){}}}};
return{badge,count,bar,activity,page,click,bind}})();
