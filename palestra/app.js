// Diario di ghisa: stato locale (localStorage) + copia nel database dell'artifact.
{
const $=s=>document.querySelector(s), app=$('#app'), dlg=$('#dlg');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=(v,d=2)=>(+v||0).toLocaleString('it-IT',{maximumFractionDigits:d});
const num=v=>{const x=parseFloat(String(v).replace(',','.'));return isFinite(x)&&x>=0?x:0};
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const giorno=(d=new Date())=>{d=new Date(d);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const daGiorno=s=>{const[a,m,g]=s.split('-');return new Date(+a,m-1,+g,12)};
const data=(s,o={weekday:'short',day:'numeric',month:'short'})=>daGiorno(s).toLocaleDateString('it-IT',o);
const lunedi=(d=new Date())=>{d=new Date(d);d.setHours(12,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return d};
const mmss=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const copia=o=>JSON.parse(JSON.stringify(o));

/* ---------- Dati ---------- */
const COL=['profilo','schede','sessioni','corpo','esercizi','incorso','palestra'], CHIAVE='ghisa1';
let S={d:{},out:{},nv:0};
try{S=Object.assign(S,JSON.parse(localStorage.getItem(CHIAVE)||'{}'))}catch{}
for(const c of COL)S.d[c]??={};
let db=null, statoDb='attesa', caricato=false; const pronto={};
const salvaLoc=()=>{try{localStorage.setItem(CHIAVE,JSON.stringify(S))}catch{}};
function put(c,id,v){if(v)S.d[c][id]=v;else delete S.d[c][id];S.out[c+'/'+id]=nid();salvaLoc();flush()}
let inVolo=false,tRip,tPausa;
function flush(){clearTimeout(tPausa);tPausa=setTimeout(invia,900)}
async function invia(){
  if(!db||inVolo)return; inVolo=true;
  try{for(const p of Object.keys(S.out)){
    const[c,id]=p.split('/');if(!pronto[c])continue;
    const v=S.out[p],doc=S.d[c][id],ref=db.doc(p);
    await Promise.race([doc?ref.set(copia(doc)):ref.delete(),new Promise((_,r)=>setTimeout(()=>r({code:'attesa'}),20000))]);
    if(S.out[p]===v)delete S.out[p];salvaLoc();
  }statoDb='ok'}
  catch(e){statoDb='errore';clearTimeout(tRip);if(e.code!=='invalid_argument'&&e.code!=='quota_exceeded')tRip=setTimeout(invia,15000);else statoDb='bloccato'}
  inVolo=false;segnaStato();
  if(statoDb==='ok'&&Object.keys(S.out).some(p=>pronto[p.split('/')[0]]))flush();
}
addEventListener('online',()=>invia());
async function collega(){
  const t=setTimeout(()=>{if(statoDb==='attesa')statoDb='errore';finito()},10000);
  const finito=()=>{clearTimeout(t);if(!caricato){caricato=true;disegna()}segnaStato()};
  try{db=self.claude?.use?await claude.use('db'):null}catch{db=null}
  if(!db){statoDb='locale';return finito()}
  for(const c of COL)db.collection(c).onSnapshot(s=>{
    const vero=!s.metadata.fromCache, visti=new Set(); let cambia=false;
    for(const x of s.docs){visti.add(x.id);const p=c+'/'+x.id;
      if(c==='profilo'&&S.nv&&vero){delete S.out[p];S.nv=0}
      if(S.out[p])continue;const v=JSON.stringify(x.data());
      if(v!==JSON.stringify(S.d[c][x.id])){S.d[c][x.id]=JSON.parse(v);cambia=true}}
    if(vero){for(const id of Object.keys(S.d[c]))if(!visti.has(id)&&!S.out[c+'/'+id]){delete S.d[c][id];cambia=true}
      if(!pronto[c]){pronto[c]=true;if(COL.every(k=>pronto[k])){S.nv=0;statoDb='ok';salvaLoc();finito();invia()}}}
    if(cambia){salvaLoc();if(caricato&&!occupato())disegna()}
  },()=>{statoDb='errore';finito()});
}
const occupato=()=>dlg.open||/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||'');
function segnaStato(){const e=$('#stato');if(e)e.textContent=testoStato()}
function testoStato(){const q=Object.keys(S.out).length;
  if(statoDb==='locale')return 'Dati salvati solo su questo dispositivo.';
  if(statoDb==='bloccato')return 'Un salvataggio online è stato rifiutato. I dati restano su questo dispositivo: esporta una copia.';
  if(statoDb==='attesa')return 'Mi collego alla copia online…';
  if(statoDb==='errore'||q)return 'Salvato sul dispositivo. La copia online si aggiorna appena c’è rete.';
  return 'Tutto salvato, anche online.'}

/* ---------- Modello ---------- */
const prof=()=>S.d.profilo.me, live=()=>S.d.incorso.ora;
const tutti=()=>[...ESERCIZI,...Object.entries(S.d.esercizi).map(([id,e])=>({come:[],errore:'',prim:[],sec:[],schema:'core',inc:2.5,...e,id,mio:true}))];
const MAPPA=new Map(ESERCIZI.map(e=>[e.id,e]));
const es=id=>MAPPA.get(id)||tutti().find(e=>e.id===id)||{id,nome:'Esercizio eliminato',tipo:'A',prim:[],sec:[],come:[],errore:'',schema:'core',inc:2.5};
const incr=id=>prof()?.inc?.[id]||es(id).inc;
const sess=()=>Object.entries(S.d.sessioni).map(([id,s])=>({...s,id})).sort((a,b)=>b.data<a.data?-1:b.data>a.data?1:(b.inizio||0)-(a.inizio||0));
const lavoro=it=>it.sets.filter(s=>!s.w);
function storia(id,senza,m){const r=[];for(const s of sess()){if(s.id===senza)continue;const sets=s.items.filter(i=>i.ex===id&&(!m||!i.m||i.m===m)).flatMap(lavoro);if(sets.length)r.push({data:s.data,id:s.id,sets})}return r}
// Attrezzi della palestra: S.d.palestra[id] = {mod:[codici presenti], no:1 se manca, nota}
const PV=PANATTA.flatMap(a=>a.voci),VOCE=new Map(PV.map(v=>[v.id,v])),PM=new Map(PV.flatMap(v=>v.modelli.map(m=>[m.c,m])));
const att=id=>S.d.palestra[id]||{};
const serve=id=>{const e=es(id);return VOCE.has(id)?id:e.tipo==='B'?'_bil':e.tipo==='M'?'_man':e.tipo==='C'?'_cavi':['trazioni','dip','leg-raise'].includes(id)?'_sbarra':null};
const manca=id=>!!att(serve(id)).no, ceSe=id=>{const a=att(serve(id));return!!(a.si||a.mod?.length)};
const nomeM=c=>PM.has(c)?`${PM.get(c).n} ${c}`:c;
function macc(id){const l=att(id).mod||[];if(!l.length)return null;for(const s of sess())for(const i of s.items)if(i.ex===id&&l.includes(i.m))return i.m;return l[0]}
const e1=(k,r)=>r<=1?k:k*(1+r/30);
function unita(e){return e.tipo==='K'?['km','min']:e.sec_?['kg','sec']:['kg','rip.']}
function misura(e){ // cosa confrontare nel tempo
  if(e.tipo==='K')return{nome:'Durata',u:'min',f:s=>s.r};
  if(e.sec_)return{nome:'Tenuta',u:'sec',f:s=>s.r};
  if(e.tipo==='L')return{nome:'Ripetizioni migliori',u:'rip.',f:s=>s.r};
  return{nome:'Massimale stimato',u:'kg',f:s=>s.r&&s.r<=15?e1(s.k,s.r):0}}
const meglio=(sets,f)=>sets.reduce((a,s)=>f(s)>f(a)?s:a,sets[0]);
const fmtS=(e,s)=>e.tipo==='K'?`${n(s.r)} min${s.k?`, ${n(s.k)} km`:''}`:e.sec_?`${n(s.r)} sec${s.k?` con ${n(s.k)} kg`:''}`:e.tipo==='L'?`${s.k?`+${n(s.k)} kg × `:''}${n(s.r)}${s.k?'':' rip.'}`:`${n(s.k)} kg × ${n(s.r)}`;
function tonn(s){let t=0;for(const it of s.items){const e=es(it.ex);if('KL'.includes(e.tipo)||e.sec_)continue;const m=e.tipo==='M'&&!e.x1?2:1;for(const x of lavoro(it))t+=x.k*x.r*m}return t}
function volume(da,a){const v=Object.fromEntries([...MUSCOLI,...MUSCOLI_EXTRA].map(m=>[m,0]));for(const s of sess())if(s.data>=da&&s.data<=a)for(const it of s.items){const e=es(it.ex);if(e.tipo==='K')continue;const q=lavoro(it).length;e.prim.forEach(m=>v[m]+=q);e.sec.forEach(m=>v[m]+=q/2)}return v}

// Doppia progressione: prima le ripetizioni, poi il peso.
function consiglia(it,senza){
  const e=es(it.ex),h=storia(it.ex,senza,it.m||macc(it.ex)),inc=incr(it.ex),L=e.tipo==='L';
  if(!h.length)return{k:e.tipo==='B'?(prof()?.barra||20):0,r:it.lo,t:e.tipo==='K'?'Scegli un ritmo comodo e segna minuti e distanza.':L||e.sec_?`Prima volta: punta a ${it.lo}–${it.hi} ${e.sec_?'secondi':'ripetizioni'}.`:`Prima volta: sali di peso a tentativi, finché ${it.lo}–${it.hi} ripetizioni ti lasciano circa ${it.rir} di riserva.`};
  const u=h[0],k=Math.max(...u.sets.map(s=>s.k)),q=u.sets.filter(s=>s.k===k),gg=Math.round((daGiorno(giorno())-daGiorno(u.data))/864e5);
  if(e.tipo==='K')return{k:q[0].k,r:q[0].r,t:'Ripeti l’ultima volta, oppure aggiungi qualche minuto.'};
  const arr=x=>Math.max(0,Math.round(x/inc)*inc);
  if(gg>21&&k>0)return{k:arr(k*.9),r:it.lo,t:`Fermo da ${gg} giorni: riparti con circa il 10% in meno.`};
  if(q.length>=it.serie&&q.every(s=>s.r>=it.hi)){
    if(e.sec_)return{k,r:it.hi+5,t:'Obiettivo raggiunto in tutte le serie: tieni qualche secondo in più.'};
    if(L&&!k)return{k:0,r:it.hi+1,t:`Tutte le serie a ${it.hi}: passa a una variante più dura o aggiungi ${n(inc)} kg.`};
    return{k:k+inc,r:it.lo,su:1,t:`Tutte le serie a ${it.hi}: aumenta di ${n(inc)} kg e riparti da ${it.lo}.`}}
  const sotto=x=>{const kk=Math.max(...x.sets.map(s=>s.k));return kk===k&&x.sets.find(s=>s.k===kk).r<it.lo};
  if(k>0&&h[1]&&sotto(u)&&sotto(h[1]))return{k:Math.min(arr(k*.9),Math.max(0,k-inc)),r:it.lo,t:`Due sedute sotto le ${it.lo}: scendi di circa il 10% e risali.`};
  const min=Math.min(...q.map(s=>s.r));
  return{k,r:Math.max(it.lo,Math.min(it.hi,min+1)),t:min<it.lo?`Stesso peso: porta tutte le serie ad almeno ${it.lo}.`:`Stesso peso: cerca una ripetizione in più, fino a ${it.hi} in tutte le serie.`};
}
const giaFatta=(id,senza,m)=>storia(id,senza,m||macc(id))[0];
function creaScheda(p){
  const m=MODELLI[p.giorni],giorni=m.giorni.map(([nome,l])=>{const usati=new Set(l.split(' ').map(x=>x.split(':')[0]));
    const items=l.split(' ').map(x=>{let[id,ruolo]=x.split(':');
      const cambia=y=>{if(y&&!usati.has(y)){usati.add(y);id=y}};
      if(p.stile==='macchine')cambia(VERSO_MACCHINE[id]);
      if(p.livello==0&&id==='trazioni')cambia('lat');
      let[serie,lo,hi,rir,rec]=DOSI[p.obiettivo][ruolo];
      if(p.livello==0){if(ruolo==='P'){rir=3;serie=Math.min(serie,3)}if(ruolo==='I')serie=2}
      if(p.livello==2&&ruolo==='P')serie++;
      if(es(id).sec_){lo=30;hi=60}
      return{ex:id,serie,lo,hi,rir,rec}});
    if(p.obiettivo==='salute')items.push({ex:'tapis',serie:1,lo:10,hi:20,rir:3,rec:0});
    return{nome,items}});
  return{nome:m.nome,perche:m.perche,giorni,creata:Date.now()}}
const durata=g=>Math.round(g.items.reduce((t,i)=>t+(es(i.ex).tipo==='K'?i.lo*60:i.serie*(45+i.rec)*(es(i.ex).lato?1.2:1)),300)/300)*5;
function prossimo(){const id=prof()?.attiva,sc=S.d.schede[id];if(!sc||!sc.giorni.length)return null;const u=sess().find(s=>s.scheda===id&&s.giorno!=null);return{id,sc,g:u?(u.giorno+1)%sc.giorni.length:0}}

/* ---------- Bilanciere disegnato ---------- */
const DISCHI={25:['#c8102e',100,17],20:['#1d4fb8',100,15],15:['#f2b705',100,13],10:['#18864b',100,11],5:['#f4f1ec',66,10],2.5:['#2b2928',52,8],1.25:['#a9afb6',40,7]};
function carico(kg){const barra=prof()?.barra??20;let r=(kg-barra)/2,l=[];if(r<0)return{l,barra,resto:r};
  for(const d of(prof()?.dischi||[20,15,10,5,2.5,1.25]).slice().sort((a,b)=>b-a))while(r>=d-1e-6&&l.length<12){l.push(d);r-=d}return{l,barra,resto:Math.round(r*100)/100}}
function bil(l,desc){let x=128,o='';for(const d of l){const[c,h,w]=DISCHI[d];const p=(X)=>`<rect x="${X}" y="${60-h/2}" width="${w}" height="${h}" rx="3" fill="${c}" stroke="#0006"/><rect x="${X+2}" y="${60-h/2+3}" width="2.5" height="${h-6}" rx="1" fill="#fff" opacity=".35"/>`;x-=w+1.5;o+=p(x)+p(480-x-w)}
  return `<svg class="bil" viewBox="0 0 480 122" role="img" aria-label="${esc(desc)}"><ellipse cx="240" cy="116" rx="${Math.min(225,250-x+20)}" ry="4" fill="#0002"/><rect x="10" y="55" width="460" height="10" rx="4" fill="#9ba1a8"/><rect x="138" y="56.5" width="204" height="7" fill="#c5cad0"/><rect x="138" y="56.5" width="204" height="2" fill="#fff8"/><rect x="129" y="49" width="10" height="22" rx="2" fill="#747a81"/><rect x="341" y="49" width="10" height="22" rx="2" fill="#747a81"/>${o}</svg>`}
function testoCarico(kg){const c=carico(kg);if(c.resto<0)return`Meno del bilanciere da ${n(c.barra)} kg`;const q={};c.l.forEach(d=>q[d]=(q[d]||0)+1);
  return(c.l.length?'Per lato: '+Object.keys(q).sort((a,b)=>b-a).map(d=>(q[d]>1?q[d]+' × ':'')+n(d)).join(' + ')+' kg':`Bilanciere vuoto, ${n(c.barra)} kg`)+(c.resto?`. Mancano ${n(c.resto)} kg per lato con i tuoi dischi`:'')}

/* ---------- Viste ---------- */
const V={tab:'oggi',ex:null,sett:0,mese:0,cerca:'',musc:'',sceltaG:null,ob:{obiettivo:'massa',livello:'0',giorni:'3',stile:'misto',peso:''}};
const TAB=[['oggi','Oggi','M4 11l8-7 8 7v9H4z'],['schede','Schede','M6 3h12v18H6zM9 8h6M9 12h6M9 16h4'],['storico','Storico','M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'],['progressi','Progressi','M4 20V4M4 20h16M7 15l4-5 3 3 5-7'],['guida','Guida','M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14']];
function nav(){$('#nav').innerHTML=TAB.map(([i,t,p])=>`<a href="#${i}" ${V.tab===i||(i==='oggi'&&V.tab==='allenamento')?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>${t}</a>`).join('')}
function disegna(){
  if(!caricato&&!prof())return;
  const f=document.activeElement?.id;
  if(V.tab==='allenamento'&&!live())V.tab='oggi';
  $('#nav').hidden=!prof();nav();
  app.innerHTML=!prof()?vInizio():({oggi:vOggi,schede:vSchede,storico:vStorico,progressi:vProgressi,guida:vGuida,impostazioni:vImpo,allenamento:vLive,palestra:vPalestra}[V.tab]||vOggi)();
  if(f&&document.getElementById(f))document.getElementById(f).focus({preventScroll:true});
  dopo()}
function vai(t){V.tab=t;if(location.hash!=='#'+t)location.hash=t;disegna();scrollTo(0,0)}
const TABS=['oggi','schede','storico','progressi','guida','impostazioni','allenamento','palestra'];
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(TABS.includes(h)&&h!==V.tab){V.tab=h;if(dlg.open)dlg.close();disegna();scrollTo(0,0)}});
const scelta=(k,ops)=>`<div class="scelte">${ops.map(([v,t])=>`<button type="button" id="ob-${k}-${v}" data-a="ob" data-k="${k}" data-v="${v}" aria-pressed="${V.ob[k]===v}">${t}</button>`).join('')}</div>`;

