// A handful of the light points on the lily settle on the current map.
// Navigation is native. The effect never captures a pointer or delays a link.
(()=>{
 'use strict';
 const root=document.documentElement,home=document.getElementById('bl-home');
 if(!home)return;
 const enabled=()=>root.dataset.film==='dawn'&&!root.hasAttribute('data-still')&&
  matchMedia('(prefers-reduced-motion:no-preference) and (forced-colors:none)').matches;
 const center=element=>{
  const {x,y,width,height}=element.getBoundingClientRect();
  return {x:x+width/2,y:y+height/2,width,height}
 };
 const visible=({x,y,width,height})=>width&&height&&x>0&&y>0&&x<innerWidth&&y<innerHeight;
 function trace(origins){
  if(!enabled()||home.open||!location.hash.startsWith('#atlas'))return;
  const nodes=[...document.querySelectorAll('#case-net [data-term],.br-grid [data-concept],.read-band .read-join,#board .vertex.selected')]
   .map(el=>({el,...center(el)})).filter(visible).slice(0,origins.length);
  if(!nodes.length)return;
  const hot=nodes.map(n=>{
   const key=n.el.dataset.term||n.el.dataset.concept;
   const tone=key&&window.AtlasTone?.name(key);
   const color=tone?getComputedStyle(root).getPropertyValue('--'+tone):getComputedStyle(n.el).color;
   const x=n.x,y=n.y-n.height/2;
   const closest=origins.reduce((best,p)=>Math.hypot(x-p.x,y-p.y)<Math.hypot(x-best.x,y-best.y)?p:best);
   origins.splice(origins.indexOf(closest),1);
   return {x,y,closest,color,el:n.el}
  });
  for(const {x,y,closest,color,el} of hot){
   const dot=document.createElement('i');
   dot.setAttribute('aria-hidden','true');
   dot.style.cssText='position:fixed;pointer-events:none;z-index:99;width:6px;height:6px;border-radius:50%;background:currentColor;box-shadow:0 0 9px 2px currentColor';
   Object.assign(dot.style,{left:x-3+'px',top:y-3+'px',color});
   document.body.append(dot);
   const dx=closest.x-x,dy=closest.y-y;
   const light=dot.animate([
    {transform:'translate('+dx+'px,'+dy+'px)',opacity:0},
    {opacity:.97,offset:.15},
    {transform:'translate(0,0)',opacity:.96,offset:.8},
    {transform:'scale(2.2)',opacity:0}
   ],{duration:640,easing:'cubic-bezier(.2,.56,.4,1)'});
   light.onfinish=light.oncancel=()=>dot.remove();
   el.animate([{boxShadow:'0 0 14px '+color},{boxShadow:'none'}],{delay:420,duration:450,easing:'ease-out'})
  }
 }
 document.addEventListener('click',event=>{
  if(event.button||event.metaKey||event.altKey||event.ctrlKey||event.shiftKey||!enabled())return;
  if(event.target.closest('#bl-home a[data-entry=sheet]')){
   const points=[...home.querySelectorAll('.bl-veins circle')].map(center).filter(visible);
   if(points.length)requestAnimationFrame(()=>requestAnimationFrame(()=>trace(points)))
  }else if(event.target.closest('#math-reminder a,#portal-browser a')){
   const map=document.getElementById('read-map');
   requestAnimationFrame(()=>map.animate([
    {boxShadow:'inset 0 0 0px #b2fcff00'},
    {boxShadow:'inset 0 0 64px #b2fcff32',offset:.32},
    {boxShadow:'inset 0 0 0px #b2fcff00'}
   ],{duration:530}))
  }
 },true)
})();
