// The illustration is a fixed type case. Only its ink, characters and
// spaces change. No transforms, DOM text replacements or moving cursors.
(()=>{
'use strict';
const root=document.documentElement;
const media=matchMedia('(prefers-reduced-motion:reduce), (forced-colors:active)');
const forced=matchMedia('(forced-colors:active)');
const enabled=()=>root.dataset.film==='dawn'&&!forced.matches;
const still=()=>root.hasAttribute('data-still')||media.matches;
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const set=(el,name,value)=>{if(el.style.getPropertyValue(name)!==value)el.style.setProperty(name,value)};
const alphabet=' .,:;+*xX%&#@', draft=':-|/\\+*';
const noise=n=>((Math.imul(n+31,2654435761)^(Math.imul(n,40499)>>>5))>>>0)/4294967296;
const cache=new Map(),live=new Set();
// First develop the photograph. Then replace the white overlay in place,
// allowing the last cells to settle before the animation goes idle.
const passMs=3150,end=2;
let mix=54,settings,repeat;
const cover=document.getElementById('bl-home');
function load(path){
 if(!cache.has(path)){
  const img=new Image();
  img.decoding='async';
  img.src=path;
  cache.set(path,img.decode().then(()=>img).catch(()=>null))
 }
 return cache.get(path)
}
function refreshButton(){
 if(!repeat)return;
 repeat.hidden=!enabled()||still()||!mix||cover?.open||
  !Array.from(live).some(el=>el.ready&&el.visible)
}
const visibility=new IntersectionObserver(entries=>{
 for(const entry of entries){
  const obj=entry.target;
  if(!obj.isConnected)continue;
  obj.visible=entry.isIntersecting&&entry.intersectionRect.width>0&&entry.intersectionRect.height>0;
  obj.update()
 }
 refreshButton()
});
const sizes=new ResizeObserver(entries=>{for(const {target} of entries)target.update()});
const pairs=(str,def)=>str?.trim()?str.trim().split(/\s+/).map(v=>parseFloat(v)/100):def;
// Use the same inks and direction as the print behind the letters.
function gradient(ctx,w,h,host,css,name){
 const tone=css.color;
 const prop=k=>css.getPropertyValue(k).trim();
 const highlight=prop('--petal-light')||prop(host.dataset.ink==='white'?'--print-aqua':'--print-white')||tone;
 function wash(angle,stops){
  const a=angle*Math.PI/180,dx=Math.sin(a),dy=-Math.cos(a);
  const length=(Math.abs(w*dx)+Math.abs(h*dy))/2;
  const brush=ctx.createLinearGradient(w/2-length*dx,h/2-length*dy,w/2+length*dx,h/2+length*dy);
  for(const [pos,colour] of stops)brush.addColorStop(pos,colour);
  return brush
 }
 if(host.closest('.book-edge')){
  const pink=prop('--pink')||tone;
  return wash(0,[[.14,pink],[.48,pink],[.96,'transparent']])
 }
 if(name==='breeze')return wash(142,[[.22,highlight],[.46,tone],[.61,tone],[.77,highlight]]);
 if(name==='lily'){
  const cx=w*.54,cy=h*.46;
  const brush=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.hypot(cx,h-cy));
  brush.addColorStop(.05,prop('--print-white')||highlight);
  brush.addColorStop(.25,highlight);brush.addColorStop(.56,tone);
  brush.addColorStop(.85,prop('--print-pink')||tone);
  return brush
 }
 return wash(119,[[.19,tone],[.46,highlight],[.78,tone]])
}
function sample(img,w,h,host,name,mask){
 // Pink on white is strongest in the green channel. The red channel
 // isolates fine light stems against the dark blue of the cyanotype.
 const paper=/^(?:spray|twinflower|spires|poppies|lilies|callas|posy)$/.test(name);
 const fine=paper||/^(?:digits|type|breeze|bubbles|stem|herb|stars|postmark|garden)$/.test(name);
 const collection=name==='spectrum'||name==='constellation';
 const pitch=collection?Math.min(4.2,Math.max(3.2,w/64)):
  fine?Math.min(5.1,Math.max(3.45,w/77)):Math.max(4.35,Math.min(6.65,w/80));
 const cols=Math.max(12,Math.round(w/pitch));
 const rows=Math.max(6,Math.round(h/(1.47*w/cols)));
 const sheet=document.createElement('canvas');
 sheet.width=cols*3;sheet.height=rows*3;
 const g=sheet.getContext('2d',{willReadFrequently:true});
 if(!g)return;
 const css=getComputedStyle(host),masked=host.localName==='ink-print';
 const positive=!masked||host.hasAttribute('positive');
 const sx=sheet.width,sy=sheet.height;
 let sw=sx,sh=sy,ax=.5,ay=.5;
 if(masked){
  const [cw,ch]=pairs(css.getPropertyValue('--crop'),[1,1]);
  sw*=cw;sh*=ch;
  [ax,ay]=pairs(css.getPropertyValue('--at'),[.5,.5])
 }else{
  const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight);
  sw*=img.naturalWidth*scale/w;sh*=img.naturalHeight*scale/h;
  if(host.classList.contains('lily-art'))[ax,ay]=pairs(getComputedStyle(host.querySelector('img')).objectPosition,[.5,.77]);
  else [ax,ay]=pairs(css.getPropertyValue('--focus-photo'),[.5,.5])
 }
 g.imageSmoothingQuality='high';
 g.drawImage(mask||img,(sx-sw)*ax,(sy-sh)*ay,sw,sh);
 const pixels=g.getImageData(0,0,sx,sy).data;
 const value=new Float32Array(cols*rows);
 const rgb=new Array(value.length);
 for(let n=0;n<value.length;n++){
  const offset=(Math.floor(n/cols)*3*sx+n%cols*3)*4;
  let r=0,b=0,g=0,peak=0;
  for(let y=0;y<3;y++)for(let x=0;x<3;x++){
   const k=offset+(y*sx+x)*4;
   const v=mask?pixels[k+3]:paper?pixels[k+1]:name==='herb'?pixels[k]:.29*pixels[k]+.48*pixels[k+1]+.23*pixels[k+2];
   peak=Math.max(peak,positive?v:255-v);
   r+=pixels[k]/9;g+=pixels[k+1]/9;b+=pixels[k+2]/9
  }
  const v=.29*r+.48*g+.23*b;
  // Fine ink outlines need the peak as well as the average of a cell.
  value[n]=mask?clamp((peak-18)/182):name==='breeze'?clamp((peak-v-12)/105):
   paper?clamp(((255-g)*.48+peak*.52-7)/(name==='spray'?60:136)):
   name==='herb'?clamp((r*.36+peak*.64-46)/140):
   collection?clamp((v*.65+peak*.35-18)/177):
   name==='garden'?clamp((v*.68+.32*b-83)/155):
   name==='postmark'?clamp((r*.7+v*.3-81)/128):
   fine?clamp(((positive?v:255-v)*.45+peak*.55-10)/145):
   clamp(((positive?v:255-v)*.73+peak*.27-(positive?29:14))/210);
  rgb[n]='rgb('+[r,g,b].map(Math.round).join(',')+')'
 }
 const read=(x,y)=>value[Math.min(rows-1,Math.max(0,y))*cols+Math.min(cols-1,Math.max(0,x))];
 const cells=[];
 let centre=Infinity,heart;
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const n=j*cols+i,a=value[n],rnd=noise(n),u=(i+.5)/cols,v=(j+.5)/rows;
  if(a<.059+rnd*.043)continue;
  const gx=read(i+1,j)-read(i-1,j),gy=read(i,j+1)-read(i,j-1);
  const edge=Math.hypot(gx,gy)>.24;
  const slash=Math.abs(gx)<.4*Math.abs(gy)?'-':Math.abs(gy)<.4*Math.abs(gx)?'|':gx*gy<0?'\\':'/';
  // Break up uniform midtones without allowing a settled letter to flicker.
  const density=a*.95+Math.hypot(gx,gy)*.23+.105*(noise(n*13)-.5);
  const rank=Math.max(1,Math.round(clamp(density)*(alphabet.length-1)));
  const radius=Math.hypot(u-.5,(v-.58)*.74);
  // Flow advances along a streamline, heat spreads from a centre,
  // and layers of a sheared print develop at different rates.
  const front=name==='spectrum' ? .68*u+.06*Math.sin(10*v+5*u):
   name==='prism' ? .44*u+.31*(1-v)+.08*Math.sin(12*v):
   name==='tulips'||name==='cross'||name==='garden'?radius:
   paper||name==='herb'? .65*(1-v)+.08*u:
   .7*radius+.24*(1-v)+.072*Math.sin(12*u+8*v);
  const delay=clamp(front+.06*rnd);
  const fill=name==='digits'?'014'[Math.floor(3*rnd)]:alphabet[rank];
  const cell={x:w*u,y:h*v,rnd,edge,rank,mark:edge&&rnd<.54?slash:fill,
   tint:rgb[n],alpha:clamp(.51+a*.68+(edge ? .21:0)),delay,
   start:(edge ? .02:.19)+delay*.39,restore:.32+delay*.37};
  cells.push(cell);
  if(radius<centre){centre=radius;heart=cell}
 }
 return {cells,heart,pitch:w/cols}
}