function vInizio(){return`<div class="pedana"><div class="wrap pila">${bil([20,10,5],'Un bilanciere carico')}<h1>Diario di ghisa</h1><p>Rispondi a quattro domande e preparo la tua scheda. Potrai cambiare tutto.</p></div></div>
<div class="wrap pila" style="gap:24px">
<fieldset><legend>Che cosa vuoi ottenere?</legend>${scelta('obiettivo',Object.entries(OBIETTIVI))}</fieldset>
<fieldset><legend>Da quanto ti alleni con i pesi?</legend>${scelta('livello',[['0','Meno di 6 mesi'],['1','Da 6 mesi a 2 anni'],['2','Più di 2 anni']])}</fieldset>
<fieldset><legend>Quanti giorni a settimana?</legend>${scelta('giorni',['2','3','4','5','6'].map(x=>[x,x]))}<p class="mut" style="margin-top:8px">${esc(MODELLI[V.ob.giorni].nome)}. ${esc(MODELLI[V.ob.giorni].perche)}</p></fieldset>
<fieldset><legend>Che attrezzi preferisci?</legend>${scelta('stile',[['misto','Pesi liberi e macchine'],['macchine','Soprattutto macchine']])}</fieldset>
<label style="max-width:240px">Peso corporeo in kg, se vuoi<input id="ob-peso" data-i="obpeso" inputmode="decimal" value="${esc(V.ob.peso)}"></label>
<button class="pri gran" id="crea" data-a="crea">Crea la mia scheda</button></div>`}

function barreVol(v){const t=prof().target||10,mx=Math.max(t*1.6,...Object.values(v));return`<div class="vol">${[...MUSCOLI,...MUSCOLI_EXTRA.filter(m=>v[m])].map(m=>`<span>${m}</span><i style="--t:${t/mx*100}%"><span style="width:${v[m]/mx*100}%"></span></i><em>${n(v[m],1)}</em>`).join('')}</div>`}

function vOggi(){
  const L=live(),p=prossimo(),ss=sess();let hero;
  if(L){const f=L.items.reduce((a,i)=>a+i.sets.filter(s=>s.f).length,0);
    hero=`<h1>${esc(L.nome)}</h1><p>Allenamento in corso: ${f} serie fatte.</p>${bil(caricoDi(L.items),'Bilanciere')}<button class="pri gran" id="riprendi" data-a="vai" data-v="allenamento">Riprendi</button><button class="via" id="azzera" style="width:100%;margin-top:10px" data-a="azzera">Azzera allenamento</button>`}
  else if(p){const g=V.sceltaG!=null&&V.sceltaG<p.sc.giorni.length?V.sceltaG:p.g,G=p.sc.giorni[g];
    hero=`<div class="row tra"><div><p>${g===p.g?'Prossimo allenamento':'Hai scelto'}</p><h1>${esc(G.nome)}</h1></div><p>${G.items.length} esercizi, circa ${durata(G)} min</p></div>
    ${bil(caricoDi(G.items),'Bilanciere carico per il primo esercizio con bilanciere')}
    <button class="pri gran" id="inizia" data-a="inizia" data-v="${g}">Inizia</button>
    <ul class="lista">${G.items.map(i=>{const c=consiglia(i),e=es(i.ex);return`<li class="row tra" style="flex-wrap:nowrap"><span class="conf">${miniatura(i.ex)}<span>${esc(e.nome)}${manca(i.ex)?' (manca)':''}</span></span><span style="text-align:right">${i.serie} × ${i.lo}–${i.hi}${e.tipo!=='K'&&c.k&&giaFatta(i.ex)?`, <b>${n(c.k)} kg</b>`:''}</span></li>`}).join('')}</ul>
    <div class="scelte">${p.sc.giorni.map((x,i)=>`<button id="g${i}" data-a="scegliG" data-v="${i}" aria-pressed="${i===g}">${esc(x.nome)}</button>`).join('')}<button id="libera" data-a="libera">Seduta libera</button></div>`}
  else hero=`<h1>Nessuna scheda attiva</h1><p>Scegline una, oppure comincia una seduta libera.</p>${bil([20],'Bilanciere')}<div class="row"><button class="pri" data-a="vai" data-v="schede">Vai alle schede</button><button data-a="libera">Seduta libera</button></div>`;
  const lu=lunedi(),gg=[...Array(7)].map((_,i)=>{const d=new Date(lu);d.setDate(d.getDate()+i);return giorno(d)}),fatti=new Set(ss.map(s=>s.data)),q=ss.filter(s=>s.data>=gg[0]&&s.data<=gg[6]).length;
  return`<div class="pedana"><div class="wrap pila">${hero}</div></div><div class="wrap"><div class="due">
  <section><h2>Questa settimana</h2><p style="margin-bottom:10px">${q} ${q===1?'allenamento':'allenamenti'} su ${prof().giorni} previsti</p><div class="sett">${['L','M','M','G','V','S','D'].map(x=>`<b>${x}</b>`).join('')}${gg.map(d=>`<span class="${fatti.has(d)?'fatto ':''}${d===giorno()?'oggi':''}">${+d.slice(8)}</span>`).join('')}</div>
  ${ss[0]?`<h3 style="margin:24px 0 6px">Ultima seduta</h3><button class="riga" style="width:100%;justify-content:space-between;text-align:left" data-a="sess" data-v="${esc(ss[0].id)}"><span>${esc(ss[0].nome)}<small>${data(ss[0].data)}</small></span><span>${ss[0].items.flatMap(lavoro).length} serie</span></button>`:''}</section>
  <section><h2>Serie per muscolo</h2>${barreVol(volume(gg[0],gg[6]))}<p style="margin-top:10px"><small>La linea verticale è il tuo riferimento: ${n(prof().target||10)} serie a settimana.</small></p></section></div>
  <div class="nota row tra" style="margin-top:32px"><span class="grow"><b>Attrezzi Panatta</b><br>${visti()} di ${PV.length} verificati nella tua palestra${mancanti().length?`. In scheda ne mancano ${mancanti().length}`:''}</span><button id="vaipal" data-a="vai" data-v="palestra">${visti()?'Continua':'Verifica'}</button></div><div class="row tra" style="margin-top:20px"><small id="stato">${testoStato()}</small><button id="impo" data-a="vai" data-v="impostazioni">Impostazioni</button></div></div>`}
