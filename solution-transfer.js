// KaTeX keeps the original expression in a MathML annotation. Use it instead of
// copying rendered spans, which would lose indices and duplicate the equation.
window.SolutionTransfer=(()=>{
 'use strict';
 const handoff='hydro.pendingFormulas.v1',back='hydro.formulaReturn.v1';
 const tab=document.getElementById('board-mode');
 const logo='<svg aria-hidden="true" viewBox="0 0 24 24" class="ico"><text class="key-ink" x="12" y="12" dy=".33em" font-size="24" text-anchor="middle" fill="currentColor" stroke="none">+</text></svg>';
 const code=el=>el.querySelector('annotation')?.textContent.trim();
 const substantive=tex=>/[=<>]|\\(?:int|sum|frac|approx|ge|le)/.test(tex);
 const labels={question:'Условие',step:'Ход решения',answer:'Ответ',topic:'Формула по теме',extra:'Свойства течения',criteria:'Пояснение'};
 function readOnce(key){
  try{
   const raw=sessionStorage.getItem(key);
   if(raw)sessionStorage.removeItem(key);
   return JSON.parse(raw)
  }catch{return null}
 }
 function send(entries){
  if(!entries.length)return;
  if(window.FormulaBoard)return FormulaBoard.receive(entries);
  // The personal notebook and self-check are separate documents. Keep the
  // handoff in this tab and never put the user's input into a URL.
  try{sessionStorage.setItem(handoff,JSON.stringify(entries))}
  catch{alert('Формулы остались в разборе. Для переноса на доску браузеру нужен доступ к хранилищу этой вкладки.');return}
  location.assign('./?v=delta1#board')
 }
 function receive(){
  const entries=readOnce(handoff);
  if(Array.isArray(entries))send(entries)
 }
 function returnTo(source){
  if(source.kind==='atlas'&&window.AtlasReading&&Hydro.topics[source.id]){
   window.courseSheet();MapLab.reveal();AtlasReading.inspect(source.id,true);return true
  }
  if(source.kind==='bank'||source.kind==='calc')return Bank.openSource(source);
  let url;
  if(source.kind==='notebook')url='notebook.html?v=delta1#solve='+encodeURIComponent(source.id);
  if(source.kind==='control')url='control.html?v=delta1#'+encodeURIComponent(source.mode)+'/'+encodeURIComponent(source.id)+'/control-feedback-'+Number(source.index);
  if(!url)return false;
  try{sessionStorage.setItem(back,JSON.stringify(source))}catch{}
  location.assign(url);
  return true
 }
 function reveal(root,source){
  const reference=window.Hydro?.courseTeX?.(source.tex)??source.tex;
  const matches=[...root.querySelectorAll('.katex')].filter(el=>code(el)===reference&&!el.closest('.reading-tags,.method-backlinks'));
  const el=matches[source.occurrence]||matches[0]||root.querySelector('.st-launch');
  if(!el)return;
  const disclosure=el.closest('details');
  if(disclosure)disclosure.open=true;
  requestAnimationFrame(()=>{
   if(!el.isConnected||el.closest('[hidden]'))return;
   el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
   el.focus({preventScroll:true});el.classList.add('st-reveal');
   setTimeout(()=>el.classList.remove('st-reveal'),2300)
  })
 }
 // Pointer capture keeps the gesture inside the app, even across a canvas or
 // scroll container. A touch can still scroll or tap the inline expression.
 function startDrag(e,el,entry){
  if(e.button!==0||!e.isPrimary||e.pointerType==='touch')return;
  const id=e.pointerId,x=e.clientX,y=e.clientY;
  const over=p=>tab.contains(document.elementFromPoint(p.clientX,p.clientY));
  let ghost;
  function move(p){
   if(p.pointerId!==id)return;
   if(!ghost){
    if(Math.hypot(p.clientX-x,p.clientY-y)<6)return;
    ghost=document.createElement('div');
    ghost.className='st-ghost';ghost.setAttribute('aria-hidden','true');
    ghost.append(el.cloneNode(true));document.body.append(ghost);
    tab.classList.add('st-drop')
   }
   ghost.style.left=Math.min(innerWidth-ghost.offsetWidth-8,p.clientX+14)+'px';
   ghost.style.top=(p.clientY+ghost.offsetHeight+24>innerHeight?p.clientY-ghost.offsetHeight-10:p.clientY+14)+'px';
   tab.classList.toggle('st-over',over(p))
  }
  function finish(p){
   if(p.pointerId!=null&&p.pointerId!==id)return;
   if(p.type==='keydown'&&p.key!=='Escape')return;
   el.removeEventListener('pointermove',move);
   el.removeEventListener('pointerup',finish);
   el.removeEventListener('lostpointercapture',finish);
   window.removeEventListener('keydown',finish,true);
   window.removeEventListener('blur',finish);
   if(el.hasPointerCapture(id))el.releasePointerCapture(id);
   tab.classList.remove('st-drop','st-over');
   if(!ghost)return;
   ghost.remove();
   // A captured pointer also generates a click, including on cancelled drops.
   el.addEventListener('click',suppress,true);
   function suppress(event){event.preventDefault();event.stopImmediatePropagation()}
   setTimeout(()=>el.removeEventListener('click',suppress,true),0);
   if(p.type==='pointerup'&&over(p))send([entry])
  }
  el.setPointerCapture(id);
  el.addEventListener('pointermove',move);
  el.addEventListener('pointerup',finish);
  el.addEventListener('lostpointercapture',finish);
  window.addEventListener('keydown',finish,true);
  window.addEventListener('blur',finish)
 }
 function interactive(el,entry){
  if(el.closest('a,button')||el.classList.contains('st-direct'))return;
  el.classList.add('st-direct');
  el.title=tab?'Формулу можно перенести на доску нажатием или перетаскиванием':'Перенести формулу на доску';
  el.tabIndex=0;el.setAttribute('role','button');
  el.setAttribute('aria-label','На доску · '+entry.source.tex);
  el.addEventListener('click',e=>{
   if(!e.defaultPrevented&&window.getSelection()?.isCollapsed!==false)send([entry])
  });
  el.addEventListener('keydown',e=>{
   if((e.key==='Enter'||e.key===' ')&&!e.repeat){e.preventDefault();e.stopPropagation();send([entry])}
  });
  if(tab)el.addEventListener('pointerdown',e=>startDrag(e,el,entry))
 }
 function picker(entries){
  const dialog=document.createElement('dialog');
  dialog.className='st-picker';dialog.setAttribute('aria-labelledby','st-title');
  dialog.innerHTML='<header><h2 id="st-title">'+logo+'Формулы из разбора</h2><button type="button" class="st-close" aria-label="Закрыть">x</button></header>'+
   '<p class="st-name"></p><div class="st-list"></div><footer><button type="button" class="st-all">Выбрать все</button><button type="button" class="st-submit" disabled>Перенести</button></footer>';
  dialog.querySelector('.st-name').textContent=entries[0].source.name;
  const list=dialog.querySelector('.st-list'),all=dialog.querySelector('.st-all'),submit=dialog.querySelector('.st-submit');
  const inputs=[];
  let group='';
  for(const [i,entry] of entries.entries()){
   if(group!==entry.title){
    const h=document.createElement('h3');h.textContent=group=entry.title;list.append(h)
   }
   const row=document.createElement('label');
   row.style.setProperty('--tone','var(--cycle-'+([3,5,2,6,1,7,4,9,8,10][i%10])+')');
   const box=document.createElement('input'),math=document.createElement('span');
   box.type='checkbox';box.setAttribute('aria-label',entry.source.tex);inputs.push(box);
   math.className='st-math';
   katex.render(entry.source.tex,math,{displayMode:true,throwOnError:false,trust:false,strict:'ignore',maxExpand:500,maxSize:10});
   row.append(box,math);list.append(row)
  }
  function update(){
   const n=inputs.filter(el=>el.checked).length;
   submit.disabled=!n;submit.textContent=n?'Перенести · '+n:'Перенести';
   all.textContent=n===inputs.length?'Снять выбор':'Выбрать все'
  }
  all.onclick=()=>{const check=inputs.some(el=>!el.checked);for(const el of inputs)el.checked=check;update()};
  list.onchange=update;
  dialog.querySelector('.st-close').onclick=()=>dialog.close();
  dialog.onclose=()=>dialog.remove();
  submit.onclick=()=>{
   const selection=entries.filter((entry,i)=>inputs[i].checked);
   dialog.close();send(selection)
  };
  document.body.append(dialog);dialog.showModal()
 }
 function bind(host,sections,source,topic=''){
  if(!host)return;
  const entries=[],seen=new Map();
  function collect(tex,kind,el){
   if(!tex||tex.length>1998)return;
   const occurrence=seen.get(tex)||0;
   seen.set(tex,occurrence+1);
   const entry={text:'$'+tex+'$',title:labels[kind],source:{...source,tex,occurrence}};
   if(!occurrence)entries.push(entry);
   if(el)interactive(el,entry)
  }
  for(const [kind,root] of sections){
   if(!root)continue;
   for(const el of root.querySelectorAll('.katex'))collect(code(el),kind,el)
  }
  if(topic&&!entries.some(e=>substantive(e.source.tex))){
   const tex=(window.Hydro?.courseTeX?.(topic)??topic).replace(/^\$|\$$/g,'').trim();
   if(tex&&!seen.has(tex)&&source.kind==='notebook'){
    const related=document.createElement('div');
    related.className='st-related';related.textContent='Формула по теме';
    const math=document.createElement('div');
    katex.render(tex,math,{displayMode:true,throwOnError:false,trust:false,strict:'ignore',maxExpand:500,maxSize:10});
    related.append(math);host.append(related);
    collect(tex,'topic',math.querySelector('.katex'))
   }else collect(tex,'topic')
  }
  if(!entries.length)return;
  const button=document.createElement('button');
  button.type='button';button.className='st-launch';
  button.setAttribute('aria-haspopup','dialog');button.innerHTML=logo+'Формулы на доску';
  button.onclick=()=>picker(entries);host.append(button)
 }
 // Only the current tab consumes a cross-document return, once.
 if(!tab)window.addEventListener('DOMContentLoaded',()=>{
  const source=readOnce(back);
  if(!source)return;
  if(source.kind==='notebook'){
   const root=document.querySelector('#solver[open]');
   if(!root)return;
   const details=root.querySelector('.practice-review-answer')?.closest('details');
   if(details)details.open=true;
   reveal(root,source)
  }else if(source.kind==='control'){
   const root=document.getElementById('control-feedback-'+Number(source.index));
   if(!root||root.hidden)return;
   reveal(root,source)
  }
 });
 return {bind,receive,returnTo,reveal,substantive}
})();
