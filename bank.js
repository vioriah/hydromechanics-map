(()=>{
'use strict';
const $=id=>document.getElementById(id),I=ProblemIndex,body=document.body;
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const math=(s,display=true)=>katex.renderToString(Hydro.courseTeX(s),{displayMode:display,trust:false,strict:'ignore',throwOnError:false,maxExpand:500,maxSize:20});
const icon=k=>'<svg class="ico" aria-hidden="true"><use href="#'+k+'"/></svg>';
const field=$('bk-input'),region=$('bk-region'),density=$('bk-density'),order=$('bk-order'),result=$('bk-result');
const note=t=>$('bk-note').textContent=t;
const cleanRow=r=>({id:String(r.id||'').slice(0,90),text:String(r.text||'').slice(0,3500),region:String(r.region||'').slice(0,550),density:String(r.density||'1').slice(0,200),mode:String(r.mode||'').slice(0,9),explicit:!!r.explicit,date:Number(r.date)||Date.now(),solved:!!r.solved});
const key='hydro.bank.v1';
let source='ready',limit=35,loaded=[],current=null,answer=null,scene,manual=false,revision=0,ocr=null,worker=null,workerTimer=null,pdfPage=0,book='',lastId='',panelTask=null,rememberMode;
try{loaded=JSON.parse(localStorage.getItem(key)||'[]').map(cleanRow).filter(t=>t.text&&/^u[\w-]+$/.test(t.id))}catch{}
const viewer=PlotView($('bk-plot'),()=>scene||GraphEditor.make([]),()=>{});
const panels=BankDrawing(viewer,state=>{scene=state;viewer.draw()});
function store(){
 try{localStorage.setItem(key,JSON.stringify(loaded));return true}catch{note('Браузер не сохранил запись. Копию можно сохранить в файл в разделе «Мои задачи».');return false}
}
function uid(){return 'u'+Date.now().toString(36)+Math.random().toString(36).slice(2,10)}
const asKey=t=>[I.key(t.text),I.key(t.region),I.key(t.density),t.mode].join('|');
function remember(data,solved){
 const prior=loaded.find(t=>asKey(t)===asKey(data))||loaded.find(t=>!t.solved&&t.id===lastId);
 const row=cleanRow({...data,id:prior?.id||uid(),solved});
 loaded=loaded.filter(t=>t.id!==row.id&&asKey(t)!==asKey(row));
 loaded.unshift(row);lastId=row.id;
 if(store())note(solved?'Разбор сохранен в «Моих задачах».':'Черновик сохранен в «Моих задачах».');
 sources()
}
function enter(){
 if(!body.classList.contains('bank-on')){
  rememberMode=document.querySelector('.modes [aria-pressed="true"]')?.id;
  Lab.leaveStudio();CourseAtlas.clear();Sections.pause();
  $('hide-search').click();
  body.classList.add('bank-on');$('bank').hidden=false;
 }
 document.querySelectorAll('.modes button').forEach(b=>b.setAttribute('aria-pressed',b.id==='bank-mode'));
 if(!location.hash.startsWith('#bank'))history.replaceState(null,'','#bank')
}
function leave(){
 if(!body.classList.contains('bank-on'))return;
 resetAsync();body.classList.remove('bank-on');$('bank').hidden=true;$('bank-mode').setAttribute('aria-pressed','false');
 $(rememberMode==='study-mode'?'study-mode':'sheet-mode').setAttribute('aria-pressed','true');
 if(location.hash.startsWith('#bank'))history.replaceState(null,'','#atlas')
}
for(const id of ['sheet-mode','study-mode','brand','lab-mode'])$(id).addEventListener('click',leave,true);
const btn=(attr,name,cls='')=>'<button '+attr+' class="'+cls+'">'+name+'</button>';
function sources(){
 $('bk-sources').innerHTML=[['ready','Разборы'],['eglit','Эглит'],['mine','Мои задачи'],...['B','Q','K','L','T','P'].map(k=>[k,k==='B'?'Билеты':I.names[k]])].map(([id,label])=>btn('data-filter="'+id+'" aria-pressed="'+(id===source)+'"',label)).join('')
}
function row(t,index=0){
 if(t.text==null){
  const query=t.ref&&t.first?'data-group="'+t.id+'"':'data-item="'+esc(t.id)+'"';
  const flower='<svg class="bk-flower" aria-hidden="true" focusable="false"><use href="#bloom-'+(index%8)+'"/></svg>';
  return '<div class="bk-entry">'+btn(query,flower+'<strong>'+esc(Hydro.taskTitle(t))+'</strong>','bk-row-link')+'</div>'
 }
 const date=new Date(t.date).toLocaleDateString('ru-RU');
 const status=t.solved?'<span class="bk-kind solved">С разбором</span>':'<span class="bk-kind">Черновик</span>';
 const body='<span class="bk-meta">'+esc(date)+'</span><strong>'+esc(t.text)+'</strong>'+status;
 return '<div class="bk-entry">'+btn('data-item="'+esc(t.id)+'"',body,'bk-row-link bk-personal')+btn('data-delete="'+esc(t.id)+'" aria-label="Удалить из моих задач"',icon('close'),'small')+'</div>'
}
let group=null;
function catalog(filter=source,term='',scope=null){
 enter();resetAsync();Eglit.clear();
 if(filter==='eglit'&&!/^#bank\/eglit(?:[?]|$)/.test(location.hash))history.replaceState(null,'',Eglit.back());
 if(filter!=='eglit'&&location.hash!=='#bank')history.replaceState(null,'','#bank');
 $('bk-catalog').hidden=false;$('bk-detail').hidden=true;$('bk-crumb').textContent='';
 source=filter;limit=35;group=scope;$('bk-find').value=term;sources();if(source==='eglit'){Eglit.mountList();return}renderList();$('bank-content').scrollTop=0;
}
function renderList(){
 if(source==='eglit'){Eglit.search($('bk-find').value);return}
 const q=I.norm($('bk-find').value),mine=source==='mine';
 const number=$('bk-find').value.trim().match(/^(?:задача\s*)?№?\s*(\d{1,3}\.\d{1,2})$/i)?.[1];
 const exact=number&&!mine&&(source==='ready'||source==='T')&&BookLab.find(number,I.norm).length;
 const rows=(mine?loaded:Problems).filter(t=>mine||source==='ready'||t.source===source).filter(t=>exact?t.number===number:q.split(' ').every(w=>I.norm(t.text||I.names[t.source]+' '+I.label(t)+' '+Hydro.taskTitle(t)+' '+t.question).includes(w)));
 let sub=mine?'В этом браузере остаются условия и параметры. Снимки не сохраняются.':'';
 if(I.books[source])sub='<a href="'+Hydro.file[source]+'" target="_blank" rel="noopener">Источник · PDF</a>';
 $('bk-files').hidden=source!=='mine';$('bk-summary').innerHTML=sub;
 const labs=source==='ready'||source==='T'?BookLab.find(q,I.norm).filter(([,no])=>source!=='T'||no.startsWith('14.')):[];
 const menu=source==='ready'?Eglit.quick($('bk-find').value):labs.length?'<div class="bk-book-labs"><span>Опыты · Эглит</span>'+labs.map(([route,no,title])=>'<a href="#'+route+'">'+no+' '+title+'</a>').join('')+'</div>':'';
 $('bk-list').innerHTML=menu+(rows.length?rows.slice(0,limit).map(row).join('')+(rows.length>limit?btn('data-next','Еще задачи','bk-secondary'):''):menu?'':'<div class="bk-empty">'+(source==='mine'&&!q?'Здесь появятся разборы и черновики.':'Совпадений нет. Можно поискать по части условия.')+btn('data-new','Ввести условие','bk-secondary')+'</div>');
}
function suggestions(input,matches){
 const q=input.trim(),list=matches.slice(),extra=[];
 if(q){
  if(q.length>=2)for(const t of Eglit.matches(q).slice(0,4)){
   extra.push(['bank:eg:'+t.id,'Эглит · '+t.id+' '+t.title,'#007b6c',q]);
   if(t.lab)extra.push(['bank:lab:'+t.route,'Опыт · '+t.id+' '+t.lab.title,'#007b6c',q]);
  }
  for(const [route,no,title] of BookLab.find(q,I.norm))if(!extra.some(t=>t[0]==='bank:lab:'+route))extra.push(['bank:lab:'+route,'Опыт · '+no+' '+title,'#007b6c',q]);
  for(const t of (extra.length&&/^(?:задача\s*)?№?\s*\d{1,3}\.\d{1,2}$/i.test(q)?I.refs(q):I.search(q))){
   if(list.some(r=>r[0]==='task:'+t.id))continue;
   extra.push(['bank:'+(t.first?'group:':'')+t.id,I.names[t.source]+' · '+t.title,'#007b6c',q])
  }
  for(const t of loaded.filter(t=>I.norm(t.text).includes(I.norm(q))).slice(0,4))extra.push(['bank:'+t.id,'Мои задачи · '+t.text.slice(0,84),'#8a55a2',q]);
  if(!/^\d+$/.test(q))extra.push(['bank:new','Разобрать задачу'+(/№|\d$/.test(q)&&I.refs(q).length?'':' · '+q.slice(0,70)),'#206e9a',q])
 }
 const mathFirst=!matches.length&&/[=≠≤≥<>∫∬∭^²³]|решить|найти|вычисл/i.test(q);
 if(mathFirst&&extra.at(-1)?.[0]==='bank:new')list.unshift(extra.pop());
 list.splice(Math.min(3,list.length),0,...extra);
 list.unshift(...(!q?[['bank:photo','Распознать по фото','#00766a','']]:[]));
 return list
}
function resetAsync(){
 revision++;ocr?.abort();ocr=null;worker?.terminate();worker=null;clearTimeout(workerTimer);
 $('bk-whole').disabled=false;$('bk-solve').disabled=false;$('ocr-progress').hidden=true;$('read-crop').disabled=false;
}
function clearOutput(){
 answer=null;scene=null;$('bk-drawing').hidden=true;$('bk-keep').hidden=true;
 for(const k of ['bk-steps','bk-head','bk-similar'])$(k).replaceChildren();
 note('')
}
const examples=[
 ['Дивергенция','div F=(x,-y,0)'],
 ['Ротор','rot F=(2*y,0,0)'],
 ['Поток','Поток F=(x,y,z) через сферу x^2+y^2+z^2=4'],
 ['Циркуляция','Циркуляция F=(-y,x,0) по окружности x^2+y^2=4'],
 ...['T14.21','B9'].map(id=>{const t=I.get(id);return [t.title,t.question]}),
 ['Сечение трубы','Площадь области x^2+y^2 <= 4'],
 ['Объем','Объем: x^2+y^2<=1; 0<=z<=2']
];
$('bk-symbols').innerHTML=['∫','∬','∭','²','³','√','π','≤','≥','∞'].map((s,i)=>btn('data-symbol="'+i+'"',s)).join('');
$('bk-examples').innerHTML='<h3>Примеры записи</h3>'+btn('data-demo',icon('camera')+'Снимок задачи','bk-demo')+examples.map(([title],i)=>btn('data-sample="'+i+'"',esc(title))).join('');
function intro(){
 const text=field.value.trim();
 const blank=!text&&!region.value.trim();
 const margin=blank?'Посмотрим вдоль круглой трубы радиуса 2. Поместим начало координат в центр ее просвета. Тогда весь круг задает одно неравенство.':
  /циркуляц/i.test(text)?'Знак циркуляции зависит от того, в какую сторону мы обходим контур.':
  /поток/i.test(text)?'Если развернуть нормаль к поверхности, поток через нее сменит знак.':
  /дивергенц|\bdiv\b/i.test(text)?'Мысленно выделим в жидкости крошечный шарик. В точке с положительной дивергенцией скорости он расширяется, с отрицательной — сжимается.':
  /ротор|\brot\b/i.test(text)?'Половина ротора поля скорости дает угловую скорость местного вращения жидкости.':
  region.value.trim()?'Если подынтегральная функция равна единице, интеграл дает площадь области или объем тела.':
  'Формулы из разбора можно положить рядом на доске. С карточки можно вернуться к нужной строке решения.';
 $('bk-head').innerHTML='<div class="bk-welcome"><h2>На полях</h2><p>'+margin+'</p>'+
   (blank?math('x^2+y^2\\le 4')+'<p>Добавим '+math('y\\ge 0',false)+', и от круга останется верхняя половина. В записи задачи эти два условия разделяет точка с запятой.</p>':'')+'</div>';
}
function setText(text,opts){
 field.value=text;const p=opts||BankCalc.read(text);
 region.value=p.region||'';density.value=p.density||'1';order.value=p.mode||'';
 manual=!!p.explicit;$('bk-config').open=!!region.value&&!/поток|циркуляц/i.test(text);
}
function preview(){
 const out=$('bk-preview');
 out.replaceChildren();out.hidden=true;
 const source=field.value.trim();
 if(source.length>700||!source)return;
 const raw=source.replace(/(?:^|\s)№\s*\d{1,5}\.?/,'').replace(/^[А-Я\u0401а-я\u0451 :]+/,'').trim();
 if(!/[xyz∫∬∭²³=≤≥^]/.test(raw)||/[а-я\u0451]/i.test(raw))return;
 const tex=raw.replace(/∭/g,'\\iiint ').replace(/∬/g,'\\iint ').replace(/∫/g,'\\int ').replace(/\^(-?\d+(?:\.\d+)?)/g,'^{$1}').replace(/_(-?\d+)/g,'_{$1}')
 .replace(/²/g,'^{2}').replace(/³/g,'^{3}').replace(/<=|≤/g,'\\le ').replace(/>=|≥/g,'\\ge ').replace(/\*/g,'\\cdot ').replace(/−/g,'-').replace(/\b(pi|sin|cos|tan|ln|log)\b/g,'\\$1 ').replace(/√\(([^()]*)\)|sqrt\(([^()]*)\)/g,(_,a,b)=>'\\sqrt{'+(a||b)+'}').replace(/[;\n]+/g,',\\quad ');
 const previewTex=Hydro.courseTeX(tex).replace(/\b([FAU])(?=\s*=\s*\()/g,'\\vec{$1}');
 try{out.innerHTML=katex.renderToString(previewTex,{trust:false,strict:'ignore',maxExpand:200,maxSize:12});out.hidden=false}catch{}
}
function detail(text='',opts=null){
 Eglit.clear();
 if(location.hash.startsWith('#bank/eglit'))history.pushState(null,'','#bank');
 resetAsync();enter();lastId=opts?.id||'';panelTask=null;current=null;
 $('bk-detail').hidden=false;$('bk-catalog').hidden=true;$('bk-crumb').textContent=opts?.id?'Мои задачи':'Свое условие';
 $('bk-photo').hidden=$('bk-source').hidden=true;
 $('bk-source').replaceChildren();$('bk-pages').hidden=true;$('ocr-note').textContent='';
 $('bank-content').scrollTop=0;result.scrollTop=0;document.querySelector('.bk-panel').scrollTop=0;
 $('bk-upload').hidden=$('bk-whole').hidden=true;$('bk-tip').textContent='Условие можно обвести рамкой';
 setText(text,opts);preview();clearOutput();intro()
}
function open(id,text=''){
 if(id.startsWith('eg:')){location.hash='bank/eglit/'+id.slice(3);return}
 if(id.startsWith('lab:')){const n=CourseViews.ids.indexOf(id.slice(4));if(n>=0)CourseViews.study(n);return}
 if(id==='new'){detail(text);field.focus();return}
 if(id==='photo'){
  detail();$('bk-upload').hidden=false;
  $('bk-upload').focus({preventScroll:true});return
 }
 if(id==='mine'){catalog('mine');return}
 const custom=loaded.find(t=>t.id===id);
 if(custom){detail(custom.text,custom);if(custom.solved)analyze(false);else note('Это черновик. Условие можно дополнить.');return}
 if(id.startsWith('group:')){const t=I.allSections.find(v=>v.id===id.slice(6));if(t)catalog(t.source,'',t);return}
 const t=I.get(id);if(!t)return;
 if(t.ref){loadPage(t);return}
 detail(t.question);showKnown(t)
}
function showSimilar(text,data,t){
 const {similar:related}=I.match(text,data,t?.id);
 $('bk-similar').innerHTML=related.length?'<h3>Задачи по теме</h3>'+related.map(row).join(''):''
}
function showGraph(data){
 answer=data;$('bk-drawing').hidden=true;
 try{
  if(!data?.expressions?.length)return;
  scene=Object.assign(GraphEditor.make(data.expressions,data.range||3.2),data.options||{});
  scene.dim=GraphEditor.get3d(scene)?3:2;
  scene.drawings=scene.rows.map(row=>({color:row.color,geo:LabMath.geometry(LabMath.compile(row.value),scene)}));
  $('bk-drawing').hidden=false;panels.bind(data,scene)
 }catch{note('Чертеж не построился. Параметры можно уточнить в разделе «Представь себе».')}
}
function header(name,title){
 $('bk-head').innerHTML=(name?'<div class="bk-meta">'+esc(name)+'</div>':'')+'<h2>'+esc(title)+'</h2>';
 result.scrollTop=0
}
function stepHtml(step,i){
 return '<section class="bk-step"><b>'+(i+1)+'</b><div><h3>'+esc(step.title)+'</h3>'+(step.body?'<p>'+esc(step.body)+'</p>':'')+(step.tex?'<div class="bk-math">'+math(step.tex)+'</div>':'')+'</div></section>'
}
function taskHeader(t){
 header('',Hydro.taskTitle(t));
 const link=document.createElement('a');
 link.className='bk-pdf';link.href=t.pdf.href;
 link.target='_blank';link.rel='noopener noreferrer';
 link.title=t.pdf.title;
 link.innerHTML=icon('doc')+'<span>'+esc(t.pdf.label)+'</span>';
 $('bk-head').append(link)
}
// A few short marginal notes, keyed to their exact step in the worked example.
const asides={
 B1:[1,'У одной и той же реки получились два дневника. Один плывет с буем, второй лежит на мосту :]'],
 B3:[0,'На карте высот градиент ведет прямиком в гору. Тропа обычно хитрее =)'],
 K1:[0,'К полудню вода прогрелась, а лодка успела заплыть в теплый залив. У термометра сразу две причины для радости :]'],
 'T14.28':[3,'Вроде бы пустая комната, а воздуха в ней почти полторы тонны =)'],
 P22:[0,'У точки на ободе есть крошечная остановка раз в оборот. Само колесо в это время катится дальше :]'],
 P25:[1,'Знакомый треугольник со сторонами 3, 4 и 5. Один катет нам одолжила река =)'],
 P77:[1,'Так сдвигается колода, если каждую карту сместить чуть дальше предыдущей. У воды просто очень много карт :]'],
 P103:[0,'Если посадить капли на качели, опору придется сдвинуть поближе к тяжелой капле :]'],
 P105:[0,'Руки спорят, куда тянуть, и прекрасно согласны, куда крутить =)']
};
function aside(id,i){
 const note=asides[id];
 if(!note||note[0]!==i)return '';
 const text=note[1];
 return '<p class="bk-aside">'+esc(text.slice(0,-3))+'&nbsp;<span>'+esc(text.slice(-2))+'</span></p>';
}
function showKnown(t){
 panelTask=t;current=field.value;
 $('bk-crumb').textContent=I.names[t.source];taskHeader(t);
 const data={...t,options:Sections.taskOptions(t.id)};
 showGraph(data);$('bk-source').hidden=false;
 $('bk-source').innerHTML='<strong>'+esc(t.pdf.title)+'</strong>'+btn('data-original="'+t.id+'"','Открыть здесь');
 const lines=t.steps.map((s,i)=>'<section class="bk-step"><b>'+(i+1)+'</b><div>'+(t.theory&&(i===0||i===t.theory)?'<h3>'+(i===0?'Теория':'Течение')+'</h3>':'')+'<p>'+Hydro.rich(s)+'</p>'+aside(t.id,i)+'</div></section>').join('');
 const test=({B:'tickets/test-b'+t.number,Q:'colloquium/test-colloquium/control-question-'+(t.number-1),K:'control/test-kr1/control-question-'+(t.number-1),L:'control/test-kr2/control-question-'+(t.number-1)})[t.source];
 $('bk-steps').innerHTML='<div class="bk-statement">'+Hydro.rich(t.question)+'</div>'+lines+'<div class="bk-answer"><h3>'+(t.theory?'Смысл примера':'Ответ')+'</h3><p>'+Hydro.rich(t.answer)+'</p></div>'+btn('data-lab="'+t.id+'"','Задача на карте','bk-secondary')+(test?' <a class="bk-secondary" href="control.html?v=ink1#'+test+'">Самопроверка</a>':'');
 const experience=({'T14.17':'carnot','T15.1':'carnot/entropy','T14.21':'heating/21','T14.22':'heating','T14.23':'heating/23'})[t.id];
 if(experience)$('bk-steps').insertAdjacentHTML('afterbegin','<a class="book-jump" href="#'+experience+'">Открыть опыт · '+(experience.startsWith('carnot')?'Цикл Карно':'Нагрев между пластинами')+' ↗</a>');
 if(t.source==='T'&&Eglit.byId.has(t.number))$('bk-steps').insertAdjacentHTML('afterbegin','<a class="book-jump" href="#bank/eglit/'+t.number+'">Условие и ответ из задачника Эглит ↗</a>');
 const steps=$('bk-steps'),answerBlock=steps.querySelector('.bk-answer');
 if(t.analysis?.length){
  const extra=document.createElement('details');extra.className='st-more';
  extra.innerHTML='<summary>Свойства течения</summary>'+t.analysis.map(s=>'<p>'+Hydro.rich(s)+'</p>').join('');
  answerBlock.before(extra)
 }
 const topic=Hydro.topics[t.tags[0]]?.formula;
 if(topic&&![...steps.querySelectorAll('annotation')].some(a=>SolutionTransfer.substantive(a.textContent))){
  const ref=document.createElement('div');ref.className='st-related';
  ref.innerHTML='Формула по теме'+math(topic);answerBlock.after(ref)
 }
 transferActions({kind:'bank',id:t.id,name:Hydro.taskTitle(t)});
 showSimilar(t.question,t,t);
}
function transferActions(source){
 const sections=[...$('bk-steps').children].map(el=>[
  el.matches('.bk-statement')?'question':el.matches('.bk-answer')?'answer':
  el.matches('.st-more')?'extra':el.matches('.st-related')?'topic':'step',el
 ]);
 SolutionTransfer.bind($('bk-head'),sections,source)
}
function presented(data,input){
 header('Решение',data.title);showGraph(data);
 const steps=data.steps.at(-1)?.title==='Ответ'?data.steps.slice(0,-1):data.steps;
 $('bk-steps').innerHTML=steps.map(stepHtml).join('')+
  '<div class="bk-answer"><h3>Ответ</h3>'+(data.answerTex?'<div class="bk-math">'+math(data.answerTex)+'</div>':'')+(!data.answerTex&&data.answer?'<p>'+esc(data.answer)+'</p>':'')+'</div>';
 transferActions({kind:'calc',input,name:data.title});
 showSimilar(field.value,data)
}
function analyze(save=true,origin=null){
 const text=field.value.trim();
 if(!text&&!region.value.trim()){note('Для разбора нужно условие. Подойдет текст, формула или снимок.');field.focus();return}
 resetAsync();clearOutput();
 const existing=!manual&&(panelTask&&current===text?panelTask:I.match(text).exact);
 if(existing){
  if(existing.ref){loadPage(existing);return}
  if(!region.value&&field.value.trim()!==existing.question&&/^[а-я\u0451dm.\d№ :]+$/i.test(text)&&photo.hidden)setText(existing.question);
  preview();showKnown(existing);land(origin);return
 }
 const refs=I.refs(text);
 if(!manual&&refs.length&&/^(?:(?:задача|№)\s*)?\d+\.?$/i.test(text)){
  header('','Под этим номером есть несколько задач');
  $('bk-steps').innerHTML=refs.map(row).join('');land();return
 }
 const input={text:text||region.value,region:region.value.trim(),density:density.value.trim(),mode:order.value,explicit:manual};
 const token=revision;
 const finish=(data,error)=>{
  if(token!==revision)return;
  resetAsync();
  const match=I.match(text,data);
  if(save&&(!match.exact||manual)){
   const keep=$('bk-keep');
   if(!match.similar.length||lastId||loaded.some(t=>asKey(t)===asKey(input)))remember(input,!!data);
   else{
    keep.hidden=false;keep.onclick=()=>{remember(input,!!data);keep.hidden=true};
   }
  }
  if(data)presented(data,input);
  else{
   header('','О записи задачи');
   $('bk-steps').innerHTML='<p>'+esc(error||'Для такой задачи пока нет способа расчета.')+'</p>';
   if(refs.length)$('bk-steps').innerHTML+='<h3>Возможные совпадения</h3>'+refs.map(row).join('');
   showSimilar(text,null)
  }
  land(origin)
 };
 $('bk-solve').disabled=true;header('','Вычисляем…');
 try{
  worker=new Worker('bank-worker.js?v=dew1');
  worker.onmessage=e=>finish(e.data.data,e.data.error);
  worker.onerror=()=>finish(null,'Модуль вычислений не загрузился. Иногда помогает обновление страницы.');
  workerTimer=setTimeout(()=>finish(null,'Расчет занял больше 25 секунд и остановился. Иногда помогает разбиение области на части.'),25000);
  worker.postMessage(input)
 }catch{finish(null,'Для вычислений нужен браузер с поддержкой Web Workers.')}
}
function land(origin=null){
 result.scrollTop=0;
 if(origin){SolutionTransfer.reveal(result,origin);return}
 if(innerWidth<801)result.scrollIntoView({block:'start',behavior:'smooth'})
}

// A photo, or a page from the private book, is cropped locally before OCR.
const photo=$('bk-photo'),frame=$('crop-frame'),canvas=$('bk-scan'),progress=$('ocr-progress'),status=$('ocr-note');
const manuals={},pdfs={};
let selected,origin,pageTask,bookFile,bookSelection;
function frameBounds(bounds){
 selected=bounds;
 frame.hidden=false;
 ['left','top','width','height'].forEach((k,i)=>frame.style[k]=bounds[i]*100+'%');
}
function focusPage(sheet,box){
 const whole=$('bk-whole');
 let zoom=!!box;
 whole.hidden=!box;
 const draw=()=>{
  displayImage(sheet);
  if(!box)return;
  whole.textContent=zoom?'Вся страница':'К задаче';
  $('bk-tip').textContent='';
  if(zoom){
   const [,left,top,w,h]=box;
   const dx=Math.max(0,Math.floor(sheet.width*left)),dy=Math.max(0,Math.floor(sheet.height*top));
   canvas.width=Math.min(sheet.width-dx,Math.ceil(sheet.width*w));
   canvas.height=Math.min(sheet.height-dy,Math.ceil(sheet.height*h));
   canvas.getContext('2d').drawImage(sheet,-dx,-dy);
   bookSelection=pageTask;
   $('read-crop').textContent='Распознать задачу';
   status.textContent='Если условие вышло за рамку, границы можно изменить на полной странице.';
  }else{
   frameBounds(box.slice(1));$('read-crop').textContent='Распознать фрагмент';
   status.textContent='Фрагмент можно обвести мышью или пальцем.';
  }
 };
 whole.onclick=()=>{zoom=!zoom;draw()};draw()
}
function point(e){
 const r=canvas.getBoundingClientRect();
 return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))]
}
function clearCrop(){frame.hidden=true;origin=selected=null;$('read-crop').textContent='Распознать'}
canvas.onpointerdown=e=>{
 if(e.button!==0)return;
 canvas.setPointerCapture(e.pointerId);clearCrop();origin=point(e)
};
canvas.onpointermove=e=>{
 if(!origin)return;
 const [x,y]=point(e),[a,b]=origin;
 selected=[Math.min(x,a),Math.min(y,b),Math.abs(a-x),Math.abs(b-y)];
 frame.hidden=false;
 ['left','top','width','height'].forEach((k,i)=>frame.style[k]=selected[i]*100+'%')
};
canvas.onpointerup=canvas.onpointercancel=()=>{
 origin=null;
 if(!selected||selected[2]<.025||selected[3]<.01)clearCrop();
 else $('read-crop').textContent='Распознать фрагмент'
};
function displayImage(src){
 canvas.width=src.width;canvas.height=src.height;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(src,0,0);
 clearCrop();bookSelection=null;$('bk-crop').hidden=false
}
async function recognize(){
 resetAsync();
 const token=revision;ocr=new AbortController();
 const [left,top,w,h]=selected||[0,0,1,1];
 progress.hidden=false;progress.value=0;$('read-crop').disabled=true;$('bk-whole').disabled=true;$('bk-solve').disabled=true;
 status.textContent='Читаем условие…';
 try{
  const copy=document.createElement('canvas');copy.width=Math.round(canvas.width*w);copy.height=Math.round(canvas.height*h);
  copy.getContext('2d').drawImage(canvas,-Math.round(left*canvas.width),-Math.round(top*canvas.height));
  const blob=await new Promise(r=>copy.toBlob(r));
  if(token!==revision)return;
  const str=await PhotoOCR.read(blob,(p,s)=>{if(token===revision){progress.value=p;status.textContent=s}},ocr.signal);
  if(token!==revision)return;
  clearOutput();panelTask=null;current=null;setText(str.slice(0,3500));preview();
  status.textContent='Со снимком стоит сверить знаки, степени и пределы интегрирования.';
  const source=!selected&&bookSelection;
  const refs=source?[I.get(source.id)]:I.refs(str);
  const found=I.match(str);
  if(!source&&found.exact&&!refs.some(t=>t.id===found.exact.id))refs.unshift(found.exact);
  if(source&&!refs[0].ref&&String(I.number(str))===String(source.number)){
   panelTask=refs[0];current=field.value.trim();
   status.textContent='Для этой задачи уже есть разбор. В записи можно изменить исходные данные.';
  }
  header('','Условие со снимка');
  $('bk-steps').innerHTML='<p class="bk-transcript">'+esc(str)+'</p>'+
   (refs.length?'<h3>Возможные совпадения</h3>'+refs.map(row).join(''):'')+
   '<p>Текст можно поправить прямо в поле условия.</p>';
  field.focus({preventScroll:true});field.scrollIntoView({block:'center',behavior:'smooth'})
 }catch(e){if(token===revision)status.textContent=e.message}
 finally{if(token===revision){progress.hidden=true;$('bk-whole').disabled=false;$('read-crop').disabled=false;$('bk-solve').disabled=false;ocr=null}}
}
async function startPhoto(file){
 if(!file)return;
 detail();const token=revision;
 photo.hidden=false;$('photo-title').textContent='Снимок';$('bk-crop').hidden=true;
 status.textContent='Подготовка снимка…';$('read-crop').disabled=true;
 try{
  if(file.size>35*1024*1024)throw Error('Для снимка доступно до 35 МБ.');
  const pic=await createImageBitmap(file);
  if(token!==revision){pic.close();return}
  const ratio=Math.min(1,3200/Math.max(pic.width,pic.height));
  const tmp=document.createElement('canvas');tmp.width=pic.width*ratio;tmp.height=pic.height*ratio;
  tmp.getContext('2d').drawImage(pic,0,0,tmp.width,tmp.height);pic.close();displayImage(tmp);await recognize()
 }catch(e){status.textContent='Не получилось открыть изображение. Подойдет снимок JPG, PNG или WebP до 35 МБ.'}
}
function pickPDF(code){bookFile=code;$('load-textbook').click()}
async function loadPage(t,page){
 const box=null;
 page=page??t.pdf.page;
 detail();pageTask=t;book=t.source;pdfPage=page;
 const token=revision,code=book,url=t.pdf.url;
 $('bk-crumb').textContent=I.names[t.source];
 taskHeader(t);showSimilar(t.title,t,t);
 $('bk-source').hidden=false;
 $('bk-source').innerHTML='<strong>'+esc(t.pdf.title)+'</strong>'+btn('data-filter="'+code+'"','К разделу');
 const known=I.get(t.id);
 $('bk-steps').innerHTML=(known&&!known.ref?btn('data-item="'+known.id+'"','К разбору','bk-primary'):'')+
  (box?.[0]===page?'<p>Если часть условия осталась за рамкой, на полной странице можно обвести задачу целиком.</p>':
  '<p>На странице можно обвести условие одной задачи. Иногда первые строки общие для нескольких задач — их тоже стоит включить в рамку.</p>');
 photo.hidden=false;$('bk-crop').hidden=true;$('bk-pages').hidden=false;
 $('bk-pages').replaceChildren();$('photo-title').textContent='Страница '+page;
 status.textContent='Открываем страницу…';$('read-crop').disabled=true;
 try{
  const reader=await import('./reader/pdf.js');
  reader.GlobalWorkerOptions.workerSrc=new URL('./reader/pdf.worker.js',document.baseURI).href;
  if(!pdfs[url]){
   const cfg=manuals[url]?{data:new Uint8Array(await manuals[url].arrayBuffer())}:{url};
   pdfs[url]=reader.getDocument({...cfg,isEvalSupported:false,disableAutoFetch:true,disableStream:true}).promise;
  }
  const doc=await pdfs[url];
  if(token!==revision)return;
  const p=Math.max(1,Math.min(doc.numPages,page));pdfPage=p;
  const sheet=await doc.getPage(p);
  const vp=sheet.getViewport({scale:1760/sheet.getViewport({scale:1}).width});
  const target=document.createElement('canvas');target.width=Math.ceil(vp.width);target.height=Math.ceil(vp.height);
  await sheet.render({canvasContext:target.getContext('2d'),viewport:vp}).promise;
  if(token!==revision)return;
  $('photo-title').textContent=I.names[code]+' · PDF';
  $('bk-pages').innerHTML=btn('data-jump="-1" aria-label="Предыдущая страница" '+(p<=1?'disabled':''),'‹')+'<input aria-label="Страница PDF" id="page-number" type="number" min="1" max="'+doc.numPages+'" value="'+p+'"> / '+doc.numPages+btn('data-jump="1" aria-label="Следующая страница" '+(p>=doc.numPages?'disabled':''),'›')+(manuals[url]?'':'<a href="'+url+'#page='+p+'" target="_blank" rel="noopener">Открыть PDF</a>');
  $('page-number').onchange=e=>loadPage(t,Number(e.target.value)||p);
  $('read-crop').disabled=false;status.textContent=I.books[code].approx?'Номер страницы примерный. Условие может быть на соседней странице.':'';
  focusPage(target,box?.[0]===p?box:null);

  sheet.cleanup()
 }catch(err){
  if(token!==revision)return;
  delete pdfs[url];status.textContent='Страница не открылась. Можно открыть PDF в отдельной вкладке или выбрать свою копию.';
  $('bk-pages').innerHTML=btn('data-local="'+code+'"','Выбрать PDF')+(manuals[url]?'':'<a href="'+url+'#page='+page+'" target="_blank" rel="noopener">Открыть PDF</a>')
 }
}
$('read-crop').onclick=recognize;
$('photo-close').onclick=()=>{resetAsync();photo.hidden=true;canvas.width=canvas.height=1;field.focus()};
$('scan-file').onchange=e=>{startPhoto(e.target.files[0]);e.target.value=''};
$('load-textbook').onchange=e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 const t=pageTask?.source===bookFile?pageTask:I.reference(bookFile,1);
 if(!t)return;
 manuals[t.pdf.url]=f;delete pdfs[t.pdf.url];
 loadPage(t)
};
$('camera-search').onclick=$('bench-scan').onclick=()=>open('photo');
$('bk-upload').onclick=()=>$('scan-file').click();
document.addEventListener('paste',e=>{
 const f=[...e.clipboardData.files].find(f=>f.type.startsWith('image/'));
 if(f&&!document.querySelector('dialog[open]')){e.preventDefault();startPhoto(f)}
});
for(const area of [$('finder'),$('bank')]){
 area.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()});
 area.addEventListener('drop',e=>{
  if(!e.dataTransfer.files.length)return;
  e.preventDefault();startPhoto(e.dataTransfer.files[0])
 })
}
$('bank-mode').onclick=()=>catalog();$('bank-home').onclick=()=>{if(!$('eg-book').hidden)location.hash=Eglit.back();else catalog('ready')};
$('bk-list').addEventListener('click',()=>Eglit.remember(),true);
$('bk-find').oninput=()=>{limit=35;group=null;renderList()};
$('bk-solve').onclick=()=>analyze();
$('bk-to-plot').onclick=()=>{
 if(!answer)return;
 const v=panels.selected()||answer;
 leave();Lab.openEditor();GraphEditor.load(v.expressions,v.range||3.2,v.title,v.options||{});
 $('return-solution').hidden=false
};
const ret=document.createElement('button');ret.id='return-solution';ret.textContent='К разбору';ret.hidden=true;
$('node-title').after(ret);
ret.onclick=()=>{ret.hidden=true;enter();land();viewer.draw()};
document.addEventListener('click',e=>{if(!e.target.closest('#bk-to-plot,#return-solution')&&e.target.closest('.modes,#close-bench,#brand,#choices,#bank'))ret.hidden=true},true);
function invalidate(){
 resetAsync();panelTask=null;current=null;
 clearOutput();
 if(!panelTask&&photo.hidden)$('bk-source').hidden=true;
 if(!manual){const r=BankCalc.read(field.value);region.value=r.region;density.value=r.density;order.value=r.mode||''}
 intro()
}
field.oninput=()=>{manual=false;invalidate();preview();if(region.value&&!/поток|циркуляц/i.test(field.value))$('bk-config').open=true};
for(const el of [region,density,order])el.oninput=()=>{manual=true;invalidate()};
field.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();analyze()}};
$('bank').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if('demo'in d){
  b.disabled=true;
  fetch('./ocr/flow-example.png').then(r=>r.blob()).then(startPhoto).catch(()=>note('Не удалось открыть пример.')).finally(()=>b.disabled=false)
 }
 else if('photo'in d){if($('bk-detail').hidden||$('bk-upload').hidden)open('photo');else $('scan-file').click()}
 else if('new'in d)open('new');
 else if(d.filter==='eglit'&&source!=='eglit'){location.hash='bank/eglit'}
 else if(d.filter)catalog(d.filter);
 else if(d.item)open(d.item);
 else if(d.original)loadPage(I.get(d.original));
 else if(d.group){const g=I.allSections.find(s=>s.id===d.group);if(g)catalog(g.source,'',g)}
 else if('next'in d){limit+=45;renderList()}
 else if(d.lab){leave();Lab.openProblem(d.lab)}
 else if(d.jump)loadPage(pageTask,pdfPage+Number(d.jump));
 else if(d.local)pickPDF(d.local);
 else if(d.sample){detail(examples[+d.sample][1]);field.focus()}
 else if(d.symbol){
  const s=b.textContent;field.setRangeText(s,field.selectionStart,field.selectionEnd,'end');field.focus();field.oninput()
 }else if(d.delete){
  const removed=loaded.find(t=>t.id===d.delete);if(!removed)return;
  loaded=loaded.filter(t=>t!==removed);store();sources();renderList();
  const undo=document.createElement('button');undo.textContent='Вернуть удаленную задачу';undo.onclick=()=>{loaded.unshift(removed);store();catalog('mine')};
  $('bk-summary').replaceChildren(undo)
 }
};
$('export-bk').onclick=()=>{
 const a=document.createElement('a');a.download='hydromechanics-bank.json';
 a.href=URL.createObjectURL(new Blob([JSON.stringify({format:key,tasks:loaded},null,2)],{type:'application/json'}));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
};
$('import-bk').onclick=()=>$('import-notes').click();
$('import-notes').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 try{
  if(file.size>5e6)throw Error();
  const data=JSON.parse(await file.text());
  if(data.format!==key||!Array.isArray(data.tasks))throw Error();
  const used=new Set(loaded.map(asKey)),pending=[];
  for(const row of data.tasks){
   const rec=cleanRow(row);if(!rec.text||used.has(asKey(rec)))continue;
   used.add(asKey(rec));pending.push({...rec,id:uid()})
  }
  loaded.unshift(...pending);const ok=store();catalog('mine');
  $('bk-summary').textContent=ok?'Добавлено задач · '+pending.length:'Браузер не сохранил изменения. Задачи можно сохранить в файл.'
 }catch{$('bk-summary').textContent='Здесь подойдет файл JSON из раздела «Мои задачи» размером до 5 МБ.'}
};
function openSource(origin){
 if(origin.kind==='bank'&&!I.get(origin.id))return false;
 if(origin.kind==='calc'&&!origin.input?.text)return false;
 history.pushState(null,'','#bank');
 if(origin.kind==='bank'){
  open(origin.id);land(origin)
 }else{
  const input=cleanRow(origin.input);
  detail(input.text,input);analyze(false,origin)
 }
 return true
}
window.Bank={open,openSource,leave,suggestions};
function route(){
 const h=location.hash;
 if(h==='#bank'){catalog('ready');return}
 if(/^#bank\/eglit(?:[/?]|$)/.test(h)){
  const t=Eglit.byId.get(h.split('?')[0].split('/')[2]);
  if(!t){catalog('eglit');return}
  enter();resetAsync();Eglit.clear();source='eglit';Eglit.panel(t);return
 }
 leave()
}
window.addEventListener('hashchange',route);
if(location.hash.startsWith('#bank'))route();
})();
