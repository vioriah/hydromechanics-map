(()=>{
'use strict';
const $=id=>document.getElementById(id),byKey=new Map(),board=$('board');
for(const pair of PortalPairs){
 pair.ends.forEach((from,i)=>{
  byKey.set(from.key,{from,to:pair.ends[1-i],pair});
 });
}
const math=tex=>katex.renderToString(tex,{throwOnError:true,strict:'ignore',trust:false});
const url=k=>'#atlas/node/'+k;
const name=k=>Hydro.topics[k].title;
const parent=$('map-navigation').querySelector('.map-switch');
const launch=document.createElement('button');
launch.id='portal-list';launch.type='button';launch.setAttribute('aria-haspopup','dialog');
launch.textContent='Порталы';launch.title='Порталы между темами';
parent.append(launch);
const pop=document.createElement('section');
pop.id='math-reminder';pop.hidden=true;pop.setAttribute('role','dialog');
pop.setAttribute('aria-labelledby','portal-heading');
const shelf=document.createElement('dialog');
shelf.id='portal-browser';shelf.setAttribute('aria-labelledby','portal-name');
document.body.append(pop,shelf);
const cross='<button type="button" class="portal-close" aria-label="Закрыть">×</button>';
function formula(end,here=false){
 const type=here?'div':'a',attrs=here?'':' href="'+url(end.key)+'" aria-label="Открыть на карте · '+name(end.key)+'"';
 return '<'+type+' class="portal-formula" style="--tone:'+AtlasTone.css(end.key)+'"'+attrs+'><span>'+end.label+'</span><div>'+math(end.formula)+'</div></'+type+'>';
}
function compare(from,to,pair,here){
 return '<div class="portal-compare">'+formula(from,here)+formula(to)+'</div><p>'+pair.note+'</p>';
}
let anchor=null,pinned=false,hideTimer,skipFocus=false;
function stopTimer(){clearTimeout(hideTimer)}
function close(focus=false){
 stopTimer();
 const button=anchor;
 if(!button)return;
 button.setAttribute('aria-expanded','false');
 anchor=null;pinned=false;pop.hidden=true;
 if(focus&&button.isConnected){skipFocus=true;button.focus({preventScroll:true});skipFocus=false}
}
function soon(){
 stopTimer();
 if(!pinned)hideTimer=setTimeout(()=>close(),230);
}
function position(){
 if(!anchor)return;
 if(!anchor.isConnected||!anchor.getClientRects().length){close();return}
 const r=anchor.getBoundingClientRect(),w=pop.offsetWidth,h=pop.offsetHeight;
 const gap=8,pad=10,W=document.documentElement.clientWidth,H=innerHeight;
 if(r.bottom<0||r.top>H||r.left>W||r.right<0){close();return}
 const right=W-r.right-w-gap>=pad,left=r.left-w-gap>=pad;
 let x=right?r.right+gap:left?r.left-gap-w:(r.left+r.right-w)/2;
 let y=right||left?r.top-15:r.bottom+gap+h<=H-pad?r.bottom+gap:r.top-gap-h;
 x=Math.max(pad,Math.min(x,W-w-pad));y=Math.max(pad,Math.min(y,H-h-pad));
 pop.style.left=Math.round(x)+'px';pop.style.top=Math.round(y)+'px';
}
function fill(){
 const {from,to,pair}=byKey.get(anchor.dataset.portal);
 pop.innerHTML='<header><span id="portal-heading">Это напоминает…</span>'+cross+'</header>'+
  '<h3 style="color:'+AtlasTone.css(to.key)+'">'+to.label+'</h3>'+compare(from,to,pair,true)+
  '<footer><a href="'+url(to.key)+'">Открыть узел</a></footer>';
 pop.scrollTop=0;pop.hidden=false;position();
}
function show(button){
 if(shelf.open)return;
 stopTimer();
 if(button===anchor)return;
 close();anchor=button;
 button.setAttribute('aria-expanded','true');fill();
}
pop.addEventListener('pointerenter',stopTimer);
pop.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')soon()});
pop.addEventListener('focusin',()=>{stopTimer();pinned=true});
pop.addEventListener('click',e=>{
 if(e.target.closest('.portal-close'))close(true);
 if(e.target.closest('a'))close();
});
document.addEventListener('pointerdown',e=>{
 if(anchor&&!pop.contains(e.target)&&!anchor.contains(e.target))close();
},true);
document.addEventListener('focusin',e=>{
 if(anchor&&!pop.contains(e.target)&&!anchor.contains(e.target))close();
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&(anchor||shelf.open)){
  e.preventDefault();e.stopImmediatePropagation();
  if(shelf.open)shelf.close();else close(true);
 }else if(anchor&&e.key==='Tab'&&e.target===anchor&&!e.shiftKey){
  e.preventDefault();pop.querySelector('a').focus({preventScroll:true});
 }
},true);
window.addEventListener('resize',()=>close());
document.addEventListener('scroll',e=>{
 if(anchor&&!pop.contains(e.target)&&e.target!==pop)close();
},true);
function marker(k){
 const button=document.createElement('button');
 button.type='button';button.className='math-portal';button.textContent='!!';button.dataset.portal=k;
 button.setAttribute('aria-label','Это напоминает… '+byKey.get(k).to.label+' · '+name(k));
 button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-expanded','false');
 button.setAttribute('aria-controls',pop.id);
 button.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!pinned)show(button)});
 button.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&button===anchor)soon()});
 button.addEventListener('focus',()=>{if(!skipFocus&&button.matches(':focus-visible'))show(button)});
 button.addEventListener('click',e=>{
  e.stopPropagation();
  if(anchor===button&&pinned){close();return}
  show(button);pinned=true;
  if(e.detail===0)pop.querySelector('a').focus({preventScroll:true});
 });
 return button;
}
// Position real, focusable buttons over the corners. The map's original
// buttons, arrows, print layer and click/drag targets stay independent.
// The plan and the viscosity diagram show the same two conclusions.
const plan=document.querySelector('#read-overview');
const balances={ 'fluid-impulse':'ns', internal:'heatbalance' };
function attach(){
 if(anchor&&!anchor.isConnected)close();
 const grid=plan.querySelector('.br-grid');
 const ends=new Map();
 if(grid){
  for(const el of grid.querySelectorAll('button[data-concept]'))ends.set(el.dataset.concept,el);
 }else{
  for(const el of plan.querySelectorAll('.read-join[data-law]')){
   const key=balances[AtlasPlan.laws[el.dataset.law].key];
   if(key)ends.set(key,el);
  }
 }
 // A compact view only shows a portal if both conclusions are on it.
 for(const {ends:[a,b]} of PortalPairs){
  const left=ends.get(a.key),right=ends.get(b.key);
  if(!left||!right)continue;
  for(const [el,key] of [[left,a.key],[right,b.key]]){
   const button=marker(key);
   button.classList.add('portal-end');
   if(grid){
    button.style.gridColumn=el.style.gridColumnStart+' / span 1';
    button.style.gridRow=el.style.gridRowStart+' / span 1';
   }else{
    const wrap=document.createElement('div');
    wrap.className='portal-balance';
    el.replaceWith(wrap);wrap.append(el);
   }
   el.after(button);
  }
 }
}
const observer=new MutationObserver(attach);
observer.observe(plan,{childList:true});
attach();
const cloud=document.createElement('div');
cloud.className='portal-layer portal-sheet';board.append(cloud);
const points=ATLAS.nodes.filter(n=>byKey.has(n.id)).map(n=>{
 const b=marker(n.id);b.hidden=true;cloud.append(b);return [n,b];
});
function layout(x,y,k,w,h){
 if(anchor&&cloud.contains(anchor))close();
 for(const [n,b] of points){
  const u=w/2+(n.x+n.w/2-x)*k-6,v=h/2+(n.y-n.h/2-y)*k;
  const show=k>=.32&&u>=12&&u<w-10&&v>=8&&v<h-10;
  if(b.hidden===show)b.hidden=!show;
  if(show)b.style.transform='translate('+Math.round(u-15)+'px,'+Math.round(v-14)+'px)';
 }
}
window.MathPortals={layout};
const camera=CourseAtlas.viewport();
if(camera.w&&board.clientWidth)layout(camera.x,camera.y,board.clientWidth/camera.w,board.clientWidth,board.clientHeight);

