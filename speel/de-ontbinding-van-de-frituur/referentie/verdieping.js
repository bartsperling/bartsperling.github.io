// Maakt de plattegrond van een verdieping. Getest op 18.000 verdiepingen.
// 'schat' = Vies Hoekje. Plattegrond: cel = y*10 + x, kolom 0 blijft altijd leeg
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const DIRS=[-10,10,-1,1], START=35;
const buren=(v,c)=>DIRS.filter(d=>v.has(c+d)).length;
// Zonder opties blijft de oorspronkelijke referentievloer exact gelijk.
function maakVloer(diepte,r,{start=START,grens=80,factor=1,extra=0,afstand=2}={}){
  const ok=c=>c>0&&c<grens&&c%10!==0;
  const doel=factor*Math.min(20,Math.floor(3.33*diepte+5+(r()<.5?0:1)))+extra;
  const minEind=5+(diepte>1?1:0);
  for(let poging=1;;poging++){
    const v=new Map([[start,0]]),rij=[start];
    for(let i=0;i<rij.length;i++){
      const c=rij[i];
      for(const d of DIRS){const n=c+d;
        if(!ok(n)||v.has(n)||buren(v,n)>1||v.size>=doel||r()<.5)continue;
        v.set(n,v.get(c)+1);rij.push(n);}
    }
    if(v.size!==doel)continue;
    const eind=[...v.keys()].filter(c=>c!==start&&buren(v,c)===1).sort((a,b)=>v.get(b)-v.get(a));
    if(eind.length<minEind||v.get(eind[0])<afstand)continue;
    const soort=new Map([[start,'start']]);
    ['baas','supergeheim','winkel','schat'].forEach((s,i)=>soort.set(eind[i],s));
    let best=null,top=-1;
    for(let c=1;c<grens;c++){ if(!ok(c)||v.has(c))continue;
      const nb=DIRS.map(d=>c+d).filter(n=>v.has(n));
      if(!nb.length||nb.some(n=>['baas','supergeheim'].includes(soort.get(n))))continue;
      const g=10+Math.floor(r()*5)-(nb.length===2?3:nb.length===1?6:0);
      if(g>top){top=g;best=c}}
    if(best===null)continue;
    soort.set(best,'geheim');
    return{v,soort,eind,poging,geheimBuren:buren(v,best)};
  }
}
export {rng,maakVloer,buren,START,DIRS};
