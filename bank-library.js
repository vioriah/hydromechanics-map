window.ProblemIndex=(()=>{
const names=Hydro.sources,label=Hydro.label,books=Object.fromEntries(Object.keys(names).map(k=>[k,{count:Problems.filter(t=>t.source===k).length}]));
const norm=v=>Hydro.searchSymbols(v).toLowerCase().replaceAll('\u0451','е').replace(/[-—–№.(),\s]+/g,' ').trim();
const key=s=>String(s||'').toLowerCase().replace(/\u0451/g,'е').replace(/\s+/g,'').replaceAll('−','-');
const get=id=>Problems.find(t=>t.id===id);
function refs(s){
 const m=s.toLowerCase().match(/(?:^|\s)(билет(?:а)?|вопрос|кр\s*[12]|термодинамика|практика|задача)?\s*№?\s*(\d{1,3}(?:\.\d{1,2})?)(?=\s|$|[.)])/);
 if(!m)return [];
 const k=({'билет':'B','билета':'B','вопрос':'Q','кр1':'K','кр2':'L','термодинамика':'T','практика':'P'})[m[1]?.replace(/\s/g,'')];
 return Problems.filter(t=>(!k||k===t.source)&&t.number===m[2])
}
function search(s){
 const q=norm(s);if(!q)return [];
 return Problems.filter(t=>q.split(' ').every(w=>norm(label(t)+' '+names[t.source]+' '+t.title+' '+t.question).includes(w))).sort((a,b)=>Number(norm(label(b))===q)-Number(norm(label(a))===q)).slice(0,9)
}
function match(s,data,id){
 // key() also deduplicates saved drafts. Normalize only the lookup.
 const query=key(Hydro.searchSymbols(s));
 const exact=Problems.find(t=>key(Hydro.searchSymbols(t.question))===query||key(label(t))===query)||(/^(?:билет|вопрос|задача|термодинамика|практика|кр\s*[12])?\s*№?\s*\d+(\.\d+)?$/i.test(s)&&refs(s).length===1?refs(s)[0]:null);
 const tags=(data?.tags||exact?.tags||search(s)[0]?.tags||[]).filter(k=>Hydro.topics[k]);
 const related=new Set(tags);
 ATLAS.edges.forEach(e=>{if(tags.includes(e.a))related.add(e.b);if(tags.includes(e.b))related.add(e.a)});
 const score=t=>t.tags.reduce((n,k)=>n+(tags.includes(k)?5:related.has(k)?1:0),0);
 const similar=Problems.filter(t=>t.id!==id&&t!==exact&&score(t)>0).sort((a,b)=>score(b)-score(a)).slice(0,5);
 return {exact,similar,reason:'Вопросы и задачи по близким понятиям'}
}
return {names,books,label,norm,key,get,search,refs,match,number:s=>refs(s)[0]?.number,reference:(k,n)=>get(k+n),allSections:[]}
})();
