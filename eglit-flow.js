/* Опыты к тому 1, §§ 21–36. Формулы и схемы используют одни и те же параметры. */
(() => {
  'use strict';
  const labs = [], raw = String.raw;
  const {sin,cos,exp,abs,log,PI,sqrt,tanh,cosh,max,min} = Math;
  const tau = 2*PI, g = 9.81;
  const blue='#73e6e2', pink='#ff8db8', yellow='#ffcf7c', ink='#f6edf5', muted='#ac9db9';
  const fmt=(x,n=2)=>(+x.toFixed(n)||0).toLocaleString('ru-RU',{maximumFractionDigits:n}).replace('-','−');
  const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
  const coord=(x,y)=>+x.toFixed(2)+' '+ +y.toFixed(2);
  const path=(d,c,w=2,opts='')=>`<path d="${d}" stroke="${c}" stroke-width="${w}" ${opts}/>`;
  const line=(a,b,x,y,c,w=2,opts='')=>path('M'+coord(a,b)+'L'+coord(x,y),c,w,opts);
  const curve=(n,xy)=>seq(n+1,i=>(i?'L':'M')+coord(...xy(i/n)));
  const disc=(x,y,r,c,opts='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${opts}/>`;
  const rect=(x,y,w,h,c,opacity=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" opacity="${opacity}"/>`;
  const label=(x,y,text,c=ink,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${c}">${text}</text>`;
  const dashed='stroke-dasharray="5 5"';
  function arrow(x,y,X,Y,c,w=2){
    const d=Math.hypot(X-x,Y-y);
    if(d<.5) return '';
    const s=min(8,d*.4)/d,u=(X-x)*s,v=(Y-y)*s;
    return line(x,y,X,Y,c,w)+path('M'+coord(X-u-v*.51,Y-v+u*.51)+'L'+coord(X,Y)+'L'+coord(X-u+v*.51,Y-v-u*.51),c,w);
  }

  // A definition may supply different starting conditions for each book number.
  function register(spec){
    labs.push({id:'flow-'+spec.id, title:spec.title, numbers:spec.numbers,
      mount(root,number){
        const {controls,presets=[],start={},animated}=spec;
        const startValues=start[number]||{};
        root.innerHTML=`<section class="fl-lab ef-lab">
          <div class="fl-question"><p>${Hydro.rich(spec.intro)}</p></div>
          <div class="fl-panel">
            <figure>
              <div class="fl-view"><svg viewBox="0 0 480 330" role="img" aria-label="${spec.title}">
                <defs><pattern id="ef-${spec.id}" width="16" height="16" patternUnits="userSpaceOnUse">
                  <circle cx="8" cy="8" r=".9" fill="#ddeeff" opacity=".15"/>
                </pattern></defs>
                <rect width="480" height="330" fill="url(#ef-${spec.id})"/><g data-plot></g>
              </svg></div>
              ${animated?`<div class="ef-play fl-actions">
                <button type="button" data-play>Пуск</button>
                <input type="range" min="0" max="20" step="0.01" value="0" aria-label="Время в секундах">
                <output>0 с</output>
              </div>`:''}
              <figcaption>${spec.legend}</figcaption>
            </figure>
            <div class="fl-tools">
              ${controls.map(([key,title,lo,hi,step,value])=>`<label>${title}
                <span class="fl-value" aria-hidden="true"></span>
                <input type="range" aria-label="${title}" name="${key}" min="${lo}" max="${hi}" step="${step}" value="${startValues[key]??value}">
              </label>`).join('')}
              <div class="fl-actions">${presets.map(([text])=>`<button type="button">${text}</button>`).join('')}</div>
              <dl aria-live="polite"></dl>
            </div>
          </div>
          <p class="fl-read"></p>
          <details><summary>Как это получается</summary>
          ${spec.solution.map(s=>s.startsWith('=')?'<div class="fl-eq">'+Hydro.rich('$\\displaystyle '+s.slice(1)+'$')+'</div>':'<p>'+Hydro.rich(s)+'</p>').join('')}
          </details>
          <div class="fl-credit">Механика сплошных сред в задачах · под ред. М. Э. Эглит · т. 1 · с. ${spec.page}</div>
        </section>`;
        const get=s=>root.querySelector(s), plot=get('[data-plot]'), inputs=[...root.querySelectorAll('.fl-tools input')];
        const clock=get('.ef-play input'), button=get('[data-play]'), display=get('.ef-play output');
        let stage, request, previous;
        function paint(){
          if(!animated){ plot.innerHTML=stage.view; return; }
          plot.innerHTML=stage.paint(+clock.value);
          display.textContent=fmt(+clock.value,1)+' с';
        }
        function update(){
          const v={};
          inputs.forEach((el,i)=>{
            const [key,,,,,,unit='']=controls[i], x=v[key]=+el.value;
            const text=Array.isArray(unit)?unit[x]:fmt(x,4)+(unit==='°'?'':' ')+unit;
            el.previousElementSibling.textContent=text;
            el.setAttribute('aria-valuetext',text.trim());
          });
          stage=spec.draw(v);
          paint();
          get('dl').innerHTML=stage.rows.map(([name,value])=>`<div><dt>${name}</dt><dd>${value}</dd></div>`).join('');
          get('.fl-read').textContent=stage.note;
        }
        inputs.forEach(el=>el.oninput=update);
        root.querySelectorAll('.fl-tools button').forEach((el,i)=>el.onclick=()=>{
          const values=presets[i][1];
          inputs.forEach(input=>{ if(input.name in values) input.value=values[input.name]; });
          update();
        });
        if(animated){
          function stop(){
            if(request!=null) cancelAnimationFrame(request);
            request=null; button.textContent=+clock.value===20?'Заново':'Пуск';
          }
          function tick(now){
            if(!root.isConnected||!root.offsetWidth||!plot.isConnected) return stop();
            if(now-previous>=32){
              clock.value=min(20,+clock.value+(now-previous)/1000);
              previous=now;
              paint();
              if(+clock.value===20) return stop();
            }
            request=requestAnimationFrame(tick);
          }
          button.onclick=()=>{
            if(request!=null) return stop();
            if(+clock.value===20) clock.value=0;
            button.textContent='Пауза'; previous=performance.now(); request=requestAnimationFrame(tick);
          };
          clock.oninput=()=>{stop();paint();};
        }
        update();
      }
    });
  }

  register({
    id:'pressure', title:'Куда давит вода на стенку?', numbers:['21.2','21.3'], page:'175',
    intro:raw`Сначала наполните кубический аквариум до краёв. Где приложена общая сила давления воды на стенку? Затем опустите верхний край такой же квадратной заслонки под воду и сравните положение центра давления с серединой квадрата.`,
    controls:[['a','Сторона квадрата',20,120,5,60,'см'],['d','Глубина верхней кромки',0,120,5,0,'см']],
    start:{'21.2':{d:25}},
    presets:[['Аквариум',{d:0}],['Под водой',{d:75}]],
    legend:'Вид сбоку. <b>Короткие стрелки</b> показывают местное избыточное давление. <span>Середина</span> и <i>центр давления</i> отмечены на разных сторонах стенки.',
    draw({a,d}){
      const h=d+a/2, z=h+a*a/(12*h), F=1000*g*(a/100)**2*h/100;
      const Y=x=>45+231*x/(a+d), top=Y(d),bot=Y(a+d);
      const view=rect(23,45,195,bot-45,blue,.125)+line(23,45,218,45,blue)+
        label(24,29,'Поверхность',blue,'start')+
        rect(218,45,10,bot-45,muted,.24)+rect(218,top,10,bot-top,ink)+
        seq(8,i=>{const depth=d+a*(i+.5)/8;return arrow(209-149*depth/(a+d),Y(depth),209,Y(depth),blue)})+
        line(209-149*d/(a+d),top,60,bot,blue,1,dashed)+
        disc(218,Y(h),5,yellow)+path('M218 '+Y(h)+'l-42 -19H90',yellow,1.6)+label(81,Y(h)-14,'C',yellow)+
        arrow(228,Y(z),353,Y(z),pink,3)+disc(228,Y(z),5,pink)+label(369,Y(z)+5,'F',pink)+
        path(`M397 ${top}h15V${bot}h-15`,muted)+label(428,Y(h)+5,'a')+
        line(23,bot,228,bot,ink,2)+label(240,310,'Над нижней кромкой  '+fmt(a+d-z,1)+' см',pink);
      return {view,rows:[['Сила на стенку',fmt(F,1)+' Н'],['Глубина середины',fmt(h,1)+' см'],['Глубина центра давления',fmt(z,1)+' см'],['Над нижней кромкой',fmt(a+d-z,1)+' см']],
        note:d===0?'Равнодействующая проходит на трети высоты стенки от дна. При удвоении стороны сила вырастет в восемь раз.':'Чем глубже заслонка, тем равномернее нагрузка по сравнению с её средним значением. Центр давления приближается к середине снизу.'};
    },
    solution:[
      raw`Это частный случай задачи о плоской стенке. Вода с плотностью $\rho=1000$ кг/м³ давит на вертикальный квадрат со стороной $a$. Снаружи воздух. Атмосферное давление с двух сторон сокращается. На глубине $z$ остаётся $\rho gz$.`,
      raw`=h_c=d+\frac a2,\qquad F=\rho g a^2 h_c`,
      raw`Приравняем момент равнодействующей сумме моментов сил на горизонтальных полосках.`,
      raw`=h_p=\frac{\int_d^{d+a} z^2\,dz}{\int_d^{d+a} z\,dz}=h_c+\frac{a^2}{12h_c}`,
      raw`Если $d=0$, то $h_p=2a/3$ и высота над дном $a-h_p=a/3$.`
    ]
  });

  // Contours of the stream function, sampled in units of the cylinder radius.
  function cylinder(q){
    const R=48,cx=240,cy=164;
    const S=(x,y)=>{
      const r2=max(1e-6,x*x+y*y);
      return (1-1/r2)*y-q*log(r2);
    };
    const value=(i,j)=>S((i*3-cx)/R,(cy-j*3)/R);
    const rows=Array.from({length:111},(_,j)=>Array.from({length:161},(_,i)=>value(i,j)));
    let paths='';
    for(let j=0;j<110;j++) for(let i=0;i<160;i++){
      const x=i*3,y=j*3;
      if((x-cx)**2+(y-cy)**2<(R-5)**2) continue;
      const a=rows[j][i], b=rows[j][i+1], c=rows[j+1][i+1], d=rows[j+1][i];
      const step=.34;
      for(let n=Math.ceil(min(a,b,c,d)/step);n*step<=max(a,b,c,d);n++){
        const level=n*step, points=[];
        if((a<level)!==(b<level)) points.push(coord(x+3*(level-a)/(b-a),y));
        if((b<level)!==(c<level)) points.push(coord(x+3,y+3*(level-b)/(c-b)));
        if((c<level)!==(d<level)) points.push(coord(x+3*(level-d)/(c-d),y+3));
        if((d<level)!==(a<level)) points.push(coord(x,y+3*(level-a)/(d-a)));
        for(let k=0;k+1<points.length;k+=2) paths+='M'+points[k]+'L'+points[k+1];
      }
    }
    let view=path(paths,blue,1.45,'opacity=".78" stroke-linecap="round"');
    for(const X of [67,155,240,325,413]) for(const Y of [65,164,263]){
      const x=(X-cx)/R,y=(cy-Y)/R,r=x*x+y*y;
      if(r<=1)continue;
      const u=1-(x*x-y*y)/(r*r)-2*q*y/r,v=-2*x*y/(r*r)+2*q*x/r;
      const scale=21/max(1,Math.hypot(u,v));
      view+=arrow(X-u*scale/2,Y+v*scale/2,X+u*scale/2,Y-v*scale/2,ink);
    }
    view+=disc(cx,cy,R,'#241b37',`stroke="${muted}" stroke-width="2"`)+label(cx,cy+5,'r = a');
    const spot=(x,y)=>disc(cx+R*x,cy-R*y,5.5,yellow,'stroke="#180f21" stroke-width="2"');
    if(abs(q)<=1){
      view+=spot(-sqrt(1-q*q),q);
      if(abs(q)<1) view+=spot(sqrt(1-q*q),q);
    } else view+=spot(0,q+Math.sign(q)*sqrt(q*q-1));
    return view+label(22,29,'Поток →',ink,'start')+label(458,309,q>0?'Γ > 0 ↺':q<0?'Γ < 0 ↻':'Γ = 0',pink,'end');
  }
  register({
    id:'cylinder', title:'Цилиндр в потоке с циркуляцией', numbers:['22.17','22.18'], page:'188',
    intro:raw`Пустим идеальную жидкость вправо со скоростью $U$ мимо круглого цилиндра радиуса $a$. Добавьте циркуляцию $\Gamma$ и следите за двумя точками, в которых вода останавливается. При какой циркуляции они сольются?`,
    controls:[['q','Циркуляция Γ / (4πaU)',-1.5,1.5,.05,.55],['a','Радиус',10,100,5,40,'см'],['u','Скорость вдали',.5,5,.1,1,'м/с']],
    start:{'22.17':{q:0}},presets:[['Без вихря',{q:0}],['Слияние',{q:1}],['Разворот',{q:-1.25}]],
    legend:'<b>Линии тока</b> построены по функции тока. Стрелки задают направление. <span>Жёлтые точки</span> отмечают нулевую скорость. Масштаб длины равен радиусу цилиндра.',
    draw({q,a,u}){
      const r=abs(q)>1?abs(q)+sqrt(q*q-1):1;
      return {view:cylinder(q), rows:[['Циркуляция',fmt(4*PI*a/100*u*q)+' м²/с'],['Сверху',fmt(2*u*abs(q-1))+' м/с'],['Снизу',fmt(2*u*abs(q+1))+' м/с'],['От оси до нуля скорости',fmt(a*r,1)+' см']],
        note:abs(q)>1?'Внешняя критическая точка отошла от поверхности. Вторая лежит внутри цилиндра, где математическое продолжение поля уже не описывает воду.':abs(q)===1?'Нули скорости слились на поверхности. Увеличьте модуль циркуляции ещё немного.':q===0?'По обе стороны цилиндра поток симметричен. Это случай 22.17а.':'Обе точки остаются на поверхности и смещаются '+(q>0?'вверх':'вниз')+'. Смените знак циркуляции и сравните скорости сверху и снизу.'};
    },
    solution:[
      raw`В плоскости поперечного сечения возьмём полярный угол $\theta$ от оси потока против часовой стрелки. Положительная циркуляция направлена так же. Функция тока складывается из поля обтекания и вихря.`,
      raw`=\psi=U\left(r-\frac{a^2}{r}\right)\sin\theta-\frac{\Gamma}{2\pi}\ln\frac r a`,
      raw`При $r=a$ радиальная скорость равна нулю. Для касательной компоненты получаем`,
      raw`=v_\theta=-2U\sin\theta+\frac{\Gamma}{2\pi a}`,
      raw`Поэтому $\sin\theta=q$, где $q=\Gamma/(4\pi aU)$. Когда $|q|>1$, на поверхности решения нет. На вертикальной оси снаружи остаётся один нуль скорости.`,
      raw`=\frac r a=|q|+\sqrt{q^2-1}`
    ]
  });

  register({
    id:'shear',title:'Пластина против перепада давления',numbers:['23.21'],page:'211',animated:true,
    intro:raw`Две пластины разделены слоем масла толщиной 1 см. Нижняя неподвижна. Верхняя тянет масло вправо, а давление может гнать его в обратную сторону. Добейтесь нулевого расхода при движущейся пластине.`,
    controls:[['U','Скорость верхней пластины',-8,8,.5,4,'см/с'],['G','Падение давления на метр',-400,400,10,-300,'Па/м']],
    presets:[['Куэтт',{U:5,G:0}],['Пуазейль',{U:0,G:320}],['Нулевой расход',{U:5,G:-300}]],
    legend:'Слева бегут метки в слоях масла. Справа показана скорость по высоте. <b>Бирюзовые стрелки</b> направлены вправо, <i>розовые</i> влево.',
    draw({U,G}){
      const b=.05*G, u=s=>U*s+b*s*(1-s), mean=U/2+b/6;
      const x=s=>288+16*u(s),y=s=>272-210*s;
      const fixed=rect(17,62,447,210,blue,.04)+
        rect(17,48,447,14,ink,.64)+rect(17,272,447,14,muted,.84)+
        label(24,32,'U = '+fmt(U)+' см/с',yellow,'start')+arrow(310,26,310+15*U,26,yellow,3)+
        line(288,62,288,272,muted,1.5,dashed)+label(288,309,'0')+
        label(80,309,'Метки')+label(459,309,'см/с',ink,'end')+
        line(122,62,122,272,muted,1)+
        seq(13,i=>{const s=(i+1)/14;return arrow(288,y(s),x(s),y(s),u(s)>0?blue:pink)})+
        path(curve(90,s=>[x(s),y(s)]),yellow,3);
      return {
        paint:t=>fixed+seq(13,i=>{
          const s=(i+1)/14,v=u(s);
          return seq(4,j=>disc(24+((j*23+t*v*8+2000)%92),y(s),2.7,v===0?ink:v>0?blue:pink));
        }),
        rows:[['Средняя скорость',fmt(mean)+' см/с'],['Расход на 1 м ширины',fmt(mean/10,3)+' л/с'],['Сила на 1 м² снизу',fmt(.1*(U+b))+' Н'],['Сила на 1 м² сверху',fmt(.1*(b-U))+' Н']],
        note:!U&&!G?'Ни сдвига, ни перепада давления. Все слои стоят.':abs(mean)<1e-8?'Объёмы встречных потоков равны. Метки внутри канала продолжают двигаться.':U*(U+b)<0?'Масло у нижней стенки движется навстречу верхней пластине. Профиль пересекает пунктир там, где слой стоит.':G===0?'Перепада давления нет. Скорость линейно меняется с высотой.':U===0?'Обе пластины покоятся. Максимум модуля скорости приходится на середину зазора.':'Сложите линейную часть от движения стенки и параболическую от перепада давления.'};
    },
    solution:[
      raw`Зададим динамическую вязкость $\mu=0{,}1$ Па·с. Пусть $s=y/H$ — доля высоты зазора, $G=-dp/dx$. В установившемся течении $\mu u''(y)=-G$. На стенках $u(0)=0$ и $u(H)=U$.`,
      raw`=u=Us+\frac{GH^2}{2\mu}s(1-s),\qquad \bar u=\frac U2+\frac{GH^2}{12\mu}`,
      raw`Расход через полоску ширины $B$ равен $BH\bar u$. Он обращается в нуль при $G=-6\mu U/H^2$. Касательные силы жидкости на единицу площади нижней и верхней пластин с учётом разных нормалей равны`,
      raw`=\tau_A=\frac{\mu U}{H}+\frac{GH}2,\qquad \tau_B=-\frac{\mu U}{H}+\frac{GH}2`
    ]
  });


  register({
    id:'beats',title:'Как гребень обгоняет группу волн',numbers:['24.12'],page:'230',animated:true,
    intro:raw`На воде складываются две малые волны одинаковой амплитуды. Запустите опыт и проследите за максимумом огибающей и одной фазой внутри неё. Сблизятся ли их скорости на мелководье?`,
    controls:[['h','Глубина',.1,12,.1,5,'м'],['L','Длина несущей волны',4,8,.1,6,'м'],['d','Разность волновых чисел',8,32,1,22,'%']],
    presets:[['Мелководье',{h:.1}],['Глубокая вода',{h:12}]],
    legend:'<b>Поверхность</b> показана с увеличенной высотой. <i>Ромб</i> идёт с максимумом биений, <span>точка</span> следует за фазой несущей от начала отсчёта. Обе метки стартуют в одном сечении.',
    draw({h,L,d}){
      const k=tau/L, dk=k*d/100, omega=K=>sqrt(g*K*tanh(K*h));
      const w1=omega(k-dk/2),w2=omega(k+dk/2),dw=w2-w1,w=(w2+w1)/2;
      const cg=dw/dk, c=w/k,X=x=>29+5.2*x;
      const fixed=line(X(0),166,X(80),166,muted,1)+label(19,29,'Две волны',blue,'start')+label(460,29,'Огибающая',pink,'end')+
        seq(5,i=>line(X(20*i),50,X(20*i),280,muted,1,'opacity=".28"')+label(X(20*i),307,i*20+' м',muted));
      return {paint:t=>{
          const envelope=x=>75*cos((dk*x-dw*t)/2);
          const trace=f=>curve(450,s=>[X(80*s),166-f(80*s)]);
          const p=X(c*t),m=X(cg*t);
          return fixed+path(trace(x=>envelope(x)*cos(k*x-w*t)),blue,2.1)+
            path(trace(envelope),pink,1.7,dashed)+path(trace(x=>-envelope(x)),pink,1.7,dashed)+
            line(p,66,p,166-envelope(c*t),yellow,1.4)+disc(p,166-envelope(c*t),5,yellow)+
            line(m,91,m,259,pink,1.4,dashed)+path(`M${m} 253l6 6-6 6-6-6Z`,pink,2,`fill="${pink}"`);
        },
        rows:[['Скорость фазы',fmt(c,3)+' м/с'],['Скорость огибающей',fmt(cg,3)+' м/с'],['Между группами',fmt(tau/dk,1)+' м'],['Период биений',fmt(tau/dw,1)+' с']],
        note:cg/c>.95?'На малой глубине частота почти пропорциональна волновому числу. Метки движутся почти вместе.':cg/c<.52?'На глубокой воде гребень движется примерно вдвое быстрее огибающей. Проследите, как он теряет высоту между группами.':'Измените глубину и сравните, насколько расходятся метки за одно и то же время.'};
    },
    solution:[
      raw`Положим $k=(k_1+k_2)/2$, $\omega=(\omega_1+\omega_2)/2$. Разности обозначим $\Delta k$ и $\Delta\omega$. Для гравитационных волн $\omega_i^2=gk_i\tanh(k_i h)$. Из суммы косинусов получаем`,
      raw`=\eta=2a\cos\frac{\Delta k\,x-\Delta\omega\,t}{2}\cos(kx-\omega t)`,
      raw`Первый множитель меняет амплитуду, второй задаёт быструю фазу. На ползунке указана величина $100\,\Delta k/k$.`,
      raw`=c_\text{гр}=\frac{\Delta\omega}{\Delta k}\ \longrightarrow\ \frac{d\omega}{dk},\qquad c_\text{ф}=\frac{\omega}{k}`,
      raw`Для близких частот на глубокой воде $c_\text{гр}\approx c_\text{ф}/2$, на мелководье обе скорости близки к $\sqrt{gh}$.`
    ]
  });

  register({
    id:'sound',title:'Звук на границе воды и воздуха',numbers:['25.20','25.21'],page:'245',
    intro:raw`Плоская звуковая волна падает на границу двух сред. Сначала сравните амплитуды давления при нормальном падении в обе стороны. Затем увеличьте угол. Когда исчезнет проходящий луч?`,
    controls:[['angle','Угол от нормали',0,85,.1,0,'°'],['reverse','Первая среда',0,1,1,0,['Воздух','Вода']],['speed','Скорость звука в воде',1350,1550,10,1400,'м/с']],
    start:{'25.21':{angle:12}},presets:[['Воздух → вода',{reverse:0,angle:0}],['Вода → воздух',{reverse:1,angle:0}],['За критическим углом',{angle:22,reverse:0}]],
    legend:'<span>Падающая</span>, <i>отражённая</i> и <b>прошедшая</b> волны. Стрелки задают направление лучей, нижняя полоска делит нормальный поток энергии.',
    draw({angle,reverse,speed}){
      const air={name:'Воздух',z:1.2*340,v:340},water={name:'Вода',z:1000*speed,v:speed};
      const [a,b]=reverse?[water,air]:[air,water],theta=angle*PI/180,s=sin(theta)*b.v/a.v;
      const propagates=s<1, phi=Math.asin(min(s,1)),critical=b.v>a.v?Math.asin(a.v/b.v)*180/PI:null;
      const A=b.z*cos(theta),B=a.z*cos(phi),r=propagates?(A-B)/(A+B):1, T=propagates?4*A*B/(A+B)**2:0;
      const R=1-T;
      const origin=240,Y=138;
      const ray=(u,side,down,color,inbound=false)=>{
        const dx=side*sin(u),dy=down*cos(u),l=min(208/max(.01,abs(dx)),112/max(.01,abs(dy)));
        const x=origin+dx*l,y=Y+dy*l;
        return (inbound?arrow(x,y,origin+dx*9,Y+dy*9,color,2.5):arrow(origin,Y,x,y,color,2.5))+
          seq(4,i=>{
            const t=(i+1)*l/5,a=origin+dx*t,b=Y+dy*t;
            return line(a-10*dy,b+10*dx,a+10*dy,b-10*dx,color,1.3);
          });
      };
      const view=rect(0,reverse?0:Y,480,132,blue,.11)+line(10,Y,470,Y,ink)+
        line(origin,13,origin,264,muted,1.4,dashed)+
        (angle===0?`<g transform="translate(-6 0)">${ray(theta,-1,-1,yellow,true)}</g><g transform="translate(6 0)">${ray(theta,1,-1,pink)}</g>`:ray(theta,-1,-1,yellow,true)+ray(theta,1,-1,pink))+
        (propagates?ray(phi,1,1,blue):seq(13,i=>line(245,148+i*5,455,148+i*5,blue,2,`opacity="${exp(-i/3)}"`)))+
        label(18,27,a.name,ink,'start')+label(18,247,b.name,ink,'start')+disc(origin,Y,4,ink)+
        rect(20,276,440,8,blue)+rect(20,276,440*R,8,pink)+label(20,309,'Отражено '+fmt(100*R,3)+' %',pink,'start')+
        label(460,309,'Прошло '+fmt(100*T,3)+' %',blue,'end');
      return {view,rows:[['Угол отражения',fmt(angle,1)+'°'],['Угол преломления',propagates?fmt(phi*180/PI,2)+'°':'нет луча'],['Порог полного отражения',critical?fmt(critical,2)+'°':'нет'],['Давление отражённой / падающей',propagates?fmt(r,5):'|r| = 1'],['Давление прошедшей / падающей',propagates?fmt(1+r,5):'—']],
        note:!propagates?'По другую сторону остаётся колебание, затухающее с расстоянием от границы. Энергия поперёк границы не переносится.':r<0?'Отражённое давление меняет знак. У границы с воздухом сжатие и разрежение почти компенсируются.':'Давление у границы может почти удваиваться. Из-за большой разницы акустических сопротивлений в воду переходит лишь малая часть энергии.'};
    },
    solution:[
      raw`Сопротивление среды $Z=\rho c$. Для воздуха возьмём $\rho_1=1{,}2$ кг/м³ и $c_1=340$ м/с, для воды $\rho_2=1000$ кг/м³. Если звук идёт из воды, индексы меняются местами. Угол отражения равен углу падения.`,
      raw`=\sin\theta_2=\frac{c_2}{c_1}\sin\theta_1`,
      raw`Если правая часть больше единицы, бегущей волны в глубь второй среды нет. Иначе из непрерывности давления и нормальной скорости получаем коэффициенты по давлению.`,
      raw`=r=\frac{Z_2\cos\theta_1-Z_1\cos\theta_2}{Z_2\cos\theta_1+Z_1\cos\theta_2},\qquad t=1+r`,
      raw`При нормальном падении косинусы равны единице. В отсутствие потерь отражённая доля энергии $R=|r|^2$, прошедшая $T=1-R$.`
    ]
  });


  register({
    id:'shock',title:'Предел сжатия за ударной волной',numbers:['26.16','26.17','26.18','26.19'],page:'275',
    intro:raw`Смотрим на прямую ударную волну из системы отсчёта её фронта. Перед волной совершенный газ движется сверхзвуково. Увеличьте скачок давления в сто раз. Во сколько раз уплотнится газ и как изменятся температура, число Маха и энтропия?`,
    controls:[['p','Давление за фронтом / перед ним',1,100,.1,8],['k','Показатель адиабаты γ',1.2,1.7,.01,1.4]],
    start:{'26.16':{p:80},'26.17':{p:4},'26.18':{p:12},'26.19':{p:2}},
    presets:[['Без скачка',{p:1}],['Слабый скачок',{p:1.2}],['Сильный скачок',{p:100}]],
    legend:'Сверху показана плотность по обе стороны фронта. Внизу — <b>ударная адиабата</b> и <i>изоэнтропа</i>. Шкала давления логарифмическая. <span>Пунктир</span> отмечает предельный удельный объём.',
    draw({p,k}){
      const e=(k-1)/(k+1),volume=P=>(1+e*P)/(P+e),v=volume(p);
      const m0=sqrt((p+e)/(1+e)),m=sqrt((1+e*p)/((1+e)*p));
      const entropy=(log(p)+k*log(v))/(k-1);
      const x=z=>50+385*z,y=P=>266-154*log(P)/log(100);
      const dots=(x0,step,count,c)=>seq(count,i=>seq(3,j=>disc(x0+step*i,21+15*j,1.95,c)));
      const view=rect(16,10,224,54,blue,.12)+rect(240,10,224,54,pink,.12)+
        dots(27,42,5,blue)+dots(250,42*v,Math.floor(205/(42*v)),pink)+
        line(240,7,240,67,yellow,3)+arrow(38,79,164,79,blue,3)+arrow(268,79,268+126*v,79,pink,3)+
        seq(3,i=>line(50,y(10**i),437,y(10**i),muted,1,'opacity=".5"')+label(41,y(10**i)+6,10**i,muted,'end'))+
        line(50,111,50,266,muted,1.5)+label(50,100,'p/p₀',ink,'start')+
        line(x(e),111,x(e),266,yellow,1.5,dashed)+
        path(curve(145,s=>[x(100**(-s/k)),y(100**s)]),pink,2.2)+
        path(curve(145,s=>[x(volume(100**s)),y(100**s)]),blue,2.7)+
        line(x(v),y(p),x(v),266,yellow,1.2,dashed)+disc(x(v),y(p),5,yellow)+
        label(50,289,'0',muted)+label(x(.5),289,'0,5',muted)+label(x(1),289,'1',muted)+label(240,315,'Удельный объём V/V₀');
      return {view,rows:[['Плотность ρ/ρ₀',fmt(1/v,3)],['Предел сжатия',fmt(1/e,2)],['Температура T/T₀',fmt(p*v,3)],['Мах до → после',fmt(m0,3)+' → '+fmt(m,3)],['Прирост энтропии Δs/R',fmt(entropy,6)]],
        note:p===1?'При одинаковом давлении по обе стороны фронта скачок исчезает. Показано предельное звуковое состояние.':p<2?'У слабого скачка прирост энтропии очень мал. Две кривые почти совпадают.':'За фронтом поток становится дозвуковым, газ нагревается. Давление продолжает расти даже тогда, когда плотность уже близка к пределу.'};
    },
    solution:[
      raw`Пусть $P=p/p_0$, $v=V/V_0=\rho_0/\rho$, $e=(\gamma-1)/(\gamma+1)$. На фронте сохраняются потоки массы, импульса и полной энергии. Подставим внутреннюю энергию совершенного газа $pV/(\gamma-1)$ в соотношение Гюгонио.`,
      raw`=v=\frac{1+eP}{P+e},\quad\frac{T}{T_0}=Pv,\quad\lim_{P\to\infty}\frac{\rho}{\rho_0}=\frac{1}{e}`,
      raw`Если $w$ — нормальная скорость относительно фронта, то $M=w/\sqrt{\gamma p V}$. Используем равенство $w_0/V_0=w/V$ и баланс импульса.`,
      raw`=M_0^2=\frac{P+e}{1+e},\quad M^2=\frac{1+eP}{(1+e)P}`,
      raw`При $P>1$ за скачком $\sqrt{(\gamma-1)/(2\gamma)}<M<1$. Удельная энтропия возрастает. Здесь $R$ — газовая постоянная на единицу массы.`,
      raw`=\frac{\Delta s}{R}=\frac{\ln P+\gamma\ln v}{\gamma-1}`
    ]
  });

  register({
    id:'nozzle',title:'Где в сопле Лаваля скорость звуковая?',numbers:['26.60','26.61'],page:'283',
    intro:raw`Газ без скачков разгоняется в сопле. Перемещайте сечение от дозвукового входа к сверхзвуковому выходу и сопоставляйте площадь с расходом. Почему при одном и том же расходе возможны два разных давления?`,
    controls:[['s','Координата вдоль сопла',-1,1,.01,-.55],['k','Показатель адиабаты γ',1.2,1.7,.01,1.4]],
    start:{'26.61':{s:.75}},presets:[['До горла',{s:-.75}],['Горло',{s:0}],['После горла',{s:.75}]],
    legend:'<span>Сечение</span> и его рабочая точка. Внизу — зависимость массового расхода от давления <b>в выбранном сечении</b> и <i>в горле</i>. Пунктиром показан фактический расход.',
    draw({s,k}){
      const area=x=>1+1.6*x*x,A=area(s),pc=(2/(k+1))**(k/(k-1));
      const mass=p=>sqrt(max(0,p**(2/k)-p**((k+1)/k))),flux=p=>mass(p)/mass(pc);
      const solve=sub=>{
        if(!s) return pc;
        let lo=sub?pc:0,hi=sub?1:pc;
        for(let i=0;i<50;i++){
          const mid=(lo+hi)/2;
          if((A*flux(mid)>1)===sub) lo=mid; else hi=mid;
        }
        return (lo+hi)/2;
      };
      const p=solve(s<0),other=solve(s>0),M=sqrt(2*(p**((1-k)/k)-1)/(k-1));
      const X=t=>240+210*t,H=t=>32*sqrt(area(t)),Y=(t,v)=>75+v*H(t);
      const x=P=>48+395*P,y=q=>280-42*q;
      const view=seq(7,i=>path(curve(90,u=>[X(2*u-1),Y(2*u-1,(i-3)/3)]),i===0||i===6?ink:blue,i===0||i===6?3:1.4,'opacity=".76"'))+
        arrow(109,75,139,75,ink)+arrow(345,75,412,75,ink)+
        line(X(s),Y(s,-1)-9,X(s),Y(s,1)+9,yellow,3)+
        label(240,22,'M = '+fmt(M,3),yellow)+
        line(48,165,48,280,muted,1.5)+line(48,280,443,280,muted,1.5)+
        line(48,y(1),443,y(1),yellow,1.4,dashed)+label(36,y(1)+5,'1',yellow,'end')+
        label(46,155,'Q/Q*',ink,'start')+label(48,304,'0',muted)+label(443,304,'1',muted)+
        label(245,315,'Давление p/p₀')+
        path(curve(220,u=>[x(u),y(flux(u))]),pink,2.4)+path(curve(220,u=>[x(u),y(A*flux(u))]),blue,2.5)+
        disc(x(other),y(1),5,'#211936',`stroke="${muted}" stroke-width="2"`)+disc(x(p),y(1),5.8,yellow);
      return {view,rows:[['Площадь A/A*',fmt(A,3)],['Давление p/p₀',fmt(p,3)],['Число Маха',fmt(M,3)],['Критическое p*/p₀',fmt(pc,3)]],
        note:!s?'В узком сечении две рабочие точки слились на вершине кривой. При заданном состоянии торможения больше газа через горло не пройдёт.':s<0?'До горла газ идёт по правой ветви. В сужении скорость растёт, а давление падает.':'За горлом рабочая точка переходит на левую ветвь. Для дальнейшего разгона сверхзвукового потока канал расширяется.'};
    },
    solution:[
      raw`Здесь рассматривается стационарное изоэнтропическое течение совершенного газа в тонкой трубке тока. Из неразрывности и уравнения движения`,
      raw`=\frac{dA}{A}=(M^2-1)\frac{du}{u}`,
      raw`В точке непрерывного перехода через $M=1$ площадь минимальна. Для давления торможения $p_0$ обозначим $P=p/p_0$. При фиксированных параметрах торможения массовый расход имеет вид`,
      raw`=Q=C A\sqrt{P^{2/\gamma}-P^{(\gamma+1)/\gamma}}`,
      raw`Максимум по давлению одинаков по положению у всех сечений и пропорционален площади по высоте. За единицу принят максимум в горле $Q_*$.`,
      raw`=P_*=\left(\frac2{\gamma+1}\right)^{\gamma/(\gamma-1)},\quad \frac A{A_*}=1+1{,}6x^2`,
      raw`На рисунке круглое сопло. Его радиус пропорционален $\sqrt A$.`
    ]
  });


  register({
    id:'cavity', title:'Как раздувается полость в упругой среде', numbers:['28.60'],page:'312',
    intro:raw`Внутри неограниченного упругого тела находится сферическая полость радиусом 1 м. Газ давит на её стенку, а вдали тело свободно от напряжений. Передвигайте датчик вдоль радиуса. Чем отличаются напряжения вдоль радиуса и поперёк него?`,
    controls:[['p','Давление газа',0,10,.1,6,'МПа'],['r','Расстояние от центра',1,3,.01,1.4,'м'],['G','Модуль сдвига',3,12,.5,5,'ГПа']],
    presets:[['На стенке',{r:1}],['Вдвое дальше',{r:2}],['Без давления',{p:0}]],
    legend:'Слева сечение сферы. Смещения увеличены в 300 раз. <span>Кольцо</span> проходит через датчик. Справа показаны <i>радиальное</i> и <b>окружное</b> напряжения в МПа.',
    draw({p,r,G}){
      const u=x=>p/(4*G*x*x),R=x=>42*(x+.3*u(x)),rad=x=>-p/(x**3),hoop=x=>-rad(x)/2;
      const X=x=>312+70*(x-1),Y=s=>139-11*s;
      const view=seq(15,i=>disc(148,161,R(1+2*i/14),'none',`stroke="${blue}" stroke-width="1.2" opacity="${.13+.45/(1+i)}"`))+
        seq(20,i=>{const a=tau*i/20;return line(148,161,148+126*cos(a),161+126*sin(a),muted,1,'opacity=".4"')})+
        disc(148,161,R(1),'#462b46',`stroke="${pink}" stroke-width="2.5"`)+disc(148,161,42,'none',`stroke="${muted}" ${dashed}`)+
        seq(8,i=>{const a=tau*i/8;return arrow(148+42*cos(a),161+42*sin(a),148+(42+3*p)*cos(a),161+(42+3*p)*sin(a),pink)})+
        label(148,167,fmt(p)+' МПа',ink)+disc(148,161,R(r),'none',`stroke="${yellow}" stroke-width="2"`)+
        disc(148+R(r),161,5.5,yellow)+
        seq(4,i=>{const v=5*i-10;return label(303,Y(v)+5,fmt(v),muted,'end')+line(312,Y(v),452,Y(v),muted,1,'opacity=".45"')})+
        line(312,69,312,261,muted,1.3)+line(X(r),69,X(r),261,yellow,1,dashed)+
        path(curve(90,s=>[X(1+2*s),Y(rad(1+2*s))]),pink,2.7)+path(curve(90,s=>[X(1+2*s),Y(hoop(1+2*s))]),blue,2.7)+
        disc(X(r),Y(rad(r)),4,pink)+disc(X(r),Y(hoop(r)),4,blue)+
        seq(3,i=>label(X(i+1),282,i+1,muted))+label(382,309,'Радиус, м')+label(380,44,'σ, МПа')+label(148,309,'Смещение ×300',yellow);
      return {view,rows:[['Смещение датчика',fmt(u(r),4)+' мм'],['Смещение стенки',fmt(u(1),4)+' мм'],['Радиальное σᵣ',fmt(rad(r),3)+' МПа'],['Окружное σθ',fmt(hoop(r),3)+' МПа']],
        note:!p?'Газ не нагружает стенку. Все точки остаются на исходных местах.':'В каждой точке материал сжат вдоль радиуса и растянут по окружности. Удвоение расстояния от центра уменьшает смещение в четыре раза, напряжения в восемь раз.'};
    },
    solution:[
      raw`Пусть $R$ — начальный радиус, $p$ — избыточное давление газа. Уравнение равновесия для малых радиальных смещений изотропной среды даёт $u=Ar+B/r^2$. Первое слагаемое исчезает из-за условия на бесконечности.`,
      raw`=\varepsilon_{rr}=\frac{du}{dr},\quad \varepsilon_{\theta\theta}=\varepsilon_{\varphi\varphi}=\frac ur,\quad \operatorname{tr}\varepsilon=0`,
      raw`Деформация локально сохраняет объём. Из закона Гука $\sigma_{ii}=2G\varepsilon_{ii}$ для каждой главной компоненты отдельно. На стенке $\sigma_{rr}(R)=-p$.`,
      raw`=u=\frac{pR^3}{4Gr^2},\quad \sigma_{rr}=-p\left(\frac Rr\right)^3,\quad \sigma_{\theta\theta}=\sigma_{\varphi\varphi}=-\frac12\sigma_{rr}`,
      raw`В сферическом базисе все касательные компоненты равны нулю.`
    ]
  });

  register({
    id:'memory',title:'Закрутить трубку и подождать',numbers:['32.1','32.3'],page:'344–345',
    intro:raw`Тонкостенную трубку скрутили. Можно зафиксировать угол или поддерживать неизменный момент. Сравните, что со временем произойдёт с напряжением и деформацией у материалов Максвелла и Фойхта.`,
    controls:[['creep','Что фиксируем',0,1,1,0,['Угол','Момент']],['t','Время после нагружения',0,12,.1,4,'с'],['tau','Характерное время',1,6,.25,3,'с']],
    start:{'32.3':{creep:1}},
    presets:[['Держать угол',{creep:0}],['Держать момент',{creep:1}],['Сразу после нагрузки',{t:0}]],
    legend:'<b>Максвелл</b> соединяет упругий и вязкий элементы последовательно. У <i>Фойхта</i> они параллельны. <span>Жёлтый пунктир</span> отмечает выбранный момент.',
    draw({creep,t,tau:T}){
      const m=x=>creep?1+x/T:exp(-x/T), f=x=>creep?1-exp(-x/T):1;
      const top=creep?Math.ceil(m(12)):1,X=x=>51+x*32.5,Y=y=>261-y*178/top;
      const read=x=>creep?fmt(.02*x,5)+' %':fmt(20*x,3)+' кПа';
      const view=label(19,29,creep?'Держим момент':'Держим угол',yellow,'start')+
        label(463,29,creep?'γ / γ₀':'σ / σ₀',ink,'end')+
        seq(4,i=>{const n=i*top/3;return label(42,Y(n)+5,fmt(n,1),muted,'end')+line(51,Y(n),441,Y(n),muted,1,'opacity=".4"')})+
        line(51,75,51,261,muted,1.4)+line(51,261,441,261,muted,1.4)+
        seq(5,i=>label(X(i*3),286,3*i,muted))+
        label(245,314,'Время, с')+line(X(t),65,X(t),261,yellow,1.6,dashed)+
        path(curve(140,s=>[X(s*12),Y(m(s*12))]),blue,3)+path(curve(140,s=>[X(s*12),Y(f(s*12))]),pink,3)+
        disc(X(t),Y(m(t)),5,blue)+disc(X(t),Y(f(t)),5,pink);
      return {view,rows:[['Режим',creep?'Ползучесть':'Релаксация'],['Время t/τ',fmt(t/T)],['Максвелл',read(m(t))],['Фойхт',read(f(t))]],
        note:creep?'При постоянном моменте трубка Максвелла продолжает скручиваться. У Фойхта деформация постепенно приближается к упругому пределу.':'При фиксированном угле напряжение Максвелла падает в e раз за одно характерное время. У Фойхта напряжение после остановки не меняется.'};
    },
    solution:[
      raw`Рассмотрим чистый сдвиг. Инженерная деформация $\gamma=2\varepsilon_{z\varphi}$, напряжение $\sigma=\sigma_{z\varphi}$. Положим $G=100$ МПа, $\sigma_0=20$ кПа, $\gamma_0=\sigma_0/G=0{,}02\%$ и $\tau=\eta/G$.`,
      raw`После быстрого закручивания удерживаем $\gamma_0$. Отсчёт начинается после нагружения. У модели Фойхта исключён начальный импульс при идеализированном скачке деформации.`,
      raw`=\sigma_\text{М}=\sigma_0e^{-t/\tau},\qquad \sigma_\text{Ф}=G\gamma_0`,
      raw`Если вместо этого с нулевого момента удерживать $\sigma_0$, упругая часть модели Максвелла деформируется сразу, а вязкая часть затем течёт с постоянной скоростью. У Фойхта деформация начинается с нуля.`,
      raw`=\gamma_\text{М}=\gamma_0(1+t/\tau),\qquad \gamma_\text{Ф}=\gamma_0(1-e^{-t/\tau})`
    ]
  });

  register({
    id:'hartmann',title:'Магнитное поле меняет профиль скорости',numbers:['36.14'],page:'365',
    intro:raw`Между неподвижными пластинами течёт проводящая жидкость. Поперёк потока приложено магнитное поле. Суммарный электрический ток через слой равен нулю. Увеличьте число Гартмана и сравните скорость в центре с её средним значением.`,
    controls:[['m','Число Гартмана Ha',0,30,.25,6],['G','Падение давления на метр',1,20,.5,8,'Па/м']],
    presets:[['Без поля',{m:0}],['Слабое поле',{m:1}],['Сильное поле',{m:25}]],
    legend:'Слева показано направление магнитного поля. Поток движется вправо. Справа — профили, приведённые к своей максимальной скорости. <i>Пунктир</i> даёт профиль без поля, <b>сплошная линия</b> учитывает поле.',
    draw({m,G}){
      const v=z=>m?(1-cosh(m*z)/cosh(m))/(m*tanh(m)):(1-z*z)/2;
      const mean=m?(1-tanh(m)/m)/(m*tanh(m)):1/3;
      const V=v(0),X=z=>165+273*v(z)/V,Y=z=>164-110*z;
      const view=rect(19,54,439,220,blue,.055)+rect(19,44,439,10,muted)+rect(19,274,439,10,muted)+
        label(30,30,m?'Поле ↑':'Без поля',yellow,'start')+label(450,30,'u / uₘₐₓ',ink,'end')+
        (m?seq(2+Math.floor(m/6),i=>arrow(33+i*94/(1+Math.floor(m/6)),260,33+i*94/(1+Math.floor(m/6)),69,yellow,1.5)):'')+
        line(165,54,165,274,muted,1)+line(438,54,438,274,muted,1,dashed)+
        seq(11,i=>{const z=i/6-5/6;return arrow(165,Y(z),X(z),Y(z),blue,1.6)})+
        path(curve(160,s=>[165+273*(1-(s*2-1)**2),Y(s*2-1)]),pink,2.3,dashed)+
        path(curve(160,s=>[X(s*2-1),Y(s*2-1)]),blue,3)+
        seq(3,i=>label(165+136.5*i,309,fmt(i/2),muted));
      return {view,rows:[['В центре',fmt(V*G,3)+' см/с'],['Средняя скорость',fmt(mean*G,3)+' см/с'],['Средняя / максимум',fmt(mean/V,3)],['Расход от исходного',fmt(300*mean,1)+' %']],
        note:!m?'Без магнитного поля получаем параболу Пуазейля. Средняя скорость равна двум третям максимальной.':'Профиль становится плоским в середине. У стенок жидкость по-прежнему останавливается. При том же перепаде давления расход уменьшается.'};
    },
    solution:[
      raw`Рассмотрим плоский канал из пункта б. Полувысота $H=1$ см, динамическая вязкость $\mu=0{,}01$ Па·с, градиент $G=-dp/dx$. Пусть $z$ измерен в долях $H$, $m$ — число Гартмана по полувысоте. Нулевой интегральный ток означает, что магнитная сила пропорциональна отклонению скорости от средней.`,
      raw`=u''-m^2(u-\bar u)=-\frac{GH^2}{\mu},\qquad u(-1)=u(1)=0`,
      raw`Решим это уравнение с постоянной правой частью и усредним по зазору. В единицах $U=GH^2/\mu$ получим`,
      raw`=\frac{u(z)}{U}=\frac{1-\cosh(mz)/\cosh m}{m\tanh m},\qquad \frac{\bar u}{U}=\frac{1-\tanh(m)/m}{m\tanh m}`,
      raw`При $m\to0$ имеем $u/U=(1-z^2)/2$. При $m\gg1$ характерная толщина слоя у стенки порядка $H/m$.`
    ]
  });

  window.EglitFlow=labs;
})();
