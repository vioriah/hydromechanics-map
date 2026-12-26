// Exercise numbers are strings. In particular, 1.1 and 1.10 are different problems.
(()=>{
'use strict';
const {rows,sections}=EglitIndex;
const $=id=>document.getElementById(id);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const norm=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9]+/g,' ').trim();
const unit=new Map(CourseGuide.units.map(u=>[u.n,u.short]));
const node=k=>Hydro.topics[k].title;
const prefix='#bank/eglit';
const items=rows.map(([id,title,tags,lectures,q,a,hint,keys,refs],i)=>{
 const section=id.split('.')[0];
 const text=norm([title,sections[section],...tags.map(node),keys].join(' '));
 return {id,title,tags,lectures,q,a,hint,section,refs,text,i};
});
const byId=new Map(items.map(t=>[t.id,t]));
const more=[...window.EglitMotion,...window.EglitFlow,...(window.EglitExtra||[])];
const variants={'14.17':'carnot','14.31':'carnot/31','15.1':'carnot/entropy','14.21':'heating/21','14.22':'heating','14.23':'heating/23','21.8':'buoyancy','21.10':'vessel','24.3':'wave'};
const legacy=BookLab.list.map(([id,no,title,mount])=>({id,title,numbers:Object.keys(variants).filter(k=>variants[k].split('/')[0]===id),mount:(root,n)=>mount(root,variants[n].split('/')[1])}));
const labs=[...legacy,...more].sort((a,b)=>byId.get(a.numbers[0]).i-byId.get(b.numbers[0]).i);
const routes=['experiments','carnot/31',...more.flatMap(lab=>lab.numbers.map(n=>'lab/'+n))];
for(const lab of labs)for(const n of lab.numbers){
 const t=byId.get(n);
 t.route=variants[n]||'lab/'+n;t.lab=lab;t.text+=' '+norm(lab.title);
}
const lectureName=n=>unit.get(n);
const lectLink=n=>'<a href="#lecture-'+n+'">'+esc(lectureName(n))+'</a>';
const nodeLink=k=>'<a href="#atlas/node/'+k+'">'+esc(node(k))+'</a>';
const taskLink=t=>'<a href="'+prefix+'/'+t.id+'">№ '+t.id+' · '+esc(t.title)+'</a>';
const labLink=t=>'<a class="eg-try" href="#'+t.route+'">▷ Опыт<span> · '+esc(t.lab.title)+'</span></a>';
const count=(list,type,n)=>list.filter(t=>t[type].includes(n)).length;
function nodeButton(k){
 const total=count(items,'tags',k);
 return total?'<a class="read-small eg-jump" href="'+prefix+'?node='+k+'">Эглит · '+total+'</a>':'';
}
function lectureLink(n){
 const list=items.filter(t=>t.lectures.includes(n)),withLab=list.filter(t=>t.lab);
 return list.length?'<nav class="eg-related" aria-label="По теме лекции"><a href="'+prefix+'?lecture='+n+'">Задачи Эглит · '+list.length+' ↗</a>'+(withLab.length?'<a href="'+prefix+'?lecture='+n+'&lab=1">С опытом · '+withLab.length+'</a>':'')+'</nav>':'';
}
function matches(query){
 const term=query.trim().toLowerCase().replace(/^(?:э[гґ]лит[а]?\s*)?(?:задач[аиу]?\s*)?№?\s*/,'').replace(/(\d),(\d)/g,'$1.$2');
 if(!term)return items;
 const range=term.match(/^(\d+\.\d+)\s*[-—–]\s*(\d+\.\d+|\d+)$/);
 if(range){
  const i=byId.get(range[1])?.i,j=byId.get(range[2].includes('.')?range[2]:range[1].split('.')[0]+'.'+range[2])?.i;
  return i<=j?items.slice(i,j+1):[];
 }
 if(/^\d+\.\d+$/.test(term))return byId.has(term)?[byId.get(term)]:[];
 if(/^§?\s*\d+\.?$/.test(term))return items.filter(t=>t.section===term.replace(/\D/g,''));
 const key=norm(term),words=key.split(' ');
 return items.filter(t=>words.every(w=>t.text.includes(w))).sort((a,b)=>Number(norm(b.title).includes(key))-Number(norm(a.title).includes(key))||a.i-b.i);
}
let filter=new URLSearchParams(),max=40,last='',offset=0;
const anchor=()=>prefix+(filter.size?'?'+filter:'');
const flower=i=>'<svg class="bk-flower" aria-hidden="true"><use href="#bloom-'+(i%8)+'"/></svg>';
function row(t){
 return '<div class="eg-row"><a href="'+prefix+'/'+t.id+'">'+flower(+t.section)+'<span class="eg-id">'+t.id+'</span><span>'+esc(t.title)+'</span></a>'+(t.lab?'<a class="eg-mini" href="#'+t.route+'">▷ Опыт</a>':'')+'</div>';
}
function quick(term){
 if(!term.trim())return '<div class="eg-related"><a href="'+prefix+'">Эглит · '+items.length+' задач</a><a href="#experiments">Опыты по задачнику · '+labs.length+'</a></div>';
 const found=matches(term);
 if(!found.length)return '';
 return '<div class="eg-related"><a href="'+prefix+'?q='+encodeURIComponent(term)+'">Эглит · '+found.length+' ↗</a></div>'+found.slice(0,4).map(row).join('');
}
function select(key,title,options){
 return '<label>'+title+'<select data-eg-filter="'+key+'"><option value="">Все</option>'+options.map(([v,label])=>'<option value="'+v+'"'+(filter.get(key)===String(v)?' selected':'')+'>'+esc(label)+'</option>').join('')+'</select></label>';
}
const nodes=[...new Set(items.flatMap(t=>t.tags))].map(k=>[k,node(k)]).sort((a,b)=>a[1].localeCompare(b[1],'ru'));
function mountList(){
 const args=location.hash.split('?')[1]||'';
 filter=new URLSearchParams(args);
 if(last!==anchor()){max=40;offset=0}
 $('bk-find').value=filter.get('q')||'';
 $('bk-find').placeholder='Номер, диапазон или тема · 14.17, 14.21–23, энтропия';
 $('bk-files').hidden=true;
 $('bk-summary').innerHTML='<div class="eg-filters">'+select('s','Параграф',Object.entries(sections).map(([s,title])=>[s,'§ '+s+' · '+title]))+select('lecture','Лекция',[...unit])+select('node','Узел карты',nodes)+'<button type="button" data-labs aria-pressed="'+filter.has('lab')+'">▷ С опытом</button></div><div id="eg-count" aria-live="polite"></div>';
 $('bk-summary').onchange=e=>{const k=e.target.dataset.egFilter;if(k)set(k,e.target.value)};
 $('bk-summary').onclick=e=>{
  if(e.target.hasAttribute('data-labs')){
   set('lab',filter.has('lab')?'':'1');e.target.setAttribute('aria-pressed',filter.has('lab'));
  }
  if(e.target.hasAttribute('data-clear')){max=40;offset=0;location.hash=prefix}
 };
 results();$('bank-content').scrollTop=offset;
}
function set(k,v){
 if(v)filter.set(k,v);else filter.delete(k);
 max=40;offset=0;
 history.replaceState(null,'',anchor());results();
}
function results(){
 const found=matches(filter.get('q')||'').filter(t=>(!filter.has('node')||t.tags.includes(filter.get('node')))&&(!filter.has('lecture')||t.lectures.includes(+filter.get('lecture')))&&(!filter.has('s')||t.section===filter.get('s'))&&(!filter.has('lab')||t.lab));
 $('eg-count').innerHTML='<span>Эглит · '+found.length+' из '+items.length+'</span>'+(filter.size?'<button data-clear>Сбросить</button>':'')+'<a href="#experiments">Все опыты ↗</a>';
 let prev='';
 $('bk-list').innerHTML=found.slice(0,max).map(t=>{
  const heading=t.section===prev?'':'<h3 class="eg-section">§ '+t.section+' · '+esc(sections[t.section])+'</h3>';
  prev=t.section;return heading+row(t);
 }).join('')+(found.length>max?'<button class="bk-secondary" id="eg-more">Показать ещё</button>':!found.length?'<p>Совпадений нет. Проверьте номер или сбросьте фильтры.</p>':'');
 if($('eg-more'))$('eg-more').onclick=()=>{max+=60;results()};
 last=anchor();
}
function remember(){
 if($('eg-count')&&!$('bk-catalog').hidden)offset=$('bank-content').scrollTop;
}
function clear(){
 $('eg-book').hidden=true;$('eg-book').replaceChildren();
 $('bk-summary').onchange=$('bk-summary').onclick=null;
 $('bk-find').placeholder='Название, тема или условие';
}
// One local PDF per 16 leaves. The original page is also available if the
// figure belongs to a neighbouring exercise or extends into a page margin.
const books=new Map();
function file(vol,page){
 const start=vol===1?15:6,first=start+16*Math.floor((page-start)/16);
 return {url:'eglit-t'+vol+'-'+String(first).padStart(3,'0')+'.pdf',page:page-first+1};
}
async function render(host,vol,p,top,bottom){
 const {url,page}=file(vol,p);
 const pdf=await import('./reader/pdf.js');
 pdf.GlobalWorkerOptions.workerSrc=new URL('./reader/pdf.worker.js',document.baseURI).href;
 if(!host.isConnected)return;
 if(!books.has(url)){
  const pending=pdf.getDocument({url,isEvalSupported:false}).promise;
  books.set(url,pending);
  pending.catch(()=>{if(books.get(url)===pending)books.delete(url)});
  if(books.size>5){
   const oldest=books.keys().next().value;
   const expired=books.get(oldest);books.delete(oldest);
   expired.then(doc=>doc.destroy()).catch(()=>{});
  }
 }
 const cached=books.get(url);books.delete(url);books.set(url,cached);
 const pdfPage=await (await cached).getPage(page);
 if(!host.isConnected)return;
 const vp=pdfPage.getViewport({scale:1700/pdfPage.getViewport({scale:1}).width});
 const canvas=document.createElement('canvas');
 canvas.width=Math.round(vp.width);canvas.height=Math.ceil((bottom-top)*vp.height);
 const context=canvas.getContext('2d');
 await pdfPage.render({canvasContext:context,viewport:vp,transform:[1,0,0,1,0,-top*vp.height]}).promise;
 if(!host.isConnected)return;
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Эглит, том '+vol+', страница '+p);
 host.replaceChildren(canvas);
}
function reader(root,vol,coord){
 const [first,y,last,z]=coord,min=vol===1?15:6,max=vol===1?382:386;
 let full=false,page=first,zoom=1;
 const pages=first===last?first:first+'–'+last;
 function paint(){
  const start=full?page:first,end=full?page:last;
  root.innerHTML='<div class="eg-controls"><span>Том '+(vol===1?'I':'II')+' · с. '+(full?page:pages)+'</span>'+
    '<button data-full>'+ (full?'К фрагменту':'Вся страница')+'</button>'+
    (full?'<button data-page="-1" aria-label="Предыдущая страница" '+(page<=min?'disabled':'')+'>←</button><button data-page="1" aria-label="Следующая страница" '+(page>=max?'disabled':'')+'>→</button>':'')+
    '<button data-zoom aria-label="Изменить масштаб">'+Math.round(zoom*100)+'%</button><button data-paper>Инверсия</button></div><div class="eg-viewport"><div class="eg-sheets"></div></div>';
  const target=root.querySelector('.eg-sheets');
  target.style.width=zoom*100+'%';
  for(let p=start;p<=end;p++){
   const host=document.createElement('div');host.className='eg-fragment';host.textContent='Загрузка страницы '+p+'…';target.append(host);
   const top=full?0:p===first?Math.max(0,y-(vol===1 && p===255 ? .001 : .004)):.069;
   const bottom=full?1:p===last?Math.min(1,z+.002):.971;
   render(host,vol,p,top,bottom).catch(()=>{
    const ref=file(vol,p);
    host.innerHTML='<a target="_blank" rel="noopener" href="'+ref.url+'#page='+ref.page+'">Открыть страницу '+p+' в PDF ↗</a>';
   });
  }
  root.querySelector('[data-full]').onclick=()=>{full=!full;page=first;paint()};
  root.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{page+=+b.dataset.page;paint()});
  root.querySelector('[data-paper]').onclick=()=>root.classList.toggle('eg-invert');
  root.querySelector('[data-zoom]').onclick=e=>{zoom=zoom>=2.5?1:zoom+.5;target.style.width=zoom*100+'%';e.currentTarget.textContent=Math.round(zoom*100)+'%'};
 }
 paint();
}
const checks={
 '14.28':'Проверка по условию. Объём комнаты равен 20 × 20 × 3 = 1 200 м³. При 20 °C и 1 атм из m = pV/(RT) получаем около 1 445 кг. В ответе книги напечатано 144 кг.',
 '14.29':'Проверка по условию. Диаметр поршня 20 см, значит, радиус равен 0,10 м. При ходе 0,60 м и давлении 20 атм работа A = pπr²l ≈ 38,2 кДж. В ответе книги напечатано около 400 Дж.'
};
function panel(t){
 const root=$('eg-book');
 $('bk-catalog').hidden=$('bk-detail').hidden=true;root.hidden=false;
 $('bk-crumb').textContent='Эглит · '+t.id;
 const prev=items[t.i-1],next=items[t.i+1];
 const old=Problems.find(p=>p.source==='T'&&p.number===t.id);
 const related=t.refs.map(r=>byId.get(r)).filter(Boolean);
 const near=+t.section>=28||[17,19].includes(+t.section);
 root.innerHTML='<nav class="eg-turn"><a href="'+esc(last||prefix)+'">← К списку задач</a>'+
  (prev?'<a href="'+prefix+'/'+prev.id+'" aria-label="Предыдущая задача">‹ '+prev.id+'</a>':'')+
  (next?'<a href="'+prefix+'/'+next.id+'" aria-label="Следующая задача">'+next.id+' ›</a>':'')+'</nav>'+
  '<a class="eg-kicker" href="'+prefix+'?s='+t.section+'">Эглит · § '+t.section+' · '+esc(sections[t.section])+'</a>'+
  '<h2><span>'+t.id+'</span> '+esc(t.title)+'</h2>'+
  (t.lab?labLink(t):'')+'<div class="eg-scan" id="eg-question"></div>'+
  (related.length?'<nav class="eg-links"><span>Связанные условия</span>'+related.map(taskLink).join('')+'</nav>':'')+
  '<details id="eg-answer"><summary>'+(t.a?'Ответы и решения · том II':'Подсказка к задаче')+'</summary><div class="eg-scan"></div></details>'+
  (old?'<button class="bk-secondary" data-item="'+old.id+'">Пошаговый разбор на сайте ↗</button>':'')+
  '<nav class="eg-links"><span>'+(near?'Смежные лекции':'Лекции')+'</span>'+t.lectures.map(lectLink).join('')+'</nav>'+
  '<nav class="eg-links"><span>Узлы карты</span>'+t.tags.map(nodeLink).join('')+'</nav>'+
  '<p class="eg-credit">«Механика сплошных сред в задачах» · редактор — Маргарита Эрнестовна Эглит</p>';
 reader($('eg-question'),1,t.q);
 const details=$('eg-answer');
 details.ontoggle=()=>{
  if(!details.open)return;
  const body=details.querySelector('.eg-scan');
  if(body.childElementCount)return;
  if(t.a){
   reader(body,2,t.a);
   if(checks[t.id])body.insertAdjacentHTML('afterend','<p class="eg-check">'+esc(checks[t.id])+'</p>');
  }
  else body.innerHTML='<p>В томе II нет отдельного ответа. Подсказка составлена для сайта.</p><p>'+Hydro.rich(t.hint)+'</p>';
 };
 $('bank-content').scrollTop=0;
}
function experiment(root,route){
 const title='<div class="book-heading"><span>Эглит · '+labs.length+' опытов</span><h2>Механика сплошных сред</h2></div>';
 const all='<a href="'+prefix+'?lab=1">Задачи с опытом ↗</a>';
 if(route==='experiments'){
  let prev='';
  root.innerHTML='<nav class="book-nav"><a href="'+prefix+'">← К задачнику</a>'+all+'</nav>'+title+
    '<div class="eg-grid">'+labs.map(l=>{
      const n=l.numbers[0],s=parseInt(n),t=byId.get(n);
      const group=s<8?'Кинематика':s<14?'Масса, напряжения и импульс':s<17?'Энергия и энтропия':s<20?'Условия на разрывах':s<24?'Жидкость в покое и в движении':s<28?'Волны и газовая динамика':'Другие модели среды';
      const h=prev===group?'':'<h3>'+group+'</h3>';prev=group;
      return h+'<a href="#'+t.route+'"><span>'+flower(s)+' '+l.numbers.slice().sort((a,b)=>byId.get(a).i-byId.get(b).i).join(' · ')+'</span>'+esc(l.title)+'</a>';
    }).join('')+'</div>';
  return;
 }
 const t=items.find(t=>t.route===route),lab=t?.lab;
 if(!lab)return;
 const next=labs[(labs.indexOf(lab)+1)%labs.length],nextRoute=byId.get(next.numbers[0]).route;
 root.innerHTML='<nav class="book-nav"><a href="#experiments">← Все опыты · '+labs.length+'</a><a href="'+prefix+'/'+t.id+'">Условие и ответ · '+t.id+' ↗</a></nav>'+
   '<div class="book-heading"><span>Эглит · № '+t.id+'</span><h2>'+esc(lab.title)+'</h2></div>'+
   (lab.numbers.length>1?'<nav class="eg-numbers">К задаче '+lab.numbers.map(n=>'<a aria-current="'+(t.id===n?'page':'false')+'" href="#'+byId.get(n).route+'">'+n+'</a>').join('')+'</nav>':'')+
   '<div class="book-page"></div>'+
   '<nav class="eg-links"><span>Условия</span>'+lab.numbers.map(n=>taskLink(byId.get(n))).join('')+'</nav>'+
   '<nav class="eg-links"><span>По теме</span>'+t.lectures.map(lectLink).join('')+t.tags.map(nodeLink).join('')+'</nav>'+
   '<div class="book-end">'+(lab.id==='heating'?'<a href="#atlas/viscosity">Две ветви вязкости</a>':all)+'<a href="#'+nextRoute+'">'+esc(next.title)+' →</a></div>';
 lab.mount(root.querySelector('.book-page'),t.id);
}
window.Eglit={routes,experiment,items,labs,byId,matches,quick,nodeButton,lectureLink,remember,clear,mountList,panel,search:q=>set('q',q),back:()=>last||prefix};
})();
