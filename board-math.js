// Keep editor inputs independent of the typeset expressions used on the board.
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
  try{return graphLines(text)}
  catch{
   // The graph editor deliberately has a smaller alphabet than the course.
   // Permit handwritten equalities such as Q=S*v even when they cannot plot.
   if(!/^[A-Za-zα-ωΑ-Ω0-9. +*/·×−^_(){}=-]+$/.test(text)||
      /(?:^|=)\s*(?:$|=)|[+*/^=-]\s*$/.test(text))throw Error();
   return [plainMath(text)]
  }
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


 const names='alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi o pi rho varsigma sigma tau upsilon phi chi psi omega'.split(' ');
 function plainMath(text){
  let depth=0;
  for(const c of text){
   if(c==='(')depth++;
   if(c===')'&&--depth<0)throw Error()
  }
  if(depth)throw Error();
  return text.replace(/[α-ω]|[a-zA-Z]+/g,word=>{
   if(/[α-ω]/.test(word))word=names[word.charCodeAt(0)-945];
   return word!=='o'&&(names.includes(word)||/^(sin|cos|tan|ln|log|exp|sqrt|Delta|Omega|Gamma|Phi)$/.test(word))?'\\'+word+' ':word
  }).replace(/\*\*/g,'^').replace(/[*·]/g,'\\cdot ').replace(/×/g,'\\times ').replace(/−/g,'-')
 }

 // Track source spans, not the text inside rendered KaTeX elements. A macro
 // name, an accented letter and its complete index are indivisible symbols.
 const invisible=/^\\(?:[,!;: ]|quad|qquad|displaystyle|textstyle|left|right|thinspace)$/;
 const decorated=/^\\(?:vec|bar|dot|ddot|hat|tilde|overline|overrightarrow|mathbf|mathcal|mathbb|mathit|mathrm|mathsf|boldsymbol|operatorname|text|textrm|textsf|textbf|textit|begin|end)$/;
 const other=/^\\(?:frac|dfrac|tfrac|sqrt|sum|prod|i*int|oint|sin|cos|tan|ln|log|exp|partial|nabla|cdot|times|div|text|textrm|textit|textbf|textsf|operatorname|begin|end|mathsf|quad|qquad|underbrace|overbrace|infty|ldots|pi|pm|le|ge|leq|geq|right|left)$/;
 function scan(tex){
  const tokens=Array.from(tex.matchAll(/\\[a-zA-Z]+|\\.|[^\s]/gu),m=>({s:m[0],a:m.index,b:m.index+m[0].length})).filter(t=>!invisible.test(t.s));
  const parts=[];
  let i=0;
  function argument(){
   const t=tokens[i++];
   if(!t)throw Error();
   if(t.s!=='{')return t.s;
   let depth=1,out='';
   while(depth){
    const s=tokens[i++].s;
    if(s==='{')depth++;
    if(s==='}')depth--;
    if(depth)out+=s
   }
   return out
  }
  while(i<tokens.length){
   const t={...tokens[i++]};
   t.variable=/^(?:[a-zA-Zα-ωΑ-Ω]|\\[a-zA-Z]+)$/.test(t.s)&&!other.test(t.s);
   if(decorated.test(t.s)){
    const code=argument();
    t.s+='{'+code+'}';
    t.s=t.s.replace(/^(\\(?:vec|bar|dot|hat))\{([a-zA-Z]|\\[a-zA-Z]+)_(?:\{([^{}]+)\}|([^{}]+))\}$/,(_,cmd,v,a,b)=>cmd+'{'+v+'}_{'+(a||b)+'}')
   }
   while(tokens[i]?.s==='_'||tokens[i]?.s==="'"){
    const marker=tokens[i++].s;
    t.s+=marker==='_'?'_{'+argument()+'}':marker
   }
   t.b=tokens[i-1].b;
   parts.push(t)
  }
  return parts
 }

 function read(source,course=false){
  const text=String(source||'').trim();
  if(!text||text.length>2000)return null;
  try{
   // Accept both v_i^2 and v^2_i. Never mistake the latter for bare v.
   const tex=lines(text).map(line=>course?Hydro.courseTeX(line):line).join(',\\quad ').trim()
    .replace(/\^(\{[^{}]*\}|\\[a-zA-Z]+|[a-zA-Z0-9])\s*_(\{[^{}]*\}|\\[a-zA-Z]+|[a-zA-Z0-9])/g,'_$2^$1');
   if(!tex||tex.length>1998||/[%$]|\\(?:def|global|let|newcommand|renewcommand|providecommand|gdef|href|url|includegraphics|html\w*)\b/.test(tex))return null;
   const parts=scan(tex);
   // Refuse incomplete input before creating a new card.
   if(!parts.length||/^(?:[-+*/=^_]|\\(?:cdot|times))$/.test(parts.at(-1).s))return null;
   const stack=[],close={ '(':')','{':'}','[':']' };
   for(const p of parts){
    p.depth=stack.length;
    if(Object.hasOwn(close,p.s))stack.push(close[p.s]);
    else if([')','}',']'].includes(p.s)&&stack.pop()!==p.s)return null
   }
   if(stack.length)return null;
   katex.renderToString(tex,options);
   return {tex,parts}
  }catch{return null}
 }
 function definitions(expr){
  if(!expr)return [];
  const {tex,parts}=expr,defs=[];
  let start=0;
  function clause(end){
   const eqs=[];
   for(let i=start;i<end;i++)if(!parts[i].depth){
    if(/^(?:[<>]|\\(?:leq?|geq?|approx|Rightarrow|Leftrightarrow|implies))$/.test(parts[i].s))return;
    if(parts[i].s==='=')eqs.push(i)
   }
   if(!eqs.length||start===eqs[0]||end===eqs.at(-1)+1)return;
   const sides=[...eqs,end].map((r,n)=>{
    const l=n?eqs[n-1]+1:start;
    if(l>=r)return null;
    const tokens=parts.slice(l,r),value=tex.slice(n?parts[l-1].b:start?parts[start-1].b:0,parts[r]?.a).trim().replace(/^\\(?:q?quad|[,!;:])\s*/,'');
    return {tokens,value}
   });
   if(sides.some(s=>!s?.value))return;
   for(const side of sides){
    const tokens=side.tokens,first=tokens[0];
    // Isolated quantities, exact function calls and common physical operators.
    const single=tokens.length===1&&first.variable;
    const call=first.variable&&tokens[1]?.s==='('&&tokens.at(-1).s===')'&&tokens.slice(2,-1).every(t=>t.depth);
    const differential=/^(?:d|\\delta)$/.test(first.s)&&tokens.length===2&&tokens[1].variable;
    const derivative=/^\\(?:nabla|partial|Delta|frac|dfrac|tfrac)(?:_|$)/.test(first.s)&&!tokens.some(t=>!t.depth&&/^[+\-/]$/.test(t.s));
    if(!single&&!call&&!derivative&&!differential)continue;
    const value=side===sides.at(-1)?sides[0].value:sides.at(-1).value;
    if(value!==side.value)defs.push({symbol:side.value,value,keys:tokens.map(t=>t.s)})
   }
  }
  for(let i=0;i<=parts.length;i++)if(i===parts.length||(!parts[i].depth&&/^[,;]$/.test(parts[i].s))){
   clause(i);start=i+1
  }
  return defs
 }

 function occurrences(def,expr){
  if(!def||!expr)return [];
  const {parts}=expr,keys=def.keys,found=[];
  // Do not replace a dummy variable of integration or summation by a
  // scalar formula. Indexed fields such as c_i remain valid substitutions.
  if(keys.length===1){
   const symbol=keys[0];
   const integral=parts.findIndex(t=>/^\\o?i+nt(?:_|$)/.test(t.s));
   if(integral>=0&&parts.some((p,i)=>i>integral&&/^(d|\\mathrm\{d\})$/.test(p.s)&&parts[i+1]?.s===symbol))return [];
   if(parts.some(t=>/^\\(?:sum|prod)_/.test(t.s)&&t.s.split('{')[1]?.split(/[}=]/)[0]===symbol))return []
  }
  for(let i=0;i<=parts.length-keys.length;i++){
   if(!keys.every((s,j)=>s===parts[i+j].s))continue;
   const end=i+keys.length-1;
   // A multi-factor definition cannot consume just the base of a power.
   if(keys.length>1&&parts[end+1]?.s==='^'&&parts[end].s!==')'&&parts[end].s!=='}')continue;
   found.push([parts[i].a,parts[end].b]);i=end
  }
  return found
 }
 function substitute(def,expr,which=-1){
  const found=occurrences(def,expr);
  if(!found.length||!Number.isInteger(which)||which< -1||which>=found.length)return null;
  // The outside group keeps even unbraced TeX arguments (x^a, \frac ab)
  // intact. The visible parentheses preserve precedence and multiplication.
  const insert='{\\left('+def.value+'\\right)}';
  let out='',offset=0;
  for(const [i,[a,b]] of found.entries())if(which===-1||i===which){
   out+=expr.tex.slice(offset,a)+insert;offset=b;
   if(out.length>1998)return null
  }
  out+=expr.tex.slice(offset);
  const text='$'+out+'$';
  return read(text)?text:null
 }
 return {render,read,definitions,occurrences,substitute}
})();
