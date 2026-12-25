window.GraphEditor=(()=>{
'use strict';
const $=id=>document.getElementById(id),palette=window.LilyPlots.presets;
const camera={yaw:.61,pitch:.49,zoom:1,panX:0,panY:0,pan:false};
const presets=[
 ['Течение Куэтта','F=(a*y,0)'],['Вращение','F=(-m*y,m*x,0)'],['Течение в угле','F=(m*x,-m*y)'],['Точечный вихрь','F=(-m*y/(x^2+y^2),m*x/(x^2+y^2))'],
 ['График','y=sin(k*x)'],['Область','x^2+y^2<=R^2;y>=0'],['Поверхность','z=(x^2-y^2)/3'],
 ['Сфера','x^2+y^2+z^2=R^2'],['Тело','x^2+y^2<=z;z<=h'],['Кривая','(cos(t),sin(t),t/3)'],
 ['Параметрическая','(cos(u)*sin(v),sin(u)*sin(v),cos(v))'],['Поле','F=(-y,x,0)'],['Точка','(1,1,1)']
];
const ranges=['extent','t0','t1','v0','v1','opacity'];
const rowId=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const mkrow=(value,index=0)=>({id:rowId(),value,color:palette[index%palette.length],visible:true});
const make=(expressions,extent=3.2,label='')=>({...camera,extent,dim:2,axes:true,grid:true,mesh:true,opacity:.9,params:{...LabMath.parameters},rows:expressions.map(mkrow),label,t0:0,t1:2*Math.PI,v0:0,v1:Math.PI,drawings:[]});
const get3d=s=>s.rows.some(row=>{try{return row.visible&&LabMath.compile(row.value).usesZ}catch{return false}});
const key='hydromechanics.editor.v1',history=[];
let current=make(['F=(-m*y,m*x,0)','(2*cos(t),2*sin(t),0)'],3.2,'Вращение вокруг оси z'),initial=true,timer,fnId=0;
current.dim=3;
const serialize=()=>JSON.stringify({...current,drawings:[]});
try{
 const saved=JSON.parse(localStorage.getItem(key));
 if(saved&&Array.isArray(saved.rows)&&saved.rows.every(r=>typeof r.value==='string'&&/^#[0-9a-f]{6}$/i.test(r.color))&&saved.extent>=.1&&saved.extent<=1000&&saved.zoom>0&&saved.params){
  current={...current,...saved,drawings:[]};
  for(const row of current.rows)if(!row.id)row.id=rowId();
  // Restore a saved diagram without the old printed exercise prefix.
  current.label=String(current.label||'').replace(/^(?:Билет|Коллоквиум|КР [12]|Практика|Термодинамика) № [\d.]+ · /,'');
  initial=false
 }
}catch{}
function save(){if(!initial)try{localStorage.setItem(key,serialize())}catch{}}
const view=PlotView($('graph'),()=>current,save);
function record(){
 const before=serialize();initial=false;
 if(before!==history.at(-1))history.push(before);
 if(history.length>36)history.shift();
 $('undo').disabled=false
}
function sync(){
 $('editor').querySelectorAll('[data-toggle]').forEach(btn=>btn.setAttribute('aria-pressed',current[btn.dataset.toggle]));
 $('editor').querySelectorAll('[data-dim]').forEach(btn=>btn.setAttribute('aria-pressed',+btn.dataset.dim===current.dim));
 const slice=current.dim===2&&get3d(current);
 $('plot-note').textContent=slice?'Уравнения при z = 0 · проекция кривых и стрелок на xy':current.dim===3&&!current.pan?'Мышь — поворот · Shift и мышь — сдвиг':'Сдвиг перетаскиванием';
 $('undo').disabled=!history.length;
 $('scene-label').textContent=current.label;
 for(const name of ranges)if(document.activeElement!==$(name))$(name).value=current[name]
}
const kinds={curve:'Кривая',field:'Векторное поле',point:'Точка',patch:'Параметрическая поверхность'};
function build(auto=false,light=false){
 clearTimeout(timer);cancelAnimationFrame(fnId);
 const s=current,keys=new Set();
 const items=s.rows.map((row,i)=>{
  const msg=$('expressions').children[i].querySelector('small');
  msg.textContent='';msg.className='';
  if(!row.value.trim())return {};
  try{
   const obj=LabMath.compile(row.value);
   for(const k of obj.keys)keys.add(k);
   return {obj,msg,row}
  }catch(e){msg.className='bad';msg.textContent=e.message;return {}}
 });
 if(auto&&items.some(({obj,row})=>obj&&row.visible))s.dim=items.some(({obj,row})=>row?.visible&&obj?.usesZ)?3:2;
 s.drawings=[];
 for(const {obj,row,msg} of items){
  if(!obj)continue;
  msg.textContent=kinds[obj.type]||(obj.type==='region'?(obj.usesZ?'Тело':'Область'):(obj.usesZ?'Поверхность':'Линия'));
  if(!row.visible){msg.textContent+=' · скрыто';continue}
  try{
   const geo=LabMath.geometry(obj,{...s,resolution:light?25:42});
   if(geo.count)s.drawings.push({rowId:row.id,color:row.color,customColor:row.customColor,geo});
   else{msg.className='bad';msg.textContent='При этих параметрах в окне нет точек. Можно расширить пределы осей.'}
  }catch{msg.className='bad';msg.textContent='По этой формуле и границам график не строится.'}
 }
 if(s.density)try{for(const k of LabMath.compile('('+s.density+')=0').keys)keys.add(k)}catch{}
 parameters([...keys]);sync();view.draw();if(!light)save();
 window.Sections?.sync(s,items,light);
 if(!light)window.FormulaBoard?.sync()
}
function parameters(keys){
 const root=$('sliders'),joined=keys.join(' ');
 if(root.dataset.keys===joined)return;
 root.dataset.keys=joined;root.replaceChildren();
 for(const k of keys){
  const line=document.createElement('label');
  line.innerHTML='<span>'+k+'</span><input type="range" min="-5" max="5" step="0.05" aria-label="Ползунок '+k+'"><input type="number" step="any" aria-label="Параметр '+k+'">';
  const [slider,field]=line.querySelectorAll('input');
  const adjust=()=>{slider.min=Math.min(-5,current.params[k]);slider.max=Math.max(5,current.params[k]);slider.value=current.params[k];field.value=current.params[k]};
  adjust();
  slider.onpointerdown=record;
  slider.oninput=()=>{
   initial=false;current.params[k]=+slider.value;field.value=slider.value;
   cancelAnimationFrame(fnId);fnId=requestAnimationFrame(()=>{build(false,true);timer=setTimeout(()=>build(),135)})
  };
  slider.onchange=()=>build();
  field.onchange=()=>{
   if(field.value&&Number.isFinite(+field.value)){record();current.params[k]=+field.value;build()}
   adjust()
  };
  root.append(line)
 }
}
function render(auto=false,focus=-1){
 const root=$('expressions');root.replaceChildren();
 $('sliders').dataset.keys='*';
 current.rows.forEach((row,i)=>{
  const line=document.createElement('div');line.className='expr';
  line.innerHTML='<input type="color" title="Цвет графика" aria-label="Цвет графика '+(i+1)+'"><textarea rows="1" spellcheck="false" maxlength="300" autocorrect="off" autocapitalize="off" placeholder="y = sin(x)" aria-label="Формула '+(i+1)+'"></textarea><button class="vis" aria-label="Видимость графика '+(i+1)+'" title="Показать или скрыть"><svg aria-hidden="true" viewBox="0 0 24 24" class="ico"><text class="key-ink" x="12" y="12" dy=".33em" font-size="14" text-anchor="middle" fill="currentColor" stroke="none">(o)</text></svg></button><button class="del" aria-label="Удалить график '+(i+1)+'"><svg class="ico"><use href="#close"/></svg></button><small></small>';
  const [color,input,vis,del]=line.children;
  line.dataset.rowId=row.id;
  input.value=row.value;color.value=window.LilyPlots.series(row.color,row.customColor);
  color.onchange=()=>{record();row.color=color.value;row.customColor=true;build()};
  const size=()=>{input.style.height='auto';input.style.height=Math.max(34,input.scrollHeight+2)+'px'};
  let changed=false;
  input.onfocus=()=>changed=false;
  input.oninput=()=>{
   if(!changed)record();changed=true;
   row.value=input.value;current.label='';size();
   clearTimeout(timer);timer=setTimeout(()=>build(true),170)
  };
  input.onblur=()=>{if(changed){build(true);changed=false}};
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();input.blur();add('')}};
  vis.setAttribute('aria-pressed',row.visible);
  vis.onclick=()=>{record();row.visible=!row.visible;vis.setAttribute('aria-pressed',row.visible);build(true)};
  del.onclick=()=>{record();current.rows.splice(i,1);current.label='';if(!current.rows.length)current.rows.push(mkrow(''));render(true)};
  root.append(line);size();if(i===focus)input.focus()
 });
 build(auto);
}
function add(value){
 record();const list=current.rows;
 if(value&&list.at(-1)?.value.trim()==='')list.pop();
 list.push(mkrow(value,list.length));current.label='';
 render(!!value,list.length-1)
}
function load(expressions,range,label,options={}){
 record();current=Object.assign(make(expressions,range,label),options);render(true);$('tools').scrollTop=0
}
function insert({expressions,label}){
 const empty=initial||!current.rows.some(r=>r.value.trim());
 if(empty){load(expressions,3.2,label);return}
 record();current.rows=current.rows.filter(r=>r.value.trim());
 const start=current.rows.length;
 for(const val of expressions)current.rows.push(mkrow(val,current.rows.length));
 current.extent=Math.max(current.extent,3.2);
 Object.assign(current,camera);current.label=label;
 render(true);$('expressions').children[start].scrollIntoView({block:'nearest'})
}
$('add-row').onclick=()=>add('');
$('from-book').onclick=()=>{if(!document.body.classList.contains('hb-open'))document.querySelector('[data-handbook]').click();else document.querySelector('.hb-close').focus()};
$('erase').onclick=()=>{load([''],3.2,'');$('expressions').querySelector('textarea').focus()};
$('undo').onclick=()=>{if(history.length){current=JSON.parse(history.pop());render()}};
for(const [name,value] of presets){
 const btn=document.createElement('button');btn.textContent=name;btn.title=value;btn.onclick=()=>{if(initial)load([value],3.2,'Пример · '+name);else add(value)};$('presets').append(btn)
}
for(const name of ranges)$(name).onchange=()=>{
 const field=$(name);
 if(field.value&&field.checkValidity()&&Number.isFinite(+field.value)){
  record();current[name]=+field.value;build()
 }else field.value=current[name]
};
$('opacity').oninput=e=>{current.opacity=+e.target.value;view.draw()};
$('graph-modes').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 const {dim,toggle}=b.dataset;
 if(dim){record();current.dim=+dim;Object.assign(current,camera);build()}
 else if(toggle){initial=false;current[toggle]=!current[toggle];sync();view.draw();save()}
};
$('origin').onclick=()=>{Object.assign(current,camera);sync();view.draw();save()};
$('closer').onclick=()=>{view.zoomAt(1.24);save()};
$('farther').onclick=()=>{view.zoomAt(1/1.24);save()};
$('save-png').onclick=()=>{
 build();view.paint();
 const link=document.createElement('a');link.download='График.png';link.href=$('graph').toDataURL('image/png');link.click()
};
let shown=false;
window.addEventListener('lilychange',()=>{
 $('expressions').querySelectorAll('input[type=color]').forEach((swatch,i)=>{
  const row=current.rows[i];
  if(row)swatch.value=window.LilyPlots.series(row.color,row.customColor)
 })
});
const show=()=>{if(!shown){render();shown=true}else view.draw()};
new ResizeObserver(()=>{
 for(const el of $('expressions').querySelectorAll('textarea')){
  if(el.clientWidth){el.style.height='auto';el.style.height=Math.max(34,el.scrollHeight+2)+'px'}
 }
}).observe($('tools'));
return {show,load,insert,make,get3d,palette,build,get:()=>current,save:()=>{initial=false;save()},record}
})();
