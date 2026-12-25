// Plan view of a 1 m high conduit. The particles follow the drawn streamlines.
// The axial speed at a section is Q / A(x). Integrating A(x) / Q gives the
// travel time used for the marker positions, including in the two tapers.
window.FlowExperiment=(()=>{
'use strict';
const Q=6, half=6, dx=27, mid=175, cy=84, fmt=n=>String(+n.toFixed(2)).replace('.',',').replace('-','−');
function section(x,b){
 const u=Math.min(Math.max(x,-4),4),w=4-(4-b)*Math.cos(Math.PI*u/8)**2;
 const t=x===-half?0:(4*(x+half)-(4-b)*((u+4)*.5+2/Math.PI*Math.sin(Math.PI*u/4)))/Q;
 return {w,v:Q/w,t}
}
function reach(b){
 const samples=Array.from({length:97},(_,i)=>{
  const x=i/8-half, {w,t}=section(x,b);
  return [mid+dx*x,dx*w*.5,t]
 });
 const total=samples.at(-1)[2],times=samples.map(p=>+(p[2]/total).toFixed(5)).join(';');
 const xy=(p,a)=>p[0]+','+(cy+p[1]*a).toFixed(2),line=a=>samples.map(p=>xy(p,a)).join(' ');
 const marker=(p,y,txt,c)=>'<text x="'+p+'" y="'+y+'" fill="var(--'+c+')" text-anchor="middle">'+txt+'</text>';
 let s='<g fill="none" stroke="var(--graphite)" stroke-opacity=".11" stroke-width=".8">';
 for(let i=-6;i<=6;i++)s+='<path d="M'+(mid+dx*i)+' 22v125"/>';
 for(let i=-2;i<=2;i++)s+='<path d="M13 '+(cy+i*dx)+'H337"/>';
 s+='</g><polygon points="'+line(-1)+' '+samples.slice().reverse().map(p=>xy(p,1)).join(' ')+'" fill="var(--cobalt)" fill-opacity=".10"/>';
 for(const a of [-1,1])s+='<polyline points="'+line(a)+'" fill="none" stroke="var(--cobalt)" stroke-width="2.5"/>';
 for(const a of [-.6,0,.6]){
  const row=line(a);
  s+='<polyline points="'+row+'" fill="none" stroke="var(--cobalt)" stroke-width="1" opacity=".47"/>';
  // Same volume between each adjacent pair of dots, even when paused.
  for(let j=0;j<7;j++){
   const offset=(j+.3)/7;
   s+='<circle r="3" fill="var(--cobalt)"><animateTransform attributeName="transform" type="translate" dur="'+total+'s" begin="-'+(total*offset).toFixed(5)+'s" repeatCount="indefinite" calcMode="linear" values="'+row.replaceAll(' ',';')+'" keyTimes="'+times+'"/></circle>'
  }
 }
 for(const x of [21,301])s+='<path d="M'+x+' 16h28m-6-4 6 4-6 4" fill="none" stroke="var(--graphite)" stroke-width="2"/>';
 s+=marker(mid,17,'Q = 6 м³/с','graphite');
 for(const x of [-5,0,5])s+=marker(mid+x*dx,164,fmt(x)+' м','graphite');
 return s
}
function mount(el){
 const root=el.ownerDocument.createElement('div');
 root.className='flow-test';
 root.innerHTML=`
 <style>
 .flow-test{font-size:1rem;color:var(--graphite);line-height:1.45;min-width:0}
 .flow-test svg{display:block;width:100%;background:var(--cream);border-radius:6px;touch-action:pan-y;user-select:none;cursor:ew-resize}
 .flow-test svg text{font-weight:500;font-family:inherit;font-size:15px}
 .flow-test label,.flow-test .fl-actions,.flow-test .fl-pick,.flow-test .fl-values{display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap}
 .flow-test .fl-values{background:var(--cream);border-top:1px solid var(--rule);font-size:.94rem;color:var(--cobalt);padding:9px 11px}
 .flow-test .fl-actions{margin:4px 0 9px}
 .flow-test button,.flow-test summary{font-size:.94rem;color:var(--cobalt);font-weight:600;min-height:34px;padding:4px 0;cursor:pointer}
 .flow-test .fl-pick button{flex:1;border:1px solid var(--rule);border-radius:5px;padding:5px}
 .flow-test .fl-pick button[aria-pressed=true]{background:var(--cream);border-color:var(--cobalt)}
 .flow-test button:hover,.flow-test summary:hover{text-decoration:underline;text-underline-offset:4px}
 .flow-test label{font-size:.94rem;color:var(--violet)}
 .flow-test output{color:var(--clay);font-weight:650}
 .flow-test input[type=range]{display:block;width:100%;accent-color:var(--cobalt);height:28px;margin:0 0 7px;padding:0;cursor:pointer}
 .flow-test .fl-predict{margin-top:13px;border-block:1px solid var(--rule);padding-block:10px}
 .flow-test .fl-predict .fl-comment{padding-top:8px;font-size:.94rem;margin:0}
 .flow-test .fl-predict .fl-comment:empty{display:none}
 .flow-test details{margin:10px 0}
 .flow-test .fl-check{display:block;color:var(--clay);padding:7px 0}
 </style>
 <p>Смотрите на канал сверху. Глубина везде 1 м, вода идет слева направо. Двигайте розовую отметку вдоль русла, затем поменяйте ширину прохода в центре.</p>
 <svg viewBox="0 0 350 175" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round" role="img"><g class="fl-water"></g><g class="fl-gate"></g></svg>
 <div class="fl-values"><span></span><strong></strong></div>
 <div class="fl-actions"><button type="button" class="fl-play"></button><button type="button" class="fl-reset">В начало</button></div>
 <label>Ширина в центре <output></output><input type="range" class="fl-width" aria-label="Ширина в центре" min="1" max="4" step=".25" value="2"></label>
 <label>Положение сечения <output></output><input type="range" class="fl-station" aria-label="Положение сечения" min="-5" max="5" step=".1" value="0"></label>
 <div class="fl-predict">
  <p>При той же подаче сузим проход с 4 до 2 м. Как изменится средняя скорость в центре?</p>
  <div class="fl-pick"><button type="button" data-factor=".5">Вдвое ниже</button><button type="button" data-factor="1">Та же</button><button type="button" data-factor="2">Вдвое выше</button></div>
  <p class="fl-comment" role="status"></p>
 </div>
 <details><summary>Проверить по расходу</summary>
 <div class="fl-eqn"></div><span class="fl-check"></span>
 <p>Стенки направляют воду вдоль канала и не пропускают ее поперек. В установившемся потоке между сечениями нет ни накопления, ни потерь. Поэтому за секунду сквозь каждое сечение проходят те же 6 м³ воды.</p>
 <p>Чем уже проход, тем дальше за одно и то же время уходит метка. Здесь мы усредняем по сечению нормальную составляющую скорости.</p>
 </details>`;
 el.replaceChildren(root);
 const get=s=>root.querySelector(s),svg=get('svg'),station=get('.fl-station'),width=get('.fl-width'),play=get('.fl-play');
 const label=(target,val)=>{
  target.closest('label').querySelector('output').textContent=val;
  target.setAttribute('aria-valuetext',val)
 };
 const equation=String.raw`Q=S\bar v_n,\quad \bar v_n=\frac{Q}{S}`;
 get('.fl-eqn').innerHTML=window.katex.renderToString(equation,{strict:'ignore',throwOnError:true});
 let paused=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 function motion(){
  if(paused)svg.pauseAnimations();else svg.unpauseAnimations();
  play.textContent=paused?'Пустить метки':'Остановить метки'
 }
 function measure(){
  const x=+station.value,b=+width.value,{w,v}=section(x,b),cx=mid+dx*x,dy=dx*w/2;
  label(station,fmt(x)+' м');label(width,fmt(b)+' м');
  get('.fl-gate').innerHTML='<g stroke="var(--clay)" stroke-width="2.4" fill="var(--clay)"><path d="M'+cx+' '+(cy-dy-9)+'v'+(dy*2+18)+'"/><circle cx="'+cx+'" cy="'+(cy-dy-9)+'" r="4.2"/><circle cx="'+cx+'" cy="'+(cy+dy+9)+'" r="4.2"/></g>';
  get('.fl-values span').textContent='S '+(Math.abs(w-+w.toFixed(2))<1e-8?'=':'≈')+' '+fmt(w)+' м²';
  get('.fl-values strong').textContent='Скорость '+fmt(v)+' м/с';
  get('.fl-check').textContent='В выбранном сечении '+fmt(w)+' м² × '+fmt(v)+' м/с '+(Math.abs(+w.toFixed(2)*+v.toFixed(2)-Q)<1e-8?'=':'≈')+' 6 м³/с.';
  svg.setAttribute('aria-label','Вид сверху. На отметке '+fmt(x)+' м площадь сечения '+fmt(w)+' м², средняя скорость '+fmt(v)+' м/с.')
 }
 function redraw(){
  get('.fl-water').innerHTML=reach(+width.value);
  measure();motion()
 }
 const readPoint=e=>{
  const r=svg.getBoundingClientRect();
  if(r.width>0)station.value=((e.clientX-r.left)*350/r.width-mid)/dx;
  measure()
 };
 svg.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return;
  svg.setPointerCapture(e.pointerId);readPoint(e)
 };
 svg.onpointermove=e=>{if(svg.hasPointerCapture(e.pointerId))readPoint(e)};
 station.oninput=measure;width.oninput=redraw;
 play.onclick=()=>{paused=!paused;motion()};
 const buttons=root.querySelectorAll('[data-factor]');
 function answer(value){
  for(const b of buttons)b.setAttribute('aria-pressed',+b.dataset.factor===value);
  get('.fl-comment').textContent=!value?'':(value===2?'Верно. ':'Сравните площади. ')+'При ширине 4 м получаем 1,5 м/с. При ширине 2 м скорость вдвое выше, 3 м/с. Расход остался прежним.'
 }
 for(const b of buttons)b.onclick=()=>{width.value=2;station.value=0;redraw();answer(+b.dataset.factor)};
 get('.fl-reset').onclick=()=>{width.value=2;station.value=0;answer(0);get('details').open=false;redraw();svg.setCurrentTime(0)};
 redraw()
}
return Object.assign(mount,{section,reach})
})();
