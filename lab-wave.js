// Linear surface gravity waves in finite depth. The horizontal frame is 80 m.
window.WaveLab=(()=>{
'use strict';
const g=9.81,A=.01,scale=8,X=320,Y=65,amp=33;
const numbers=[0,1,2,3].map(n=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:n}));
const fmt=(x,n=2)=>numbers[n].format(Number(x.toFixed(n))||0).replace('-','−');
function dispersion(h,L){
 const k=2*Math.PI/L,kh=k*h,omega=Math.sqrt(g*k*Math.tanh(kh));
 return {h,L,k,kh,omega,T:2*Math.PI/omega,f:omega/(2*Math.PI),c:omega/k,shallow:Math.sqrt(g*h),deep:Math.sqrt(g/k)}
}
function mount(root){
 const math=s=>katex.renderToString(s,{strict:'ignore',throwOnError:true});
 const r=String.raw;
 const lab=document.createElement('section');
 lab.className='wave-lab';root.replaceChildren(lab);
 lab.innerHTML=`
 <p>По поверхности воды идет волна. Следите за желтым гребнем и розовым датчиком в центре. Что изменится, если при той же длине волны поднять дно?</p>
 <div class="wv-split">
  <div class="wv-stage">
   <div class="wv-head"><span>Скорость гребня</span><b data-speed></b></div>
   <svg viewBox="0 0 640 262" preserveAspectRatio="none" aria-label="Волна бежит вправо, датчик измеряет высоту поверхности в центре" role="img">
    <path d="M0 65H640M0 0V262M80 0V262M160 0V262M240 0V262M400 0V262M480 0V262M560 0V262" stroke="var(--line)" fill="none"/>
    <g data-wave></g>
    <path data-ground fill="var(--soft)" stroke="var(--divider)"/>
    <g data-bottom></g>
    <path d="M320 8V117" stroke="var(--pink)" stroke-width="1.8" stroke-dasharray="4 4"/>
    <circle data-gauge cx="320" cy="32" r="6.5" fill="var(--pink)" stroke="var(--bg)" stroke-width="2"/>
   </svg>
   <div class="wv-scale"><span>−40 м</span><span>0</span><span>40 м</span></div>
   <div class="wv-probe"><span>Датчик</span><b data-level></b><span data-clock></span></div>
   <div class="wv-play">
    <button type="button" data-play></button>
    <input data-phase type="range" min="0" max="1000" value="0" step="1" aria-label="Момент внутри периода">
    <button type="button" data-zero>В начало</button>
   </div>
  </div>
  <div class="wv-tools">
   <label>Глубина h <span data-h></span><input data-depth aria-label="Глубина воды в метрах" type="range" min="0.5" max="40" step=".1" value="4"></label>
   <label>Длина волны λ <span data-l></span><input data-length aria-label="Длина волны в метрах" type="range" min="8" max="64" step="1" value="32"></label>
   <div class="wv-switch">
    <button type="button" data-limit=".5">Мелководье</button>
    <button type="button" data-limit="40">Глубокая вода</button>
   </div>
   <div class="wv-stats"></div>
  </div>
 </div>
 <p class="wv-caption">Датчик закреплен в точке x = 0. Он измеряет отклонение поверхности от уровня покоя. Амплитуда 1 см увеличена по вертикали, глубина показана условно. По горизонтали видны 80 м. Волна идет в реальном времени.</p>
 <div class="wv-bars"></div>
 <p class="wv-insight"></p>
 <details><summary>Откуда берется скорость гребня</summary>
 <p>Пусть вода однородна, несжимаема и лишена вязкости. Дно плоское и непроницаемое. Течение потенциальное, поверхностным натяжением пренебрегаем. Амплитуда мала по сравнению с глубиной и длиной волны.</p>
 <div class="wv-eq">${math(r`\zeta(x,t)=A\cos(kx-\omega t),\qquad k=\frac{2\pi}{\lambda}`)}</div>
 <p>За один период гребень перемещается на одну длину волны. В его вершине фаза постоянна. Поэтому скорость гребня равна отношению круговой частоты к волновому числу.</p>
 <div class="wv-eq">${math(r`T=\frac{2\pi}{\omega},\qquad c=\frac{\lambda}{T}=\frac{\omega}{k}`)}</div>
 <p>Потенциал скорости удовлетворяет уравнению Лапласа. Условие нулевой вертикальной скорости на дне z = −h дает зависимость от глубины через гиперболический косинус.</p>
 <div class="wv-eq">${math(r`\varphi=C\cosh(k(z+h))\sin(kx-\omega t)`)}</div>
 <p>На уровне покоя z = 0 подставляем потенциал в линейные кинематическое и динамическое условия. Первое связывает подъем поверхности со скоростью воды, второе задает постоянное давление на поверхности.</p>
 <div class="wv-eq">${math(r`\zeta_t=\varphi_z,\qquad \varphi_t+g\zeta=0`)}</div>
 <div class="wv-eq">${math(r`A\omega=Ck\sinh(kh),\qquad gA=C\omega\cosh(kh)`)}</div>
 <p>Исключаем C и получаем дисперсионное соотношение. Здесь g = 9,81 м/с².</p>
 <div class="wv-eq">${math(r`\omega^2=gk\tanh(kh),\quad c=\sqrt{\frac{g}{k}\tanh(kh)}`)}</div>
 <p>При малом kh гиперболический тангенс близок к kh. При большом kh он близок к единице. В обоих случаях сравниваем с точной формулой линейной теории для той же длины волны.</p>
 </details>
 <p class="wv-caption">Эглит, том I, § 24, задача 24.3, с. 227–228.</p>`;
 const q=s=>lab.querySelector(s), h=q('[data-depth]'),L=q('[data-length]'),slider=q('[data-phase]'),run=q('[data-play]'),
  wave=q('[data-wave]'),gauge=q('[data-gauge]'),clock=q('[data-clock]'),level=q('[data-level]');
 let p,cycle=0,running=!matchMedia('(prefers-reduced-motion: reduce)').matches,raf=0,last=null;
 function draw(){
  const z=A*Math.cos(2*Math.PI*cycle);
  wave.setAttribute('transform','translate('+(p.L*scale*cycle)+' 0)');
  gauge.setAttribute('cy',Y-amp*z/A);
  level.textContent=fmt(z*100,2)+' см';
  clock.textContent=fmt(p.T*cycle,2)+' / '+fmt(p.T)+' с';
  slider.value=Math.round(cycle*1000);
  slider.setAttribute('aria-valuetext',clock.textContent)
 }
 function update(){
  p=dispersion(+h.value,+L.value);
  const {L:lambda,c,T,k,kh,omega,shallow,deep}=p;
  q('[data-speed]').textContent=fmt(c)+' м/с';
  q('[data-h]').textContent=fmt(p.h)+' м';q('[data-l]').textContent=fmt(lambda)+' м';
  for(const b of lab.querySelectorAll('[data-limit]'))b.setAttribute('aria-pressed',+b.dataset.limit===p.h);
  const d=lambda*scale, floor=139+105*Math.sqrt(p.h/40);
  // Build a periodic strip once. Advancing by one wavelength consumes exactly T seconds.
  const lo=-Math.ceil(X/d)-2, hi=-lo, path=[],points=[];
  for(let j=lo;j<hi;j++){
   const crest=X+j*d;
   points.push(`<circle cx="${crest}" cy="${Y-amp}" r="5" fill="var(--gold)"/>`);
   for(let n=0;n<88;n++)path.push((crest+d*n/88).toFixed(2)+' '+(Y-amp*Math.cos(2*Math.PI*n/88)).toFixed(2))
  }
  const line='M'+path.join('L');
  wave.innerHTML=`<path d="${line}V${floor}H${X+lo*d}Z" fill="var(--cyan)" opacity=".13"/>
  <path d="${line}" fill="none" stroke="var(--cyan)" stroke-width="3.2"/>`+points.join('');
  q('[data-ground]').setAttribute('d',`M-2 265V${floor}H642V265`);
  let hatch='';
  for(let x=0;x<650;x+=13)hatch+=`M${x} ${floor}l-10 10`;
  q('[data-bottom]').innerHTML=`<path d="${hatch}" stroke="var(--divider)" stroke-width="1.5"/>`;
  const stat=(name,value)=>`<div><span>${name}</span><span>${value}</span></div>`;
  q('.wv-stats').innerHTML=stat('Период T',fmt(T)+' с')+stat('Частота f',fmt(p.f,3)+' Гц')+
   stat('Круговая частота ω',fmt(omega,3)+' рад/с')+stat('Волновое число k',fmt(k,3)+' м⁻¹')+stat('Параметр kh',fmt(kh,3));
  const bar=(name,formula,v)=>`<div><span>${name}</span><span>${math(formula)}</span><span><i style="width:${100*v/Math.max(deep,shallow)}%"></i></span><b>${fmt(v)} м/с</b></div>`;
  q('.wv-bars').innerHTML=bar('На этой глубине',r`\omega/k`,c)+bar('Мелководье',r`\sqrt{gh}`,shallow)+bar('Глубокая вода',r`\sqrt{g/k}`,deep);
  const error=v=>{const e=100*(v/c-1);return e<.01?'меньше 0,01 %':fmt(e)+' %'};
  q('.wv-insight').textContent=kh<.4?
   'На мелководье скорость определяется главным образом глубиной. Погрешность приближения сейчас '+error(shallow)+'. Увеличьте длину волны и сравните скорости.':
   kh>2.5?'На большой глубине скорость почти не зависит от положения дна. Погрешность приближения сейчас '+error(deep)+'. Увеличьте длину волны, и гребень побежит быстрее.':
   'Это промежуточная глубина. Формула мелководья завышает скорость на '+error(shallow)+', а формула глубокой воды на '+error(deep)+'. Сравните их при другом отношении глубины к длине волны.';
  draw()
 }
 function frame(now){
  raf=0;
  if(!root.isConnected||!root.offsetWidth||!lab.isConnected||!running){last=null;return}
  if(last!==null)cycle=(cycle+(now-last)/(1000*p.T))%1;
  last=now;draw();raf=requestAnimationFrame(frame)
 }
 function play(on){
  running=on;last=null;
  run.textContent=on?'Пауза':'Пуск';
  if(raf)cancelAnimationFrame(raf);
  raf=on?requestAnimationFrame(frame):0
 }
 run.onclick=()=>play(!running);
 q('[data-zero]').onclick=()=>{play(false);cycle=0;draw()};
 slider.oninput=()=>{play(false);cycle=+slider.value/1000;draw()};
 for(const b of lab.querySelectorAll('[data-limit]'))b.onclick=()=>{h.value=b.dataset.limit;update()};
 h.oninput=L.oninput=update;
 update();play(running);
 const observer=new ResizeObserver(()=>{
  if(!lab.isConnected){observer.disconnect();return}
  if(running&&!raf&&root.offsetWidth)play(true)
 });
 observer.observe(lab)
}
return Object.assign(mount,{dispersion})
})();