// This compact index also makes the comparisons reachable at overview zoom.
function buildShelf(){
 shelf.innerHTML='<header><h2 id="portal-name">Порталы</h2>'+cross+'</header>'+
 '<div class="portal-scroll"><p>Выберите пару, затем нажмите на формулу, чтобы открыть её на карте.</p>'+
 PortalPairs.map(({title,ends:[a,b],note})=>
  '<details name="portal-choice"><summary><span style="color:'+AtlasTone.css(a.key)+'">'+a.label+'</span><b aria-hidden="true">↔</b><span style="color:'+AtlasTone.css(b.key)+'">'+b.label+'</span></summary>'+
  '<div class="portal-detail"><h4>'+title+'</h4>'+compare(a,b,{note},false)+'</div></details>'
 ).join('')+
 '<details class="formula-notes"><summary>Сравнения отдельных формул</summary><div></div></details></div>';
 const notes=shelf.querySelector('.formula-notes');
 notes.addEventListener('toggle',()=>{
  if(!notes.open||notes.lastElementChild.childElementCount)return;
  let group='';
  notes.lastElementChild.innerHTML=FormulaExamples.map(({group:g,title,ends:[a,b],note})=>{
   const head=g===group?'':'<h3>'+g+'</h3>';group=g;
   return head+'<details name="formula-note"><summary>'+title+'</summary>'+
    '<div class="portal-detail"><div class="portal-compare">'+formula(a,true)+formula(b,true)+'</div><p>'+note+'</p></div></details>';
  }).join('');
 });
 shelf.querySelector('.portal-close').onclick=()=>shelf.close();
 shelf.addEventListener('click',e=>{
  if(e.target.closest('a')){shelf.close();return}
  if(e.target===shelf){
   const r=shelf.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)shelf.close();
  }
 });
 shelf.addEventListener('toggle',e=>{
  if(e.target.matches('details[open]:not(.formula-notes)'))e.target.scrollIntoView({block:'nearest'});
 },true);
}
function openShelf(){
 close();
 if(!shelf.children.length)buildShelf();
 if(!shelf.open)shelf.showModal();
}
launch.onclick=openShelf;
function route(){
 close();
 if(location.hash==='#atlas/portals'){
  window.courseSheet();openShelf();
 }else if(shelf.open)shelf.close();
}
window.addEventListener('hashchange',route);
route();
})();