function caricoDi(items){const i=items.find(i=>es(i.ex).tipo==='B');if(!i)return[20,10];return carico(consiglia(i).k).l}

function vLive(){const L=live();return`<div class="wrap"><div class="row tra" style="margin-bottom:14px"><div><h2>${esc(L.nome)}</h2><small id="durata"></small></div><button class="pri" id="fine" data-a="fine">Termina</button></div>
  ${L.items.map((it,i)=>{const e=es(it.ex),f=it.sets.filter(s=>s.f&&!s.w).length,tot=it.sets.filter(s=>!s.w).length;
   if(i!==L.cur)return`<div class="eser"><button class="riga" id="apri${i}" style="display:flex;width:100%;background:none;justify-content:space-between;text-align:left;padding:6px 0" data-a="apri" data-v="${i}"><span class="conf">${miniatura(it.ex)}<span>${esc(e.nome)}<small>${it.lo}–${it.hi} ${unita(e)[1]}</small></span></span><span style="color:var(${f>=tot&&tot?'--ok':'--mut'})">${f>=tot&&tot?'Fatto':`${f} di ${tot}`}</span></button></div>`;
   return`<div class="eser" style="padding:14px 0">${corrente(it,i,e,L)}</div>`}).join('')}
  <div class="row" style="margin-top:18px"><button id="agg" data-a="aggLive">Aggiungi esercizio</button><button class="testo via" id="annulla" data-a="azzera">Azzera allenamento</button></div></div>`}
function corrente(it,i,e,L){const c=consiglia(it,L.id),u=giaFatta(it.ex,L.id,it.m),j=it.mod??it.sets.findIndex(s=>!s.f),s=it.sets[j],[uk,ur]=unita(e);let w=0;
  return`<div class="row tra"><h2>${esc(e.nome)}</h2><button class="testo" id="come" data-a="come" data-v="${esc(it.ex)}">Come si fa</button></div>${figurino(it.ex,esc(e.nome))}
  <p class="mut">${it.serie} × ${it.lo}–${it.hi} ${ur}${e.lato?' per lato':''}${e.tipo==='K'?'':`, ${it.rir} di riserva, recupero ${mmss(it.rec)}`}</p>
  ${manca(it.ex)?'<p class="nota" style="margin-top:8px"><b>Attrezzo segnato come assente.</b> Scegli «Cambia esercizio».</p>':''}
  ${(att(it.ex).mod||[]).length>1?`<label style="margin-top:8px">Macchina<select id="macc" data-i="macc">${att(it.ex).mod.map(c=>`<option value="${esc(c)}" ${it.m===c?'selected':''}>${esc(nomeM(c))}</option>`).join('')}</select></label>`:it.m?`<p style="margin-top:4px">${esc(nomeM(it.m))}</p>`:''}
  ${it.m&&aDischi(it.m)?'<p><small>Macchina a dischi: segna il totale dei dischi caricati, senza il peso delle leve.</small></p>':''}
  ${att(it.ex).nota?`<p><small>Regolazioni: ${esc(att(it.ex).nota)}</small></p>`:''}
  <p class="consiglio" style="margin-top:8px">${c.su?'<b>Si sale.</b> ':''}${esc(c.t)}</p>
  ${u?`<p style="margin-top:4px"><small>${data(u.data)}: ${u.sets.map(x=>esc(fmtS(e,x))).join(' · ')}</small></p>`:''}
  <div style="margin-top:10px">${it.sets.map((x,k)=>{if(!x.w)w++;return x.f&&k!==j?`<div class="serie"><b>${x.w?'R':w}</b><span>${esc(fmtS(e,x))}${x.i!=null?` <small>riserva ${x.i===4?'4+':x.i}</small>`:''}${x.pr?' <b style="color:var(--red)">Record</b>':''}</span><button class="testo" id="mod${k}" data-a="modSerie" data-v="${k}">Correggi</button></div>`:''}).join('')}</div>
  ${s?`<div class="pedana pannello pila"><div class="row tra"><h3>${s.w?'Riscaldamento':`Serie ${it.sets.slice(0,j+1).filter(x=>!x.w).length} di ${it.sets.filter(x=>!x.w).length}`}</h3>${s.f?'':`<button id="salta" data-a="togliSerie" data-v="${j}">Togli</button>`}</div>
   ${e.tipo==='B'?`<div id="bil">${pezzoBil(s.k)}</div>`:''}
   <div class="campi">${[['k',e.tipo==='K'?'Distanza, km':e.tipo==='M'&&!e.x1?'Kg per manubrio':e.tipo==='L'?'Kg aggiunti':'Kg',e.tipo==='K'?.5:incr(it.ex)],['r',e.tipo==='K'?'Minuti':e.sec_?'Secondi':'Ripetizioni',e.sec_?5:1]].map(([f,t,d])=>`<label>${t}<span class="passo"><button type="button" id="${f}m" data-a="passo" data-f="${f}" data-d="${-d}" aria-label="Meno ${t}">−</button><input id="in-${f}" data-i="set" data-f="${f}" inputmode="decimal" value="${n(s[f])}"><button type="button" id="${f}p" data-a="passo" data-f="${f}" data-d="${d}" aria-label="Più ${t}">+</button></span></label>`).join('')}</div>
   ${s.w||e.tipo==='K'?'':`<fieldset><legend>Ripetizioni ancora in riserva</legend><div class="scelte">${[0,1,2,3,4].map(x=>`<button type="button" id="ri${x}" style="flex:1" data-a="riserva" data-v="${x}" aria-pressed="${s.i===x}">${x===4?'4+':x}</button>`).join('')}</div></fieldset>`}
   <button class="pri gran" id="fatta" data-a="fatta">${s.f?'Salva correzione':'Serie fatta'}</button></div>`:`<p class="nota" style="margin:10px 0">Esercizio completato.</p>`}
  <div class="scelte"><button id="piu" data-a="piuSerie">Una serie in più</button>${e.tipo==='B'&&!it.sets.some(x=>x.w)&&!it.sets.some(x=>x.f)?'<button id="risc" data-a="risc">Riscaldamento</button>':''}<button id="cambia" data-a="cambiaLive">Cambia esercizio</button>${it.sets.some(x=>x.f)?'':'<button id="via" data-a="viaLive">Rimuovi</button>'}</div>
  <label style="margin-top:12px">Nota<input id="nota" data-i="notaEs" value="${esc(it.nota||'')}" placeholder="Sedile, presa, sensazioni"></label>`}
const pezzoBil=k=>{const t=testoCarico(k);return bil(carico(k).l,t)+`<p style="text-align:center;font-weight:600">${t}</p>`};

function vSchede(){const id=prof().attiva;return`<div class="wrap"><div class="row tra" style="margin-bottom:18px"><h1>Schede</h1><button id="nuova" data-a="nuova">Nuova scheda</button></div>
  ${Object.entries(S.d.schede).sort((a,b)=>(b[0]===id)-(a[0]===id)||b[1].creata-a[1].creata).map(([k,s])=>`<details ${k===id||V.aperta===k?'open':''} data-k="${esc(k)}"><summary><span class="grow"><h2>${esc(s.nome)}</h2></span>${k===id?'<b style="color:var(--red)">Attiva</b>':''}</summary>
   <div class="pila" style="padding:6px 0 30px">${s.perche?`<p class="mut">${esc(s.perche)}</p>`:''}
   <div class="row">${k===id?'':`<button class="pri" data-a="attiva" data-v="${esc(k)}">Usa questa</button>`}<button data-a="rinomina" data-v="${esc(k)}">Rinomina</button><button data-a="duplica" data-v="${esc(k)}">Duplica</button><button class="via" data-a="elimScheda" data-v="${esc(k)}">Elimina</button></div>
   <div class="due">${s.giorni.map((g,i)=>`<section><div class="row tra"><h3>${esc(g.nome)}</h3><button class="testo" data-a="modGiorno" data-s="${esc(k)}" data-g="${i}">Modifica giorno</button></div><small>Circa ${durata(g)} minuti</small><ul class="lista">${g.items.map((it,j)=>`<li><button class="riga" data-a="modVoce" data-s="${esc(k)}" data-g="${i}" data-v="${j}"><span class="conf">${miniatura(it.ex)}<span>${esc(es(it.ex).nome)}${manca(it.ex)?'<small style="color:var(--red)">Attrezzo assente</small>':''}</span></span><span style="white-space:nowrap">${it.serie} × ${it.lo}–${it.hi}</span></button></li>`).join('')}</ul><button style="margin-top:8px" data-a="aggVoce" data-s="${esc(k)}" data-g="${i}">Aggiungi esercizio</button></section>`).join('')}</div>
   <div><button data-a="aggGiorno" data-v="${esc(k)}">Aggiungi un giorno</button></div></div></details>`).join('')||'<p>Non hai ancora schede.</p>'}</div>`}

