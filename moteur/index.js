
const D=SITE.projets.map(p=>[p.image,p.affiche||p.image]),N=D.length,main=document.querySelector('main'),nav=document.querySelector('nav'),corners=document.querySelector('.corners');
const mobile=matchMedia('(max-width:700px) and (orientation:portrait)'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const mod=(a,n)=>((a%n)+n)%n;
const cards=D.map(([a,b],i)=>{const c=document.createElement('div');c.className='card';c.innerHTML=`<img class="photo" src="${a}" alt="" data-i="${i}"><img class="poster" src="${b}" alt="">`;main.append(c);return c});
const dots=D.map((_,i)=>{const d=document.createElement('button');d.ariaLabel='Projet '+(i+1);d.onclick=()=>go(i);nav.append(d);return d});
nav.onpointermove=e=>{if(!e.buttons)return;const i=dots.indexOf(document.elementFromPoint(e.clientX,e.clientY));if(i>=0)go(i)};
nav.onpointerdown=e=>e.target.releasePointerCapture?.(e.pointerId);
let mouse=null;main.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')mouse=[e.clientX,e.clientY]});main.onpointerleave=()=>mouse=null;
const under=()=>mouse&&document.elementFromPoint(...mouse)?.closest('.card');
const mark=(c,i,v)=>{cards.forEach(x=>x.classList.toggle('on',x===c));dots.forEach((d,k)=>d.setAttribute('aria-current',k===i));if(!calm)corners.style.transform=`translateX(${v}px) skewX(${v*.12}deg)`};

cards.forEach(c=>c.remove());
// Placement libre : positions, tailles et ordre tirés au hasard à chaque visite, sur un plan qui boucle.
// Formes des vignettes. Supprimez une ligne de LIBRES pour retirer une forme.
const LIBRES=[
 'polygon(2% 0,100% 2%,97% 100%,0 96%)',                                // quadrilatère
 'polygon(50% 0,100% 12%,96% 100%,4% 98%,0 14%)',                       // pentagone
 'polygon(14% 0,86% 1%,100% 16%,97% 90%,84% 100%,9% 97%,0 82%,2% 10%)'  // forme libre
];
const css=document.createElement('style');
css.textContent='.card.decoupe .poster{left:16%;top:16%;width:68%;height:68%}header #mail{text-transform:none}@media(max-width:700px) and (orientation:portrait){main{inset:84px 0 30px}}';
document.head.append(css);
const auHasard=l=>l[Math.floor(Math.random()*l.length)];
const ESPACE=.3; // 0.5 = plus serré, 2 = plus aéré
let x=0,y=0,tx=0,ty=0,vx=0,vy=0,drag=null,aim=false,last=performance.now(),wait=0,cw,W,H,poses=[],vu='';
const boucle=(d,L)=>mod(d+L/2,L)-L/2;
function size(){
 vu=innerWidth+'/'+mobile.matches;
 cw=mobile.matches?innerWidth*.42:Math.min(innerWidth*.18,280);
 const marge=(mobile.matches?6:10)*ESPACE;
 W=Math.max(innerWidth+cw*2.5,cw*7);H=Math.max(innerHeight+cw*3,cw*7);
 poses.forEach(p=>p.el.remove());poses=[];
 // Le plan est découpé au hasard : on obtient des formats variés (hauts, carrés, larges) sans grands vides.
 (function couper(gx,gy,gw,gh){
  const tropL=gw>cw*1.35,tropH=gh>cw*1.5;
  if(tropL||tropH){
   const t=.34+Math.random()*.32,enLargeur=tropL&&(!tropH||gw/gh>.6+Math.random()*.8);
   if(enLargeur){couper(gx,gy,gw*t,gh);couper(gx+gw*t,gy,gw*(1-t),gh)}
   else{couper(gx,gy,gw,gh*t);couper(gx,gy+gh*t,gw,gh*(1-t))}
   return}
  let w=gw-marge,h=gh-marge,decoupe;
  const r=w/h;
  if(r>.75&&r<1.33){ // case presque carrée : rond, carré ou forme libre
   decoupe=auHasard(['circle(50%)','none','none',...LIBRES]);
   if(decoupe!==LIBRES[0]&&decoupe!==LIBRES[1]&&decoupe!==LIBRES[2])w=h=Math.min(w,h)}
  else decoupe=auHasard(['none','none','none',...LIBRES]);
  poses.push({x:gx+gw/2+(Math.random()-.5)*(gw-marge-w),y:gy+gh/2+(Math.random()-.5)*(gh-marge-h),w,h,decoupe})
 })(0,0,W,H);
 // Chaque emplacement reçoit un projet, le plus loin possible de ses doubles.
 const compte=Array(N).fill(0);
 poses.sort(()=>Math.random()-.5).forEach((p,k)=>{
  let best,score=-Infinity;
  for(let i=0;i<N;i++){
   let proche=W+H;poses.slice(0,k).forEach(q=>{if(q.i===i)proche=Math.min(proche,Math.hypot(boucle(p.x-q.x,W),boucle(p.y-q.y,H)))});
   const s=proche-compte[i]*cw*.6+Math.random()*cw*.4;if(s>score){score=s;best=i}}
  p.i=best;compte[best]++;
  p.el=cards[best].cloneNode(true);p.el.classList.remove('on');p.el.style.cssText=`--w:${p.w}px;--h:${p.h}px;clip-path:${p.decoupe}`;p.el.classList.toggle('decoupe',p.decoupe!=='none');main.append(p.el)});
 // La première vue est centrée sur une vignette.
 x=tx=poses[0].x;y=ty=poses[0].y}
size();addEventListener('resize',()=>{if(vu!==innerWidth+'/'+mobile.matches)size()});
const distance=p=>Math.hypot(boucle(p.x-x,W),boucle(p.y-y,H));
function go(i){const p=poses.filter(p=>p.i===i).sort((a,b)=>distance(a)-distance(b))[0];if(!p)return;tx=x+boucle(p.x-x,W);ty=y+boucle(p.y-y,H);vx=vy=0;aim=true;wait=performance.now()+2500}
const stop=()=>{if(aim){tx=x;ty=y;aim=false}};
main.onpointerdown=e=>{if(e.button)return;stop();drag={x:e.clientX,y:e.clientY,t:e.timeStamp};vx=vy=0;tx=x;ty=y;main.setPointerCapture(e.pointerId);main.classList.add('drag')};
main.addEventListener('pointermove',e=>{if(!drag)return;const dx=drag.x-e.clientX,dy=drag.y-e.clientY,s=Math.max(8,e.timeStamp-drag.t)/1000;tx+=dx;ty+=dy;vx=dx/s;vy=dy/s;drag={x:e.clientX,y:e.clientY,t:e.timeStamp}});
main.onpointerup=main.onpointercancel=e=>{if(!drag)return;if(calm||e.timeStamp-drag.t>100)vx=vy=0;drag=null;main.classList.remove('drag');wait=performance.now()+1500};
main.onwheel=e=>{e.preventDefault();stop();vx=vy=0;tx+=e.deltaX;ty+=e.deltaY;wait=performance.now()+1500};
addEventListener('keydown',e=>{const k={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(k){stop();tx+=k[0]*cw;ty+=k[1]*cw*1.3;wait=performance.now()+2000}});
function frame(t){const dt=Math.min(.04,(t-last)/1000);last=t;
 if(!drag&&(vx||vy)){tx+=vx*dt;ty+=vy*dt;const k=Math.exp(-2*dt);vx*=k;vy*=k;if(Math.hypot(vx,vy)<8)vx=vy=0}
 let over=under();
 if(!drag&&!over&&!calm&&!vx&&!vy&&t>wait){aim=false;tx+=16*dt;ty+=9*dt}
 const bx=x,ease=1-Math.exp(-(drag?22:8)*dt);x+=(tx-x)*ease;y+=(ty-y)*ease;
 let front=poses[0],best=Infinity;
 poses.forEach(p=>{const dx=boucle(p.x-x,W),dy=boucle(p.y-y,H),d=Math.hypot(dx,dy);p.el.style.transform=`translate(-50%,-50%) translate(${dx}px,${dy}px)`;if(d<best){best=d;front=p}});
 over=drag?null:under();
 const lit=over||(mobile.matches&&!drag&&!vx&&!vy&&best<cw*.4?front.el:null);
 poses.forEach(p=>p.el.classList.toggle('on',p.el===lit));
 dots.forEach((d,k)=>d.setAttribute('aria-current',k===front.i));
 if(!calm)corners.style.transform=`translateX(${Math.tanh((x-bx)/Math.max(dt,.001)/900)*11}px)`;
 requestAnimationFrame(frame)}
requestAnimationFrame(frame);

const $=s=>document.querySelector(s);
$('#nom').textContent=SITE.nom;$('#mail').href='mailto:'+SITE.email;$('#mail').textContent=SITE.email;
$('#apropos div').innerHTML='<h1>À propos</h1>'+SITE.apropos.map(t=>`<p>${t}</p>`).join('');
$('#mentions div').innerHTML='<h1>Mentions légales</h1>'+SITE.mentions.map(t=>`<p>${t}</p>`).join('');
SITE.projets.forEach((p,i)=>{const li=document.createElement('li');li.tabIndex=0;const s=document.createElement('span');s.textContent=p.titre;li.append(s);li.onclick=()=>{show();go(i)};li.onkeydown=e=>{if(e.key==='Enter')li.onclick()};$('#index ul').append(li);dots[i].ariaLabel=p.titre});
function show(id){document.querySelectorAll('.panel').forEach(p=>p.classList.toggle('open',p.id===id))}
document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>show($('#'+b.dataset.panel).classList.contains('open')?null:b.dataset.panel));
addEventListener('keydown',e=>{if(e.key==='Escape')show()});
let start=null;main.addEventListener('pointerdown',e=>start=[e.clientX,e.clientY]);
main.addEventListener('pointerup',e=>{if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>6)return;const c=document.elementFromPoint(e.clientX,e.clientY)?.closest('.card'),p=c&&SITE.projets[c.firstChild.dataset.i];if(p?.lien)location.href=p.lien});

