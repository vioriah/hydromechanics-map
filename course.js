(()=>{
'use strict';
const $=id=>document.getElementById(id),root=$('chapter'),scroller=$('lesson-scroll'),ids=['movement','strain','mass','mixing','rotation','dynamics','work','heat','gas'],selected=[1,3,2,1,0,2,0,2,1];
let page=0;
const params=[[48,55,49,58,34],[65,54,64,75],[50,50,50,50],[30,19,33],[78,80,20],[55,50,64,62],[33,33,66],[60,60,60,50],[75,75,75]];
const math=(s,displayMode=false)=>katex.renderToString(s,{displayMode,strict:'ignore',throwOnError:true});
const icon=s=>'<svg class="ico" aria-hidden="true"><use href="#'+s+'"/></svg>';
const num=x=>Number(x.toFixed(2)).toLocaleString('ru');
const teal='var(--cyan,#007967)',blue='var(--aqua,#2c79a5)',orange='var(--marker-point,#d16827)',grey='var(--muted,#597586)',dark='var(--ink,#193d50)';
const path=(d,c=teal,w=2,extra='')=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round" '+extra+'/>';
const line=(x,y,u,v,...args)=>path('M'+x+' '+y+'L'+u+' '+v,...args);
const pin=(x,y,r=5,c=orange)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="var(--panel,#fff)" stroke-width="2"/>';
const arrow=(x,y,u,v,c=teal,w=2,k=7)=>{
 const a=Math.atan2(v-y,u-x),p=d=>[u-k*Math.cos(a+d),v-k*Math.sin(a+d)].join(' ');
 return line(x,y,u,v,c,w)+path('M'+p(.49)+'L'+u+' '+v+'L'+p(-.49),c,w)
};
const vectorLetter=letter=>'<tspan font-weight="400"><tspan dy="-.43em">→</tspan><tspan dx="-.6em" dy=".43em">'+letter+'</tspan></tspan>';
const label=(x,y,s,c=dark,anchor='middle',z=15)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+c+'" style="font:600 '+z+'px JetBrains Mono,monospace;letter-spacing:-.25px" stroke-linejoin="round">'+s+'</text>';
const curve=(fn,a=0,b=1,n=100)=>'M'+Array.from({length:n+1},(_,i)=>fn(a+(b-a)*i/n).join(' ')).join('L');
const dash='stroke-dasharray="5 6"';
function channel(i,f,mass){
 const b=mass?1-f*.68:.53,mid=152;
 const h=x=>86*(1-(mass?1-b:b)*Math.exp(-((x-246)**2)/11200));
 const y=(x,t)=>mid+t*h(x),s=(t,a=12,d=448)=>curve(x=>[x,y(x,t)],a,d);
 let g='<path d="'+s(-1)+'L'+s(1,448,12).slice(1)+'Z" fill="var(--water,#d9f2ed)" fill-opacity=".77"/>';
 if(mass&&i===3)for(let a=0;a<83;a++){let x=18+((a*71)%425);g+=pin(x,y(x,Math.sin(a*83)*.8),2.6,orange)}
 for(const k of [-1,1])g+=path(s(k),dark,3);
 for(const t of [-.72,-.36,0,.36,.72]){
  g+=path(s(t),t===0?teal:'var(--stream,#6db6b1)',t===0?1.85:1.2);
  for(let x of [39,111,189,263,345,411]){
   const l=11*86/h(x);
   g+=arrow(x-l*.5,y(x-l*.5,t),x+l*.5,y(x+l*.5,t),t===0?teal:blue,1.8,5.5);
  }
 }
 if(mass){
  for(const [x,name,col] of [[51,'S₁',blue],[246,'S₂',orange]]){
   g+=line(x,y(x,-1),x,y(x,1),col,3)+label(x,y(x,-1)-11,name,col,'middle',18)
  }
  g+=label(52,269,'1 м/с',blue)+label(246,269,num(1/b)+' м/с',orange)+label(440,269,'Q = 1 м³/с',teal,'end');
  return [g,'Площадь горловины',num(b)+' м²','1 м²','0,32 м²']
 }
 const integral=x=>{let z=0;for(let u=22;u<x;u+=.5)z+=.5*h(u)/86;return z};
 let x=22,end=integral(438);
 if(i===2||i===3)x=22+416*f;
 else{let t=end*f,z=0;while(x<438&&z<t){z+=.25*h(x)/86;x+=.25}}
 const t=i===3?-.72:-.36,yy=y(x,t);
 const sign=x>308?-1:1,anchor=sign===1?'start':'end';
 if(i===2){
  g+=line(x,yy,x,43,orange,1.8,dash)+label(x+sign*8,38,'Датчик',orange,anchor);
  g+=path('M'+(x-7)+' '+(yy-7)+'h14v14h-14Z',orange,3);
 }else{
  g+=path(s(t,22,x),orange,3.3);
  if(i!==3){
   g+=pin(22,y(22,t),4.5,orange)+label(22,y(22,t)-13,'A₀',orange,'start',16);
   g+=line(x,yy,x+sign*25,41,orange,1.35,dash)+label(x+sign*29,38,'A(t)',orange,anchor,17)
  }else g+=label(230,35,'Касательная к линии тока',teal)
 }
 const vx=86/h(x),l=(x>370?-1:1)*28*vx;
 const d=(y(x+.1,t)-y(x-.1,t))/.2;
 g+=l>0?arrow(x,yy,x+l,yy+d*l,orange,3.3,10):arrow(x+l,yy+d*l,x,yy,orange,3.3,10);
 g+=pin(x,yy,7.5)+label(228,275,'vₓ = '+num(vx)+' м/с',teal,'middle',17);
 return [g,i===2?'Положение датчика':i===3?'Положение на линии':'Время '+(i===2?'':'t'),i===2||i===3?num((x-22)*4/end)+' м':num(4*f)+' с',i===2||i===3?'Вход':'0 с',i===2||i===3?'Выход':'4 с'];
}
function deform(i,f){
 let g='',r=52,cx=i===0?115:230,cy=148;
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
 const shape=pts=>'M'+pts.map(p=>p.join(' ')).join('L')+'Z';
 const base=corners.map(([x,y])=>[cx+r*x,cy+r*y]);
 const a=f*1.57,b=Math.exp(f*.96);
 const finish=corners.map(([x,y])=>i===0?[cx+r*x+220*f,cy+r*y]:i===1?[cx+r*(x*Math.cos(a)+y*Math.sin(a)),cy+r*(y*Math.cos(a)-x*Math.sin(a))]:i===2?[cx+r*x*b,cy+r*y/b]:[cx+r*(x-f*1.65*y),cy+r*y]);
 g+=path(shape(base),grey,2,dash);
 g+='<path d="'+shape(finish)+'" fill="var(--cyan,#70d3bf)" fill-opacity=".28" stroke="'+teal+'" stroke-width="3"/>';
 finish.forEach(([x,y],j)=>{
  if(i===1)g+=arrow(x,y,x+(y-cy)*.37,y-(x-cx)*.37,blue);
  else g+=arrow(x,y,x+(i===0?34:i===2?(x-cx)*.35:(cy-y)*26/r),y+(i===2?(y-cy)*-.48:0),blue);
  g+=pin(x,y,6,j===0?orange:teal)
 });
 g+=label(230,35,['Поступательное движение','Поворот вокруг центра','Сжатие и растяжение','Простой сдвиг'][i])+label(230,266,'S / S₀ = 1',teal,'middle',18);
 return [g,['Смещение','Угол поворота','Удлинение по x','Сдвиг At'][i],[num(2.12*f)+' ℓ₀',Math.round(f*90)+'°',num(b)+' ×',num(f*1.65)][i],'Начало','Конец']
}
function force(i,f){
 const u=4*f,ideal=i===1;
 let g=label(55,30,'U = '+num(u)+' м/с',orange,'start');
 g+=line(42,60,418,60,dark,6)+line(42,242,418,242,dark,6);
 if(u)g+=arrow(212,32,212+166*f,32,orange,3,8);
 for(let k=0;k<7;k++){
  let y=242-k*182/6;
  if(!ideal&&u&&k)g+=arrow(89,y,89+265*f*k/6,y,blue,2.2,7);
  g+=pin(89,y,3,teal);
 }
 g+=line(89,242,89+(ideal?0:f*265),60,teal,2.2,dash);
 g+=label(410,271,ideal?'τ = 0':'τ = '+num(u*.5)+' Па',teal,'end',17)+label(50,271,'U = 0',grey,'start');
 if(ideal||!u)g+=label(250,150,'Жидкость в покое',blue);
 return [g,'Скорость стенки',num(u)+' м/с','0 м/с','4 м/с']
}
function warmth(i,f){
 const gas=i===3,u=6*f,t=20+u*u*.25;
 let g=arrow(53,238,432,238,grey)+arrow(53,238,53,25,grey);
 if(gas){
  g+=label(47,20,'p, кПа',dark,'start')+label(435,267,'T, К',dark,'end')+line(53,238,403,47,teal,3);
  g+=pin(228+175*f,142.5-95.5*f,7)+label(235,63,'p = '+num(100+100*f)+' кПа',orange)+label(228,260,'300')+label(403,260,'600');
  return [g,'Температура',Math.round(300+300*f)+' К','300 К','600 К']
 }
 g+=label(46,21,'T, °C',dark,'start')+label(443,260,'y/h',dark,'end');
 for(let n=0;n<=9;n+=3)g+=line(55,238-n*19,405,238-n*19,'var(--divider,#bdd7d6)',1,dash)+label(42,244-n*19,String(20+n),grey,'end',14);
 const fn=s=>[53+350*s,238-19*u*u*s*(1-s)];
 g+='<path d="'+curve(fn)+'Z" fill="var(--warm-fill,#f9c68a)" fill-opacity=".32"/>'+path(curve(fn),orange,3.7);
 g+=line(228,238,228,fn(.5)[1],grey,1.5,dash)+pin(...fn(.5),6)+label(228,fn(.5)[1]-15,num(t)+' °C',orange,'middle',18);
 if(u>.6&&i===0)g+=arrow(182,211,97,211,blue,2.5)+arrow(274,211,359,211,blue,2.5);
 for(let n=0;n<3;n++)g+=label(53+175*n,261,['0','0,5','1'][n],grey);
 return [g,'Скорость пластины',num(u)+' м/с','0 м/с','6 м/с']
}
function blend(i,f){
 const c=Math.round(16*f),j=0.4*(8-c),l=65,r=400,Y=a=>224-10.2*a;
 let g=arrow(l,225,l,32,grey)+arrow(l,224,433,224,grey)+label(50,23,'c, %')+label(427,245,'x, м');
 for(let a=0;a<=16;a+=4)g+=line(l,Y(a),r,Y(a),'var(--divider,#ccddde)',1,dash)+label(46,Y(a)+5,a,grey);
 g+='<path d="M65 224V'+Y(8)+' L400 '+Y(c)+' V224Z" fill="var(--water,#d1eeeb)" opacity=".72"/>'+line(l,Y(8),r,Y(c),teal,3);
 g+=pin(l,Y(8),5,teal)+pin(r,Y(c))+label(l,246,'0')+label(r,Y(c)-13,c+' %',orange)+label(393,246,'0,5');
 if(i===0)g+=label(231,37,'Доля воды справа   '+(100-c)+' %',blue);
 else{
  g+=label(234,32,'jₓ = '+num(j)+' г/(м²·с)',orange);
  if(j!==0)for(const x of (i===1?[225]:[107,354]))g+=arrow(x-j*11,182,x+j*11,182,orange,3,7);
  else g+=label(234,182,'Нет диффузионного потока',teal);
 }
 return [g,'Массовая доля справа',c+' %','0 %','16 %']
}
function rotating(i,f){
 const w=(f-.5)*4,k=i===0?42:26,dy=i===0?w*k:2*w*k*(i===1?1:-1);
 let g='<circle cx="191" cy="147" r="109" fill="var(--water,#e6f2f1)" stroke="var(--divider,#9fbdbf)" stroke-width="1.6"/>';
 g+=line(50,147,399,147,grey,1.1,dash)+line(191,30,191,263,grey,1.1,dash)+line(191,147,286,147,teal,3);
 const polar=t=>[191+86*Math.cos(t),147-86*Math.sin(t)],sign=Math.sign(w);
 if(sign){g+=path(curve(polar,Math.PI,Math.PI-sign*.92),blue,2)+arrow(...polar(Math.PI-sign*.90),...polar(Math.PI-sign*.95),blue,2,7)}
 g+=pin(191,147,3,grey)+label(174,171,'O',grey)+label(237,174,'1 м',teal);
 g+=label(21,28,'Ω = '+num(w)+' рад/с',blue,'start');
 if(i===0){
  g+=arrow(286,147,328,147,teal,3);
  if(w!==0)g+=arrow(328,147,328,147-dy,blue,2.5)+arrow(286,147,328,147-dy,orange,3);
  g+=label(238,283,'Скорость метки   '+num(Math.hypot(1,w))+' м/с',orange);
 }else{
  g+=arrow(286,147,356,147,teal,2.5)+label(374,151,vectorLetter('u'),teal);
  if(dy)g+=arrow(286,147,286,147-dy,orange,3);
  g+=label(230,283,(i===1?'Кориолисово ускорение   ':'Сила Кориолиса   ')+num(2*Math.abs(w))+(i===1?' м/с²':' Н'),orange);
 }
 g+=pin(286,147);
 return [g,'Угловая скорость',num(w)+' рад/с','−2 рад/с','2 рад/с']
}
function workDemo(i,f){
 const deg=Math.round(180*f),a=deg*Math.PI/180,c=Math.cos(a),x=222+148*c,y=199-148*Math.sin(a);
 let g=line(30,199,435,199,grey,1.5)+line(30,206,435,206,grey,1);
 g+=line(x,y,x,199,grey,1,dash)+arrow(222,199,x,y,orange,3,9)+pin(222,199,5,orange);
 g+=label(x,y-15,'8 Н',orange)+label(29,30,'α = '+deg+'°',dark,'start',18);
 if(deg>5)g+=path(curve(t=>[222+38*Math.cos(t),199-38*Math.sin(t)],0,a),grey,1.6);
 if(Math.abs(c)>.01)g+=arrow(222,199,x,199,teal,3);
 g+=arrow(58,226,405,226,blue,2.1)+label(230,247,i===1?'Скорость   2 м/с':'Перемещение   3 м',blue);
 const answer=['Работа   '+num(24*c)+' Дж','Мощность   '+num(16*c)+' Вт','Энергия в конце   '+num(30+24*c)+' Дж'][i];
 g+=label(230,279,answer,teal,'middle',18);
 return [g,'Угол между силой и движением',deg+'°','0°','180°']
}
function compressGas(i,f){
 const v=(100-Math.round(60*f))/100,X=v=>60+500*(v-.4),Y=p=>243-p*46;
 const powers=[1,1.4,1.2],colors=[teal,orange,blue],n=powers[i],p=v**(-n),paint=colors[i];
 let g=arrow(54,243,435,243,grey)+arrow(54,243,54,26,grey)+label(29,22,'p/p₁')+label(426,267,'V/V₁');
 for(let j=1;j<5;j++)g+=line(54,Y(j),375,Y(j),'var(--divider,#c6dadd)',1,dash)+label(36,Y(j)+5,j,grey);
 for(let z of [.4,.6,.8,1])g+=label(X(z),265,num(z),grey);
 for(let j of [0,2,1])g+=path(curve(t=>[X(t),Y(t**(-powers[j]))],.4,1),colors[j],i===j?3.5:1.6,i===j?'':'opacity=".45"');
 g+=line(X(v),Y(p),X(v),243,paint,1.5,dash)+pin(X(v),Y(p),6,paint);
 g+=label(275,29,'Давление   '+num(100*p)+' кПа',paint,'middle',17);
 return [g,'Конечный объем',Math.round(100*v)+' %','100 %','40 %']
}
const renderers=[(i,f)=>channel(i,f,false),deform,(i,f)=>channel(i,f,true),blend,rotating,force,workDemo,warmth,compressGas];
function update(){
 const i=selected[page],v=+$('adjust').value;params[page][i]=v;
 const [art,title,value,min,max]=renderers[page](i,v/100);
 $('drawing').innerHTML='<svg class="drawing" viewBox="0 0 460 294" role="img" aria-label="'+Concepts[page][3][i][3]+'">'+art+'</svg>';
 $('measure').textContent=value;$('control-label').innerHTML=Hydro.rich(title);$('low').textContent=min;$('high').textContent=max;
}
function fit(){
 if(!root.offsetWidth)return;
 for(const m of root.querySelectorAll('.cm')){
  m.style.fontSize='';const ratio=m.clientWidth/(m.querySelector('.katex').getBoundingClientRect().width+5);
  if(ratio<1)m.style.fontSize=Math.max(.63,ratio-.01)+'em'
 }
}
new ResizeObserver(fit).observe(root);
function draw(scroll=true){
 const [,title,sub,items]=Concepts[page],i=selected[page],item=items[i];
 const t=Hydro.topics[item[1]],l=Hydro.lectureFor(t.page);
 const lecture='<a class="read-lecture" target="_blank" rel="noopener" href="'+l.url+'#page='+(t.page-l.page+1)+'">'+Hydro.lectureLabel(t)+'</a>';
 root.dataset.stage=page;
 const tabs=items.map(([name,key,formula],j)=>'<button data-item="'+j+'" aria-pressed="'+(j===i)+'"><svg viewBox="-53 -46 106 92" aria-hidden="true">'+AtlasArt.plot(key)+'</svg><span>'+name+'</span><i>'+math(formula)+'</i></button>').join('');
 const controls='<div class="adjust"><div class="readout"><label id="control-label" for="adjust"></label><output id="measure" for="adjust"></output></div><input type="range" id="adjust" min="0" max="100" value="'+params[page][i]+'"><div class="limits"><button id="low"></button><button id="high"></button></div></div>';
 const rows=[5,7,9].map(j=>'<div class="row"><div class="tag">'+item[j]+'</div><div class="cm">'+math(item[j+1],true)+'</div></div>').join('');
 root.innerHTML='<div class="question"><h2>'+title+'</h2><p>'+sub+'</p></div><div class="objects" style="--n:'+items.length+'" role="group" aria-label="Варианты">'+tabs+'</div><div class="plate"><div class="demonstration"><div id="drawing"></div>'+controls+'</div><div class="calculus" id="applied"><h3>'+item[3]+'</h3><p>'+item[4]+'</p>'+rows+'</div></div><div class="remark">'+item[11]+' '+lecture+'</div><div class="course-foot"><button id="locate">'+icon('map')+'Показать на карте</button><button id="course-limits">Представь себе</button><button class="continue" id="continue">'+(page<Concepts.length-1?Concepts[page+1][0]+' ...&gt;':'Цикл Карно →')+'</button></div>';
 $('adjust').oninput=update;update();
 $('low').onclick=()=>{$('adjust').value=0;update()};$('high').onclick=()=>{$('adjust').value=100;update()};
 $('locate').onclick=()=>{sheet();CourseAtlas.focus(Hydro.topics[item[1]].group);CourseAtlas.locate(item[1])};
 $('course-limits').onclick=()=>{const p=Hydro.plot(page===0?'discharge':item[1]);Lab.openEditor();GraphEditor.load(p.expressions,p.range,p.caption)};
 $('continue').onclick=()=>study(page+1);
 for(const el of $('steps').children){const j=+el.dataset.step;el.setAttribute('aria-current',j===page?'step':'false');el.classList.toggle('done',j<page)}
 if(scroll){scroller.scrollTop=0;const step=$('steps').children[page];$('steps').scrollLeft=step.offsetLeft-($('steps').clientWidth-step.clientWidth)/2}
 fit();document.fonts.ready.then(fit)
}
function setMode(v){
 window.Lab?.leaveStudio();
 window.Bank?.leave();
 window.FormulaBoard?.leave();
 document.body.classList.toggle('studying',v);$('study-mode').setAttribute('aria-pressed',v);$('sheet-mode').setAttribute('aria-pressed',!v)
}
const hash=id=>{if(location.hash!=='#'+id)history.replaceState(null,'','#'+id)};
ids.push(...BookLab.list.map(x=>x[0]),'heating/21','heating/23','carnot/entropy',...(window.Eglit?.routes||[]));
function study(n=page){
 page=n;setMode(true);window.Guide.experiments();
 if(n<Concepts.length)draw();
 else{
  root.dataset.stage='book';
  BookLab.open(root,ids[n]);
  for(const step of $('steps').children){
   step.setAttribute('aria-current',step.id==='book-index'?'step':'false');step.classList.remove('done')
  }
  scroller.scrollTop=0;
 }
 hash(ids[page])
}
function sheet(){
 setMode(false);hash('atlas');CourseAtlas.open();
 window.AtlasReading?.sync();window.MapObjects?.refresh()
}
window.courseSheet=sheet;
$('steps').innerHTML=Concepts.map(([title],i)=>'<button data-step="'+i+'"><span></span>'+title+'</button>').join('');
$('steps').insertAdjacentHTML('beforeend','<button id="book-index" data-step="'+(window.Eglit?ids.indexOf('experiments'):Concepts.length)+'" title="Опыты по задачнику Эглит">Опыты Эглита</button>');
$('steps').onclick=e=>{const b=e.target.closest('button');if(b)study(+b.dataset.step)};
root.onclick=e=>{const b=e.target.closest('[data-item]');if(b){selected[page]=+b.dataset.item;draw(false)}};
$('sheet-mode').onclick=sheet;
window.HydroFigures={renderers,vectorLetter,teal,blue,orange,grey,dark,num,label,arrow,line,path,curve,pin,dash};
window.CourseViews={ids,study,setMode,hash,experiment(key){
 const n=Concepts.findIndex(c=>c[3].some(x=>x[1]===key));
 if(n<0)return study();
 selected[n]=Concepts[n][3].findIndex(x=>x[1]===key);
 study(n);
}};
})();