function vStorico(){const d=new Date();d.setDate(1);d.setMonth(d.getMonth()+V.mese);const y=d.getFullYear(),m=d.getMonth(),ult=new Date(y,m+1,0).getDate(),off=(new Date(y,m,1).getDay()+6)%7,ss=sess(),per={};ss.forEach(s=>(per[s.data]??=[]).push(s.id));
  return`<div class="wrap"><h1 style="margin-bottom:18px">Storico</h1><div class="due"><section><div class="row tra" style="margin-bottom:10px"><button id="mp" data-a="mese" data-v="-1" aria-label="Mese precedente">←</button><h3>${d.toLocaleDateString('it-IT',{month:'long',year:'numeric'})}</h3><button id="mn" data-a="mese" data-v="1" aria-label="Mese successivo" ${V.mese>=0?'disabled':''}>→</button></div>
  <div class="sett">${['L','M','M','G','V','S','D'].map(x=>`<b>${x}</b>`).join('')}${'<span class="vuoto"></span>'.repeat(off)}${[...Array(ult)].map((_,i)=>{const g=giorno(new Date(y,m,i+1)),x=per[g],c=g===giorno()?' oggi':'';return x?`<button class="fatto${c}" data-a="sess" data-v="${esc(x[0])}" aria-label="Seduta del ${data(g)}">${i+1}</button>`:`<span class="${c}">${i+1}</span>`}).join('')}</div></section>
  <section><h2>${ss.length} ${ss.length===1?'seduta':'sedute'}</h2>${ss.length?`<ul class="lista">${ss.slice(0,V.quante||30).map(s=>`<li><button class="riga" data-a="sess" data-v="${esc(s.id)}"><span>${esc(s.nome)}<small>${data(s.data,{weekday:'short',day:'numeric',month:'short',year:'numeric'})}${s.min?`, ${s.min} min`:''}</small></span><span style="text-align:right">${s.items.flatMap(lavoro).length} serie<small>${n(tonn(s),0)} kg</small></span></button></li>`).join('')}</ul>${ss.length>(V.quante||30)?'<button data-a="altre">Mostra altre</button>':''}`:'<p class="nota">Qui troverai ogni allenamento che termini, con pesi, ripetizioni e note.</p>'}</section></div></div>`}

function vProgressi(){const ss=sess(),ids=[...new Set(ss.flatMap(s=>s.items.map(i=>i.ex)))].sort((a,b)=>es(a).nome.localeCompare(es(b).nome));if(!ids.includes(V.ex))V.ex=ss[0]?.items[0]?.ex||null;
  const lu=lunedi();lu.setDate(lu.getDate()+7*V.sett);const dm=new Date(lu);dm.setDate(dm.getDate()+6);const corpo=Object.keys(S.d.corpo).sort();let A='';
  if(V.ex){const ms_=[...new Set(ss.flatMap(s=>s.items.filter(i=>i.ex===V.ex&&i.m).map(i=>i.m)))];if(!ms_.includes(V.m))V.m='';const e=es(V.ex),h=storia(V.ex,null,V.m),mi=misura(e),tt=h.flatMap(x=>x.sets),b=tt.length?meglio(tt,mi.f):null,mk=Math.max(0,...tt.map(s=>s.k));
   A=`<label style="max-width:480px;margin-bottom:18px">Esercizio<select id="selEx" data-i="selEx">${ids.map(i=>`<option value="${esc(i)}" ${i===V.ex?'selected':''}>${esc(es(i).nome)}</option>`).join('')}</select></label>${ms_.length>1?`<label style="max-width:480px;margin-bottom:18px">Macchina<select id="selM" data-i="selM"><option value="">Tutte insieme</option>${ms_.map(c=>`<option value="${esc(c)}" ${V.m===c?'selected':''}>${esc(nomeM(c))}</option>`).join('')}</select></label>`:''}
   ${b?`<div class="cifre"><div><span class="num">${n(mi.f(b),1)} ${mi.u}</span><small>${mi.nome}</small></div>${mk&&e.tipo!=='K'?`<div><span class="num">${n(mk)} kg</span><small>Peso massimo usato</small></div>`:''}<div><span class="num">${esc(fmtS(e,b))}</span><small>Serie migliore</small></div></div>`:'<p>Solo serie di riscaldamento, finora.</p>'}
   ${h.length>1?'<div class="graf" id="gEx" style="margin-top:18px"></div>':'<p class="nota" style="margin-top:14px">Il grafico compare dalla seconda seduta con questo esercizio.</p>'}
   ${mi.u==='kg'?'<p><small>Il massimale è stimato con la formula di Epley sulle serie fino a 15 ripetizioni. Oltre le 10 è meno preciso.</small></p>':''}
   ${h.length?`<table style="margin-top:14px"><thead><tr><th>Data</th><th>Serie</th></tr></thead><tbody>${h.slice(0,8).map(x=>`<tr><td style="white-space:nowrap">${data(x.data,{day:'numeric',month:'short'})}</td><td>${x.sets.map(s=>esc(fmtS(e,s))).join(' · ')}</td></tr>`).join('')}</tbody></table>`:''}`}
  else A='<p class="nota">Termina il primo allenamento: qui vedrai massimale stimato, record e andamento di ogni esercizio.</p>';
  return`<div class="wrap"><h1 style="margin-bottom:18px">Progressi</h1><section>${A}</section><div class="due" style="margin-top:36px">
  <section><div class="row tra" style="margin-bottom:10px"><h2>Serie per muscolo</h2><div class="row"><button id="sp" data-a="sett" data-v="-1" aria-label="Settimana precedente">←</button><button id="sn" data-a="sett" data-v="1" aria-label="Settimana successiva" ${V.sett>=0?'disabled':''}>→</button></div></div><p style="margin-bottom:8px">Settimana ${data(giorno(lu),{day:'numeric',month:'short'})} – ${data(giorno(dm),{day:'numeric',month:'short'})}</p>${barreVol(volume(giorno(lu),giorno(dm)))}</section>
  <section><h2>Peso corporeo</h2><form id="fPeso" class="row"><input id="pesoOggi" class="grow" style="width:auto" inputmode="decimal" placeholder="Kg di oggi" aria-label="Peso di oggi in kg"><button class="pri">Salva</button></form>${corpo.length>1?'<div class="graf" id="gPeso" style="margin-top:14px"></div>':''}
  ${corpo.length?`<ul class="lista">${corpo.slice(-5).reverse().map(d=>`<li class="row tra"><span>${data(d)}</span><span>${n(S.d.corpo[d].kg,1)} kg <button class="testo via" data-a="elimPeso" data-v="${d}">Elimina</button></span></li>`).join('')}</ul>`:'<p class="mut" style="margin-top:10px">Pesati sempre nelle stesse condizioni, per esempio la mattina.</p>'}</section></div></div>`}

function elenco(a,q,m,extra=''){const f=tutti().filter(e=>(!q||e.nome.toLowerCase().includes(q.toLowerCase()))&&(!m||e.prim.includes(m)||(m==='Cardio'&&e.tipo==='K')));
  return f.length?`<ul class="lista">${f.map(e=>`<li><button class="riga" data-a="${a}" data-v="${esc(e.id)}" ${extra}><span>${esc(e.nome)}<small>${esc(e.prim.join(', ')||(e.tipo==='K'?'Cardio':''))}</small></span><small>${manca(e.id)?'Non c’è':TIPI[e.tipo]}</small></button></li>`).join('')}</ul>`:'<p class="nota">Nessun esercizio trovato. Puoi crearne uno tuo.</p>'}
const filtri=p=>`<div class="campi"><label>Cerca<input id="${p}cerca" data-i="cerca" value="${esc(V.cerca)}"></label><label>Muscolo<select id="${p}musc" data-i="musc"><option value="">Tutti</option>${[...MUSCOLI,...MUSCOLI_EXTRA,'Cardio'].map(m=>`<option ${V.musc===m?'selected':''}>${m}</option>`).join('')}</select></label></div>`;
function vGuida(){const kg=num(V.ck),r=num(V.cr),x=kg&&r?e1(kg,r):0,pc=S.d.corpo[Object.keys(S.d.corpo).sort().pop()]?.kg;return`<div class="wrap"><h1 style="margin-bottom:18px">Guida</h1><div class="due">
  <section><div class="row tra"><h2>Esercizi</h2><button id="mio" data-a="nuovoEs">Crea un esercizio</button></div><div style="margin-top:12px">${filtri('g')}</div><div id="elenco">${elenco('come',V.cerca,V.musc)}</div></section>
  <section><h2>Calcola il massimale</h2><div class="campi"><label>Kg<input id="ck" data-i="ck" inputmode="decimal" value="${esc(V.ck||'')}"></label><label>Ripetizioni<input id="cr" data-i="cr" inputmode="numeric" value="${esc(V.cr||'')}"></label></div><div id="calc" style="margin-top:12px">${tabMax(x)}</div>
  <h2 style="margin:32px 0 6px">Le regole che contano</h2>${PRINCIPI.map(([t,p,f])=>`<div style="padding:14px 0;border-bottom:1px solid var(--line)"><h3 style="margin-bottom:5px">${t}</h3><p>${p}${t==='Proteine'&&pc?` <b>Per ${n(pc,1)} kg sono circa ${n(pc*1.6,0)} g al giorno.</b>`:''}</p>${f.length?`<small>Fonti: ${f.map(([a,u])=>`<a href="${u}" target="_blank" rel="noopener">${a}</a>`).join(', ')}</small>`:''}</div>`).join('')}</section></div></div>`}
const tabMax=x=>x?`<p>Massimale stimato: <span class="num">${n(x,1)} kg</span></p><table><thead><tr><th>Percentuale</th><th>Peso</th></tr></thead><tbody>${[90,85,80,75,70,60].map(p=>`<tr><td>${p}%</td><td>${n(x*p/100,1)} kg</td></tr>`).join('')}</tbody></table>`:'<p class="mut">Inserisci una serie impegnativa, meglio se sotto le 10 ripetizioni.</p>';