// PAGE PROJET : au clic sur une vignette, affiche le texte et toutes les images du projet.
(()=>{
const css=document.createElement('style');
css.textContent='#fiche>div{max-width:60rem}#fiche img{display:block;width:100%;height:auto;margin:0 0 24px}#fiche p{max-width:42rem;white-space:pre-line}#fiche a{color:#777;text-decoration:none}';
document.head.append(css);
const fiche=document.createElement('section');fiche.className='panel';fiche.id='fiche';document.body.append(fiche);
const boite=document.createElement('div');fiche.append(boite);
const retour=document.createElement('a');retour.href='#';retour.textContent='← Retour';retour.onclick=e=>{e.preventDefault();show()};
const el=(tag,texte)=>{const n=document.createElement(tag);n.textContent=texte;return n};
function ouvrir(p){
 boite.replaceChildren(retour,el('h1',p.titre));
 [].concat(p.texte||[]).forEach(t=>boite.append(el('p',t)));
 (p.images&&p.images.length?p.images:[p.image]).forEach((src,i)=>{const img=el('img','');img.src=src;img.alt=p.titre+' '+(i+1);img.loading='lazy';boite.append(img)});
 show('fiche');fiche.scrollTop=0}
let depart=null;
main.addEventListener('pointerdown',e=>depart=e.button?null:[e.clientX,e.clientY]);
main.addEventListener('pointerup',e=>{if(!depart||Math.hypot(e.clientX-depart[0],e.clientY-depart[1])>6)return;const c=document.elementFromPoint(e.clientX,e.clientY)?.closest('.card'),p=c&&SITE.projets[c.firstChild.dataset.i];if(p&&!p.lien)setTimeout(()=>ouvrir(p),30)});
document.querySelectorAll('#index li').forEach((li,i)=>li.addEventListener('click',()=>{if(!SITE.projets[i].lien)ouvrir(SITE.projets[i])}));
})();

// PHOTO A PROPOS : photo à côté du texte de présentation (empilés sur téléphone), CV en dessous.
(()=>{
if(!SITE.photo)return;
const css=document.createElement('style');
css.textContent='#apropos>div{max-width:60rem}.bio{display:flex;gap:32px;align-items:flex-start;margin-bottom:40px}.bio img{width:40%;height:auto}.bio div{flex:1}.bio p:first-child{margin-top:0}@media(max-width:700px){.bio{display:block}.bio img{width:100%}.bio p:first-child{margin-top:16px}}';
document.head.append(css);
const bio=document.createElement('div');bio.className='bio';
const img=document.createElement('img');img.src=SITE.photo;img.alt=SITE.nom;
const texte=document.createElement('div');
[].concat(SITE.presentation||[]).forEach(t=>{const p=document.createElement('p');p.textContent=t;texte.append(p)});
bio.append(img,texte);document.querySelector('#apropos h1').after(bio);
})();
