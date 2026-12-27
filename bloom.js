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
  const initialMix=()=>root.dataset.film==='dawn'?54:36;
  let amount=saved===null||!Number.isFinite(+saved)?initialMix():Math.max(0,Math.min(100,+saved));
  const controls=[];
  function update(value,remember=false){
   amount=value;
   root.style.setProperty('--bl-photo-level',Math.min(1,(100-value)/68));
   root.style.setProperty('--bl-letters',Math.max(0,(value-27)/73));
   root.style.setProperty('--bl-glints',Math.min(1,value/32,(100-value)/36));
   // Let printed petals emerge around the photographic heart. The extremes
   // remain pure photograph and pure type, including after switching scenes.
   const mix=value/100;
   root.style.setProperty('--petal-ink',1-(1-mix)**3);
   root.style.setProperty('--petal-fade',Math.max(0,1-mix*1.61));
   root.style.setProperty('--petal-core',Math.min(1,(1-mix)*1.9));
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
  document.querySelector('#lily-settings [data-reset]')?.addEventListener('click',()=>update(initialMix(),true));
  addEventListener('storage',e=>{if(e.key===key&&e.newValue!==null)update(+e.newValue)});
  update(amount);
  const coverImages='.bl-photo img,.ly-picture img,.lily-art img';
  function setScene(img){
   const dawn=root.dataset.film==='dawn';
   const src=dawn?'lily-dawn.webp?v=petal2':'neon-lily.webp';
   if(img.getAttribute('src')!==src)img.src=src;
   if(img.alt)img.alt=dawn?'Неоновая лилия на темном фоне':'Розовая лилия на темном фоне'
  }
  const syncFlowers=()=>document.querySelectorAll(coverImages).forEach(setScene);
  syncFlowers();
  addEventListener('lilychange',syncFlowers);
  const sampler=document.createElement('canvas'),ctx=sampler.getContext('2d',{willReadFrequently:true});
  if(!ctx){for(const r of controls)r.parentElement.hidden=true;update(36);return}
  const legend='   .,:;+*x%&#@';
  function setType(img,pre){
   const w=img.clientWidth,h=img.clientHeight;
   if(!w||!h||!img.naturalWidth)return;
   const flower=root.dataset.film==='dawn';
   const cell=flower?Math.min(8.4,Math.max(5.2,w/124)):(w>450?7:5.5);
   const cols=Math.max(10,Math.round(w/cell)),rows=Math.max(6,Math.round(h/(cell*(flower?1.6:1.44))));
   const [x,y]=getComputedStyle(img).objectPosition.split(' ').map(v=>parseFloat(v)/100);
   const fit=Math.max(w/img.naturalWidth,h/img.naturalHeight);
   const veins=img.parentElement.querySelector('.bl-veins');
   if(veins){
    const sx=(img.naturalWidth-w/fit)*x,sy=(img.naturalHeight-h/fit)*y;
    veins.setAttribute('viewBox',[sx,sy,w/fit,h/fit].join(' '));
    const origin=veins.querySelector('circle');
    img.parentElement.style.setProperty('--petal-photo','url("'+img.currentSrc+'")');
    img.parentElement.style.setProperty('--stamen',[(origin.cx.baseVal.value-sx)*fit+'px',(origin.cy.baseVal.value-sy)*fit+'px'].join(' '));
   }
   sampler.width=cols;sampler.height=rows;
   ctx.imageSmoothingQuality='high';
   ctx.drawImage(img,(img.naturalWidth-w/fit)*x,(img.naturalHeight-h/fit)*y,w/fit,h/fit,0,0,cols,rows);
   let pixels;
   try{pixels=ctx.getImageData(0,0,cols,rows).data}catch{return}
   const value=p=>(pixels[p]*.4+pixels[p+1]*.35+pixels[p+2]*.25)/255;
   // Reserve spaces for the background. Pick up fine, curved stamen edges
   // even when they are less than a character wide.
   const type=' .,:;+*xX%&##@';
   let result='';
   for(let j=0;j<rows;j++){
    for(let i=0;i<cols;i++){
     const p=4*(j*cols+i);
     const light=value(p);
     if(flower){
      const edge=Math.max(i?Math.abs(light-value(p-4)):0,j?Math.abs(light-value(p-4*cols)):0);
      const density=light<.108?0:Math.pow((light-.095)/.905,.74)+edge*.52;
      result+=type[Math.min(type.length-1,Math.floor(density*type.length))];
     }else result+=legend[Math.min(legend.length-1,Math.floor(light*legend.length))];
    }
    if(j<rows-1)result+='\n'
   }
   pre.style.fontSize=(w/cols/.6)+'px';pre.style.lineHeight=(h/rows)+'px';
   pre.style.backgroundPosition=getComputedStyle(img).objectPosition;
   pre.style.backgroundImage='url("'+img.currentSrc+'")';
   pre.textContent=result
  }
  function attach(img){
   setScene(img);
   if(img.parentElement.querySelector('.bl-raster'))return;
   const pre=document.createElement('span');
   pre.className='bl-raster';pre.setAttribute('aria-hidden','true');
   img.parentElement.append(pre);
   const draw=()=>setType(img,pre);
   const resize=new ResizeObserver(draw);
   resize.observe(img);
   img.addEventListener('load',draw);
   if(img.complete)draw()
  }
  document.querySelectorAll(coverImages).forEach(attach);
  const body=$('g-body');
  if(body)new MutationObserver(()=>{const img=body.querySelector('.lily-art img');if(img)attach(img)}).observe(body,{childList:true});
 }
 // Keep the pale typed petals of the supplied "breeze" image in their
 // original rows. The local paper tone varies from white to near black.
 let petalMask;
 function lettering(path){
  if(!petalMask)petalMask=(async()=>{
   const img=new Image();
   img.src=path;
   await img.decode();
   const w=img.naturalWidth,h=img.naturalHeight, sheet=document.createElement('canvas');
   sheet.width=w;sheet.height=h;
   const ctx=sheet.getContext('2d',{willReadFrequently:true});
   if(!ctx||!('filter' in ctx))return;
   ctx.drawImage(img,0,0);
   const layer=ctx.getImageData(0,0,w,h),data=layer.data;
   ctx.filter='blur(3px)';
   ctx.drawImage(img,0,0);
   const base=ctx.getImageData(0,0,w,h).data;
   for(let i=0;i<data.length;i+=4){
    const local=Math.min(base[i],base[i+1],base[i+2]);
    const pixel=Math.min(data[i],data[i+1],data[i+2]);
    const neutral=Math.max(data[i],data[i+1],data[i+2])-pixel<78;
    data[i+3]=neutral?(pixel-local-6)*10:0;
    data[i]=data[i+1]=data[i+2]=255
   }
   ctx.putImageData(layer,0,0);
   return sheet.toDataURL()
  })().catch(()=>null);
  return petalMask
 }
 const turquoise=new Set(['bubbles','ripple','drift','orchids','pixels','chain','prism','stem']);
 const white=new Set(['digits','breeze','type','glints','row','lily','stitch']);
 const lightOnDark=new Set(['cross','dew','type','pixels','orchids','roses','tulips','drift','prism','breeze','stitch']);
 const crisp=new Set(['breeze','type','digits','stem','cross','pixels','stitch','roses','glints','ripple','row','chain','twins','bubbles','flare','lily','cluster']);
 // Only type the full ASCII version of a print while its margin is visible.
 class InkPrint extends HTMLElement {
  connectedCallback(){
   const path=this.getAttribute('src');
   if(!/^prints\/[a-z]+\.(?:webp|jpg)$/.test(path))return;
   this.style.setProperty('--print','url("'+path+'")');
   const name=path.split('/')[1].split('.')[0];
   this.setAttribute('aria-hidden','true');
   if(!this.dataset.ink)this.dataset.ink=turquoise.has(name)?'aqua':white.has(name)?'white':'pink';
   this.toggleAttribute('positive',lightOnDark.has(name));
   this.toggleAttribute('crisp',crisp.has(name)||this.hasAttribute('ascii'));
   if(name==='breeze')lettering(path).then(src=>{
    if(this.isConnected&&src)this.style.setProperty('--print','url("'+src+'")')
   });
   if(!this.hasAttribute('ascii')){
    if(!this.hasAttribute('crisp')&&!this.firstElementChild)this.append(document.createElement('i'));
    return
   }
   this.resize=new ResizeObserver(([entry])=>{
    const {width,height}=entry.contentRect;
    if(!this.isConnected||width<12||height<12)return;
    if(!this.image){
     this.image=new Image();
     this.image.onload=()=>this.typeset();
     this.image.src=path
    }
    this.typeset()
   });
   this.resize.observe(this)
  }
  disconnectedCallback(){this.resize?.disconnect()}
  typeset(){
   const img=this.image, w=this.clientWidth,h=this.clientHeight;
   if(!this.isConnected||!img.naturalWidth||w<12||h<12)return;
   // Positive photos have light petals on black. The ink and the glyphs
   // share one box, so changes in the width never displace a row of type.
   const positive=this.hasAttribute('positive');
   const cell=this.hasAttribute('layered')&&w>240?5.75:4.6;
   const cols=Math.max(16,Math.round(w/cell)),rows=Math.max(8,Math.round(h/(positive?cell/.6:7.5)));
   this.style.setProperty('--cell',w/(cols*.6)+'px');
   this.style.setProperty('--leading',h/rows+'px');
   const key=cols+'x'+rows;
   if(key===this.grid)return;
   const sheet=document.createElement('canvas'),sample=4;
   sheet.width=cols*sample;sheet.height=rows*sample;
   const ctx=sheet.getContext('2d');
   if(!ctx)return;
   ctx.fillStyle=positive?'#000':'#fff';ctx.fillRect(0,0,sheet.width,sheet.height);
   const fit=Math.min(w/img.naturalWidth,h/img.naturalHeight);
   const dx=img.naturalWidth*fit/w*sheet.width,dy=img.naturalHeight*fit/h*sheet.height;
   ctx.imageSmoothingQuality='high';
   ctx.drawImage(img,(sheet.width-dx)/2,(sheet.height-dy)/2,dx,dy);
   let pixels;
   try{pixels=ctx.getImageData(0,0,sheet.width,sheet.height).data}
   catch{return} // Keep the source artwork on file URLs with an opaque origin.
   const lines=[],alphabet=positive?'  .:;+x*o#@':' .:;+x*%#@';
   for(let y=0;y<rows;y++){
    let line='';
    for(let x=0;x<cols;x++){
     let sum=0;
     for(let j=0;j<sample;j++)for(let i=0;i<sample;i++){
      const k=((y*sample+j)*sheet.width+x*sample+i)*4;
      const value=.21*pixels[k]+.72*pixels[k+1]+.07*pixels[k+2];
      sum+=positive?value:255-value
     }
     const ink=Math.max(0,sum/(255*sample*sample)-.025);
     line+=alphabet[Math.min(alphabet.length-1,Math.round(9.2*Math.pow(ink,.68)))]
    }
    lines.push(line)
   }
   this.setAttribute('data-letters',lines.join('\n'));
   this.grid=key
  }
 }
 customElements.define('ink-print',InkPrint);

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
  addEventListener('hashchange',sync);
  document.addEventListener('click',()=>queueMicrotask(record));
  addEventListener('pagehide',record);
  $('brand').addEventListener('click',e=>{
   e.preventDefault();e.stopImmediatePropagation();location.hash='home'
  },true);
  sync()
 }
 document.addEventListener('DOMContentLoaded',()=>{
  if($('bl-home'))home($('bl-home'));flowerMix()
 },{once:true});
})();
