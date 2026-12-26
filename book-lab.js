// Четыре связанных состояния газа. Все величины внутри расчета в СИ.
(()=>{
'use strict';
const list=[
 ['carnot','14.17','Цикл Карно',carnot],
 ['heating','14.21–14.23','Нагрев между пластинами',(root,part)=>HeatingLab(root,Number(part)||22)],
 ['vessel','21.10','Вращающийся сосуд',root=>FluidLabA(root)],
 ['buoyancy','21.8','Палочка на шарнире',root=>FluidLabB(root)],
 ['wave','24.3','Бегущая волна',root=>WaveLab(root)]
];
const fmt=(x,n=2)=>Number(x.toFixed(n)).toLocaleString('ru-RU',{maximumFractionDigits:n}).replace('-','−');
const signed=x=>(x>0?'+':'')+fmt(x);
const roman=['I','II','III','IV'];
const stages=['Изотермическое расширение','Адиабатическое расширение','Изотермическое сжатие','Адиабатическое сжатие'];
const explanations=[
 'Нагреватель возмещает работу газа. Температура и внутренняя энергия постоянны.',
 'Теплообмена нет. Газ толкает поршень за счет внутренней энергии и остывает.',
 'Поршень сжимает газ. Холодильник забирает тепло, и температура остается постоянной.',
 'Теплообмена нет. Работа над газом возвращает его к начальной температуре и плотности.'
];
const hues=['pink','gold','cyan','lilac'];
const R=287,gamma=1.4,cv=R/(gamma-1);
function cycle(hot,cold,r,mass){
 const b=Math.pow(hot/cold,1/(gamma-1)),volume=[1,r,r*b,b,1],temps=[hot,hot,cold,cold,hot];
 const ds=mass*R*Math.log(r),qin=hot*ds,qout=cold*ds,work=qin-qout,cooling=mass*cv*(hot-cold);
 const data=[[0,qin,qin,ds],[-cooling,cooling,0,0],[0,-qout,-qout,-ds],[cooling,-cooling,0,0],[0,work,work,0]];
 function at(i,t){
  const v=volume[i]*Math.pow(volume[i+1]/volume[i],t);
  const T=temps[i]*Math.pow(temps[i+1]/temps[i],t);
  const s=[t,1,1-t,0][i]*ds;
  return {v,T,p:R*T/v,rho:1/v,s}
 }
 return {hot,cold,r,mass,volume,at,ds,data,work,eta:1-cold/hot}
}
const num=x=>Math.round(x*100)/100;
const text=(x,y,label,col='ink',align='middle',size=16)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+align+'" fill="var(--'+col+')" font-size="'+size+'">'+label+'</text>';
const line=(a,b,c,d,col='line',dash='')=>'<path d="M'+a+' '+b+' L'+c+' '+d+'" fill="none" stroke="var(--'+col+')" stroke-width="1.5" stroke-dasharray="'+dash+'"/>';
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="var(--'+c+')" stroke="var(--surface)" stroke-width="2"/>';
function diagram(model,ts,index){
 const {hot,cold,volume,ds,at}=model;
 const pos=({v,p,T,s})=>ts?[96+354*s/ds,51+182*(hot-T)/(hot-cold)]:[70+387*(v-1)/(volume[2]-1),38+209*(1-p/(R*hot))];
 let g='';
 if(ts){
  for(const [y,T] of [[51,hot],[233,cold]])g+=line(63,y,469,y,'divider','3 4')+text(56,y+5,T,'muted','end');
  g+=text(96,281,'0','muted')+text(450,281,fmt(ds/1000,3),'muted');
 }else{
  for(let tick=0;tick<4;tick++){
   const p=tick*40,y=247-209*p*1000/(R*hot);
   if(y>=28)g+=line(51,y,486,y,'line','4 5')+text(43,y+5,p,'muted','end');
  }
  for(let i=1;i<=volume[2]+.01;i+=Math.ceil(volume[2]/7)){
   const x=pos({v:i,p:0})[0];g+=line(x,30,x,250,'line','4 5')+text(x,278,i,'muted');
  }
 }
 const base=ts?258:247,left=ts?63:51;
 g+=line(left,27,left,base,'muted')+line(left,base,487,base,'muted')+text(left,18,ts?'T, К':'p, кПа','muted','start')+text(489,305,ts?'S − S₁, кДж/К':'1/ρ, м³/кг','muted','end');
 const xy=(i,t)=>pos(at(i,t)).map(num);
 const paths=roman.map((_,i)=>Array.from({length:51},(_,j)=>xy(i,j/50).join(' ')).join(' L'));
 g+='<path d="M'+paths.join(' L')+' Z" fill="var(--cyan)" fill-opacity=".115"/>';
 for(let i=0;i<4;i++){
  const c=hues[i],[x,y]=xy(i,.52),[u,w]=xy(i,.51),angle=Math.atan2(y-w,x-u)*180/Math.PI;
  g+='<g fill="var(--'+c+')"><path stroke="currentColor" style="color:var(--'+c+')" fill="none" stroke-width="'+(i===index?4.7:2.3)+'" d="M'+paths[i]+'"/><path transform="translate('+x+' '+y+') rotate('+angle+')" d="M8 0L-6 -6L-4 0L-6 6Z"/></g>';
 }
 for(let i=0;i<4;i++){
  const [x,y]=xy(i,0),dx=ts?[-15,15,15,-15]:[16,12,13,-12],dy=ts?[-9,-9,14,14]:[2,-8,0,10];
  g+=dot(x,y,4.5,'ink')+text(x+dx[i],y+dy[i],i+1,'ink','middle',18)
 }
 if(ts)g+=text(273,139,'A = (T₁ − T₂) ΔS₁','aqua','middle',19)+text(273,168,fmt(model.work/1000)+' кДж','ink','middle',22);
 return {g,pos}
}
function piston(state,m,index){
 const x=58+288*state.v/m.volume[2],hot=index===0,cold=index===2,dir=index<2?1:-1;
 const blend=100*(state.T-m.cold)/(m.hot-m.cold);
 const gas='color-mix(in srgb,var(--pink) '+blend+'%,var(--cyan))';
 const wall=hot?'pink':cold?'cyan':'muted';
 let g='<path d="M365 23H55V106H365" fill="none" stroke="var(--muted)" stroke-width="4"/>'+
 '<rect x="57" y="25" width="'+(x-57)+'" height="79" fill="'+gas+'" opacity=".17"/>';
 for(let i=0;i<36;i++)g+='<circle cx="'+(58+(x-58)*(.04+.91*((i*13)%37)/37))+'" cy="'+(30+((i*19+Math.floor(i/6)*7)%69))+'" r="2" fill="'+gas+'" opacity=".76"/>';
 g+='<rect x="'+x+'" y="25" width="12" height="79" fill="var(--ink)" rx="2"/><path d="M'+(x+12)+' 64H410" stroke="var(--muted)" stroke-width="8"/>'+
 '<path d="M'+(x+14)+' 44h44m'+(dir>0?0:-44)+' 0l'+(-dir*8)+' -6m'+(dir*8)+' 6l'+(-dir*8)+' 6" stroke="var(--gold)" fill="none" stroke-width="2.5"/>'+
 '<path stroke="var(--'+wall+')" stroke-width="6" d="M49 22V107" stroke-dasharray="'+(hot||cold?'none':'3 3')+'"/>';
 if(cold||hot)g+=[40,64,88].map(y=>'<path transform="translate(29 '+y+') scale('+(hot?1:-1)+' 1)" d="M-15 0H15M8 -6L15 0L8 6" fill="none" stroke="var(--'+wall+')" stroke-width="2.3"/>').join('');
 return g+text(15,131,hot?'Q > 0 · нагреватель':cold?'Q < 0 · холодильник':'Q = 0 · теплоизоляция',wall,'start')+text(409,131,dir>0?'A > 0':'A < 0','gold','end');
}
function carnot(root,part){
 const range=(id,label,value,min,max,step)=>'<label>'+label+'<output for="cn-'+id+'"></output><input type="range" id="cn-'+id+'" value="'+value+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>';
 root.innerHTML='<p class="cn-intro">Какую часть полученного тепла газ превращает в работу за один оборот? Измените температуру холодильника и пройдите цикл по стрелкам.</p>'+
 '<div class="cn-stages">'+roman.map((s,i)=>'<button data-leg="'+i+'" style="--leg:var(--'+hues[i]+')"><b>'+s+'</b> '+stages[i]+'</button>').join('')+'</div>'+
 '<div class="cn-bench"><section><div class="cn-caption"><div><button data-plot="pv">p – 1/ρ</button><button data-plot="ts">T – S</button></div><span>КПД <output id="cn-eta"></output></span></div>'+
 '<svg class="cn-chart" viewBox="0 0 510 315" role="img" aria-label="Четыре последовательных состояния газа"><g></g><circle r="7" stroke="var(--bg)" stroke-width="2" fill="var(--ink)"/></svg>'+
 '<div class="cn-scrub"><button id="cn-run">▶ Пуск</button><input id="cn-time" aria-label="Ход цикла" type="range" min="0" max="400" value="32"><button id="cn-reset" aria-label="В начало цикла">↺</button></div></section>'+
 '<section class="cn-chamber"><h3 id="cn-name"></h3><svg viewBox="0 0 424 145" role="img" aria-label="Газ в цилиндре и направление движения поршня"></svg><div id="cn-live"></div><p id="cn-explain"></p><div class="cn-work"></div></section></div>'+
 '<div class="cn-knobs">'+range('hot','Нагреватель T₁',part==='31'?600:450,400,part==='31'?950:540,5)+range('cold','Холодильник T₂',300,275,360,5)+range('ratio','Расширение ρ₁/ρ₂',2,1.4,3.2,.1)+range('mass','Масса газа M',1,.5,3,.1)+'</div>'+
 '<details class="cn-assignment"><summary>Условие задачи 14.17</summary><p>'+Hydro.rich(Hydro.thermal.find(t=>t.title.startsWith('14.17.')).question)+'</p></details>'+
 '<h3 class="cn-balance">Баланс по участкам</h3><p>Работа A положительна, когда газ расширяется. Теплота Q положительна, когда тепло получает газ. На каждом участке ΔU = Q − A.</p>'+
 '<table class="cn-table"><thead><tr><th>Участок</th><th>ΔU, кДж</th><th>A, кДж</th><th>Q, кДж</th><th>ΔS, Дж/К</th></tr></thead><tbody></tbody></table>'+
 '<p id="cn-densities"></p><details class="cn-derive"><summary>Почему отношения плотностей равны и как найти КПД</summary></details>'+
 '<p class="cn-source">По задачнику «Механика сплошных сред в задачах» под ред. М. Э. Эглит, т. 1, с. 140 и т. 2, с. 84–85, рис. О.14.1. Столбец энтропии связан с задачей 15.1. В модели совершенный газ с постоянными R = 287 Дж/(кг·К), γ = 1,4 и начальной плотностью 1 кг/м³.</p>';
 const q=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
 q('.cn-derive').insertAdjacentHTML('beforeend',[
  'Масса постоянна, поэтому $V=M/\\rho$. На обеих адиабатах $T/\\rho^{\\gamma-1}=\\mathrm{const}$. Отсюда $\\rho_2/\\rho_3=\\rho_1/\\rho_4=(T_1/T_2)^{1/(\\gamma-1)}$. Перегруппируем множители и получим $r=\\rho_1/\\rho_2=\\rho_4/\\rho_3$.',
  'На изотермах температура не меняется. Из $p=MRT/V$ и $A=\\int p\\,dV$ получаем $Q_1=A_1=MRT_1\\ln r$ и $Q_3=A_3=-MRT_2\\ln r$. Изменения энтропии равны $Q_i/T_i$.',
  'На адиабатах $Q=0$ и $\\Delta S=0$. Тогда $A_2=-\\Delta U_2=Mc_v(T_1-T_2)$, а $A_4=-A_2$. Эти работы взаимно компенсируются.',
  'За цикл $\\Delta U=0$. Получаем $A=M R(T_1-T_2)\\ln r$ и $\\eta=A/Q_1=1-T_2/T_1$. Масса и степень расширения меняют работу, но сокращаются в отношении. Площадь на диаграмме давления дает работу на единицу массы. На диаграмме T – S площадь равна всей работе газа.'
 ].map(p=>'<p>'+Hydro.rich(p)+'</p>').join(''));
 if(part==='31'){
  q('.cn-intro').innerHTML='В начале нагреватель имеет температуру 600 К, холодильник — 300 К. Оставьте отношение объёмов прежним. До какой температуры нужно нагреть первый резервуар, чтобы удвоить работу? <strong id="cn-factor"></strong>';
  for(const k of ['cold','mass','ratio'])q('#cn-'+k).disabled=true;
 }
 const time=q('#cn-time'),run=q('#cn-run'),chart=q('.cn-chart'),body=q('tbody'),knobs=all('.cn-knobs input');
 const rows=all('[data-leg]'),plots=all('[data-plot]');
 let ts=part==="entropy",model,previous=-1,coords,frame;
 function paint(){
  const z=Number(time.value)/100,i=Math.min(3,Math.floor(z)),state=model.at(i,z-i);
  if(i!==previous){
   previous=i;
   const {g,pos}=diagram(model,ts,i);coords=pos;chart.firstElementChild.innerHTML=g;
   chart.setAttribute('aria-label',ts?'Температура и изменение энтропии за цикл':'Давление и удельный объем за цикл');
   rows.forEach((el,j)=>{el.setAttribute('aria-pressed',i===j);body.rows[j].classList.toggle('cn-now',i===j)});
   plots.forEach((el,j)=>el.setAttribute('aria-pressed',!!j===ts));
   q('#cn-name').textContent=roman[i]+' · '+stages[i];q('#cn-name').style.color='var(--'+hues[i]+')';
   q('#cn-explain').textContent=explanations[i];
  }
  const [x,y]=coords(state);chart.lastElementChild.setAttribute('cx',x);chart.lastElementChild.setAttribute('cy',y);
  q('.cn-chamber svg').innerHTML=piston(state,model,i);
  q('#cn-live').textContent=fmt(state.T,1)+' К  ·  '+fmt(state.p/1000,1)+' кПа  ·  '+fmt(state.rho,3)+' кг/м³';
  time.setAttribute('aria-valuetext',roman[i]+' · '+fmt((z-i)*100,0)+' %');
 }
 function reset(){
  const values=knobs.map((el,i)=>{const value=Number(el.value);el.previousElementSibling.value=fmt(value)+[' К',' К','',' кг'][i];return value});
  model=cycle(...values);
  if(part==='31')q('#cn-factor').textContent='Отношение работ A/A₀ = '+fmt((model.hot-300)/300,3);
  body.innerHTML=model.data.map((row,i)=>'<tr><th scope="row">'+(roman[i]||'Цикл')+'</th>'+row.map((x,j)=>'<td>'+signed(j===3?x:x/1000)+'</td>').join('')+'</tr>').join('');
  q('#cn-eta').textContent=fmt(model.eta*100,1)+' %';
  q('.cn-work').textContent='За цикл '+fmt(model.work/1000)+' кДж работы из '+fmt(model.data[0][2]/1000)+' кДж полученного тепла.';
  q('#cn-densities').textContent='Плотности ρ₁, ρ₂, ρ₃, ρ₄ в кг/м³ — '+model.volume.slice(0,4).map(v=>fmt(1/v,4)).join(' · ')+'. Оба отношения ρ₁/ρ₂ и ρ₄/ρ₃ равны '+fmt(model.r)+'.';
  previous=-1;paint()
 }
 function stop(){if(frame)cancelAnimationFrame(frame);frame=0;run.textContent='▶ Пуск'}
 run.onclick=()=>{
  if(frame)return stop();
  if(+time.value===400)time.value=0;
  const start=performance.now()-Number(time.value)*35;run.textContent='Ⅱ Пауза';
  function tick(now){
   if(!root.isConnected||!root.offsetWidth)return stop();
   const next=Math.min(400,Math.max(0,Math.floor((now-start)/35)));
   if(+time.value!==next){time.value=next;paint()}
   if(next===400)return stop();
   frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
 };
 q('#cn-reset').onclick=()=>{stop();time.value=0;paint()};
 time.oninput=()=>{stop();paint()};
 rows.forEach((el,i)=>el.onclick=()=>{stop();time.value=i*100;paint()});
 plots.forEach((el,i)=>el.onclick=()=>{ts=!!i;previous=-1;paint()});
 knobs.forEach(el=>el.oninput=reset);reset()
}
function open(root,route){
 if(window.Eglit)return Eglit.experiment(root,route);
 const [id,part]=route.split('/');
 const index=list.findIndex(d=>d[0]===id),[,no,title,mount]=list[index];
 root.innerHTML='<nav class="book-nav" aria-label="Опыты из задачника Эглит">'+list.map(([hash,n,label])=>'<a href="#'+hash+'" aria-current="'+(hash===id?'page':'false')+'"><span>'+n+'</span> '+label+'</a>').join('')+'</nav><div class="book-heading"><span>Эглит · № '+no+'</span><h2>'+title+'</h2></div><div class="book-page"></div>';
 mount(root.querySelector('.book-page'),part);
 const next=list[(index+1)%list.length];
 root.insertAdjacentHTML('beforeend','<div class="book-end"><a href="#'+(index===1?'atlas/viscosity':index===0?'lecture-24':index===4?'lecture-3':'lecture-17')+'">'+(index===1?'Две ветви вязкости':'К лекции')+'</a><a href="#'+next[0]+'">'+next[2]+' →</a></div>')
}
const tags=[
 'газ температура работа кпд энтропия 15.1',
 '14.21 14.22 14.23 температура сдвиг куэтта диссипация вода масло',
 'давление вращение жидкости параболоид',
 'плотность архимед шарнир гидростатика момент',
 'волны колебания дисперсия глубина скорость мелководье'
];
function find(query,normalize){
 const words=normalize(query).split(' ').filter(word=>!['задача','задачи'].includes(word));
 const ref=normalize(query).match(/^(?:задача )?(\d{1,3}) (\d{1,2})$/);
 return list.filter(([,number,title],i)=>{
  const source=normalize('Эглит опыт '+number+' '+title+' '+tags[i]);
  if(ref)return (' '+source+' ').includes(' '+ref[1]+' '+ref[2]+' ');
  return words.every(w=>source.includes(w));
 }).map(([id,number,title])=>{
  const route=id==='heating'&&/14 (21|23)/.test(normalize(query))?id+'/'+normalize(query).match(/14 (21|23)/)[1]
    :id==='carnot'&&/15 1|энтроп/.test(normalize(query))?'carnot/entropy':id;
  return [route,number,title];
 })
}
window.BookLab={list,open,cycle,find};
})();
