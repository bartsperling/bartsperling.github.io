'use strict';
const timing=(()=>{
 const layer=$('cutlayer'),c=layer.getContext('2d',{alpha:false}),dbKey='saartje-montage-08';
 const imgs={},preloads=new Map(),edges=new Map();
 function retire(){
   for(const i of edges.keys())if(i!==selected&&!changes['c'+i]){
    edges.delete(i);preloads.delete(i)
   }
 }
 let original=[],meta=null,secret,changes={},looping=false,mode='edge',selected=-1,view=false,initDone=false,request=0,canvasFrame=-1;
 const pic=async data=>{const im=new Image();im.src=data;await im.decode();return im};
 const atEdge=i=>original[i][0]+(changes['c'+i]||0);
 const cue=(i,w)=>meta.words[i][w]+(w===0?(changes['c'+i]||0):0)+(changes[i+'w'+w]||0);
 const typeNames=['Saartje!','De','hond','uit','Nuenen!'];
 let captions=true,range=null;
 const ly=part=>part.startsWith('l');
 const lineAt=j=>meta.sung[j].f+(changes['l'+j]||0);
 const value=()=>mode==='edge'?atEdge(selected):ly(mode)?lineAt(+mode.slice(1)):cue(selected,+mode);
 const centerAt=()=>mode==='edge'?original[selected][0]:ly(mode)?meta.sung[+mode.slice(1)].f:meta.words[selected][+mode];
 function captionSwitch(flag){
  captions=flag;$('cc').setAttribute('aria-pressed',String(flag));redraw()
 }
 $('cc').onclick=()=>captionSwitch(!captions);
 function syncButtons(){
  const m=document.querySelector('.v8seek');
  if(m)m.value=range&&Array.from(m.options).some(o=>o.value===String(range[0]))?String(range[0]):'';
  for(const btn of $$('.pairs button')){
    const yes=range?.[0]===Number(btn.dataset.from);
    btn.classList.toggle('on',yes);btn.setAttribute('aria-pressed',String(yes));
    btn.querySelector('svg').innerHTML=paths[yes?'pause':'play']
  }
 }
 function segment(first,last){
  if(waiting||rec||!initDone||!ready)return;
  if(range?.[0]===first){v.pause();stopLoop();return}
  stopLoop();begin();silence();if(drawing)penMode(false);
  range=[first,last];looping=true;syncButtons();v.currentTime=loopStart();
  v.play().catch(stopLoop);
  if(innerWidth<=860)$('stage').scrollIntoView({block:'start'})
 }
 function permitted(i,what){
   const f=original[i][0],l=meta.limits[i],words=meta.words[i];
   if(what==='edge'){
    const a=atEdge(i-1)+3,b=i+1<original.length?atEdge(i+1)-3:end-4;
    return [Math.max(a,f-l[0]),Math.min(b,f+l[1],words?cue(i,1)-1-(changes[i+'w0']||0):end)].map((x,j)=>j?x:Math.max(x,meta.words[i-1]?cue(i-1,4)+1:0))
   }
   if(ly(what)){
    const j=+what.slice(1),pos=meta.sung[j];
    return [Math.max(pos.f-10,j?lineAt(j-1)+1:0),Math.min(pos.f+10,pos.until-1,j+1<meta.sung.length?lineAt(j+1)-1:end)]
   }
   const w=Number(what),pos=words[w];
   const start=w===0?atEdge(i):cue(i,w-1)+1;
   const last=w===4?atEdge(i+1)-1:cue(i,w+1)-1;
   return [Math.max(start,pos-10),Math.min(last,w===0?atEdge(i)+10:pos+10)]
 }
 const keyOf=()=>mode==='edge'?'c'+selected:ly(mode)?mode:selected+'w'+mode;
 function changed(){return Object.values(changes).some(Boolean)}
 function entries(){
   const list=[];
   original.forEach(([f,name],i)=>{
    if(changes['c'+i])list.push({index:i+1,shot:name,part:'Knip',from:f,to:atEdge(i),frames:changes['c'+i]});
    if(meta.words[i])for(let w=0;w<5;w++){
     const delta=changes[i+'w'+w];
     if(delta)list.push({index:i+1,shot:name,part:typeNames[w],from:meta.words[i][w]+(w===0?(changes['c'+i]||0):0),to:cue(i,w),frames:delta})
    }
   });
   for(const [j,z] of meta.sung.entries()){
    if(!changes['l'+j])continue;
    const i=z.shot;
    list.push({index:i+1,shot:original[i][1],part:z.word,choice:'l'+j,from:z.f,to:lineAt(j),frames:changes['l'+j]})
   }
   return list.sort((a,b)=>a.from-b.from)
 }
 function persist(){
  try{localStorage.setItem(dbKey,JSON.stringify(changes))}
  catch{toast('Exporteer je instellingen voordat je dit venster sluit.')}
  cuts=original.map((a,i)=>[atEdge(i),a[1]]);
  state();redraw();retire()
 }
 async function handles(i){
  if(!meta.limits[i].some(Boolean)||preloads.has(i))return preloads.get(i);
  const p=(async()=>{
   try{
    const pack=fflate.unzipSync(new Uint8Array(await getBlock('rand'+i,secret)));
    const items=await Promise.all(Object.entries(pack).map(async([name,data])=>{
     const src=URL.createObjectURL(new Blob([data],{type:'image/jpeg'}));
     try{return [parseInt(name),await pic(src)]}finally{URL.revokeObjectURL(src)}
    }));
    edges.set(i,new Map(items));retire()
   }catch(e){preloads.delete(i);throw e}
  })();
  preloads.set(i,p);return p
 }
 async function restore(data){
  let clean={};
  if(typeof data!=='object'||data===null)return;
  for(let i=1;i<original.length;i++){
    const [a,b]=meta.limits[i],d=data['c'+i];
    if(d&&Number.isInteger(d)&&d>=-a&&d<=b)clean['c'+i]=d;
    if(meta.words[i])for(let j=0;j<5;j++){
     const n=data[i+'w'+j];if(Number.isInteger(n)&&n&&Math.abs(n)<=10)clean[i+'w'+j]=n
    }
  }
  meta.sung.forEach((z,j)=>{
   const d=data['l'+j];
   if(d&&Number.isInteger(d)&&Math.abs(d)<=10)clean['l'+j]=d
  });
  let previous=changes;changes=clean;
  try{
   for(let i=1;i<original.length;i++){
    if(atEdge(i)-atEdge(i-1)<3)throw Error();
    if(meta.words[i]){
     const times=[atEdge(i)-1,...meta.words[i].map((x,w)=>cue(i,w)),atEdge(i+1)];
     if(times.some((s,j)=>j&&s<=times[j-1]))throw Error()
    }
   }
   for(let j=0;j<meta.sung.length;j++){
    if((j&&lineAt(j)<=lineAt(j-1))||lineAt(j)>=meta.sung[j].until)throw Error()
   }
   await Promise.all(Object.keys(clean).filter(k=>k.startsWith('c')).map(k=>handles(+k.slice(1))));
   persist()
  }catch{changes=previous;toast('De verschuivingen konden niet worden toegepast. Controleer je verbinding.')}
 }
 async function setup(info,key){
  meta=info.timing;secret=key;original=cuts.map(a=>[...a]);
  for(const o of meta.sung)o.shot=active(o.f);
  await Promise.all(Object.entries(meta.layers).map(async([id,name])=>{imgs[id]=await pic('data:image/png;base64,'+name)}));
  try{await restore(JSON.parse(localStorage.getItem(dbKey)||'{}'))}catch{}
  initDone=true;$('cc').hidden=false;$('timing').disabled=false
 }
 function drawFrame(context,f){
  let render=v;
  const idx=active(f);
  if(original[idx][0]>f)render=edges.get(idx)?.get(f-original[idx][0])||v;
  else if(idx+1<original.length&&f>=original[idx+1][0])render=edges.get(idx+1)?.get(f-original[idx+1][0])||v;
  const n=context.canvas.width;
  context.drawImage(render,0,0,n,n);
  if(!captions)return;
  if(meta.words[idx]){
   let word=-1;for(let i=0;i<5;i++)if(f>=cue(idx,i))word=i;
   if(word>=0)context.drawImage(imgs[meta.small.includes(idx)?'small':'main'],0,0,n,n);
   if(word>=1)context.drawImage(imgs['w'+word],0,0,n,n)
  }else{
   let j=-1;
   while(j+1<meta.sung.length&&lineAt(j+1)<=f)j++;
   if(j<0)return;
   const o=meta.sung[j],next=meta.sung[j+1];
   const until=next?.f===o.until?lineAt(j+1):o.until;
   if(f<until){
    const im=imgs[o.img],r=n/1080;
    context.drawImage(im,o.x*r,o.y*r,im.width*r,im.height*r)
   }
  }
 }
 function redraw(f=current()){
  if(!initDone||first||v.readyState<2||v.seeking)return;
  layer.hidden=false;drawFrame(c,f);canvasFrame=f
 }
 function nextFrame(_,ev){
  if(initDone&&!v.paused&&!v.seeking){
   const f=limit(Math.round(ev.mediaTime*fps));
   redraw(f);if(looping&&f>=loopEnd())v.currentTime=loopStart()
  }
  v.requestVideoFrameCallback(nextFrame)
 }
 if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(nextFrame);
 else{
  const repeat=()=>{if(!v.paused){redraw();if(looping&&current()>=loopEnd())v.currentTime=loopStart()}requestAnimationFrame(repeat)};
  repeat()
 }
 v.addEventListener('seeked',()=>redraw());
 v.addEventListener('pause',()=>{redraw();if(looping&&!v.seeking)stopLoop()});
 function onSnapshot(context,m){if(initDone)drawFrame(context,m.frame);else context.drawImage(v,0,0,1080,1080)}
 const getScene=()=>Math.max(1,original.reduce((p,a,i)=>i>0&&Math.abs(atEdge(i)-current())<Math.abs(atEdge(p)-current())?i:p,1));
 function loopEnd(){return range?range[1]-1:Math.min(end-3,value()+30)}
 function loopStart(){return range?range[0]/fps:Math.max(.001,Math.min(end-56,value()-26)/fps)}
 function stopLoop(){
  looping=false;range=null;syncButtons();
  if($('loop')){$('loop').innerHTML=glyph('play')+'Herhaal rond dit punt';$('loop').classList.remove('on')}
 }
 function focusFrame(){stopLoop();seek(value());refresh()}
 function refresh(){
  if(!view||selected<1)return;
  const i=selected,[a,b]=permitted(i,mode),f=value(),d=changes[keyOf()]||0;
  $('cutTime').textContent=tc(f);
  $('offset').textContent=(d>0?'+':'')+d+' b  ·  '+(d>0?'+':'')+Math.round(d*1000/24)+' ms';
  $('cutRange').min=a;$('cutRange').max=b;$('cutRange').value=f;
  const loading=!edges.has(i)&&meta.limits[i].some(Boolean)&&mode==='edge';
  $('cutRange').disabled=loading||b<=a;$('minus').disabled=f<=a||loading;$('plus').disabled=f>=b||loading;
  $('restore').disabled=!d;$('restoreAll').disabled=!changed();
  $('cutRange').setAttribute('aria-valuetext',tc(f));
  const cap=loading?'Extra beelden laden…':mode==='edge'?'Verschuif de overgang. De muziek blijft staan.':'Verschuif het moment waarop dit woord verschijnt.';
  $('cutInfo').textContent=cap;
  $('changed').textContent=entries().length;
  $('changes').replaceChildren();
  for(const entry of entries()){
   const b=button('change',entry.shot,'',()=>jump(entry.index-1,entry.choice??(entry.part==='Knip'?'edge':String(typeNames.indexOf(entry.part)))));
   b.append(make('span','',entry.shot+' · '+entry.part),make('strong','',(entry.frames>0?'+':'')+entry.frames+' b'));
   $('changes').append(b)
  }
  $('before').disabled=i<=1;$('after').disabled=i>=original.length-1;
  $('cutChoice').value=i;
  if($('cutRange').max===$('cutRange').min&&!loading)$('cutInfo').textContent='Hier zijn geen extra beelden beschikbaar.';
  const graph=$('cutWave'),ct=graph.getContext('2d'),n=graph.width;
  ct.clearRect(0,0,n,graph.height);
  const mid=centerAt();
  const l=mid-16,h=mid+16;
  for(let x=0;x<n;x+=3){
   const r=l+x/n*(h-l),lv=meta.audio[Math.floor(r*5)]||0;
   ct.fillStyle=r<f?'#b9afa1':'#edc763';
   ct.fillRect(x,54-lv*.38,2,Math.max(1,lv*.76))
  }
  ct.fillStyle='#ffffff25';
  for(let j=1;j<32;j++)ct.fillRect(j*n/32,0,1.5,j%4?8:18);
  ct.fillStyle='#fffb';ct.fillRect((mid-l)/32*n-1,0,2,108);
  ct.fillStyle='#ffcd4c';ct.fillRect((f-l)/32*n-2,0,4,108);
 }
 function move(f){
  const [a,b]=permitted(selected,mode);
  if($('cutRange').disabled)return;
  const before=looping;
  const val=Math.max(a,Math.min(b,Math.round(f)));
  const base=mode==='0'?atEdge(selected):centerAt();
  const key=keyOf();
  if(base===val)delete changes[key];else changes[key]=val-base;
  persist();refresh();
  if(!before)seek(val)
 }
 async function jump(i,part='edge'){
  if(!view||!initDone||rec||waiting)return;
  const now=++request;
  selected=i;mode=part;stopLoop();v.pause();retire();
  const menu=$('wordChoice');
  menu.replaceChildren(...Array.from($('timingPanel').content.querySelector('#wordChoice').options,x=>x.cloneNode(true)));
  if(!meta.words[i]){
   menu.replaceChildren(new Option('Beeldovergang','edge'));
   for(const [j,z] of meta.sung.entries())if(z.shot===i)menu.append(new Option('Tekst · '+z.word+'   ('+tc(z.f)+')','l'+j))
  }
  menu.hidden=menu.options.length===1;
  if(part!=='edge'&&!captions)captionSwitch(true);
  $('wordChoice').value=mode;
  focusFrame();
  try{await handles(i);if(now===request){refresh();redraw()}}
  catch{if(now===request)toast('De extra beelden zijn niet geladen. Kies deze overgang opnieuw.')}
 }
 function open(){
  if(!ready||!initDone||rec||waiting)return;
  if(drawing)penMode(false);
  if(range){stopLoop();v.pause()}
  show='timing';view=true;render();$('timing').classList.add('on');$('showShots').classList.remove('on');
  const box=$('list');box.replaceChildren($('timingPanel').content.cloneNode(true));box.querySelectorAll('[data-i]').forEach(x=>x.innerHTML=glyph(x.dataset.i));
  for(let i=1;i<original.length;i++)$('cutChoice').append(new Option(pad(i+1)+'  ·  '+original[i][1],i));
  $('cutChoice').onchange=e=>jump(+e.target.value);
  $('wordChoice').onchange=e=>jump(selected,e.target.value);
  $('before').onclick=()=>jump(selected-1);$('after').onclick=()=>jump(selected+1);
  $('minus').onclick=()=>move(value()-1);$('plus').onclick=()=>move(value()+1);
  $('cutRange').oninput=e=>move(+e.target.value);
  const position=e=>{
   const rect=$('cutWave').getBoundingClientRect();
   const center=centerAt();
   move(center+32*((e.clientX-rect.left)/rect.width-.5))
  };
  $('cutWave').onpointerdown=e=>{
   if($('cutRange').disabled)return;
   $('cutWave').setPointerCapture(e.pointerId);position(e)
  };
  $('cutWave').onpointermove=e=>{if($('cutWave').hasPointerCapture(e.pointerId))position(e)};
  $('restore').onclick=()=>{
   const save=changes[keyOf()];delete changes[keyOf()];
   const [lo,hi]=permitted(selected,mode);
   if(value()<lo||value()>hi){changes[keyOf()]=save;return toast('Zet eerst de aangrenzende timing terug.')}
   persist();focusFrame()
  };
  $('restoreAll').onclick=()=>{if(confirm('Alle timingwijzigingen van deze montage terugzetten?')){changes={};persist();focusFrame()}};
  $('loop').onclick=()=>{
   if(looping){stopLoop();v.pause();return}
   begin();silence();looping=true;v.currentTime=loopStart();
   $('loop').innerHTML=glyph('pause')+'Herhaling stoppen';$('loop').classList.add('on');v.play().catch(stopLoop)
  };
  $('near').onclick=()=>jump(getScene());
  jump(first?original.findIndex(a=>a[1]==='Saartje op de berg'):getScene());
  box.scrollTop=0;
  if(innerWidth<=860)$('stage').scrollIntoView({block:'start'})
 }
 function close(){
  if(range&&show!=='scenes'){stopLoop();v.pause()}
  if(view){if(looping)v.pause();stopLoop();view=false;request++;$('timing').classList.remove('on')}
 }
 $('timing').onclick=open;
 return {setup,segment,syncButtons,changed,entries,restore,close,stopLoop,onSnapshot,redraw,enabled:()=>initDone,saved:()=>({...changes})}
})();

state();unlock(location.hash.slice(1));