function vImpo(){const p=prof();return`<div class="wrap pila" style="gap:22px;max-width:680px"><h1>Impostazioni</h1>
  <div class="campi"><label>Obiettivo<select id="p-ob" data-i="prof" data-f="obiettivo">${Object.entries(OBIETTIVI).map(([k,t])=>`<option value="${k}" ${p.obiettivo===k?'selected':''}>${t}</option>`).join('')}</select></label>
  <label>Allenamenti a settimana<select id="p-gg" data-i="prof" data-f="giorni">${[1,2,3,4,5,6,7].map(k=>`<option ${+p.giorni===k?'selected':''}>${k}</option>`).join('')}</select></label>
  <label>Serie settimanali di riferimento<input id="p-tg" data-i="prof" data-f="target" inputmode="numeric" value="${n(p.target||10)}"></label>
  <label>Peso del bilanciere, kg<input id="p-ba" data-i="prof" data-f="barra" inputmode="decimal" value="${n(p.barra??20)}"></label></div>
  <p class="mut">Obiettivo e giorni valgono per la prossima scheda che crei: quelle esistenti non cambiano.</p>
  <fieldset><legend>Dischi disponibili</legend><div class="scelte">${Object.keys(DISCHI).map(Number).sort((a,b)=>b-a).map(d=>`<button id="d${String(d).replace('.','_')}" data-a="disco" data-v="${d}" aria-pressed="${p.dischi.includes(d)}">${n(d)}</button>`).join('')}</div></fieldset>
  <label class="riga"><input type="checkbox" id="p-su" data-i="suono" ${p.suono?'checked':''}>Suono e vibrazione a fine recupero</label>
  <section><h2>Attrezzi</h2><p>${visti()} di ${PV.length} verificati nella tua palestra Panatta.</p><button style="margin-top:10px" data-a="vai" data-v="palestra">La mia palestra</button></section><section><h2>I tuoi dati</h2><p id="stato">${testoStato()}</p><div class="row" style="margin-top:12px"><button data-a="esporta" data-v="json">Copia di sicurezza</button><button data-a="esporta" data-v="csv">Tabella CSV</button></div><label style="margin-top:14px">Ripristina una copia di sicurezza<input type="file" id="ripristina" data-i="importa" accept=".json,application/json"></label></section></div>`}

const visti=()=>PV.filter(v=>{const a=att(v.id);return a.no||a.si||a.mod?.length}).length;
const mancanti=()=>{const s=S.d.schede[prof().attiva];return s?s.giorni.flatMap((g,i)=>g.items.map((it,j)=>({i,j,it}))).filter(x=>manca(x.it.ex)):[]};
function vPalestra(){const q=mancanti().length;return`<div class="wrap"><h1>La mia palestra</h1><p style="margin:10px 0 4px;max-width:65ch">Tocca il modello Panatta che trovi in sala, anche più di uno, oppure «Non c’è». Il codice è di solito sulla targhetta della macchina.</p><p class="mut" style="max-width:65ch">L’elenco contiene solo i modelli di cui è stato trovato il codice, non tutto il catalogo. Se il tuo non compare, scrivilo in «Altro modello».</p>
  <div class="row tra" style="margin:16px 0"><b>${visti()} di ${PV.length} attrezzi verificati</b><button id="soloV" data-a="soloV" aria-pressed="${!!V.solo}">Solo da verificare</button></div>
  ${q?`<div class="nota row tra" style="margin-bottom:18px"><span class="grow">${q===1?'Un esercizio della tua scheda usa un attrezzo che manca':`${q} esercizi della tua scheda usano attrezzi che mancano`}.</span><button class="pri" id="adatta" data-a="adatta">Adatta la scheda</button></div>`:''}
  ${PANATTA.map(A=>{const l=A.voci.filter(v=>{const a=att(v.id);return!V.solo||!(a.no||a.si||a.mod?.length)});return l.length?`<section><h2>${A.area}</h2>${l.map(v=>{const a=att(v.id),mio=(a.mod||[]).filter(c=>!PM.has(c)),b=(c,t,on,k)=>`<button id="at-${esc(v.id)}-${k}" data-a="att" data-v="${esc(v.id)}" data-c="${esc(c)}" aria-pressed="${!!on}">${t}</button>`;
    return`<div style="padding:14px 0;border-bottom:1px solid var(--line)"><div class="row tra"><h3>${esc(v.nome)}</h3>${v.id[0]==='_'?'':`<button class="testo" data-a="come" data-v="${esc(v.id)}">Come si fa</button>`}</div>
    <div class="scelte" style="margin-top:8px">${b('si','C’è',a.si,'si')}${v.modelli.map((m,i)=>b(m.c,`<span style="text-align:left">${esc(m.n)}<br><small style="color:inherit">${m.c}, ${lineaDi(m.c)}</small></span>`,a.mod?.includes(m.c),i)).join('')}${mio.map((c,i)=>b(c,esc(c),1,'m'+i)).join('')}${b('no','Non c’è',a.no,'no')}</div>
    ${a.no||v.id[0]==='_'?'':`<div class="campi" style="margin-top:10px"><label>Altro modello<input id="aa-${esc(v.id)}" data-i="attAltro" data-v="${esc(v.id)}"></label><label>Le tue regolazioni<input id="an-${esc(v.id)}" data-i="attNota" data-v="${esc(v.id)}" value="${esc(a.nota||'')}" placeholder="Sedile 4, schienale 2"></label></div>`}</div>`}).join('')}</section>`:''}).join('')||''}
  ${V.solo&&visti()===PV.length?'<p class="nota">Hai verificato tutto.</p>':''}</div>`}

/* ---------- Grafico ---------- */
function linea(el,pts,u){if(!el)return;const W=el.clientWidth,H=el.clientHeight,l=44,r=16,t=26,b=26,ys=pts.map(p=>p.v);let a=Math.min(...ys),z=Math.max(...ys);const pad=Math.max((z-a)*.15,z*.02,1);a=Math.max(0,a-pad);z+=pad;
  const t0=+daGiorno(pts[0].d),t1=+daGiorno(pts.at(-1).d),X=p=>l+(t1>t0?(daGiorno(p.d)-t0)/(t1-t0):.5)*(W-l-r),Y=v=>H-b-(v-a)/(z-a)*(H-t-b);
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Andamento da ${n(ys[0],1)} a ${n(ys.at(-1),1)} ${u}">${[0,.5,1].map(q=>{const v=a+(z-a)*q;return`<line x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${l-6}" y="${Y(v)+4}" text-anchor="end">${n(v,z-a<4?1:0)}</text>`}).join('')}
  <text x="${l}" y="${H-6}">${data(pts[0].d,{day:'numeric',month:'short'})}</text><text x="${W-r}" y="${H-6}" text-anchor="end">${data(pts.at(-1).d,{day:'numeric',month:'short'})}</text>
  <polyline points="${pts.map(p=>X(p)+','+Y(p.v)).join(' ')}" fill="none" stroke="var(--red)" stroke-width="2" stroke-linejoin="round"/>${pts.length<40?pts.map(p=>`<circle cx="${X(p)}" cy="${Y(p.v)}" r="4" fill="var(--red)" stroke="var(--bg)" stroke-width="2"/>`).join(''):''}<circle id="${el.id}c" r="6" fill="var(--ink)" stroke="var(--bg)" stroke-width="2" visibility="hidden"/></svg><output hidden></output>`;
  const o=el.querySelector('output'),c=el.querySelector('#'+el.id+'c');
  el.onpointermove=el.onpointerdown=ev=>{const x=ev.clientX-el.getBoundingClientRect().left,p=pts.reduce((q,w)=>Math.abs(X(w)-x)<Math.abs(X(q)-x)?w:q);c.setAttribute('cx',X(p));c.setAttribute('cy',Y(p.v));c.setAttribute('visibility','visible');o.hidden=false;o.textContent=`${data(p.d,{day:'numeric',month:'short'})}: ${p.t||n(p.v,1)+' '+u}`;o.style.left=Math.max(0,Math.min(W-o.offsetWidth,X(p)-o.offsetWidth/2))+'px'};
  el.onpointerleave=()=>{o.hidden=true;c.setAttribute('visibility','hidden')}}
function grafici(){if(V.tab!=='progressi')return;
  if($('#gEx')){const e=es(V.ex),m=misura(e),P={};storia(V.ex,null,V.m).reverse().forEach(h=>{const b=meglio(h.sets,m.f),v=m.f(b);if(v&&(!P[h.data]||P[h.data].v<v))P[h.data]={d:h.data,v,t:`${n(v,1)} ${m.u} (${fmtS(e,b)})`}});const p=Object.values(P);if(p.length>1)linea($('#gEx'),p,m.u);else $('#gEx').hidden=true}
  const c=Object.keys(S.d.corpo).sort();if($('#gPeso'))linea($('#gPeso'),c.map(d=>({d,v:S.d.corpo[d].kg})),'kg')}
let largo=0;const osserva=new ResizeObserver(()=>{if(innerWidth!==largo){largo=innerWidth;grafici()}});osserva.observe(document.body);
function dopo(){grafici();tic();const f=$('#fPeso');if(f)f.onsubmit=ev=>{ev.preventDefault();const k=num($('#pesoOggi').value);if(k<20||k>400)return toast('Inserisci un peso in kg, per esempio 74,5.');put('corpo',giorno(),{kg:k});$('#pesoOggi').blur();disegna();toast('Peso salvato.')};
  app.querySelectorAll('details[data-k]').forEach(d=>d.ontoggle=()=>{if(d.open)V.aperta=d.dataset.k})}

