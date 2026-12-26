// The second screen follows the camera. It never reuses the editable model.
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const nodes=new Map(ATLAS.nodes.map(n=>[n.id,n]));
const page=document.createElement('section'),jump=document.createElement('button');
page.id='map-objects';page.tabIndex=-1;page.setAttribute('aria-labelledby','objects-title');
page.innerHTML='<header><h2 id="objects-title">Объекты карты</h2><span id="object-origin"></span><button id="object-top">К карте</button></header>'+
 '<div class="objects-layout"><nav id="object-list" aria-label="Понятия в поле зрения"></nav>'+
 '<article id="object-view"><div id="object-text"></div><figure><canvas id="object-drawing" aria-label="Модель выбранного понятия"></canvas><figcaption id="object-caption"></figcaption></figure></article></div>';
$('workbench').before(page);
jump.id='objects-jump';jump.setAttribute('aria-controls','map-objects');
jump.title='Прокрутить к объектам этой части карты';
$('map-navigation').append(jump);
const list=$('object-list'),view=$('object-view'),text=$('object-text');
let scene=GraphEditor.make([]),last='',selected='',pending=0;
const plot=PlotView($('object-drawing'),()=>scene,()=>{});
const rich=Hydro.rich;
function model(id){
 const m=Hydro.plot(id);
 Lab.openEditor();GraphEditor.load(m.expressions,m.range,m.caption)
}
function card(id){
 const t=Hydro.topics[id];
 FormulaBoard.receive([{text:'$'+t.formula+'$',title:t.title,source:{kind:'atlas',id,name:t.title,tex:t.formula}}])
}
function show(id){
 const t=Hydro.topics[id];if(!t)return;
 selected=id;
 text.style.setProperty('--tone',AtlasTone.css(id));
 for(const b of list.children)b.setAttribute('aria-pressed',b.dataset.id===id);
 const sample=Hydro.plot(id);
 const linked=ATLAS.edges.filter(e=>e.a===id||e.b===id).map(e=>e.a===id?e.b:e.a);
 const near=linked.filter(k=>list.querySelector('[data-id="'+k+'"]')).slice(0,4);
 text.innerHTML='<span class="object-section">'+t.section+'</span><h3>'+t.title+'</h3>'+
  '<div class="object-formula">'+katex.renderToString(t.formula,{displayMode:true,strict:'ignore',throwOnError:false})+'</div><p>'+rich(t.intro)+'</p>'+
  '<div class="object-buttons"><button data-cmd="map">На карте</button><button data-cmd="tasks">Задачи и рисунки</button><button data-cmd="studio">Представь себе</button><button data-cmd="card">На доску</button></div>'+
  (near.length?'<div class="object-links"><h4>Связи в этом фрагменте</h4>'+near.map(k=>'<button data-id="'+k+'" style="--tone:'+AtlasTone.css(k)+'">'+nodes.get(k).t+'</button>').join('')+'</div>':'');
 view.scrollTop=0;
 $('object-caption').textContent=sample.caption;
 scene=GraphEditor.make(sample.expressions,sample.range);
 scene.dim=GraphEditor.get3d(scene)?3:2;
 scene.drawings=scene.rows.map(row=>({color:row.color,geo:LabMath.geometry(LabMath.compile(row.value),scene)}));
 tintPlot()
}
// Match the first series to its object. Keep other series distinct and leave
// the user's colours in the standalone graph editor untouched.
function tintPlot(){
 if(!selected||!scene.drawings.length)return;
 const style=getComputedStyle(document.documentElement);
 const first=style.getPropertyValue('--'+AtlasTone.name(selected)).trim();
 const colors=[first,...LilyPlots.presets.map(c=>LilyPlots.series(c))];
 const unique=[...new Set(colors)];
 scene.drawings.forEach((row,i)=>{row.color=unique[i%unique.length];row.customColor=true});
 plot.draw()
}
window.addEventListener('lilychange',tintPlot);
// Intersect node bounds with the projected camera frame. A clipped corner
// alone does not count; at high magnification a node may fill the viewport.
function visibleNodes(all,c){
 const ratio=(dx,r,w)=>Math.max(0,Math.min(r,w, (r+w)/2-Math.abs(dx)))/Math.min(r,w);
 return all.filter(n=>ratio(n.x-c.x,n.w,c.w)*ratio(n.y-c.y,n.h,c.h)>=.21&&(!c.route||c.route.includes(n.id)))
 .sort((a,b)=>Math.hypot((a.x-c.x)/c.w,(a.y-c.y)/c.h)-Math.hypot((b.x-c.x)/c.w,(b.y-c.y)/c.h))
}
function context(){
 if(MapLab.guided)return MapLab.context();
 const group=AtlasReading.context();if(group)return group;
 const c=CourseAtlas.viewport(),items=visibleNodes(ATLAS.nodes,c);
 const name=c.route?'Путь решения':c.mode==='all'?'Вся карта':c.mode?document.querySelector('#shortcuts [data-view="'+c.mode+'"]')?.textContent.trim():'В поле зрения';
 return {name,keys:items.map(n=>n.id),focus:c.active}
}
function flush(){
 if(!pending)return;
 clearTimeout(pending);pending=0;
 if(!page.clientWidth)return;
 const {name,keys,focus}=context();
 const stamp=[name,...keys,focus].join('/');
 jump.innerHTML='Объекты <span>'+keys.length+'</span>';
 if(last===stamp)return;
 last=stamp;$('object-origin').textContent=name+' · '+keys.length;
 view.hidden=!keys.length;
 if(!keys.length){
  list.innerHTML='<p>В этой части карты видны только линии. Переместите карту ближе к узлам или уменьшите масштаб.</p>';return
 }
 list.innerHTML=keys.map(id=>'<button data-id="'+id+'" style="--tone:'+AtlasTone.css(id)+'"><svg aria-hidden="true" viewBox="-54 -46 108 92">'+AtlasArt.plot(id)+'</svg><span>'+nodes.get(id).t+'</span></button>').join('');
 show(keys.includes(focus)?focus:keys[0]);
 const current=list.querySelector('[aria-pressed=true]');
 list.scrollLeft=current.offsetLeft-list.offsetLeft;list.scrollTop=current.offsetTop-list.offsetTop
}
function refresh(){clearTimeout(pending);pending=setTimeout(flush,90)}
function top(){SheetScreen.top()}
$('object-top').onclick=top;
jump.onclick=()=>{
 if(!$('workbench').hidden)CourseAtlas.clear();
 refresh();flush();SheetScreen.show()
};
page.onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.id){
  show(b.dataset.id);
  if(b.closest('#object-text')){
   const target=list.querySelector('[aria-pressed=true]');
   list.scrollLeft=target.offsetLeft-list.offsetLeft;list.scrollTop=target.offsetTop-list.offsetTop
  }
  return
 }
 if(!selected)return;
 if(b.dataset.cmd==='studio')model(selected);
 if(b.dataset.cmd==='card')card(selected);
 if(b.dataset.cmd==='tasks')CourseAtlas.materials(selected);
 if(b.dataset.cmd==='map'){
  MapLab.reveal();AtlasReading.inspect(selected,true);top()
 }
};
window.MapObjects={refresh,flush,card,model};
window.addEventListener('clear-node',refresh);
window.addEventListener('hashchange',refresh);
new ResizeObserver(refresh).observe(page);
refresh()
})();
