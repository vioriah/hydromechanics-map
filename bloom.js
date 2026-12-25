// The same type throughout the notebook. Typography is independent of the colour mode.
(()=>{
 'use strict';
 const root=document.documentElement,$=id=>document.getElementById(id);
 const placeKey='hydro.reading.v1';
 const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
 const save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
 if((location.pathname.endsWith('/')||location.pathname.endsWith('index.html'))&&(!location.hash||location.hash==='#home')){
  root.classList.add('bl-starting');
  setTimeout(()=>root.classList.remove('bl-starting'),3000)
 }
 // The image supplies every glyph's location, colour and density. The text
 // stays in the browser. Only a low-res, offscreen sampling grid is read.
 function flowerMix(){
  const key='hydro.flower.mix.v1';
  const saved=read(key);
  let amount=saved===null||!Number.isFinite(+saved)?36:Math.max(0,Math.min(100,+saved));
  const controls=[];
  function update(value,remember=false){
   amount=value;
   root.style.setProperty('--bl-photo-level',Math.min(1,(100-value)/68));
   root.style.setProperty('--bl-letters',Math.max(0,(value-27)/73));
   root.style.setProperty('--bl-glints',Math.min(1,value/32,(100-value)/36));
   for(const range of controls){
    range.value=value;
    range.setAttribute('aria-valuetext','Доля ASCII '+value+' %')
   }
   if(remember)save(key,String(value))
  }
  function range(target){
   if(!target)return;
   const label=document.createElement('label');
   label.className='bl-mix';
   label.innerHTML='<span>Фото</span><input type="range" min="0" max="100" step="1" aria-label="Доля ASCII в оформлении лилии"><span>ASCII</span>';
   const input=label.querySelector('input');
   input.oninput=()=>update(+input.value);
   input.onchange=()=>update(+input.value,true);
   controls.push(input);target.after(label)
  }
  range(document.querySelector('#lily-settings .ly-colors'));
  document.querySelector('#lily-settings [data-reset]')?.addEventListener('click',()=>update(36,true));
  addEventListener('storage',e=>{if(e.key===key&&e.newValue!==null)update(+e.newValue)});
  update(amount);
  const sampler=document.createElement('canvas'),ctx=sampler.getContext('2d',{willReadFrequently:true});
  if(!ctx){for(const r of controls)r.parentElement.hidden=true;update(36);return}
  const legend='   .,:;+*x%&#@';
  function setType(img,pre){
   const w=img.clientWidth,h=img.clientHeight;
   if(!w||!h||!img.naturalWidth)return;
   const cols=Math.max(10,Math.round(w/(w>450?7:5.5))),rows=Math.max(6,Math.round(h/(w>450?10:8)));
   const [x,y]=getComputedStyle(img).objectPosition.split(' ').map(v=>parseFloat(v)/100);
   const fit=Math.max(w/img.naturalWidth,h/img.naturalHeight);
   sampler.width=cols;sampler.height=rows;
   ctx.imageSmoothingQuality='high';
   ctx.drawImage(img,(img.naturalWidth-w/fit)*x,(img.naturalHeight-h/fit)*y,w/fit,h/fit,0,0,cols,rows);
   let pixels;
   try{pixels=ctx.getImageData(0,0,cols,rows).data}catch{return}
   let result='';
   for(let j=0;j<rows;j++){
    for(let i=0;i<cols;i++){
     const p=4*(j*cols+i);
     const light=(pixels[p]*.4+pixels[p+1]*.35+pixels[p+2]*.25)/255;
     result+=legend[Math.min(legend.length-1,Math.floor(light*legend.length))];
    }
    if(j<rows-1)result+='\n'
   }
   pre.style.fontSize=(w/cols/.602)+'px';pre.style.lineHeight=(h/rows)+'px';
   pre.style.backgroundPosition=getComputedStyle(img).objectPosition;
   pre.textContent=result
  }
  function attach(img){
   if(img.parentElement.querySelector('.bl-raster'))return;
   const pre=document.createElement('span');
   pre.className='bl-raster';pre.setAttribute('aria-hidden','true');
   img.parentElement.append(pre);
   const draw=()=>setType(img,pre);
   const resize=new ResizeObserver(draw);
   resize.observe(img);
   if(img.complete)draw();else img.addEventListener('load',draw,{once:true})
  }
  document.querySelectorAll('.bl-photo img,.ly-picture img,.lily-art img').forEach(attach);
  const body=$('g-body');
  if(body)new MutationObserver(()=>{const img=body.querySelector('.lily-art img');if(img)attach(img)}).observe(body,{childList:true});
 }
 function home(panel){
  const reading=panel.querySelector('[data-entry="study"]');
  for(const entry of panel.querySelectorAll('[data-entry]')){
   const mark=$(entry.dataset.entry+'-mode').querySelector('.bl-mark').cloneNode(true);
   mark.setAttribute('aria-hidden','true');entry.prepend(mark)
  }
  const mode=panel.querySelector('[data-bl-night]'),swap=document.querySelector('.ly-tools [data-swap]');
  const appearance=panel.querySelector('[data-lily-open]');
  appearance.innerHTML=document.querySelector('.ly-tools [data-lily-open]').innerHTML;
  // At narrow widths the palette sits with the other menu items.
  const compact=appearance.cloneNode(true);
  compact.id='bl-colours';
  compact.append('Оформление');
  $('bl-home-link').after(compact);
  function modeIcon(){
   const icon=swap.querySelectorAll('svg')[root.dataset.lily==='dark'?0:1];
   mode.replaceChildren(icon.cloneNode(true));mode.title=swap.title;mode.setAttribute('aria-label',swap.title)
  }
  mode.onclick=()=>swap.click();
  addEventListener('lilychange',modeIcon);modeIcon();
  function bookmark(){
   const page=read(placeKey)||'';
   const topic=page.match(/^(lecture-(\d+)|couette)(?:-(\d+))?$/);
   const valid=topic&&CourseGuide.units.some(u=>u.n===(topic[1]==='couette'?26:+topic[2]));
   reading.hash=valid?page:'lecture-3'
  }
  const start=()=>!location.hash||location.hash==='#home';
  function record(){
   if(!panel.open&&document.body.matches('.studying:not(.bank-on,.board-on)')&&/^#(lecture-\d+|couette)(-\d+)?$/.test(location.hash))save(placeKey,location.hash.slice(1))
  }
  function sync(){
   if(start()){
    bookmark();
    if(!panel.open)panel.showModal();
    panel.scrollTop=0
   }else{
    if(panel.open)panel.close();
    record()
   }
   root.classList.remove('bl-starting')
  }
  panel.addEventListener('cancel',e=>{e.preventDefault();location.hash=reading.hash});
  panel.addEventListener('keydown',e=>e.stopPropagation());
  // Preserve direct links to every view. Remember only a lecture and its step,
  // never the text of personal tasks, notes or formulas.
  addEventListener('hashchange',e=>{
   // The editor shares the map viewport. Keep an explicit editor link on reload.
   if(new URL(e.newURL).hash==='#editor'&&location.hash==='#atlas'&&$('workbench').dataset.pane==='editor')CourseViews.hash('editor');
   sync()
  });
  document.addEventListener('click',()=>queueMicrotask(record));
  addEventListener('pagehide',record);
  if(location.hash==='#atlas'&&$('workbench').dataset.pane==='editor'&&!$('workbench').hidden)CourseViews.hash('editor');
  $('brand').addEventListener('click',e=>{
   e.preventDefault();e.stopImmediatePropagation();location.hash='home'
  },true);
  sync()
 }
 document.addEventListener('DOMContentLoaded',()=>{
  if($('bl-home'))home($('bl-home'));flowerMix()
 },{once:true});
})();
