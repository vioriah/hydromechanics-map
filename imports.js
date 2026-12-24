window.TablePlots=key=>{
 const [i,j,k]=key.split(':').map(Number);
 const id=HandbookTables[i][j].rows[k][3],p=Hydro.plot(id);
 return {expressions:p.expressions,label:Hydro.topics[id].title+' · '+p.caption}
};
