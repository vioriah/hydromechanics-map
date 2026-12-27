// A sparse second impression of the flower. Only the size of the lettering
// changes with screen width. The original photo remains the clickable image.
(()=>{
'use strict';
const NS='http://www.w3.org/2000/svg';
const clamp=x=>Math.max(0,Math.min(1,x));

function trace(){
  const svg=document.createElementNS(NS,'svg');
  svg.setAttribute('viewBox','0 0 500 260');
  svg.setAttribute('preserveAspectRatio','none');
  svg.setAttribute('focusable','false');
  // Two streamlines pass behind the blossom. A small moving mark runs only
  // during the transition between lectures.
  for(const [d,stop] of [
    ['M28 193 C128 110 191 221 316 116 S463 34 529 64',78],
    ['M84 239 C211 124 273 271 520 104',45]
  ]){
    const path=document.createElementNS(NS,'path');
    path.setAttribute('d',d);
    path.setAttribute('pathLength','100');
    svg.append(path);
    const dot=path.cloneNode();
    dot.setAttribute('class','lily-particle');
    dot.style.setProperty('--stop',-stop);
    svg.append(dot);
  }
  return svg;
}

function typeset(canvas,img,w,h){
  const size=w<215?5.2:6.7;
  const nx=Math.round(w/size), ny=Math.round(h/(size*1.11));
  const dx=w/nx, dy=h/ny;
  const sample=document.createElement('canvas');
  sample.width=nx; sample.height=ny;
  const grid=sample.getContext('2d');
  // Mirror object-fit:cover with the exact crop of the real image.
  const [px,py]=getComputedStyle(img).objectPosition.split(' ').map(x=>parseFloat(x)/100);
  const ratio=Math.max(w/img.naturalWidth,h/img.naturalHeight);
  const sw=w/ratio,sh=h/ratio;
  grid.imageSmoothingQuality='high';
  grid.drawImage(img,(img.naturalWidth-sw)*px,(img.naturalHeight-sh)*py,sw,sh,0,0,nx,ny);
  const data=grid.getImageData(0,0,nx,ny).data;
  const dpr=Math.min(window.devicePixelRatio||1,2);
  canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
  const pen=canvas.getContext('2d');
  pen.scale(dpr,dpr);
  pen.font='bold '+(size*1.48)+'px monospace';
  pen.textAlign='center';
  pen.textBaseline='middle';
  pen.fillStyle='#fff9eb';
  pen.shadowColor='#340f26b0';
  pen.shadowBlur=1.25;
  const light=i=>(.38*data[i]+.41*data[i+1]+.21*data[i+2])/255;
  const glyphs='.:;+*xX#';
  // A small offset creates the same trail on each render. No random flicker
  // and no timer or frame loop while a student is reading.
  for(let r=1;r<ny-1;r++)for(let c=1;c<nx-1;c++){
    const i=4*(r*nx+c), ink=light(i);
    const edge=Math.max(Math.abs(light(i+4)-light(i-4)),Math.abs(light(i+4*nx)-light(i-4*nx)));
    const x=(c+.5)/nx, y=(r+.5)/ny;
    const vignette=clamp((x-.16)*7)*clamp((.91-x+.06*Math.sin(y*7))*5)*clamp((1-y)*7);
    const glow=clamp((ink-.22)*1.45+edge*.7);
    const grain=((c*37+r*91+r*c*17)%73)/73;
    if(!vignette||glow<.22||grain>glow+.055)continue;
    pen.globalAlpha=vignette*clamp(.3+glow*.54+edge*.25);
    const letter=glyphs[Math.min(7,Math.floor(ink*5+edge*3+grain*1.5))];
    pen.fillText(letter,(c+.5)*dx,(r+.5)*dy);
  }
}
class LilyPrint extends HTMLElement {
  connectedCallback(){
    const img=this.previousElementSibling;
    const canvas=document.createElement('canvas');
    this.replaceChildren(trace(),canvas);
    const refresh=()=>{
      const w=this.clientWidth,h=this.clientHeight;
      if(!this.isConnected||!img.naturalWidth||w<50||h<35)return;
      try{typeset(canvas,img,w,h)}
      catch{canvas.hidden=true} // Gracefully retain the photo on local file previews.
    };
    this.resize=new ResizeObserver(refresh);
    this.resize.observe(this);
    this.image=img;this.refresh=refresh;
    img.addEventListener('load',refresh);
  }
  disconnectedCallback(){this.resize?.disconnect();this.image?.removeEventListener('load',this.refresh)}
}
customElements.define('lily-print',LilyPrint);
})();
