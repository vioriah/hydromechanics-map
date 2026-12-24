const chapters=[
 [['Движение частицы','position velocity trajectory streamline material acceleration steady continuum density particle lagrange eulerian uniform'],['Производные поля','local convection gradient directional divergence curl lap scalar'],['Вращение и относительное движение','rigidspeed fixedvector spinacc relative coriolis addition rigid axis translation']],
 [['Деформация','helmholtz strain shear extension rotation trace volchange neighbours'],['Баланс массы','flux gauss massflow mass continuity incompressible discharge mixture concentration diffusion rhocases tube'],['Циркуляция и потенциал','circulation stokes vortextube potential harmonic streamfunction singular']],
 [['Примеры из билетов','flow-translation flow-corner flow-rotation flow-couette flow-source2d flow-source3d flow-vortex flow-dipole flow-drain'],['Напряжения и движение','stress cauchy tensor momentum ideal euler slip viscous navier ns noslip reynolds']],
 [['Перенос и нагрев','energy heatflux fourier dissipation internal perfectgas heatbalance temperature thermalbc'],['Модели среды','gasmodel liquidmodel closure']]
];
for(const [group,tab] of [['mixing',1],['particles',0],['tractions',2],['boundaries',2],['workforce',3],['thermodynamics',3]]){
 const rows=Object.values(Hydro.topics).filter(t=>t.group===group);
 chapters[tab].push([rows[0].section,rows.map(t=>t.id).join(' ')]);
}
window.HandbookTables=chapters.map(tab=>tab.map(([heading,ids])=>({heading,columns:['Понятие','Формула'],rows:ids.split(' ').map(id=>['@'+Hydro.topics[id].title,Hydro.topics[id].formula,null,id]),foot:({'Напряжения и движение':'θ обозначает дивергенцию скорости. Уравнение Навье — Стокса здесь записано для несжимаемой жидкости с постоянной вязкостью.','Перенос и нагрев':'Диссипация и уравнение температуры здесь даны для несжимаемой жидкости при постоянных коэффициентах. Для газа нужно учитывать работу сжатия.','Деформация':'В этом курсе вектор вихря равен половине ротора скорости.','Примеры из билетов':'В формулах источника, стока, вихря и диполя центр исключён.'})[heading]})));
