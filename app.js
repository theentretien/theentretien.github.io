{
const TH={1:'Principes et valeurs de la République',2:'Système institutionnel et politique',3:'Droits et devoirs',4:'Histoire, géographie et culture',5:'Vivre dans la société française'};
const LVN={csp:'Carte de séjour pluriannuelle',cr:'Carte de résident / naturalisation'};
const NOTE={csp:'Questions de la liste officielle CSP.',cr:"Questions de la liste officielle « carte de résident ». La naturalisation a sa propre liste, proche de celle-ci : vérifiez sur le site officiel."};
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem('ec_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('ec_'+k,JSON.stringify(v))}catch(e){}}};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
let ALL=[],lv=store.get('lv','cr'),Q=null,timerId=null;
const pool=()=>ALL.filter(x=>x.lv.includes(lv));
const situ=()=>ALL.filter(x=>x.lv.includes('situ'));
const isSitu=x=>x.lv.includes('situ');

function show(v){
  for(const s of document.querySelectorAll('.view'))s.hidden=s.id!=='v-'+v;
  for(const a of document.querySelectorAll('.tabs a'))a.classList.toggle('on',a.dataset.v===v);
  window.scrollTo(0,0);
}
function route(){
  const h=location.hash.slice(1)||'accueil';
  if(Q&&!Q.done&&h==='accueil'&&!$('#v-quiz').hidden)return;
  if(['accueil','revision','erreurs','infos'].includes(h)){stopTimer();Q=null;show(h);if(h==='accueil')home();if(h==='revision')revision();if(h==='erreurs')errors();}
}

function home(){
  for(const b of document.querySelectorAll('.pill'))b.setAttribute('aria-checked',b.dataset.lv===lv);
  $('#lvnote').textContent=NOTE[lv];
  const p=pool();
  $('#themes').innerHTML=Object.keys(TH).map(t=>`<button data-t="${t}"><span class="l">${esc(TH[t])}</span><span>${p.filter(x=>x.t==t).length} questions</span></button>`).join('')+`<button data-t="situ"><span class="l">Mises en situation</span><span>${situ().length} cas</span></button>`;
  const hist=store.get('hist',[]).filter(h=>h.mode==='exam'&&h.lv===lv).slice(-5).reverse();
  if(!hist.length){$('#stats').innerHTML='<p class="muted small">Vos résultats d\'examen blanc s\'afficheront ici.</p>';return}
  const last3=hist.slice(0,3),ready=last3.length===3&&last3.every(h=>h.s>=34);
  $('#stats').innerHTML=`<p class="verdict">${ready?'Prêt : vos 3 derniers examens blancs dépassent 34/40.':'Objectif : 3 examens blancs de suite à 34/40 ou plus.'}</p>`+hist.map(h=>`<div class="row"><span>${new Date(h.d).toLocaleDateString('fr-FR')}</span><strong>${h.s}/40 ${h.s>=32?'✓':'✗'}</strong></div>`).join('');
}

function buildExam(){
  const p=pool(),by={};for(const x of p)(by[x.t]=by[x.t]||[]).push(x);
  const n={},tot=p.length;let sum=0;
  for(const t in by){n[t]=Math.max(1,Math.round(28*by[t].length/tot));sum+=n[t]}
  const ts=Object.keys(by).sort((a,b)=>by[b].length-by[a].length);let i=0;
  while(sum!==28){const t=ts[i++%ts.length];if(sum<28){n[t]++;sum++}else if(n[t]>1){n[t]--;sum--}}
  let qs=[];for(const t in by)qs=qs.concat(shuffle(by[t]).slice(0,n[t]));
  qs.sort((a,b)=>a.t-b.t);
  return qs.concat(shuffle(situ()).slice(0,12));
}
function start(mode,items,title){
  Q={mode,title,items:items.map(x=>({x,opts:shuffle([{s:x.a,ok:true,w:x.x},...x.d.map((d,i)=>({s:d,ok:false,w:x.w[i]}))]),pick:-1})),i:0,done:false};
  if(mode==='exam'){Q.end=Date.now()+45*60000;timerId=setInterval(tick,1000);tick()}else $('#qtimer').textContent='';
  history.replaceState(null,'','#accueil');show('quiz');renderQ();
}
function tick(){const ms=Q.end-Date.now();if(ms<=0){finish();return}const m=Math.floor(ms/60000),s=Math.floor(ms/1000)%60;const el=$('#qtimer');el.textContent=`${m}:${String(s).padStart(2,'0')}`;el.classList.toggle('low',ms<5*60000)}
function stopTimer(){if(timerId){clearInterval(timerId);timerId=null}}

function renderQ(){
  const it=Q.items[Q.i],x=it.x;
  $('#qcount').textContent=`Question ${Q.i+1} / ${Q.items.length}`;
  $('#qbar').style.width=(100*Q.i/Q.items.length)+'%';
  $('#qtheme').textContent=isSitu(x)?'Mise en situation · '+TH[x.t]:TH[x.t];
  $('#qtext').textContent=x.q;
  $('#opts').innerHTML=it.opts.map((o,i)=>`<button class="opt" data-i="${i}"><b>${'ABCD'[i]}</b><span>${esc(o.s)}</span></button>`).join('');
  $('#fb').hidden=true;$('#next').hidden=true;
  $('#next').textContent=Q.i===Q.items.length-1?'Voir mon résultat':'Question suivante';
}
function pick(i){
  const it=Q.items[Q.i];if(it.pick>=0&&Q.mode!=='exam')return;
  it.pick=i;
  const btns=[...document.querySelectorAll('.opt')];
  if(Q.mode==='exam'){btns.forEach((b,j)=>b.classList.toggle('sel',j===i));$('#next').hidden=false;return}
  btns.forEach((b,j)=>{b.disabled=true;const o=it.opts[j];if(o.ok)b.classList.add('good');else if(j===i)b.classList.add('bad');
    if(!o.ok&&o.w){const w=document.createElement('span');w.className='why';w.textContent=o.w;b.lastElementChild.appendChild(w)}});
  const fb=$('#fb'),ok=it.opts[i].ok,good=it.opts.find(o=>o.ok);
  fb.className='fb'+(ok?'':' ko');fb.hidden=false;
  fb.innerHTML=ok?`<p><strong>Bonne réponse.</strong> ${esc(it.x.x)}</p>`:`<p><strong>Votre réponse est fausse.</strong> ${esc(it.opts[i].w)}</p><p><strong>Bonne réponse : ${esc(good.s)}.</strong> ${esc(it.x.x)}</p>`;
  markErr(it.x.id,ok);$('#next').hidden=false;$('#next').focus({preventScroll:true});
}
function markErr(id,ok){const e=store.get('errs',{});if(ok)delete e[id];else e[id]=(e[id]||0)+1;store.set('errs',e)}
function next(){if(Q.i<Q.items.length-1){Q.i++;renderQ();window.scrollTo(0,0)}else finish()}

function finish(){
  stopTimer();Q.done=true;
  const n=Q.items.length,s=Q.items.filter(it=>it.pick>=0&&it.opts[it.pick].ok).length;
  if(Q.mode==='exam'){for(const it of Q.items)markErr(it.x.id,it.pick>=0&&it.opts[it.pick].ok);const h=store.get('hist',[]);h.push({d:Date.now(),mode:'exam',lv,s,n});store.set('hist',h.slice(-50))}
  const pass=Q.mode==='exam'?(s>=32?'Réussi : il faut 32 bonnes réponses sur 40.':'Pas encore : il faut 32 bonnes réponses sur 40.'):`${Q.title}`;
  $('#score').innerHTML=`${s}/${n}<small>${esc(pass)}</small>`;
  const bt={};for(const it of Q.items){const k=isSitu(it.x)?'Mises en situation':TH[it.x.t];bt[k]=bt[k]||[0,0];bt[k][1]++;if(it.pick>=0&&it.opts[it.pick].ok)bt[k][0]++}
  $('#bytheme').innerHTML=Object.entries(bt).map(([k,[a,b]])=>`<div class="bt"><span>${esc(k)}</span><span class="m"><i data-w="${Math.round(100*a/b)}"></i></span><span>${a}/${b}</span></div>`).join('');
  for(const i of document.querySelectorAll('#bytheme i'))i.style.width=i.dataset.w+'%';
  const wrong=Q.items.filter(it=>!(it.pick>=0&&it.opts[it.pick].ok));
  $('#review').innerHTML=wrong.length?wrong.map(rv).join(''):'<p>Aucune erreur. Bravo !</p>';
  show('result');
}
function rv(it){
  const g=it.opts.find(o=>o.ok),p=it.pick>=0?it.opts[it.pick]:null;
  return `<div class="rv ko"><h3>${esc(it.x.q)}</h3>${p?`<p>Votre réponse : <strong>${esc(p.s)}</strong>. ${esc(p.w)}</p>`:'<p>Pas de réponse.</p>'}<p>Bonne réponse : <strong>${esc(g.s)}</strong>. ${esc(it.x.x)}</p></div>`;
}

function card(x){
  return `<details class="rq"><summary>${esc(x.q)}<span class="tag">${isSitu(x)?'Situation':x.lv.map(l=>l.toUpperCase()).join(' · ')}</span></summary><p><strong>✓ ${esc(x.a)}</strong><br>${esc(x.x)}</p><ul>${x.d.map((d,i)=>`<li>${esc(d)} : ${esc(x.w[i])}</li>`).join('')}</ul></details>`;
}
function revision(){
  const sel=$('#ftheme');if(!sel.options.length)sel.innerHTML='<option value="">Tous les thèmes</option>'+Object.keys(TH).map(t=>`<option value="${t}">${esc(TH[t])}</option>`).join('')+'<option value="situ">Mises en situation</option>';
  const q=$('#search').value.trim().toLowerCase(),t=sel.value;
  let L=pool().concat(situ());
  if(t==='situ')L=situ();else if(t)L=L.filter(x=>x.t==t&&!isSitu(x));
  if(q)L=L.filter(x=>(x.q+' '+x.a+' '+x.x).toLowerCase().includes(q));
  $('#rcount').textContent=`${L.length} question${L.length>1?'s':''} · ${LVN[lv]}`;
  $('#rlist').innerHTML=L.map(card).join('');
}
function errors(){
  const e=store.get('errs',{}),L=ALL.filter(x=>e[x.id]);
  $('#go-err').hidden=!L.length;
  $('#elist').innerHTML=L.length?L.map(card).join(''):'<p>Aucune erreur enregistrée pour l\'instant.</p>';
}

document.addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b)return;
  if(b.classList.contains('pill')){lv=b.dataset.lv;store.set('lv',lv);home()}
  else if(b.id==='go-exam')start('exam',buildExam(),'Examen blanc');
  else if(b.closest('#themes')){const t=b.dataset.t;const L=t==='situ'?situ():pool().filter(x=>x.t==t);start('train',shuffle(L).slice(0,15),t==='situ'?'Mises en situation':TH[t])}
  else if(b.classList.contains('opt')&&!b.disabled)pick(+b.dataset.i);
  else if(b.id==='next')next();
  else if(b.id==='quit'){stopTimer();Q=null;location.hash='accueil';route()}
  else if(b.id==='again'){Q=null;location.hash='accueil';route()}
  else if(b.id==='go-err'){const e=store.get('errs',{});start('train',shuffle(ALL.filter(x=>e[x.id])).slice(0,20),'Mes erreurs')}
  else if(b.id==='wipe'){for(const k of ['errs','hist'])store.set(k,k==='hist'?[]:{});b.textContent='Résultats effacés'}
});
$('#search').addEventListener('input',revision);$('#ftheme').addEventListener('change',revision);
window.addEventListener('hashchange',route);
$('#yr').textContent=new Date().getFullYear();
fetch('questions.json').then(r=>r.json()).then(d=>{ALL=d.items;route()}).catch(()=>{document.querySelector('main').insertAdjacentHTML('afterbegin','<p class="wrap">Impossible de charger les questions. Rechargez la page.</p>')});
}
