/* Practice cards, the notebook and the visual editor share one course index. */
(()=>{
'use strict';
const {topics,thermal,exams}=Hydro;
const scenes={
 mixing:['y=0.5-0.18*x;-2<=x<=2','F=(1,0);-2<=x<=2;0<=y<=1'],
 fractions:['y=0.5-0.18*x;-2<=x<=2','y=0.5+0.18*x;-2<=x<=2'],
 whirl:['F=(-y,x,0);x^2+y^2<=4','(1,0,t);-2<=t<=2'],
 fall:['(4*t,1.25-5*t^2);0<=t<=0.5','y=0'],
 centre:['(-2,0)','(2,0)','(1,0)','y=0;-2<=x<=2'],
 gravity:['F=(0,0,-1);x^2+y^2<=1;0<=z<=2','x^2+y^2=1;0<=z<=2'],
 piston:['F=(-x,0,0);y^2+z^2<=1;-2<=x<=2','y^2+z^2=1;-2<=x<=2'],
 pressure:['F=(-x,-y)','x^2+y^2=4'],
 viscCurve:['y=x;0<=x<=3','y=sqrt(x);0<=x<=3','y=x^2;0<=x<=1.8'],
 wave:['z=0.1*x+0.2*a;-2<=x<=2;-2<=y<=2','F=(3,0,0.5)'],
 strainrate:['F=(y,x)','y=x','y=-x'],
 workF:['F=(1,1.73205)','y=0;0<=x<=3'],
 velSq:['y=x^2/2;0<=x<=2.5'],
 adia:['y=1/(x^1.4);0.4<=x<=3','y=1/x;0.4<=x<=3'],
 poly:['y=1/(x^1.4);0.4<=x<=3','y=1/(x^1.5);0.4<=x<=3','y=1/x;0.4<=x<=3'],
 logT:['y=ln(x);0.2<=x<=3'],
 state:['y=x;0<=x<=3','y=1;0<=x<=3'],
 tempSpread:['y=exp(-x^2)','y=0.5*exp(-x^2/4)'],
 path:['(t-2,2-(t^2)/4);0<=t<=4','F=(1,-a/2)'],
 circle:['(R*cos(t),R*sin(t))','F=(-m*y,m*x)'],
 point:['(1,1)','F=(x,-y)'],
 water:['x^2+y^2+z^2<=R^2'],
 column:['x^2+y^2<=1;0<=z<=h'],
 surface:['x^2+y^2+z^2=R^2','F=(x,y,z)'],
 plane:['x^2+y^2<=R^2'],
 nozzle:['(1.5-0.55*cos(x))^2=y^2+z^2;-3<=x<=3','F=(1/(1.5-0.55*cos(x))^2,0.55*y*sin(x)/(1.5-0.55*cos(x))^3,0.55*z*sin(x)/(1.5-0.55*cos(x))^3);y^2+z^2<=(1.5-0.55*cos(x))^2'],
 heat:['z=2-x/2;-2<=x<=2;-2<=y<=2','F=(1,0,0)'],
 shear:['F=(a*y,0);0<=y<=2','y=0','y=2'],
 fan:['F=(x,y)'],sink:['F=(-x,-y)'],
 grad:['F=(2*x,2*y)','x^2+y^2=4','x^2+y^2=1'],
 drift:['F=(1,0)','y=1','y=-1'],
 corner:['F=(m*x,-m*y)','x*y=1','x*y=-1'],
 channel:['F=(1-y^2,0);-1<=y<=1','y=-1','y=1'],
 energy:['y=1+k*x*(1-x);0<=x<=1','y=1;0<=x<=1'],
 gas:['y=2/x;x>0','y=1/x;x>0'],
 diff:['F=(-1,0)','x=1','x=-1'],
 jet:['F=(1,0,0)','y^2+z^2=1;-2<=x<=2'],
 compression:['F=(-x,-y,-z)','x^2+y^2+z^2=4'],
 'flow-vortex':['F=(-m*y/(x^2+y^2),m*x/(x^2+y^2))','x^2+y^2=1','x^2+y^2=4'],
 'flow-source2d':['F=(a*x/(x^2+y^2),a*y/(x^2+y^2))','x^2+y^2=1'],
 'flow-source3d':['F=(-a*x/(x^2+y^2+z^2)^1.5,-a*y/(x^2+y^2+z^2)^1.5,-a*z/(x^2+y^2+z^2)^1.5)','x^2+y^2+z^2=4'],
 'flow-drain':['F=((-a*x-m*y)/(x^2+y^2),(m*x-a*y)/(x^2+y^2))','(2*exp(-a*t)*cos(m*t),2*exp(-a*t)*sin(m*t))'],
 'flow-dipole':['F=(m*(y^2-x^2)/(x^2+y^2)^2,-2*m*x*y/(x^2+y^2)^2)','x^2+y^2=2*y','x^2+y^2=-2*y']
};
// Keep the same sample velocity for both orders of differentiation and
// all three stress terms. Coordinates and coefficients are dimensionless.
const sampleVelocity='(xy + y²/2, 0)';
const samples={
 'velocity-gradient':[['F=(x*y+y^2/2,0)'],'Поле скоростей '+sampleVelocity+'. Сравните соседние стрелки по горизонтали и вертикали.'],
 'vector-lap':[['F=(1,0)'],'Для поля '+sampleVelocity+' лапласиан скорости направлен вправо.'],
 'grad-div':[['F=(0,1)'],'Для поля '+sampleVelocity+' дивергенция равна y. Ее градиент направлен вверх.'],
 'volume-force':[['F=(0,1)'],'Для поля '+sampleVelocity+' при λ = 1 объемный член дает силу (0, 1) на единицу объема.'],
 'shear-force':[['F=(1,1)'],'Для поля '+sampleVelocity+' при μ = 1 вклад от 2μE равен (1, 1) на единицу объема.'],
 'viscous-force':[['F=(1,2)'],'Для поля '+sampleVelocity+' при λ = μ = 1 сумма двух вязких вкладов равна (1, 2) на единицу объема.'],
 'pressure-force':[['F=(-1,0)','x=-1','x=1'],'При p = 4 + x сила давления направлена влево, к меньшему давлению. Вертикали показывают уровни p = 3 и p = 5.'],
 'div-stress':[['F=(0,2)'],'Для поля '+sampleVelocity+' при λ = μ = 1 и p = 4 + x сумма сил на единицу объема равна (−1, 0) + (1, 2) = (0, 2).'],
 'dynamic-viscosity':[['y=x','y=2*x'],'Касательное напряжение в зависимости от скорости сдвига. Прямая для μ = 2 Па·с вдвое круче, чем для μ = 1 Па·с.'],
 'mechanical-heat':[['y=x^2'],'В течении Куэтта при μ = 1 Па·с мощность нагрева на единицу объема равна квадрату скорости сдвига.']
};
const map={};
for(const [kind,ids] of Object.entries({
 fractions:'partial-density exchange',mixing:'species fick',driftMixture:'mix-speed',
 whirl:'vortex-line solenoidal',circleExtra:'moving-basis torque inverse-motion fluid-torque',orbit:'winding cyclone',fanExtra:'frame-force',fall:'direct-motion',centre:'barycenter',jetExtra:'newton system-impulse fluid-impulse',turn:'coriolis-force',
 gravity:'body-force',piston:'surface-force pressure-work',pressure:'equilibrium pascal mean-pressure free-stress pressure-tensor',strainrate:'symmetry traction-parts principal stress-work particle-deformation',viscCurve:'nonnewtonian',shearExtra:'kin-viscosity system-work',compressionExtra:'bulk-viscosity compressibility second-viscosity volume-stress',wave:'free-motion',cornerExtra:'initial-data',gasExtra:'barotropic',
 workF:'work power',velSq:'kinetic point-work live-forces',heatExtra:'first-law second-law',logT:'entropy gas-entropy',adia:'adiabat',poly:'polytrope',state:'mayer gas-processes gibbs',tempSpread:'diffusivity',
 water:'continuum density particle mass volchange mixture concentration',path:'lagrange position trajectory streamline acceleration material local flow-translation',
 grad:'scalar gradient directional potential lap harmonic convection',circle:'rigid axis rigidspeed fixedvector spinacc coriolis addition rotation curl circulation stokes flow-rotation spin-tensor',
 drift:'translation uniform relative steady slip noslip',corner:'eulerian velocity neighbours helmholtz extension strain trace incompressible flow-corner streamfunction',
 shear:'shear flow-couette stress tensor viscous navier dissipation shear-tensor viscous-stress',fan:'divergence rhocases',surface:'gauss massflow singular flux',column:'vortextube',nozzle:'tube discharge',compression:'continuity',
 channel:'reynolds ns liquidmodel',jet:'momentum ideal euler',diff:'diffusion',heat:'energy heatflux fourier thermalbc',energy:'heatbalance temperature internal',gas:'perfectgas gasmodel closure pressure',point:'cauchy'
}))for(const id of ids.split(' '))map[id]=kind;
const scenesByType={driftMixture:'drift',circleExtra:'circle',orbit:'flow-vortex',fanExtra:'fan',jetExtra:'jet',shearExtra:'shear',compressionExtra:'compression',cornerExtra:'corner',gasExtra:'gas',heatExtra:'heat'};
for(const key in map)map[key]=scenesByType[map[key]]||map[key];
scenes.turn=['F=(y,-x)','(1,0)'];
const captions={fractions:'Массовые доли двух компонентов смеси вдоль оси x',mixing:'Убывающая концентрация и поток вправо',whirl:'Вращение вокруг оси z и вертикальная вихревая линия',turn:'Сила Кориолиса в зависимости от компонент относительной скорости',fall:'Баллистическая траектория при скорости 4 м/с и g = 10 м/с²',centre:'Центр масс делит отрезок между каплями в отношении 3 к 1',gravity:'Направление силы тяжести в цилиндре',piston:'Встречное сжатие газа со стороны двух торцов',pressure:'Нормальные силы на контуре кругового сечения',viscCurve:'Напряжение и скорость сдвига в трех реологических моделях',wave:'Поверхность в момент t = a и согласованное поле скорости',strainrate:'Поле чистого сдвига и направления главных осей',workF:'Наклонная сила и горизонтальное перемещение',velSq:'Кинетическая энергия единицы массы в зависимости от скорости',adia:'Адиабата воздуха и изотерма в координатах V/V₁ и p/p₁',poly:'Адиабата, политропа и изотерма при общем начальном состоянии',logT:'Логарифмическая зависимость от отношения температур или объемов',state:'Изохора и изобара в координатах T/T₁ и p/p₁',tempSpread:'Распределение избыточной температуры в два момента времени',path:'Траектория и поле в момент t = a',circle:'Вращение и окружность радиуса R',point:'Метка в поле скорости',water:'Материальный объем в форме шара',column:'Цилиндрическая трубка',surface:'Поток радиального поля через сферу',nozzle:'Поле скорости в трубе переменного сечения',heat:'Линейный профиль температуры и поток тепла',shear:'Сдвиг между двумя стенками',fan:'Расширение в плоскости',grad:'Линии уровня и градиент',drift:'Поступательное движение',corner:'Течение в угле и линии тока',channel:'Профиль скорости в канале',energy:'Нагрев слоя между стенками',gas:'Две изотермы в координатах объем и давление',diff:'Перенос через слой',jet:'Продольное течение в трубе',compression:'Сжатие со всех сторон'};
function plot(id){
 if(Object.hasOwn(samples,id)){
  const [expressions,caption]=samples[id];
  return {expressions,caption,range:3.2}
 }
 const k=map[id]||id;
 return {expressions:scenes[k]||scenes.drift,range:k==='energy'?1.8:k==='heat'?3.7:3.2,caption:captions[k]||topics[id]?.title||'Поле скорости'}
}
const list=[];
const sources={B:'Билет',Q:'Коллоквиум',K:'Кинематика',L:'Динамика',T:'Термодинамика',P:'Практика'};
const file={B:'worked.pdf',Q:'worked.pdf',K:'worked.pdf',L:'worked.pdf',T:'books/thermal.pdf',P:'formulas.pdf'};
const slides={density:37,particle:2,lagrange:2,position:2,trajectory:6,eulerian:2,velocity:2,streamline:6,scalar:11,gradient:12,directional:11,local:4,material:4,convection:4,steady:6,acceleration:4,uniform:9,rigid:24,translation:24,axis:25,rigidspeed:26,fixedvector:25,spinacc:25,neighbours:29,helmholtz:30,rotation:30,extension:31,strain:32,shear:32,volchange:42,trace:42,divergence:42,flux:38,gauss:39,massflow:37,mass:37,continuity:41,incompressible:42,rhocases:41,tube:43,discharge:43,curl:15,potential:14,lap:14,'flow-translation':17,'flow-corner':17,'flow-couette':17,'flow-rotation':17,'flow-vortex':20,'flow-dipole':19,'flow-source3d':18,'flow-source2d':18,'flow-drain':21,streamfunction:6,singular:20,harmonic:14,gasmodel:5};
Object.assign(slides,{continuum:1,mixture:47,diffusion:47,concentration:48,vortextube:50,circulation:51,stokes:52,relative:56,coriolis:57,addition:57,stress:76,cauchy:78,tensor:79,momentum:82,ideal:89,euler:89,slip:101,noslip:101,viscous:90,navier:91,ns:93,reynolds:93,energy:112,heatflux:125,fourier:125,dissipation:109,internal:117,perfectgas:118,heatbalance:113,temperature:125,thermalbc:125,gasmodel:127,liquidmodel:127,closure:96});
Object.assign(slides,{
 pressure:118,'second-viscosity':92,'dynamic-viscosity':92,'pressure-tensor':89,
 'volume-stress':91,'shear-tensor':91,'viscous-stress':90,'mechanical-heat':113,'viscous-force':93,
 'velocity-gradient':30,'spin-tensor':30,'particle-deformation':31,
 'vector-lap':93,'grad-div':93,'div-stress':82,'pressure-force':89,'volume-force':93,'shear-force':93
});
const lectureFor=page=>Hydro.lectures.find(l=>l.page<=page&&page<=l.last);
const lectureName=l=>l.title;
const lectureLabel=t=>lectureName(lectureFor(t.page));
// Some worked examples are on a different slide than the concept definition.
// Keep the map anchors intact and link to the most relevant task or explanation.
const examplePages={
 lagrange:5,trajectory:9,streamline:9,gradient:13,directional:13,material:5,
 steady:9,uniform:5,rigidspeed:27,flux:37,lap:38,streamfunction:9,singular:44,
 harmonic:18,'flow-translation':9,viscous:91,internal:118,pascal:88
};
function taskPdf(t){
 const slide=t.source==='P'?(examplePages[t.tags[0]]??t.page):null;
 const lecture=slide&&lectureFor(slide);
 const url=lecture?lecture.url:t.url;
 const page=lecture?slide-lecture.page+1:t.page;
 const title=lecture?lecture.title:t.source==='T'?'Задачи по термодинамике':'Вопросы и билеты';
 const label=lecture?'Лекция по теме':t.source==='B'?'Билет':t.source==='T'?'Условие':'Вопрос';
 return {url,page,title,href:url+'#page='+page,label:label+' · PDF · с. '+page};
}
const qTags=['continuum density particle','position velocity acceleration','lagrange trajectory','eulerian streamline steady','material local convection','directional gradient scalar','potential curl','harmonic potential lap','rigid axis spinacc translation','fixedvector','rigidspeed rigid','helmholtz neighbours velocity-gradient spin-tensor','extension strain particle-deformation','rotation strain shear spin-tensor','mass massflow flux','gauss flux','continuity divergence volchange','tube discharge incompressible','mixture concentration diffusion','vortextube circulation','stokes circulation','stokes potential vortextube','addition relative coriolis'];
const kTags=['material gradient curl divergence lap vector-lap grad-div','strain shear extension velocity-gradient particle-deformation','flux gauss','continuity rhocases incompressible','circulation stokes','addition coriolis'];
const lTags=['cauchy tensor stress momentum div-stress','euler ideal slip pressure pressure-tensor pressure-force','ns viscous dynamic-viscosity navier viscous-stress noslip','heatbalance internal fourier dissipation mechanical-heat','closure gasmodel liquidmodel temperature'];
const tTags=['fourier heatflux','temperature fourier','dissipation flow-couette temperature dynamic-viscosity mechanical-heat','thermalbc dissipation flow-couette mechanical-heat','perfectgas density','internal perfectgas','energy perfectgas','energy perfectgas'];
const ticketQ=[[3,4],[5,4],[6],[7,8],[12,11],[14],[15],[17],[16,18],[20,21],[11,10],[19],[23],[22,20]];
const tests=[];
function add(source,n,tags,title,question,steps,answer,page,extra={}){
 const ids=[...new Set(tags.split(' '))];
 const item={id:source+n,number:String(n),source,title,tags:ids,question,steps,answer,hint:steps[0],page,url:file[source],...plot(ids[0]),...extra};
 item.pdf=taskPdf(item);
 list.push(item);return item
}
const theoryTitles=[
 'Методы Лагранжа и Эйлера','Полная производная','Производная по направлению','Потенциальное течение',
 'Теорема Гельмгольца','Вихрь и деформация','Сохранение массы','Уравнение неразрывности',
 'Теорема Гаусса','Циркуляция и теорема Стокса','Формула Эйлера для скорости','Баланс компонента смеси',
 'Относительное движение','Приложения теоремы Стокса'
];
const question=(prompt,criteria,title)=>({prompt,criteria,title});
exams.tickets.forEach(([first,second],i)=>{
 const f=Object.values(topics).find(a=>a.tickets?.includes(i+1));
 const nums=ticketQ[i],theory=nums.map(j=>exams.colloquium[j-1].a);
 const item=add('B',i+1,[f.id,...nums.map(j=>qTags[j-1])].join(' '),theoryTitles[i]+' · '+f.title,first+'\n\n'+second,[...theory,...f.steps],f.intro,4+i,{theory:theory.length,hint:'Начнем с определения. Рядом запишем поле скорости и посмотрим, меняется ли оно со временем.'});
 tests.push({id:'test-b'+(i+1),mode:'tickets',pdf:item.pdf,title:item.title,to:'topic-'+f.id,questions:[question(first,theory.join(' '),theoryTitles[i]),question(second,f.steps.join(' '),f.title)]})
});
for(const [key,code,labels,page,name] of [['colloquium','Q',qTags,1,'Коллоквиум'],['kr1','K',kTags,2,'Кинематика и законы сохранения'],['kr2','L',lTags,3,'Динамика жидкости и теплопередача']]){
 const qs=exams[key].map(({q,a},i)=>{
  const topic=topics[labels[i].split(' ')[0]];
  const title=(code==='K'?['Операторы и их смысл','Компоненты тензора','Поток и теорема Гаусса','Частные случаи неразрывности','Циркуляция и теорема Стокса','Теорема ускорений']:code==='L'?['Вектор напряжения и формула Коши','Модель идеальной жидкости','Навье — Стокс и условия на стенке','Тепло, диссипация и закон Фурье','Замыкание уравнений жидкости и газа']:{21:'Приложения теоремы Стокса'})[i]||topic.title;
  add(code,i+1,labels[i],title,q,[topic.intro],a,page,{hint:topic.intro});
  return question(q,a,title);
 });
 tests.push({id:'test-'+key,pdf:list.at(-1).pdf,mode:key==='colloquium'?'colloquium':'control',title:name,questions:qs});
}
thermal.forEach((t,i)=>{
 const [,num,title]=t.title.match(/^([\d.]+)\. (.*)$/);
 const item=add('T',num,tTags[i],title,t.question,t.steps,t.answer,t.page);
 if(i===1)Object.assign(item,{expressions:['y=1+x;0<=x<=1'],caption:'Линейный профиль между стенками'});
 if(i===2||i===3)Object.assign(item,{expressions:[i===2?'y=1+k*x*(1-x);0<=x<=1':'y=1+k*(2*x-x^2);0<=x<=1'],caption:'Температура в безразмерной координате поперек слоя'});
 if(i>=4)Object.assign(item,plot('perfectgas'));
});
// The reference compares operators on a common velocity field. Each
// exercise instead opens the velocity, forces or axes from its own data.
const exercisePlots={
 pressure:[['y=x;0<=x<=2','(1,1)','x=1.1'],'При постоянном объеме отложены T/T₁ по горизонтали и p/p₁ по вертикали.'],
 'second-viscosity':[['y=x-0.4;x>=0','x=0.1'],'График λ как функции ζ при μ = 0,6 Па·с. Вертикаль отмечает заданную ζ.'],
 'dynamic-viscosity':[['y=2*x;0<=x<=2'],'Толщина слоя в миллиметрах по горизонтали и скорость в сантиметрах в секунду по вертикали.'],
 'pressure-tensor':[['x^2+y^2=1','F=(-x,-y)','(0.6,0.8)'],'Точка отмечает конец единичной нормали. Вектор напряжения на окружности направлен к центру.'],
 'volume-stress':[['F=(-2*x,-y)'],'Сжатие по двум осям с разными скоростями.'],
 'shear-tensor':[['F=(2*x,2*y,2*z)','x^2+y^2+z^2=1'],'При однородном расширении сфера сохраняет форму.'],
 'viscous-stress':[['F=(20*y,0)'],'Вдоль каждой горизонтали скорость постоянна, между слоями меняется.'],
 'mechanical-heat':[['y=x^2;0<=x<=2','(1,1)'],'По горизонтали отношение скоростей стенки, по вертикали отношение мощностей нагрева при неизменном зазоре.'],
 'viscous-force':[['y=2.4','y=0'],'При любом расстоянии от стенки касательное напряжение постоянно. Его производная по высоте слоя лежит на оси абсцисс.'],
 'velocity-gradient':[['F=(3*y,-2*x)','(1,0)','(1,1)'],'Две точки на одной вертикали. Координаты в сантиметрах, скорости в сантиметрах в секунду.'],
 'spin-tensor':[['F=(-3*y,3*x)','x^2+y^2=1'],'Точки вращаются вокруг начала координат как единое целое.'],
 'particle-deformation':[['F=(2*x,-2*y)','y=x;0<=x<=1'],'Направление отрезка под углом 45° в поле растяжения и сжатия.'],
 'vector-lap':[['F=(y^2,0)'],'Параболический профиль продольной скорости.'],
 'grad-div':[['F=(x^2,-2*x*y)'],'Проверьте вклад каждой компоненты скорости в дивергенцию.'],
 'div-stress':[['y=5*x'],'Касательное напряжение в паскалях в зависимости от высоты в метрах.'],
 'pressure-force':[['F=(300,-100)','y=3*x','y=3*x+2'],'Сила давления и две прямые постоянного давления.'],
 'volume-force':[['y=2*x;x>=0'],'Прирост λ при перемещении вдоль положительного направления оси x.'],
 'shear-force':[['F=(x^2,0)'],'Продольная скорость зависит только от координаты x.']
};
const nextTopics={
 pressure:'pressure-tensor pressure-force', 'second-viscosity':'volume-stress volume-force',
 'dynamic-viscosity':'navier viscous-stress', 'pressure-tensor':'pressure-force div-stress',
 'volume-stress':'volume-force viscous-force', 'shear-tensor':'shear-force viscous-force',
 'viscous-stress':'dissipation mechanical-heat', 'mechanical-heat':'heatbalance',
 'viscous-force':'ns', 'velocity-gradient':'particle-deformation strain',
 'spin-tensor':'rotation', 'particle-deformation':'strain navier',
 'vector-lap':'shear-force div-stress','grad-div':'volume-force div-stress',
 'div-stress':'momentum ns','pressure-force':'div-stress momentum',
 'volume-force':'viscous-force ns','shear-force':'viscous-force ns'
};
Object.values(topics).forEach((t,i)=>{
 const page=t.page||slides[t.id],url='formulas.pdf';
 t.page=page;
 const l=lectureFor(page);t.lecture=l.number;
 const tags=nextTopics[t.id]?t.id+' '+nextTopics[t.id]:t.id;
 const item=add('P',i+1,tags,t.title,t.question,t.solution?[t.solution]:t.steps,t.answer,page,{url,hint:t.intro});
 if(exercisePlots[t.id]){
  const [expressions,caption]=exercisePlots[t.id];
  Object.assign(item,{expressions,caption,range:4.5})
 }
 if(t.solution)item.analysis=t.steps;
});
// Keep printed identifiers as lookup keys for existing references and scans.
const printed={...sources,K:'КР 1',L:'КР 2'};
const label=t=>printed[t.source]+' № '+t.number;
// Disambiguate theory and exercises in lists that show titles alone.
const exerciseExamples={
 continuum:'размер ячейки',position:'положение и скорость точки',lagrange:'скорость по метке',
 eulerian:'показания датчиков',material:'изменение плотности',directional:'расчет в начале координат',
 potential:'восстановление потенциала',harmonic:'проверка логарифмической функции',
 rigid:'степени свободы',fixedvector:'условие на производную',rigidspeed:'качение цилиндра',
 helmholtz:'добавление постоянной скорости',extension:'отрезок под углом',rotation:'вращение элемента жидкости',
 mass:'наполнение резервуара',gauss:'поток через сферу',continuity:'плотность частицы',
 tube:'расход в двух сечениях',mixture:'сумма балансов',vortextube:'поток через сечение',
 stokes:'циркуляция по окружности',addition:'бусинка на диске'
};
function taskTitle(t){
 const example=t.source==='P'?exerciseExamples[t.tags[0]]:t.id==='K6'?'слагаемые ускорения':'';
 return example?t.title+' · '+example:t.title;
}
// Older cards and notebook entries store the source TeX. Translate only
// former vector symbols at display time. Keep explicit tensors and input intact.
Hydro.courseTeX=tex=>String(tex??'').replace(/\\(?:mathbf|boldsymbol)\b\s*(?:\{([a-zA-Z]|\\[Oo]mega)\}|([a-zA-Z]|\\[Oo]mega))/g,
 (source,braced,bare,index,all)=>{
  const symbol=braced||bare;
  if(symbol==='L'&&/^_+(\{O\}|O)/.test(all.slice(index+source.length)))return '\\vec{L}';
  return /^(?:[AFKMNRSUabcefgijlnpqrvx]|\\[Oo]mega)$/.test(symbol)?'\\vec{'+symbol+'}':source
 });
const rich=t=>String(t).split(/\$([^$]+)\$/g).map((s,i)=>i%2?katex.renderToString(Hydro.courseTeX(s),{strict:'ignore',throwOnError:false,trust:false}):s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('\n','<br>')).join('');
Object.assign(Hydro,{lectureFor,lectureLabel,lectureName,tests,label,taskTitle,sources,file,rich,plot,scenes});
window.Problems=list;
// Ignore vector typography in queries and their index only. Preserve the
// boundary in TeX such as \cdot\vec{v}, which must not become \cdotv.
Hydro.searchSymbols=value=>String(value??'')
 .replace(/\u20d7/g,'')
 .replace(/(\\[A-Za-z]+)(?=\\(?:vec|mathbf|boldsymbol|overrightarrow)\b)/g,'$1 ')
 .replace(/\\(?:vec|mathbf|boldsymbol|overrightarrow)\b\s*(?:\{\s*(\\[A-Za-z]+|[A-Za-zα-ωΑ-Ω]+)\s*\}|(\\[A-Za-z]+|[A-Za-zα-ωΑ-Ω]))/g,'$1$2');
})();
