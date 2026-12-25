// Formula cards are display-only. Keep the original editor source for editing and plotting.
window.BoardMath=(()=>{
 'use strict';
 const options={trust:false,throwOnError:true,strict:'ignore',maxExpand:500,maxSize:10};
 const scalar=s=>Quadrature.tex(s,'xy');

 function vector(text){
  const [,name,body]=text.match(/^(?:([Ffr])=)?\((.*)\)$/);
  const parts=[];
  let start=0,depth=0;
  for(let i=0;i<body.length;i++){
   if(body[i]==='(')depth++;
   if(body[i]===')')depth--;
   if(!depth&&body[i]===','){
    parts.push(scalar(body.slice(start,i)));
    start=i+1
   }
  }
  parts.push(scalar(body.slice(start)));
  return (name?'\\vec{'+name+'}=':'')+'\\left('+parts.join(',\\,')+'\\right)'
 }

 function graphLines(source){
  const {coords}=LabMath.compile(source);
  const clauses=LabMath.normalize(source).replace(/\s+/g,'').replace(/\{(.+?)\}/g,';$1').split(';');
  return clauses.map((clause,i)=>{
   if(i===0&&coords)return vector(clause);
   return clause.split(/(<=|>=|=|<|>)/).map((part,j)=>{
    if(j%2===0)return scalar(part);
    return part==='<='?'\\le ':part==='>='?'\\ge ':part
   }).join('')
  })
 }

 function lines(text){
  const wrapped=text.match(/^(\$\$?)([\s\S]+)\1$/)||text.match(/^\\(?:\(([\s\S]+)\\\)|\[([\s\S]+)\\\])$/);
  if(wrapped)return [wrapped[2]||wrapped[1]];
  if(/\\[a-zA-Z]+/.test(text))return [text];
  return graphLines(text)
 }

 function render(el,source,course=true){
  const text=String(source??'').trim();
  if(!text||text.length>2000){el.textContent=text;return false}
  try{
   // Only KaTeX's untrusted-mode output is inserted as HTML.
   el.innerHTML=lines(text).map(tex=>'<div>'+katex.renderToString('\\displaystyle '+(course?Hydro.courseTeX(tex):tex),options)+'</div>').join('');
   return true
  }catch{
   el.textContent=text;
   return false
  }
 }

 return {render}
})();
