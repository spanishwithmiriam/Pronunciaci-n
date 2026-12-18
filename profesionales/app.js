// Español para profesionales · lógica de la página. El progreso se guarda en el navegador (localStorage).
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const T=(es,en)=>`<span class="t" data-en="${esc(en)}" tabindex="0">${esc(es)}</span>`;
const L=(es,en)=>`${T(es,en)}<span class="en">${esc(en)}</span>`;
const norm=s=>String(s||'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const pct=x=>x==null?'—':Math.round(x*100)+' %';
const fmt=s=>String(s/60|0).padStart(2,'0')+':'+String(s%60).padStart(2,'0');

const MIN={pre:15,cls:50,post:20};
const STG=[['pre','Antes de clase'],['cls','Clase'],['post','Después de clase']];
const BL=[['Calentamiento',5],['Vocabulario y frases clave',10],['Comprensión',10],['Práctica guiada',10],['Simulación real',12],['Cierre',3]];
const SC=[['conf','Confianza al hablar'],['flu','Fluidez'],['comp','Comprensión'],['mot','Motivación']];
const MOODS=['Con calma','Con confianza','Con nervios','Con cansancio','Con ganas de más'];

/* ---------- almacenamiento ---------- */
const KEY='swm-pro-v1';let store={users:{},current:null,en:false},mem=false;
try{const r=localStorage.getItem(KEY);if(r)store=Object.assign(store,JSON.parse(r));localStorage.setItem(KEY,JSON.stringify(store))}catch(e){mem=true}
function save(){try{localStorage.setItem(KEY,JSON.stringify(store))}catch(e){mem=true}}
async function hash(s){try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){let h=5381;for(const c of s)h=(h*33^c.charCodeAt(0))>>>0;return'x'+h}}
const newUser=name=>({name,level:'i1',sector:'general',cs:'',cv:[],ses:{},notes:{},review:{},known:{},log:[],created:Date.now()});

let U=null,view='auth',authMode='in',authErr='',imp=null,impErr='',toastT=null;
let cur={lvl:'i1',i:0,stage:'pre',block:0,quiz:null,gapv:[],gapchk:false,bank:[],flip:{},used:{},codeErr:''};
if(store.current&&store.users[store.current]){U=store.users[store.current];view='home'}

const tier=l=>LV.findIndex(x=>x[0]===l)>>1;
const lvName=l=>LV.find(x=>x[0]===l)[1];
const ses=(k,D=U)=>{const s=D.ses[k]||(D.ses[k]={});s.pre=s.pre||{};s.cls=s.cls||{};s.post=s.post||{};return s};
const secName=(D=U)=>D.sector==='custom'?(D.cs||'Sector propio'):SEC[D.sector].n;
const secVocab=l=>U.sector==='custom'?U.cv:SEC[U.sector].v[tier(l)];
const scenario=l=>U.sector==='custom'?CUSTOM_S[tier(l)].replace('{s}',U.cs||'tu sector'):SEC[U.sector].s[tier(l)];
const unlocked=(l,i)=>i===0||!!ses(l+'-'+(i-1)).cls.done;
const code=k=>{let h=7;for(const c of k)h=(h*31+c.charCodeAt(0))%9000;return String(1000+h)};

/* ---------- cronómetro ---------- */
const tm={left:900,total:900,run:false,id:null};
function stopT(){tm.run=false;clearInterval(tm.id)}
function setT(m){const was=tm.run;stopT();tm.total=tm.left=m*60;if(was)startT();drawT()}
function startT(){if(tm.run)return;if(tm.left<=0)tm.left=tm.total;tm.run=true;tm.id=setInterval(()=>{tm.left--;if(tm.left<=0){tm.left=0;stopT()}drawT()},1000);drawT()}
function drawT(){const e=$('#tm');if(!e)return;e.textContent=fmt(tm.left);e.classList.toggle('end',tm.left===0);$('#tmb').textContent=tm.run?'Pausar':tm.left===0?'Reiniciar':'Empezar';$('#tmp').style.width=(100-tm.left/tm.total*100)+'%'}