/* ---------- Finestre e avvisi ---------- */
let tT;function toast(t,annulla){clearTimeout(tT);const e=$('#toast');e.innerHTML=`<span>${esc(t)}</span>${annulla?'<button>Annulla</button>':''}`;e.hidden=false;if(annulla)e.querySelector('button').onclick=()=>{annulla();e.hidden=true;disegna()};tT=setTimeout(()=>e.hidden=true,annulla?7000:3200)}
function apri(tit,h){dlg.innerHTML=`<div class="testa"><h2>${esc(tit)}</h2><button data-a="chiudi">Chiudi</button></div>${h}`;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
dlg.addEventListener('close',()=>{SC=null;disegna()});
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
let SC=null; // funzione che riceve l'esercizio scelto
function scegli(tit,fn,schema){SC=fn;V.cerca='';V.musc='';const alt=schema?tutti().filter(e=>e.schema===schema.schema&&e.id!==schema.id&&!manca(e.id)).sort((a,b)=>ceSe(b.id)-ceSe(a.id)):[];
  apri(tit,`${alt.length?`<h3>Stesso movimento</h3><ul class="lista" style="margin-bottom:22px">${alt.map(e=>`<li><button class="riga" data-a="scelto" data-v="${esc(e.id)}"><span>${esc(e.nome)}</span><small>${TIPI[e.tipo]}</small></button></li>`).join('')}</ul><h3 style="margin-bottom:8px">Tutti gli esercizi</h3>`:''}${filtri('d')}<div id="delenco">${elenco('scelto','','')}</div>`)}
// Video ufficiali Panatta: quello del QR per le macchine confermate, altrimenti una ricerca nel canale.
function canale(id){const s=serve(id),v=VOCE.get(s);if(!v?.modelli.length)return'';
  const c=(att(s).mod||[]).filter(x=>PM.has(x)),qr=c.filter(x=>VIDEO[x]),senza=c.filter(x=>!VIDEO[x]).map(x=>PM.get(x));
  const nomi=[...new Set((c.length?senza:v.modelli.slice(0,1)).map(m=>m.n))],a=(u,t)=>`<a href="${u}" target="_blank" rel="noopener">${esc(t)}</a>`;
  return(qr.length?`<p style="margin:0 0 14px"><b>Video della tua macchina:</b> ${qr.map(x=>a('https://youtu.be/'+VIDEO[x],PM.get(x).n)).join(', ')}</p>`:'')
    +(nomi.length?`<p style="margin:0 0 14px">Cerca sul canale ufficiale Panatta: ${nomi.map(t=>a('https://www.youtube.com/@panattaofficial/search?query='+encodeURIComponent(t),t)).join(', ')}</p>`:'')}
function come(id){const e=es(id),h=storia(id);apri(e.nome,`${figurino(id,esc(e.nome))}<p class="mut">${TIPI[e.tipo]}${e.prim.length?`. Lavorano ${esc(e.prim.join(', ').toLowerCase())}${e.sec.length?`; aiutano ${esc(e.sec.join(', ').toLowerCase())}`:''}`:''}.</p>
  ${e.come.length?`<ol style="margin:14px 0;display:grid;gap:7px">${e.come.map(c=>`<li>${esc(c)}</li>`).join('')}</ol><p class="nota"><b>Errore tipico.</b> ${esc(e.errore)}.</p>`:''}
  <p style="margin:14px 0"><a href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.nome+' esecuzione corretta')}" target="_blank" rel="noopener">Cerca un video dell’esecuzione</a></p>
  ${canale(id)}
  ${VOCE.get(id)?.modelli.length||att(id).mod?`<p style="margin-bottom:14px"><b>${att(id).mod?'Nella tua palestra':'Modelli Panatta da verificare'}:</b> ${(att(id).mod||VOCE.get(id).modelli.map(m=>m.c)).map(c=>esc(nomeM(c))).join(', ')}${att(id).nota?`<br>Regolazioni: ${esc(att(id).nota)}`:''}</p>`:''}
  ${h.length?`<h3>Ultime volte</h3><ul class="lista">${h.slice(0,4).map(x=>`<li><small>${data(x.data)}</small><br>${x.sets.map(s=>esc(fmtS(e,s))).join(' · ')}</li>`).join('')}</ul>`:''}
  ${e.tipo!=='K'?`<label style="margin-top:14px;max-width:260px">Aumento di peso a ogni passo, kg<input id="incEs" data-i="inc" data-v="${esc(id)}" inputmode="decimal" value="${n(incr(id))}"></label>`:''}
  ${e.mio?`<button class="via" style="margin-top:14px" data-a="elimEs" data-v="${esc(id)}">Elimina esercizio</button>`:''}`)}
function dettaglio(id,mod){const s=S.d.sessioni[id];if(!s)return;
  apri(s.nome,`<p>${data(s.data,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p><div class="cifre" style="margin:12px 0">${s.min?`<div><span class="num">${s.min}</span><small>minuti</small></div>`:''}<div><span class="num">${s.items.flatMap(lavoro).length}</span><small>serie</small></div><div><span class="num">${n(tonn(s),0)}</span><small>kg sollevati in totale</small></div>${s.voto?`<div><span class="num">${s.voto} su 5</span><small>come ti sei sentito</small></div>`:''}</div>
  ${mod?`<div class="campi" style="margin-bottom:14px"><label>Nome<input id="s-nome" data-i="sNome" data-s="${esc(id)}" value="${esc(s.nome)}"></label><label>Data<input type="date" id="s-data" data-i="sData" data-s="${esc(id)}" max="${giorno()}" value="${s.data}"></label></div>`:''}
  ${s.items.map((it,i)=>{const e=es(it.ex);return`<div style="padding:10px 0;border-bottom:1px solid var(--line)"><b>${esc(e.nome)}</b>${it.m?` <small>${esc(nomeM(it.m))}</small>`:''}${mod?`<div class="serie3"><small></small><small>${unita(e)[0]}</small><small>${unita(e)[1]}</small><small>riserva</small><span></span></div>`+it.sets.map((x,j)=>`<div class="serie3"><b>${x.w?'R':it.sets.slice(0,j+1).filter(y=>!y.w).length}</b>${['k','r','i'].map(f=>`<input inputmode="decimal" id="e${i}-${j}-${f}" aria-label="${f==='k'?unita(e)[0]:f==='r'?unita(e)[1]:'riserva'}, serie ${j+1}" data-i="sSet" data-s="${esc(id)}" data-x="${i}" data-j="${j}" data-f="${f}" value="${x[f]==null?'':n(x[f])}">`).join('')}<button data-a="sTogli" data-s="${esc(id)}" data-x="${i}" data-j="${j}" aria-label="Togli serie ${j+1}">×</button></div>`).join(''):`<br>${it.sets.map(x=>`${x.w?'<span class="mut">risc. ':''}${esc(fmtS(e,x))}${x.w?'</span>':''}${x.pr?' <b style="color:var(--red)">record</b>':''}`).join(' · ')}`}${it.nota?`<br><small>${esc(it.nota)}</small>`:''}</div>`}).join('')}
  ${s.nota?`<p class="nota" style="margin-top:12px">${esc(s.nota)}</p>`:''}
  <div class="row" style="margin-top:16px">${mod?`<button class="pri" data-a="sess" data-v="${esc(id)}">Fatto</button>`:`<button data-a="sessMod" data-v="${esc(id)}">Modifica</button><button data-a="ripeti" data-v="${esc(id)}">Ripeti</button>`}<button class="via" data-a="elimSess" data-v="${esc(id)}">Elimina</button></div>`)}
function voce(k,g,j){const it=S.d.schede[k].giorni[g].items[j],e=es(it.ex),d=`data-i="voce" data-s="${esc(k)}" data-g="${g}" data-v="${j}"`,b=`data-s="${esc(k)}" data-g="${g}" data-v="${j}"`,L=S.d.schede[k].giorni[g].items.length;
  apri(e.nome,`${figurino(it.ex,esc(e.nome))}<div class="campi">${[['serie','Serie'],['rec','Recupero, secondi'],['lo',`${unita(e)[1]} minime`],['hi',`${unita(e)[1]} massime`],['rir','Ripetizioni in riserva']].map(([f,t])=>`<label>${t[0].toUpperCase()+t.slice(1)}<input id="v-${f}" inputmode="numeric" ${d} data-f="${f}" value="${n(it[f])}"></label>`).join('')}</div>
  <div class="row" style="margin-top:16px"><button data-a="su" ${b} ${j?'':'disabled'}>Sposta su</button><button data-a="giu" ${b} ${j<L-1?'':'disabled'}>Sposta giù</button><button data-a="sostVoce" ${b}>Cambia esercizio</button><button data-a="come" data-v="${esc(it.ex)}">Come si fa</button><button class="via" data-a="elimVoce" ${b}>Togli</button></div>`)}

/* ---------- Allenamento ---------- */
function voceLive(it){const m=macc(it.ex);it={...copia(it),m};const c=consiglia(it);return{...it,sets:[...Array(Math.max(1,it.serie))].map(()=>({k:c.k,r:c.r,i:null}))}}
const voceStd=id=>{const e=es(id),o=prof().obiettivo,d=DOSI[o]['squat,spintaO,spintaV,tiroO,tiroV,anca'.split(',').includes(e.schema)?'S':'I'];return e.tipo==='K'?{ex:id,serie:1,lo:10,hi:20,rir:3,rec:0}:e.sec_?{ex:id,serie:3,lo:30,hi:60,rir:1,rec:60}:{ex:id,serie:d[0],lo:d[1],hi:d[2],rir:d[3],rec:d[4]}};
function inizia(nome,items,scheda,g){put('incorso','ora',{id:nid(),nome,inizio:Date.now(),scheda:scheda||null,giorno:g??null,cur:0,fineRec:0,items:items.map(voceLive)});V.sceltaG=null;veglia();vai('allenamento')}
const salvaLive=()=>put('incorso','ora',live());
let au,blocco;function suona(){if(!prof()?.suono)return;try{navigator.vibrate?.([250,120,250])}catch{}try{for(const[t,f]of[[0,880],[.22,880],[.44,1320]]){const o=au.createOscillator(),g=au.createGain();o.frequency.value=f;o.connect(g).connect(au.destination);g.gain.setValueAtTime(.35,au.currentTime+t);g.gain.exponentialRampToValueAtTime(.001,au.currentTime+t+.2);o.start(au.currentTime+t);o.stop(au.currentTime+t+.2)}}catch{}}
function sblocca(){try{au??=new AudioContext();au.resume()}catch{}}
async function veglia(){try{blocco=await navigator.wakeLock?.request('screen')}catch{}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(live())veglia();tic();invia()}});
function tic(){const L=live(),R=$('#rec');const d=$('#durata');if(d&&L)d.textContent=`Iniziato da ${Math.floor((Date.now()-L.inizio)/60000)} minuti`;
  if(!L||!L.fineRec){R.hidden=true;return}
  const m=(L.fineRec-Date.now())/1000;if(m<=0){const tardi=m<-5;L.fineRec=0;salvaLive();R.hidden=true;if(!tardi)suona();toast('Recupero finito. Tocca alla prossima serie.');return}
  if(R.hidden||!R.innerHTML){R.innerHTML='<progress aria-label="Recupero"></progress><div class="row"><span class="num"></span><span class="grow">Recupero</span><button data-a="rec" data-v="-15">−15</button><button data-a="rec" data-v="15">+15</button><button data-a="rec" data-v="0">Salta</button></div>';R.hidden=false}
  R.querySelector('.num').textContent=mmss(Math.ceil(m));const p=R.querySelector('progress');p.max=L.totRec||90;p.value=m}
setInterval(tic,500);
function chiudiSeduta(){const L=live(),items=L.items.map(i=>({ex:i.ex,...(i.m&&{m:i.m}),nota:i.nota||'',sets:i.sets.filter(s=>s.f).map(({k,r,i,w,t,pr})=>({k,r,i:i??null,...(w&&{w}),...(pr&&{pr}),t}))})).filter(i=>i.sets.length);
  const ult=Math.max(...items.flatMap(i=>i.sets.map(s=>s.t))),fine=Date.now()-ult>18e5?ult:Date.now();
  put('sessioni',L.id,{nome:L.nome,data:giorno(L.inizio),inizio:L.inizio,min:Math.max(1,Math.round((fine-L.inizio)/60000)),scheda:L.scheda,giorno:L.giorno,items,voto:V.voto||null,nota:$('#f-nota')?.value||''});
  put('incorso','ora',null);V.voto=null;try{blocco?.release()}catch{}return L.id}

const mv=(id,f)=>{const s=copia(S.d.schede[id]);f(s);put('schede',id,s)};
const ms=(id,f)=>{const s=copia(S.d.sessioni[id]);f(s);s.items=s.items.filter(i=>i.sets.length);put('sessioni',id,s)};
const mp=f=>{const p=copia(prof());f(p);put('profilo','me',p)};
const mpa=(id,f)=>{const a=copia(att(id));f(a);if(!a.mod?.length)delete a.mod;put('palestra',id,Object.keys(a).some(k=>a[k])?a:null)};
const cur=()=>{const L=live(),it=L.items[L.cur];return{L,it,j:it.mod??it.sets.findIndex(s=>!s.f)}};
function dopoLive(){salvaLive();disegna()}