class Print extends HTMLElement{
 connectedCallback(){
  this.setAttribute('aria-hidden','true');
  this.host=this.closest('ink-print,.lily-art')||this;
  this.path=this.host.getAttribute('src')||'lily-clean.webp';
  if(!/^(?:prints\/[a-z]+\.webp|lily-clean\.webp)$/.test(this.path))return;
  this.art=this.path.split('/').pop().split('.')[0];
  this.isPhoto=/^(?:dew|cross|garden|spectrum|constellation|postmark|orchids|prism|tulips|roses|lily-clean|pixels|stitch)$/.test(this.art);
  this.halo=this.host.nextElementSibling?.matches('[data-heat-halo]')?this.host.nextElementSibling:null;
  if(!this.canvas){
   this.canvas=document.createElement('canvas');
   this.append(this.canvas);
   this.pen=this.canvas.getContext('2d');
   this.time=0;this.visible=false;
   this.tick=this.tick.bind(this)
  }
  if(!this.pen)return;
  live.add(this);sizes.observe(this);visibility.observe(this)
 }
 disconnectedCallback(){
  sizes.unobserve(this);visibility.unobserve(this);live.delete(this);
  this.stop();this.visible=false;refreshButton()
 }
 stop(){cancelAnimationFrame(this.raf);this.raf=0;this.last=0}
 update(){
  this.stop();
  if(!this.isConnected||!enabled()||document.hidden||cover?.open||!this.visible)return;
  const w=this.clientWidth,h=this.clientHeight;
  if(w<64||h<40||(this.classList.contains('aside-plate')&&h<112)){
   this.style.visibility='hidden';this.ready=false;this.key='';refreshButton();return
  }
  this.style.visibility='';
  if(!this.photo){
   if(!this.loading)this.loading=Promise.all([load(this.path),this.host.letterMask]).then(([img,mask])=>{
    if(!img)return;
    this.photo=img;this.mask=mask;
    this.update()
   });
   return
  }
  const dpr=Math.min(2,devicePixelRatio||1);
  const key=[w,h,dpr,root.dataset.lily,root.dataset.accent].join('/');
  if(key!==this.key){
   let box;
   try{box=sample(this.photo,w,h,this.host,this.art,this.mask)}catch{return}
   if(!box?.cells.length)return;
   this.box=box;this.key=key;
   this.canvas.width=Math.round(w*dpr);this.canvas.height=Math.round(h*dpr);
   const ctx=this.pen;
   ctx.setTransform(this.canvas.width/w,0,0,this.canvas.height/h,0,0);
   ctx.font='600 '+(box.pitch*1.58)+'px "JetBrains Mono",monospace';
   ctx.textAlign='center';ctx.textBaseline='middle';
   this.light=root.dataset.lily==='light';
   const css=getComputedStyle(this.host);
   this.tone=css.color;
   this.wash=this.isPhoto?null:gradient(ctx,w,h,this.host,css,this.art);
   this.host.setAttribute('data-impression','');
   this.ready=true;
   if(this.isPhoto&&!this.host.classList.contains('lily-art')){
    this.style.setProperty('--negative','url("'+this.path+'")');
    this.setAttribute('photographic','')
   }
   refreshButton()
  }
  if(still()||!mix)this.time=end;
  this.paint();
  if(this.time<end&&!settings?.open)this.raf=requestAnimationFrame(this.tick)
 }
 tick(now){
  if(!this.last)this.last=now;
  if(now-this.last>=56){
   this.time=Math.min(end,this.time+(now-this.last)/passMs);
   this.last=now;
   this.paint()
  }
  if(this.time<end)this.raf=requestAnimationFrame(this.tick);
  else this.raf=0
 }
 paint(){
  const t=this.time,ctx=this.pen,amt=mix/100;
  const reveal=ease((t-.64)/.36),print=ease((t-1.10)/.84);
  // The left endpoint of the slider explicitly selects a still photo.
  // At every other setting the photograph is a temporary exposure.
  const exposure=amt?reveal*clamp((1-amt)*1.62)*(1-print):1;
  set(this.host,'--develop',exposure.toFixed(3));
  if(this.halo)set(this.halo,'--halo-exposure',exposure.toFixed(3));
  ctx.clearRect(0,0,this.clientWidth,this.clientHeight);
  if(!amt)return;
  const full=this.light?'#1d3c47':'#fff9f2';
  const overlay=clamp(amt*1.7)*(.44+.56*ease((amt-.54)/.46));
  const intensity=.8+.2*clamp(amt*1.85);
  for(const c of this.box.cells){
   const age=t-c.start;
   const colour=this.wash||c.tint;
   let mark=c.mark,ink=full,alpha=c.alpha;
   if(c===this.box.heart&&t<.135&&t>-.16){mark='*';ink=full;alpha=1}
   else if(t<0){
    const loss=(t+.48)*(2.68+c.delay*1.7);
    if(loss>=.98)continue;
    ink=loss<.66?colour:full;
    if(loss>.42)mark='x+;:.'[Math.min(4,Math.floor((loss-.42)*9))];
    alpha*=intensity*(1-ease((loss-.68)/.30))
   }else if(t>=1){
    // The next wave follows the contours and the grain of this particular
    // image. Only the mark and its ink change, never the cell coordinates.
    const phase=t-(1.07+c.delay*.65+c.rnd*.06);
    const settle=ease(phase/.21);
    if(phase>=0){
     ink=colour;
     if(phase<.1)mark=alphabet[Math.max(1,c.rank-(phase<.05?3:1))]
    }
    alpha*=overlay+(intensity-overlay)*settle
   }else{
    if(age<0)continue;
    if(age<.104){
     mark=age<.052?draft[Math.floor(c.rnd*draft.length)]:alphabet[Math.max(1,c.rank-3)];
     alpha*=.76
    }
    const pick=t-c.restore;
    if(pick>=0&&t<.71+.17*c.rnd)ink=pick<.073?this.tone:colour;
    alpha*=clamp(amt*2.25)*(1-reveal)+reveal*overlay
   }
   if(alpha<.01)continue;
   ctx.globalAlpha=alpha;ctx.fillStyle=ink;ctx.fillText(mark,c.x,c.y)
  }
  ctx.globalAlpha=1
 }
}
customElements.define('dawn-print',Print);

