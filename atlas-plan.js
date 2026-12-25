// These are pairs of incoming arrows on the full sheet, not a second graph.
window.AtlasPlan=(()=>{
'use strict';
const t=String.raw;
const laws=[
 {
  key:'continuity',name:'Масса',title:'Баланс массы',shape:'Порция газа',mark:'V_*',color:'cobalt',
  source:'mass',nodes:['flux','mass','divergence','continuity'],
  labels:['Запас','Размер'],
  sides:[['mass','Масса порции',t`\frac{d}{dt}\int_{V_*}\rho\,dV=0`],['divergence','Расширение',t`\frac{1}{\delta V}\frac{D\,\delta V}{Dt}=\nabla\cdot\vec v`]],
  ask:'Что меняет поршень?',
  scene:t`В цилиндре 1,2 г газа. Под поршнем один литр. Сожмите газ, не выпуская его наружу. Что станет со средней плотностью?`,
  states:['До сжатия','После'],
  change:['Запомните, сколько точек под поршнем. Каждая обозначает одинаковую массу.','Точек столько же. Теперь они занимают 0,8 л.'],
  result:[t`Масса газа в одном литре равна 1,2 г. Средняя плотность $\bar\rho_1=1{,}2$ кг/м³.`,t`$\bar\rho_2=1{,}2/0{,}8=1{,}5$ кг/м³. Объем сократился на 20 %, а плотность выросла на 25 %.`],
  meaning:'Граница порции движется вместе с газом. Когда соседние частицы сближаются со всех сторон, тот же запас массы помещается в меньшем объеме.',
  condition:'Во время сжатия дивергенция скорости отрицательна там, где объем малой частицы уменьшается. После остановки знак по одной плотности уже не узнать.',
  question:'Почему масса прежняя, хотя плотность стала больше?'
 },
 {
  key:'fluid-impulse',name:'Импульс',title:'Баланс импульса',shape:'Слой воды',mark:'V_*',color:'violet',
  source:'body-force',nodes:['body-force','surface-force','fluid-impulse'],
  labels:['Внутри','На границе'],
  sides:[['body-force','Тяжесть',t`\vec F_m=\int_{V_*}\rho\vec g\,dV`],['surface-force','Давление',t`\vec F_S=-\oint_{\partial V_*}p\,\vec n\,dS`]],
  ask:'Когда слой ускорится?',
  scene:'Выделите в трубе килограмм воды. Тяжесть тянет его вниз с силой 10 Н. Снизу давление больше, чем сверху. Хватит ли разности давлений для подъема из покоя?',
  states:['Равновесие','Подпор'],
  change:['Давление дает суммарно 10 Н вверх. Силы уравновешены.','Давление дает суммарно 12 Н вверх. Сила тяжести осталась прежней.'],
  result:[t`Выберем ось вверх. $\frac{dK_z}{dt}=10-10=0$ Н. Если слой покоился, он останется в покое.`,t`$\frac{dK_z}{dt}=12-10=2$ Н. Центр масс слоя ускоряется вверх на $2$ м/с².`],
  meaning:'Тяжесть приложена к каждой частице. Давление соседней воды действует на границу слоя. Чтобы найти изменение импульса всей порции, складываем обе силы с учетом их направлений.',
  condition:'Стенки трубы вертикальны. Пренебрегаем трением. Нормаль направлена наружу, поэтому давление действует против нее.',
  question:'Почему одного значения давления под слоем недостаточно?'
 },
 {
  key:'internal',name:'Энергия',title:'Баланс внутренней энергии',shape:'Слой масла',mark:'V_*',color:'clay',
  source:'energy',nodes:['energy','heatflux','dissipation','internal'],
  labels:['На границе','Внутри'],
  sides:[['heatflux','Теплоотдача',t`P_{\rm out}=\oint_{\partial V_*}\vec q\cdot\vec n\,dS`],['dissipation','Трение',t`P_{\rm visc}=\int_{V_*}\Phi\,dV`]],
  ask:'Может ли масло остыть при трении?',
  scene:'Движущаяся пластина увлекает слой масла. Из-за вязкости во внутреннюю энергию переходит 50 Дж каждую секунду. Чтобы нагреть весь слой на один градус, нужно 1000 Дж.',
  states:['Изоляция','Охлаждение'],
  change:['Тепло через стенки не уходит. Включите охлаждение и сравните.','Холодные стенки отводят 80 Вт. Слои по-прежнему трутся друг о друга.'],
  result:[t`За 100 с масло получает $50\cdot100=5000$ Дж. Средняя температура повышается на $5000/1000=5$ К.`,t`За 100 с изменение энергии равно $(50-80)\cdot100=-3000$ Дж. В среднем масло остынет на 3 К.`],
  meaning:'Трение превращает механическую энергию во внутреннюю по всему слою. Тепло может покинуть слой через границу. Если потери больше притока, температура падает.',
  condition:'Масло несжимаемо. Теплоемкость и мощности считаем постоянными в течение опыта. Других источников тепла нет.',
  question:'Что определяет знак изменения температуры?'
 }
];
const aqua='var(--cobalt)',pink='var(--clay)',violet='var(--violet)',gold='var(--gold)',ink='var(--graphite)',paper='var(--cream)';
const path=(d,c,w=1.6,f='none',extra='')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="'+f+'" '+extra+'/>';
const dot=(x,y,r,color)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>';
function arrow(x,y,dx,dy,c,w=2.4){
 const a=Math.atan2(dy,dx)*180/Math.PI,L=Math.hypot(dx,dy);
 return '<g transform="translate('+x+' '+y+') rotate('+a+')">'+path('M0 0H'+L+'m-6 -4 6 4-6 4',c,w)+'</g>'
}
function piston(compressed){
 const y=compressed?47:33,h=103-y;
 let s=path('M41 16V103a50 12 0 0 0 100 0V16',ink,1.8)
  +path('M41 '+y+'v'+h+'a50 12 0 0 0 100 0V'+y+'Z',aqua,1,aqua,'fill-opacity=".13"')
  +path('M41 16a50 12 0 1 1 100 0a50 12 0 1 1-100 0',ink,1.35,'none','opacity=".45"');
 for(let j=0;j<4;j++)for(let i=0;i<6;i++){
  const x=53+i*14+(j%2)*5;
  s+=dot(x,y+17+(h-23)*j/3+(i%2)*2,2.65,aqua)
 }
 s+=path('M41 '+y+'a50 12 0 1 0 100 0v-7a50 12 0 0 0-100 0Z',aqua,2,paper)
  +path('M41 '+(y-7)+'a50 12 0 0 0 100 0',aqua,1.7,aqua,'fill-opacity=".21"')
  +path('M83 4v'+(y-11)+'q8 5 16 0V4',ink,1.6,paper)
  +path('M83 4q8 5 16 0q-8-5-16 0Z',ink,1.4);
 for(let j=0;j<=5;j++)s+=path('M150 '+(103-14*j)+'h'+(j%2?7:12),j===(compressed?4:5)?pink:ink,j===(compressed?4:5)?3:1.15);
 if(compressed)s+=arrow(23,12,0,28,pink,2.8)+arrow(158,5,0,20,pink,2.8);
 return s
}
function column(lift){
 let s='';
 for(let x of [36,125])s+=path('M'+x+' 9V112l26-14V8',ink,1.1,violet,'fill-opacity=".065" stroke-opacity=".43"');
 s+=path('M36 88l26-16h89v16l-26 16H36Z','none',0,violet,'fill-opacity=".05"')
  +path('M36 47l26-16h89v40l-26 16H36Z',violet,1.9,violet,'fill-opacity=".2"')
  +path('M36 47H125L151 31M125 47V87',violet,1.9)
  +path('M62 31V71H151M62 71L36 87',violet,1,'none','stroke-dasharray="3 4"');
 for(const x of [47,67,88,108])s+=path('M'+x+' 47l26-16',violet,.8,'none','opacity=".58"');
 for(const x of [51,78,108])for(const y of [55,70])s+=dot(x,y,1.9,violet);
 const f=lift?48:40;
 s+=dot(83,62,4,pink)+arrow(83,62,0,40,pink,3.6)+dot(108,58,4,aqua)+arrow(108,58,0,-f,aqua,3.6);
 if(lift)s+=path('M161 48l7-7 7 7M161 61l7-7 7 7',aqua,2.8);
 return s
}
function oil(cold){
 let s=path('M26 41h117l22-14v53l-22 14H26Z',gold,1.6,gold,'fill-opacity=".14"')
 +path('M143 41V94M26 54h117l22-14M26 66h117l22-14',gold,1,'none','opacity=".65"');
 for(const y of [41,101])s+=path('M22 '+y+'h124l24-15v-7H46L22 '+(y-7)+'Z',pink,1.8,paper)
  +path('M22 '+(y-7)+'h124l24-15H46ZM146 '+(y-7)+'v7',pink,1.3,pink,'fill-opacity=".22"');
 s+=arrow(56,9,78,0,pink,2.5);
 for(let j=0;j<3;j++)s+=arrow(47,48+12*j,71-27*j,0,gold,2.6);
 if(cold)for(const x of [65,98,130])s+=arrow(x,85,0,31,aqua,2.5);
 else for(let x=37;x<=133;x+=12)s+=path('M'+x+' 101l-7 8',pink,1.35);
 return s
}
function surface(i,changed){
 return '<svg xmlns="http://www.w3.org/2000/svg" class="atlas-sketch" viewBox="0 0 192 122" role="img" aria-label="'+laws[i].shape+'. '+laws[i].states[+changed]+'" stroke-linecap="round" stroke-linejoin="round">'+[piston,column,oil][i](changed)+'</svg>'
}
return {laws,surface}
})();