/* ---------- vistas ---------- */
function authV(){return `<section class="auth">
<div class="pitch"><p class="eyebrow">Español para profesionales</p><h1>Comunícate en español en tu trabajo y en tus viajes</h1>
<p>Cada sesión tiene tres momentos. Lo que preparas antes lo usas en clase, y lo que usas en clase lo fijas después.</p>
<ol class="method"><li><b>15 min</b><span>Antes de clase</span><em>Vocabulario y objetivo</em></li><li><b>50 min</b><span>Clase con Miriam</span><em>Comprender y hablar</em></li><li><b>20 min</b><span>Después de clase</span><em>Fijar y valorar</em></li></ol></div>
<form class="box" id="authf"><div class="seg"><button type="button" class="${authMode==='in'?'on':''}" data-a="amode" data-m="in">Entrar</button><button type="button" class="${authMode==='up'?'on':''}" data-a="amode" data-m="up">Crear cuenta</button></div>
<label for="un">Usuario</label><input id="un" autocomplete="username" required maxlength="30">
<label for="pw">Contraseña</label><input id="pw" type="password" autocomplete="${authMode==='in'?'current-password':'new-password'}" required minlength="4">
${authErr?`<p class="err">${esc(authErr)}</p>`:''}
<button class="btn" type="submit">${authMode==='in'?'Entrar':'Crear mi cuenta'}</button>
<p class="fine">Tu cuenta y tu progreso se guardan en este dispositivo y en este navegador. Para enviar tu progreso a Miriam, usa la pestaña Informe.</p>
${mem?'<p class="err">Este navegador no permite guardar datos: el progreso se perderá al cerrar la página.</p>':''}
<details><summary>Soy la profesora: abrir el informe de un alumno</summary>${impBox()}</details></form></section>`}
const impBox=()=>`<label for="impt">Pega aquí el informe que te ha enviado tu alumno</label><textarea id="impt" rows="3" placeholder="SWM1:…"></textarea>${impErr?`<p class="err">${esc(impErr)}</p>`:''}<button type="button" class="btn ghost" data-a="imp">Abrir informe</button>`;

function nextStep(){for(const [l] of LV.filter(x=>x[0]===U.level))for(let i=0;i<3;i++){if(!unlocked(l,i))return null;const s=ses(l+'-'+i);for(const [k,n] of STG)if(!s[k].done){if(k==='post'&&!s.cls.done)continue;return{l,i,k,n}}}return null}
function homeV(){const l=U.level,ti=tier(l),nx=nextStep();
const tiers=TIERS.map(([n,d],t)=>`<div class="tier${t===ti?' on':''}"><h3>${n}</h3><p>${d}</p><div class="lvs">${[0,1].map(j=>{const [id,nm]=LV[t*2+j];let c=0;for(let i=0;i<3;i++){const s=ses(id+'-'+i);c+=!!s.pre.done+!!s.cls.done+!!s.post.done}return `<button class="lv${id===l?' on':''}" data-a="lvl" data-l="${id}"><b>${nm}</b><span>${c} de 9 pasos</span></button>`}).join('')}</div></div>`).join('');
const cards=DATA[l].map((se,i)=>{const k=l+'-'+i,s=ses(k),open=unlocked(l,i);
return `<article class="ses${open?'':' locked'}"><p class="eyebrow">Sesión ${i+1}${open?'':' · se desbloquea al terminar la clase anterior'}</p><h3>${L(se.t,se.en)}</h3><p class="goal">${esc(se.goal)}</p>
<div class="steps">${STG.map(([sk,sn])=>{const lock=!open||(sk==='post'&&!s.cls.done);return `<button class="step${s[sk].done?' ok':''}" data-a="open" data-i="${i}" data-s="${sk}" ${!open?'disabled':''}><b>${sn}</b><span>${MIN[sk]} min · ${s[sk].done?'hecho':lock?'bloqueado':'pendiente'}</span></button>`}).join('')}</div></article>`}).join('');
return `<section><p class="eyebrow">Hola, ${esc(U.name)}</p><h1>Tu itinerario</h1>
${nx?`<div class="next"><div><b>Tu siguiente paso</b><span>Sesión ${nx.i+1} · ${nx.n} · ${MIN[nx.k]} min</span></div><button class="btn" data-a="open" data-i="${nx.i}" data-s="${nx.k}">Continuar</button></div>`:''}
<h2>Nivel</h2><div class="tiers">${tiers}</div>
<h2>Sector</h2><div class="sector"><label for="sector">El vocabulario y las simulaciones se adaptan a tu sector</label><select id="sector" data-c="sector">${Object.entries(SEC).map(([k,v])=>`<option value="${k}"${U.sector===k?' selected':''}>${esc(v.n)}</option>`).join('')}<option value="custom"${U.sector==='custom'?' selected':''}>Sector específico (escríbelo tú)</option></select>
${U.sector==='custom'?`<div class="custom"><label for="cs">Tu sector</label><input id="cs" data-i="cs" value="${esc(U.cs)}" placeholder="Por ejemplo: arquitectura, logística, derecho…" maxlength="40">
<p class="fine">Añade aquí el vocabulario de tu sector. Aparecerá en tus tarjetas y en tus tests.</p>
<div class="addv"><input id="cves" placeholder="Palabra en español" aria-label="Palabra en español" maxlength="40"><input id="cven" placeholder="In English" aria-label="Traducción en inglés" maxlength="40"><button class="btn sm" data-a="addv">Añadir</button></div>
<ul class="cv">${U.cv.map(([a,b],i)=>`<li>${T(a,b)} <span class="en">${esc(b)}</span><button class="x" data-a="delv" data-n="${i}" aria-label="Quitar ${esc(a)}">×</button></li>`).join('')||'<li class="fine">Todavía no hay palabras.</li>'}</ul></div>`:''}</div>
<h2>Sesiones de ${lvName(l)}</h2><div class="seslist">${cards}</div></section>`}