const A={
  soloV(){V.solo=!V.solo;disegna()},
  att(d){mpa(d.v,a=>{if(d.c==='no'){const x=!a.no;delete a.mod;delete a.si;delete a.no;if(x)a.no=1}else{delete a.no;if(d.c==='si')a.si=a.si?0:1;else a.mod=a.mod?.includes(d.c)?a.mod.filter(c=>c!==d.c):[...(a.mod||[]),d.c]}});disegna()},
  adatta(){const id=prof().attiva,v=S.d.schede[id];let ok=0,no=0;mv(id,s=>{for(const g of s.giorni){const u=new Set(g.items.map(i=>i.ex));for(const it of g.items){if(!manca(it.ex))continue;const e=es(it.ex),k=tutti().filter(x=>x.schema===e.schema&&!u.has(x.id)&&!manca(x.id)&&!x.sec_===!e.sec_&&x.prim.some(m=>e.prim.includes(m))).sort((a,b)=>ceSe(b.id)-ceSe(a.id)||(b.prim[0]===e.prim[0])-(a.prim[0]===e.prim[0]))[0];if(k){it.ex=k.id;u.add(k.id);ok++}else no++}}});disegna();toast(`${ok} ${ok===1?'esercizio sostituito':'esercizi sostituiti'}${no?`, ${no} senza alternativa`:''}.`,()=>put('schede',id,v))},
  ob:d=>{V.ob[d.k]=d.v;disegna()},
  crea(){const o=V.ob,id=nid();if(!pronto.profilo&&db)S.nv=1;const k=num(o.peso);put('schede',id,creaScheda(o));put('profilo','me',{obiettivo:o.obiettivo,livello:+o.livello,giorni:+o.giorni,stile:o.stile,attiva:id,barra:20,dischi:[20,15,10,5,2.5,1.25],suono:true,target:10,inc:{}});if(k)put('corpo',giorno(),{kg:k});vai('oggi')},
  vai:d=>vai(d.v), chiudi:()=>dlg.close(),
  scegliG:d=>{V.sceltaG=+d.v;disegna()},
  inizia(d){sblocca();const p=prossimo(),g=p.sc.giorni[+d.v];inizia(g.nome,g.items,p.id,+d.v)},
  libera(){sblocca();scegli('Con che cosa cominci?',id=>{dlg.close();inizia('Seduta libera',[voceStd(id)])})},
  apri:d=>{const L=live();L.cur=+d.v;dopoLive()},
  passo(d){const{it,j}=cur(),s=it.sets[j];s[d.f]=Math.max(0,Math.round((s[d.f]+ +d.d)*100)/100);dopoLive()},
  riserva(d){const{it,j}=cur(),s=it.sets[j];s.i=s.i===+d.v?null:+d.v;dopoLive()},
  fatta(){sblocca();const{L,it,j}=cur(),s=it.sets[j],e=es(it.ex);if(!s.r)return toast(e.tipo==='K'?'Segna i minuti.':'Segna almeno una ripetizione.');
    const era=s.f;s.f=1;s.t??=Date.now();delete it.mod;delete s.pr;
    if(!s.w){const m=misura(e).f,prec=storia(it.ex,L.id,it.m).flatMap(h=>h.sets),altre=it.sets.filter(x=>x!==s&&x.f&&!x.w);if(prec.length&&m(s)>Math.max(...prec.map(m),...altre.map(m))+.01){s.pr=1;toast('Nuovo record: '+fmtS(e,s)+'.')}
      if(!era)it.sets.slice(j+1).forEach(x=>{if(!x.f&&!x.w)x.k=s.k})}
    if(!era){const resta=it.sets.some(x=>!x.f);if(!resta){const q=L.items.findIndex((x,i)=>i>L.cur&&x.sets.some(y=>!y.f)),z=q>=0?q:L.items.findIndex(x=>x.sets.some(y=>!y.f));if(z>=0)L.cur=z}
      const rec=s.w?45:it.rec;if(rec&&L.items.some(x=>x.sets.some(y=>!y.f))){L.fineRec=Date.now()+rec*1000;L.totRec=rec;$('#rec').innerHTML=''}}
    dopoLive();$('.pannello')?.scrollIntoView({block:'nearest'})},
  modSerie:d=>{live().items[live().cur].mod=+d.v;dopoLive()},
  togliSerie:d=>{const{it}=cur();it.sets.splice(+d.v,1);dopoLive()},
  piuSerie(){const{it}=cur(),u=it.sets.at(-1)||{k:0,r:it.lo};it.sets.push({k:u.k,r:u.r,i:null});dopoLive()},
  risc(){const{it}=cur(),W=it.sets[0].k,b=prof().barra??20,a=x=>Math.max(b,Math.round(x/2.5)*2.5);if(W<=b)return toast('Con il bilanciere vuoto non serve altro riscaldamento.');const v=[[b,10],[a(W*.5),5],[a(W*.7),3],[a(W*.85),2]].filter(([k],i,l)=>k<W&&(!i||k>l[i-1][0]));it.sets.unshift(...v.map(([k,r])=>({k,r,i:null,w:1})));dopoLive()},
  cambiaLive(){const{L,it}=cur(),c=L.cur;scegli('Cambia esercizio',id=>{const x=voceLive({...voceStd(id),...(es(id).tipo!=='K'&&!es(id).sec_&&es(it.ex).tipo!=='K'&&!es(it.ex).sec_?{serie:it.serie,lo:it.lo,hi:it.hi,rir:it.rir,rec:it.rec}:{})});if(it.sets.some(s=>s.f)){it.sets=it.sets.filter(s=>s.f);delete it.mod;x.sets=x.sets.slice(0,Math.max(1,it.serie-lavoro(it).length));L.items.splice(c+1,0,x);L.cur=c+1}else L.items[c]=x;salvaLive();dlg.close()},es(it.ex))},
  viaLive(){const{L}=cur(),v=copia(L);L.items.splice(L.cur,1);L.cur=Math.min(L.cur,L.items.length-1);if(!L.items.length){put('incorso','ora',null);return vai('oggi')}dopoLive();toast('Esercizio rimosso.',()=>put('incorso','ora',v))},
  aggLive(){scegli('Aggiungi esercizio',id=>{const L=live();L.items.push(voceLive(voceStd(id)));L.cur=L.items.length-1;salvaLive();dlg.close()})},
  rec(d){const L=live();if(!L)return;if(+d.v){L.fineRec+=d.v*1000;L.totRec=Math.max(L.totRec,(L.fineRec-Date.now())/1000)}else L.fineRec=0;salvaLive();tic()},
  // Con serie già segnate chiede conferma; senza, azzera subito.
  azzera(){const L=live();if(!L)return;const f=L.items.flatMap(i=>i.sets.filter(s=>s.f)).length;if(!f)return A.annulla();
    apri('Azzerare l’allenamento?',`<p>${f===1?'La serie già segnata andrà persa':`Le ${f} serie già segnate andranno perse`}. Gli allenamenti salvati restano.</p><div class="row" style="margin-top:16px"><button class="pri" id="azzeraSi" data-a="annulla">Azzera</button><button data-a="chiudi">Continua l’allenamento</button></div>`)},
  annulla(){const L=live();if(dlg.open)dlg.close();if(!L)return;const v=copia(L);put('incorso','ora',null);try{blocco?.release()}catch{}vai('oggi');toast('Allenamento azzerato.',()=>put('incorso','ora',v))},
  fine(){const L=live(),f=L.items.flatMap(i=>i.sets.filter(s=>s.f)).length,m=L.items.flatMap(i=>i.sets.filter(s=>!s.f)).length;if(!f)return toast('Non hai ancora segnato serie. Per uscire usa «Azzera allenamento».');
    apri('Termina la seduta',`<p>${f} serie segnate${m?`. Le ${m} non fatte non verranno salvate`:''}.</p><fieldset style="margin:16px 0"><legend>Come ti sei sentito?</legend><div class="scelte">${[1,2,3,4,5].map(x=>`<button style="flex:1" data-a="voto" data-v="${x}" aria-pressed="false">${x}</button>`).join('')}</div><small>1 a pezzi, 5 benissimo</small></fieldset><label>Nota<textarea id="f-nota" rows="3"></textarea></label><button class="pri gran" style="margin-top:16px" data-a="salvaFine">Salva la seduta</button>`)},
  voto(d,b){V.voto=+d.v;dlg.querySelectorAll('[data-a=voto]').forEach(x=>x.setAttribute('aria-pressed',x===b))},
  salvaFine(){const id=chiudiSeduta();dlg.close();vai('storico');dettaglio(id);toast('Seduta salvata.')},
  come:d=>come(d.v), scelto:d=>SC?.(d.v),
  attiva:d=>{mp(p=>p.attiva=d.v);disegna();toast('Scheda attiva.')},
  nuova(){apri('Nuova scheda',`<div class="pila"><p>Scegli un modello: serie e ripetizioni seguono il tuo obiettivo, «${OBIETTIVI[prof().obiettivo].toLowerCase()}».</p><ul class="lista">${Object.entries(MODELLI).map(([k,m])=>`<li><button class="riga" data-a="daModello" data-v="${k}"><span>${m.nome}<small>${m.perche}</small></span></button></li>`).join('')}<li><button class="riga" data-a="daModello" data-v="0"><span>Scheda vuota<small>La costruisci tu, giorno per giorno.</small></span></button></li></ul></div>`)},
  daModello(d){const id=nid(),p=prof();put('schede',id,+d.v?creaScheda({...p,giorni:d.v}):{nome:'La mia scheda',giorni:[{nome:'Giorno 1',items:[]}],creata:Date.now()});V.aperta=id;dlg.close();toast('Scheda creata. Tocca «Usa questa» per attivarla.')},
  duplica(d){const id=nid(),s=copia(S.d.schede[d.v]);s.nome+=' (copia)';s.creata=Date.now();put('schede',id,s);V.aperta=id;disegna()},
  rinomina:d=>apri('Rinomina scheda',`<label>Nome<input id="nomeS" data-i="nomeS" data-s="${esc(d.v)}" value="${esc(S.d.schede[d.v].nome)}"></label>`),
  elimScheda(d){const v=S.d.schede[d.v];put('schede',d.v,null);disegna();toast('Scheda eliminata.',()=>put('schede',d.v,v))},
  aggGiorno(d){V.aperta=d.v;mv(d.v,s=>s.giorni.push({nome:'Giorno '+(s.giorni.length+1),items:[]}));disegna()},
  modGiorno:d=>apri('Modifica giorno',`<label>Nome<input id="nomeG" data-i="nomeG" data-s="${esc(d.s)}" data-g="${d.g}" value="${esc(S.d.schede[d.s].giorni[d.g].nome)}"></label><button class="via" style="margin-top:14px" data-a="elimGiorno" data-s="${esc(d.s)}" data-g="${d.g}">Elimina giorno</button>`),
  elimGiorno(d){const v=S.d.schede[d.s];mv(d.s,s=>s.giorni.splice(d.g,1));dlg.close();toast('Giorno eliminato.',()=>put('schede',d.s,v))},
  modVoce:d=>voce(d.s,+d.g,+d.v),
  aggVoce:d=>scegli('Aggiungi esercizio',id=>{V.aperta=d.s;mv(d.s,s=>s.giorni[d.g].items.push(voceStd(id)));dlg.close()}),
  su:d=>{mv(d.s,s=>{const l=s.giorni[d.g].items;l.splice(d.v-1,0,l.splice(d.v,1)[0])});voce(d.s,+d.g,d.v-1)},
  giu:d=>{mv(d.s,s=>{const l=s.giorni[d.g].items;l.splice(+d.v+1,0,l.splice(d.v,1)[0])});voce(d.s,+d.g,+d.v+1)},
  sostVoce(d){const o=S.d.schede[d.s].giorni[d.g].items[d.v];scegli('Cambia esercizio',id=>{mv(d.s,s=>{const a=es(id),b=es(o.ex),stessa=a.tipo!=='K'&&b.tipo!=='K'&&!a.sec_===!b.sec_;s.giorni[d.g].items[d.v]=stessa?{...o,ex:id}:voceStd(id)});dlg.close()},es(o.ex))},
  elimVoce(d){const v=S.d.schede[d.s];mv(d.s,s=>s.giorni[d.g].items.splice(d.v,1));dlg.close();toast('Esercizio tolto dalla scheda.',()=>put('schede',d.s,v))},
  mese:d=>{V.mese+=+d.v;disegna()}, sett:d=>{V.sett+=+d.v;disegna()}, altre:()=>{V.quante=(V.quante||30)+30;disegna()},
  sess:d=>dettaglio(d.v), sessMod:d=>dettaglio(d.v,true),
  sTogli(d){ms(d.s,s=>s.items[d.x].sets.splice(d.j,1));if(!S.d.sessioni[d.s].items.length){put('sessioni',d.s,null);dlg.close();return toast('Seduta eliminata: non aveva più serie.')}dettaglio(d.s,true)},
  elimSess(d){const v=S.d.sessioni[d.v];put('sessioni',d.v,null);dlg.close();toast('Seduta eliminata.',()=>put('sessioni',d.v,v))},
  ripeti(d){if(live()){return toast('Hai già una seduta in corso.')}sblocca();const s=S.d.sessioni[d.v],pl=S.d.schede[s.scheda]?.giorni[s.giorno]?.items||[];dlg.close();inizia(s.nome,s.items.map(i=>pl.find(x=>x.ex===i.ex)||{...voceStd(i.ex),serie:lavoro(i).length||1}),s.scheda,s.giorno)},
  elimPeso(d){const v=S.d.corpo[d.v];put('corpo',d.v,null);disegna();toast('Peso eliminato.',()=>put('corpo',d.v,v))},
  disco(d){mp(p=>{const x=+d.v;p.dischi=p.dischi.includes(x)?p.dischi.filter(y=>y!==x):[...p.dischi,x]});disegna()},
  nuovoEs(){apri('Crea un esercizio',`<div class="pila"><label>Nome<input id="n-nome"></label><div class="campi"><label>Attrezzo<select id="n-tipo">${Object.entries(TIPI).map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}</select></label><label>Muscolo principale<select id="n-m">${MUSCOLI.map(m=>`<option>${m}</option>`).join('')}</select></label><label>Movimento<select id="n-s">${Object.entries(SCHEMI).map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}</select></label></div><button class="pri" data-a="salvaEs">Salva</button></div>`)},
  salvaEs(){const nome=$('#n-nome').value.trim(),tipo=$('#n-tipo').value;if(!nome)return $('#n-nome').focus();put('esercizi','mio-'+nid(),{nome,tipo,prim:tipo==='K'?[]:[$('#n-m').value],sec:[],schema:tipo==='K'?'cardio':$('#n-s').value,come:[],errore:'',inc:2.5});dlg.close();toast('Esercizio creato.')},
  elimEs(d){const v=S.d.esercizi[d.v];if(storia(d.v).length)return toast('Ha già dei risultati nello storico: non si può eliminare.');put('esercizi',d.v,null);dlg.close();toast('Esercizio eliminato.',()=>put('esercizi',d.v,v))},
  async esporta(d){let t,f;if(d.v==='json'){t=JSON.stringify({app:'diario-di-ghisa',versione:1,dati:S.d});f=`diario-di-ghisa-${giorno()}.json`}else{const q=v=>`"${String(v??'').replace(/"/g,'""').replace(/^([=+@-])/,"'$1")}"`;t='\ufeff'+['data;seduta;esercizio;serie;tipo;kg o km;ripetizioni, secondi o minuti;riserva'].concat(sess().flatMap(s=>s.items.flatMap(i=>i.sets.map((x,j)=>[s.data,q(s.nome),q(es(i.ex).nome),j+1,x.w?'riscaldamento':'lavoro',String(x.k).replace('.',','),String(x.r).replace('.',','),x.i??''].join(';'))))).join('\r\n');f=`allenamenti-${giorno()}.csv`}
    let dl=null;try{dl=await Promise.race([self.claude?.use?.('downloads'),new Promise(r=>setTimeout(r,4000))])}catch{}
    try{if(!dl)throw 0;await dl.save({filename:f,data:new Blob([t],{type:d.v==='json'?'application/json':'text/csv'})})}catch{apri('Copia i dati',`<p>Il file non è stato salvato. Puoi copiare il contenuto da qui.</p><textarea id="testoExp" rows="10" readonly style="margin:12px 0"></textarea><button class="pri" data-a="copiaExp">Copia</button>`);$('#testoExp').value=t}},
  async copiaExp(){try{await navigator.clipboard.writeText($('#testoExp').value);toast('Copiato.')}catch{$('#testoExp').select();toast('Seleziona e copia a mano.')}}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)A[b.dataset.a]?.(b.dataset,b)});

