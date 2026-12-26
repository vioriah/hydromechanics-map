(()=>{
'use strict';
const $=id=>document.getElementById(id),byKey=new Map(),board=$('board');
for(const pair of PortalPairs){
 pair.ends.forEach((from,i)=>{
  if(!byKey.has(from.key))byKey.set(from.key,[]);
  byKey.get(from.key).push({from,to:pair.ends[1-i],pair});
 });
}
const math=tex=>katex.renderToString(tex,{throwOnError:true,strict:'ignore',trust:false});
const url=k=>'#atlas/node/'+k;
const name=k=>Hydro.topics[k].title;
const parent=$('map-navigation').querySelector('.map-switch');
const launch=document.createElement('button');
launch.id='portal-list';launch.type='button';launch.setAttribute('aria-haspopup','dialog');
launch.innerHTML='<b aria-hidden="true">!!</b><span>Порталы</span>';
launch.setAttribute('aria-label','Порталы между формулами');launch.title='Порталы между формулами';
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
 return '<'+type+' class="portal-formula"'+attrs+'><span>'+end.label+'</span><div>'+math(end.formula)+'</div></'+type+'>';
}
function compare(from,to,pair,here){
 return '<div class="portal-compare">'+formula(from,here)+formula(to)+'</div><p>'+pair.note+'</p>';
}
let anchor=null,slot=0,pinned=false,hideTimer,skipFocus=false;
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
 const choices=byKey.get(anchor.dataset.portal),{from,to,pair}=choices[slot];
 const extra=choices.length>1?'<button type="button" data-cycle>Ещё · '+(slot+1)+'/'+choices.length+'</button>':'';
 pop.innerHTML='<header><span id="portal-heading">Это напоминает…</span>'+cross+'</header>'+
  '<h3>'+to.label+'</h3>'+compare(from,to,pair,true)+
  '<footer><a href="'+url(to.key)+'">Открыть узел</a>'+extra+'</footer>';
 pop.scrollTop=0;pop.hidden=false;position();
}
function show(button){
 if(shelf.open)return;
 stopTimer();
 if(button===anchor)return;
 close();anchor=button;slot=0;
 button.setAttribute('aria-expanded','true');fill();
}
pop.addEventListener('pointerenter',stopTimer);
pop.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')soon()});
pop.addEventListener('focusin',()=>{stopTimer();pinned=true});
pop.addEventListener('click',e=>{
 if(e.target.closest('.portal-close'))close(true);
 if(e.target.closest('[data-cycle]')){
  pinned=true;slot=(slot+1)%byKey.get(anchor.dataset.portal).length;fill();
  pop.querySelector('[data-cycle]').focus({preventScroll:true});
 }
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
window.addEventListener('resize',()=>{close();schedule()});
document.addEventListener('scroll',e=>{
 if(anchor&&!pop.contains(e.target)&&e.target!==pop)close();
},true);
function marker(k){
 const button=document.createElement('button');
 button.type='button';button.className='math-portal';button.textContent='!!';button.dataset.portal=k;
 button.setAttribute('aria-label','Это напоминает… '+byKey.get(k)[0].to.label+' · '+name(k));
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
let frame=0,groups=[];
function schedule(){if(!frame)frame=requestAnimationFrame(arrange)}
function arrange(){
 frame=0;
 const moves=[];
 for(const {host,marks} of groups){
  const box=host.getBoundingClientRect();
  if(!box.width||!box.height)continue;
  for(const [el,b] of marks){
   const r=el.getBoundingClientRect();
   const x=r.right-box.left+host.scrollLeft-host.clientLeft;
   const y=r.top-box.top+host.scrollTop-host.clientTop;
   moves.push([b,Math.min(x-8,host.clientWidth-15),Math.max(y,host.id==='case-net'?13:0)]);
  }
 }
 for(const [b,x,y] of moves)b.style.transform='translate('+Math.round(x-15)+'px,'+Math.round(y-14)+'px)';
 position();
}
const ro=new ResizeObserver(schedule);
function attach(){
 if(anchor&&!anchor.isConnected)close();
 ro.disconnect();groups=[];
 for(const host of document.querySelectorAll('#case-net,#read-overview .br-grid,#read-overview .read-band')){
  const marks=[];
  const layer=host.querySelector('.portal-layer')||document.createElement('div');
  layer.className='portal-layer';layer.replaceChildren();
  for(const el of host.querySelectorAll('.path-node[data-term],button[data-concept],.read-side[data-branch]')){
   const k=el.dataset.term||el.dataset.concept||el.dataset.branch;
   if(!byKey.has(k))continue;
   const b=marker(k);marks.push([el,b]);layer.append(b);ro.observe(el);
  }
  host.append(layer);ro.observe(host);groups.push({host,marks});
 }
 schedule();
}
const observer=new MutationObserver(attach);
for(const id of ['map-lab','read-overview'])observer.observe($(id),{childList:true});
attach();
document.fonts.ready.then(schedule);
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
 let group='';
 shelf.innerHTML='<header><h2 id="portal-name"><b>!!</b> Порталы</h2>'+cross+'</header>'+
 '<div class="portal-scroll"><p>Раскройте пару и нажмите на формулу, чтобы найти её на карте.</p>'+
 PortalPairs.map(({group:g,title,ends:[a,b],note})=>{
  const head=g===group?'':'<h3>'+g+'</h3>';group=g;
  return head+'<details name="portal-choice"><summary><span>'+a.label+'</span><b>!!</b><span>'+b.label+'</span></summary>'+
   '<div class="portal-detail"><h4>'+title+'</h4>'+compare(a,b,{note},false)+'</div></details>';
 }).join('')+'</div>';
 shelf.querySelector('.portal-close').onclick=()=>shelf.close();
 shelf.addEventListener('click',e=>{
  if(e.target.closest('a')){shelf.close();return}
  if(e.target===shelf){
   const r=shelf.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)shelf.close();
  }
 });
 shelf.addEventListener('toggle',e=>{
  if(e.target.matches('details[open]'))e.target.scrollIntoView({block:'nearest'});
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
