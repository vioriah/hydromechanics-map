(()=>{
'use strict';
const $=id=>document.getElementById(id),board=$('board'),paper=$('world');
const {nodes,edges}=ATLAS,by=new Map(nodes.map(n=>[n.id,n])),{laws,surface}=AtlasPlan;
const math=x=>katex.renderToString(x,{strict:'ignore',throwOnError:true});
const txt=x=>x.replace(/\$([^$]+)\$/g,(_,s)=>math(s));
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const icon=id=>'<svg class="ico" aria-hidden="true"><use href="#'+id+'"/></svg>';
const roles=Object.fromEntries(laws.map(l=>[l.key,l.title]));
const byKey=id=>esc(by.get(id).t);
const space=document.createElement('div');
space.id='read-map';board.before(space);
space.innerHTML='<div id="read-tools"><div class="read-scale" role="group" aria-label="Подробность карты">'+
 '<button id="read-plan">Общий план</button><button id="read-sheet">Подробно</button></div>'+
 '<div class="read-actions"><button id="read-build" aria-label="Схема связей" title="Схема связей">'+icon('map')+'<span class="read-scheme-name">Схема связей</span><span class="read-short-name">Связи</span><span id="read-count">0</span></button>'+
 '<button id="read-experiment" title="Сужение русла" aria-label="Сужение русла"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M1 5 C12 5 10 10 23 10 M1 19 C12 19 10 14 23 14 M1 12H22"/></svg>Сужение русла</button>'+
 '<button id="read-print" aria-label="Печать карты А0" title="Печать карты А0">'+icon('doc')+'<span>Печать А0</span></button></div></div>'+
 '<div id="read-layout"><div id="read-overview" aria-label="Три баланса гидромеханики"></div>'+
 '<aside id="read-aside" hidden aria-label="Чтение карты"><button class="read-x" id="read-close" aria-label="Свернуть пояснение">'+icon('close')+'</button><div id="read-info"></div></aside></div>';
const aside=$('read-aside'),info=$('read-info'),plan=$('read-overview');
aside.before(board);
const isTask=location.hash.startsWith('#problem=');
let level=isTask?'detail':'plan',panel=isTask?'':'law',law=0,point=null,diagram=false;
let branch=null;
const versions=[false,false,false],saved=new Set();
let writing='';
const supported=()=>!document.body.matches('.studying,.bank-on,.studio,.board-on')&&!board.hidden;
const readButton=(key,label,style='')=>'<button class="read-small '+style+'" style="--tone:'+AtlasTone.css(key)+'" data-read="'+key+'">'+label+'</button>';
const sourceButton=key=>'<button class="read-small" data-materials="'+key+'">Задачи и рисунки</button>';
const saveButton=keys=>{
 const all=keys.every(id=>saved.has(id));
 return '<button class="read-small" data-save="'+keys.join(' ')+'" aria-pressed="'+all+'">'+(all?'Убрать из схемы':'Добавить в схему')+'</button>'
};
function bar(){
 if(level!=='plan')branch=null;
 plan.classList.toggle('branches',!!branch);
 $('viscosity-map').setAttribute('aria-pressed',!!branch&&!MapLab.guided);
 $('atlas-all').setAttribute('aria-pressed',!branch&&!MapLab.guided);
 $('read-plan').setAttribute('aria-pressed',level==='plan'&&!branch);
 $('read-sheet').setAttribute('aria-pressed',level==='detail');
 $('read-build').setAttribute('aria-pressed',panel==='build');
 $('read-count').textContent=saved.size;
 $('read-experiment').setAttribute('aria-pressed',panel==='experience');
 space.dataset.level=level;
 space.dataset.panel=panel;
 aside.hidden=!panel;
 plan.hidden=level!=='plan';
 window.MapObjects?.refresh();
 if(supported()&&location.hash.startsWith('#atlas')){
  CourseViews.hash('atlas/'+(panel==='inspect'&&Hydro.topics[point]?'node/'+point:branch?branch.id:level==='plan'?'plan':panel==='build'?'scheme':panel==='experience'?'experiment':'sheet'))
 }
}
function showPanel(name,html){
 panel=name;bar();
 info.innerHTML=html;aside.scrollTop=0;
}
function drawPlan(){
 plan.innerHTML='<header><h2>Что меняется в порции жидкости<span class="punctuation">?</span></h2>'+
 '<p>Выберите рисунок и измените условие опыта. Нажмите на формулу, чтобы увидеть ее связи на карте.</p></header>'+
 '<div class="read-bands">'+laws.map((l,i)=>{
  const selected=law===i,step=+versions[i];
  const cells=l.sides.map(([id,title,f],j)=>'<button class="read-side" style="--sector:'+AtlasTone.css(id)+'" data-branch="'+id+'" data-index="'+i+'"><span>'+l.labels[j]+'</span>'+
   '<strong>'+title+'</strong><span class="read-math">'+math(f)+'</span></button>').join('');
  const split=merge=>'<svg class="read-split'+(merge?' merge':'')+'" viewBox="0 0 60 100" preserveAspectRatio="none" aria-hidden="true">'+
   '<path d="M0 50H19Q27 50 27 42V9Q27 1 35 1H59M19 50Q27 50 27 58V91Q27 99 35 99H59"/></svg>';
  return '<div class="read-band" style="--sector:'+AtlasTone.css(l.key)+'" data-current="'+selected+'">'+
   '<button class="read-shape" data-law="'+i+'" aria-pressed="'+selected+'">'+surface(i,step)+'<strong>'+l.shape+' '+math(l.mark)+'</strong></button>'+
   split(false)+'<div class="read-pair">'+cells+'</div>'+split(true)+
   '<button class="read-join" data-law="'+i+'" aria-pressed="'+selected+'"><span>Баланс</span><strong>'+l.name+'</strong></button></div>'
 }).join('')+'</div>'+
 '<footer><span>По С. В. Рогачеву · «Уроки понимания карты», лекция 8. Соберите схему из ключевых связей, затем измените одно условие.</span>'+
 '<button class="read-small" data-make>Собрать схему</button></footer>'
}
function detail(keep=false){
 const change=level!=='detail'||(!keep&&panel);
 if(!change)return;
 $('read-layout').scrollTop=0;
 level='detail';
 if(!keep){panel='';point=null;diagram=false;highlight()}
 bar();
 if(board.clientWidth)CourseAtlas.resize()
}
function close(){
 const wasBuilding=panel==='build';panel='';
 if(wasBuilding){diagram=false;highlight()}
 bar();if(level==='detail'&&board.clientWidth)CourseAtlas.resize()
}
function overview(i=law){
 if(level==='detail')CourseAtlas.clear();
 branch=null;level='plan';diagram=false;point=null;law=i;drawPlan();explain();highlight();
 $('read-layout').scrollTop=0
}
function explain(){
 const q=laws[law],v=+versions[law];
 showPanel('law','<div class="read-kicker" style="color:'+AtlasTone.css(q.key)+'">'+roles[q.key]+'</div>'+
  '<h3>'+q.ask+'</h3><p>'+txt(q.scene)+'</p>'+
  '<div class="read-switch" role="group" aria-label="Сменить условие">'+q.states.map((s,j)=>'<button data-shape="'+j+'" aria-pressed="'+(j===v)+'">'+s+'</button>').join('')+'</div>'+
  '<div class="read-test" aria-live="polite">'+surface(law,v)+'<p>'+txt(q.change[v])+'</p></div>'+
  '<details><summary>Сверить расчет</summary><p>'+txt(q.result[v])+'</p></details>'+
  '<h4>'+q.question+'</h4><p>'+txt(q.meaning)+'</p><p class="read-condition">'+txt(q.condition)+'</p>'+
  '<div class="read-buttons">'+readButton(q.key,'На карте','read-blue')+saveButton(q.nodes)+'</div>')
}
const edgeRule={
 'local>material':'Датчик в точке видит только местное изменение. Чтобы проследить частицу, учтите ее переход в соседнюю точку.',
 'gradient>material':'Скалярное произведение скорости на градиент дает ту часть изменения, которую вызывает перенос.',
 'mass>continuity':'Порция движется вместе с жидкостью. Сохранение ее массы при изменении объема связывает плотность и дивергенцию скорости.',
 'divergence>continuity':'При расширении одна и та же масса занимает больший объем. Положительной дивергенции соответствует уменьшение плотности частицы.',
 'body-force>fluid-impulse':'Сложите силы, действующие на все элементы массы выделенной порции.',
 'surface-force>fluid-impulse':'На каждом участке границы учтите направление внешней нормали и приложенную к нему силу.',
 'tube>discharge':'Через неподвижную боковую границу трубки тока при стационарном течении жидкость не проходит. Сравните расходы через торцы.',
 'heatflux>fourier':'Для изотропной среды поток тепла направлен против градиента температуры.',
 'viscous>noslip':'На твердой стенке при условии прилипания жидкость движется со скоростью этой стенки.'
};
const relations=id=>edges.map((e,i)=>({e,i})).filter(({e})=>e.a===id||e.b===id);
function connected(id,from){
 const items=relations(id).filter(({e})=>e[from?'b':'a']===id);
 if(!items.length)return '';
 return '<h4>'+(from?'Откуда приходим':'Куда можно перейти')+'</h4>'+items.map(({e,i})=>{
  const k=from?e.a:e.b;return '<div class="read-neighbor"><button style="color:'+AtlasTone.css(k)+'" data-read="'+k+'">'+byKey(k)+'</button><button title="Разобрать переход" style="color:'+AtlasTone.css(e.a)+'" data-read=":'+i+'">'+esc(e.txt.join(' '))+'</button></div>'
 }).join('')
}
function mathNode(id){
 const n=by.get(id);
 if(!n.sub||typeof n.sub==='string')return n.sub?'<p>'+esc(n.sub)+'</p>':'';
 const [x,y,w,h]=n.sub.box;
 return '<svg class="read-equation" viewBox="'+[x,y,w,h].join(' ')+'" style="color:'+AtlasTone.css(id)+';width:'+Math.min(350,w*.069)+'px" aria-hidden="true">'+n.sub.art+'</svg>'
}
function inspect(key,center=false){
 if(panel==='build'&&!center){
  if(!key)return true;
  if(key[0]===':'&&$('link-label-'+key.slice(1))){
   AtlasCaptions.open(+key.slice(1));return true
  }
  const ids=key[0]===':'?[edges[+key.slice(1)].a,edges[+key.slice(1)].b]:[key];
  toggle(ids);buildPanel();return true
 }
 if(!key){close();return false}
 if(panel==='build'){panel='';diagram=false;highlight()}
 if(board.classList.contains('on-route')&&!center)return false;
 point=key;
 const isEdge=key[0]===':',e=isEdge?edges[+key.slice(1)]:null;
 const keys=isEdge?[e.a,e.b]:[key],id=keys.at(-1),rule=isEdge?edgeRule[e.a+'>'+e.b]:Hydro.topics[id]?.intro;
 let html='<div class="read-kicker">'+(isEdge?'Действие на стрелке':'Узел карты')+'</div>';
 if(isEdge){
  html+='<h3>'+esc(e.txt.join(' '))+'</h3><div class="read-transition">'+readButton(e.a,byKey(e.a))+mathNode(e.a)+'<span>↓</span>'+readButton(e.b,byKey(e.b))+mathNode(e.b)+'</div>'
 }else html+='<h3 style="color:'+AtlasTone.css(id)+'">'+byKey(id)+'</h3>'+mathNode(id);
 if(rule)html+='<p class="read-condition">'+Hydro.rich(rule)+'</p>';
 if(!rule&&isEdge)html+='<p>'+Hydro.rich(Hydro.topics[id].intro)+'</p>';
 const idx=laws.findIndex(q=>q.key===id);
 html+='<div class="read-buttons">'+sourceButton(key)+(window.Eglit?.nodeButton(key)||'')+saveButton(keys)+(idx>=0?'<button class="read-small" data-law="'+idx+'">Изменить условие</button>':'')+'</div>';
 if(!isEdge)html+='<div class="read-buttons"><button class="read-small" data-model="'+id+'">Представь себе</button><button class="read-small" data-card="'+id+'">На доску</button></div>'+connected(id,true)+connected(id,false);
 else html+='<p>Выберите название, чтобы проследить остальные связи этого узла.</p>';
 detail(true);showPanel('inspect',html);
 CourseAtlas.read(key,center||!isEdge);return true
}
const selectedEdges=()=>edges.filter(e=>saved.has(e.a)&&saved.has(e.b));
function highlight(){
 board.classList.toggle('building',panel==='build');
 board.classList.toggle('isolated',panel==='build'&&diagram&&saved.size>0);
 for(const v of paper.querySelectorAll('.vertex'))v.classList.toggle('mine',saved.has(v.dataset.key));
 for(const [i,e] of edges.entries()){
  const yes=saved.has(e.a)&&saved.has(e.b);
  $('wire'+i).classList.toggle('mine',yes);
  paper.querySelector('.annotation[data-e="'+i+'"]').classList.toggle('mine',yes)
 }
 AtlasCaptions.render();window.MapObjects?.refresh();
 $('read-count').textContent=saved.size
}
function toggle(ids){
 const removing=ids.every(k=>saved.has(k));
 for(const k of ids)removing?saved.delete(k):saved.add(k);
 if(!saved.size)diagram=false;highlight()
}
function relationRow(e){
 const i=edges.indexOf(e);
 return '<div class="read-relation"><div><span style="color:'+AtlasTone.css(e.a)+'">'+byKey(e.a)+'</span> <span aria-hidden="true">→</span> <span style="color:'+AtlasTone.css(e.b)+'">'+byKey(e.b)+'</span></div>'+
  '<button class="read-edit" data-caption="'+i+'" style="--link-tint:'+AtlasCaptions.tint(i)+'" title="Изменить подпись">'+
  '<span id="link-text-'+i+'">'+esc(AtlasCaptions.caption(i))+'</span>'+
  '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16 16 4l4 4L8 20l-5 1zM13 7l4 4"/></svg></button></div>'
}
function buildPanel(removed=null){
 const joins=selectedEdges();
 const chosen=[...saved].map(id=>'<div class="chosen-node"><button style="color:'+AtlasTone.css(id)+'" data-center="'+id+'">'+byKey(id)+'</button><button title="Убрать из схемы" aria-label="Убрать '+byKey(id)+'" data-remove="'+id+'">×</button></div>').join('');
 showPanel('build','<div class="read-kicker read-build-heading">Схема связей<button type="button" id="read-clear"></button></div><h3>Как связаны понятия?</h3>'+
 '<p>Выберите узлы или стрелку между ними. Нажмите на цветную подпись, чтобы изменить текст.</p>'+
 (!saved.size?'<p class="read-condition">Начните с одного баланса или отметьте два связанных понятия прямо на карте.</p>':'')+
 '<div class="read-starters">'+laws.map((q,i)=>'<button class="read-small" data-starter="'+i+'">'+q.name+'</button>').join('')+'</div>'+
 '<h4>Узлы · '+saved.size+' &nbsp; Связи · '+joins.length+'</h4>'+
 (saved.size?'<div class="read-buttons"><button class="read-small read-blue" data-isolate>'+(diagram?'Вернуть всю карту':'Оставить выбранное')+'</button><button class="read-small" data-export>Скачать схему</button></div>':'')+
 (joins.length?joins.map(relationRow).join(''):saved.size>1?'<p>Между этими узлами пока нет прямых стрелок. Найдите промежуточный шаг.</p>':'')+
 (saved.size?'<h4>Узлы схемы</h4>'+chosen:'')+
 '<label for="read-draft">Какое условие меняет решение?</label><textarea id="read-draft" rows="3" maxlength="3000" placeholder="Сформулируйте своими словами"></textarea><small>Схема, подписи и заметка сохраняются до перезагрузки страницы. Чтобы оставить копию, скачайте схему.</small>');
 const clear=$('read-clear');
 function updateClear(){
  clear.hidden=!removed&&!saved.size&&!writing&&!AtlasCaptions.changed;
  clear.textContent=removed?'отменить':'удалить все';
  clear.title=removed?'Вернуть схему, подписи и заметку':'Очистить схему, подписи и заметку';
 }
 clear.onclick=()=>{
  if(removed){
   removed.keys.forEach(id=>saved.add(id));
   AtlasCaptions.restore(removed.captions);
   writing=removed.writing;diagram=removed.diagram;
   buildPanel()
  }else{
   const previous={keys:[...saved],writing,diagram,captions:AtlasCaptions.clear()};
   saved.clear();writing='';diagram=false;
   buildPanel(previous)
  }
  $('read-clear').focus({preventScroll:true})
 };
 $('read-draft').value=writing;
 $('read-draft').oninput=e=>{writing=e.target.value;removed=null;updateClear()};
 updateClear();
 highlight()
}
function building(){
 if(panel!=='build'){
  detail(true);CourseAtlas.clear();buildPanel();
  if(saved.size)CourseAtlas.frame([...saved]);
  else CourseAtlas.focus('balance',false,true)
 }else close()
}
function experience(){
 if(panel==='experience'){close();return}
 detail(true);diagram=false;CourseAtlas.clear();
 showPanel('experience','<div class="read-kicker">Сужение русла</div><h3>Где вода течет быстрее?</h3><div id="flow-lab"></div><div class="read-buttons">'+readButton('tube','Трубка тока')+readButton('discharge','Расход')+readButton('incompressible','Несжимаемость')+'</div>');
 highlight();FlowExperiment($('flow-lab'));
 CourseAtlas.frame(['continuity','tube','incompressible','discharge'])
}
function download(){
 // The reduced diagram keeps the geometry, arrowheads and formula paths of the sheet.
 const root=$('scene').cloneNode(true),w=root.querySelector('#world'),joins=selectedEdges();
 const keep=new Set(joins.map(e=>edges.indexOf(e)));
 const pieces=[...saved].map(id=>by.get(id)).concat(joins);
 const boxes=pieces.map(n=>[n.x-n.w/2,n.y-n.h/2,n.x+n.w/2,n.y+n.h/2]);
 for(const i of keep){const r=$('wire'+i).getBBox();boxes.push([r.x,r.y,r.x+r.width,r.y+r.height])}
 const x=Math.min(...boxes.map(a=>a[0]))-42,y=Math.min(...boxes.map(a=>a[1]))-50,width=Math.max(580,Math.max(...boxes.map(a=>a[2]))-x+45),height=Math.max(...boxes.map(a=>a[3]))-y+45;
 for(const v of [...w.children]){
  if(v.dataset.key?saved.has(v.dataset.key):v.dataset.e!=null&&keep.has(+v.dataset.e)&&v.matches('.wire,.link-band,.link-caption'))continue;
  v.remove()
 }
 w.removeAttribute('transform');
 const lines=[];
 for(const part of writing.trim().split(/\n/)){
  let line='';for(const ch of part){
   line+=ch;if(line.length>=Math.floor((width-64)/13)){lines.push(line);line=''}
  }if(line)lines.push(line)
 }
 root.insertAdjacentHTML('afterbegin','<style>text{font-family:monospace}.annotation rect{fill:#fffaf7}.wire,.rim{fill:none}.wire{stroke-linecap:butt}.rim{stroke:none}</style><rect x="'+x+'" y="'+y+'" width="'+width+'" height="'+(height+lines.length*30)+'" fill="#fffaf7"/>');
 lines.forEach((s,i)=>{const t=document.createElementNS('http://www.w3.org/2000/svg','text');t.setAttribute('x',x+28);t.setAttribute('y',y+height+30*i);t.setAttribute('font-size','19');t.textContent=s;root.append(t)});
 root.setAttribute('xmlns','http://www.w3.org/2000/svg');
 root.setAttribute('width',width);root.setAttribute('height',height+lines.length*30);
 root.setAttribute('viewBox',[x,y,width,height+lines.length*30].join(' '));
 root.setAttribute('aria-label','Схема связей по гидромеханике');
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(root)],{type:'image/svg+xml;charset=utf-8'}));
 a.href=url;a.download='Схема связей.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
