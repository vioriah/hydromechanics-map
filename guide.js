(()=>{
'use strict';
const $=id=>document.getElementById(id),{units,edges,recall,extras}=CourseGuide;
const byN=n=>units.find(u=>u.n===n), lecture=n=>Hydro.lectures.find(l=>l.number.split('–').includes(String(n)));
const group={3:'Кинематика',10:'Масса и вихри',14:'Силы и движение',22:'Энергия и тепло',26:'Итог'};
const label=n=>byN(n)?.short||Hydro.lectureName(lecture(n));
const nextProblem='Течение Куэтта у теплоизолированной стенки';
// The same lecture keeps its colour in all navigation lists, including filtered prerequisites.
const unitTone=n=>' style="--seq:var(--cycle-'+window.HydroTones.lecture(units.findIndex(u=>u.n===n))+')"';
const math=s=>katex.renderToString(s,{displayMode:true,strict:'ignore',throwOnError:true});
const r=Hydro.rich, icon=id=>'<svg class="ico" aria-hidden="true"><use href="#'+id+'"/></svg>';
const caret='<svg class="g-chevron" viewBox="0 0 20 20" width="19" height="19" aria-hidden="true"><path d="m5 8 5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const scroll=$('g-scroll'),body=$('g-body'),rail=$('syllabus'),menu=$('g-select');
const position={3:49,5:32,6:65,7:43,8:53,10:50,12:25,13:50,14:75,15:75,16:60,17:25,19:50,21:0,22:33,24:35,25:50,26:100};
const state={},passed=new Set(),key='hydro.course.quizzes.v1';
let current=3,view='read';
try{for(const n of JSON.parse(localStorage.getItem(key)||'[]'))if(byN(n))passed.add(n)}catch{}
for(const u of units)state[u.n]={step:1,all:false,answer:passed.has(u.n)?u.quiz.correct:null};
function syllabus(){
 let select='',buttons='';
 for(const u of units){
  const n=u.n;
  if(group[n]){
   buttons+='<div class="g-group">'+group[n]+'</div>';
   select+=(select?'</optgroup>':'')+'<optgroup label="'+group[n]+'">';
  }
  buttons+='<button data-unit="'+n+'"'+unitTone(n)+'><span aria-hidden="true"></span>'+u.short+'<i></i></button>';
  select+='<option value="'+n+'">'+u.short+'</option>';
 }
 rail.innerHTML=buttons;menu.innerHTML=select+'</optgroup>';
}
function progress(){
 const count=passed.size;
 $('g-progress').innerHTML='<progress aria-label="Решено" max="'+units.length+'" value="'+count+'"></progress> <span>Решено '+count+' из '+units.length+'</span>';
 $('g-count').textContent=count+' / '+units.length;
 rail.querySelectorAll('button').forEach(b=>{
  const n=+b.dataset.unit,done=passed.has(n);
  b.querySelector('i').textContent=done?'✓':'';
  b.title=(n===26?label(n):lecture(n).title)+(done?' · Самопроверка пройдена':'');
  b.setAttribute('aria-current',n===current?'step':'false');
 });
 menu.value=current;
 revealActive();
}
function revealActive(){
 if(!rail.clientHeight)return;
 const here=rail.querySelector('[aria-current=step]');
 if(!here)return;
 if(here.offsetTop<rail.scrollTop+8 || here.offsetTop+here.offsetHeight>rail.scrollTop+rail.clientHeight-8)rail.scrollTop=here.offsetTop-rail.clientHeight*.35;
}
// The same control folds the list on desktop and the compact selector on phones.
const fold=$('syllabus-toggle'),foldKey='hydro.course.hideTopics.v1';
function setTopics(open){
 rail.hidden=$('g-picker').hidden=!open;
 fold.setAttribute('aria-expanded',String(open));
 fold.title=(open?'Скрыть':'Показать')+' список тем';
 fold.setAttribute('aria-label',fold.title);
 if(open)revealActive();
}
function setupTopics(){
 let hidden=false;
 try{hidden=localStorage.getItem(foldKey)==='1'}catch{}
 setTopics(!hidden);
 fold.onclick=()=>{
  // Keep the current paragraph in view when the article reflows.
  const top=scroll.getBoundingClientRect().top;
  const anchor=scroll.scrollTop>8&&[...body.querySelectorAll('.g-head,.g-step h4,.g-text>p,.g-eq,.g-memory,.g-take,.g-topics,.g-quiz,.g-bridge,.g-network')]
   .find(el=>el.getClientRects().length&&el.getBoundingClientRect().bottom>top);
  const y=anchor&&anchor.getBoundingClientRect().top-top;
  setTopics(rail.hidden);
  if(anchor)scroll.scrollTop+=anchor.getBoundingClientRect().top-scroll.getBoundingClientRect().top-y;
  try{localStorage.setItem(foldKey,rail.hidden?'1':'0')}catch{}
 };
}
function switchView(next){
 view=next;CourseViews.setMode(true);
 fold.hidden=$('guide-shell').hidden=view==='lab';$('steps').hidden=$('lesson-scroll').hidden=view!=='lab';
 for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',view===b.dataset.view);
 $('capstone').setAttribute('aria-current',current===26&&view==='read'?'page':'false');
 progress();
}
function url(){
 const part=current===26?'couette':'lecture-'+current;
 return view==='links'?'connections-'+current:part+(state[current].step>1?'-'+state[current].step:'');
}
function mark(push){
 if(location.hash==='#'+url())return;
 if(push)history.pushState(null,'','#'+url());else CourseViews.hash(url());
}
const anchor=(n,p=0)=>'<a class="g-source" target="_blank" rel="noopener" href="'+lecture(n).url+(p?'#page='+p:'')+'">'+icon('doc')+(p?label(n):'Слайды PDF')+'</a>';
const data=(name,value,caption,cls='')=>'<button class="'+cls+'" data-'+name+'="'+value+'">'+caption+'</button>';
const incoming=n=>edges.filter(x=>x[1]===n);
const outgoing=n=>edges.filter(x=>x[0]===n);
function memory(n,j){
 const m=recall[n+'-'+j];if(!m)return '';
 const [old,i,title]=m,s=byN(old).steps[i-1];
 return '<details class="g-memory"><summary>'+caret+title+'</summary><div><strong>'+label(old)+' · '+r(s.name)+'</strong><p>'+r(s.why)+'</p><div class="g-eq">'+math(s.eq)+'</div><p>'+r(s.meaning)+'</p>'+data('revisit',old+'-'+i,'Перейти к выводу','g-link')+'</div></details>';
}
function details(n,j){
 return (extras[n+'-'+j]||[]).map(note=>{
  const t=Hydro.topics[note.key],l=Hydro.lectureFor(t.page);
  return '<details class="g-memory g-extra"><summary>'+caret+note.q+'</summary><div><strong>'+t.title+'</strong><p>'+r(note.why)+'</p><div class="g-eq">'+math(note.eq)+'</div><p>'+r(note.meaning)+'</p>'+
  '<div class="g-actions">'+anchor(parseInt(l.number),t.page-l.page+1)+data('topic',note.key,icon('map')+'На карте','g-source')+'</div></div></details>';
 }).join('');
}
function step(u,s,j){
 const n=s.n||u.n,t=Hydro.topics[s.key],p=s.p||t.page-lecture(n).page+1;
 return '<section class="g-step" id="g-s'+j+'"><h4><button data-stepno="'+j+'" aria-controls="g-text'+j+'"><span>'+String(j).padStart(2,'0')+'</span>'+r(s.name)+caret+'</button></h4>'+
 '<div id="g-text'+j+'" class="g-text"><p>'+r(s.why)+'</p><div class="g-eq">'+math(s.eq)+'</div><p>'+r(s.meaning)+'</p>'+memory(u.n,j)+details(u.n,j)+
 '<div class="g-actions">'+anchor(n,p)+data('topic',s.key,icon('map')+'На карте','g-source')+
 data('advance',j+1,j<u.steps.length?'Дальше':'К выводу','g-link')+'</div></div></section>';
}
function diagram(u){
 const deps=incoming(u.n).map(([n,,why])=>'<button data-read="'+n+'" title="'+why+'"'+unitTone(n)+'>'+label(n)+'</button>').join('');
 return '<aside class="g-model"><div class="g-illustration"><div class="g-visual"><svg class="drawing" id="g-art" viewBox="0 0 460 294" role="img" aria-label="'+u.short+'"></svg></div>'+
 '<div class="g-control"><div class="readout"><label for="g-input" id="g-name"></label><output for="g-input" id="g-value"></output></div><input type="range" min="0" max="100" id="g-input" value="'+position[u.n]+'"><div class="limits"><button data-set="0" id="g-min"></button><button data-set="100" id="g-max"></button></div></div>'+
 '<div class="g-caption">'+r(u.demo)+'</div></div>'+
 '<div class="g-under">'+data('experiment',u.experiment,'Другие опыты','g-link')+data('links',u.n,u.n===26?'Связи задачи':'Связи лекции','g-link')+'</div>'+
 (deps?'<div class="g-deps"><div>Что пригодится</div>'+deps+'</div>':'')+'</aside>';
}
function update(){
 const f=+$('g-input').value;position[current]=f;
 const [art,name,value,min,max]=guideFigure(current,f/100);
 $('g-art').innerHTML=art;$('g-name').textContent=name;$('g-value').textContent=value;$('g-min').textContent=min;$('g-max').textContent=max;
}
function quiz(u){
 const q=u.quiz;
 return '<section class="g-quiz" id="g-quiz"><h3>Проверьте себя</h3><p>'+r(q.q)+'</p><div class="g-choices">'+q.choices.map((c,i)=>data('answer',i,'<b>'+'АБВ'[i]+'</b><span>'+r(c)+'</span>')).join('')+'</div><div role="status" id="g-feedback"></div></section>';
}
function answer(i){
 const u=byN(current),q=u.quiz;
 state[current].answer=i;
 const correct=i===q.correct;
 if(correct){
  passed.add(current);progress();
  try{localStorage.setItem(key,JSON.stringify([...passed]))}catch{}
 }
 for(const b of body.querySelectorAll('[data-answer]')){
  const selected=+b.dataset.answer===i;
  b.className=selected?(correct?'right':'wrong'):'';
  b.setAttribute('aria-pressed',selected);
 }
 const msg=$('g-feedback');msg.className=correct?'right':'wrong';
 msg.innerHTML=i===null?'':'<svg class="quiz-cat" viewBox="0 0 24 20" aria-hidden="true"><use href="#kitten"/><use href="#'+(correct?'kitten-happy':'kitten-puzzled')+'"/></svg><strong>'+(correct?'Верно. ':'Проверьте ход мысли. ')+'</strong>'+r(q.explain)+(correct?'':' Попробуйте ещё раз.');
}
function topics(u){
 const list=Object.entries(Hydro.topics).filter(([id,t])=>u.n===26?u.steps.some(s=>s.key===id):t.lecture===lecture(u.n).number);
 return '<details class="g-topics"><summary>'+icon('map')+'Понятия на карте · '+list.length+caret+'</summary><div>'+list.map(([id,t])=>data('topic',id,r(t.title))).join('')+'</div></details>';
}
function footer(u){
 const next=units[units.indexOf(u)+1],prev=units[units.indexOf(u)-1];
 return '<div class="g-bridge"><div><strong>'+(next?'Переход к следующей теме':'Задача с другим условием')+'</strong><p>'+r(u.bridge)+'</p></div>'+
 '<div class="g-paging">'+(prev?data('read',prev.n,'← '+prev.short,'g-link'):'')+
 (next?data('read',next.n,next.short+' →','g-primary'):data('problem','T14.23',nextProblem+' →','g-primary'))+'</div></div>';
}
const flower='<button type="button" class="lily-art" data-lily-open aria-label="Оформление и фотография «Неоновая лилия»" title="Неоновая лилия · Настроить оформление"><img src="neon-lily.webp" alt="Розовая лилия с бирюзовыми листьями" fetchpriority="high"><lily-print aria-hidden="true"></lily-print></button>';
function reading(u){
 body.innerHTML='<header class="g-head">'+flower+'<div class="g-meta"><span class="g-lecture"'+unitTone(u.n)+'>'+label(u.n)+'</span>'+(u.n===26?'':anchor(u.n))+'</div><h2>'+r(u.title)+'</h2><p>'+r(u.lead)+'</p></header>'+
 '<div class="g-main">'+diagram(u)+'<div class="g-reason"><div class="g-intro"><h3>Ход рассуждения</h3>'+data('expand',1,'Развернуть всё','g-link')+'</div>'+
 '<div id="g-steps">'+u.steps.map((s,i)=>step(u,s,i+1)).join('')+'</div>'+
 '<div class="g-take" id="g-take"><strong>Главный вывод</strong><p>'+r(u.take)+'</p></div>'+topics(u)+quiz(u)+'</div></div>'+footer(u);
 $('g-input').step=u.n===21?100:1;$('g-input').oninput=update;update();answer(state[current].answer);
 showSteps();
}
function scrollToEl(el,top=14){
 scroll.scrollTop+=el.getBoundingClientRect().top-scroll.getBoundingClientRect().top-top;
}
function showSteps(){
 const {step,all}=state[current];
 const expand=body.querySelector('[data-expand]');
 expand.textContent=all?'По шагам':'Развернуть всё';
 expand.setAttribute('aria-pressed',all);
 body.querySelectorAll('[data-stepno]').forEach(b=>{
  const j=+b.dataset.stepno,active=all||step===j;
  b.setAttribute('aria-expanded',active);$('g-text'+j).hidden=!active;
  $('g-s'+j).classList.toggle('is-open',active);
 });
}
function choose(j,move=false){
 const u=byN(current),s=state[current];
 if(j>u.steps.length){scrollToEl($('g-take'));body.querySelector('[data-answer]').focus({preventScroll:true});return}
 const target=$('g-s'+j),closing=!move&&!s.all&&s.step===j;
 if(!move&&s.all)s.all=false;
 s.step=closing?0:j;
 showSteps();mark(false);
 const y=target.getBoundingClientRect().top-scroll.getBoundingClientRect().top;
 if(!closing&&(move||y<0||y+target.offsetHeight>scroll.clientHeight))scrollToEl(target,16);
 if(move)target.querySelector('button').focus({preventScroll:true});
}
const core={
 3:String.raw`a_x=\partial_t u+u\,\partial_x u`,5:String.raw`D_{\mathbf n}T=\nabla T\cdot\mathbf n`,
 6:String.raw`v_x=my,\quad \omega_z=-m/2`,7:String.raw`\mathbf v_M=\mathbf v_O+\boldsymbol\Omega\times\mathbf r`,
 8:String.raw`E=\tfrac12(L+L^{\mathsf T})`,10:String.raw`\partial_t\rho+\nabla\cdot(\rho\mathbf v)=0`,
 12:String.raw`\mathbf j_k=-D\nabla c_k`,13:String.raw`\Gamma=\oint_C\mathbf v\cdot d\mathbf l`,
 14:String.raw`\mathbf a_c=2\boldsymbol\Omega\times\mathbf v_r`,15:String.raw`\mathbf F_c=-m\mathbf a_c`,
 16:String.raw`\mathbf M_O=\mathbf r\times\mathbf F`,17:String.raw`\mathbf p_n=\mathbf P\mathbf n`,
 19:String.raw`\mathbf P=2\mu\mathbf E-p\mathbf I`,21:String.raw`\mathbf v|_{\text{стенка}}=\mathbf U`,
 22:String.raw`\Phi=\mu(U/h)^2`,24:String.raw`dK+dU=\delta A_{\text{внеш}}+\delta Q`,
 25:String.raw`\rho C\frac{DT}{Dt}=\kappa\Delta T+\Phi`,26:String.raw`T_{\max}-T_0=\frac{\mu U^2}{8\kappa}`
};
function links(u){
 const condition={3:'Движение вдоль одной оси',6:'Простой сдвиг',19:'Несжимаемая жидкость',21:'Условие прилипания',22:'Простой сдвиг',25:'Несжимаемая жидкость'};
 const n=u.n,trail=units.map(v=>'<button data-links="'+v.n+'" title="'+v.short+'"'+unitTone(v.n)+' aria-current="'+(v.n===n?'step':'false')+'">'+v.short+'</button>').join('');
 const edge=(id,why)=>data('links',id,'<strong'+unitTone(id)+'>'+label(id)+'</strong><p>'+r(why)+'</p>','g-edge');
 const left=incoming(n).map(([a,,why])=>edge(a,why)).join('')||'<div class="g-origin"><strong>Наблюдение</strong><p>Отметим частицу воды. В разное время она занимает разные положения. Сравнивая координаты и время, получаем скорость.</p></div>';
 const right=outgoing(n).map(([,b,why])=>edge(b,why)).join('')||'<div class="g-origin"><strong>Следующий опыт</strong><p>'+r(u.bridge)+'</p>'+data('problem','T14.23',nextProblem+' →','g-link')+'</div>';
 body.innerHTML='<header class="g-head">'+flower+'<div class="g-meta"><span>Связи лекций</span></div><h2>'+u.short+'</h2><p>Выберите связанную тему, чтобы увидеть, на чём она основана и где понадобится дальше.</p></header>'+
 '<div class="g-trail" aria-label="Цепочка лекций">'+trail+'</div>'+
 '<div class="g-network"><section><h3>Что уже знаем</h3>'+left+'</section>'+
 '<section><h3>Что выводим</h3><div class="g-center"><span'+unitTone(n)+'>'+label(n)+'</span><strong>'+r(u.title)+'</strong><div class="g-eq">'+(condition[n]?'<small>'+condition[n]+'</small>':'')+math(core[n])+'</div><p>'+r(u.take)+'</p>'+data('read',n,'Разобрать по шагам','g-primary')+'</div></section>'+
 '<section><h3>Где применяем</h3>'+right+'</section></div>'+footer(u);
 const active=body.querySelector('.g-trail [aria-current=step]');
 active.parentElement.scrollLeft=active.offsetLeft-active.parentElement.clientWidth/2;
}
function open(n,mode='read',j=0,push=true){
 current=byN(n)?n:parseInt(lecture(n)?.number)||3;
 const u=byN(current),s=state[current];
 if(j>0&&j<=u.steps.length){s.step=j;s.all=false}
 switchView(mode);scroll.scrollTop=0;
 if(view==='links')links(u);else reading(u);
 if(push)mark(true);
 if(view==='read'&&s.step>1)scrollToEl($('g-s'+s.step),20);
 scroll.focus({preventScroll:true});
}
function change(v){
 if(v==='lab')return CourseViews.study();
 if(view!==v)open(current,v);
}
function init(){
 const h=location.hash.slice(1),index=CourseViews.ids.indexOf(h);
 if(h==='atlas'){window.courseSheet();return}
 if(index>=0){CourseViews.study(index);return}
 const m=h.match(/^(lecture-(\d+)|couette|connections(?:-(\d+))?)(?:-(\d+))?$/);
 if(m||!h){
  const n=m?.[1]==='couette'?26:Number(m?.[2]||m?.[3]||3);
  open(n,h.startsWith('connections')?'links':'read',+(m?.[4]||1),false);
 }else if(!body.children.length)open(3,'read',1,false);
}
window.Guide={open,experiments:()=>switchView('lab')};
$('study-mode').onclick=()=>{
 if(view==='lab')return CourseViews.study();
 switchView(view);if(!body.children.length)open(current,view,1,false);mark(false);
};
$('brand').onclick=()=>open(3,'read',1);
$('course-views').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='capstone')return open(26,'read',1);
 if(b.dataset.view)change(b.dataset.view);
};
rail.onclick=e=>{const b=e.target.closest('[data-unit]');if(b)open(+b.dataset.unit,view,1)};
menu.onchange=()=>open(+menu.value,view,1);
body.onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset,s=state[current];
 if(d.read)return open(+d.read,'read',1);
 if(d.links)return open(+d.links,'links');
 if(d.revisit){const [n,j]=d.revisit.split('-').map(Number);return open(n,'read',j)}
 if(d.problem)return Bank.open(d.problem);
 if(d.experiment)return CourseViews.experiment(d.experiment);
 if(d.topic){window.courseSheet();CourseAtlas.focus(Hydro.topics[d.topic].group);CourseAtlas.locate(d.topic);return}
 if(d.stepno)return choose(+d.stepno);
 if(d.advance)return choose(+d.advance,true);
 if(d.expand){s.all=!s.all;s.step=s.step||1;showSteps();mark(false);if(!s.all&&s.step>1)scrollToEl($('g-s'+s.step));return}
 if(d.answer!==undefined)return answer(+d.answer);
 if(d.set!==undefined){$('g-input').value=d.set;update()}
};
syllabus();setupTopics();window.addEventListener('hashchange',init);init();
})();
