(()=>{
'use strict';
const maps={
 viscosity:{
  name:'Две ветви',title:'Как вязкость меняет движение и нагрев',
  rows:[['velocity',null],['strain','dynamic-viscosity'],['navier','dissipation'],['viscous-stress','mechanical-heat'],['ns','heatbalance']],
  pairs:[[0,1],[1,3],[2,4],[1,4],[2,3],[3,5],[4,6],[5,7],[6,8]],
  note:'Обеим ветвям нужны и вязкость $\\mu$, и тензор $\\mathbf E$. Слева найдем, как трение меняет движение. Справа узнаем, сколько механической энергии за секунду переходит во внутреннюю в единице объема.',
  example:'Пусть скорость сдвига равна $20$ с$^{-1}$, а вязкость $0{,}12$ Па·с. Тогда напряжение равно $2{,}4$ Па. Умножаем его на скорость сдвига и получаем $48$ Вт/м³.',
  focus:'strain'
 },
 kinematics:{
  name:'Движение частицы',title:'Как разделить вращение и деформацию',
  rows:[['velocity'],['velocity-gradient'],['spin-tensor','particle-deformation'],['rotation','strain']],
  pairs:[[0,1],[1,2],[1,3],[2,4],[3,5]],
  note:'Сравним скорости соседних точек. Полуразность матрицы производных и ее транспонированной матрицы описывает вращение, полусумма дает скорость деформации.',
  example:'Для вращения как целого $v_x=-\\Omega y$, $v_y=\\Omega x$. В сумме $2e_{xy}=-\\Omega+\\Omega$ производные сокращаются еще до возведения в квадрат. Все компоненты $\\mathbf E$ равны нулю, вязкого нагрева нет.',
  focus:'velocity-gradient'
 },
 navier:{
  name:'Закон Навье',title:'Из чего складывается напряжение',
  rows:[['pressure','second-viscosity','dynamic-viscosity'],['pressure-tensor','volume-stress','shear-tensor'],['tensor'],['navier'],['viscous-stress','ns']],
  pairs:[[0,3],[1,4],[2,5],[3,6],[4,6],[5,6],[6,7],[7,8],[7,9]],
  note:'К давлению добавляются два вязких вклада. Один зависит от скорости изменения объема $\\theta=\\nabla\\cdot\\vec v$, другой — от всех компонент тензора $\\mathbf E$.',
  example:'В несжимаемой жидкости $\\theta=0$. Давление остается, а вязкая часть сводится к $2\\mu\\mathbf E$. В покоящейся жидкости остается только $-p\\mathbf I$.',
  focus:'tensor'
 },
 operators:{
  name:'Операторы',title:'Почему порядок производных важен',
  rows:[['velocity'],['velocity-gradient','divergence'],['vector-lap','grad-div'],['shear-force','volume-force'],['viscous-force']],
  pairs:[[0,1],[0,2],[1,3],[2,4],[3,5],[4,5],[4,6],[5,7],[6,7]],
  note:'Слева берем дивергенцию градиента по строкам. Справа сначала получаем скаляр — дивергенцию скорости, затем его градиент. При постоянных $\\lambda$ и $\\mu$ в вязкую силу входят оба вектора.',
  example:'У поля $\\vec v=(xy+y^2/2,0)$ дивергенция равна $y$. Ее градиент направлен вверх, $(0,1)$, а лапласиан скорости направлен вправо, $(1,0)$.',
  focus:'grad-div'
 },
 forces:{
  name:'Баланс сил',title:'От напряжений к ускорению',
  rows:[['pressure-tensor','volume-stress','shear-tensor'],['pressure-force','volume-force','shear-force'],['div-stress'],['momentum'],['ns']],
  pairs:[[0,3],[1,4],[2,5],[3,6],[4,6],[5,6],[6,7],[7,8]],
  note:'Возьмем дивергенцию каждого слагаемого тензора напряжений. Сложим три вектора силы на единицу объема и добавим массовую силу. Здесь коэффициенты вязкости постоянны.',
  example:'Для $\\vec v=(xy+y^2/2,0)$, $p=4+x$ и $\\lambda=\\mu=1$ получаем $(-1,0)+(0,1)+(1,1)=(0,2)$ в согласованных единицах.',
  focus:'div-stress'
 },
 friction:{
  name:'Сдвиг и нагрев',title:'Куда уходит работа стенки',
  rows:[['flow-couette'],['work'],['particle-deformation'],['strain'],['dissipation'],['mechanical-heat'],['internal','temperature']],
  pairs:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[5,7]],
  note:'Верхняя пластина движется со скоростью $U$. При зазоре $h$ соседние слои сдвигаются со скоростью $U/h$. Тепло может уходить через стенки, поэтому при ненулевой диссипации температура не обязательно растет.',
  example:'При постоянной вязкости $\\Phi=\\mu(U/h)^2$. Уменьшим зазор вдвое при прежней скорости. На каждый кубометр придется вчетверо больше мощности.',
  focus:'mechanical-heat'
 }
};
const labels={
 velocity:'Поле скоростей',strain:'Тензор скоростей деформации $\\mathbf E$','dynamic-viscosity':'Вязкость $\\mu$',navier:'Закон Навье',
 dissipation:'Диссипативная функция',ns:'Уравнение движения',heatbalance:'Уравнение внутренней энергии','mechanical-heat':'Превращение механической энергии во внутреннюю',
 'pressure-tensor':'$-p\\mathbf I$','volume-stress':'$\\lambda\\theta\\mathbf I$','shear-tensor':'$2\\mu\\mathbf E$','second-viscosity':'Второй коэффициент $\\lambda$',
 pressure:'Давление $p$','vector-lap':'Лапласиан $\\Delta\\vec v$','grad-div':'Градиент $\\nabla\\theta$',
 'volume-force':'$\\lambda\\nabla\\theta$','pressure-force':'$-\\nabla p$','shear-force':'$\\mu(\\Delta\\vec v + \\nabla\\theta)$',
 'div-stress':'Дивергенция тензора напряжений','viscous-force':'Вязкая сила на единицу объема',divergence:'Дивергенция $\\theta$',rotation:'Угловая скорость',work:'Работа стенки',
 temperature:'Нагрев без потерь',internal:'Внутренняя энергия'
};
const colors=id=>/^(velocity|strain|divergence|rotation|spin|particle|grad-|vector-)/.test(id)?'aqua':/^(dynamic-|second-|pressure$)/.test(id)?'lilac':/^(ns|heatbalance|internal|temperature|momentum|div-stress|viscous-force)$/.test(id)?'sage':'gold';
let resize;
function build(id,root,ui){
 const {txt,math,saveButton,readButton,sourceButton,showPanel}=ui;
 const spec=maps[id],keys=spec.rows.flat().filter(Boolean);
 const title=key=>txt(labels[key]||Hydro.topics[key].title);
 const links=spec.pairs.map(([a,b])=>ATLAS.edges.find(e=>e.a===keys[a]&&e.b===keys[b]));
 const result={id,keys,focus:spec.focus,name:spec.name,select};
 const cols=Math.max(...spec.rows.map(row=>row.length));
 resize?.disconnect();
 root.innerHTML='<nav class="br-tabs" aria-label="Схемы вязкости">'+Object.entries(maps).map(([k,m])=>'<button data-diagram="'+k+'" aria-pressed="'+(k===id)+'">'+m.name+'</button>').join('')+'</nav>'+
 '<h2>'+spec.title+'</h2><div class="br-grid" style="--cols:'+cols+';--rows:'+spec.rows.length+'"><svg aria-hidden="true"></svg>'+
 spec.rows.map((row,i)=>row.map((key,j)=>!key?'':'<button data-concept="'+key+'" style="--tone:var(--'+colors(key)+');grid-row:'+(i+1)+';grid-column:'+(row.length===1?'1/-1':j+1)+'" aria-pressed="false">'+title(key)+'</button>').join('')).join('')+'</div>';
 const grid=root.querySelector('.br-grid'),svg=grid.querySelector('svg');
 const buttons=new Map([...grid.querySelectorAll('button')].map(el=>[el.dataset.concept,el]));
 function draw(focused){
  const bounds=grid.getBoundingClientRect();if(!bounds.width)return;
  const point=(key,end,other)=>{
   const b=buttons.get(key).getBoundingClientRect(),d=buttons.get(other).getBoundingClientRect();
   const dx=d.x+d.width/2-b.x-b.width/2;
   const multiple=links.some(e=>e[end?'b':'a']===key&&e[end?'a':'b']!==other);
   return [b.x-bounds.x+b.width*(.5+(Math.abs(dx)>3&&multiple?(end ? .32 : .16)*Math.sign(dx):0)),b.y-bounds.y+(end?0:b.height)];
  };
  svg.innerHTML=links.slice().sort((a,b)=>+(a.a===focused||a.b===focused)-+(b.a===focused||b.b===focused)).map(e=>{
   const [x,y]=point(e.a,false,e.b),[u,v]=point(e.b,true,e.a);
   const active=focused===e.a||focused===e.b,c='var(--'+colors(e.a)+')';
   const cross=Math.abs(x-u)>3,mid=y+(v-y)*(e.a==='dynamic-viscosity' ? .65 : .35),r=Math.min(7,Math.abs(x-u)/2,(v-y)*.18),m=r*Math.sign(u-x);
   const d='M'+x+' '+y+(cross?' V'+(mid-r)+' q0 '+r+' '+m+' '+r+' H'+(u-m)+' q'+m+' 0 '+m+' '+r:'')+' V'+(v-5);
   return '<g stroke="'+c+'" fill="none" opacity="'+(!focused||active?1:.55)+'"><path d="'+d+'" stroke="var(--cream)" stroke-width="6"/><path d="'+d+'" stroke-width="'+(active?2.8:1.65)+'"/><path d="M'+u+' '+(v-1)+'l-4 -7h8z" fill="'+c+'" stroke="none"/></g>'
  }).join('')
 }
 let selected;
 function select(k){
  selected=k;result.focus=k||spec.focus;
  for(const [key,el] of buttons)el.setAttribute('aria-pressed',k===key);
  const t=Hydro.topics[k],related=links.filter(e=>e.a===k||e.b===k);
  const note=t?'<h3>'+title(k)+'</h3><div class="br-math">'+math(t.formula)+'</div><p>'+txt(t.intro)+'</p>'+
   '<div class="br-neighbors">'+related.map(e=>'<button data-concept="'+(e.a===k?e.b:e.a)+'">'+(e.a===k?'→ ':'← ')+title(e.a===k?e.b:e.a)+'</button>').join('')+'</div>'+
   '<div class="read-buttons">'+readButton(k,'На общей карте')+sourceButton(k)+saveButton([k])+'</div><button class="br-back" data-diagram="'+id+'">← Вся схема</button>':
   '<h3>'+spec.name+'</h3><p>'+txt(spec.note)+'</p><p class="read-condition">'+txt(spec.example)+'</p><p>Выберите узел, чтобы подсветить его связи и открыть формулу.</p><div class="read-buttons">'+saveButton(keys)+'</div>';
  showPanel('relation','<div class="read-kicker">Вязкость · '+links.length+' '+(links.length<5?'связи':'связей')+'</div>'+note+
   '<a class="book-jump" href="#heating">Опыт · Нагрев между пластинами ↗</a>');
  draw(k)
 }
 resize=new ResizeObserver(()=>draw(selected));resize.observe(grid);
 for(const el of buttons.values())resize.observe(el);
 return result
}
window.AtlasBranches={maps,labels,build,matches:h=>h.startsWith('#atlas/')&&Object.hasOwn(maps,h.slice(7))};
})();
