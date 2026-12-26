'use strict';
// Seed a private editable copy once per browser.
const paperKeys={map:'hydromechanics-map-v1',layout:'hydromechanics-layout-v1',practice:'hydromechanics-practice-v1',control:'hydromechanics-control-v1',panels:'hydromechanics-panels-v1'};
const sourceKinds={source:'Конспект',lecture:'Лекция',course:'Курс',chapter:'Глава',route:'Учебный маршрут',experiment:'Опыт'};
const testKinds={control:'Контрольные',tickets:'Билеты коллоквиума',colloquium:'Вопросы коллоквиума'};
const relationTypes=['Связь','Предпосылка','Аналогия','Определение','Теорема','Закон','Уравнение','Применение','Условие','Метод','Форма','Масштаб','Механизм','Наблюдение','Содержание'];
const blankPaper=()=>({version:1,topics:[],links:[],tasks:[],methods:[],sources:[],tests:[]});
const fieldsByKind={
  topics:'title label glyph domain section cluster description formula basis properties example image',
  links:'title from to kind explanation mathBasis equation conditions proof studyPrompt transferPrompt transferCheck transferKey',
  tasks:'title to prompt explanation check number page url sourceName',
  methods:'title to given goal recognize steps conditions mistake transfer limit keywords example task relation',
  sources:'title to type author body url collection stage example image cues question answer',
  tests:'title to mode sourceName url'
};
const cleanText=value=>typeof value==='string'?value.trim():'';
const cleanLines=value=>cleanText(value).split(/\n+/).map(cleanText).filter(Boolean);
function escapeLabel(value) {
  const element=document.createElement('span');
  element.textContent=String(value);
  return element.innerHTML;
}
function validLink(url) {
  if(!url) return true;
  try { return ['http:','https:'].includes(new URL(url).protocol); } catch { return false; }
}
function validatePaper(raw) {
  const model=blankPaper(), ids=new Set();
  function check(value){if(!value) throw new Error('Формат карты или связи между записями не совпадают с ожидаемыми.');}
  check(raw?.version===1);
  for(const [kind,keys] of Object.entries(fieldsByKind)){
    check(Array.isArray(raw[kind]));
    for(const row of raw[kind]){
      const id=row?.id;
      check(typeof id==='string'&&/^[a-z]+-[a-z0-9-]{1,90}$/i.test(id)&&!ids.has(id));
      ids.add(id);
      const item={id};
      for(const key of keys.split(' ')) item[key]=cleanText(row[key]);
      check(item.title&&validLink(item.url)&&validLink(item.image));
      if(kind==='links'){
        check(id.startsWith('local-')&&item.from!==item.to&&item.explanation);
        check(relationTypes.includes(item.kind)&&Number.isFinite(row.weight)&&row.weight>=0&&row.weight<=4);
        check(row.width===null || Number.isFinite(row.width)&&row.width>=.7&&row.width<=12);
        Object.assign(item,{weight:row.weight,width:row.width,attraction:row.attraction!==false});
      }
      if(kind==='tests'){
        check(Object.hasOwn(testKinds,item.mode)&&Array.isArray(row.questions)&&row.questions.length);
        item.questions=row.questions.map(q=>({prompt:cleanText(q.prompt),criteria:cleanText(q.criteria)}));
        check(item.questions.every(q=>q.prompt&&q.criteria));
      }
      if(kind==='sources') check(Object.hasOwn(sourceKinds,item.type));
      model[kind].push(item);
    }
  }
  const topics=new Set(model.topics.map(t=>t.id));
  for(const link of model.links) check(topics.has(link.from)&&topics.has(link.to));
  for(const task of model.tasks) check(topics.has(task.to)&&task.prompt);
  for(const row of [...model.sources,...model.methods,...model.tests]) check(!row.to||topics.has(row.to));
  return model;
}
// Update only stock cross-references in previously saved course copies.
// A wording change is safe only when it reproduces the current seed verbatim.
function refreshCourseReferences(model){
  const seed=window.seedHydro();
  const refresh=(item,source,field)=>{
    const value=item[field];
    if(!value||value===source[field])return;
    const modern=value.replace('лекциях 17–18','теме «Напряжения»')
      .replace('слайде лекции 25','слайде по теме «Теплообмен и газ»')
      .replace('В задаче 1 из лекции при','При')
      .replace('По мотивам задачи 9.10. ','')
      .replace('задачи 14.22','задачи «Вязкий нагрев в течении Куэтта»');
    if(modern===source[field])item[field]=modern;
  };
  for(const [kind,keys] of Object.entries({topics:['description','basis','example'],links:['explanation'],tasks:['prompt','explanation','check'],sources:['body'],tests:[]})){
    const stock=new Map(seed[kind].map(record=>[record.id,record]));
    for(const item of model[kind]){
      const source=stock.get(item.id);
      if(!source)continue;
      for(const key of keys)refresh(item,source,key);
      if(kind==='tests')for(const q of item.questions){
        const original=source.questions.find(row=>row.prompt===q.prompt);
        if(original)refresh(q,original,'criteria');
      }
    }
  }
}
let paper, loadProblem=false;
try {
  const saved=localStorage.getItem(paperKeys.map);
  paper=saved ? validatePaper(JSON.parse(saved)) : validatePaper(window.seedHydro());
  // IDs in a private course copy are stable. Append only units introduced
  // after that edition, even if the reader edited or removed older cards.
  if(saved && paper.links.some(t=>/^local-hydro-\d+$/.test(t.id)) &&
     (paper.topics.some(t=>t.id==='topic-continuum')||paper.tasks.some(t=>/^task-p\d+$/.test(t.id)))){
    const full=validatePaper(window.seedHydro());
    const known=new Set(Object.keys(fieldsByKind).flatMap(k=>paper[k].map(t=>t.id)));
    const installed=(n,e)=>full.topics.slice(n).some(t=>known.has(t.id))||
      full.links.slice(e).some(t=>known.has(t.id));
    if(!installed(144,225)){
      const legacy=!installed(90,138);
      const extraTopics=full.topics.slice(legacy?90:144);
      const extra=new Set(extraTopics.map(t=>t.id));
      const append=(key,items)=>{for(const item of items)if(!known.has(item.id)){
        if((item.to&&!known.has(item.to))||(item.from&&!known.has(item.from)))continue;
        paper[key].push(item);known.add(item.id)
      }};
      append('topics',extraTopics);
      append('links',full.links.slice(legacy?138:225));
      for(const key of ['tasks','sources'])append(key,full[key].filter(t=>extra.has(t.to)));
    }
  }
  if(saved && paper.topics.some(t=>t.id==='topic-continuum'))refreshCourseReferences(paper);
} catch {paper=blankPaper();loadProblem=true;}
function savePaper(next){
  try {
    if(loadProblem) return false;
    localStorage.setItem(paperKeys.map, JSON.stringify(validatePaper(next)));
    return true;
  } catch {return false;}
}
const sections=[],domains=[],partTitles=[],sectionKeys=[],topicGroups=[],clusterLabels={},domainPalette=new Map();
const normalizeGroup=value=>value.normalize('NFC').toLocaleLowerCase('ru').replace(/\s+/g,' ').trim();
const groupKey=(...values)=>JSON.stringify(values.map(normalizeGroup));
const domainByKey=new Map(),clusterByKey=new Map();
const nodes=paper.topics.map(topic=>{
  const {id,domain,section,cluster,title}=topic;
  const domainKey=groupKey(domain), sectionKey=groupKey(domain,section), clusterKey=groupKey(domain,section,cluster);
  if(!domainByKey.has(domainKey)){
    const group={id:'d-'+id,title:domain||'Без дисциплины',label:domain||'Без дисциплины',parts:[],glyph:domain.slice(0,1).toUpperCase()||'•'};
    domainPalette.set(group.id,domains.length);
    domains.push(group); domainByKey.set(domainKey,group);
  }
  const parent=domainByKey.get(domainKey);
  if(!sectionKeys.includes(sectionKey)){
    const name=section||'Без раздела';
    sectionKeys.push(sectionKey); sections.push({title:name});partTitles.push(name);parent.parts.push(sections.length);
  }
  if(!clusterByKey.has(clusterKey)){
    const group=['c-'+id,cluster||'Без кластера',[]];
    topicGroups.push(group);clusterByKey.set(clusterKey,group);
  }
  const sub=clusterByKey.get(clusterKey);
  sub[2].push(id);
  return {...topic,subject:parent.id,part:sectionKeys.indexOf(sectionKey)+1,label:topic.label||title,
    glyph:topic.glyph||Array.from(title)[0]?.toUpperCase(),x:0,y:0};
});
// Pack the four levels bottom up. Moving a parent still moves all its descendants.
function packGroups(packs,gapX,gapY) {
  if(!packs.length) return {w:0,h:0,items:[]};
  const columns=Math.ceil(Math.sqrt(packs.length));
  const w=Math.max(...packs.map(p=>p.w))+gapX,h=Math.max(...packs.map(p=>p.h))+gapY;
  const items=[];
  packs.forEach((pack,i)=>{
    const offsetX=(i%columns)*w+(w-gapX-pack.w)/2;
    const offsetY=Math.floor(i/columns)*h+(h-gapY-pack.h)/2;
    for(const node of pack.items){node.x+=offsetX;node.y+=offsetY;items.push(node);}
  });
  return {items,w:w*columns-gapX,h:h*Math.ceil(packs.length/columns)-gapY};
}
const topicIndex=new Map(nodes.map(n=>[n.id,n]));
const clusterPacks=topicGroups.map(([, ,ids])=>packGroups(ids.map(id=>({items:[topicIndex.get(id)],w:0,h:0})),190,120));
const sectionPacks=sections.map((_,i)=>packGroups(clusterPacks.filter(c=>c.items[0].part===i+1),240,165));
packGroups(domains.map(d=>packGroups(d.parts.map(n=>sectionPacks[n-1]),300,230)),410,290);
const activeDomains=domains,activeParts=new Set(sections.map((_,i)=>i+1)),archivedConcepts=new Set();
const edges=[], examples=nodes.map(n=>({id:n.id,icon:'∿',label:n.title}));
const articles={},conceptFoundations={},conceptLatex={},conceptProperties={},graphTopicNotes={},collectionNotes={},theoremNotes={};
const studyTopicSummaries={},studyRouteSummaries={};
for(const n of nodes){
  const sources=paper.sources.filter(s=>s.to===n.id).map(s=>[s.title,'',s.body,s.url]);
  articles[n.id]=[n.description,n.formula,n.example,[],[],[],[],sources];
  conceptFoundations[n.id]=[n.basis,[]]; conceptProperties[n.id]=cleanLines(n.properties);
  if(n.formula && /[\\^_{}]/.test(n.formula)) conceptLatex[n.id]=n.formula.replace(/^\$|\$$/g,'');
}
function foundationForEdge(edge){return edge.mathBasis || '';}
function formulaForRelation(edge){return /[\\^_{}]/.test(edge.equation)?edge.equation.replace(/^\$|\$$/g,''):undefined;}
function studiedRelationNotes(id){
  const edge=edges.find(e=>e.id===id);
  if(!edge?.proof&&!edge?.conditions)return null;
  const proof=cleanLines(edge.proof||edge.mathBasis);
  return {reading:[edge.conditions||'',edge.explanation,...proof]};
}
// Old private copies may still contain the original numbered course titles.
// Keep the stored records, identifiers, drafts and authored titles unchanged.
const materialTests=new Map(Hydro.tests.map(test=>[test.id,test]));
const materialTasks=new Map(Problems.map(item=>['task-'+item.id.replaceAll('.','-').toLowerCase(),item]));
function materialTestTitle(test){
  const original=materialTests.get(test.id);
  if(!original)return test.title;
  const number=test.id.match(/^test-(?:b|kr)(\d+)$/)?.[1];
  if(!number)return test.title;
  const oldTitle=original.mode==='tickets'
    ? 'Билет № '+number+' · '+original.questions[1].title
    : 'Контрольная работа № '+number;
  return test.title===oldTitle ? original.title : test.title;
}
function materialQuestionTitle(test,question){
  return materialTests.get(test?.id)?.questions.find(q=>q.prompt===question.prompt)?.title||'';
}
function materialTestLookup(test){
  if(!materialTests.has(test.id))return '';
  const ticket=/^test-b(\d+)$/.exec(test.id);
  if(ticket)return 'Билет № '+ticket[1];
  const control=/^test-kr(\d+)$/.exec(test.id);
  return control ? 'Контрольная работа № '+control[1]+' КР '+control[1] : '';
}
const taskSources={}, tasks=paper.tasks.map(task=>{
  const original=materialTasks.get(task.id);
  const alias=original?.source==='K'?'КР 1':original?.source==='L'?'КР 2':'';
  const sourceName=alias&&task.sourceName===alias ? Hydro.sources[original.source] : task.sourceName;
  const name=sourceName||'Мои задачи';
  const source='book-'+encodeURIComponent(name);
  taskSources[source]=name;
  let {title,prompt}=task;
  if(original?.source==='B'){
    const [flow,theory]=original.tags.map(id=>Hydro.topics[id].title);
    if(title===theory+' · '+flow)title=original.title;
    const oldPrompt=original.question.split('\n\n').map((part,i)=>(i+1)+'. '+part).join('\n\n');
    if(prompt===oldPrompt)prompt=original.question;
  }
  if(original?.id==='Q22'&&title==='Теорема Стокса')title=original.title;
  // Attach a course PDF only to an unchanged prompt. Leave personal URLs and saved notes intact.
  const pdf=!task.url&&original&&prompt===original.question?original.pdf:null;
  if(pdf&&title===original.title)title=Hydro.taskTitle(original);
  return {...task,title,prompt,sourceName,source,alias,pdf,notes:task.url,related:[],relations:[],weight:1};
});
const numberedExercises=tasks.filter(t=>t.number);
function buildMethods(){
  return paper.methods.map(row=>{
    const task=tasks.find(t=>t.id===row.task);
    return {...row, keywords:row.keywords.split(/[,;\n]/).map(cleanText).filter(Boolean),
      steps:cleanLines(row.steps),conditions:cleanLines(row.conditions),
      concepts:row.to?[row.to]:[], relations:row.relation?[row.relation]:[],
      examples:task||row.example?[{ref:{kind:'task',id:task?.id||''},title:task?.title||'Применение метода',text:row.example||task?.prompt}]:[]};
  });
}
