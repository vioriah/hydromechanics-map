// Two states of the same apparatus. One scale and one orientation per pair.
window.MapDrawing=(id,changed=false)=>{
 const ink='var(--graphite)',water='var(--cobalt)',hot='var(--clay)',rule='var(--violet)',gold='var(--gold)',bg='var(--cream)';
 let shapes='',alt='';
 function path(d,color=ink,w=2,fill='none',alpha=1,dashed=false){
  shapes+='<path d="'+d+'" stroke="'+color+'" stroke-width="'+w+'" fill="'+fill+'" opacity="'+alpha+'"'+(dashed?' stroke-dasharray="4 5"':'')+'/>'
 }
 function line(x,y,X,Y,...args){path('M'+x+' '+y+'L'+X+' '+Y,...args)}
 function dash(x,y,X,Y,c=rule){line(x,y,X,Y,c,1.5,'none',.84,true)}
 function box(x,y,w,h,c,a=1){path('M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z','none',0,c,a)}
 function circle(x,y,r,c=ink,fill=bg,w=2){shapes+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+c+'" stroke-width="'+w+'"/>'}
 function label(x,y,text,color=ink,size=15){shapes+='<text x="'+x+'" y="'+y+'" fill="'+color+'" font-size="'+size+'" text-anchor="middle">'+text+'</text>'}
 function arrow(x,y,X,Y,c=water,w=2.5){
  const a=Math.atan2(Y-y,X-x);
  line(x,y,X,Y,c,w);
  for(const d of [-.5,.5])line(X,Y,X-8*Math.cos(a+d),Y-8*Math.sin(a+d),c,w)
 }
 function plate(x,y,w){
  line(x,y,x+w,y,ink,3);
  for(let j=x+5;j<x+w;j+=12)line(j,y,j-5,y+(y>75?6:-6),ink,1.2,'none',.55)
 }
 function tank(x,y,w,h,c){
  box(x,y,w,h,c,.09);
  path('M'+x+' '+y+'v'+h+'h'+w+'v-'+h,ink,2.5)
 }
 if(id==='probe'){
  alt=changed?'Датчик за секунду уносит на два метра вправо в более теплую воду':'Датчик закреплен над одной точкой канала. Вода движется вправо';
  const start=110,x=changed?265:start;
  for(let i=0;i<15;i++)box(21+24*i,42,24,72,i<8?water:hot,.03+.018*Math.abs(i-7));
  for(const y of [42,114])line(21,y,381,y,rule,1.4);
  for(const j of [48,155,300])for(const y of [65,93])arrow(j,y,j+43,y,water,2);
  if(changed){
   dash(start,43,start,114);circle(start,75,5,rule,'none');
   arrow(start+10,24,x-6,24,hot);label(190,16,'2 м/с',hot);
   path('M245 41h40l-8 10h-24Z',hot,2,bg)
  }else{
   plate(58,25,105);line(64,26,64,45,ink);line(156,26,156,45,ink);
   label(269,25,'2 м/с',water)
  }
  line(x,changed?52:26,x,75,hot,3);
  circle(x,75,9,hot,bg,3);circle(x,75,3,hot,hot);
  label(start,138,'x = 0');label(265,138,'x = 2 м')
 }
 if(id==='patch'){
  alt=changed?'Две метки вдоль осей. Поток наклоняет вертикальную метку вправо, уменьшая прямой угол':'Колесо в сдвиговом потоке, верхние слои жидкости движутся вправо быстрее';
  for(let i=1;i<=5;i++){
   const y=128-i*21;
   arrow(31,y,31+i*20,y,water);
   arrow(293,y,293+i*16,y,water)
  }
  arrow(18,128,18,17,ink,1.6);arrow(18,128,151,128,ink,1.6);
  label(19,11,'y',ink,13);label(155,142,'x',ink,13);
  if(changed){
   dash(195,109,195,19);line(195,109,267,109,hot,3);line(195,109,244,27,hot,3);
   path('M214 78 A36 36 0 0 1 231 109',gold,2);label(242,88,'α',gold,18);
   for(const [x,y] of [[195,109],[267,109],[244,27]])circle(x,y,4,hot,hot)
  }else{
   circle(212,74,45,rule,'none');
   for(let i=0;i<8;i++){
    const x=Math.cos(i*Math.PI/4),y=Math.sin(i*Math.PI/4);
    line(212,74,212+44*x,74+44*y,rule,2);
    line(212+33*x,74+33*y,212+45*x,74+45*y,hot,6)
   }
   circle(212,74,6,hot,bg,3);path('M174 32A56 56 0 0 1 250 32l-10 -1M250 32l-1 -10',hot,2.5)
  }
 }
 if(id==='tank'){
  alt='Бак с притоком шесть литров в секунду. '+(changed?'Из нижнего крана вытекает два литра в секунду':'Слив перекрыт');
  tank(102,24,175,108,water);
  const h=changed?73:87;
  box(104,h,171,130-h,water,.2);line(103,h,276,h,water);
  path('M24 41H140V65M24 56H125V65',ink);
  for(const x of [129,135])line(x,66,x,h+12,water,2.6);
  arrow(31,48,88,48,water);label(52,27,'6 л/с',water);
  box(276,99,73,13,bg);path('M277 99h72M277 112h72',ink);
  if(changed){
   arrow(286,105,376,105,water);label(334,86,'2 л/с',water);
   dash(104,50,276,50,rule);arrow(220,h-7,220,49,hot,2)
  }else{
   line(319,93,319,118,hot,5);label(332,80,'закрыт',hot,14);
   arrow(220,h-7,220,43,hot,2)
  }
 }
 if(id==='nozzle'){
  alt='Непроницаемая трубка сужается вдвое по площади. '+(changed?'Плотность воды постоянна':'Плотность газа на выходе вдвое выше');
  const top='M25 33H120C190 33 204 47 275 47H375',bottom='M25 119H120C190 119 204 105 275 105H375';
  path(top+'V105H275C204 105 190 119 120 119H25Z','none',0,water,.1);
  path(top,ink,2.6);path(bottom,ink,2.6);
  dash(76,31,76,121,rule);dash(324,45,324,107,rule);
  for(const sign of [-1,1])path('M25 '+(76+sign*23)+'h95c70 0 84 '+(-sign*9)+' 155 '+(-sign*9)+'h100',water,1.5,'none',.58);
  arrow(32,76,78,76);arrow(294,76,changed?371:340,76);
  label(76,21,'4 см²');label(324,35,'2 см²');label(202,64,'3 м/с',water);
  label(76,142,'ρ',hot,18);label(324,132,changed?'ρ':'2ρ',hot,18)
 }
 if(id==='wall'){
  alt=changed?'Верхняя пластина движется влево и увлекает жидкость':'Верхняя пластина движется вправо. Скорость меняется линейно по высоте';
  const top=changed?116:284;
  box(62,40,276,82,water,.08);plate(62,40,276);plate(62,122,276);
  dash(188,40,188,122);
  for(let i=1;i<5;i++)arrow(188,122-i*16.4,188+(top-188)*i/5,122-i*16.4);
  line(188,122,top,40,water);circle(top,40,4,hot,hot);
  arrow(188,20,top,20,hot,3);
  label(changed?258:121,25,changed?'0,3 м/с':'0,4 м/с',hot);
  line(353,40,353,122,rule,1.7);line(346,40,361,40,rule);line(346,122,361,122,rule);
  label(376,85,'2 мм',ink,14);label(190,145,'U = 0')
 }
 if(id==='heat'){
  alt=changed?'Один килограмм жидкости до нагрева и после него':'Температура растет вправо. Поток тепла направлен влево';
  if(!changed){
   for(let i=0;i<12;i++)box(44+26*i,54,26,57,i<6?water:hot,.09+.066*Math.abs(i-5.5));
   path('M44 54h312M44 111h312',ink,1.8);arrow(115,29,285,29,hot);label(197,20,'рост T',hot);
   arrow(296,83,104,83,water,3.5);label(198,74,'q',ink,18);
   arrow(42,131,358,131,ink,1.5);label(371,135,'x')
  }else{
   for(const [x,c,t] of [[42,water,20],[248,hot,23]]){
    tank(x,34,110,82,c);box(x+2,61,106,54,c,.24);line(x+1,61,x+109,61,c);
    label(x+55,91,'1 кг',ink);label(x+55,26,t+' °C',c,17);
    for(let i=0;i<3;i++)arrow(x+25+i*30,142,x+25+i*30,122,hot,1.8)
   }
   arrow(168,77,232,77,rule,2)
  }
 }
 if(id==='work'){
  alt='Газ толкает поршень вправо. '+(changed?'Привод смещает поршень влево на полметра':'Поршень движется вправо со скоростью два метра в секунду');
  const x=changed?170:236;
  box(34,32,x-34,88,water,.13);
  path('M344 32H34V120H344',ink,2.8);
  box(x,34,12,84,rule);line(x+12,76,370,76,rule,7);
  for(const y of [50,76,102])arrow(x-67,y,x-4,y,water);
  label(72,80,'газ',water,16);
  arrow(x,17,x+63,17,hot,2.7);label(x-35,22,'6 Н',hot);
  dash(x,120,x,146);arrow(x,138,x+(changed?-93:93),138,gold,2.8);
  label(x+(changed?59:-58),143,changed?'0,5 м':'2 м/с',gold)
 }
 if(id==='gas'){
  alt=changed?'При теплоизоляции поршень сжимает газ до одной восьмой исходного объема':'Газ нагревают при постоянном давлении, поршень поднимается';
  const y=changed?111:34;
  box(98,y,160,124-y,water,.14);
  path('M98 16V124H258V16',ink,3);
  box(100,y-9,156,9,rule);line(178,6,178,y-8,rule,8);
  for(let i=0;i<10;i++)for(let j=0;j<3;j++)circle(109+i*15,y+(j+.5)*(124-y)/3,1.5,water,water,0);
  if(changed){
   dash(98,20,258,20);arrow(205,32,205,93,hot,3);
   label(313,25,'V₁');label(313,121,'V₁ / 8',water);label(317,72,'Q = 0',ink);
   for(let i=28;i<=124;i+=9)line(88,i,95,i-7,rule,1.5)
  }else{
   arrow(277,90,277,27,water,2.6);label(339,58,'p = const',ink);
   for(let i=118;i<252;i+=24)arrow(i,149,i,130,hot,2)
  }
 }
 return '<svg class="case-art" role="img" aria-label="'+alt+'" viewBox="0 0 400 152" stroke-linejoin="round" stroke-linecap="round">'+shapes+'</svg>'
};
