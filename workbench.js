(()=>{
'use strict';
const $=id=>document.getElementById(id),bench=$('workbench'),body=document.body;
const rich=Hydro.rich;
const sorted=Problems.slice().sort((a,b)=>'PBQKLT'.indexOf(a.source)-'PBQKLT'.indexOf(b.source)||a.number.localeCompare(b.number,'ru',{numeric:true}));
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
let chosen,topic='',from='',pane='tasks',preview=GraphEditor.make([]);
const viewer=PlotView($('preview'),()=>preview,()=>{});
function topicItems(){
 // A link shows shared problems first and examples of either endpoint next.
 const rank=t=>(t.source==='P'&&t.tags[0]===topic)?-1:t.tags.includes(topic)?t.tags.indexOf(topic)+(from&&!t.tags.includes(from)?100:0):200+t.tags.indexOf(from);
 return sorted.filter(t=>t.tags.includes(topic)||(from&&t.tags.includes(from))).sort((a,b)=>rank(a)-rank(b))
}
function close(){
 if(bench.hidden)return;
 window.Sections?.pause();bench.hidden=true;topic=from='';chosen=null
}
function dismiss(){CourseAtlas.clear();close();if(location.hash.startsWith('#problem='))CourseViews.hash('atlas/sheet')}
function switchPane(name){
 pane=name;bench.dataset.pane=name;
 for(const button of $('bench-nav').children)button.setAttribute('aria-pressed',button.dataset.pane===name);
 $('task-guide').hidden=false;$('editor').hidden=true;
 if(chosen){window.Sections?.pause();problem()}
 window.SheetScreen?.show()
}
// The model belongs to the top-level workspace shared with the board.
// Browsing map objects and their problem previews never mutates it.
let parked=false;
function leaveStudio(){
 if(!body.classList.contains('studio'))return;
 Sections.pause();body.classList.remove('studio');
 $('lab-mode').setAttribute('aria-pressed',false);
 $('editor').hidden=true;$('task-guide').hidden=false;
 bench.setAttribute('aria-labelledby','node-title');
 bench.hidden=!parked;bench.dataset.pane=pane;parked=false;
 $('return-solution')?.setAttribute('hidden','')
}
function openEditor(){
 window.Bank?.leave();
 if(body.matches('.studio'))return;
 CourseViews.setMode(false);
 parked=!bench.hidden&&!!chosen;
 body.classList.remove('at-bench','sheet-moving');
 body.classList.add('studio');
 body.scrollTo({top:0,behavior:'instant'});
 bench.hidden=false;bench.dataset.pane='editor';
 bench.setAttribute('aria-labelledby','lab-mode');
 $('task-guide').hidden=true;$('editor').hidden=false;
 for(const b of document.querySelectorAll('.modes button'))b.setAttribute('aria-pressed',b.id==='lab-mode');
 CourseViews.hash('editor');GraphEditor.show()
}
$('studio-hide').onclick=()=>{$('editor').classList.add('studio-closed');$('studio-show').focus()};
$('studio-show').onclick=()=>{$('editor').classList.remove('studio-closed');$('studio-hide').focus()};
$('task-studio').onclick=()=>{if(chosen){openEditor();loadChosen()}};
function insert(key,point){
 let obj;try{obj=TablePlots(key);if(!obj.expressions)return}catch{return}
 if(body.classList.contains('board-on'))return FormulaBoard.insert(obj,point);
 openEditor();GraphEditor.insert(obj)
}
function openProblem(id){
 const t=Problems.find(t=>t.id===id);if(!t)return;
 window.courseSheet();CourseAtlas.open(t.tags[0]);CourseViews.hash('problem='+encodeURIComponent(t.id));
 chosen=t;list();problem();
 const listBox=$('choices'),selected=listBox.querySelector('[aria-pressed=true]');
 if(selected){
  const a=selected.getBoundingClientRect(),b=listBox.getBoundingClientRect();
  listBox.scrollTop+=a.top-b.top-6;listBox.scrollLeft+=a.left-b.left-6
 }
}
window.Lab={insert,openProblem,openEditor,leaveStudio};
window.addEventListener('show-node',e=>{
 topic=e.detail.id;from=e.detail.from||'';
 $('node-title').innerHTML=e.detail.html;bench.hidden=false;$('bench-nav').hidden=false;
 $('number').value='';$('collection').value='topic';
 $('collection').options[0].textContent='По теме · '+topicItems().length;
 chosen=topicItems()[0];list();switchPane('tasks')
});
window.addEventListener('clear-node',()=>{leaveStudio();close()});
$('lab-mode').onclick=openEditor;
for(const name of ['study-mode','brand','sheet-mode'])$(name).addEventListener('click',()=>{if(body.matches('.studio'))leaveStudio();else if(!bench.hidden&&!body.matches('.board-on'))dismiss()},true);
$('close-bench').onclick=dismiss;
$('bench-nav').onclick=e=>{if(e.target.dataset.pane)switchPane(e.target.dataset.pane)};
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||e.defaultPrevented||e.key!=='Escape'||bench.hidden||body.matches('.hb-open,.board-on,.studio,.studying,.bank-on')||!$('results').hidden||!$('extras-list').hidden)return;
 if(e.target.matches('input,textarea,select')){if(e.target.type!=='search')e.target.blur();return}
 e.preventDefault();if(document.body.scrollTop>0)window.SheetScreen.top();else dismiss()
},true);
const dropType='application/x-atlas-row';
bench.ondragover=e=>{if(e.dataTransfer.types.includes(dropType)){e.preventDefault();e.dataTransfer.dropEffect='copy';bench.classList.add('drop')}};
bench.ondragleave=e=>{if(!bench.contains(e.relatedTarget))bench.classList.remove('drop')};
bench.ondrop=e=>{
 bench.classList.remove('drop');
 const key=e.dataTransfer.getData(dropType);if(!key)return;
 e.preventDefault();if(body.classList.contains('hb-open'))document.querySelector('.hb-close').click();insert(key,{x:e.clientX,y:e.clientY})
};
// A single marginal illustration for a particular idea, independent of the
// number, position or text of the problems. Searches and mixed lists stay clear.
const motifs={
 internal:'cross',energy:'glints',heatflux:'tulips',dissipation:'glints',temperature:'tulips',heatbalance:'cross',
 concentration:'pixels',diffusion:'drift',mixture:'drift',species:'drift',fick:'stem',diffusivity:'drift',
 'free-stress':'dew','free-motion':'bubbles',compressibility:'bubbles',volchange:'bubbles',pascal:'bubbles',
 trajectory:'chain',particle:'chain',position:'chain',lagrange:'chain',
 relative:'twins',neighbours:'twins',addition:'twins',barycenter:'twins',
 translation:'row',uniform:'row',steady:'row','flow-translation':'row',
 'flow-source2d':'flare','flow-source3d':'flare',singular:'flare',power:'flare',
 eulerian:'stem',velocity:'stem',streamline:'type',noslip:'stem',
 continuum:'digits',density:'pixels','partial-density':'pixels',scalar:'digits',
 shear:'prism','flow-couette':'prism',strain:'prism',extension:'prism',
 convection:'breeze',material:'breeze','mix-speed':'breeze',exchange:'breeze',
 flux:'orchids',tube:'orchids',discharge:'orchids',massflow:'orchids',
 symmetry:'stitch',principal:'stitch',trace:'stitch',
 fourier:'roses',thermalbc:'dew','first-law':'roses',entropy:'roses'
};
function marginPrint(key){
 const slot=$('task-margin'),motif=motifs[key];
 if(!motif){slot.replaceChildren();return}
 const path='prints/'+motif+(motif==='drift'?'.jpg':'.webp');
 if(slot.firstElementChild?.getAttribute('src')===path)return;
 const print=document.createElement('ink-print');
 print.setAttribute('src',path);
 if(motif==='chain')print.setAttribute('ascii','');
 if(['velocity','massflow','relative','internal','flow-couette','fick','trajectory'].includes(key))print.dataset.ink='pink';
 if(['power','heatbalance','concentration','species','position','trace'].includes(key))print.dataset.ink='aqua';
 slot.replaceChildren(print)
}
function list(){
 const searchable=s=>Hydro.searchSymbols(s).toLowerCase().replace(/№\s*/g,'');
 const val=$('collection').value,q=searchable($('number').value.trim());
 const tasks=(val==='topic'?topicItems():sorted.filter(t=>val==='all'||t.source===val)).filter(t=>searchable(Hydro.sources[t.source]+' '+Hydro.label(t)+' '+Hydro.taskTitle(t)+' '+t.question).includes(q));
 marginPrint(val==='topic'&&tasks.length?topic:'');
 if(!tasks.includes(chosen))chosen=tasks[0];
 $('choices').innerHTML=tasks.map(t=>'<button data-task="'+t.id+'" aria-pressed="'+(t===chosen)+'"><strong>'+escape(Hydro.taskTitle(t))+'</strong></button>').join('')||'<div class="no-task">В этом источнике совпадений нет. Можно поискать по части названия.</div>';
 $('choices').scrollTop=0;$('choices').scrollLeft=0;
 $('problem-body').hidden=!chosen
}
$('collection').onchange=()=>{$('number').value='';list();problem()};
$('number').oninput=()=>{if($('collection').value==='topic')$('collection').value='all';list();problem()};
$('choices').onclick=e=>{
 const btn=e.target.closest('button');if(!btn)return;
 chosen=Problems.find(t=>t.id===btn.dataset.task);
 for(const b of $('choices').children)b.setAttribute('aria-pressed',b===btn);
 problem()
};
function loadChosen(){
 const t=chosen;
 GraphEditor.load(t.expressions,t.range,t.title,Sections.taskOptions(t.id));

}
function problem(){
 const t=chosen;if(!t)return;
 const expanded=pane==='pictures',node=Hydro.topics[t.tags.includes(topic)?topic:t.tags[0]];
 $('problem-body').scrollTop=0;$('plate').hidden=true;$('preview').hidden=false;
 const solution=t.steps.map((step,i)=>'<p><strong>'+(i+1)+'.</strong> '+rich(step)+'</p>').join('')+'<p><strong>Ответ</strong> '+rich(t.answer)+'</p>';
 const info=node?'<div class="node-explanation">'+rich(node.intro)+'</div>':'';
 const base=t.tags[0],tags=t.tags.length>1?t.tags:[base,...ATLAS.edges.filter(e=>e.a===base||e.b===base).map(e=>e.a===base?e.b:e.a).slice(0,1)];
 const src='<a class="source" href="'+t.pdf.href+'" target="_blank" rel="noopener noreferrer">'+escape(t.pdf.label)+'</a>';
 const study=t.analysis?'<details class="task-analysis"><summary>Свойства течения</summary>'+t.analysis.map(s=>'<p>'+rich(s)+'</p>').join('')+'</details>':'';
 $('prompt').innerHTML=src+'<h3>'+escape(Hydro.taskTitle(t))+'</h3>'+info+'<p>'+rich(t.question)+'</p>'+
 '<div class="problem-actions"><button id="build-task">Построить модель</button></div>'+
 '<p class="construction-note">'+escape(t.caption)+'</p>'+
 (expanded?'<div class="math-lines">'+t.expressions.map(x=>'<code>'+escape(x)+'</code>').join('')+'</div>':
 '<details><summary>Первая мысль</summary><p>'+rich(t.source==='P'?t.steps[0]:t.hint)+'</p></details>'+study+'<details class="task-solution"><summary>Разбор и ответ</summary>'+solution+'</details>')+
 (tags.length>1?'<button class="region-button" id="task-route">Показать путь на карте</button>':'');
 if($('task-route'))$('task-route').onclick=()=>{window.courseSheet();CourseAtlas.route(tags)};
 if(!$('preview').hidden){
  preview=GraphEditor.make(t.expressions,t.range);preview.dim=GraphEditor.get3d(preview)?3:2;
  preview.drawings=preview.rows.map(row=>({color:row.color,geo:LabMath.geometry(LabMath.compile(row.value),preview)}));viewer.draw()
 }
 const solve=document.createElement('button');
 solve.className='task-bank-button';solve.textContent='К разбору';
 solve.onclick=()=>window.Bank.open(t.id);
 $('build-task').after(solve);
 const prompt=$('prompt');
 SolutionTransfer.bind(prompt.querySelector('.problem-actions'),[
  ['question',prompt.querySelector(':scope > p')],
  ...Array.from(prompt.querySelectorAll('.task-solution > p:not(:last-child)'),p=>['step',p]),
  ['extra',prompt.querySelector('.task-analysis')],['answer',prompt.querySelector('.task-solution > p:last-child')]
 ],{kind:'bank',id:t.id,name:Hydro.taskTitle(t)},Hydro.topics[t.tags[0]]?.formula);
 $('build-task').onclick=()=>{openEditor();loadChosen()};
 const more=$('prompt').querySelectorAll('details');
 for(const d of more)d.ontoggle=()=>{
  if(!d.open)return;
  d.scrollIntoView({block:'nearest'})
 }
}

function openFromHash(){
const anchor=location.hash.slice(1);
if(/^plot=\d+:\d+:\d+$/.test(anchor))insert(anchor.slice(5));
if(anchor==='editor'||anchor==='sections'||anchor.startsWith('example=')){
 openEditor();
 if(anchor==='sections')Sections.example('sector');
 if(anchor.startsWith('example='))Sections.example(anchor.slice(8));
}
if(anchor.startsWith('problem='))try{openProblem(decodeURIComponent(anchor.slice(8)))}catch{}
}
window.addEventListener('hashchange',openFromHash);
openFromHash()
})();
