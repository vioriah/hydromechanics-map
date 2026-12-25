// A single GraphEditor owns the inputs and the plot. Board coordinates stay
// independent of the plot camera and of the current sidebar width.
(()=>{
'use strict';
const $=id=>document.getElementById(id), body=document.body;
const panel=$('tools'), board=$('formula-board'), paper=$('fb-viewport'), world=$('fb-world');
const bench=$('workbench'), editor=$('editor'), dialog=$('fb-dialog');
const key='hydro.formulaBoard.v1', active=()=>!board.hidden;
const icon=id=>'<svg class="ico" aria-hidden="true"><use href="#'+(id.startsWith('fb-')?'icon-'+id:id)+'"/></svg>';
const grip=icon('fb-grip');
const uid=()=>Math.random().toString(36).slice(2)+Date.now().toString(36);
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const scaleOf=n=>clamp(n,.08,4);
const scene=()=>GraphEditor.get();
const rowOf=card=>scene().rows.find(r=>r.id===card.rowId);
const nodes=new Map(), past=[], future=[];
let cards=[], selected=null, camera={x:0,y:0,z:1}, folded=false, hand=false, space=false;
let initialized=false, saveDelay, noticeTimer, storageWarning=false, substitution;
function notify(message){
 clearTimeout(noticeTimer);$('fb-status').textContent=message;
 noticeTimer=setTimeout(()=>$('fb-status').textContent='',2800);
}
let lastSaved;
function load(){
 try{
  const raw=localStorage.getItem(key);
  if(raw===lastSaved)return;
  const state=JSON.parse(raw);
  if(!Array.isArray(state?.cards))return;
  cards=state.cards.filter(c=>c&&typeof c.id==='string'&&typeof c.text==='string'&&Number.isFinite(c.x)&&Number.isFinite(c.y));
  const p=state.camera;
  if(p&&[p.x,p.y,p.z].every(Number.isFinite))camera={x:p.x,y:p.y,z:scaleOf(p.z)};
  folded=!!state.folded;initialized=true;lastSaved=raw;
  selected=null;past.length=0;future.length=0;
  return true
 }catch{}
}
function save(){
 clearTimeout(saveDelay);saveDelay=null;
 if(!initialized)return;
 try{
  const raw=JSON.stringify({cards,camera,folded});
  if(raw!==lastSaved){localStorage.setItem(key,raw);lastSaved=raw}
 }
 catch{if(!storageWarning){storageWarning=true;notify('Изменения на доске не сохранились')}}
}
function queueSave(){clearTimeout(saveDelay);saveDelay=setTimeout(save,180)}
function updateButtons(){
 $('fb-undo').disabled=!past.length;$('fb-redo').disabled=!future.length;
 $('fb-empty').hidden=!!cards.length
}
function remember(snapshot=JSON.stringify(cards)){
 past.push(snapshot);if(past.length>50)past.shift();future.length=0;updateButtons()
}
function restore(from,to){
 if(!from.length)return;
 to.push(JSON.stringify(cards));cards=JSON.parse(from.pop());
 selected=null;render();save()
}
const undo=()=>restore(past,future),redo=()=>restore(future,past);
const clientPoint=e=>({x:e.clientX,y:e.clientY});
function center(){
 const r=paper.getBoundingClientRect();
 return {x:r.left+r.width/2,y:r.top+r.height/2}
}
function position(p){
 const m=center();
 return {x:camera.x+(p.x-m.x)/camera.z,y:camera.y+(p.y-m.y)/camera.z}
}
function transform(){
 const {x,y,z}=camera;
 const dx=-x*z,dy=-y*z;
 world.style.transform='translate('+dx+'px,'+dy+'px) scale('+z+')';
 let step=24*z;while(step<14)step*=2;while(step>34)step/=2;
 paper.style.backgroundSize=step+'px '+step+'px';
 paper.style.backgroundPosition='calc(50% + '+(dx%step)+'px) calc(50% + '+(dy%step)+'px)';
 $('fb-percent').textContent=Math.round(z*100)+'%';
 $('fb-plus').disabled=z>=4;$('fb-minus').disabled=z<=.08;
}
function placeCamera(anchor,at,z){
 const m=center();
 camera.z=scaleOf(z);
 camera.x=anchor.x-(at.x-m.x)/camera.z;
 camera.y=anchor.y-(at.y-m.y)/camera.z;
 transform();queueSave()
}
function zoom(z,at=center()){placeCamera(position(at),at,z)}
function fit(){
 if(!cards.length){camera={x:0,y:0,z:1};transform();save();return}
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 for(const c of cards){
  const node=nodes.get(c.id),w=node.offsetWidth/2,h=node.offsetHeight/2;
  left=Math.min(left,c.x-w);right=Math.max(right,c.x+w);
  top=Math.min(top,c.y-h);bottom=Math.max(bottom,c.y+h)
 }
 camera.x=(left+right)/2;camera.y=(top+bottom)/2;
 zoom(Math.min(1,(paper.clientWidth-48)/(right-left),(paper.clientHeight-144)/(bottom-top)))
}
function setFold(value){
 folded=value;editor.classList.toggle('fb-folded',folded);panel.hidden=folded;
 $('fb-expand').hidden=!folded;
}
function mode(pan){
 hand=pan;
 $('fb-pan').setAttribute('aria-pressed',hand);
 $('fb-select').setAttribute('aria-pressed',!hand);
 paper.classList.toggle('fb-hand',hand||space)
}
function select(id,focus=false){
 if(selected!==id)nodes.get(selected)?.classList.remove('fb-current');
 selected=id;const node=nodes.get(id);
 if(!node)return;
 node.classList.add('fb-current');
 if(focus)node.focus({preventScroll:true})
}
function locate(c,node=nodes.get(c.id)){
 node.style.left=c.x+'px';node.style.top=c.y+'px'
}
// Test nearby spaces against actual card dimensions, including multiline
// expressions. Only automatic additions use this; a manual drop is exact.
function freeSpace(current,occupied,origin){
 const {x,y}=origin,gap=22;
 const obstacles=occupied.map(card=>({
  x:card.x,y:card.y,dx:(card.w+current.w)/2+gap,dy:(card.h+current.h)/2+gap
 }));
 const candidates=[{x,y}];
 for(const box of obstacles)for(const sign of [-1,1]){
  const u=box.x+sign*box.dx,v=box.y+sign*box.dy;
  candidates.push({x:u,y},{x:u,y:box.y},{x,y:v},{x:box.x,y:v})
 }
 const distance=p=>Math.hypot(p.x-x,p.y-y);
 return candidates.sort((a,b)=>distance(a)-distance(b)).find(p=>
  !obstacles.some(o=>Math.abs(p.x-o.x)<o.dx-.01&&Math.abs(p.y-o.y)<o.dy-.01))
}
function measure(c){
 const el=nodes.get(c.id);
 return {x:c.x,y:c.y,w:el.offsetWidth,h:el.offsetHeight}
}
function arrange(added,firstPoint){
 const occupied=cards.filter(c=>!added.includes(c)).map(measure);
 const origin=firstPoint||camera;
 for(const card of added){
  const spot=card===added[0]&&firstPoint?firstPoint:freeSpace(measure(card),occupied,origin);
  card.x=spot.x;card.y=spot.y;locate(card);
  occupied.push(measure(card))
 }
 if(!firstPoint&&added.some(c=>{
  const {x,y,w,h}=measure(c);
  return (Math.abs(x-camera.x)+w/2)*camera.z>paper.clientWidth/2-12||
         (Math.abs(y-camera.y)+h/2)*camera.z>paper.clientHeight/2-65
 }))fit()
}
function attach(row){return {rowId:row.id,text:row.value,color:row.color,custom:!!row.customColor}}
function create(data,pos=camera){
 const c={...data,id:uid(),x:pos.x,y:pos.y};cards.push(c);return c
}
function add(data,pos){
 let c=data.rowId&&cards.find(card=>card.rowId===data.rowId);
 if(c&&!pos){
  camera.x=c.x;camera.y=c.y;transform()
 }else{
  remember();
  if(c)Object.assign(c,pos);else c=create(data,pos);
  render();
  if(!pos)arrange([c])
 }
 select(c.id,true);mode(false);save()
}
function remove(c){
 remember();cards=cards.filter(card=>card!==c);select(null);render();save();paper.focus({preventScroll:true})
}
function duplicate(c){
 add({text:c.text,title:c.title,color:c.color,custom:c.custom,source:c.source,derived:c.derived})
}
function courseCard(c){return !!(c.title&&!c.derived)||!!(c.source&&c.text==='$'+c.source.tex+'$')}
function describe(text){
 try{
  const obj=LabMath.compile(text);
  return ({field:'Векторное поле',curve:'Кривая',point:'Точка',patch:'Поверхность',region:obj.usesZ?'Тело':'Область'})[obj.type]||(obj.usesZ?'Поверхность':'Линия')
 }catch{return 'Формула'}
}
// A small projection of the editor's actual geometry. No extra live plots,
// interaction handlers or animation frames are created for individual cards.
function preview(canvas,card,ink){
 const geo=scene().drawings.find(d=>d.rowId===card.rowId)?.geo;
 if(canvas._geo===geo&&canvas._ink===ink)return;
 canvas._geo=geo;canvas._ink=ink;
 canvas.hidden=true;
 if(!geo||!geo.count)return;
 const g=canvas.getContext('2d');if(!g)return;
 canvas.hidden=false;canvas.width=180;canvas.height=160;
 g.scale(2,2);g.translate(45,40);g.lineCap='round';g.lineJoin='round';
 g.strokeStyle=g.fillStyle=ink;
 const s=32/scene().extent;
 const project=([x,y,z=0])=>[x*s,y*-s-z*s*.64];
 function stroke(a,b){
  g.moveTo(...a);g.lineTo(...b)
 }
 g.globalAlpha=.18;g.lineWidth=1;g.beginPath();
 stroke([-40,0],[40,0]);stroke([0,-36],[0,36]);g.stroke();
 g.globalAlpha=.3;g.beginPath();
 if(geo.faces.length){
  const stride=Math.max(1,Math.floor(geo.faces.length/155));
  for(let i=0;i<geo.faces.length;i+=stride){
   const [a,b,c]=geo.faces[i].map(([x,y,z])=>[(x-y*.5)*s,(-z+y*.52)*s]);
   stroke(a,b);stroke(b,c)
  }
  g.stroke()
 }
 if(geo.flat.length){
  g.beginPath();
  for(const [x,y,w] of geo.flat)g.rect(x*s,-y*s,w*s+.5,w*s+.5);
  g.fill()
 }
 g.globalAlpha=.95;g.lineWidth=1.7;g.beginPath();
 for(const [a,b] of geo.lines)stroke(project(a),project(b));
 g.stroke();
 for(const a of geo.points){g.beginPath();g.arc(...project(a),3,0,2*Math.PI);g.fill()}
 g.lineWidth=1.25;g.beginPath();
 for(const [start,end] of geo.arrows){
  if(start[2])continue;
  const a=project(start),b=project(end),angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
  stroke(a,b);
  for(const dir of [-.72,.72])stroke(b,[b[0]-2.8*Math.cos(angle+dir),b[1]-2.8*Math.sin(angle+dir)])
 }
 g.stroke()
}
const tool=(name,action,img)=>'<button data-action="'+action+'" title="'+name+'" aria-label="'+name+'">'+icon(img)+'</button>';
function makeNode(c){
 const node=document.createElement('article');
 node.className=c.derived?'fb-card fb-result':'fb-card';node.tabIndex=0;node.dataset.id=c.id;
 node.innerHTML='<header>'+grip+'<strong></strong><div class="fb-actions">'+
  '<button type="button" data-action="substitute" aria-haspopup="dialog" title="Подставить в другую формулу" aria-label="Подставить в другую формулу">x=y</button>'+
  tool('Изменить формулу','edit','fb-pencil')+tool('Скопировать карточку','copy','fb-copy')+
  tool('Убрать с доски','remove','close')+'</div></header><div class="fb-content"><div class="fb-equation"></div><canvas aria-hidden="true"></canvas></div>';
 if(c.source){
  const link=document.createElement('button');
  link.type='button';link.className='fb-return';link.dataset.action='return';
  link.innerHTML=icon('book')+'<b>К разбору</b><span></span>';
  link.querySelector('span').textContent=c.source.name;
  link.title='К разбору · '+c.source.name;
  node.append(link)
 }
 world.append(node);nodes.set(c.id,node);
 return node
}
function render(){
 const keep=new Set(cards.map(c=>c.id));
 for(const [id,node] of nodes)if(!keep.has(id)){node.remove();nodes.delete(id)}
 for(const [i,c] of cards.entries()){
  const row=rowOf(c);
  if(row?.value.trim())Object.assign(c,attach(row));
  const node=nodes.get(c.id)||makeNode(c),eq=node.querySelector('.fb-equation');
  const ink=LilyPlots.series(/^#[a-f0-9]{6}$/i.test(c.color)?c.color:GraphEditor.palette[i%GraphEditor.palette.length],c.custom);
  node.style.setProperty('--card',ink);node.style.zIndex=i+1;
  node.classList.toggle('fb-current',selected===c.id);
  locate(c,node);
  if(node._text!==c.text){
   node._text=c.text;node.setAttribute('aria-label',c.text);
   node.querySelector('strong').textContent=c.title||(c.source?'Формула':describe(c.text));
   eq.classList.toggle('fb-plain',!BoardMath.render(eq,c.text,courseCard(c)));
   eq.style.fontSize='';
   const limit=c.source||c.derived?640:416;
   if(eq.scrollWidth>limit)eq.style.fontSize=Math.max(12,Math.floor(21*(limit-12)/eq.scrollWidth))+'px';
  }
  preview(node.querySelector('canvas'),c,ink);
 }
 updateButtons()
}
function handle(){
 const btn=document.createElement('button');btn.type='button';btn.className='fb-grip';
 btn.innerHTML=grip;btn.title='Формулу можно перетащить на доску или добавить одним нажатием';
 btn.setAttribute('aria-label','Перенести формулу на доску');return btn
}
function decorate(){
 for(const el of $('expressions').children){
  if(!el.querySelector('.fb-grip'))el.append(handle());
  el.querySelector('.fb-grip').disabled=!el.querySelector('textarea').value.trim()
 }
 for(const el of panel.querySelectorAll('#companion .math-scroll,#ready-bounds .math-scroll,#conditions .math-scroll')){
  if(el.querySelector('.fb-grip')||!el.querySelector('annotation'))continue;
  if(el.closest('button')){
   if(el.closest('.int-line')){
    const mark=document.createElement('span');mark.className='fb-grip';mark.innerHTML=grip;
    mark.title='Интеграл можно перенести на доску';
    el.classList.add('fb-derived');el.prepend(mark)
   }
   continue
  }
  el.classList.add('fb-derived');el.prepend(handle())
 }
}
function sync(){
 if(!active())return;
 decorate();
 if(initialized){render();queueSave()}
}
function source(el){
 const row=el.closest('.expr');
 if(row){
  const data=scene().rows.find(r=>r.id===row.dataset.rowId);
  return data?.value.trim()?attach(data):null
 }
 const block=el.closest('.fb-derived');
 const tex=block?.querySelector('annotation')?.textContent;
 if(!tex)return null;
 const title=block.previousElementSibling;
 return {text:'$'+tex+'$',title:title?.matches('.rule-name')?title.textContent:'Формула',color:GraphEditor.palette[cards.length%GraphEditor.palette.length]}
}
function insert(obj,point){
 GraphEditor.insert(obj);
 const fresh=scene().rows.slice(-obj.expressions.length).filter(r=>r.value.trim());
 if(!fresh.length)return;
 remember();
 const added=fresh.map(r=>create(attach(r)));
 render();
 const bounds=paper.getBoundingClientRect();
 const dropped=point&&point.x>=bounds.left&&point.y>=bounds.top;
 arrange(added,dropped?position(point):null);
 select(added.at(-1).id,true);save()
}

// Pointer coordinates are converted once against the viewport, including
// a temporary grab offset. Dragging the paper never changes stored cards.
const touches=new Map();
let drag=null,pinch=null;
function pair(){
 const [a,b]=touches.values();
 return {mid:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
}
function down(e){
 if(!active()||![0,1].includes(e.button)||dialog.open)return;
 const el=e.target.closest('.fb-grip,.fb-derived,.expr'),fromTools=panel.contains(el);
 if(fromTools&&e.button!==0)return;
 if(fromTools&&!e.target.closest('.fb-grip')&&e.target.closest('input,textarea,select,button,a'))return;
 if(!fromTools&&(!paper.contains(e.target)||e.target.closest('button')))return;
 if(drag&&(e.pointerType!=='touch'||drag.type==='source'))return;
 const at=clientPoint(e), point=position(at);
 const item=e.target.closest('.fb-card');
 const capture=fromTools?panel:(item||paper);
 if(fromTools){
  const data=source(el);
  if(!data||drag)return;
  drag={type:'source',id:e.pointerId,at,data}
 }else{
  if(e.pointerType==='touch'){
   touches.set(e.pointerId,at);
   if(touches.size>=2){
    if(drag?.moved&&drag.type==='card'){remember(drag.before);save()}
    const {mid,distance}=pair();
    pinch={anchor:position(mid),distance,zoom:camera.z};drag=null;
    paper.setPointerCapture(e.pointerId);e.preventDefault();return
   }
  }
  if(!hand&&!space&&item&&e.button===0){
   const c=cards.find(card=>card.id===item.dataset.id);
   select(c.id,true);
   drag={type:'card',id:e.pointerId,at,c,offset:{x:c.x-point.x,y:c.y-point.y},before:JSON.stringify(cards)}
  }else{
   select(null);paper.focus({preventScroll:true});
   drag={type:'pan',id:e.pointerId,at,point}
  }
 }
 paper.classList.add('fb-busy');capture.setPointerCapture(e.pointerId);e.preventDefault()
}
function move(e){
 const at=clientPoint(e);
 if(touches.has(e.pointerId))touches.set(e.pointerId,at);
 if(pinch){
  if(touches.size>=2){
   const {mid,distance}=pair();placeCamera(pinch.anchor,mid,pinch.zoom*distance/pinch.distance)
  }
  return
 }
 if(!drag||e.pointerId!==drag.id)return;
 if(!drag.moved&&Math.hypot(at.x-drag.at.x,at.y-drag.at.y)<4)return;
 drag.moved=true;
 if(drag.type==='source'){
  if(!drag.ghost){
   const el=document.createElement('div');el.className='fb-ghost';
   BoardMath.render(el,drag.data.text);
   body.append(el);drag.ghost=el;paper.classList.add('fb-drop')
  }
  drag.ghost.style.transform='translate('+at.x+'px,'+at.y+'px) translate(-50%,-50%)'
 }else if(drag.type==='card'){
  const p=position(at);
  drag.c.x=p.x+drag.offset.x;drag.c.y=p.y+drag.offset.y;
  locate(drag.c)
 }else placeCamera(drag.point,at,camera.z)
}
function stop(e,cancel=false){
 if(e)touches.delete(e.pointerId);else touches.clear();
 if(pinch&&touches.size<2){
  pinch=null;
  if(touches.size){
   const [id,at]=touches.entries().next().value;
   drag={type:'pan',at,id,point:position(at)}
  }
 }
 if(!drag||(e&&drag.id!==e.pointerId)){
  if(!drag)paper.classList.remove('fb-busy');return
 }
 if(e&&!cancel&&(drag.moved||Math.hypot(e.clientX-drag.at.x,e.clientY-drag.at.y)>=4))move(e);
 const d=drag;drag=null;paper.classList.remove('fb-busy','fb-drop');d.ghost?.remove();
 if(d.type==='card'&&d.moved){
  if(cancel){cards=JSON.parse(d.before);render();return}
  remember(d.before);
  cards.splice(cards.indexOf(d.c),1);cards.push(d.c);
  nodes.get(d.c.id).style.zIndex=cards.length;
  render();save()
 }
 if(d.type==='source'&&!cancel){
  const p=clientPoint(e),r=paper.getBoundingClientRect();
  if(!d.moved)add(d.data);
  else if(p.x>=r.left&&p.x<r.right&&p.y>=r.top&&p.y<r.bottom)add(d.data,position(p))
 }
}
editor.addEventListener('pointerdown',down);
window.addEventListener('pointermove',e=>{if(drag||pinch)move(e)});
window.addEventListener('pointerup',e=>stop(e));
window.addEventListener('pointercancel',e=>stop(e,true));
window.addEventListener('blur',()=>{if(active()){stop(null,true);space=false;mode(hand)}});
paper.addEventListener('wheel',e=>{
 e.preventDefault();
 const delta=e.deltaY*(e.deltaMode===1?16:1);
 zoom(camera.z*Math.exp(-clamp(delta,-200,200)*(e.ctrlKey?.008:.0017)),clientPoint(e))
},{passive:false});
panel.addEventListener('click',e=>{
 if(e.detail!==0||!e.target.closest('.fb-grip'))return;
 const data=source(e.target);if(data)add(data)
});
panel.addEventListener('input',e=>{
 if(active()&&e.target.matches('.expr textarea'))e.target.closest('.expr').querySelector('.fb-grip').disabled=!e.target.value.trim()
});
// The limits of integration may arrive after the expressions have rendered.
new MutationObserver(changes=>{
 if(active()&&changes.some(c=>[...c.addedNodes].some(n=>n.nodeType===1&&!n.matches('.fb-grip'))))decorate()
}).observe($('ready-bounds'),{subtree:true,childList:true});
let editing=null, pendingPoint;
function edit(card,at){
 const row=card&&rowOf(card);
 if(row){
  setFold(false);save();
  const field=$('expressions').children[scene().rows.indexOf(row)].querySelector('textarea');
  field.focus({preventScroll:true});field.select();field.scrollIntoView({block:'nearest'});return
 }
 editing=card;pendingPoint=at;
 $('fb-title').textContent=card?'Изменить формулу':'Новая формула';
 $('fb-save').textContent=card?'Сохранить':'Добавить';
 $('fb-input').value=card?.text||'';
 sample();dialog.showModal();$('fb-input').focus()
}
function sample(){
 const text=$('fb-input').value.trim();
 $('fb-save').disabled=!text;
 BoardMath.render($('fb-sample'),text,!!(editing&&text===editing.text&&(courseCard(editing))))
}
$('fb-input').oninput=sample;
$('fb-input').onkeydown=e=>{
 if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('fb-edit').requestSubmit()}
};
$('fb-edit').onsubmit=e=>{
 e.preventDefault();const text=$('fb-input').value.trim();if(!text)return;
 dialog.close();
 if(editing){remember();editing.text=text;editing.title='';render();save();select(editing.id,true)}
 else add({text,color:GraphEditor.palette[cards.length%GraphEditor.palette.length]},pendingPoint)
};
$('fb-close').onclick=()=>dialog.close();
function cardOf(el){const id=el.closest('.fb-card')?.dataset.id;return id&&cards.find(c=>c.id===id)}
paper.addEventListener('dblclick',e=>{
 if(hand||space||e.target.closest('button'))return;
 edit(cardOf(e.target),position(clientPoint(e)))
});
world.addEventListener('click',e=>{
 const c=cardOf(e.target);if(!c)return;
 const action=e.target.closest('button')?.dataset.action;
 if(action==='remove')remove(c);
 if(action==='copy')duplicate(c);
 if(action==='edit')edit(c);
 if(action==='substitute')substitute(c);
 if(action==='return'&&c.source&&!SolutionTransfer.returnTo(c.source))notify('Не удалось открыть разбор этой задачи')
});
paper.addEventListener('keydown',e=>{
 if(e.target.closest('button')||drag)return;
 const c=cardOf(e.target);
 const ctrl=e.metaKey||e.ctrlKey;
 if(ctrl&&e.code==='KeyZ'){e.preventDefault();if(e.shiftKey)redo();else undo();return}
 if(ctrl&&e.code==='KeyD'&&c){e.preventDefault();duplicate(c);return}
 if(ctrl||e.altKey)return;
 if(e.key===' '){e.preventDefault();space=true;mode(hand);return}
 if(e.key==='Escape'){select(null);mode(false);paper.focus({preventScroll:true});return}
 if(e.key==='Enter'){e.preventDefault();edit(c);return}
 if(c&&['Delete','Backspace'].includes(e.key)){e.preventDefault();remove(c);return}
 if(e.key==='+'||e.key==='=')zoom(camera.z*1.2);
 if(e.key==='-')zoom(camera.z/1.2);
 if(e.key==='0')fit();
 const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
 if(!dir)return;
 e.preventDefault();const obj=c||camera,step=(e.shiftKey?50:10)/camera.z;
 if(c&&!e.repeat)remember();
 obj.x+=dir[0]*step;obj.y+=dir[1]*step;
 if(c)locate(c);else transform();queueSave()
});
window.addEventListener('keyup',e=>{if(e.key===' '&&space){space=false;mode(hand)}});
$('fb-select').onclick=()=>mode(false);
$('fb-pan').onclick=()=>mode(true);
$('fb-add').onclick=()=>edit();
$('fb-fold').onclick=()=>{setFold(true);save();$('fb-expand').focus()};
$('fb-expand').onclick=()=>{setFold(false);save();$('fb-fold').focus()};
$('fb-undo').onclick=undo;$('fb-redo').onclick=redo;
$('fb-fit').onclick=fit;$('fb-percent').onclick=()=>zoom(1);
$('fb-plus').onclick=()=>zoom(camera.z*1.25);
$('fb-minus').onclick=()=>zoom(camera.z/1.25);
// The source cards are immutable here. The result is a regular, editable
// board card, so undo, duplication, storage and a further substitution work.
const compose=document.createElement('button');
compose.type='button';compose.id='fb-compose';compose.textContent='Подставить';
compose.setAttribute('aria-haspopup','dialog');
compose.title='Подставить одну формулу в другую';
compose.onclick=()=>substitute();
board.insertBefore(compose,$('fb-status'));
function substitute(preferred){
 if(substitution?.open)return;
 const pop=substitution=document.createElement('dialog');
 pop.className='fb-sub';pop.setAttribute('aria-labelledby','fb-sub-heading');
 const field=(id,label,hint)=>'<div class="fb-pick"><label for="'+id+'">'+label+'</label>'+
  '<select id="'+id+'"></select><input aria-label="'+label+' вручную" maxlength="2000" spellcheck="false" autocomplete="off" placeholder="'+hint+'">'+
  '<div class="fb-math"></div></div>';
 pop.innerHTML='<form><header><h2 id="fb-sub-heading">Подстановка</h2><button class="fb-example" type="button">Пример</button>'+
  '<button class="fb-dismiss" type="button" aria-label="Закрыть">'+icon('close')+'</button></header>'+
  field('fb-from','Берем равенство','v = L/t')+
  '<div class="fb-options"><label>Заменить <select class="fb-what"></select></label><button type="button" class="fb-swap">Поменять местами</button></div>'+
  field('fb-into','Подставляем в','Q = S*v')+
  '<section><div class="fb-options"><strong>Результат</strong><select class="fb-which" aria-label="Где заменить"></select></div>'+
  '<div class="fb-math fb-answer" aria-live="polite"></div></section>'+
  '<footer><span>Исходные карточки сохранятся</span><button class="fb-submit" type="submit">На доску</button></footer></form>';
 const q=s=>pop.querySelector(s);
 const what=q('.fb-what'),which=q('.fb-which'),saveResult=q('.fb-submit'),answer=q('.fb-answer');
 const brief=text=>text.replace(/\$(?:\$)?|\\(?:displaystyle|left|right)\b|\\[,!;:]/g,'').replace(/\\vec\s*\{([^{}]+)\}/g,'$1⃗').replace(/\\cdot\b/g,'·').replace(/\s+/g,' ').trim().slice(0,90);
 const items=cards.map((c,i)=>{
  const expr=BoardMath.read(c.text,courseCard(c));
  return {c,expr,defs:BoardMath.definitions(expr),label:(i+1)+' · '+brief(expr?.tex||c.text)}
 });
 const [from,into]=Array.from(pop.querySelectorAll('.fb-pick'),el=>{
  const select=el.querySelector('select'),input=el.querySelector('input'),math=el.querySelector('.fb-math');
  select.add(new Option('Ввести вручную',''));
  for(const [i,item] of items.entries())select.add(new Option(item.label,String(i)));
  function get(){
   const item=items[select.value];
   if(item)return item;
   const expr=BoardMath.read(input.value);
   return {expr,defs:BoardMath.definitions(expr)}
  }
  function show(){
   const {c,expr}=get();
   input.hidden=!!c;
   math.hidden=!c&&!expr;
   math.style.color=c?nodes.get(c.id)?.style.getPropertyValue('--card'):'';
   BoardMath.render(math,c?.text||input.value,!!c&&courseCard(c))
  }
  return {select,input,get,show}
 });
 const matches=(def,target)=>BoardMath.occurrences(def,target.expr).length;
 let result;
 function preview(reset=true){
  const source=from.get(),target=into.get(),def=source.defs[what.value];
  const n=matches(def,target);
  if(reset){
   which.replaceChildren(new Option('Все места · '+n,'-1'));
   for(let i=0;i<n;i++)which.add(new Option('Только '+(i+1)+'-е',String(i)));
   which.hidden=n<2
  }
  let status='';
  result=null;
  if(!source.expr)status='Нужно равенство с величиной слева или справа. Попробуй пример.';
  else if(!def)status='Вырази одну величину, например v = L/t.';
  else if(source.c&&source.c===target.c)status='Выбери другую карточку для подстановки.';
  else if(!target.expr)status='Введи формулу или выбери карточку, где есть '+brief(def.symbol)+'.';
  else if(!n)status='Нет совпадений для '+brief(def.symbol)+'. Проверь индексы и обозначения векторов.';
  else{
   result=BoardMath.substitute(def,target.expr,Number(which.value));
   if(!result)status='Не удалось записать результат. Проверь скобки и длину формулы.'
  }
  saveResult.disabled=!result;
  answer.classList.toggle('fb-prompt',!!status);
  if(status)answer.textContent=status;
  else BoardMath.render(answer,result,false)
 }
 function update(chooseTarget=false){
  const source=from.get();
  if(chooseTarget){
   const valid=item=>item.c!==source.c&&source.defs.some(d=>matches(d,item));
   const index=items.findLastIndex(valid);
   if(index>=0)into.select.value=String(index);
   else if(into.select.value===from.select.value)into.select.value=''
  }
  from.show();into.show();
  const target=into.get();
  what.replaceChildren(...source.defs.map((d,i)=>new Option(brief(d.symbol),String(i))));
  what.closest('label').hidden=source.defs.length<2;
  what.selectedIndex=Math.max(0,source.defs.findIndex(d=>matches(d,target)));
  preview()
 }
 from.select.onchange=()=>update(true);
 into.select.onchange=()=>update();
 from.input.oninput=into.input.oninput=()=>update();
 what.onchange=()=>preview();
 which.onchange=()=>preview(false);
 q('.fb-dismiss').onclick=()=>pop.close();
 q('.fb-swap').onclick=()=>{
  for(const key of ['select','input'])[from[key].value,into[key].value]=[into[key].value,from[key].value];
  update()
 };
 q('.fb-example').onclick=()=>{
  from.select.value=into.select.value='';
  from.input.value='v = L/t';into.input.value='Q = S*v';update()
 };
 q('form').onsubmit=e=>{
  e.preventDefault();if(!result)return;
  pop.close();add({text:result,title:'Подстановка',derived:true,color:GraphEditor.palette[cards.length%GraphEditor.palette.length]})
 };
 pop.onclose=()=>{pop.remove();if(substitution===pop)substitution=null};
 // Start with the selected pair when possible, even when the user added
 // the receiving equation last. The card action always fixes the source.
 let first=items.findIndex(item=>item.c.id===(preferred?.id||selected));
 if(first<0)first=items.findLastIndex(item=>item.defs.length);
 const canUse=(a,b)=>a&&b&&a!==b&&a.defs.some(d=>matches(d,b));
 if(!preferred&&!items.some(item=>canUse(items[first],item))){
  const reverse=items.findLastIndex(item=>canUse(item,items[first]));
  if(reverse>=0){into.select.value=String(first);first=reverse}
 }
 if(first>=0)from.select.value=String(first);
 update(!into.select.value);
 body.append(pop);pop.showModal()
}
function seed(){
 for(const row of scene().rows)if(row.value.trim())create(attach(row));
 initialized=true;render();
 const stagger=paper.clientWidth>710&&cards.length>1;
 let bottom=0;
 for(const [i,card] of cards.entries()){
  const {h}=measure(card);
  card.x=stagger?(i%2?145:-145):0;
  card.y=bottom+h/2;
  bottom+=h+34;locate(card)
 }
 fit()
}
function open(){
 if(active())return;
 load();
 const prior=location.hash;
 window.Bank?.leave();CourseAtlas.clear();Sections.pause();$('hide-search').click();
 CourseViews.setMode(false);
 body.classList.add('board-on');
 bench.hidden=false;bench.dataset.pane='board';bench.setAttribute('aria-labelledby','board-mode');
 $('task-guide').hidden=true;editor.hidden=false;board.hidden=false;body.scrollTop=0;
 for(const btn of document.querySelectorAll('.modes button'))btn.setAttribute('aria-pressed',btn.id==='board-mode');
 if(prior!=='#board'){
  if(prior==='#bank')history.replaceState(null,'','#bank');
  history.pushState(null,'','#board')
 }
 setFold(folded);mode(false);GraphEditor.show();GraphEditor.save();decorate();
 if(!initialized)seed();else{render();transform()}
 save();paper.focus({preventScroll:true})
}
function leave(){
 if(!active())return;
 stop(null,true);if(dialog.open)dialog.close();substitution?.close();
 space=false;save();board.hidden=true;bench.hidden=true;
 editor.classList.remove('fb-folded');panel.hidden=false;
 bench.setAttribute('aria-labelledby','node-title');
 body.classList.remove('board-on');$('board-mode').setAttribute('aria-pressed','false');
 $('sheet-mode').setAttribute('aria-pressed','true')
}
// Add the whole selection as one undoable operation. Place it in an empty
// rectangle, in reading order, without moving earlier cards or changing 3D.
function receive(entries){
 const valid=entries.filter(e=>typeof e?.text==='string'&&e.text.length<=2000&&typeof e.source?.name==='string');
 if(!valid.length)return;
 open();remember();
 const start=cards.length,colors=GraphEditor.palette;
 const added=valid.map(({text,title,source},i)=>create({text,title,source,color:colors[(start+i)%colors.length]}));
 render();
 const sizes=added.map(measure),gap=22;
 const w=Math.max(...sizes.map(box=>box.w)),h=Math.max(...sizes.map(box=>box.h));
 const viewW=Math.max(140,paper.clientWidth-36),viewH=Math.max(100,paper.clientHeight-142);
 const cols=clamp(Math.round(Math.sqrt(added.length*viewW*h/(viewH*w))),1,Math.min(added.length,5));
 const rows=Math.ceil(added.length/cols);
 const bounds={w:cols*(w+gap)-gap,h:rows*(h+gap)-gap};
 const origin=freeSpace(bounds,cards.slice(0,start).map(measure),camera);
 for(const [i,c] of added.entries()){
  c.x=origin.x+(i%cols-(cols-1)/2)*(w+gap);
  c.y=origin.y+(Math.floor(i/cols)-(rows-1)/2)*(h+gap);
  locate(c)
 }
 const z=scaleOf(Math.min(1,viewW/bounds.w,viewH/bounds.h));
 camera={...origin,z};transform();mode(false);select(added[0].id,true);save()
}
function refreshShared(){
 if(drag||pinch||dialog.open||substitution?.open||saveDelay||!load())return;
 if(active()){setFold(folded);render();transform()}
}
window.addEventListener('storage',e=>{if(e.key===key)refreshShared()});
window.addEventListener('pageshow',e=>{if(e.persisted)refreshShared()});
window.FormulaBoard={open,leave,insert,sync,receive};
load();
$('board-mode').onclick=open;$('fb-from-graph').onclick=open;
$('fb-plot').onclick=()=>{Lab.openEditor();CourseViews.hash('editor')};
window.addEventListener('clear-node',leave);
window.addEventListener('hashchange',()=>{if(location.hash!=='#board')leave()},true);
window.addEventListener('hashchange',()=>{if(location.hash==='#board')open()});
window.addEventListener('pagehide',()=>{if(active()&&saveDelay)save()});
window.addEventListener('lilychange',()=>{if(active())render()});
if(location.hash==='#board'){open();SolutionTransfer.receive()}
})();