const byId=id=>document.getElementById(id);
// Existing images in the lecture margins own the aspect ratio. For the
// other sections reserve an empty cut in the heading, outside the text.
function add(el,src,area){
 if(!el||el.querySelector(':scope > dawn-print'))return;
 const print=document.createElement('dawn-print');
 if(src)print.setAttribute('src',src==='photo'?'lily-clean.webp':'prints/'+src+'.webp');
 if(area)print.className=area;
 el.append(print)
}
function follow(el,run){
 if(!el)return;
 run();
 new MutationObserver(run).observe(el,{childList:true})
}
function experiment(){
 const title=document.querySelector('#chapter :is(.question,.book-heading)');
 if(!title)return;
 const label=title.querySelector('h2')?.textContent.toLowerCase()||'';
 const family=[
  [/цикл|тепл|газ|нагрев|температур|энтроп|термо/,'tulips'],
  [/вихр|вращ|циркуляц|закруч|колебан/,'dew'],
  [/волн|удар|сдвиг|вязко|деформ|напряж/,'prism'],
  [/смес|диффуз|концентрац/,'spectrum'],
  [/поток|движ|скорост|течени|стру|рек[аи]|канал|масс|расход|плотност/,'orchids'],
  [/энерги|работа|сил[аы]|импульс/,'cross']
 ];
 add(title,family.find(([match])=>match.test(label))?.[1]||'photo','experiment-plate')
}
function init(){
 if(cover)new MutationObserver(refresh).observe(cover,{attributes:true,attributeFilter:['open']});
 settings=byId('lily-settings');
 mix=Number(settings?.querySelector('.bl-mix input')?.value??mix);
 follow(byId('g-body'),()=>add(document.querySelector('#g-body .lily-art:not(.g-print)'),null,'first-plate'));
 follow(byId('chapter'),experiment);
 follow(byId('map-lab'),()=>{
  const page=document.querySelector('#map-lab .map-page');
  if(!page)return;
  const picture=({probe:'orchids',patch:'prism',tank:'dew',nozzle:'orchids',wall:'prism',
   heat:'tulips',work:'cross',gas:'roses'})[page.dataset.caseId]||'orchids';
  add(page.querySelector('.case-board'),picture,'route-plate')
 });
 add(byId('read-aside'),'dew','aside-plate');
 add(byId('bk-catalog'),'photo','catalog-plate');
 add(document.querySelector('#tools .fb-sidebar-head'),'prism','studio-plate');
 add(document.querySelector('.control-head'),'orchids','quiz-plate');
 add(document.querySelector('#article .reading-head'),'cross','note-plate');
 add(document.querySelector('.page-head'),'postmark','notebook-plate');
 add(document.querySelector('.hb-top'),'constellation','reference-plate');
 if(settings){
  repeat=document.createElement('button');
  repeat.type='button';repeat.className='bl-replay';repeat.hidden=true;
  repeat.textContent='Повторить анимацию';
  repeat.onclick=()=>{
   for(const item of live)if(item.visible)item.time=-.48;
   settings.close();refresh()
  };
  settings.querySelector('.ly-motion')?.after(repeat);
  new MutationObserver(refresh).observe(settings,{attributes:true,attributeFilter:['open']})
 }
 refresh()
}
function refresh(){
 for(const item of live)item.update();
 refreshButton()
}
window.addEventListener('lilymix',event=>{mix=event.detail;refresh()});
window.addEventListener('lilychange',refresh);
window.addEventListener('pageshow',refresh);
document.addEventListener('visibilitychange',refresh);
media.addEventListener('change',refresh);
forced.addEventListener('change',refresh);
document.fonts?.ready.then(refresh);
document.addEventListener('DOMContentLoaded',init,{once:true})
})();
