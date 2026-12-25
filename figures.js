(()=>{
'use strict';
const {renderers,vectorLetter,teal,blue,orange,grey,dark,num,label,arrow,line,path,curve,pin,dash}=window.HydroFigures;
const pale='var(--divider,#bdd7d6)';
const circle=(x,y,r,stroke,fill='none',w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+stroke+'" fill="'+fill+'" stroke-width="'+w+'"/>';
const rect=(x,y,w,h,c,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>';
const area=(d,c,opacity=.35)=>'<path d="'+d+'Z" fill="'+c+'" opacity="'+opacity+'"/>';
const arc=(cx,cy,r,a,b)=>curve(t=>[cx+r*Math.cos(t),cy-r*Math.sin(t)],a,b,44);
const angle=f=>Math.round(180*f);
const round=x=>num(Math.abs(x)<.005?0:x);
function gradient(f){
 const deg=angle(f),a=deg*Math.PI/180,c=Math.cos(a),x=230+108*c,y=171-108*Math.sin(a);
 let g=label(230,24,'T = 20 + 2x (x в метрах)',dark);
 const colors=['var(--cool,#deeff9)','var(--water,#e5f6f7)','var(--success-bg,#f4f7e8)','var(--warn-bg,#ffedd9)'];
 for(let k=0;k<5;k++){
  const u=42+94*k;
  if(k<4)g+=rect(u,42,94,158,colors[k]);
  g+=line(u,42,u,200,k===2?blue:pale,1.5)+label(u,221,(16+2*k)+' °C',grey);
 }
 g+=arrow(230,171,395,171,teal,3,9)+label(391,158,'∇T',teal);
 if(deg>5)g+=path(arc(230,171,34,0,a),grey,1.6);
 if(deg>4&&deg<176)g+=line(x,y,x,171,orange,1.5,dash);
 g+=arrow(230,171,x,y,orange,3.4,9)+pin(230,171,5,orange)+label(x+14*Math.sin(a),y-10,vectorLetter('n'),orange,'middle',18);
 g+=label(230,262,'dT/ds = 2 cos α = '+round(2*c)+' °C/м',orange,'middle',18);
 return [g,'Угол α между $\\nabla T$ и $\\vec{n}$',deg+'°','0°','180°'];
}
function couette(f){
 const u=4*f;
 let g=label(50,33,'U = '+num(u)+' м/с',orange,'start',17);
 if(u)g+=arrow(212,28,212+166*f,28,orange,3,Math.min(8,83*f));
 for(const y of [60,242])g+=line(42,y,418,y,dark,5);
 for(let k=0;k<=6;k++){
  const y=242-182*k/6,len=162*f*k/6;
  if(len>1)g+=arrow(66,y,66+len,y,blue,2.2,Math.min(7,len/2));
  g+=pin(66,y,3,teal);
 }
 g+=line(66,242,66+162*f,60,teal,2,dash);
 g+=label(50,273,'U = 0',grey,'start')+label(410,273,'В середине   '+num(u/2)+' м/с',teal,'end',16);
 // A marked square after a fixed interval. Displacement is proportional to height.
 const x=251,a=64,b=206,t=b-a,xt=x+(242-t)*f,xb=x+(242-b)*f;
 const d='M'+xt+' '+t+'h'+a+'L'+(xb+a)+' '+b+'h-'+a+'Z';
 g+=path('M'+x+' '+t+'h'+a+'v'+a+'h-'+a+'Z',grey,1.6,dash)+area(d,'var(--cyan,#97e3d0)')+path(d,teal,2.5);
 for(const [l,y] of [[xt,t],[xb,b]])for(const u of [l,l+a])g+=pin(u,y,5,orange);
 return [g,'Скорость верхней пластины',num(u)+' м/с','0 м/с','4 м/с'];
}
function rotation(f){
 const out=renderers[1](1,f);
 out[0]=circle(230,148,52*Math.SQRT2,pale,'none',1.6)+out[0];
 out[3]='0°';out[4]='90°';
 return out;
}
function throat(f){
 // Keep area in hundredths so the displayed speed equals Q/S at every setting.
 const b=1-Math.round(50*f)/100;
 const out=renderers[2](2,(1-b)/.68);
 out[4]='0,5 м²';
 return out;
}
function vortices(f){
 const r=.5+2*f,R=32*r;
 let g=line(230,15,230,249,pale,1.3);
 for(const [x,color,solid] of [[116,teal,true],[344,blue,false]]){
  const v=solid?r:1/r;
  g+=label(x,25,solid?'Вращение как целое':'Потенциальный вихрь',dark,'middle',15);
  for(let i=1;i<=5;i++)g+=circle(x,122,16*i,pale);
  g+=circle(x,122,R,color,'none',2.6)+line(x,122,x+R,122,grey,1.5,dash);
  g+=solid?pin(x,122,4,teal):circle(x,122,4,grey,'var(--panel,#ffffff)',2);
  for(const s of [-1,1])g+=arrow(x+s*R,122,x+s*R,122-s*25*v,orange,2.8,7);
  g+=label(x,229,solid?'v = Ωr':'v = m/r',color)+label(x,253,'Γ = '+num(2*Math.PI*r*v)+' м²/с',color,'middle',17);
  g+=label(x,278,solid?'Ω = 1 рад/с':'m = 1 м²/с',grey,'middle',14);
 }
 return [g,'Радиус обхода',num(r)+' м','0,5 м','2,5 м'];
}
function masses(f){
 const m=.25+Math.round(75*f)*.05,xc=4*m/(1+m),x=58+86*xc;
 let g=label(230,29,'Центр масс двух точек',dark,'middle',17);
 g+=line(58,137,402,137,pale,5)+line(x,85,x,203,orange,1.8,dash);
 for(const [u,w] of [[58,1],[402,m]]){
  g+=circle(u,137,17*Math.sqrt(w),teal,'var(--stream,#a7e5d9)',2)+pin(u,137,4,teal)+label(u,85,num(w)+' кг',teal,'middle',17);
 }
 g+=label(x,68,'C',orange,'middle',19)+pin(x,137,7,orange);
 g+=arrow(42,203,438,203,grey,1.6);
 for(let k=0;k<=4;k++){
  const p=58+86*k;
  g+=line(p,199,p,207,grey,1.7)+label(p,227,k,grey);
 }
 g+=label(436,227,'x, м',grey)+label(230,267,'x꜀ = 4 · '+num(m)+' / (1 + '+num(m)+') = '+num(xc)+' м',orange,'middle',17);
 return [g,'Масса справа',num(m)+' кг','0,25 кг','4 кг'];
}
function stress(f){
 const deg=angle(f),a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a),tx=-2*c+s,ty=c-3*s;
 const x=140,y=150;
 let g=circle(x,y,109,pale,'var(--water,#edf8f6)',1.4);
 g+=arrow(17,y,268,y,pale,1.6)+arrow(x,272,x,27,pale,1.6);
 g+=label(268,141,'x',grey)+label(126,28,'y',grey);
 g+=line(x-104*s,y-104*c,x+104*s,y+104*c,dark,4);
 if(deg>4)g+=path(arc(x,y,29,0,a),grey,1.2);
 g+=arrow(x,y,x+85*c,y-85*s,teal,3.1,9)+arrow(x,y,x+30*tx,y-30*ty,orange,3.1,9)+pin(x,y,5,grey);
 g+=label(364,46,'Напряжения, Па',dark);
 g+=label(307,92,'<tspan font-weight="800">P</tspan> =',dark,'end',17)+path('M330 62H322V110H330M422 62H430V110H422',dark,1.7);
 for(const [i,j,v] of [[350,80,'−2'],[401,80,'1'],[350,102,'1'],[401,102,'−3']])g+=label(i,j,v,dark,'middle',16);
 g+=label(364,154,'Нормаль '+vectorLetter('n'),teal)+label(364,180,'('+round(c)+' ; '+round(s)+')',teal,'middle',17);
 g+=label(364,225,'<tspan font-weight="800">P</tspan> '+vectorLetter('n')+', Па',orange)+label(364,251,'('+round(tx)+' ; '+round(ty)+')',orange,'middle',17);
 return [g,'Угол нормали с осью x',deg+'°','0°','180°'];
}
function models(f){
 const ideal=f<.5;
 const [drawing]=renderers[5](ideal?1:2,.75);
 const g=drawing+label(228,271,ideal?'Скольжение':'Прилипание',dark);
 return [g,'Модель жидкости',ideal?'Идеальная':'Вязкая','Идеальная','Вязкая'];
}
function energy(f){
 const heat=Math.round(4200*f),motion=4200-heat,w=380*heat/4200;
 let g=label(230,29,'Мешалка выключена   ·   1 кг воды',dark,'middle',16);
 g+=label(40,69,'Движение',blue,'start')+label(420,69,'Нагрев',orange,'end');
 g+=label(40,97,num(motion)+' Дж',blue,'start',20)+label(420,97,num(heat)+' Дж',orange,'end',20);
 g+=rect(40,116,380-w,38,blue)+rect(420-w,116,w,38,orange);
 g+=line(40,166,420,166,grey,1.3)+line(40,161,40,171,grey,1.3)+line(420,161,420,171,grey,1.3);
 g+=label(230,193,'K + ΔU = 4 200 Дж',dark,'middle',17);
 g+=label(230,236,'ΔT = ΔU / (m C) = '+num(heat/4200)+' °C',orange,'middle',19);
 g+=label(230,269,'C = 4 200 Дж/(кг·К)',grey);
 return [g,'Доля энергии на нагрев',Math.round(f*100)+' %','0 %','100 %'];
}
function example(f){
 const u=4*f,T=20+u*u/4,h=144,base=198;
 let g=label(115,29,'Скорость, м/с',teal,'middle',16)+label(345,29,'Температура, °C',orange,'middle',16);
 const at=t=>base-h*t;
 for(const x of [44,272]){
  g+=rect(x,54,144,h,'var(--water,#eaf5f5)');
  for(let k=1;k<4;k++)g+=line(x,at(k/4),x+144,at(k/4),pale,1,dash);
  for(const y of [54,base])g+=line(x-10,y,x+154,y,dark,3);
 }
 const v=t=>[44+144*f*t,at(t)],temp=t=>[272+144*u*u*t*(1-t)/4,at(t)];
 for(let k=1;k<6;k++){
  const [x,y]=v(k/6);
  if(x>46)g+=arrow(44,y,x,y,blue,1.9,Math.min(6,(x-44)/2));
 }
 g+=path(curve(v),teal,3)+area(curve(temp),'var(--warm-fill,#ffc582)')+path(curve(temp),orange,3);
 for(const t of [0,.5,1])g+=pin(...v(t),5,teal)+pin(...temp(t),5,orange);
 for(const [y,z] of [[54,'h'],[126,'h/2'],[198,'0']])g+=label(230,y+5,z,grey);
 for(const [x,z] of [[44,'0'],[188,'4'],[272,'20'],[416,'24']])g+=label(x,218,z,grey,'middle',14);
 g+=label(115,249,'В центре   '+num(u/2)+' м/с',teal,'middle',16)+label(345,249,'В центре   '+num(T)+' °C',orange,'middle',16);
 g+=label(230,279,'τ = '+num(u)+' Па      ·      Φ = '+num(u*u)+' Вт/м³',dark,'middle',16);
 return [g,'Скорость пластины',num(u)+' м/с','0 м/с','4 м/с'];
}
const reuse=(index,variant)=>f=>renderers[index](variant,f);
const lessons={
 3:reuse(0,1),5:gradient,6:couette,7:rotation,8:reuse(1,3),10:throat,
 12:reuse(3,1),13:vortices,14:reuse(4,1),15:reuse(4,2),16:masses,17:stress,
 19:reuse(5,2),21:models,22:reuse(6,0),24:energy,25:reuse(7,2),26:example
};
window.guideFigure=(n,f)=>lessons[n](Math.min(1,Math.max(0,f)));
})();