function mkQuiz(se,l,dir){const pool=[...se.v,...secVocab(l)].filter(p=>p&&p[0]&&p[1]);const rev=Object.entries(U.review).filter(([a])=>!pool.some(p=>p[0]===a)).slice(0,2);
const items=shuffle(pool).slice(0,5-rev.length).concat(rev);const all=pool.concat(rev);
return shuffle(items).map(([es,en])=>{const wrong=shuffle(all.filter(p=>p[0]!==es)).slice(0,2);const o=shuffle([[es,en],...wrong]);
return{es,en,p:dir==='pre'?`¿Qué significa «${es}»?`:`¿Cómo se dice “${en}”?`,o:o.map(x=>dir==='pre'?x[1]:x[0]),a:o.findIndex(x=>x[0]===es),sel:null}})}
const quizV=()=>cur.quiz.map((it,qi)=>`<div class="q"><p>${qi+1}. ${esc(it.p)}</p><div class="opts">${it.o.map((o,oi)=>`<button data-a="qa" data-q="${qi}" data-o="${oi}" class="${it.sel==null?'':oi===it.a?'good':oi===it.sel?'bad':''}"${it.sel!=null?' disabled':''}>${esc(o)}</button>`).join('')}</div></div>`).join('');
const quizScore=()=>{const d=cur.quiz.filter(x=>x.sel!=null);return d.length?d.filter(x=>x.sel===x.a).length/cur.quiz.length:null};
const cardsV=list=>`<div class="cards">${list.map(([es,en])=>{const st=U.known[es]?'k':U.review[es]?'r':'';return `<div class="card ${st}"><button class="face" data-a="flip" data-k="${esc(es)}"><b>${esc(es)}</b><span class="${cur.flip[es]?'':'hid'}">${esc(en)}</span></button><div class="mk"><button data-a="mark" data-k="${esc(es)}" data-e="${esc(en)}" data-m="k" class="${st==='k'?'on':''}">La sé</button><button data-a="mark" data-k="${esc(es)}" data-e="${esc(en)}" data-m="r" class="${st==='r'?'on':''}">A repasar</button></div></div>`}).join('')}</div>`;
const pairs=list=>`<ul class="pairs">${list.map(([a,b])=>`<li>${L(a,b)}</li>`).join('')}</ul>`;

function preV(se,S,l){const rv=Object.entries(U.review).slice(0,6),sv=secVocab(l);
return `<div class="blk"><h2>1. Tu objetivo</h2><p>${esc(se.goal)}</p><label for="goal">¿Qué quieres conseguir tú en esta sesión?</label><input id="goal" data-i="goal" value="${esc(S.pre.goal||'')}" placeholder="Por ejemplo: presentarme sin leer" maxlength="140"></div>
${rv.length?`<div class="blk"><h2>2. Repaso de sesiones anteriores</h2><p class="fine">Palabras que marcaste para repasar o que fallaste. Dilas en voz alta.</p>${pairs(rv)}</div>`:''}
<div class="blk"><h2>${rv.length?3:2}. Vocabulario de la sesión</h2><p class="fine">Toca cada tarjeta para ver la traducción. Marca las que ya sabes y las que quieres repasar.</p>${cardsV(se.v)}
${sv.length?`<h3>De tu sector: ${esc(secName())}</h3>${cardsV(sv)}`:''}</div>
<div class="blk"><h2>${rv.length?4:3}. Frases que vas a usar en clase</h2><p class="fine">Léelas en voz alta dos veces.</p>${pairs(se.f)}</div>
<div class="blk"><h2>${rv.length?5:4}. Mini test</h2>${quizV()}</div>
<div class="end"><button class="btn" data-a="fin">Terminar la preparación</button></div>`}

