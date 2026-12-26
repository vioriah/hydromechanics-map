/* Три опыта к задачам о работе, тепловом балансе и сохранении потока. */
(() => {
  'use strict';
  const labs = [], raw = String.raw;
  const cyan='#73e6e2', pink='#ff8db8', gold='#ffcf7c', white='#f6edf5', gray='#b9abc6';
  const fmt=(x,n=1)=>Number(x.toFixed(n)).toLocaleString('ru-RU',{maximumFractionDigits:n}).replace('-','−');
  const rect=(x,y,w,h,c,alpha=1,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" opacity="${alpha}"/>`;
  const line=(x,y,u,v,c=gray,dash='',width=1.5)=>`<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${c}" stroke-width="${width}" stroke-dasharray="${dash||'none'}"/>`;
  const txt=(x,y,s,c=white,anchor='middle')=>`<text x="${x}" y="${y}" fill="${c}" text-anchor="${anchor}">${s}</text>`;
  const dot=(x,y,c,r=4)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
  function lab(spec){
    labs.push({id:'extra-'+spec.key,title:spec.title,numbers:[spec.no],mount(root,number){
      const {controls,title,choices=[],caption}=spec;
      root.innerHTML=`<section class="fl-lab ex-eglit">
        <style>
        .fl-lab.ex-eglit .fl-view text{font-size:17px;stroke-width:3px}
        .ex-eglit .fl-view{overflow:hidden}
        .ex-eglit .ex-clock{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:.7rem;margin:.75rem 0}
        .ex-eglit .ex-clock input[type=range]{grid-column:auto}
        .ex-eglit .ex-clock button{min-width:5.5em}
        .ex-eglit .ex-clock output{color:var(--gold);min-width:5ch;text-align:end}
        .ex-eglit .fl-tools button[aria-pressed=true]{color:var(--cyan);border-color:currentColor}
        .ex-eglit .fl-tools label{overflow-wrap:anywhere}
        .ex-eglit .fl-eq .katex{font-size:1.12em}
        </style>
        <div class="fl-question"><p>${spec.intro}</p></div>
        <div class="fl-panel"><figure>
        <div class="fl-view"><svg viewBox="0 0 480 320" role="img" aria-label="${title}"><g></g></svg></div>
        <div class="fl-actions ex-clock"><button type="button">Пуск</button>
          <input type="range" min="0" max="100" step=".1" value="${spec.start}" aria-label="${spec.timeline}">
          <output></output></div><figcaption>${caption}</figcaption></figure>
        <div class="fl-tools">${controls.map(([key,title,min,max,step,val])=>`<label>${title}<span class="fl-value"></span><input type="range" name="${key}" aria-label="${title}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`).join('')}
        <div class="fl-actions">${choices.map(s=>`<button type="button" aria-pressed="false">${s}</button>`).join('')}<button type="button" data-reset>По условию</button></div>
        <dl aria-live="polite"></dl></div></div>
        <p class="fl-read"></p><details><summary>Как это получается</summary>
        ${spec.explain.map(s=>s.startsWith('=')?'<div class="fl-eq">'+Hydro.rich('$\\displaystyle '+s.slice(1)+'$')+'</div>':'<p>'+Hydro.rich(s)+'</p>').join('')}</details>
        <div class="fl-credit">Механика сплошных сред в задачах · под ред. М. Э. Эглит · т. 1 · с. ${spec.page}</div></section>`;
      const get=s=>root.querySelector(s), all=s=>Array.from(root.querySelectorAll(s));
      const inputs=all('.fl-tools input'), buttons=all('[aria-pressed]'), clock=get('.ex-clock input'), play=get('.ex-clock button'), plot=get('svg g'), output=get('output');
      let choice=0, request=null, last, redraw;
      function setup(){
        const values={};
        inputs.forEach((input,i)=>{
          const [key,,,,,,unit]=controls[i],v=values[key]=Number(input.value);
          input.disabled=Boolean(spec.disabled?.(key,choice));
          const value=fmt(v,2)+' '+unit;
          input.previousElementSibling.textContent=value;
          input.setAttribute('aria-valuetext',value);
        });
        buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(choice===i)));
        const {rows,note,paint}=spec.compute(values,choice);
        get('dl').innerHTML=rows.map(([n,v])=>`<div><dt>${n}</dt><dd>${v}</dd></div>`).join('');
        get('.fl-read').textContent=note;
        redraw=()=>{
          const [view,label]=paint(clock.value/100);
          plot.innerHTML=view;
          output.textContent=label;
          clock.setAttribute('aria-valuetext',label);
          if(request===null)play.textContent=clock.value>=100?'Повторить':'Пуск';
        };
        redraw();
      }
      function stop(){if(request!==null)cancelAnimationFrame(request);request=null;play.textContent='Пуск'}
      function tick(t){
        if(!plot.isConnected||!root.offsetWidth)return stop();
        if(t-last>=32){
          clock.value=Math.min(100,+clock.value+(t-last)/80);
          last=t;
          if(clock.value>=100)stop();
          redraw();
          if(request===null)return;
        }
        request=requestAnimationFrame(tick);
      }
      play.onclick=()=>{
        if(request!==null)return stop();
        if(clock.value>=100)clock.value=0;
        last=performance.now();request=requestAnimationFrame(tick);play.textContent='Пауза';
      };
      clock.oninput=()=>{stop();redraw()};
      inputs.forEach(el=>el.oninput=setup);
      buttons.forEach((b,i)=>b.onclick=()=>{choice=i;setup()});
      get('[data-reset]').onclick=()=>{
        stop();choice=0;clock.value=spec.start;inputs.forEach((el,i)=>el.value=controls[i][5]);setup();
      };
      setup();
    }});
  }

  lab({
    key:'steam',no:'14.29',page:142,title:'Работа пара за ход поршня',
    intro:'Удвойте диаметр поршня при том же давлении. Во сколько раз изменится работа пара? Перемещайте поршень ползунком или запустите полный ход.',
    controls:[['p','Давление',1,30,1,20,'атм'],['d','Диаметр',2,40,1,20,'см'],['l','Полный ход',10,80,1,60,'см']],
    timeline:'Доля полного хода',start:100,
    caption:'<b>Бирюзовая область</b> показывает прирост объема. На графике под ней <i>площадь прямоугольника</i> равна уже совершенной работе.',
    compute({p,d,l}){
      const S=Math.PI*(d/200)**2,F=101325*p*S,V=S*l/100,A=F*l/100;
      return {rows:[['Площадь поршня',fmt(S*1e4)+' см²'],['Сила пара',fmt(F/1000,2)+' кН'],['Прирост объема',fmt(V*1000,2)+' л'],['За полный ход',fmt(A,0)+' Дж']],
        note:p===20&&l===60&&d===20?'По размерам из условия работа равна примерно 38,2 кДж. В томе 2 напечатано около 400 Дж. Такой порядок получился бы при диаметре 2 см вместо 20 см.':'Работа растет пропорционально давлению и ходу, но пропорционально квадрату диаметра. Удвоение диаметра увеличивает работу вчетверо.',
        paint(t){
          const x=48+4*l*t,xEnd=48+4*l,h=d*2.6,y=91-h/2,Y=280-p*3.1;
          let view=txt(18,26,'Ход  '+fmt(l*t)+' см',cyan,'start')+txt(460,26,'F = '+fmt(F/1000,2)+' кН',gold,'end');
          view+=rect(48,y,x-48,h,cyan,.24)+rect(48,y-4,340,4,gray)+rect(48,y+h,340,4,gray)+rect(44,y-4,4,h+8,gray);
          view+=line(xEnd,y-5,xEnd,y+h+5,gold,'4 4')+rect(x+8,88,452-x-8,6,gray)+rect(x,y,10,h,pink,1,1);
          if(x>90)view+=seq(3,i=>{const z=91+(i-1)*h*.29;return line(x-37,z,x-6,z,cyan)+line(x-12,z-4,x-6,z,cyan)+line(x-12,z+4,x-6,z,cyan)});
          view+=line(48,174,48,280)+line(48,280,454,280)+txt(27,182,'p',white)+txt(452,305,'ΔV',white);
          view+=rect(48,Y,344*t,280-Y,pink,.26)+line(48,Y,392,Y,pink,'',2.5)+line(392,Y,392,280,gray,'4 4')+dot(48+344*t,Y,gold,5);
          view+=txt(230,179,'A = '+fmt(A*t,0)+' Дж',pink)+txt(48,305,'0')+txt(392,305,fmt(V*1000,2)+' л',cyan,'end');
          return [view,fmt(t*100,0)+' %'];
        }};
    },
    explain:['Пар давит на площадь основания цилиндра. При постоянном давлении работа равна силе, умноженной на пройденный путь.',
      raw`=S=\pi d^2/4,\qquad A=pS l=p\Delta V`,
      raw`Принимаем $1\,\text{атм}=101325\,\text{Па}$. В условии $d=0{,}20$ м и $l=0{,}60$ м. Считаем работу самого пара без вычета работы против внешнего давления.`]
  });

  lab({
    key:'stone',no:'14.30',page:143,title:'Горячий камень в холодной воде',
    intro:'Опустите нагретый камень в воду. Какую температуру покажут оба термометра, когда теплообмен прекратится? Измените массу камня и сравните результат с серединой между начальными температурами.',
    controls:[['m','Масса камня',1,10,.5,5,'кг'],['w','Масса воды',5,15,.5,9,'кг'],['a','Камень вначале',60,240,5,200,'°C'],['b','Вода вначале',5,25,1,5,'°C']],
    timeline:'Доля переданного тепла',start:45,
    caption:'<i>Камень</i> остывает, <b>вода</b> нагревается. Шкала под рисунком показывает долю переданного тепла. Горизонтальная ось графика тоже показывает долю тепла.',
    compute({m,w,a,b}){
      const C=.2*m, T=(a*C+b*w)/(C+w), Q=w*(T-b);
      return {rows:[['Камень, теплоемкость',fmt(C,2)+' ккал/°C'],['Вода, теплоемкость',fmt(w)+' ккал/°C'],['Передано за весь опыт',fmt(Q,2)+' ккал'],['Равновесие',fmt(T,2)+' °C']],
        note:'Вода меняет температуру на '+fmt(T-b,2)+' °C, камень на '+fmt(a-T,2)+' °C. Теплоемкость воды в этом сосуде в '+fmt(w/C,2)+' раза больше теплоемкости камня.',
        paint(t){
          const stone=a-t*(a-T), water=b+t*(T-b), yy=z=>267-z*.88, x=255+195*t, top=228-9*w;
          let view=txt(24,30,'Передано '+fmt(Q*t,1)+' ккал',gold,'start');
          view+=rect(28,top,170,270-top,cyan,.11+.16*t)+line(28,top,198,top,cyan, '',2);
          view+=line(28,66,28,270,gray,'',3)+line(198,66,198,270,gray,'',3)+line(28,270,198,270,gray,'',3);
          view+=`<g transform="translate(112 264) scale(${.5+Math.cbrt(m)*.39})">
            <path d="M-45 -5 L-40 -28 -15 -52 20 -44 47 -22 39 -4 10 0Z" fill="${pink}" opacity="${.89-.45*t}"/>
            <path d="M-40 -28 L-9 -18 20 -44 M-9 -18 L10 0" fill="none" stroke="${white}" opacity=".4"/></g>`;
          view+=txt(113,top-12,fmt(water)+' °C',cyan)+txt(113,251,fmt(stone)+' °C',pink);
          view+=line(255,43,255,267)+line(255,267,453,267)+txt(243,53,'°C',white,'end');
          view+=line(255,yy(T),452,yy(T),gold,'4 4')+line(255,yy(a),450,yy(T),pink,'4 5')+line(255,yy(b),450,yy(T),cyan,'4 5');
          view+=line(255,yy(a),x,yy(stone),pink,'',3)+line(255,yy(b),x,yy(water),cyan,'',3)+dot(x,yy(stone),pink,5)+dot(x,yy(water),cyan,5);
          view+=txt(458,30,'T = '+fmt(T,2)+' °C',gold,'end')+txt(255,296,'0 %',gray,'start')+txt(450,296,'100 %',gray,'end');
          return [view,fmt(t*100,0)+' %'];
        }};
    },
    explain:['Считаем сосуд теплоизолированным и пренебрегаем его теплоемкостью. Принимаем удельные теплоемкости камня и воды равными 0,20 и 1 ккал/(кг·°C).',
      raw`Камень отдает ровно столько тепла, сколько получает вода. Обозначим их теплоемкости через $C_1$ и $C_2$, начальные температуры через $T_1$ и $T_2$.`,
      raw`=C_1(T_1-T)=C_2(T-T_2)`,
      raw`=T=\frac{C_1 T_1+C_2 T_2}{C_1+C_2}`,
      'Для исходных данных получаем 24,5 °C.']
  });

  lab({
    key:'signal',no:'18.18',page:'165–166',title:'Как пробка движется против потока',
    intro:'Проследите, как растет очередь у красного сигнала. Затем переключитесь на зеленый и посмотрите, как начинает двигаться длинная очередь. Это два опыта с разными начальными условиями.',
    controls:[['v','Свободная скорость',30,90,5,60,'км/ч'],['k','Плотность на подъезде',10,75,5,35,'%']],
    choices:['Красный','Зеленый'],disabled:(key,green)=>key==='k'&&green,timeline:'Время после смены сигнала',start:60,
    caption:'Машины едут вправо. <i>Розовые</i> стоят, <b>бирюзовые</b> движутся. Ниже показана плотность на том же участке дороги. <span>Пунктир</span> отмечает фронт волны.',
    compute({v,k},green){
      const r=k/100,d=7.5,V=v/3.6,rho=1000/d;
      return {rows:green?[['Начальная плотность',fmt(rho,0)+' авт./км'],['У светофора',fmt(rho/2,1)+' авт./км'],['Через светофор',fmt(rho*v/4,0)+' авт./ч'],['Левая граница','−'+fmt(v)+' км/ч']]:
        [['На подъезде',fmt(rho*r,1)+' авт./км'],['Скорость машин',fmt(v*(1-r))+' км/ч'],['Приток',fmt(rho*r*v*(1-r),0)+' авт./ч'],['Фронт очереди',fmt(-r*v)+' км/ч']],
        note:green?'На зеленый сигнал передние машины уезжают вправо, а граница неподвижной очереди отступает влево. Плотность у светофора равна половине предельной сразу после старта.':'Чем плотнее поток на подъезде, тем быстрее хвост очереди движется влево. Для каждой машины, достигшей этого фронта, скорость падает до нуля.',
        paint(t){
          const time=t*8,L=V*time, front=green?-L:-r*L,X=240+front, y=272-r*109;
          let view=txt(18,28,green?'Волна старта':'Хвост очереди',gold,'start')+txt(461,28,fmt(front,0)+' м',gold,'end');
          view+=rect(20,74,440,45,'#241c30')+line(20,74,460,74)+line(20,119,460,119)+line(20,109,460,109,gray,'10 8');
          view+=line(240,65,240,272,gray,'3 5')+rect(230,38,20,30,gray,1,5)+rect(232,40,16,26,'#180f21',1,4)+dot(240,47,green?'#462338':pink,5)+dot(240,59,green?cyan:'#16454c',5);
          // Каждая метка соответствует фиксированному числу машин впереди.
          for(let i=0;i<65;i++){
            const a=(i+.5)*d, stopped=green?a>=L:a<=r*L;
            const pos=green?(stopped?-a:L-2*Math.sqrt(a*L)):Math.min(-a,-a/r+(1-r)*L);
            const x=240+pos;
            if(x<23||x>457)continue;
            view+=rect(x-3,86,6,13,stopped?pink:cyan,1,2)+rect(x-.1,88,1.7,9,'#201729',.7);
          }
          view+=txt(19,149,'Плотность',white,'start')+txt(461,149,'100 %',gray,'end');
          view+=line(20,163,460,163,gray,'4 5')+line(20,272,460,272,gray);
          if(green){
            view+=line(20,163,X,163,pink,'',3)+line(X,163,240+L,272,cyan,'',3)+line(240+L,272,460,272,cyan,'',3);
          }else{
            view+=line(20,y,X,y,cyan,'',3)+line(X,y,X,163,pink,'',2)+line(X,163,240,163,pink,'',3)+line(240,163,240,272,pink)+line(240,272,460,272,cyan,'',3);
          }
          view+=line(X,74,X,272,gold,'4 6')+dot(X,163,gold)+txt(40,302,'−200 м',gray,'start')+txt(240,302,'0 м')+txt(440,302,'200 м',gray,'end');
          return [view,fmt(time)+' с'];
        }};
    },
    explain:[
      raw`Для наглядности выберем закон скорости $v=V(1-r)$, где $V$ — свободная скорость, $r=\rho/\rho_{\max}$. В модели на каждую стоящую машину приходится 7,5 м. Число машин сохраняется, поток $q=\rho v$.`,
      raw`=\partial_t\rho+\partial_x q=0,\qquad q'(\rho)=V(1-2r)`,
      raw`На красный справа от фронта стоят машины с $r=1$. Слева машины подъезжают с плотностью $r_0$. Баланс на границе дает скорость разрыва`,
      raw`=D=\frac{0-q(\rho_0)}{\rho_{\max}-\rho_0}=-Vr_0.`,
      raw`На зеленый слева изначально плотная очередь, справа дорога свободна. От светофора расходятся характеристики $x=q'(\rho)t$. Между ними образуется волна разрежения.`,
      raw`=r=\tfrac12(1-x/(Vt)),\qquad -Vt<x<Vt.`,
      raw`Слева от волны $r=1$, справа $r=0$. Внутри волны поток у светофора максимален.`
    ]
  });
  window.EglitExtra=labs;
})();
