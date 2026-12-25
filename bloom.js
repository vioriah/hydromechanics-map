// A choice of display type without changing the fonts used for KaTeX or plot geometry.
(()=>{
 'use strict';
 const root=document.documentElement,$=id=>document.getElementById(id);
 const fontKey='hydro.type.v1',placeKey='hydro.reading.v1';
 const choices=[
  ['pixel','Handjet','Golos Text','IBM Plex Mono'],
  ['air','Manrope','Manrope','IBM Plex Mono'],
  ['grid','Golos Text','Golos Text','JetBrains Mono'],
  ['book','Cormorant Garamond','Manrope','IBM Plex Mono']
 ];
 const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
 const save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
 const find=v=>choices.find(c=>c[0]===v);
 const requested=new URL(location.href).searchParams.get('font');
 let chosen=(find(requested)||find(read(fontKey))||choices[0])[0];
 root.dataset.type=chosen;
 if((location.pathname.endsWith('/')||location.pathname.endsWith('index.html'))&&(!location.hash||location.hash==='#home')){
  root.classList.add('bl-starting');
  setTimeout(()=>root.classList.remove('bl-starting'),3000)
 }
 function typeSelector(){
  const settings=$('lily-settings');
  const link=document.createElement('button');
  link.type='button';link.className='bl-font-link';link.setAttribute('data-type-open','');
  link.setAttribute('aria-haspopup','dialog');
  link.innerHTML='<b>Aa</b> Шрифты <span></span>';
  settings?.querySelector('.ly-credit')?.after(link);
  const dialog=document.createElement('dialog');
  dialog.id='bl-fonts';dialog.setAttribute('aria-labelledby','bl-font-title');
  dialog.innerHTML='<div class="bl-font-header"><h2 id="bl-font-title">Шрифты</h2><button type="button" aria-label="Закрыть выбор шрифта" data-back>×</button></div>'+
   '<div class="bl-samples" role="group" aria-label="Сочетания шрифтов">'+choices.map(([id,title,text,mono])=>
    '<button type="button" data-type="'+id+'"><small>'+(title===text?title:title+' + '+text)+' + '+mono+'</small>'+
    '<strong>Движение частицы</strong><span>По полю скоростей восстановим путь частицы.</span><i aria-hidden="true">✓</i></button>'
   ).join('')+'</div><div class="bl-font-end"><button type="button" data-back>Отмена</button><button type="button" data-use>Применить</button></div>';
  document.body.append(dialog);
  const refresh=()=>{
   for(const b of dialog.querySelectorAll('[data-type]'))b.setAttribute('aria-pressed',String(b.dataset.type===root.dataset.type));
   link.querySelector('span').textContent=find(root.dataset.type)[1];
  };
  function change(id,persist){
   root.dataset.type=chosen=id;refresh();
   if(persist){
    save(fontKey,id);
    const url=new URL(location.href);
    if(url.searchParams.has('font')){
     url.searchParams.delete('font');history.replaceState(history.state,'',url)
    }
   }
  }
  document.addEventListener('click',e=>{
   if(e.target.closest('[data-type-open]')&&!dialog.open){
    refresh();dialog.showModal();dialog.querySelector('[aria-pressed=true]').focus({preventScroll:true})
   }
   if(e.target.closest('#lily-settings [data-reset]'))change(choices[0][0],true)
  });
  dialog.addEventListener('click',e=>{
   const b=e.target.closest('button');
   if(!b)return;
   if(b.dataset.type){root.dataset.type=b.dataset.type;refresh();return}
   if(b.hasAttribute('data-use'))change(root.dataset.type,true);
   dialog.close()
  });
  dialog.addEventListener('close',()=>{root.dataset.type=chosen;refresh()});
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  addEventListener('storage',e=>{if(e.key===fontKey&&find(e.newValue))change(e.newValue,false)});
  refresh()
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
  function range(target,method){
   if(!target)return;
   const label=document.createElement('label');
   label.className='bl-mix';
   label.innerHTML='<span>Фото</span><input type="range" min="0" max="100" step="1" aria-label="Доля ASCII в оформлении лилии"><span>ASCII</span>';
   const input=label.querySelector('input');
   input.oninput=()=>update(+input.value);
   input.onchange=()=>update(+input.value,true);
   controls.push(input);target[method](label)
  }
  range(document.querySelector('.bl-lead'),'append');
  range(document.querySelector('#lily-settings .ly-colors'),'after');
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
  const units=CourseGuide.units;
  const section=(id,route,title,detail)=>{
   const a=document.createElement('a');
   a.href='#'+route;
   const symbol=$(id+'-mode').querySelector('svg').cloneNode(true);
   symbol.setAttribute('aria-hidden','true');
   a.append(symbol);
   const main=document.createElement('strong'),sub=document.createElement('span');
   main.textContent=title;sub.textContent=detail;
   a.append(main,sub);return a
  };
  const deck=panel.querySelector('.bl-deck');
  deck.append(
   section('study','lecture-3','Суть курса','Лекции и опыты'),
   section('sheet','atlas','Карта А0','Связи понятий'),
   section('lab','editor','Редактор 3D','Модели течений'),
   section('bank','bank','Банк задач',Problems.length+' разборов'),
   section('board','board','Доска','Мои формулы')
  );
  const mode=panel.querySelector('[data-bl-night]'),swap=document.querySelector('.ly-tools [data-swap]');
  const appearance=panel.querySelector('[data-lily-open]');
  appearance.innerHTML=document.querySelector('.ly-tools [data-lily-open]').innerHTML;
  function modeIcon(){
   const icon=swap.querySelectorAll('svg')[root.dataset.lily==='dark'?0:1];
   mode.replaceChildren(icon.cloneNode(true));mode.title=swap.title;mode.setAttribute('aria-label',swap.title)
  }
  mode.onclick=()=>swap.click();
  addEventListener('lilychange',modeIcon);modeIcon();
  const time=panel.querySelector('time');
  const clock=()=>{time.textContent=new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})};
  let timer;
  function update(){
   const record=(read(placeKey)||'').match(/^(lecture-(\d+)|couette)(?:-(\d+))?$/);
   const last=record&&units.find(u=>u.n===(record[1]==='couette'?26:+record[2]));
   const u=last||units[0];
   const route=last?record[0]:'lecture-3';
   $('bl-question').textContent=u.title;
   $('bl-go').href='#'+route;
   $('bl-go').querySelector('span').textContent=last?'Продолжить':'Начать курс';
   const done=new Set(Array.from($('syllabus').querySelectorAll('button[data-unit]')).filter(el=>el.querySelector('i')?.textContent).map(el=>Number(el.dataset.unit)));
   $('bl-count').textContent='Решено '+done.size+' из '+units.length;
   $('bl-track').replaceChildren(...units.map(u=>{
    const bit=document.createElement('i');
    if(done.has(u.n))bit.className='solved';
    return bit
   }));
   deck.firstElementChild.href='#'+route
  }
  const start=()=>!location.hash||location.hash==='#home';
  function record(){
   if(!panel.open&&document.body.matches('.studying:not(.bank-on,.board-on)')&&/^#(lecture-\d+|couette)(-\d+)?$/.test(location.hash))save(placeKey,location.hash.slice(1))
  }
  function sync(){
   if(start()){
    update();clock();
    if(!panel.open){panel.showModal();timer=setInterval(clock,15000)}
    panel.scrollTop=0
   }else{
    if(panel.open)panel.close();
    record()
   }
   root.classList.remove('bl-starting')
  }
  panel.addEventListener('close',()=>clearInterval(timer));
  panel.addEventListener('cancel',e=>{e.preventDefault();location.hash=$('bl-go').hash});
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
  typeSelector();if($('bl-home'))home($('bl-home'));flowerMix()
 },{once:true});
})();
