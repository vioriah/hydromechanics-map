// The original print and the typesetter share a 736 × 981 coordinate system.
// Only the characters move. Sampling is done once per layout, never per frame.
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
 const stage={detail:2.55,colour:6.4,expose:11.45,settle:14.6};
 let w,h,dx,dy,cells=[],light,settings,replay,elapsed=0,previous=null,raf=0,active=false;
 let amount=54,lastDrawing=-1;
 const glyphs=new Map();
 // Cache the small, upright letters used for the indefinitely moving layer.
 // A single strip can be shared by every petal, even on a high-DPI screen.
 const strip=document.createElement('canvas');
 function makeStrip(){
  const chars=[...new Set(graphite+'|/-\\')],size=Math.ceil(dx*4);
  strip.width=size*chars.length;strip.height=size;
  const sheet=strip.getContext('2d');sheet.scale(2,2);
  sheet.font=pen.font;sheet.textAlign='center';sheet.textBaseline='middle';
  sheet.fillStyle='#fffdf6';
  chars.forEach((letter,i)=>{
   sheet.fillText(letter,(i+.5)*size/2,size/4);
   glyphs.set(letter,i*size)
  })
 }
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

 // Petal bases are stationary. Each tip has a different travel and phase.
 // Assign glyphs in image coordinates so a resize cannot move a hinge.
 function petal(u,v){
  const big=v>453&&u<622,lowerRight=v>440&&u>=622;
  const cx=big?282:lowerRight?635:u>340?506:238;
  const cy=big?751:lowerRight?727:u>340?224:394;
  const x=u-cx,y=v-cy;
  const a=Math.atan2(y,x);
  const side=big?(a< -2.83?0:a< -2?1:a< -1.34?2:a<-.42?3:a<.65?4:a<2.15?5:0):lowerRight?7:u>340?8:9;
  const bend=clamp(Math.hypot(x,y)/(big?235:177));
  return {side,bend:bend*bend*(3-2*bend),length:Math.hypot(x,y)}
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
  pen.textBaseline='middle';pen.textAlign='center';makeStrip();
  const lum=new Float32Array(cols*rows);
  for(let n=0;n<lum.length;n++){
   const r=pix[4*n],g=pix[4*n+1],b=pix[4*n+2];
   // The warm brown screen glare is in the photographic exposure only.
   const glare=Math.max(0,r-b)*clamp((g-b)/45);
   lum[n]=clamp((.31*r+.44*g+.25*b-.46*glare-24)/199)
  }
  const read=(x,y)=>lum[Math.max(0,Math.min(cols-1,x))+Math.max(0,Math.min(rows-1,y))*cols];
  const edges=[];cells=[];
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const n=j*cols+i,L=lum[n],u=(i+.5)/cols*736,v=(j+.5)/rows*981;
   const west=read(i-1,j),east=read(i+1,j),north=read(i,j-1),south=read(i,j+1);
   const gx=east-west,gy=south-north,gradient=Math.hypot(gx,gy);
   const edge=L>.16&&((Math.min(west,east,north,south)<.16&&gradient>.14)||gradient>.47);
   const seed=hash(n),p=petal(u,v);
   if(!edge&&L<.12+seed*.058)continue;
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
   const c={x:(i+.5)*dx,y:(j+.5)*dy,u,v,edge,mark,rank,slash,seed,
    start:stage.detail+detail*3.39,tryFor:.23+seed*.44,
    tint:stage.colour+3.56*sweep+hash(n+353)*.28,
    colour:rgb(finalColour),guess:rgb(guess),test:rgb(tentative),
    intensity:clamp(.22+.77*density+(edge ? .17 : 0)),
    white:clamp(.09+.38*L+.44*gradient+(edge ? .19 : 0))*(.5+seed*.5),
    offset:p.bend,group:p.side,delay:p.length/325,phase:Math.sin(u/65+v/110)};
   cells.push(c);if(edge)edges.push(c)
  }
  outlineOrder(edges);
  cells.sort((a,b)=>a.start-b.start);
  return cells.length>0
 }

 // A trial character gets replaced in place. The completed grid is stable
 // until the ink turns white, when the glyphs begin to follow their petals.
 function draw(t){
  const mix=amount/100,rest=still(),show=rest||mix===0;
  const reveal=show?1:ease((t-stage.expose)/(stage.settle-stage.expose));
  const strength=Math.min(.96,(1-mix)*1.43);
  const opacity=(reveal*strength).toFixed(3);
  if(frame.style.getPropertyValue('--print-opacity')!==opacity)frame.style.setProperty('--print-opacity',opacity);
  pen.clearRect(0,0,w,h);
  if(!mix)return;
  const ink=light?'#283940':'#fff9f2';
  const swell=rest?0:t-stage.expose;
  const movement=Array.from({length:10},(_,n)=>{
   const beat=n*1.71,angle=swell*.86+beat;
   return [Math.sin(angle)*.89+.23*Math.sin(1.6*angle),Math.cos(angle)*.6+.19*Math.sin(swell*1.22-beat)]
  });
  const drift=dx*reveal;
  const inkLevel=clamp(mix*2.35),finalInk=clamp(mix*1.66);
  const solid=ease((mix-.67)/.33);
  let cursor=null;
  for(const c of cells){
   const age=t-c.start;
   if(!show&&age<0)break;
   let x=c.x,y=c.y,alpha=c.intensity,mark=c.mark,colour=ink;
   if(!show&&age<c.tryFor){
    const step=age/c.tryFor;
    if(step<.36)mark=c.edge?c.slash:testMarks[Math.floor(c.seed*testMarks.length)];
    else if(step<.72)mark=graphite[Math.max(1,c.rank-2)];
    alpha=ease(age/.095)*(.57+.26*step);
    if(c.edge&&age<.057)cursor=c
   }
   if(!show&&reveal<1&&t>c.tint){
    const change=t-c.tint;
    colour=change<.25?c.test:change<.51?c.guess:c.colour;
    if(change<.47)alpha=Math.min(1,alpha+.14)
   }
   if(reveal>0){
    const bleach=reveal===1?1:ease((t-stage.expose-.54*c.delay-.51*c.seed)/1.7);
    const backlit=c.white*(1-solid)+solid*c.intensity;
    const a=alpha*inkLevel*(1-bleach),b=backlit*finalInk*bleach;
    if(a>.012){
     pen.globalAlpha=a;pen.fillStyle=colour;pen.fillText(mark,x,y)
    }
    if(b<.018)continue;
    const wave=movement[c.group];
    x+=drift*(.7+c.offset*(wave[0]*.97+.15*c.phase));
    y+=drift*c.offset*(wave[1]+.22*c.phase);
    if(!light||mix<.80){
     const size=strip.height;
     pen.globalAlpha=b;
     pen.drawImage(strip,glyphs.get(mark),0,size,size,x-size/4,y-size/4,size/2,size/2);
     continue
    }
    alpha=b;colour=ink
   }else alpha*=inkLevel;
   pen.globalAlpha=alpha;pen.fillStyle=colour;pen.fillText(mark,x,y)
  }
  if(cursor){
   pen.globalAlpha=.86;pen.fillStyle=light?'#226579':'#aff6f8';
   pen.fillRect(cursor.x-dx*.45,cursor.y+dy*.43,dx*.9,Math.max(1,dy*.105))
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
  if(elapsed-lastDrawing>=(elapsed<stage.settle ? .042 : .038)){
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
  if(!document.hidden&&!still()&&amount&&!settings?.open)raf=requestAnimationFrame(tick)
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
