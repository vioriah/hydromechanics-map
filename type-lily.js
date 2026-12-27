// The original print and the typesetter share a 736 × 981 coordinate system.
// Sample once per layout. Every frame replaces text in those same slots.
(()=>{
 'use strict';
 const root=document.documentElement,home=document.getElementById('bl-home');
 if(!home)return;
 const frame=home.querySelector('.bl-photo'),photo=frame.querySelector('img');
 const paper=frame.querySelector('.bl-type'),pen=paper.getContext('2d');
 if(!pen)return;
 const reduced=matchMedia('(prefers-reduced-motion:reduce), (forced-colors:active)');
 const clamp=x=>Math.max(0,Math.min(1,x));
 function ease(t){t=clamp(t);return t*t*(3-2*t)}
 function hash(i){
  let x=Math.imul(i^12347,0x45d9f3b);
  x=Math.imul(x^(x>>>16),0x45d9f3b);
  return ((x^(x>>>16))>>>0)/4294967296
 }
 const graphite=' .,:;+*xX%X&#@',testMarks='.,/|:;+=~*';
 const rgb=channels=>'rgb('+channels.map(v=>Math.round(Math.min(255,v))).join(',')+')';
 const stage={detail:2.55,colour:6.4,expose:11.45,settle:14.6,wilt:16.25,sprout:23.96,return:30.48,end:33.63};
 let w,h,dx,dy,cells=[],light,settings,replay,elapsed=0,previous=null,raf=0,active=false;
 let amount=54,lastDrawing=-1;
 const enabled=()=>root.dataset.film==='dawn'&&home.open;
 const still=()=>root.hasAttribute('data-still')||reduced.matches;

 // Trace a contour in short continuous strokes, lifting the cursor at gaps.
 function outlineOrder(points){
  const count=points.length;
  let px=274,py=751;
  for(let n=0;n<count;n++){
   let closest=Infinity,index=0;
   for(let i=0;i<points.length;i++){
    const q=points[i],d=(q.u-px)**2+(q.v-py)**2;
    if(d<closest){closest=d;index=i}
   }
   const c=points[index];points[index]=points[points.length-1];points.pop();
   c.start=.025+2.54*n/count;
   px=c.u;py=c.v
  }
 }


 // Three still type drawings on exactly the same grid as the photograph.
 // Each slot holds a character and the times at which it replaces a space
 // and becomes a space again. No interpolation of character positions.
 function botanicalStages(cols,rows){
  const dry=new Map(),bud=new Map();
  const key=(x,y)=>Math.floor(y*rows/981)*cols+Math.floor(x*cols/736);
  const stem=light?'#1b6869':'#8cdbd6',pink=light?'#b12b68':'#ff8abb';
  const ivory=light?'#4a3945':'#fff4e7',straw=light?'#865736':'#e8b99d';
  // Trace the stem from the turquoise foliage at the foot of the print.
  function branch(map,points,on,off,colour){
   for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],dx=points[i][0]-x,dy=points[i][1]-y;
    const mark=Math.abs(dy)<Math.abs(dx)*.44?'-':Math.abs(dx)<Math.abs(dy)*.38?'|':dx*dy>0?'\\':'/';
    for(let j=0;j<=64;j++){
     const f=j/64,s=(i-1+f)/(points.length-1);
     const n=key(x+dx*f,y+dy*f);
     map.set(n,{mark,colour,on:on+s*1.1,off:off-(map===dry?s*.64:0)})
    }
   }
  }
  // Each petal has a pointed tip, a vein and a faint interior.
  function blade(map,x,y,tx,ty,bow,width,on,off,colour){
   const dx=tx-x,dy=ty-y,d=Math.hypot(dx,dy);
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const u=(i+.5)*736/cols-x,v=(j+.5)*981/rows-y;
    const s=(u*dx+v*dy)/(d*d);
    if(s<0||s>1)continue;
    const n=j*cols+i,r=hash(n),curve=Math.sin(s*Math.PI);
    const side=(v*dx-u*dy)/d-bow*curve;
    const span=width*Math.pow(curve,.73),edge=Math.abs(side)>span-5;
    if(Math.abs(side)>span+1.5)continue;
    const mark=edge?(side*dx>0?')':'('):Math.abs(side)<3?'|':r>.56?'+':r>.35?':':'.';
    map.set(n,{mark,colour:edge?ivory:colour,on:on+s*.75+r*.15,off:off-s*.49+r*.2})
   }
  }
  const stalk=[[451,909],[480,880],[497,849],[485,817],[444,796],[388,777],[334,755]];
  branch(dry,[...stalk,[321,709],[308,674],[280,652],[247,648],[219,674]],19.1,23.43,straw);
  blade(dry,464,804,604,870,7,19,19.7,22.88,straw);
  blade(dry,219,669,124,775,23,17,19.85,22.63,straw);
  blade(dry,219,669,243,805,-24,19,19.95,22.52,straw);
  blade(dry,219,669,171,827,2,27,19.94,22.75,straw);
  const seed=key(451,909);
  dry.set(seed,{mark:'*',colour:ivory,on:19.1,off:24.4});
  branch(bud,[...stalk,[303,740],[282,712]],23.96,27.72,stem);
  blade(bud,489,842,639,785,-4,24,24.38,27.66,stem);
  blade(bud,407,784,373,678,-8,14,24.81,27.31,stem);
  blade(bud,282,719,311,505,-10,45,25,27.95,pink);
  blade(bud,282,716,244,539,-29,27,25.24,27.67,pink);
  blade(bud,282,716,359,548,-9,25,25.4,27.89,pink);
  return {dry,bud}
 }
 // The tips go first. Different lobes of each corolla have their own
 // timing. In the return exposure the centre opens before the margins.
 function petal(u,v){
  const big=v>453&&u<622,lowerRight=v>440&&u>=622;
  const cx=big?282:lowerRight?635:u>340?506:238;
  const cy=big?751:lowerRight?727:u>340?224:394;
  const x=u-cx,y=v-cy,length=Math.hypot(x,y);
  const angle=Math.atan2(y,x),lobe=Math.round(angle*3/Math.PI);
  const rim=clamp(length/(big?320:210)),lag=.22*Math.cos(2.3*lobe)+.12*Math.sin(angle*6);
  return {length,
   dry:(big?19.98:lowerRight?19.47:u>340?18.7:19.15)-rim*1.14+lag,
   open:(big?25.91:lowerRight?26.95:u>340?27.36:27.04)+rim*1.58+lag}
 }
 function prepare(){
  w=frame.clientWidth;h=frame.clientHeight;
  if(!photo.naturalWidth||!w||!h)return false;
  const pitch=Math.max(4.65,Math.min(8.4,w/95));
  const cols=Math.round(w/pitch),rows=Math.round(h/(1.47*pitch));
  dx=w/cols;dy=h/rows;
  const ref=document.createElement('canvas');ref.width=cols;ref.height=rows;
  const grid=ref.getContext('2d',{willReadFrequently:true});
  if(!grid)return false;
  grid.imageSmoothingQuality='high';
  grid.drawImage(photo,0,0,cols,rows);
  let pix;try{pix=grid.getImageData(0,0,cols,rows).data}catch{return false}
  light=root.dataset.lily==='light';
  const dpr=Math.min(window.devicePixelRatio||1,2);
  paper.width=Math.round(w*dpr);paper.height=Math.round(h*dpr);
  pen.setTransform(paper.width/w,0,0,paper.height/h,0,0);
  pen.font='550 '+(dx*1.56)+'px "JetBrains Mono",monospace';
  pen.textBaseline='middle';pen.textAlign='center';
  const lum=new Float32Array(cols*rows);
  for(let n=0;n<lum.length;n++){
   const r=pix[4*n],g=pix[4*n+1],b=pix[4*n+2];
   // The warm brown screen glare is in the photographic exposure only.
   const glare=Math.max(0,r-b)*clamp((g-b)/45);
   lum[n]=clamp((.31*r+.44*g+.25*b-.46*glare-24)/199)
  }
  const read=(x,y)=>lum[Math.max(0,Math.min(cols-1,x))+Math.max(0,Math.min(rows-1,y))*cols];
  const {dry,bud}=botanicalStages(cols,rows);
  const edges=[];cells=[];
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const n=j*cols+i,L=lum[n],u=(i+.5)/cols*736,v=(j+.5)/rows*981;
   const west=read(i-1,j),east=read(i+1,j),north=read(i,j-1),south=read(i,j+1);
   const gx=east-west,gy=south-north,gradient=Math.hypot(gx,gy);
   const edge=L>.16&&((Math.min(west,east,north,south)<.16&&gradient>.14)||gradient>.47);
   const seed=hash(n),p=petal(u,v);
   const slot={x:(i+.5)*dx,y:(j+.5)*dy,dry:dry.get(n),bud:bud.get(n)};
   if(!edge&&L<.12+seed*.058){
    if(slot.dry||slot.bud)cells.push({...slot,start:Infinity,open:Infinity});
    continue
   }
   const density=clamp((L-.095)*1.05+gradient*.19);
   const slash=Math.abs(gx)<.42*Math.abs(gy)?'-':Math.abs(gy)<.44*Math.abs(gx)?'|':gx*gy<0?'\\':'/';
   const rank=Math.min(graphite.length-1,Math.max(1,Math.round(density*(graphite.length-1)+seed-.5)));
   const mark=edge&&seed<.42?slash:graphite[rank];
   const channels=[pix[n*4],pix[n*4+1],pix[n*4+2]];
   const peak=Math.max(...channels);
   const rough=channels.map(c=>Math.round(c/84)*84);
   const finalColour=channels.map(c=>light?c*.65:Math.min(255,c*(1.13+.25*(1-peak/255))+8));
   const guess=rough.map(c=>light?c*.64:Math.min(255,c+9));
   const swatch=seed>.36?[243,163,195]:[131,220,229];
   const tentative=guess.map((c,k)=>c*.56+swatch[k]*(light ? .23 : .44));
   const sweep=clamp(.57*(1-v/981)+.25*u/736+.16*(p.length/325)+.06*Math.sin(u/67+v/88));
   const detail=clamp(.41*p.length/320+.34*(1-v/981)+.16*(1-L)+.07*Math.sin(u/41+v/97)+.12*seed);
   const c={...slot,u,v,edge,mark,rank,slash,seed,
    start:stage.detail+detail*3.39,tryFor:.23+seed*.44,
    tint:stage.colour+3.56*sweep+hash(n+353)*.28,
    colour:rgb(finalColour),guess:rgb(guess),test:rgb(tentative),
    intensity:clamp(.22+.77*density+(edge ? .17 : 0)),
    white:clamp(.09+.38*L+.44*gradient+(edge ? .19 : 0))*(.5+seed*.5),
    delay:clamp(p.length/325),dryAt:p.dry+seed*.35,open:p.open+seed*.22};
   cells.push(c);if(edge)edges.push(c)
  }
  outlineOrder(edges);
  cells.sort((a,b)=>a.start-b.start);
  return cells.length>0
 }


 function draw(t){
  const mix=amount/100;
  if(still()||!mix)t=stage.end;
  const opening=t>=stage.sprout;
  const exposure=opening?stage.return:stage.expose;
  const reveal=opening?ease((t-exposure)/(stage.end-exposure)):
   ease((t-exposure)/(stage.settle-exposure))*(1-ease((t-stage.wilt)/1.48));
  const strength=Math.min(.96,(1-mix)*1.43);
  const opacity=(reveal*strength).toFixed(3);
  if(frame.style.getPropertyValue('--print-opacity')!==opacity)frame.style.setProperty('--print-opacity',opacity);
  const phase=t<stage.detail?'outline':t<stage.colour?'details':t<stage.expose?'colour':
   t<stage.wilt?'photo':t<20.96?'wilt':t<23.43?'droop':t<stage.sprout?'seed':t<26.42?'bud':t<stage.end?'opening':'full';
  if(frame.dataset.phase!==phase)frame.dataset.phase=phase;
  pen.clearRect(0,0,w,h);
  if(!mix)return;
  const ink=light?'#283940':'#fff9f2';
  const inkLevel=clamp(mix*2.35),finalInk=clamp(mix*1.66);
  const solid=ease((mix-.67)/.33);
  for(const c of cells){
   let alpha=c.intensity,mark=c.mark,colour=ink;
   // In a blank slot the fixed drawing can type a leaf or a folded petal.
   // Only one glyph is printed per cell, including during the hand-off.
   const line=opening?c.bud:c.dry;
   if(line&&t>=line.on&&t<line.off&&(!opening||t<c.open+.25)){
    mark=t<line.on+.105||t>line.off-.16?'.':t>line.off-.3?':':line.mark;
    colour=line.colour;alpha=mark==='.' ? .54 : .94
   }else if(!mark)continue;
   else if(opening){
    const age=t-c.open;
    if(age<0)continue;
    if(age<.63){
     mark='.:+*xX'[Math.floor(age/.105)]||c.mark;
     colour=age<.31?ink:c.test;alpha=.72
    }else colour=age<.86?c.guess:c.colour
   }else if(t>=stage.wilt){
    const age=t-c.dryAt;
    if(age>=.99)continue;
    if(age>=0){
     mark='x+;:,.'[Math.floor(age/.165)]||'.';
     colour=light?'#795464':'#efc1bc';
     alpha=Math.max(.45,c.intensity)
    }
   }else{
    const age=t-c.start;
    if(age<0)continue;
    if(age<c.tryFor){
     const step=age/c.tryFor;
     if(step<.36)mark=c.edge?c.slash:testMarks[Math.floor(c.seed*testMarks.length)];
     else if(step<.72)mark=graphite[Math.max(1,c.rank-2)];
     alpha=ease(age/.095)*(.57+.26*step)
    }
    if(t>c.tint){
     const change=t-c.tint;
     colour=change<.25?c.test:change<.51?c.guess:c.colour;
     if(change<.47)alpha=Math.min(1,alpha+.14)
    }
   }
   if(reveal>0){
    const bleach=t>=stage.wilt&&!opening?reveal:ease((t-exposure-.54*c.delay-.51*c.seed)/1.7);
    const backlit=c.white*(1-solid)+solid*c.intensity;
    alpha=alpha*inkLevel*(1-bleach)+backlit*finalInk*bleach;
    if(bleach>c.seed)colour=light&&mix>=.8?ink:'#fffdf6'
   }else alpha*=inkLevel;
   if(alpha<.012)continue;
   pen.globalAlpha=alpha;pen.fillStyle=colour;pen.fillText(mark,c.x,c.y)
  }
  pen.globalAlpha=1
 }
 function stop(){
  if(raf)cancelAnimationFrame(raf);
  raf=0;previous=null
 }
 function tick(now){
  raf=0;
  if(!enabled()||document.hidden||still()||!amount||settings?.open)return;
  if(previous!==null)elapsed+=Math.max(0,(now-previous)/1000);
  previous=now;
  if(elapsed>=stage.end){elapsed=stage.end;draw(elapsed);return}
  if(elapsed-lastDrawing>=.052&&!(lastDrawing>=stage.settle&&elapsed<stage.wilt)){
   draw(elapsed);lastDrawing=elapsed
  }
  raf=requestAnimationFrame(tick)
 }
 function update(rebuild=false){
  stop();
  if(!enabled()){
   if(replay)replay.hidden=true;
   active=false;elapsed=0;frame.style.removeProperty('--print-opacity');return
  }
  if(replay)replay.hidden=still()||!amount;
  if(!active){
   elapsed=0;lastDrawing=-1;frame.style.setProperty('--print-opacity','0')
  }
  if((!active||rebuild||light!==(root.dataset.lily==='light'))&&!prepare()){
   frame.style.removeProperty('--print-opacity');return
  }
  active=true;
  draw(elapsed);
  if(elapsed<stage.end&&!document.hidden&&!still()&&amount&&!settings?.open)raf=requestAnimationFrame(tick)
 }
 function mount(){
  settings=document.getElementById('lily-settings');
  if(settings){
   replay=document.createElement('button');
   replay.type='button';replay.className='bl-replay';replay.textContent='Повторить анимацию';
   replay.onclick=()=>{elapsed=0;lastDrawing=-1;settings.close();update()};
   settings.querySelector('.ly-motion')?.after(replay);
   new MutationObserver(()=>update()).observe(settings,{attributes:true,attributeFilter:['open']})
  }
  const watch=new MutationObserver(()=>update());
  watch.observe(home,{attributes:true,attributeFilter:['open']});
  new ResizeObserver(()=>{if(enabled())update(true)}).observe(frame);
  photo.addEventListener('load',()=>update(true));
  reduced.addEventListener('change',()=>update());
  window.addEventListener('lilychange',()=>update());
  document.addEventListener('visibilitychange',()=>update());
  document.fonts?.ready.then(()=>{if(enabled())update(true)});
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',()=>update());
  update(true)
 }
 window.addEventListener('lilymix',e=>{
  amount=e.detail;
  if(active)update()
 });
 document.addEventListener('DOMContentLoaded',mount,{once:true})
})();
