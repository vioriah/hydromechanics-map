window.seedHydro=()=>{
 const {topics,tests}=Hydro,ts=Object.values(topics),topic=id=>'topic-'+id;
 const key=id=>id.replaceAll('.','-').toLowerCase();
 return {version:1,
  topics:ts.map((t,i)=>({id:topic(t.id),title:t.title,domain:'Гидромеханика',section:t.section,cluster:t.section,description:t.intro,formula:t.formula,basis:t.intro,properties:t.steps.join('\n'),example:t.question+' '+(t.solution||t.answer)})),
  links:ATLAS.edges.map((l,i)=>({id:'local-hydro-'+i,from:topic(l.a),to:topic(l.b),kind:'Связь',title:l.txt.join(' '),explanation:topics[l.a].title+' · '+l.txt.join(' ')+' · '+topics[l.b].title+'. '+topics[l.b].intro,equation:topics[l.b].formula,weight:2,width:null,attraction:true})),
  tasks:Problems.map(t=>({id:'task-'+key(t.id),to:topic(t.tags[0]),number:t.number,title:t.title,sourceName:Hydro.sources[t.source],page:String(t.page),prompt:t.question,explanation:t.steps.join('\n'),check:t.answer})),
  methods:ts.filter(t=>t.solution).map(t=>({id:'method-'+t.id,title:t.title,to:topic(t.id),given:'Поле скорости или потенциал $'+t.formula+'$',goal:'Определить линии тока и свойства движения.',steps:t.steps.join('\n'),example:t.question,transfer:t.solution})),
  sources:ATLAS.groups.map(([g,label])=>({id:'source-'+g,to:topic(ATLAS.scenes[g].split(' ')[0]),title:label,type:'lecture',body:ts.filter(t=>t.group===g).map(t=>t.title+'. '+t.intro).join('\n\n'),collection:'Гидромеханика'})),
  tests}
}