function clsV(se,S,l){const b=cur.block,k=l+'-'+cur.i,sv=secVocab(l);let c='';
if(b===0)c=`<p class="big">${esc(se.k[0])}</p>${S.pre.goal?`<p class="note">Objetivo personal: ${esc(S.pre.goal)}</p>`:''}${S.pre.done?'':'<p class="note">La preparación de antes de clase está pendiente. Podéis repasar el vocabulario en el bloque siguiente.</p>'}<p class="fine">Objetivo de la sesión: ${esc(se.goal)}</p>`;
if(b===1)c=`<h3>Vocabulario</h3>${pairs(se.v)}${sv.length?`<h3>De tu sector: ${esc(secName())}</h3>${pairs(sv)}`:''}<h3>Frases clave</h3>${pairs(se.f)}`;
if(b===2){const an=S.cls.ans||[];c=`<p class="text">${se.x.map(([a,e])=>T(a,e)).join(' ')}</p><div class="entext en">${se.x.map(x=>esc(x[1])).join(' ')}</div>${se.q.map(([q,o,a],qi)=>`<div class="q"><p>${qi+1}. ${esc(q)}</p><div class="opts">${o.map((x,oi)=>`<button data-a="ca" data-q="${qi}" data-o="${oi}" class="${an[qi]==null?'':oi===a?'good':oi===an[qi]?'bad':''}"${an[qi]!=null?' disabled':''}>${esc(x)}</button>`).join('')}</div></div>`).join('')}`}
if(b===3)c=`<ol class="talk">${se.k.map(x=>`<li>${esc(x)}</li>`).join('')}</ol><h3>Apóyate en estas frases</h3>${pairs(se.f)}`;
if(b===4)c=`<p class="big">${esc(scenario(l))}</p><h3>Usa al menos tres frases clave. Toca cada una cuando la uses.</h3><div class="chips">${se.f.map(([a,e],n)=>`<button class="chip${cur.used[n]?' on':''}" data-a="used" data-n="${n}">${T(a,e)}</button>`).join('')}</div>`;
if(b===5)c=`<p class="big">¿Qué tres cosas te llevas de hoy?</p><p>Escríbelas en tus notas. Las verás en tu informe.</p><button class="btn ghost" data-a="notes">Abrir notas</button>
<div class="codebox"><span>Código de esta clase</span><b>${code(k)}</b><p class="fine">Al terminar la clase se desbloquea el repaso de después. Si tu alumno trabaja en otro dispositivo, díctale este código para que lo desbloquee allí.</p></div>
<div class="end"><button class="btn" data-a="fin">Terminar la clase</button></div>`;
return `<div class="blocks">${BL.map(([n,m],j)=>`<button class="${j===b?'on':''}" data-a="blk" data-n="${j}"><b>${j+1}. ${n}</b><span>${m} min</span></button>`).join('')}</div>
<div class="blk"><h2>${BL[b][0]}</h2>${c}</div>
<div class="pn"><button class="btn ghost" data-a="blk" data-n="${b-1}"${b===0?' disabled':''}>← Anterior</button>${b<5?`<button class="btn" data-a="blk" data-n="${b+1}">Siguiente bloque →</button>`:''}</div>`}

function postV(se,S,l){const k=l+'-'+cur.i;
if(!S.cls.done)return `<div class="blk lockbox"><h2>Este repaso se desbloquea al terminar la clase</h2><p>Si ya has tenido la clase con Miriam, escribe el código que te ha dado.</p><div class="addv"><input id="ucode" inputmode="numeric" maxlength="4" placeholder="Código de 4 cifras" aria-label="Código de la clase"><button class="btn" data-a="ucode">Desbloquear</button></div>${cur.codeErr?`<p class="err">${esc(cur.codeErr)}</p>`:''}</div>`;
const sf=S.post.self||{};
return `<div class="blk"><h2>1. Completa las frases</h2><div class="chips bank">${cur.bank.map(x=>`<span class="chip">${esc(x)}</span>`).join('')}</div>
${se.g.map(([s,a],gi)=>{const [x,y]=s.split('___'),v=cur.gapv[gi]||'',r=cur.gapchk?(norm(v)===norm(a)?'good':'bad'):'';return `<p class="gap ${r}">${esc(x)}<input id="gap${gi}" data-i="gap" data-g="${gi}" value="${esc(v)}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Hueco ${gi+1}">${esc(y)}${r==='bad'?` <em>→ ${esc(a)}</em>`:''}</p>`}).join('')}
<button class="btn ghost" data-a="chk">Comprobar</button></div>
<div class="blk"><h2>2. Del inglés al español</h2>${quizV()}</div>
<div class="blk"><h2>3. Ahora tú</h2><label for="wr">Escribe tres frases sobre tu trabajo con el vocabulario de hoy. Después, dilas en voz alta.</label><textarea id="wr" data-i="wr" rows="4">${esc(S.post.wr||'')}</textarea></div>
<div class="blk"><h2>4. ¿Cómo ha ido?</h2>${SC.map(([id,n])=>`<div class="scale"><span>${n}</span><div>${[1,2,3,4,5].map(v=>`<button class="${sf[id]===v?'on':''}" data-a="rate" data-k="${id}" data-v="${v}" aria-label="${n}: ${v} de 5">${v}</button>`).join('')}</div></div>`).join('')}
<p class="fine">1 = muy poca · 5 = mucha</p><h3>¿Cómo te has sentido en la clase?</h3><div class="chips">${MOODS.map(m=>`<button class="chip${S.post.mood===m?' on':''}" data-a="mood" data-m="${m}">${m}</button>`).join('')}</div></div>
<div class="end"><button class="btn" data-a="fin">Terminar la sesión</button></div>`}

