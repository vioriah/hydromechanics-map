// Apply the saved colours before the first paint. These settings are shared by
// the course, the personal notebook and the assessment page on the same origin.
(()=>{
'use strict';
const root=document.documentElement,key='hydromechanics.lily.v1';
const flower=['#2B0000','#4C3069','#DF3877','#FC7AA1','#F0E6DE','#62CFDC'];
// The first sample in each row is the colour in the original artwork. Only
// the interface variants are adjusted for legibility against the two papers.
const options=[
 ['petal','Лепесток','Неоновая лилия','#FC7AA1','#FC7AA1','#AC1854'],
 ['lagoon','Бирюза','Неоновая лилия','#62CFDC','#62CFDC','#006A78']
];
const params=new URL(location.href).searchParams, modeOk=m=>m==='dark'||m==='light';
const pick=c=>options.find(o=>o[0]===c);
function saved(){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
const prior=saved();
// A presentation preference, independent of paper colour and the subject palette.
const hasFilm=!!root.dataset.film;
let film=prior.film==='classic'?'classic':'dawn',still=prior.still===true;
const dawn=()=>hasFilm&&film==='dawn';
const source=()=>dawn()?'lily-dawn.webp?v=petal2':'neon-lily.webp';
const colors=()=>dawn()?['#090F12','#17292F','#C1B5DC','#FF75AC','#F2EEE3','#A7DFE2']:flower;
const highlight=o=>dawn()?colors()[o[0]==='petal'?3:5]:o[3];
let mode=modeOk(params.get('lily'))?params.get('lily'):modeOk(prior.mode)?prior.mode:'dark';
let selected=pick(params.get('accent'))||pick(prior.accent)||options[0];
let dialog,bar;
const value=option=>mode==='dark'?highlight(option):option[5];
function apply(write=false){
 root.dataset.lily=mode;root.dataset.accent=selected[0];
 if(hasFilm){
  root.dataset.film=film;
  root.toggleAttribute('data-still',still);
 }
 root.style.setProperty('--accent',value(selected));
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dawn()?(mode==='dark'?'#090f12':'#f6faf9'):(mode==='dark'?'#1b111e':'#fffaf7'));
 if(write){
  try{localStorage.setItem(key,JSON.stringify({mode,accent:selected[0],...hasFilm?{film,still}:{}}))}catch{}
  const url=new URL(location.href);
  if(url.searchParams.has('lily')||url.searchParams.has('accent')){
   url.searchParams.set('lily',mode);url.searchParams.set('accent',selected[0]);history.replaceState(history.state,'',url);
  }
 }
 if(!bar)return;
 if(hasFilm){
  for(const b of dialog.querySelectorAll('[data-scene]'))b.setAttribute('aria-pressed',b.dataset.scene===film);
  dialog.querySelector('[data-motion]').checked=!still;
  dialog.querySelector('.ly-picture').setAttribute('href',source());
  const palette=colors();
  [...dialog.querySelector('.ly-colors').children].forEach((swatch,i)=>{
   swatch.style.background=palette[i];swatch.title=palette[i]
  })
 }
 const toggle=bar.querySelector('[data-swap]');
 toggle.title=mode==='dark'?'Включить светлую тему':'Включить темную тему';
 toggle.setAttribute('aria-label',toggle.title);
 for(const b of dialog.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',b.dataset.mode===mode);
 for(const b of dialog.querySelectorAll('[data-color]')){
  const o=pick(b.dataset.color);
  b.style.setProperty('--sample',value(o));
  b.setAttribute('aria-pressed',selected===o);
  b.querySelector('small').textContent=value(o);b.title='«'+o[2]+'» · '+highlight(o);
 }
 dialog.querySelector('.ly-origin').textContent='«'+selected[2]+'» · '+highlight(selected);
 window.dispatchEvent(new CustomEvent('lilychange',{detail:{mode,accent:selected[0]}}));
}
apply();
const icon=(chars,size=23)=>'<svg aria-hidden="true" viewBox="0 0 24 24"><text class="key-ink" x="12" y="12" dy=".33em" font-size="'+size+'" text-anchor="middle" fill="currentColor" stroke="none">'+chars+'</text></svg>';
const sun=icon('*',27);
const moon=icon(')',22);
const palette=icon('@');
function mount(){
 const header=document.querySelector('body>.bar,body>.topbar');
 if(!header)return;
 bar=document.createElement('div');bar.className='ly-tools';
 bar.innerHTML='<button type="button" data-lily-open title="Оформление · Неоновая лилия" aria-haspopup="dialog" aria-controls="lily-settings" aria-label="Оформление">'+palette+'</button><button type="button" data-swap>'+sun+moon+'</button>';
 header.insertBefore(bar,header.querySelector('#extras')||null);
 dialog=document.createElement('dialog');dialog.id='lily-settings';dialog.setAttribute('aria-labelledby','ly-title');
 dialog.innerHTML='<div class="ly-wrap">'+
  '<header><h2 id="ly-title">Неоновая лилия</h2><button type="button" aria-label="Закрыть оформление" data-close>'+icon('x')+'</button></header>'+
  (hasFilm?'<div class="ly-scenes ly-modes" role="group" aria-label="Вариант оформления"><button type="button" data-scene="dawn">Рассвет</button><button type="button" data-scene="classic">Оригинал</button></div>':'')+
  '<a class="ly-picture" href="'+source()+'" target="_blank" rel="noopener" aria-label="Открыть фотографию в полном размере"><img loading="lazy" src="'+source()+'" alt="Розовая лилия на темном фоне"><span>'+icon('&lt;&gt;',19)+'Открыть фото</span></a>'+
  '<div class="ly-colors" aria-label="Палитра">'+colors().map(c=>'<span style="background:'+c+'" title="'+c+'"></span>').join('')+'</div>'+
  '<div class="ly-modes" role="group" aria-label="Тема"><button type="button" data-mode="dark">'+moon+'Темная</button><button type="button" data-mode="light">'+sun+'Светлая</button></div>'+
  (hasFilm?'<label class="ly-motion"><input type="checkbox" data-motion>Плавная смена света и ASCII</label>':'')+
  '<h3>Основной цвет</h3><div class="ly-options" role="group" aria-label="Основной цвет">'+options.map(([id,name,source,hex])=>'<button type="button" data-color="'+id+'" aria-label="'+name+'" title="«'+source+'» · '+hex+'"><i>'+icon('+')+'</i><span>'+name+'<small></small></span></button>').join('')+'</div>'+
  '<div class="ly-credit"><span>Цвет на фото</span><strong class="ly-origin" aria-live="polite"></strong></div>'+
  '<footer><button type="button" data-reset>Сбросить</button><button type="button" class="ly-done" data-close>Готово</button></footer></div>';
 document.body.append(dialog);
 if(hasFilm)dialog.querySelector('[data-motion]').onchange=e=>{
  still=!e.target.checked;apply(true)
 };
 bar.querySelector('[data-swap]').onclick=()=>{mode=mode==='dark'?'light':'dark';apply(true)};
 document.addEventListener('click',e=>{
  if(e.target.closest('[data-lily-open]')){
   if(!dialog.open){dialog.showModal();dialog.scrollTop=0}
  }
 });
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 dialog.addEventListener('click',e=>{
  if(e.target===dialog){
   const rect=dialog.getBoundingClientRect();
   if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close();
   return;
  }
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if('close' in d)return dialog.close();
  if('reset' in d){mode='dark';selected=options[0];film='dawn';still=false}
  if(d.scene)film=d.scene;
  if(d.mode)mode=d.mode;
  if(d.color)selected=pick(d.color);
  apply(true);
 });
 window.addEventListener('storage',e=>{
  if(e.key!==key)return;
  const other=saved();
  mode=modeOk(other.mode)?other.mode:'dark';selected=pick(other.accent)||options[0];
  film=other.film==='classic'?'classic':'dawn';still=other.still===true;apply();
 });
 apply();
}
document.addEventListener('DOMContentLoaded',mount,{once:true});
})();
