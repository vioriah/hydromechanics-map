// Интерактивные разборы задач из глав 1–3. Все рисунки строятся по текущим параметрам.
window.EglitMotion=(()=>{
'use strict';
const {sin,cos,sqrt,PI,abs,log,exp,hypot}=Math,deg=PI/180;
const [rose,ice,sun,lilac,sage,ink,grey,pale,panel,surface]=['pink','cyan','gold','lilac','sage','ink','muted','divider','panel','surface'].map(c=>'var(--'+c+')');
const number=Array.from({length:7},(_,i)=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:i}));
const fmt=(x,d=2)=>number[d].format(abs(x)<.5*10**(-d)?0:x).replace('-','−');
const sign=(x,d=2)=>(x>=.5*10**(-d)?'+':'')+fmt(x,d);
const render=s=>katex.renderToString(s,{throwOnError:true,strict:'ignore'});
const expr=(s,...v)=>'<div class="em-math">'+render(String.raw(s,...v))+'</div>';
const para=(s,...v)=>'<p>'+String.raw(s,...v).replace(/\$([^$]+)\$/g,(_,f)=>render(f))+'</p>';
const txt=(x,y,s,c=grey,anchor='middle',size=17)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="'+anchor+'" fill="'+c+'">'+s+'</text>';
const tag=(s,c)=>'<span style="--em-c:'+c+'">'+s+'</span>';
const rect=(x,y,w,h,c,a=1,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" opacity="'+a+'"/>';
const dot=(x,y,r,c,a=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" opacity="'+a+'"/>';
const path=(d,c=ink,w=2,fill='none',extra='')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="'+fill+'" stroke-linejoin="round" stroke-linecap="round" '+extra+'/>';
const line=(x,y,u,v,c=pale,w=1.5,dash=false)=>path('M'+[x,y]+'L'+[u,v],c,w,'none',dash?'stroke-dasharray="5 6"':'');
const curve=(fn,a,b,n=100)=>'M'+Array.from({length:n+1},(_,i)=>fn(a+(b-a)*i/n).map(k=>k.toFixed(2))).join('L');
function arrow(x,y,u,v,c,w=2.6){
 const a=Math.atan2(v-y,u-x),l=hypot(v-y,u-x);
 if(l<.3)return '';
 const at=d=>[u-Math.min(.42*l,8)*cos(a+d),v-Math.min(.42*l,8)*sin(a+d)];
 return line(x,y,u,v,c,w)+path('M'+at(.56)+'L'+[u,v]+'L'+at(-.56),c,w)
}
const knob=(key,label,min,max,value,step=1,unit='',format=null)=>({key,label,min,max,value,step,unit,format});
const format=(k,v)=>k.format?k.format(v):fmt(v,4)+k.unit;
// Прямая ссылка из условия выбирает нужный вариант и начальное положение.
const startAt={
 '1.10':[{w:1.5},'Сравните два значения частоты. Одинакова ли скорость движения по одной и той же окружности?'],
 '1.12':[{angle:90},'Сравните ускорения частиц в однородном ветре и в стационарном потоке на вкладке «Эллипс».'],
 '4.10':[{angle:90},'Проследите за смещением точки, которая до сдвига лежала на вертикальной оси.'],
 '4.11':[{angle:0},'Начните с отрезков вдоль осей. Для каких еще направлений длина сохраняется?'],
 '4.12':[{a:1.25},'Сравните площади двух фигур. Как ведет себя объем, если поперечное сечение меняет форму, а толщина остается прежней?'],
 '4.25':[{a:1,angle:90},'На сетке следите за двумя прямыми через центр. Как изменяется угол между ними?'],
 '4.36':[{a:1,angle:90},'Сравните скорость поворота отрезка со скоростью вращения частицы −0,5 рад/с. Обратите внимание на текущий угол.'],
 '9.10':[{a:0},'Найдите два направления нормали, при которых касательная составляющая исчезает.'],
 '9.19':[{a:45},'Проверьте, где достигается максимум касательного напряжения и как он меняется при изменении радиуса круга.']
};
const pack=(id,title,numbers,page,modes,draw,explain)=>{
 const list=numbers.split(' ');
 function mount(root,number){
  const section=document.createElement('section');
  section.className='em-lab';
  root.replaceChildren(section);
  const choose=modes.findIndex(m=>m.numbers?.includes(String(number)));
  let current=choose<0?0:choose,raf=0;
  const tabs=modes.length===1?'':'<div class="em-tabs" role="group" aria-label="Вариант опыта">'+modes.map((m,i)=>'<button data-em-mode="'+i+'">'+m.name+'</button>').join('')+'</div>';
  section.innerHTML=tabs+'<div class="em-intro"></div><div class="em-pair"><div class="em-drawing"><div class="em-head"></div><svg viewBox="0 0 524 290" role="img"></svg><div class="em-key"></div></div><div class="em-controls"><div class="em-knobs"></div><div class="em-actions"></div><dl class="em-stats"></dl></div></div><div class="em-take"></div><details class="em-details"><summary>Как это вычислить</summary><div></div></details><p class="em-source">По задачнику под ред. М. Э. Эглит · т. 1, с. '+page+' · № '+list.join(', ')+'</p>';
  const q=s=>section.querySelector(s),svg=q('svg'),tabsList=section.querySelectorAll('[data-em-mode]');
  const knobs=q('.em-knobs'),actions=q('.em-actions'),stats=q('dl'),head=q('.em-head'),key=q('.em-key'),take=q('.em-take');
  let fields={},m,values,play;
  function redraw(){
   const out=draw(values,current);
   svg.innerHTML=out.g;
   svg.setAttribute('aria-label',out.alt||title);
   head.innerHTML='<span>'+out.label+'</span><strong>'+out.value+'</strong>';
   stats.innerHTML=out.rows.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('');
   if(take.innerHTML!==out.note)take.innerHTML=out.note;
   const legend=out.tags.map(args=>tag(...args)).join('');
   if(key.innerHTML!==legend)key.innerHTML=legend
  }
  function change(k,v){
   const field=fields[k];
   field.input.value=v;
   values[k]=Number(field.input.value);
   field.output.value=format(field.spec,values[k]);
   field.input.setAttribute('aria-valuetext',field.output.value);
  }
  function stop(){
   if(raf)cancelAnimationFrame(raf);
   raf=0;
   if(play)play.textContent='Пуск'
  }
  function setup(){
   stop();m=modes[current];fields={};values={};
   tabsList.forEach((b,i)=>b.setAttribute('aria-pressed',i===current));
   const [defaults,prompt]=(current===0&&startAt[number])||[{},''];
   q('.em-intro').innerHTML=prompt?'<p>'+prompt+'</p>':m.ask;
   q('.em-details>div').innerHTML=explain(current);
   knobs.innerHTML=m.knobs.map(k=>'<label><span>'+k.label+'</span><output></output><input type="range" min="'+k.min+'" max="'+k.max+'" step="'+k.step+'" aria-label="'+k.label+'"></label>').join('');
   actions.innerHTML=(m.play?'<button data-em-play>Пуск</button>':'')+(m.presets||[]).map(([s],i)=>'<button data-em-preset="'+i+'">'+s+'</button>').join('')+'<button data-em-reset>Сначала</button>';
   m.knobs.forEach((spec,i)=>{
    const input=knobs.children[i].querySelector('input'),output=input.previousElementSibling;
    fields[spec.key]={input,output,spec};
    change(spec.key,defaults[spec.key]??spec.value);
    input.oninput=()=>{if(spec.key===m.play)stop();change(spec.key,input.value);redraw()}
   });
   actions.querySelectorAll('[data-em-preset]').forEach((b,i)=>b.onclick=()=>{
    stop();for(const [k,v] of Object.entries(m.presets[i][1]))change(k,v);redraw()
   });
   actions.querySelector('[data-em-reset]').onclick=()=>{stop();for(const k of m.knobs)change(k.key,defaults[k.key]??k.value);redraw()};
   play=actions.querySelector('[data-em-play]');
   if(play)play.onclick=()=>{
    if(raf){stop();return}
    const {min,max,step}=fields[m.play].spec,start=values[m.play]===max?min:values[m.play],now=performance.now();
    play.textContent='Пауза';
    function tick(t){
     if(!root.isConnected||!root.offsetWidth||!section.isConnected){stop();return}
     const v=Math.min(max,start+Math.floor(Math.max(0,t-now)/m.duration*(max-min)/step)*step);
     if(v!==values[m.play]){change(m.play,v);redraw()}
     if(v>=max-1e-8){stop();return}
     raf=requestAnimationFrame(tick)
    }
    raf=requestAnimationFrame(tick)
   };
   redraw()
  }
  tabsList.forEach((b,i)=>b.onclick=()=>{if(i!==current){current=i;setup()}});
  setup()
 }
 return {id:'motion-'+id,title,numbers:list,mount}
};
const labs=[];
const angle=()=>knob('angle','Фаза движения',0,360,54,1,'°');

labs.push(pack('path','Траектория и линия тока','1.11 1.10 1.12','17',[
 {name:'Меняющийся ветер',numbers:['1.10','1.12'],ask:para`В каждой точке ветер дует одинаково, но со временем поворачивает. Что нарисует движущаяся пылинка? Сравните ее след и линию тока, построенную в тот же момент.`,knobs:[angle(),knob('w','Частота поворота ω',.5,3,1,.1,' рад/с')],play:'angle',duration:6500},
 {name:'Эллипс',ask:para`Скорость по горизонтали пропорциональна высоте, по вертикали — смещению от оси. Меняйте отношение коэффициентов и сравните главные диаметры траектории.`,knobs:[angle(),knob('q','Отношение B / A',.25,2.25,.64,.01)],play:'angle',duration:6500,presets:[['Окружность',{q:1}]]},
 {name:'Винтовая линия',ask:para`К вращению вокруг оси добавим перенос вдоль нее. На какое расстояние частица поднимется за один оборот?`,knobs:[angle(),knob('u','Осевая скорость',0,1,.4,.05,' м/с')],play:'angle',duration:6500,presets:[['Без переноса',{u:0}]]}
],({angle,w,q,u},mode)=>{
 const a=angle*deg,W=mode===0?w:mode===1?sqrt(q):1,t=a/W;
 const xy=mode===2?r=>[100+324*u*r/(2*PI)+44*cos(r),150-88*sin(r)]:r=>[262+88*cos(r),145-88*(mode?sqrt(q):1)*sin(r)];
 const [x,y]=xy(a);
 let g='';
 if(mode===0){
  for(let i=-6;i<=6;i++){
   const d=i*44,bx=262+d*cos(a),by=145-d*sin(a);
   g+=line(bx+315*sin(a),by+315*cos(a),bx-315*sin(a),by-315*cos(a),pale,1.2);
   for(let j=-2;j<=2;j++){
    const px=bx+j*106*sin(a),py=by+j*106*cos(a);
    g+=arrow(px+12*sin(a),py+12*cos(a),px-12*sin(a),py-12*cos(a),pale,1.6)
   }
  }
  g+=path(curve(xy,0,2*PI),rose,1.7,'none','stroke-dasharray="5 5"')+line(262,145,x,y,pale,2,true)+dot(262,145,3,grey)+line(x+315*sin(a),y+315*cos(a),x-315*sin(a),y-315*cos(a),ice,2)+arrow(x,y,x-44*sin(a),y-44*cos(a),ice,3)
 }else{
  if(mode===1){
   for(const k of [.35,.65,1.35,1.65,2.1])g+=path(curve(r=>[262+k*88*cos(r),145-k*88*sqrt(q)*sin(r)],0,2*PI),pale,1.2);
   g+=line(36,145,488,145,pale,1,true)+line(262,12,262,278,pale,1,true)
  }else{
   for(let i=0;i<=6;i++)g+=path(curve(a=>[100+324*i/6+44*cos(a),150-88*sin(a)],0,2*PI),pale,1.1);
   g+=arrow(50,150,480,150,grey,1.5)+txt(490,156,'z')
  }
  g+=path(curve(xy,0,2*PI),ice,6);
  const [dx,dy]=xy(a+.001),len=hypot(dx-x,dy-y);
  g+=arrow(x,y,x+32*(dx-x)/len,y+32*(dy-y)/len,sun)
 }
 g+=path(curve(xy,0,a),rose,3.4)+dot(x,y,8,surface)+dot(x,y,5.5,sun);
 return {g,label:'Время от старта',value:fmt(t)+' с',rows:mode===0?[['Радиус','1 м'],['Скорость',fmt(w)+' м/с'],['Ускорение',fmt(w*w)+' м/с²']]:mode===1?[['Горизонтальная полуось','1 м'],['Вертикальная полуось',fmt(sqrt(q))+' м'],['Период',fmt(2*PI/W)+' с'],['Ускорение',fmt(q*hypot(cos(a),sqrt(q)*sin(a)))+' м/с²']]:[['Радиус','1 м'],['Шаг винта',fmt(2*PI*u)+' м'],['Смещение вдоль оси',fmt(u*t)+' м']],
  note:['Мгновенные линии тока прямые. Пылинка описывает окружность. Измените частоту при том же радиусе и убедитесь, что по форме траектории нельзя определить скорость. Здесь V = ω · 1 м.','Поле не меняется со временем. Ускорение направлено к центру эллипса. Линия тока совпадает с траекторией. В расчете A = 1 с⁻¹.','Проекция показана схематически, один оборот занимает 2π секунд. При нулевой осевой скорости частица остается в одном поперечном сечении.'][mode]+' Пуск воспроизводит один оборот за 6,5 с экранного времени.',
  tags:[['Пройденный путь',rose],['Линия тока',ice],['Частица',sun]]}
},i=>[
 para`Для данной фазы $a=\omega t$ имеем $\vec v=(-V\sin a,V\cos a,0)$. Все векторы параллельны. Интегрирование скорости одной частицы дает окружность с центром $(x_c,y_c)$.`+
 expr`x=x_c+\frac{V}{\omega}\cos a,\quad y=y_c+\frac{V}{\omega}\sin a`+
 para`У всех частиц одна скорость в каждый момент, но ее направление меняется. Модуль ускорения равен $V\omega$.`,
 para`Пусть $\dot x=-Ay$, $\dot y=Bx$. Производная $Bx^2+Ay^2$ по времени равна нулю. Линия, проходящая через $(1,0)$, имеет уравнение`+
 expr`Bx^2+Ay^2=B,\qquad \ddot x=-ABx,\quad\ddot y=-ABy.`+
 para`Если $A=B$, обе полуоси равны. Поворот вектора скорости происходит даже в стационарном поле.`,
 para`При $\dot x=-\omega y$, $\dot y=\omega x$, $\dot z=u$ частица за время $2\pi/\omega$ делает один оборот. В данном опыте $\omega=1$ рад/с.`+
 expr`x=r\cos(\omega t),\quad y=r\sin(\omega t),\quad z=z_0+ut`+
 para`Шаг винтовой линии равен $2\pi u/\omega$.`
][i]));

labs.push(pack('shear','Какие волокна растянутся при сдвиге','4.9 4.10 4.11 4.12 4.25 4.36','55–56, 59, 62',[{
 ask:para`На круглом участке материала начертим сетку и выберем радиус. Верхние слои смещаются относительно нижних на долю $a$ высоты. Поверните исходный радиус и найдите направление, в котором его длина сохранится.`,
 knobs:[knob('a','Сдвиг a',-1.5,1.5,.8,.05),knob('angle','Начальный угол',0,180,70,1,'°')],
 presets:[['Вдоль x',{angle:0}],['Вдоль y',{angle:90}],['Без сдвига',{a:0}]]
}],({a,angle})=>{
 const b=angle*deg,U=cos(b)+a*sin(b),V=sin(b),L=hypot(U,V);
 const map=(x,y)=>[262+95*(x+a*y),145-95*y];
 let g='';
 for(let i=-4;i<=4;i++){
  const r=i/4;
  g+=line(...map(-1,r),...map(1,r),pale,i===0?2:1)+line(...map(r,-1),...map(r,1),pale,i===0?2:1)
 }
 g+=path(curve(t=>[262+95*cos(t),145-95*sin(t)],0,2*PI),grey,1.6,'none','stroke-dasharray="5 6"');
 g+=path(curve(t=>map(cos(t),sin(t)),0,2*PI),ice,2.8);
 g+=arrow(262,145,262+95*cos(b),145-95*sin(b),sun,4)+arrow(262,145,...map(cos(b),sin(b)),rose,3)+dot(262,145,4,ink);
 const max=(sqrt(a*a+4)+abs(a))/2;
 return {g,label:'Изменение длины',value:sign(100*(L-1))+' %',rows:[['Площадь и объем','без изменения'],['Растяжение отрезка',fmt(L,3)+' ×'],['Главные растяжения',fmt(max,3)+' / '+fmt(1/max,3)],['Текущий угол β',fmt(Math.atan2(V,U)/deg,1)+'°'],['Поворот при ȧ = 1 с⁻¹',fmt(-((V/L)**2),3)+' рад/с']],
 note:abs(a)<1e-9?'При нулевом сдвиге сетка прямоугольная. Все радиусы сохраняют длину.':'По горизонтали длина сохраняется. Вторая такая прямая проходит под углом '+fmt(Math.atan2(2,-a)/deg,1)+'°. Хотя фигура вытягивается, ее площадь не меняется.',
 tags:[['Окружность после сдвига',ice],['Радиус до',sun],['Радиус после',rose]]}
},()=>para`Материальная точка $(X,Y,Z)$ переходит в $(X+aY,Y,Z)$. В обоих описаниях смещение вдоль $x$ равно $aY=ay$. Базис сетки в плоскости составляют $(1,0)$ и $(a,1)$. Матрица их скалярных произведений равна $\mathbf F^{\mathsf T}\mathbf F$.`+
 expr`\mathbf F=\begin{pmatrix}1&a\\0&1\end{pmatrix},\quad \det\mathbf F=1,\quad\frac{\Delta V}{V_0}=0`+
 para`Для отрезка под углом $\alpha$ найдем квадрат новой длины. Если он равен единице, длина сохранилась.`+
 expr`L^2=(\cos\alpha+a\sin\alpha)^2+\sin^2\alpha`+
 expr`L^2-1=a\sin\alpha(2\cos\alpha+a\sin\alpha)`+
 para`Вдоль третьей оси деформации нет. В плоскости тензоры Грина и Альманси равны`+
 expr`\mathbf G=\tfrac12\begin{pmatrix}0&a\\a&a^2\end{pmatrix},\quad\mathbf A=\tfrac12\begin{pmatrix}0&a\\a&-a^2\end{pmatrix}.`+
 para`При малом сдвиге отбрасываем $a^2$. Вектор угловой скорости частицы имеет компоненту $-\dot a/2$ вдоль $z$. Для радиуса с текущим углом $\beta$ скорость поворота равна $-\dot a\sin^2\beta$. Она равна нулю вдоль $x$ и $-\dot a$ вдоль $y$. При $\beta=45^\circ$ она совпадает с угловой скоростью частицы.`));

labs.push(pack('channel','Уровень между двумя створами','8.11','92',[{
 ask:para`Рассмотрим участок прямого канала длиной 10 м и шириной 1 м. Глубина вначале 2 м. Задайте расходы через оба створа и проследите за уровнем воды. На этом участке расход меняется линейно по длине.`,
 knobs:[knob('qin','Входит',0,3,2.5,.1,' м³/с'),knob('qout','Выходит',0,3,1,.1,' м³/с'),knob('t','Время',0,5,2,.02,' с')],play:'t',duration:5000,
 presets:[['Равный расход',{qin:2,qout:2}],['Спад',{qin:1,qout:3}]]
}],({qin,qout,t})=>{
 const dh=(qin-qout)/10,h=2+t*dh,y=238-50*h;
 let g=rect(0,y,524,238-y,ice,.11)+rect(110,y,304,238-y,ice,.12)+line(0,y,524,y,ice,3)+line(0,238,524,238,ink,4)+line(0,138,524,138,grey,1.5,true);
 for(let x of [110,414])g+=line(x,36,x,240,rose,2,true);
 for(let x=8;x<515;x+=16)g+=line(x,241,x-8,248,pale,1.2);
 for(let i=0;i<3;i++){
  const k=y+(238-y)*(i+.5)/3;
  g+=arrow(110-14*qin,k,110+14*qin,k,sun,2.8)+arrow(414-14*qout,k,414+14*qout,k,sun,2.8)
 }
 g+=txt(110,23,'Вход',sun)+txt(414,23,'Выход',sun)+txt(262,275,'10 м',ink)+line(185,270,110,270)+line(339,270,414,270)+txt(262,y-12,'h = '+fmt(h)+' м',ice);
 return {g,label:'Объем воды',value:fmt(10*h)+' м³',rows:[['Скорость уровня',sign(dh)+' м/с'],['Скорость на входе',fmt(qin/h)+' м/с'],['Скорость на выходе',fmt(qout/h)+' м/с']],
 tags:[['Створы',rose],['Уровень',ice],['Расход',sun]],
 note:dh===0?'Сколько воды входит, столько и выходит. Уровень постоянен.':'Каждую секунду объем '+(dh>0?'увеличивается':'уменьшается')+' на '+fmt(abs(qin-qout))+' м³. При постоянном расходе скорость воды в створе меняется вместе с глубиной.'}
},()=>para`Глубина $H=h(x)+\zeta(x,t)$ складывается из расстояния от дна до исходного уровня и смещения поверхности. Расход на единицу ширины $q=H\bar v_x$, где $\bar v_x$ — средняя скорость по глубине. Для единичной ширины закон сохранения объема дает`+
 expr`\frac{d}{dt}\int_{x_1}^{x_2}H\,dx=q(x_1,t)-q(x_2,t).`+
 para`Сближая два створа, получаем локальную форму уравнения. Дно неподвижно, поэтому $\partial_t H=\partial_t\zeta$.`+
 expr`\frac{\partial\zeta}{\partial t}+\frac{\partial}{\partial x}\big[(h+\zeta)\bar v_x\big]=0.`+
 para`Здесь дно плоское, ширина $b$, длина участка $L$. При линейном изменении расхода $Q=bq$ уровень меняется равномерно по длине.`+
 expr`\frac{dH}{dt}=\frac{Q_\text{вх}-Q_\text{вых}}{bL}.`));


labs.push(pack('stress','Напряжение на повернутой площадке','9.17 9.19 9.10','97, 99–100',[{
 ask:para`Поворачивайте нормаль в плоскости двух крайних главных напряжений. Слева видно, как сила на единицу площади раскладывается на нормальную и касательную составляющие. Справа та же пара величин задает точку на круге Мора.`,
 knobs:[knob('a','Угол нормали',0,180,30,1,'°'),knob('m','Среднее крайних',-5,5,2,.5,' МПа'),knob('r','Полуразность',0,6,4,.5,' МПа')],
 presets:[['Главная ось',{a:0}],['Максимум сдвига',{a:45}],['Без сдвига',{r:0}]]
}],({a,m,r})=>{
 const b=deg*a,c=cos(b),s=sin(b),p1=m+r,p3=m-r,normal=m+r*cos(2*b),tau=-r*sin(2*b);
 const k=87/Math.max(1,abs(p1),abs(p3)),n=[130+k*normal*c,140-k*normal*s],v=[130+k*p1*c,140-k*p3*s];
 let g=txt(130,24,'Площадка',ink)+txt(390,24,'Круг Мора',ink);
 g+=line(29,140,231,140,pale,1,true)+line(130,39,130,241,pale,1,true)+line(130-90*s,140-90*c,130+90*s,140+90*c,grey,4);
 g+=arrow(130,140,130+99*c,140-99*s,lilac,2)+arrow(130,140,...v,sun,4.5)+arrow(130,140,...n,ice,2.5)+arrow(...n,...v,rose,2.5)+dot(...v,4,sun)+dot(130,140,3,ink);
 const scale=88/Math.max(1,r),x=390+(normal-m)*scale,y=140-tau*scale;
 g+=line(258,24,258,265,pale,1)+arrow(278,140,504,140,grey,1.2)+txt(503,161,'σ')+line(390,40,390,240,pale,1,true);
 g+=path(curve(t=>[390+r*scale*cos(t),140+r*scale*sin(t)],0,2*PI),lilac,2)+line(390,140,x,y,ink,1.7)+line(390,140,x,140,ice,3)+line(x,140,x,y,rose,3)+dot(390,140,3.5,ink)+dot(x,y,6,sun);
 g+=txt(130,270,'α = '+a+'°',grey)+txt(390,270,'2α = '+2*a+'°',grey);
 return {g,label:'Модуль касательного напряжения',value:fmt(abs(tau))+' МПа',
 rows:[['Главные p₁ и p₃',fmt(p1)+' и '+fmt(p3)+' МПа'],['Нормальное σ',fmt(normal)+' МПа'],['Касательное τ',fmt(tau)+' МПа'],['Максимум |τ|',fmt(r)+' МПа']],
 tags:[['Нормаль',lilac],['Вектор напряжения',sun],['Нормальная часть',ice],['Касательная часть',rose]],
 note:r===0?'Все главные напряжения равны. Круг стянулся в точку. Касательного напряжения нет на любой площадке.':'При повороте нормали на 45° точка проходит четверть круга. Наибольший модуль касательного напряжения равен радиусу. Центр круга соответствует среднему крайних напряжений.'}
},()=>para`В главных осях тензор диагонален. Пусть $p_1\ge p_2\ge p_3$. Проекция вектора напряжений $\vec t=\mathbf P\vec n$ на единичную нормаль и длина оставшейся части равны`+
 expr`\sigma=\sum_i p_i n_i^2,\qquad |\tau|=\sqrt{\sum_i p_i^2n_i^2-\sigma^2}.`+
 para`Так как $\sum n_i^2=1$, нормальное напряжение лежит между $p_3$ и $p_1$ и достигает границ на главных площадках. На рисунке $n_1=\cos\alpha$, $n_2=0$, $n_3=\sin\alpha$. Ось касательной направлена в сторону увеличения угла.`+
 expr`m=\frac{p_1+p_3}{2},\quad r=\frac{p_1-p_3}{2},\quad \sigma=m+r\cos2\alpha,\quad\tau=-r\sin2\alpha`+
 para`Даже для произвольной нормали имеем $(\sigma-m)^2+\tau^2=\sum_i(p_i-m)^2 n_i^2\le r^2$. Равенство $|\tau|=r$ возможно при $\sigma=m$ на показанных площадках под 45° и 135°.`));

const support=Math.sqrt(81*9.81/10);
labs.push(pack('jet','Удержит ли струя платформу','11.4','112',[{
 ask:para`Водяная струя площадью 0,01 м² ударяет снизу в горизонтальную плиту. Подберите скорость так, чтобы сила воды уравновесила вес клоуна вместе с платформой — 81 кгс. Затем наклоните струю и попробуйте удержать равновесие.`,
 knobs:[knob('angle','Угол к плите',20,90,90,1,'°'),knob('v','Скорость струи',2,18,7,.01,' м/с')],
 presets:[['Вертикально, равновесие',{angle:90,v:Math.round(100*support)/100}],['Наклонная струя',{angle:35,v:12}]]
}],({v,angle})=>{
 const b=angle*deg,F=10*v*v*sin(b),weight=81*9.81,threshold=support/sqrt(sin(b)),frac=(1+cos(b))/2;
 const len=Math.min(188,150/sin(b)),x=262-len*cos(b),y=120+len*sin(b);
 let g=rect(31,100,462,11,grey,1,3);
 g+=line(x,y,262,120,ice,17)+line(262,120,38,120,ice,17*(1-frac))+line(262,120,486,120,ice,17*frac);
 for(let j=1;j<5;j++){
  const start=j/5*len,l=v*.94;
  g+=arrow(262-start*cos(b),120+start*sin(b),262-(start-l)*cos(b),120+(start-l)*sin(b),surface,2)
 }
 g+=arrow(324,141,453,141,ice,1.8);
 if(frac<.95)g+=arrow(200,141,71,141,ice,1.8);
 g+=path('M243 98L261 73L282 98M257 60L228 48M267 60L295 48',ink,4)+path('M262 46L247 77H277Z',lilac,2,lilac)+dot(262,38,12,sun)+dot(272,39,4,rose)+path('M251 29L256 9L271 26Z',rose,2,rose)+dot(256,9,3,ink);
 const k=83/Math.max(F,weight);
 g+=arrow(185,96,185,96-F*k,ice,4)+arrow(340,14,340,14+weight*k,rose,4)+txt(173,47,'R',ice,'end',20)+txt(356,47,'P',rose,'start',20);
 g+=txt(497,264,'α = '+angle+'°',sun,'end');
 return {g,label:'Сила воды',value:fmt(F,1)+' Н',rows:[['Вес P',fmt(weight,1)+' Н'],['Скорость для равновесия',fmt(threshold)+' м/с'],['Расход',fmt(10*v,1)+' л/с'],['Доля потока вправо¹',fmt(100*frac,1)+' %']],
 tags:[['Действие струи R',ice],['Вес P',rose]],
 note:(abs(v-threshold)<=.005?'При этой скорости силы уравновешены в пределах округления.':F<weight?'Вес превышает силу воды. Увеличьте скорость или приблизьте угол к прямому.':'Силы воды достаточно, чтобы платформа начала подниматься.')+' Показан момент при неподвижной плите. ¹ Доли струи рассчитаны для плоской модели из пункта б.'}
},()=>para`Считаем жидкость идеальной, давление снаружи и в свободной струе одинаковым. За секунду поступает масса $\rho Sv$. После удара нормальная составляющая скорости $v\sin\alpha$ исчезает, поэтому при $\rho=1000$ кг/м³`+
 expr`R=\rho S v^2\sin\alpha,\qquad v_*=\sqrt{\frac{P}{\rho S\sin\alpha}}.`+
 para`Для плоской струи в отсутствие потерь скорость после разделения сохраняется. Пусть $f$ — доля ушедшей вправо воды. Сохраняя касательную составляющую потока импульса, найдем доли и отношение толщин к исходной.`+
 expr`f-(1-f)=\cos\alpha,\qquad f=\frac{1+\cos\alpha}{2}.`));


// Одномерная теплопроводность. Fo = χt / h². Относительная температура
// (T − T₀) / (T₁ − T₀). Сверху нулевой поток или полубесконечная среда.
function heat(x,f,semi=false){
 if(!x)return 1;
 if(!f)return 0;
 if(semi){
  const z=x/(2*sqrt(f)),b=1/(1+.3275911*z);
  return (((((1.061405429*b-1.453152027)*b)+1.421413741)*b-.284496736)*b+.254829592)*b*exp(-z*z)
 }
 let sum=0;
 for(let i=0;i<80;i++){
  const k=(i+.5)*PI,v=2*exp(-k*k*f)/k;
  if(v<1e-10)break;
  sum+=v*sin(k*x)
 }
 return 1-sum
}
function timeAt(target){
 let lo=0,hi=4;
 for(let j=0;j<40;j++){
  const mid=(lo+hi)/2;
  if(heat(1,mid)<target)lo=mid;else hi=mid
 }
 return hi
}
const foKnob=()=>knob('fo','Время χt / h²',0,1.2,.23,.005);
labs.push(pack('slab','Тонкий слой или толстый','14.25 14.24','142',[
 {name:'Толщина слоя',ask:para`По условию задачи о двух сковородах сравним нагрев одной толстой котлеты и нескольких тонких по очереди. Снизу температура постоянна, сверху тепло не уходит. Показано, как меняются температуры в двух образцах за одно и то же время.`,
 knobs:[foKnob(),knob('n','Число тонких слоев',2,5,2),knob('goal','Цель на верхней границе',20,85,60,5,' %')],play:'fo',duration:10000},
 {name:'Полупространство',numbers:['14.24'],ask:para`В начальный момент поверхность нагрели и сохраняют ее температуру постоянной. Насколько глубоко проникнет тепло? За единицу длины возьмем произвольный отрезок $h$.`,
 knobs:[foKnob(),knob('z','Глубина z / h',0,3,.7,.01)],play:'fo',duration:10000}
],({fo,n,goal,z},mode)=>{
 const color=s=>'color-mix(in srgb,'+rose+' '+Math.min(100,Math.max(0,100*s))+'%,'+ice+')';
 const pct=v=>fmt(100*v,1)+' %';
 let g='';
 if(mode===0){
  const target=timeAt(goal/100),u=heat(1,fo),v=heat(1,fo*n*n);
  for(const [x,k] of [[40,1],[292,n]]){
   const h=170/k;
   for(let i=0;i<85;i++)g+=rect(x,234-h*(i+1)/85,190,h/85+.4,color(heat((i+.5)/85,fo*k*k)));
   g+=line(x-6,239,x+196,239,rose,7)+line(x,229-h,x+190,229-h,grey,1.8,true)+txt(x+95,215-h,pct(k===1?u:v),ink)+txt(x+95,273,k===1?'Толщина h':'Толщина h / '+n,grey);
  }
  return {g,label:'Выгода по времени',value:fmt(n)+' ×',rows:[['Один толстый слой',fmt(target,3)+' t₀'],['Один тонкий',fmt(target/n**2,3)+' t₀'],['Все тонкие по очереди',fmt(target/n,3)+' t₀']],
  tags:[['Начальная температура',ice],['Температура плиты',rose]],note:'Проценты показывают долю нагрева от начальной температуры до температуры плиты. За единицу времени взято t₀ = h²/χ. На последовательный нагрев всех тонких порций уходит '+fmt(100/n,1)+' % времени нагрева одной толстой. Время на смену порций не учитывается.'}
 }
 for(let i=0;i<120;i++)g+=rect(48+i*3.6,212,3.95,30,color(heat((i+.5)/40,fo,true)));
 g+=line(48,28,48,198)+line(48,198,480,198)+txt(41,39,'1',grey,'end')+txt(41,199,'0',grey,'end');
 const xy=x=>[48+144*x,198-165*heat(x,fo,true)];
 for(let i=0;i<=3;i++)g+=txt(48+144*i,271,i?i+'h':'0');
 g+=path(curve(xy,0,3,150),rose,3)+line(xy(z)[0],32,xy(z)[0],244,sun,1.5,true)+dot(...xy(z),6,sun);
 return {g,label:'Степень нагрева',value:pct(heat(z,fo,true)),rows:[['На поверхности','100 %'],['На глубине h',pct(heat(1,fo,true))],['На глубине 2h',pct(heat(2,fo,true))]],
 tags:[['Датчик',sun],['Профиль нагрева',rose]],note:'Чтобы тот же уровень нагрева достиг вдвое большей глубины, нужно вчетверо больше времени.'}
},mode=>para`Введем относительную температуру $u=(T-T_0)/(T_1-T_0)$ и температуропроводность $\chi$. Тогда $u_t=\chi u_{zz}$. На нагреваемой границе $u=1$, в начальный момент внутри среды $u=0$.`+
 (mode?para`Для полупространства с условием $u\to0$ вдали от границы решение зависит только от отношения глубины к корню из времени.`+
 expr`u(z,t)=\operatorname{erfc}\left(\frac{z}{2\sqrt{\chi t}}\right)`:
 para`На расстоянии $h$ от плиты поток равен нулю. После перехода к $z/h$ и $Fo=\chi t/h^2$ условие достижения заданной температуры на верхней границе определяет одно и то же значение $Fo_*$ при любой толщине.`+
 expr`t_*=\frac{h^2}{\chi}Fo_*,\quad n\,t_*(h/n)=\frac{t_*(h)}{n}`+
 para`Для раскраски слоя использовано разложение по собственным функциям при $k_j=(j+\tfrac12)\pi$.`+
 expr`u=1-\sum_{j=0}^\infty\frac{2\sin(k_jz/h)}{k_j}\,e^{-k_j^2Fo}.`)));

const roomKnobs=T=>[knob('t','Температура',20,90,T,1,' °C'),knob('h','Высота потолка',2,5,3,.1,' м')];
labs.push(pack('room','Масса воздуха в комнате','14.26 14.28','142',[
 {name:'При постоянном давлении',ask:para`Нагреем воздух в комнате размером 20 × 20 × 3 м при давлении 1 атм. Вначале в ней 20 °C. Как меняется внутренняя энергия оставшегося воздуха, когда часть его выходит наружу?`,knobs:roomKnobs(50),presets:[['Условия 14.28',{t:20,h:3}]]},
 {name:'Масса при 20 °C',numbers:['14.28'],ask:para`Определите массу воздуха в комнате размером 20 × 20 × 3 м при 20 °C и давлении 1 атм. Как повлияет на ответ высота потолка?`,knobs:roomKnobs(20)},
 {name:'Закрытая комната',ask:para`Для сравнения полностью герметизируем ту же комнату. Теперь воздух остается внутри. Как меняется давление при нагреве?`,knobs:roomKnobs(50)}
],({t,h},mode)=>{
 const sealed=mode===2,T=t+273.15,T0=293.15,R=287.042,p=101325*(sealed?T/T0:1),m=p*400*h/(R*T),m0=101325*400*h/(R*T0);
 let g=rect(51,245-h*40,347,h*40,ice,.08);
 const H=245-h*40,mid=245-h*20;
 for(let i=0;i<Math.round(m/8);i++)g+=dot(60+((i*127)%329),H+6+(h*40-12)*((i*17)%71)/71,2.8,'color-mix(in srgb,'+ice+' '+(90-t*.8)+'%,'+rose+')',.84);
 g+=path('M398 '+(sealed?mid:mid-25)+'V'+H+'H51V245H398V'+(sealed?mid:mid+25),ink,3)+txt(224,H-13,'20 м × 20 м',ink)+txt(225,270,'V = '+fmt(400*h)+' м³');
 if(!sealed&&t>20)for(let i=-1;i<=1;i++)g+=arrow(389,mid+i*14,414+t*.83,mid+i*14,rose);
 g+=txt(450,mid-39,sealed?'Закрыто':'1 атм',ice);
 return {g,label:'Масса воздуха',value:fmt(m,1)+' кг',rows:[['Плотность',fmt(m/(400*h),3)+' кг/м³'],['Давление',fmt(p/1000,2)+' кПа'],['Вышло наружу',fmt(m0-m,1)+' кг'],['Энергия U / U₀',fmt(p/101325,3)]],
 tags:[['Одна метка ≈ 8 кг',ice],['Нагрев',rose]],
 note:sealed?'Масса сохраняется. Внутренняя энергия и давление растут пропорционально абсолютной температуре.':'Энергия килограмма растет, а масса в комнате уменьшается. При постоянных давлении и объеме полная внутренняя энергия идеального газа в комнате остается прежней.'}
},()=>para`Для воздуха примем $R=287{,}042$ Дж/(кг·К) и постоянное $c_v$. Абсолютную температуру находим в кельвинах. При $T=293{,}15$ К и давлении 101325 Па в комнате объемом 1200 м³ получаем около 1445 кг воздуха.`+
 expr`m=\frac{pV}{RT},\qquad U=mc_v T=\frac{c_v}{R}pV.`+
 para`Используется отсчет удельной внутренней энергии $u=c_vT$. В закрытой комнате $m$ и $V$ постоянны, поэтому $p/p_0=T/T_0$.`));

labs.push(pack('spray','Сколько стоит поверхность капель','14.32','143',[{
 ask:para`Разделим один литр воды на одинаковые капли диаметром 0,01 мм. Какую работу придется затратить на создание новой поверхности? Сравним ее с энергией подъема и нагрева этого же литра.`,
 knobs:[knob('j','Диаметр капли',-3,0,-2,.05,'',j=>fmt(10**j,5)+' мм'),knob('s','Поверхностное натяжение',20,90,73,1,' мН/м')],
 presets:[['Туман',{j:-3}],['Крупные капли',{j:0}]]
}],({j,s})=>{
 const V=.001,D=Math.cbrt(6*V/PI),d=10**j/1000,N=(D/d)**3,A=6*V*(1/d-1/D),W=s*.001*A,power=Math.floor(Math.log10(N));
 let g=dot(120,139,83,ice,.2)+path(curve(a=>[120+83*cos(a),139+83*sin(a)],0,2*PI),ice,2)+path('M62 112Q73 84 100 79',ice,4)+txt(120,147,'1 л',ink,'middle',28)+arrow(219,140,267,140,sun);
 const side=Math.round(3-j*3),k=195/side;
 for(let a=0;a<side;a++)for(let b=0;b<side;b++){
  const x=288+(a+.5)*k,y=40+(b+.5)*k;
  g+=dot(x,y,k*.37,ice,.6)+dot(x-k*.11,y-k*.12,k*.07,ink)
 }
 g+=txt(120,266,'Одна сфера')+txt(386,266,'Фрагмент капель');
 return {g,label:'Работа',value:fmt(W,3)+' Дж',rows:[['Число капель',fmt(N/10**power)+' × 10<sup>'+power+'</sup>'],['Прирост площади',fmt(A,2)+' м²'],['Эквивалентный нагрев',fmt(W/4184,5)+' °C'],['Эквивалентный подъем',fmt(W/9.81,3)+' м']],
 tags:[['Вода',ice],['Дробление',sun]],note:'Рисунок условный. Уменьшите диаметр капель в десять раз. Их число возрастет в тысячу раз, а суммарная площадь — в десять.'}
},()=>para`Обозначим начальный диаметр водяного шара через $D$, диаметр капли — через $d$. По сохранению объема и формуле площади сферы`+
 expr`N=\frac{6V}{\pi d^3},\quad S=N\pi d^2=\frac{6V}{d},\quad W=6\sigma V\left(\frac1d-\frac1D\right).`+
 para`Сравним эту работу с затратами на равномерный нагрев воды и на подъем в поле тяжести. Масса воды 1 кг, теплоемкость 4184 Дж/(кг·К).`+
 expr`\Delta T=\frac{W}{mc},\qquad h=\frac{W}{mg}.`));


const phaseControls=()=>[knob('m','Масса',100,1000,500,10,' г'),knob('f','Доля перехода',0,100,100,1,' %')];
labs.push(pack('phase','Почему температура не меняется','15.12 15.13','145',[
 {name:'Плавление',ask:para`В тающем льду при 0 °C остается все меньше кристаллов. Сколько энергии поглощают полкилограмма льда и насколько при этом увеличивается энтропия?`,knobs:phaseControls(),play:'f',duration:6000},
 {name:'Замерзание',ask:para`Охладим воду до точки кристаллизации. Что произойдет с энтропией воды при дальнейшем отводе тепла?`,knobs:phaseControls(),play:'f',duration:6000},
 {name:'Кипение',numbers:['15.13'],ask:para`При атмосферном давлении полкилограмма кипящей воды превращаются в пар. Сравните затраты энергии на парообразование и плавление той же массы льда.`,knobs:phaseControls(),play:'f',duration:6000}
],({m,f},i)=>{
 const T=i===2?373.15:273.15,L=[79.67,-79.67,539][i],Q=L*f*m*.04184,colors=[[ice,rose],[rose,ice],[rose,sun]][i],labels=[['Лёд','Вода'],['Вода','Лёд'],['Вода','Пар']][i];
 let g='';
 for(let j=0;j<100;j++){
  const x=57+22*(j%10),y=245-22*Math.floor(j/10),c=colors[+(j<f)];
  g+=c===ice?rect(x-9,y-9,18,18,c,.85,2):c===rose?dot(x,y,9,c,.85):dot(x,y,10,c,.2)+dot(x,y,5,c)
 }
 g+=txt(396,83,fmt(T-273.15)+' °C',ink,'middle',33)+txt(396,125,'температура')+line(307,145,485,145,pale)+txt(396,195,sign(Q/1000,1)+' кДж',sun,'middle',26)+txt(396,228,'теплота');
 return {g,label:'Изменение энтропии',value:sign(Q/T)+' Дж/К',rows:[[labels[0],fmt((100-f)*m/100)+' г'],[labels[1],fmt(f*m/100)+' г'],['Теплота перехода',fmt(abs(L))+' кал/г']],
 tags:labels.map((name,j)=>[name,colors[j]]),note:'Каждая отметка соответствует одному проценту массы. При постоянном давлении температура не меняется до конца фазового перехода. '+(i===1?'При замерзании вода отдает тепло, ее энтропия убывает.':'Чем больше масса новой фазы, тем больше энтропия вещества.')}
},()=>para`Для равновесного перехода при фиксированном давлении возьмем скрытую теплоту $L$ на единицу массы и долю перешедшего вещества $x$.`+
 expr`Q=\pm mxL,\qquad \Delta S=\frac{Q}{T}.`+
 para`При замерзании знак отрицательный. Переводим калории в джоули по соотношению 1 кал = 4,184 Дж. В знаменателе берём абсолютную температуру.`));

labs.push(pack('vacuum','Расширение в пустоту','15.15','146',[{
 ask:para`В теплоизолированном жестком сосуде перегородка отделяет один моль идеального газа от вакуума. Уберем перегородку и дождемся равновесия. Почему энтропия растет без подвода тепла?`,
 knobs:[knob('k','Во сколько раз растет объем',1.2,4,2,.1,' ×'),knob('T','Температура',200,600,300,5,' К'),knob('p','Начальное давление',50,300,100,5,' кПа')],presets:[['Равные отсеки',{k:2}]]
}],({k,T,p})=>{
 const R=8.314462618,V=R*T/p;
 let g='';
 for(let i=0;i<2;i++){
  const width=i?456:456/k,y=43+i*143;
  g+=txt(34,y-12,i?'После':'До',ink,'start')+txt(490,y-12,fmt(p/(i?k:1))+' кПа',rose,'end')+rect(34,y,width,86,ice,.12)+path('M34 '+y+'h456v86H34Z',grey,2);
  if(!i)g+=line(34+width,y,34+width,y+86,sun,4)+txt(262+width/2,y+48,'вакуум',grey,'middle',15);
  for(let j=0;j<72;j++)g+=dot(41+(width-14)*((j*.618034)%1),y+7+72*((j*.219876)%1),3,ice,.95)
 }
 return {g,label:'Изменение энтропии',value:'+'+fmt(R*log(k),3)+' Дж/К',rows:[['Начальный объем',fmt(V)+' л'],['Конечный объем',fmt(k*V)+' л'],['Конечная температура',fmt(T)+' К'],['Работа и тепло','0 Дж']],
 tags:[['Газ',ice],['Перегородка',sun]],note:'Показаны два равновесных состояния. Объемы на рисунке даны в долях вместимости сосуда. Меняйте давление и температуру при неизменном отношении объемов. Прирост энтропии останется прежним.'}
},()=>para`Газ не преодолевает внешнего давления, тепло через стенки не проходит. Поэтому $\Delta U=0$. Для идеального газа отсюда следует $T_2=T_1$.`+
 expr`p_2=p_1\frac{V_1}{V_2},\qquad \Delta S=R\ln\frac{V_2}{V_1}.`+
 para`Расширение в вакуум необратимо. Для расчета энтропии мысленно соединяем те же состояния обратимой изотермой и интегрируем $\delta Q_\mathrm{обр}/T=p\,dV/T$.`));
return labs;
})();