function sesV(){const {lvl:l,i,stage}=cur,se=DATA[l][i],S=ses(l+'-'+i);
return `<section><button class="link" data-a="nav" data-v="home">← Todas las sesiones</button>
<p class="eyebrow">${lvName(l)} · Sesión ${i+1} · ${esc(secName())}</p><h1>${L(se.t,se.en)}</h1>
<div class="tabs">${STG.map(([k,n])=>`<button class="${stage===k?'on':''}${S[k].done?' ok':''}" data-a="stage" data-s="${k}"><b>${n}</b><span>${MIN[k]} min${S[k].done?' · hecho':''}</span></button>`).join('')}</div>
<div class="timer"><span id="tm">00:00</span><button class="btn sm" id="tmb" data-a="tmt">Empezar</button><button class="btn ghost sm" data-a="tmr">Reiniciar</button><div class="bar"><i id="tmp"></i></div></div>
${stage==='pre'?preV(se,S,l):stage==='cls'?clsV(se,S,l):postV(se,S,l)}</section>`}

function stats(D){const o={st:0,done:0,v:[],c:[],p:[],emo:[],goals:[],wr:[]};
for(const k in D.ses){const s=ses(k,D);if(s.pre.done){o.st++;if(s.pre.score!=null)o.v.push(s.pre.score);if(s.pre.goal)o.goals.push([k,s.pre.goal])}
if(s.cls.done){o.st++;if(s.cls.comp!=null)o.c.push(s.cls.comp)}
if(s.post.done){o.st++;o.done++;if(s.post.score!=null)o.p.push(s.post.score);if(s.post.wr)o.wr.push([k,s.post.wr]);o.emo.push({k,ts:s.post.ts,mood:s.post.mood,...(s.post.self||{})})}}
o.emo.sort((a,b)=>a.ts-b.ts);o.mins=(D.log||[]).reduce((a,x)=>a+x.mins,0);o.acc=avg([...o.v,...o.c,...o.p]);
o.self=Object.fromEntries(SC.map(([id])=>[id,avg(o.emo.map(e=>e[id]).filter(Boolean))]));return o}
const sesTitle=k=>{const [l,i]=k.split('-');return DATA[l]&&DATA[l][i]?`${lvName(l)} · ${DATA[l][i].t}`:k};
function chart(emo){const S=[['conf','Confianza','#b3070f'],['flu','Fluidez','#1f6f78'],['mot','Motivación','#c98a00']];
if(!emo.length)return '<p class="empty">Aquí verás cómo cambian tu confianza, tu fluidez y tu motivación cuando termines tu primera sesión.</p>';
const W=560,H=190,x=i=>emo.length===1?W/2:44+i*(W-70)/(emo.length-1),y=v=>H-28-(v-1)*(H-50)/4;
return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolución de la autoevaluación por sesión">${[1,2,3,4,5].map(v=>`<line x1="34" x2="${W-10}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="24" y="${y(v)+4}" class="ax">${v}</text>`).join('')}
${emo.map((e,i)=>`<text x="${x(i)}" y="${H-6}" class="ax mid">${i+1}</text>`).join('')}
${S.map(([id,,c])=>{const pts=emo.map((e,i)=>e[id]?[x(i),y(e[id])]:null).filter(Boolean);return `<polyline points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="2.5"/>${pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${c}"/>`).join('')}`}).join('')}</svg>
<div class="legend">${S.map(([,n,c])=>`<span><i style="background:${c}"></i>${n}</span>`).join('')}<span class="fine">Eje horizontal: sesiones terminadas, en orden</span></div>`}
function progV(D,ro){const o=stats(D),rv=Object.entries(D.review||{}),moods={};o.emo.forEach(e=>{if(e.mood)moods[e.mood]=(moods[e.mood]||0)+1});
const bars=[['Vocabulario (test de antes de clase)',avg(o.v)],['Comprensión (preguntas de clase)',avg(o.c)],['Uso en contexto (repaso de después)',avg(o.p)],...SC.map(([id,n])=>[n+' (autoevaluación)',o.self[id]==null?null:o.self[id]/5])];
return `<section>${ro?`<div class="next"><div><b>Informe de ${esc(D.name)}</b><span>Vista de solo lectura</span></div><button class="btn ghost" data-a="impx">Cerrar informe</button></div>`:''}
<p class="eyebrow">${lvName(D.level)} · ${esc(secName(D))}</p><h1>Progreso${ro?' de '+esc(D.name):''}</h1>
<div class="tiles"><div><b>${o.st}<small> de 54</small></b><span>pasos completados</span></div><div><b>${o.done}</b><span>sesiones terminadas</span></div><div><b>${o.mins}</b><span>minutos de trabajo</span></div><div><b>${pct(o.acc)}</b><span>acierto medio</span></div><div><b>${Object.keys(D.known||{}).length}</b><span>palabras que ya sabe</span></div></div>
<h2>Mapa del curso</h2><div class="map">${LV.map(([id,n])=>`<div><span>${n}</span><div>${[0,1,2].map(i=>{const s=ses(id+'-'+i,D);return `<i title="Sesión ${i+1}" class="${['pre','cls','post'].map(k=>s[k].done?'d':'').join(' ')}"><u class="${s.pre.done?'d':''}"></u><u class="${s.cls.done?'d':''}"></u><u class="${s.post.done?'d':''}"></u></i>`}).join('')}</div></div>`).join('')}</div><p class="fine">Cada sesión tiene tres pasos: antes, clase y después.</p>
<h2>Habilidades</h2><div class="skills">${bars.map(([n,v])=>`<div><span>${n}</span><div class="bar"><i style="width:${v==null?0:Math.round(v*100)}%"></i></div><b>${pct(v)}</b></div>`).join('')}</div>
<h2>Cómo se siente al comunicarse</h2>${chart(o.emo)}
${Object.keys(moods).length?`<div class="chips">${Object.entries(moods).map(([m,n])=>`<span class="chip on">${esc(m)} · ${n}</span>`).join('')}</div>`:''}
<h2>Palabras para repasar</h2>${rv.length?`<ul class="pairs">${rv.map(([a,b])=>`<li>${L(a,b)}</li>`).join('')}</ul>`:'<p class="empty">No hay palabras pendientes.</p>'}
${o.goals.length?`<h2>Objetivos personales</h2><ul class="plain">${o.goals.map(([k,g])=>`<li><b>${esc(sesTitle(k))}</b> ${esc(g)}</li>`).join('')}</ul>`:''}
${o.wr.length?`<h2>Frases escritas</h2><ul class="plain">${o.wr.map(([k,g])=>`<li><b>${esc(sesTitle(k))}</b> ${esc(g)}</li>`).join('')}</ul>`:''}
${ro&&Object.keys(D.notes||{}).length?`<h2>Notas</h2><ul class="plain">${Object.entries(D.notes).filter(x=>x[1]).map(([k,g])=>`<li><b>${esc(k==='general'?'Generales':sesTitle(k))}</b> ${esc(g)}</li>`).join('')}</ul>`:''}</section>`}

function reportText(){const o=stats(U),d={...U};delete d.pw;delete d.salt;
const b=btoa(unescape(encodeURIComponent(JSON.stringify(d))));
return `INFORME DE PROGRESO · Español para profesionales
Alumno: ${U.name}
Nivel: ${lvName(U.level)} · Sector: ${secName()}
Pasos completados: ${o.st} de 54 · Sesiones terminadas: ${o.done}
Minutos de trabajo: ${o.mins} · Acierto medio: ${pct(o.acc)}
Autoevaluación media (de 1 a 5): ${SC.map(([id,n])=>n+' '+(o.self[id]==null?'—':o.self[id].toFixed(1))).join(' · ')}
Palabras para repasar: ${Object.keys(U.review).join(', ')||'ninguna'}

Código para abrir el informe completo:
SWM1:${b}`}
const repV=()=>`<section><p class="eyebrow">Para tu profesora</p><h1>Informe</h1><p>Copia este informe y envíaselo a Miriam. Con el código del final, ella puede abrir tu pantalla de progreso completa en su ordenador.</p>
<textarea id="rep" rows="12" readonly>${esc(reportText())}</textarea><div class="pn"><button class="btn" data-a="copy">Copiar informe</button></div>
<h2>Abrir el informe de un alumno</h2><div class="box wide">${impBox()}</div></section>`;

/* ---------- pintar ---------- */
function render(){const a=$('#app');document.body.classList.toggle('in',!!U);document.body.classList.toggle('enon',!!store.en);
document.querySelectorAll('[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===view));
$('#who').textContent=U?U.name:'';$('#enb').setAttribute('aria-pressed',!!store.en);
a.innerHTML=imp?progV(imp,true):!U?authV():view==='ses'?sesV():view==='prog'?progV(U):view==='rep'?repV():homeV();
drawT();syncNotes()}
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),2600)}
const nkey=()=>view==='ses'?cur.lvl+'-'+cur.i:'general';
function syncNotes(){if(!U)return;const k=nkey(),ta=$('#nta');if(ta.dataset.k!==k||document.activeElement!==ta){ta.dataset.k=k;ta.value=U.notes[k]||''}$('#nlab').textContent=k==='general'?'Notas generales':'Sesión: '+DATA[cur.lvl][cur.i].t}
function openStage(i,s){const l=U.level;cur={lvl:l,i:+i,stage:s,block:0,quiz:null,gapv:[],gapchk:false,bank:[],flip:{},used:{},codeErr:''};prep();view='ses';render();scrollTo(0,0)}
function prep(){const se=DATA[cur.lvl][cur.i];stopT();cur.quiz=cur.stage==='cls'?null:mkQuiz(se,cur.lvl,cur.stage);cur.bank=shuffle(se.g.map(x=>x[1]));cur.gapv=[];cur.gapchk=false;setT(cur.stage==='cls'?BL[cur.block][1]:MIN[cur.stage])}
function logMin(k,st){U.log.push({ts:Date.now(),k,st,mins:MIN[st]})}
function learn(es,en,ok){if(ok){U.known[es]=1;delete U.review[es]}else{U.review[es]=en;delete U.known[es]}}

const A={
amode(d){authMode=d.m;authErr='';render()},
nav(d){imp=null;view=d.v;stopT();render();scrollTo(0,0)},
out(){U=null;store.current=null;save();view='auth';stopT();document.body.classList.remove('dock','notes');render()},
en(){store.en=!store.en;save();render()},
lvl(d){U.level=d.l;save();render()},
open(d){openStage(d.i,d.s)},
stage(d){cur.stage=d.s;cur.block=0;prep();render()},
tmt(){tm.run?stopT():startT();drawT()},
tmr(){stopT();tm.left=tm.total;drawT()},
flip(d){cur.flip[d.k]=!cur.flip[d.k];render()},
mark(d){learn(d.k,d.e,d.m==='k');cur.flip[d.k]=true;save();render()},
qa(d){const it=cur.quiz[d.q];it.sel=+d.o;learn(it.es,it.en,it.sel===it.a);save();render()},
ca(d){const S=ses(nkey());(S.cls.ans=S.cls.ans||[])[d.q]=+d.o;save();render()},
blk(d){const n=+d.n;if(n<0||n>5)return;cur.block=n;setT(BL[n][1]);render();scrollTo(0,0)},
used(d){cur.used[d.n]=!cur.used[d.n];render()},
chk(){cur.gapchk=true;render()},
rate(d){const S=ses(nkey());(S.post.self=S.post.self||{})[d.k]=+d.v;save();render()},
mood(d){ses(nkey()).post.mood=d.m;save();render()},
ucode(){const k=nkey(),v=$('#ucode').value.trim();if(v===code(k)){const S=ses(k);S.cls.done=true;S.cls.ts=Date.now();S.cls.byCode=true;logMin(k,'cls');save();cur.codeErr='';prep();toast('Repaso desbloqueado')}else cur.codeErr='Ese código no corresponde a esta clase. Revísalo con Miriam.';render()},
fin(){const k=nkey(),S=ses(k),se=DATA[cur.lvl][cur.i],st=cur.stage,first=!S[st].done;S[st].done=true;S[st].ts=Date.now();
if(st==='pre')S.pre.score=quizScore();
if(st==='cls'){const an=S.cls.ans||[];S.cls.comp=an.filter(x=>x!=null).length?se.q.filter((q,i)=>an[i]===q[2]).length/se.q.length:null}
if(st==='post'){const g=se.g.filter((x,i)=>norm(cur.gapv[i])===norm(x[1])).length,qs=cur.quiz.filter(x=>x.sel===x.a).length;S.post.score=(g+qs)/(se.g.length+cur.quiz.length)}
if(first)logMin(k,st);save();stopT();
if(st==='pre'){toast('Preparación terminada. Ya puedes ir a clase.');view='home'}
else if(st==='cls'){toast('Clase terminada. El repaso de después ya está desbloqueado.');cur.stage='post';prep()}
else{toast('Sesión completada');view='prog'}
render();scrollTo(0,0)},
addv(){const a=$('#cves').value.trim(),b=$('#cven').value.trim();if(a&&b){U.cv.push([a,b]);save();render();$('#cves').focus()}},
delv(d){U.cv.splice(+d.n,1);save();render()},
notes(){document.body.classList.toggle('notes');syncNotes()},
dock(){document.body.classList.toggle('dock');const n=$('#notes');n.style.left=n.style.top='';},
copy(){const t=$('#rep');t.select();(navigator.clipboard?navigator.clipboard.writeText(t.value):Promise.reject()).then(()=>toast('Informe copiado')).catch(()=>toast('Selecciona el texto y cópialo a mano'))},
imp(){const m=($('#impt').value||'').match(/SWM1:([A-Za-z0-9+/=]+)/);try{if(!m)throw 0;const d=JSON.parse(decodeURIComponent(escape(atob(m[1]))));if(!d.ses||!d.level||!DATA[d.level])throw 0;if(d.sector!=='custom'&&!SEC[d.sector])d.sector='general';imp=d;impErr=''}catch(e){impErr='No se ha podido leer el informe. Copia el texto completo, incluido el código SWM1.'}render();scrollTo(0,0)},
impx(){imp=null;render()}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled&&A[b.dataset.a]){if(b.type!=='submit')e.preventDefault();A[b.dataset.a](b.dataset)}
const t=e.target.closest('.t');if(t)showTr(t)});
document.addEventListener('submit',async e=>{e.preventDefault();if(e.target.id!=='authf')return;const name=$('#un').value.trim(),pw=$('#pw').value,id=norm(name);if(!id||pw.length<4){authErr='Escribe un usuario y una contraseña de al menos 4 caracteres.';return render()}
const ex=store.users[id];
if(authMode==='up'){if(ex){authErr='Ese usuario ya existe en este dispositivo. Entra con tu contraseña.';return render()}const u=newUser(name);u.salt=Math.random().toString(36).slice(2);u.pw=await hash(u.salt+pw);store.users[id]=u;U=u}
else{if(!ex||ex.pw!==await hash(ex.salt+pw)){authErr='Usuario o contraseña incorrectos. Si es tu primera vez en este dispositivo, crea tu cuenta.';return render()}U=ex}
store.current=id;authErr='';save();view='home';render()});
let saveT;document.addEventListener('input',e=>{const el=e.target,i=el.dataset.i;if(!U||!i)return;
if(i==='goal')ses(nkey()).pre.goal=el.value;if(i==='wr')ses(nkey()).post.wr=el.value;if(i==='gap')cur.gapv[el.dataset.g]=el.value;if(i==='cs')U.cs=el.value;if(i==='notes')U.notes[el.dataset.k]=el.value;
clearTimeout(saveT);saveT=setTimeout(save,400)});
document.addEventListener('change',e=>{if(e.target.dataset.c==='sector'){U.sector=e.target.value;save();render()}});

/* traducción al pasar el cursor o al tocar */
function showTr(t){const b=$('#tr');b.querySelector('b').textContent=t.textContent;b.querySelector('span').textContent=t.dataset.en;b.classList.add('on')}
document.addEventListener('mouseover',e=>{const t=e.target.closest&&e.target.closest('.t');if(t)showTr(t)});
document.addEventListener('focusin',e=>{const t=e.target.closest&&e.target.closest('.t');if(t)showTr(t)});
$('#tr').querySelector('button').addEventListener('click',()=>$('#tr').classList.remove('on'));

/* notas: ventana que se arrastra o se acopla al lateral */
(()=>{const n=$('#notes'),h=$('#nhead');let d=null;
h.addEventListener('pointerdown',e=>{if(e.target.closest('button')||document.body.classList.contains('dock'))return;const r=n.getBoundingClientRect();d={x:e.clientX-r.left,y:e.clientY-r.top};h.setPointerCapture(e.pointerId)});
h.addEventListener('pointermove',e=>{if(!d)return;n.style.left=Math.max(0,Math.min(innerWidth-80,e.clientX-d.x))+'px';n.style.top=Math.max(0,Math.min(innerHeight-44,e.clientY-d.y))+'px';n.style.right='auto';n.style.bottom='auto'});
h.addEventListener('pointerup',()=>d=null);h.addEventListener('pointercancel',()=>d=null)})();
render();
