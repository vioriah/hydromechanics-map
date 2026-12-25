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
 ['lagoon','Бирюза','Неоновая лилия','#62CFDC','#62CFDC','#006A78'],
 ['iris','Аметист','Кувшинки в сумерках','#8065A9','#C9A9FF','#704092'],
 ['saffron','Шафран','Пион и шафран','#F6A31D','#FFBF57','#924B00'],
 ['sage','Шалфей','Блики на воде','#76907A','#9ED4B0','#356947'],
 ['coral','Коралл','Вечер в окне','#EA8A88','#FF9683','#A63931']
];
const params=new URL(location.href).searchParams, modeOk=m=>m==='dark'||m==='light';
const pick=c=>options.find(o=>o[0]===c);
function saved(){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
const prior=saved();
let mode=modeOk(params.get('lily'))?params.get('lily'):modeOk(prior.mode)?prior.mode:'dark';
let selected=pick(params.get('accent'))||pick(prior.accent)||options[0];
let dialog,bar;
const value=option=>option[mode==='dark'?4:5];
function apply(write=false){
 root.dataset.lily=mode;root.dataset.accent=selected[0];
 root.style.setProperty('--accent',value(selected));
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content',mode==='dark'?'#1b111e':'#fffaf7');
 if(write){
  try{localStorage.setItem(key,JSON.stringify({mode,accent:selected[0]}))}catch{}
  const url=new URL(location.href);
  if(url.searchParams.has('lily')||url.searchParams.has('accent')){
   url.searchParams.set('lily',mode);url.searchParams.set('accent',selected[0]);history.replaceState(history.state,'',url);
  }
 }
 if(!bar)return;
 const toggle=bar.querySelector('[data-swap]');
 toggle.title=mode==='dark'?'Включить светлую тему':'Включить тёмную тему';
 toggle.setAttribute('aria-label',toggle.title);
 for(const b of dialog.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',b.dataset.mode===mode);
 for(const b of dialog.querySelectorAll('[data-color]')){
  const o=pick(b.dataset.color);
  b.style.setProperty('--sample',value(o));
  b.setAttribute('aria-pressed',selected===o);
  b.querySelector('small').textContent=value(o);
 }
 dialog.querySelector('.ly-origin').textContent='«'+selected[2]+'» · '+selected[3];
 window.dispatchEvent(new CustomEvent('lilychange',{detail:{mode,accent:selected[0]}}));
}
apply();
const icon=body=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">'+body+'</svg>';
const sun=icon('<circle cx="12" cy="12" r="4.3"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.5 1.5m11.2 11.2 1.5 1.5m0-14.2-1.5 1.5M6.4 17.6l-1.5 1.5"/>');
const moon=icon('<path d="M21 14.3A9.2 9.2 0 0 1 9.7 3 9.2 9.2 0 1 0 21 14.3Z"/><path d="M17 3v4m-2-2h4"/>');
const palette=icon('<path d="M11.7 21.4c-5 0-9.2-4.1-9.2-9.3 0-5.4 4.5-9.5 9.6-9.5 5.4 0 9.5 3.7 9.5 8.4 0 3.1-2 4.7-4.8 4.7H15c-1.4 0-2.1 1.1-1.5 2.2l.4.8c.8 1.7-.4 2.7-2.2 2.7Z"/><g stroke="none" fill="currentColor"><circle cx="7" cy="12.6" r="1.55"/><circle cx="9.3" cy="8" r="1.55"/><circle cx="14.5" cy="7.6" r="1.55"/><circle cx="17.6" cy="11.5" r="1.55"/></g>');
function mount(){
 const header=document.querySelector('body>.bar,body>.topbar');
 if(!header)return;
 bar=document.createElement('div');bar.className='ly-tools';
 bar.innerHTML='<button type="button" data-lily-open title="Оформление · Неоновая лилия" aria-haspopup="dialog" aria-controls="lily-settings" aria-label="Оформление">'+palette+'</button><button type="button" data-swap>'+sun+moon+'</button>';
 header.insertBefore(bar,header.querySelector('#extras')||null);
 dialog=document.createElement('dialog');dialog.id='lily-settings';dialog.setAttribute('aria-labelledby','ly-title');
 dialog.innerHTML='<div class="ly-wrap">'+
  '<header><h2 id="ly-title">Неоновая лилия</h2><button type="button" aria-label="Закрыть оформление" data-close>'+icon('<path d="m6 6 12 12M6 18 18 6"/>')+'</button></header>'+
  '<a class="ly-picture" href="neon-lily.webp" target="_blank" rel="noopener" aria-label="Открыть фотографию в полном размере"><img loading="lazy" src="neon-lily.webp" alt="Розовая лилия на тёмном фоне"><span>'+icon('<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>')+'Открыть фото</span></a>'+
  '<div class="ly-colors" aria-label="Исходная палитра">'+flower.map(c=>'<span style="background:'+c+'" title="'+c+'"></span>').join('')+'</div>'+
  '<div class="ly-modes" role="group" aria-label="Тема"><button type="button" data-mode="dark">'+moon+'Тёмная</button><button type="button" data-mode="light">'+sun+'Светлая</button></div>'+
  '<h3>Основной цвет</h3><div class="ly-options" role="group" aria-label="Основной цвет">'+options.map(([id,name,source,hex])=>'<button type="button" data-color="'+id+'" aria-label="'+name+'" title="«'+source+'» · '+hex+'"><i>'+icon('<path d="m5 12 4 4L19 6"/>')+'</i><span>'+name+'<small></small></span></button>').join('')+'</div>'+
  '<div class="ly-credit"><span>Цвет на фото</span><strong class="ly-origin" aria-live="polite"></strong></div>'+
  '<footer><button type="button" data-reset>Сбросить</button><button type="button" class="ly-done" data-close>Готово</button></footer></div>';
 document.body.append(dialog);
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
  if('reset' in d){mode='dark';selected=options[0]}
  if(d.mode)mode=d.mode;
  if(d.color)selected=pick(d.color);
  apply(true);
 });
 window.addEventListener('storage',e=>{
  if(e.key!==key)return;
  const other=saved();
  mode=modeOk(other.mode)?other.mode:'dark';selected=pick(other.accent)||options[0];apply();
 });
 apply();
}
document.addEventListener('DOMContentLoaded',mount,{once:true});
})();