const intero=(v,a,b)=>Math.min(b,Math.max(a,Math.round(num(v))));
const I={
  obpeso:e=>V.ob.peso=e.value,
  set(e){const{it,j}=cur();it.sets[j][e.dataset.f]=num(e.value);salvaLive();if(e.dataset.f==='k'&&$('#bil'))$('#bil').innerHTML=pezzoBil(num(e.value))},
  notaEs(e){const{it}=cur();it.nota=e.value;salvaLive()},
  cerca(e){V.cerca=e.value;ele(e)}, musc(e){V.musc=e.value;ele(e)},
  ck(e){V.ck=e.value;$('#calc').innerHTML=tabMax(num(V.ck)&&num(V.cr)?e1(num(V.ck),num(V.cr)):0)}, cr(e){V.cr=e.value;I.ck($('#ck'))},
};
const ele=e=>{const d=dlg.contains(e);$(d?'#delenco':'#elenco').innerHTML=elenco(d?'scelto':'come',V.cerca,V.musc)};
const C={
  macc(e){const{L,it}=cur();if(it.sets.some(s=>s.f)){e.value=it.m;return toast('Hai già segnato serie su questa macchina. Usa «Cambia esercizio» per aggiungerne un’altra.')}it.m=e.value;const c=consiglia(it,L.id);it.sets.forEach(s=>{if(!s.w){s.k=c.k;s.r=c.r}});e.blur();dopoLive()},
  attNota(e){mpa(e.dataset.v,a=>a.nota=e.value.trim())},
  attAltro(e){const v=e.value.trim().slice(0,60);if(v)mpa(e.dataset.v,a=>{a.mod=[...new Set([...(a.mod||[]),v])];delete a.no});e.value='';e.blur();disegna()},
  selM(e){V.m=e.value;disegna()},
  selEx(e){V.ex=e.value;disegna()},
  prof(e){const f=e.dataset.f;mp(p=>p[f]=f==='obiettivo'?e.value:f==='barra'?num(e.value):intero(e.value,1,40))},
  suono(e){mp(p=>p.suono=e.checked)},
  inc(e){const v=num(e.value);if(v>0)mp(p=>(p.inc??={})[e.dataset.v]=v);else e.value=n(incr(e.dataset.v))},
  nomeS(e){if(e.value.trim())mv(e.dataset.s,s=>s.nome=e.value.trim())},
  nomeG(e){if(e.value.trim())mv(e.dataset.s,s=>s.giorni[e.dataset.g].nome=e.value.trim())},
  voce(e){const d=e.dataset,lim={serie:[1,12],rec:[0,900],lo:[1,600],hi:[1,600],rir:[0,5]}[d.f];mv(d.s,s=>{const i=s.giorni[d.g].items[d.v];i[d.f]=intero(e.value,...lim);if(i.hi<i.lo)i[d.f==='lo'?'hi':'lo']=i[d.f];$('#v-lo').value=i.lo;$('#v-hi').value=i.hi;e.value=i[d.f]})},
  sNome(e){if(e.value.trim())ms(e.dataset.s,s=>s.nome=e.value.trim())}, sData(e){if(e.value&&e.value<=giorno())ms(e.dataset.s,s=>s.data=e.value)},
  sSet(e){const d=e.dataset;ms(d.s,s=>{const x=s.items[d.x].sets[d.j];x[d.f]=d.f==='i'?(e.value===''?null:intero(e.value,0,4)):num(e.value);delete x.pr})},
  async importa(e){try{const j=JSON.parse(await e.files[0].text()),ok=v=>v&&typeof v==='object'&&!Array.isArray(v);if(j.app!=='diario-di-ghisa'||!ok(j.dati))throw 0;
    const arr=Object.values(j.dati.sessioni||{}),sc=Object.values(j.dati.schede||{});if(!arr.every(s=>/^\d{4}-\d\d-\d\d$/.test(s.data)&&Array.isArray(s.items)&&s.items.every(i=>Array.isArray(i.sets)))||!sc.every(s=>Array.isArray(s.giorni)))throw 0;
    let q=0;for(const c of COL)if(c!=='incorso')for(const[id,v]of Object.entries(j.dati[c]||{}))if(ok(v)&&/^[\w-]+$/.test(id)&&(c!=='profilo'||Array.isArray(v.dischi))){put(c,id,v);q++}e.value='';e.blur();disegna();toast(`Ripristinati ${q} elementi.`)}catch{toast('Questo file non è una copia di sicurezza valida.')}}
};
document.addEventListener('input',e=>I[e.target.dataset?.i]?.(e.target));
document.addEventListener('change',e=>C[e.target.dataset?.i]?.(e.target));

/* ---------- Avvio ---------- */
function avvia(st){if(st?.V)Object.assign(V,st.V);const h=location.hash.slice(1);if(TABS.includes(h))V.tab=h;else if(live())V.tab='allenamento';if(prof())caricato=true;disegna();collega()}
const hot=self.claude?.hot;hot?.snapshot?.(()=>({V}));
if(hot?.ready)hot.ready(avvia);else avvia(hot?.data);
}
