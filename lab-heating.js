// Steady plane Couette flow. The book uses z across the gap and v0 along the wall.
// All numerical work is in SI; "air" supplies a ratio, not separate material properties.
window.HeatingLab=(()=>{
'use strict';
const materials={
 water:{mu:0.001,k:0.60,label:'Вода'},
 oil:{mu:0.4,k:0.14,label:'Масло'},
 air:{ratio:0.0007,label:'Воздух'}
};
function model({mode,medium,speed,gap,upper}){
 const {mu,k,ratio}=materials[medium], h=gap/1000, U=mode===21?0:speed, T1=30;
 const B=(ratio??mu/k)*U*U/2, ins=mode===23, D=ins?0:upper-T1;
 const A=ins?2*B:D+B, base=s=>T1+D*s;
 const T=s=>T1+s*(A-B*s), v=s=>U*s;
 const flux=s=>k===undefined?null:k*(2*B*s-A)/h;
 const phi=mu===undefined?null:mu*(U/h)**2;
 const peak=B>0?Math.min(1,A/(2*B)):D>0?1:0;
 return {B,A,D,ins,T1,U,h,base,T,v,flux,phi,peak,max:T(peak),flat:A===0&&B===0}
}
const fmt=(n,digits=3)=>Number(n.toFixed(digits)).toLocaleString('ru-RU',{maximumFractionDigits:digits}).replace('-','−');
const temp=n=>fmt(n,Math.abs(n-30)<0.01?6:Math.abs(n-30)<1?4:2);
const power=n=>Math.abs(n)<1e-9?'0':Math.abs(n)<1?fmt(n,6):fmt(n,2);
const speedText=u=>u>=1000?fmt(u/1000)+' км/с':fmt(u)+' м/с';
const range=(id,name,min,max,step,value)=>'<label class="hl-range"><span>'+name+'</span><span class="hl-value"></span>'+
 '<input type="range" data-field="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'" aria-label="'+name+'"></label>';
const math=tex=>katex.renderToString(tex,{strict:'ignore',throwOnError:true});
const r=String.raw;
function derivation(m,mode){
 const rows=[
  [r`s=\frac{z}{h},\qquad 0\le s\le 1`,'Ось z идет от нижней пластины к верхней. Делим высоту на толщину слоя.']
 ];
 if(mode===21)rows.push(
  [r`\kappa T''(z)=0`,'В покоящемся однородном слое нет источников тепла. Тепловой поток через любое сечение один и тот же.'],
  [r`T=T_1+(T_2-T_1)s`,'Из двух граничных температур получаем прямую. В середине слоя температура равна их среднему арифметическому.']
 );
 else{
  rows.push(
   [r`v_x=v_0s,\quad \Phi=\mu(v_0/h)^2`,'Давление постоянно, на пластинах нет скольжения. В сумме квадратов учитываем две равные компоненты тензора скоростей деформации. Обе равны v₀/(2h).'],
   [r`\kappa T''(z)+\Phi=0,\quad B=\frac{\mu v_0^2}{2\kappa}`,'Температура зависит только от высоты. Теплопроводность отводит энергию, поступающую при вязком трении. Постоянная кривизна графика дает параболу.']
  );
  if(m.ins)rows.push(
   [r`T(0)=T_1,\quad T'(h)=0`,'На верхней границе нет потока. По закону Фурье производная температуры по высоте там равна нулю.'],
   [r`T=T_1+Bs(2-s),\quad T(h)=T_1+B`,'Подставляем s = 1. Весь нагрев компенсирует отвод тепла через нижнюю стенку.']
  );
  else rows.push(
   [r`T=T_1+(T_2-T_1)s+Bs(1-s)`,'Первые два слагаемых дают прямую без трения. Последнее равно нулю на обеих стенках и сильнее всего меняет температуру в центре.'],
   [r`s_*=\min\left(1,\frac12+\frac{T_2-T_1}{2B}\right)`,'При положительном B и T₂ ≥ T₁ ищем вершину параболы. Если она выше слоя, берем верхнюю границу. При B = 0 остается прямая.']
  );
 }
 return '<p>Пластины бесконечны и параллельны. Для течения Куэтта принимаем установившееся ламинарное течение ньютоновской среды. Вязкость и теплопроводность считаем постоянными. Шкала температуры подстраивается под выбранные параметры.</p>'+rows.map(([formula,explanation])=>'<div><p>'+explanation+'</p><div class="hl-eq">'+math(formula)+'</div></div>').join('')
}

function picture(svg,m){
 const w=Math.max(275,Math.round(svg.getBoundingClientRect().width||510)), H=Math.round(Math.max(246,Math.min(345,w*.61)));
 const x1=12, x2=Math.round(.27*w), x3=x2+46, x4=w-19, top=35, bot=H-41, font=w<360?13:14;
 const y=s=>bot-(bot-top)*s;
 // Round the temperature scale to a readable tick, leaving room for the
 // profile to move as U changes. Preserve the small rise in water.
 const rise=m.max-m.T1, unit=10**Math.floor(Math.log10(rise||1));
 const span=unit*[1,2,3,4,5,6,8,10].find(v=>v*unit>=rise-1e-12);
 const x=t=>x3+(t-m.T1)/span*(x4-x3);
 const uScale=m.U/(m.phi===null?8000:15);
 const label=(x,y,t,anchor='start',color='ink')=>`<text x="${x}" y="${y}" fill="var(--${color})" font-size="${font}" text-anchor="${anchor}">${t}</text>`;
 const line=(a,b,c,d,style='')=>`<path d="M${a} ${b}L${c} ${d}" ${style}/>`;
 const arrows=(x,y,length)=>length<3?
  `<circle cx="${x}" cy="${y}" r="1.7" fill="var(--cyan)"/>`:
  `<path d="M${x} ${y}h${length}m-4 -3l4 3 -4 3" stroke="var(--cyan)" stroke-width="1.8" fill="none" stroke-linejoin="round"/>`;
 let out=label(x1,17,'vₓ','start','cyan')+label(x3,20,'T, °C','start','pink');
 if(w>=375)out+=label(x4,20,'высота z','end','muted');
 for(let i=0;i<64;i++){
  const a=i/64,b=(i+1)/64,share=(m.T((a+b)/2)-m.T1)/span;
  out+=`<rect x="${x1}" y="${y(b)}" width="${x2-x1}" height="${y(a)-y(b)+.35}" fill="color-mix(in srgb,var(--pink) ${100*share}%,var(--cyan))" opacity=".30"/>`
 }
 for(const k of [0,.25,.5,.75,1]){
  out+=line(x3,y(k),x4,y(k),'stroke="var(--divider)" stroke-width=".8" opacity=".65"');
  const gx=x3+(x4-x3)*k;
  out+=line(gx,top,gx,bot,'stroke="var(--line)"');
  if(k===0||k===.5||k===1)out+=label(x3-8,y(k)+5,k===0?'0':k===1?'h':'h/2','end','muted');
 }
 for(const k of [1,0]){
  const col=k&&m.ins?'gold':'ink';
  out+=line(x1,y(k),x2,y(k),'stroke="var(--'+col+')" stroke-width="5"');
  if(k&&m.ins)for(let a=x1;a<x2-5;a+=7)out+=line(a,top-3,a+5,top-9,'stroke="var(--gold)" stroke-width="1.3"')
 }
 for(let i=1;i<=8;i++){
  const s=i/9;
  out+=arrows(x1+5,y(s),(x2-x1-11)*s*uScale)
 }
 if(m.U)out+=arrows(x1+24,top-22,(x2-x1-29)*uScale);
 out+=label(x1,bot+24,'Слой','start','cyan');
 // Exact quadratic Bézier. The control point holds the initial slope.
 const curve=`M${x3} ${bot} Q${x(m.T1+m.A/2)} ${y(.5)} ${x(m.T(1))} ${top}`;
 out+=`<path d="${curve} L${x3} ${top} Z" fill="var(--pink)" opacity=".085"/>`;
 if(m.B)out+=line(x3,bot,x(m.base(1)),top,'stroke="var(--cyan)" stroke-dasharray="5 5" stroke-width="2"');
 out+=`<path d="${curve}" fill="none" stroke="var(--pink)" stroke-width="3.3" stroke-linecap="round"/>`;
 if(!m.flat)out+=`<circle cx="${x(m.max)}" cy="${y(m.peak)}" r="4.5" stroke="var(--bg)" stroke-width="1.5" fill="var(--gold)"/>`;
 out+=label(x3,bot+24,'30')+label(x4,bot+24,temp(m.T1+span),'end');
 if(w>=500&&span>=.2)out+=label(x(m.T1+span/2),bot+24,temp(m.T1+span/2),'middle','muted');
 svg.setAttribute('viewBox','0 0 '+w+' '+H);svg.style.height=H+'px';
 svg.innerHTML=out+'<g class="hl-cursor"><line x1="'+x1+'" x2="'+x4+'" stroke="var(--ink)" stroke-dasharray="3 4" stroke-width="1.3"/><circle r="7" stroke="var(--ink)" stroke-width="2" fill="none"/></g>';
 const cursor=svg.querySelector('.hl-cursor');
 return {probe(s){
  cursor.setAttribute('transform','translate(0 '+y(s)+')');
  cursor.querySelector('circle').setAttribute('cx',x(m.T(s)))
 },heightAt(event){
  const rect=svg.getBoundingClientRect();
  return Math.min(1,Math.max(0,(bot-(event.clientY-rect.top)*H/rect.height)/(bot-top)))
 }}
}
function mount(root,initial=22){
 const el=document.createElement('section');
 el.className='heating-lab';el.setAttribute('aria-label','Течение Куэтта и теплопроводность');root.replaceChildren(el);
 const buttons=(name,options)=>options.map(([key,label])=>`<button type="button" data-${name}="${key}">${label}</button>`).join('');
 el.innerHTML=`
 <div class="hl-tabs" role="group" aria-label="Условие задачи">
  ${buttons('case',[[21,'14.21 <span>Покой</span>'],[22,'14.22 <span>Сдвиг</span>'],[23,'14.23 <span>Изоляция</span>']])}
 </div>
 <p class="hl-ask"></p>
 <div class="hl-layout">
  <div class="hl-main">
   <div class="hl-result" aria-live="polite" aria-atomic="true"><span>Максимум</span><strong></strong><span class="hl-place"></span></div>
   <svg class="hl-figure" role="img" aria-label="Скорости и профиль температуры по высоте"></svg>
   <div class="hl-legend"><span>Температура</span><span>Без трения</span><span>Максимум</span></div>
   <div class="hl-sample">
    ${range('probe','Высота датчика',0,100,1,50)}
    <div class="hl-reading"></div>
   </div>
  </div>
  <div class="hl-controls">
   <div role="group" aria-label="Среда" class="hl-choice">${buttons('medium',Object.entries(materials).map(([k,o])=>[k,o.label]))}</div>
   <div class="hl-props"></div>
   ${range('speed','Скорость пластины',0,15,.1,10)}
   ${range('upper','Температура сверху',30,90,1,30)}
   ${range('gap','Толщина слоя',1,30,1,10)}
   <div class="hl-balance"></div>
   <button class="hl-reset" type="button">Исходные данные</button>
  </div>
 </div>
 <p class="hl-explain"></p>
 <details><summary>Как получить профиль температуры</summary><div class="hl-solution"></div></details>
 <details class="hl-insulated"><summary>Что произойдет с двумя изолированными пластинами?</summary>
 <p>При ненулевом сдвиге в вязкой жидкости стационарного профиля здесь нет. Через обе границы поток равен нулю, а работа трения каждую секунду добавляет внутреннюю энергию. При равномерной начальной температуре весь слой нагревается с одинаковой скоростью.</p>
 <div class="hl-eq">${math(r`\rho c\,\frac{dT}{dt}=\Phi`)}</div>
 <p>При остановке пластины источник исчезает. Тогда любая постоянная температура удовлетворяет обоим условиям теплоизоляции.</p>
 </details>
 <details class="hl-thermometer"><summary>Что покажет пластинчатый термометр?</summary><p>В модели задачи 14.23 тонкая пластинка в потоке после установления теплового равновесия не отводит тепло. Для жидкости у ее поверхности действует условие нулевого теплового потока. Поэтому показание соответствует температуре у изолированной стенки и превышает исходную температуру потока на B.</p></details>
 <details><summary>Данные задачника и проверка чисел</summary>
 <p>Том I, с. 140–141, задачи 14.21–14.23. Решения приведены в томе II, с. 87–88. В примерах с водой и маслом скорость равна 10 м/с, толщина слоя 1 см, заданные температуры 30 °C.</p>
 <p>При переходе от СГС к СИ множитель для вязкости равен 0,1, для теплопроводности 10⁻⁵. Для воды получаем 0,001 Па·с и 0,60 Вт/(м·К), для масла 0,4 Па·с и 0,14 Вт/(м·К).</p>
 <div class="hl-check"><table><thead><tr><th>Среда</th><th>Обе стенки<br>по 30 °C</th><th>Верхняя<br>изолирована</th></tr></thead><tbody>
 <tr><td>Вода</td><td>30,021 °C</td><td>30,083 °C</td></tr>
 <tr><td>Масло</td><td>65,714 °C</td><td>172,857 °C</td></tr>
 </tbody></table></div>
 <p>В задаче 14.22 превышение над температурой стенок равно B/4. В задаче 14.23 с одной изолированной стенкой превышение равно B, то есть вчетверо больше. В томе II на с. 88 для 14.23 напечатаны 30,005 и 39 °C. Эти числа не согласуются с формулой на той же странице и данными условия.</p>
 </details>`;
 const one=s=>el.querySelector(s);
 const svg=one('.hl-figure'),legend=one('.hl-legend').children;
 const controls=Object.fromEntries([...el.querySelectorAll('input')].map(input=>[input.dataset.field,input]));
 let mode=initial,medium='oil',m,plot;
 function mark(key,val){
  for(const b of el.querySelectorAll('[data-'+key+']'))b.setAttribute('aria-pressed',String(val)===b.getAttribute('data-'+key))
 }
 function display(input,txt){
  input.previousElementSibling.textContent=txt;input.setAttribute('aria-valuetext',txt)
 }
 function measure(){
  const s=+controls.probe.value/100;
  display(controls.probe,fmt(s*(+controls.gap.value))+' мм');
  plot.probe(s);
  const row=['T = '+temp(m.T(s))+' °C','vₓ = '+speedText(m.v(s))];
  if(m.flux(s)!==null)row.push('q<sub>z</sub> = '+power(m.flux(s))+' Вт/м²');
  one('.hl-reading').innerHTML=row.map(t=>'<span>'+t+'</span>').join('')
 }
 function graph(){plot=picture(svg,m);measure()}
 function update(){
  const {speed,gap,upper}=controls,air=medium==='air';
  m=model({mode,medium,speed:+speed.value,gap:+gap.value,upper:+upper.value});
  display(speed,speedText(m.U));display(gap,gap.value+' мм');display(upper,upper.value+' °C');
  const place=m.flat?'во всем слое':m.peak===1?'у верхней пластины':'на высоте '+fmt(m.peak*(+gap.value))+' мм';
  one('.hl-result strong').textContent=temp(m.max)+' °C';
  one('.hl-place').textContent=place;
  svg.setAttribute('aria-label','Слева показаны скорости по высоте, справа температура. Максимум '+temp(m.max)+' °C '+place+'.');
  legend[1].hidden=!m.B;legend[2].hidden=m.flat;
  if(!air){
   const row=(title,value)=>`<div><span>${title}</span><b>${value}</b></div>`;
   one('.hl-balance').innerHTML=row('Диссипация Φ',power(m.phi)+' Вт/м³')+
    row('В нижнюю стенку',power(-m.flux(0))+' Вт/м²')+
    row('В верхнюю стенку',power(m.flux(1))+' Вт/м²')+
    '<small>Минус означает, что стенка отдает тепло жидкости. Датчик считает поток вверх положительным.</small>'
  }else one('.hl-balance').innerHTML='<p>Для воздуха дано только отношение μ/κ. Оно определяет температуру, но его недостаточно для расчета потока тепла и мощности трения.</p>';
  let why;
  if(!m.U)why=m.flat?'Температуры одинаковы и источника тепла нет. Во всем слое одна температура.':'Без вязкого нагрева график прямой. На половине высоты температура равна '+temp(m.T(.5))+' °C. Если вдвое уменьшить зазор, тепловой поток удвоится.';
  else if(m.ins)why='Верхняя стенка не пропускает тепло. У нее самая высокая температура, а весь поток направлен к нижней пластине. При том же сдвиговом движении и двух стенках по 30 °C перегрев был бы в четыре раза меньше.';
  else if(m.peak<1)why=m.D===0?'Обе пластины охлаждают жидкость одинаково. В середине слоя поток тепла равен нулю, хотя именно там температура самая высокая.':'Даже более горячая стенка получает тепло от жидкости. Поднимайте ее температуру и следите, как максимум смещается вверх.';
  else why='Температура растет до самой верхней стенки. Разность температур стенок достаточно велика, чтобы максимум оставался на границе даже при вязком нагреве.';
  if(air)why+=' Для скорости 8 км/с результат 22 430 °C формален. При таких температурах свойства воздуха резко меняются.';
  else if(m.U)why+=Number(gap.value)>=2?' Уменьшите зазор вдвое. Диссипация на кубометр вырастет вчетверо, а максимум температуры останется прежним.':' Удвойте зазор. Диссипация на кубометр уменьшится вчетверо, а максимум температуры останется прежним.';
  one('.hl-explain').textContent=why;
  graph()
 }
 function configure(){
  const air=medium==='air',mat=materials[medium],{speed,upper}=controls;
  one('[data-medium="air"]').hidden=mode!==23;
  mark('medium',medium);mark('case',mode);
  speed.max=air?8000:15;speed.step=air?100:.1;
  speed.parentElement.hidden=mode===21;upper.parentElement.hidden=mode===23;
  one('.hl-insulated').hidden=mode!==23;one('.hl-thermometer').hidden=mode!==23;
  one('.hl-ask').textContent=mode===21?'Между параллельными пластинами покоится однородная жидкость. Снизу 30 °C. Измените температуру верхней пластины и измерьте температуру в середине слоя.':
   mode===22?'Нижняя пластина неподвижна и поддерживает 30 °C. Верхняя скользит вправо. Где окажется самый горячий слой, если обе стенки имеют одинаковую температуру?':
   'Верхняя пластина скользит и не пропускает тепло. Нижняя неподвижна, ее температура 30 °C. Измерьте температуру жидкости у верхней стенки.';
  one('.hl-props').textContent=air?'μ/κ = 0,0007 с²·К/м²':'μ = '+fmt(mat.mu)+' Па·с   ·   κ = '+fmt(mat.k)+' Вт/(м·К)';
  update();one('.hl-solution').innerHTML=derivation(m,mode)
 }
 function restore(){
  controls.probe.value=50;controls.gap.value=10;controls.upper.value=mode===21?60:30;
  controls.speed.max=medium==='air'?8000:15;controls.speed.step=medium==='air'?100:.1;
  controls.speed.value=medium==='air'?8000:10;
  configure()
 }
 el.addEventListener('click',event=>{
  const b=event.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-case')){
   if(+b.dataset.case===mode)return;
   mode=+b.dataset.case;
   if(medium==='air'){medium='oil';restore();return}
   if(mode===21&&+controls.upper.value===30)controls.upper.value=60;
   else if(mode===22&&controls.speed.parentElement.hidden)controls.upper.value=30;
   configure()
  }else if(b.hasAttribute('data-medium')){
   const old=medium;medium=b.dataset.medium;
   if(old!==medium&&(old==='air'||medium==='air'))restore();else configure()
  }else if(b.matches('.hl-reset'))restore()
 });
 for(const input of Object.values(controls))input.oninput=input===controls.probe?measure:update;
 function move(e){controls.probe.value=Math.round(100*plot.heightAt(e));measure()}
 svg.onpointerdown=e=>{if(e.button!==0||!e.isPrimary)return;svg.setPointerCapture(e.pointerId);move(e)};
 svg.onpointermove=e=>{if(svg.hasPointerCapture(e.pointerId))move(e)};
 restore();
 let width=svg.clientWidth;
 const observer=new ResizeObserver(()=>{
  if(!el.isConnected){observer.disconnect();return}
  if(width!==svg.clientWidth){width=svg.clientWidth;graph()}
 });
 observer.observe(svg)
}
return Object.assign(mount,{model})
})();

