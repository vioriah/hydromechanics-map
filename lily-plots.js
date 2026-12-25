// The editor stores preset IDs as the original hex values for compatibility with saved plots.
// Resolve them only while drawing so switching themes leaves the data and undo history intact.
window.LilyPlots=(()=>{
 'use strict';
 const presets=['#097e76','#c45126','#375fa4','#8b45a6','#b48810','#1981a3'];
 const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
 const hex=values=>'#'+Array.from(values,v=>Math.round(v).toString(16).padStart(2,'0')).join('');
 function mix(a,b,t){
  const b0=rgb(b);
  return hex(rgb(a).map((v,i)=>v*(1-t)+b0[i]*t))
 }
 // Canvas swatches and mesh shading require opaque six-digit sRGB, even for CSS color-mix().
 const sample=document.createElement('canvas');
 sample.width=sample.height=1;
 const probe=sample.getContext('2d',{willReadFrequently:true});
 function css(style,name,fallback){
  const value=style.getPropertyValue('--'+name).trim();
  if(!value)return fallback;
  if(/^#[0-9a-f]{6}$/i.test(value))return value;
  if(!probe)return fallback;
  probe.fillStyle=fallback;probe.fillStyle=value;
  probe.fillRect(0,0,1,1);
  return hex(probe.getImageData(0,0,1,1).data.slice(0,3))
 }
 const api={presets};
 function refresh(){
  const root=document.documentElement,style=getComputedStyle(root),dark=root.dataset.lily==='dark';
  const tone=(key,night,day)=>css(style,key,dark?night:day);
  const paper=tone('surface','#241827','#fffaf6'),ink=tone('ink','#f0e6de','#2b1123');
  const cyan=tone('cyan','#62cfdc','#007489'),pink=tone('pink','#fc7aa1','#ac1a54');
  const violet=tone('lilac','#cca5ff','#71459e'),gold=tone('gold','#f8bd57','#945300');
  const sage=tone('sage','#a8d9a9','#386f4b'),orange=dark?'#ffab6e':'#ad4105';
  const accent=css(style,'accent',pink);
  // Keep the second series distinct when cyan itself becomes the main accent.
  const colors=[];
  const choices=[accent,cyan,pink,violet,gold,sage,dark?'#91acff':'#445594',orange];
  const distance=(a,b)=>Math.hypot(...rgb(a).map((v,i)=>v-rgb(b)[i]));
  for(const gap of [73,38,0]){
   for(const c of choices){
    if(colors.length===presets.length)break;
    if(colors.every(other=>distance(c,other)>gap))colors.push(c)
   }
  }
  Object.assign(api,{
   dark,paper,ink,cyan,pink,violet,orange,axes:[pink,cyan,violet],shading:rgb(paper),
   grid:mix(paper,ink,dark?.16:.14),axis:mix(paper,ink,.74),ticks:mix(paper,ink,.8),
   guide:mix(paper,cyan,.52),secondary:mix(paper,cyan,.72),
   series(value,custom=false){
    if(custom)return value;
    if(value==='#168778'||value==='#0e8375')return pink;
    const index=presets.indexOf(value);
    return index<0?value:colors[index%colors.length]
   }
  })
 }
 window.addEventListener('lilychange',refresh);
 refresh();
 return api
})();