// All fifteen topic buttons follow actual coordinates, even after panning.
const areas=Object.entries(ATLAS.scenes).map(([key,ids])=>{
 const mark=by.get(ids.split(' ')[4]);
 const label=document.querySelector('#shortcuts [data-view="'+key+'"]').textContent.trim();
 return [label,mark.x,mark.y,ids,key]
});
const labels=document.createElement('div');
labels.id='atlas-regions';board.append(labels);
const names=document.createElement('button');
names.id='read-regions';names.setAttribute('aria-pressed','true');names.textContent='Скрыть названия';
names.onclick=()=>{
 const off=board.classList.toggle('regions-off');
 names.setAttribute('aria-pressed',String(!off));
 names.textContent=off?'Показать названия':'Скрыть названия'
};
board.append(names);
labels.innerHTML=areas.map(([name,,,,key],i)=>'<button data-region="'+i+'" style="--tone:var(--'+AtlasTone.sections[key]+')">'+name+'</button>').join('');
function layout(x,y,k,width,height){
 window.MathPortals?.layout(x,y,k,width,height);
 AtlasCaptions.position();
 if(!board.classList.contains('overview'))return;
 [...labels.children].forEach((el,i)=>{
  const [,cx,cy]=areas[i];
  const narrow=k*2000<153;
  el.textContent=narrow?['Движение','Поля','Тело','Сдвиг','Масса','Вихри','Потоки','Силы','Тепло','Смеси','Точки','Тензор','Среды','Работа','Газ','Вязкость','Операторы'][i]:areas[i][0];
  el.title=areas[i][0];
  el.style.left=width/2+(cx-x)*k+'px';el.style.top=height/2+(cy-y)*k+'px'
 })
}
function gotoRegion(n){
 CourseAtlas.clear();
 CourseAtlas.focus(areas[n][4],false)
}
function savedButton(b){
 const keys=b.dataset.save.split(' ');
 toggle(keys);
 const all=keys.every(k=>saved.has(k));
 b.textContent=all?'Убрать из схемы':'Добавить в схему';b.setAttribute('aria-pressed',all)
}
function branches(id='viscosity'){
  MapLab.reveal();
  if(level==='detail')CourseAtlas.clear();
  level='plan';diagram=false;point=null;
  branch=AtlasBranches.build(id,plan,{math,txt,readButton,saveButton,sourceButton,showPanel});
  branch.select(null);
  $('read-layout').scrollTop=plan.scrollTop=0;
}
$('viscosity-map').onclick=()=>branches();
$('atlas-all').addEventListener('click',()=>{if(branch)overview()});
function revealInfo(){
 if(innerWidth<=860&&level==='plan')$('read-layout').scrollTop=plan.offsetHeight
}
space.addEventListener('click',event=>{
 const b=event.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.diagram){branches(d.diagram);return}
 if(d.concept){branch.select(d.concept);revealInfo();return}
 if(b.id==='read-plan'){overview();return}
 if(b.id==='read-sheet'){
  detail();CourseAtlas.focus('all',false);return
 }
 if(b.id==='read-close'){close();return}
 if(d.card){MapObjects.card(d.card);return}
 if(d.model){MapObjects.model(d.model);return}
 if(b.id==='read-build'||d.make!=null){building();return}
 if(b.id==='read-experiment'){experience();return}
 if(b.id==='read-print'){printMap();return}
 if(d.region!=null){gotoRegion(+d.region);return}
 if(d.law!=null){overview(+d.law);revealInfo();return}
 if(d.shape!=null){
  const open=info.querySelector('details').open;
  versions[law]=+d.shape===1;drawPlan();explain();
  info.querySelector('details').open=open;
  info.querySelector('[data-shape="'+d.shape+'"]').focus({preventScroll:true});return
 }
 if(d.branch!=null){law=+d.index;point=d.branch;inspect(d.branch,true);return}
 if(d.save){savedButton(b);return}
 if(d.read){if(panel==='build')close();inspect(d.read,true);return}
 if(d.materials){CourseAtlas.materials(d.materials);return}
 if(d.starter!=null){
  const keys=laws[+d.starter].nodes;keys.forEach(k=>saved.add(k));
  buildPanel();CourseAtlas.frame(keys);return
 }
 if(d.caption!=null){AtlasCaptions.open(+d.caption,b);return}
 if(d.remove){toggle([d.remove]);buildPanel();return}
 if(d.center){CourseAtlas.frame([d.center]);return}
 if(d.isolate!=null){diagram=!diagram;buildPanel();CourseAtlas.frame([...saved]);return}
 if(d.export!=null)download()
});
function printMap(){
 const page=document.createElement('div');
 page.id='hydro-print';
 const print=$('scene').cloneNode(true);
 print.id='hydro-sheet';print.setAttribute('viewBox','0 0 '+ATLAS.width+' '+ATLAS.height);
 const group=print.querySelector('#world');
 group.removeAttribute('transform');group.removeAttribute('id');
 for(const el of print.querySelectorAll('.link-caption,.link-band,.edge-hit'))el.remove();
 for(const el of group.querySelectorAll('.vertex,.annotation,.wire'))el.classList.remove('selected','lit','mine','route-part');
 page.append(print);document.body.append(page);
 const cleanup=()=>page.remove();
 window.addEventListener('afterprint',cleanup,{once:true});
 window.print()
}
window.AtlasReading={detail,inspect,layout,sync:bar,
 context(){
  if(branch)return branch;
  if(level==='plan')return {name:'Общий план',keys:[...new Set(laws.flatMap(l=>l.nodes))],focus:laws[law].key};
  if(panel==='build'&&diagram&&saved.size)return {name:'Схема связей',keys:[...saved]};
  return null
 },
 dismiss(){if(!panel)return false;close();CourseAtlas.clear();return true}
};
if(isTask){bar()}else if(!AtlasBranches.matches(location.hash)&&!location.hash.startsWith('#atlas/node/'))overview();
function fromLink(){
 const h=location.hash;
 const node=h.match(/^#atlas\/node\/([a-z0-9-]+)$/)?.[1];
 if(node&&Hydro.topics[node]){
  window.Bank?.leave();window.courseSheet();MapLab.reveal();branch=null;
  inspect(node,true);revealInfo();return
 }
 if(h==='#atlas'){if(!MapLab.guided)bar();return}
 if(AtlasBranches.matches(h)){window.Bank?.leave();window.courseSheet();branches(h.split('/')[1]);return}
 if(!/^#atlas\/(plan|sheet|scheme|experiment|routes(?:\/[a-z-]+)?)$/.test(h))return;
 window.Bank?.leave();window.courseSheet();
 if(h.startsWith('#atlas/routes')){MapLab.open(h.split('/')[2]);return}
 MapLab.reveal();
 if(h==='#atlas/sheet')$('read-sheet').click();
 else if(h==='#atlas/scheme'){if(panel!=='build')building()}
 else if(h==='#atlas/experiment'){if(panel!=='experience')experience()}
 else overview()
}
window.addEventListener('hashchange',fromLink);fromLink();
$('atlas-all').addEventListener('click',()=>{if(supported())bar()});
})();
