// An object keeps its colour across map views. Assign related objects together,
// even when their labels and the order of the cards differ between diagrams.
window.AtlasTone=(()=>{
 'use strict';
 const inks={aqua:'#007766',lilac:'#67459a',gold:'#b04d1d',sage:'#1b588b',pink:'#234657'};
 const sections={
  motion:'aqua',fields:'lilac',solid:'aqua',deform:'aqua',balance:'aqua',
  vortex:'aqua',flows:'aqua',forces:'pink',heat:'gold',mixing:'sage',
  particles:'pink',tractions:'pink',boundaries:'lilac',workforce:'gold',
  thermodynamics:'gold',rheology:'lilac',operators:'aqua'
 };
 const tones=new Map(ATLAS.nodes.map(n=>[n.id,sections[n.group]]));
 const families={
  aqua:'acceleration steady mix-speed moving-basis solenoidal vortex-line winding',
  lilac:'diffusivity viscous ideal reynolds perfectgas liquidmodel gasmodel',
  gold:'stress cauchy tensor symmetry traction-parts principal pressure-tensor volume-stress shear-tensor navier viscous-stress mechanical-heat shear-force volume-force pressure-force diffusion fick',
  sage:'momentum euler ns energy internal heatbalance temperature closure div-stress viscous-force mixture concentration',
  pink:'free-stress'
 };
 for(const [tone,ids] of Object.entries(families)){
  for(const id of ids.split(' '))tones.set(id,tone);
 }
 const name=id=>tones.get(id);
 const css=id=>'var(--'+name(id)+')';
 // The SVG uses a fixed ink per family for markers and export. On screen
 // lily-map.css resolves that ink to the matching light or dark CSS variable.
 const ink=id=>inks[name(id)];
 return {name,css,ink,inks,sections};
})();
