'use strict';
const $=id=>document.getElementById(id);
const $$=s=>Array.from(document.querySelectorAll(s));
const v=$('film'), sk=$('sketch'), ctx=sk.getContext('2d'), fps=24, end=1968, section=$('studio');
const glyph=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[k]+'</svg>';
$$('[data-i]').forEach(n=>n.innerHTML=glyph(n.dataset.i));
const make=(tag,cls,name)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(name!=null)a.textContent=name;return a};
const button=(cls,title,icon,click)=>{const b=make('button',cls);b.title=title;b.setAttribute('aria-label',title);if(icon)b.innerHTML=glyph(icon);b.onclick=click;return b};
const pad=n=>String(n).padStart(2,'0'), tc=f=>[Math.floor(f/1440),Math.floor(f/24)%60,Math.floor(f)%24].map(pad).join(':');
const limit=(n,max=end-1)=>Math.max(0,Math.min(n,max)), current=()=>limit(Math.floor(v.currentTime*24+.0001));
let ready=false, first=true, markers=[], show='notes', hideDone=false, at=null, blob=null, rec=null, waiting=false, pending=false, draftTime=0;
let line=null, strokes=[], drawing=false, colour='#ffce53', targetId=null, audioURLs=[], tmr, cuts=[[0,'De spot']], levels=[], poster='', media='', frames=new Image(), dragging=false, db=null;
const active=f=>cuts.reduce((p,c,i)=>c[0]<=f?i:p,0);
const scene=f=>cuts[active(f)][1];
function toast(text,ms=3800){$('toast').hidden=false;$('toast').textContent=text;clearTimeout(tmr);tmr=setTimeout(()=>$('toast').hidden=true,ms)}
const dirty=()=>!!($('note').value.trim()||strokes.length||blob);
function state(){
 $('save').disabled=!ready||!dirty()||!!rec||waiting||pending;
 $('record').disabled=!ready||!!rec||waiting||!!blob;
 $('record').hidden=!!rec||!!blob;
 $('record').querySelector('span').textContent=waiting?'Toegang vragen…':'Inspreken';
 $('voice').hidden=!rec;$('listen').hidden=!blob;
 $('cancel').hidden=!dirty()||!!rec||waiting;
 $('pen').disabled=!ready||waiting;
 $('export').disabled=(!markers.length&&!timing.changed())||pending||!!rec||waiting;
 $('note').disabled=!ready;$('input').disabled=!ready||!!rec||waiting;
 $('showShots').disabled=!ready;
 for(const id of ['toggle','back','next','vol','speed','expand','at'])$(id).disabled=!ready;
 if(!dirty()&&!rec&&!drawing&&!waiting)at=null;
 update();
}
async function openDB(){
 db=await new Promise((ok,no)=>{
  const req=indexedDB.open('saartje-review-v8',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('notes',{keyPath:'id'});
  req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error);
 });
 markers=await new Promise((ok,no)=>{
  const req=db.transaction('notes').objectStore('notes').getAll();
  req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error);
 });
}
async function store(m,del=false){
 try{
   if(!db)throw Error();
   await new Promise((ok,no)=>{const tx=db.transaction('notes','readwrite');tx.oncomplete=ok;tx.onabort=tx.onerror=no;
    const set=tx.objectStore('notes');if(del)set.delete(m.id);else set.put(m)});
 }catch{$('storage').textContent='Tijdelijk bewaard · exporteer vóór sluiten';toast('Opslag niet beschikbaar. Exporteer je feedback vóór je de pagina sluit.',6000)}
}
function locked(msg){
 $('load').hidden=true;$('locked').hidden=false;$('opening').hidden=false;
 if(msg)$('lockedmsg').textContent=msg
}
async function getBlock(file,key){
 const r=await fetch(file+'.bin',{credentials:'omit'});
 if(!r.ok)throw Error('laden');
 const b=await r.arrayBuffer();
 return crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12));
}
async function unlock(k){
 if(!k)return locked();
 $('locked').hidden=true;$('load').hidden=false;
 try{
  k=k.trim().split('#').pop();
  if(!/^[a-zA-Z0-9_-]{43}$/.test(k))throw Error();
  const key=await crypto.subtle.importKey('raw',Uint8Array.from(atob(k.replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0)),'AES-GCM',false,['decrypt']);
  const meta=JSON.parse(new TextDecoder().decode(await getBlock('overview',key)));
  cuts=meta.cuts;levels=meta.amp;await timing.setup(meta,key);
  poster='data:image/jpeg;base64,'+meta.poster;
  v.poster=poster;
  frames.onload=()=>{timeline();if(show==='scenes')render()};
  frames.src='data:image/jpeg;base64,'+meta.sheet;
  $('state').textContent='Video laden…';
  const data=await getBlock('montage',key);
  $('pass').value='';
  loadMovie(new Blob([data],{type:'video/mp4'}));
 }catch(e){locked(e.message==='laden'||e.name==='TypeError'?'De film kon niet laden. Probeer je kijklink opnieuw of open de lokale MP4.':'De kijkcode klopt niet. Gebruik de hele link of kies de MP4 van versie 8.')}
}
function loadMovie(file){
 if(media)URL.revokeObjectURL(media);
 media=URL.createObjectURL(file);
 v.onloadedmetadata=async()=>{
  if(Math.abs(v.duration-82)>.1){locked('Kies de volledige montage van 1 minuut en 22 seconden.');return}
  ready=true;$('opening').hidden=true;$('spec').textContent=v.videoWidth+' × '+v.videoHeight+'  ·  24 fps';
  $('bigplay').hidden=false;
  try{await openDB()}catch{$('storage').textContent='Tijdelijk bewaard · exporteer vóór sluiten'}
  paint();state();render();timeline();
 };
 v.onerror=()=>locked('Deze browser kan de video niet openen. Probeer de kijklink in Safari of Chrome.');
 v.src=media;
}
$('keyform').onsubmit=e=>{e.preventDefault();unlock($('pass').value)};
$('filepick').onclick=()=>$('localfilm').click();
$('localfilm').onchange=e=>{const f=e.target.files[0];if(f)loadMovie(f)};
function silence(except){$$('audio').forEach(x=>{if(x!==except)x.pause()})}
function begin(){
 if(first){first=false;v.removeAttribute('poster');$('bigplay').hidden=true;if(v.paused&&v.currentTime===0)v.currentTime=.002}
}
function toggle(){
 if(!ready||rec||waiting)return;
 if(!v.paused)return v.pause();
 if(drawing)penMode(false);
 begin();targetId=null;paint();silence();
 if(v.ended||v.currentTime>=v.duration-.01)v.currentTime=0;
 v.play().catch(()=>toast('Druk nog eens op afspelen.'));
}
function seek(f,keep=false){
 if(!ready||rec||waiting)return;
 timing.stopLoop();v.pause();begin();silence();
 if(!keep)targetId=null;
 if(drawing&&at!==Math.round(f))penMode(false);
 f=limit(Math.round(f));v.currentTime=(f+.14)/fps;
 paint();update();
}
function frameStep(d){seek(current()+d)}
function update(){
 const f=current(),index=active(f),t=at??f;
 $('tc').textContent=tc(v.ended?end:f);$('stamp').textContent=tc(t);
 $('target').textContent=scene(t);$('scene').textContent=pad(index+1)+'   ·   '+cuts[index][1];
 $('playhead').style.left=limit(v.currentTime/82*100,100)+'%';
 $('timeline').setAttribute('aria-valuenow',v.currentTime.toFixed(2));$('timeline').setAttribute('aria-valuetext',tc(f));
 if(show==='scenes')$$('.sceneRow').forEach((a,i)=>a.classList.toggle('active',i===index));
 else $$('article').forEach(a=>a.classList.toggle('active',a.dataset.id===targetId||Math.abs(Number(a.dataset.frame)-f)<3));
}
function loop(){update();if(!v.paused)requestAnimationFrame(loop)}
v.onplay=()=>{if(rec||waiting){v.pause();return}$('toggle').innerHTML=glyph('pause');$('toggle').setAttribute('aria-label','Pauzeren');paint();loop()};
v.onpause=()=>{$('toggle').innerHTML=glyph('play');$('toggle').setAttribute('aria-label','Afspelen');paint();update()};
v.onseeked=()=>{paint();update()};v.ontimeupdate=update;
v.onclick=$('toggle').onclick=$('bigplay').onclick=toggle;
$('back').onclick=()=>frameStep(-1);$('next').onclick=()=>frameStep(1);
$('vol').onclick=()=>{v.muted=!v.muted;$('vol').innerHTML=glyph(v.muted?'volume-x':'volume-2')};
$('speed').onclick=()=>{const s=[1,1.25,1.5,2,.5,.75];v.playbackRate=s[(s.indexOf(v.playbackRate)+1)%s.length];$('speed').textContent=String(v.playbackRate).replace('.',',')+'×'};
$('expand').onclick=async()=>{
 if(document.fullscreenElement)return document.exitFullscreen();
 if(section.classList.contains('large'))return section.classList.remove('large');
 try{await section.requestFullscreen()}catch{section.classList.add('large')}
};
document.onfullscreenchange=()=>$('expand').innerHTML=glyph(document.fullscreenElement?'minimize':'maximize');
const strip=$('timeline');
function canvas(c){
 const size=c.getBoundingClientRect();c.width=2*Math.ceil(size.width);c.height=2*Math.ceil(size.height);
 return [c.getContext('2d'),c.width,c.height]
}
function thumbnail(ct,i,x,y,w,h){if(frames.naturalWidth)ct.drawImage(frames,i%9*112,Math.floor(i/9)*112,112,112,x,y,w,h)}
function timeline(){
 $('scale').replaceChildren();const ticks=strip.clientWidth<540?[0,20,40,60,82]:[0,10,20,30,40,50,60,70,82];
 for(const t of ticks){const el=make('span','',tc(t*fps).slice(0,5));el.style.left=t/82*100+'%';$('scale').append(el)}
 let [c,w,h]=canvas($('frames'));
 const count=Math.max(1,Math.round(w/(h||1)));
 for(let j=0;j<count;j++){
  const i=Math.min(81,Math.floor((j+.5)/count*82)),x=Math.floor(w*j/count);
  thumbnail(c,i,x,0,Math.ceil(w*(j+1)/count)-x-1,h);
 }
 [c,w,h]=canvas($('wave'));
 c.fillStyle='#b9ac8e';
 for(let i=0;i<w;i+=5){const mag=levels[Math.floor(i/w*levels.length)]||2;const y=Math.min(h-1,mag*h/148);c.fillRect(i,(h-y)*.5,3,y)}
}
new ResizeObserver(timeline).observe(strip);
function hover(e){
 const r=strip.getBoundingClientRect(),x=limit(e.clientX-r.left,r.width),f=limit(Math.floor(x/r.width*end));
 $('hover').hidden=false;$('hover').style.left=Math.min(r.width-35,Math.max(x,35))+'px';$('hover').textContent=tc(f);
 if(dragging)seek(f)
}
strip.onpointerdown=e=>{if(e.target.closest('.pin'))return;dragging=true;strip.setPointerCapture(e.pointerId);hover(e)};
strip.onpointermove=hover;
strip.onpointerleave=()=>$('hover').hidden=true;
strip.onpointerup=strip.onpointercancel=()=>{dragging=false;$('hover').hidden=true};
function pin(){
 if(!ready)return;
 v.pause();begin();
 if(at==null)at=current();
 if(current()!==at&&!rec&&!waiting)seek(at);
 targetId=null;$('stamp').textContent=tc(at);paint()
}
function draw(context,paths){
 context.save();context.lineCap='round';context.lineJoin='round';context.lineWidth=7;
 context.shadowColor='#111b';context.shadowBlur=4;
 for(const stroke of paths){
  if(!stroke.pts.length)continue;
  context.strokeStyle=stroke.c;
  context.beginPath();context.moveTo(...stroke.pts[0]);
  for(const p of stroke.pts)context.lineTo(...p);
  if(stroke.pts.length===1)context.lineTo(stroke.pts[0][0]+1,stroke.pts[0][1]);
  context.stroke()
 }
 context.restore()
}
function paint(){
 ctx.clearRect(0,0,1080,1080);
 if(!v.paused)return;
 const m=markers.find(m=>m.id===targetId);
 if(m&&m.frame===current())draw(ctx,m.paths);
 if(at===current())draw(ctx,strokes)
}
function penMode(flag){
 if(flag)pin();drawing=flag;line=null;
 $('pen').classList.toggle('on',flag);sk.classList.toggle('draw',flag);$('penbar').hidden=!flag;
 if(flag&&window.innerWidth<861)$('stage').scrollIntoView({block:'start'});
 state()
}
$('pen').onclick=()=>penMode(!drawing);
$('drawdone').onclick=()=>penMode(false);
$('undo').onclick=()=>{strokes.pop();paint();state()};
function pick(){for(const b of $$('[data-color]')){b.style.background=b.dataset.color;b.classList.toggle('chosen',colour===b.dataset.color);b.onclick=()=>{colour=b.dataset.color;pick()}}}
pick();
function point(e){let r=sk.getBoundingClientRect();return [Math.round((e.clientX-r.left)/r.width*1080),Math.round((e.clientY-r.top)/r.height*1080)]}
sk.onpointerdown=e=>{if(!drawing)return;sk.setPointerCapture(e.pointerId);line={c:colour,pts:[point(e)]};strokes.push(line);paint();state()};
sk.onpointermove=e=>{if(!line)return;line.pts.push(point(e));paint()};
sk.onpointerup=sk.onpointercancel=()=>line=null;
$('note').onfocus=()=>{if(ready)v.pause()};
$('note').oninput=()=>{pin();state()};
$('at').onclick=()=>seek(at??current());
function clearAudio(){
 $('clip').pause();if($('clip').src)URL.revokeObjectURL($('clip').src);
 $('clip').removeAttribute('src');blob=null;draftTime=0
}
function reset(){
 $('note').value='';at=null;strokes=[];clearAudio();penMode(false);paint();state();
}
$('cancel').onclick=()=>{if(!dirty()||confirm('Dit concept wissen?'))reset()};
$('delclip').onclick=()=>{if(confirm('Deze opname uit het concept verwijderen?')){clearAudio();state()}};
function monitor(stream){
 const ac=new AudioContext(), analyzer=ac.createAnalyser();
 ac.resume().catch(()=>{});analyzer.fftSize=512;
 const wave=new Uint8Array(analyzer.fftSize);
 ac.createMediaStreamSource(stream).connect(analyzer);
 const pen=$('meter').getContext('2d');let history=Array(65).fill(0);
 function tick(){
  if(!rec)return;
  analyzer.getByteTimeDomainData(wave);
  let mag=0;for(let i=0;i<wave.length;i++)mag+=Math.abs(wave[i]-128);
  history.shift();history.push(Math.min(15,mag/wave.length*1.65));
  pen.clearRect(0,0,260,32);pen.fillStyle='#ff8278';
  history.forEach((v,i)=>pen.fillRect(4*i,15-v,2,2+v*2));
  requestAnimationFrame(tick)
 }
 tick();return ac
}
let selectedDevice='',deviceStream=null,deviceAC=null,attempt=0;
try{selectedDevice=localStorage.getItem('saartje-microfoon')||''}catch{}
const audioSettings=()=>({video:false,audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,...(selectedDevice?{deviceId:{exact:selectedDevice}}:{})}});
async function micInput(){
 try{return await navigator.mediaDevices.getUserMedia(audioSettings())}
 catch(e){
  if(!selectedDevice||!['NotFoundError','OverconstrainedError'].includes(e.name))throw e;
  selectedDevice='';try{localStorage.removeItem('saartje-microfoon')}catch{}
  toast('De gekozen microfoon is niet aangesloten. Je standaardmicrofoon wordt gebruikt.');
  return navigator.mediaDevices.getUserMedia(audioSettings())
 }
}
function stopTest(){
 attempt++;
 if(deviceStream)deviceStream.getTracks().forEach(t=>t.stop());
 if(deviceAC)deviceAC.close().catch(()=>{});
 deviceStream=null;deviceAC=null;$('level').style.width='0%';
}
async function testMic(){
 stopTest();
 const id=attempt;$('feedback').textContent='Verbinden…';
 try{
  const stream=await micInput();
  if(id!==attempt||!$('devices').open){stream.getTracks().forEach(t=>t.stop());return}
  deviceStream=stream;
  const devices=(await navigator.mediaDevices.enumerateDevices()).filter(x=>x.kind==='audioinput'&&x.deviceId&&x.deviceId!=='default');
  if(id!==attempt||!$('devices').open)return;
  $('source').replaceChildren(new Option('Standaardmicrofoon',''));
  devices.forEach((d,i)=>$('source').append(new Option(d.label||'Microfoon '+(i+1),d.deviceId)));
  $('source').value=selectedDevice;
  $('feedback').textContent='Zeg iets om je niveau te testen.';
  $('micmessage').textContent='Deze test bewaart geen geluid. Bij het sluiten gaat je microfoon uit.';
  deviceAC=new AudioContext();deviceAC.resume().catch(()=>{});
  const analyzer=deviceAC.createAnalyser();analyzer.fftSize=1024;
  deviceAC.createMediaStreamSource(stream).connect(analyzer);
  const bytes=new Uint8Array(analyzer.fftSize);let seen=false;
  function tick(){
   if(id!==attempt||!$('devices').open)return;
   analyzer.getByteTimeDomainData(bytes);
   let level=0;for(let v of bytes)level+=(v-128)**2;
   let vol=Math.sqrt(level/bytes.length);
   $('level').style.width=Math.min(100,vol*6)+'%';
   if(!seen&&vol>1.3){seen=true;$('feedback').textContent='Geluid ontvangen'}
   requestAnimationFrame(tick)
  }
  tick();
 }catch(e){stopTest();$('feedback').textContent='Geen microfoon beschikbaar';$('micmessage').textContent='Controleer je invoer en geef deze site en je browser toegang tot de microfoon. Sluit dit venster en probeer opnieuw.'}
}
$('input').onclick=()=>{if(rec||waiting||!ready)return;v.pause();silence();$('devices').showModal();testMic()};
$('source').onchange=()=>{selectedDevice=$('source').value;try{localStorage.setItem('saartje-microfoon',selectedDevice)}catch{}testMic()};
$('devices').onclose=stopTest;
$('okmic').onclick=$('closemic').onclick=()=>$('devices').close();
window.addEventListener('pagehide',stopTest);
async function record(){
 if(rec){finish();return}
 if(!ready||waiting||pending||$('devices').open)return;
 if(blob)return toast('Bewaar eerst je opname of verwijder die met het prullenbakje.');
 if(!window.MediaRecorder||!navigator.mediaDevices?.getUserMedia)return toast('Open je kijklink in Safari of Chrome met microfoontoegang.',5500);
 if(document.fullscreenElement)await document.exitFullscreen();
 section.classList.remove('large');
 pin();silence();waiting=true;state();
 let stream,ac,clock;
 const stop=()=>{clearInterval(clock);stream?.getTracks().forEach(t=>t.stop());ac?.close().catch(()=>{});rec=null;waiting=false};
 try{
  stream=await micInput();
  const m=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus','audio/webm'].find(t=>MediaRecorder.isTypeSupported(t));
  const recorder=new MediaRecorder(stream,m?{mimeType:m}:{});
  rec=recorder;const parts=[];let start=performance.now();
  recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
  recorder.onstop=()=>{
   draftTime=Math.round(performance.now()-start);stop();
   if(parts.length){
    blob=new Blob(parts,{type:recorder.mimeType||parts[0].type});
    $('clip').src=URL.createObjectURL(blob);
   }else toast('Ik heb geen geluid ontvangen. Controleer je microfoon en probeer opnieuw.');
   state()
  };
  recorder.onerror=()=>{stop();state();toast('Opname onderbroken. Controleer de microfoon.')};
  recorder.start();waiting=false;$('elapsed').textContent='0:00';
  clock=setInterval(()=>{let s=Math.floor((performance.now()-start)/1000);$('elapsed').textContent=Math.floor(s/60)+':'+pad(s%60)},250);
  state();try{ac=monitor(stream)}catch{}
  $('stop').focus({preventScroll:true});
  if(innerWidth<861)$('compose').scrollIntoView({block:'nearest'});
 }catch(e){
  stop();state();
  toast(e.name==='NotAllowedError'?'Microfoon geblokkeerd. Geef deze site toegang via de adresbalk en controleer de microfoonrechten van je browser in Systeeminstellingen.':e.name==='NotFoundError'?'Geen microfoon gevonden. Sluit een microfoon aan en probeer opnieuw.':'Je microfoon kon niet starten. Controleer de invoer en probeer opnieuw.',8000)
 }
}
function finish(){if(rec&&rec.state!=='inactive')rec.stop()}
$('record').onclick=record;$('stop').onclick=finish;
window.addEventListener('beforeunload',e=>{if(rec||dirty()||pending){e.preventDefault();e.returnValue=true}});
window.addEventListener('pagehide',finish);
document.addEventListener('play',e=>{if(e.target.tagName==='AUDIO'){v.pause();silence(e.target);if(rec)e.target.pause()}},true);
async function snapshot(m){
 if(!m.paths.length)return null;
 seek(m.frame);
 if(v.seeking)await new Promise(ok=>{v.addEventListener('seeked',ok,{once:true});setTimeout(ok,800)});
 const a=make('canvas');a.width=a.height=1080;const c=a.getContext('2d');timing.onSnapshot(c,m);draw(c,m.paths);
 return new Promise(ok=>a.toBlob(ok,'image/jpeg',.91))
}
async function save(){
 if($('save').disabled)return;
 pending=true;state();
 const m={id:crypto.randomUUID(),frame:at??current(),created:new Date().toISOString(),text:$('note').value.trim(),paths:strokes,voice:blob,ms:draftTime,done:false};
 try{
  m.thumb=await snapshot(m);
  await store(m);markers.push(m);show='notes';targetId=m.id;reset();render();
  $('list').querySelector('.active')?.scrollIntoView({block:'nearest'});
  $('note').blur();
 }catch{toast('Bewaren mislukt. Je concept staat er nog. Probeer opnieuw.')}
 finally{pending=false;state()}
}
$('save').onclick=save;
function visit(m){
 if(rec||waiting)return;
 show='notes';targetId=m.id;seek(m.frame,true);render();
 $('list').querySelector('.active')?.scrollIntoView({block:'nearest'});
 if(innerWidth<=860)$('stage').scrollIntoView({block:'start'})
}
function url(item){let u=URL.createObjectURL(item);audioURLs.push(u);return u}
function item(m,i){
 const row=make('article',m.done?'resolved':'');row.dataset.id=m.id;row.dataset.frame=m.frame;
 let top=make('div','row'),chip=button('stamp','Ga naar dit beeld','',()=>visit(m));
 chip.textContent=tc(m.frame);
 const del=button('i','Verwijderen','trash-2',async()=>{
   if(!confirm('Dit feedbackpunt met bijbehorende opnamen verwijderen?'))return;
   await store(m,true);markers=markers.filter(x=>x.id!==m.id);render();paint()
 });
 const done=button('i done',m.done?'Opnieuw openen':'Markeer als afgehandeld',m.done?'circle-check':'circle-dashed',async()=>{m.done=!m.done;await store(m);render()});
 top.append(chip,make('span','label',scene(m.frame)),make('div','grow'),done,del);row.append(top);
 if(m.text)row.append(make('p','',m.text));
 if(m.thumb){let thumb=button('thumb','Toon tekening op het beeld','',()=>visit(m));let img=make('img');img.src=url(m.thumb);img.alt='Beeld met tekening';thumb.append(img);row.append(thumb)}
 if(m.voice){
  const audio=make('audio');audio.src=url(m.voice);audio.controls=true;audio.preload='metadata';
  audio.setAttribute('aria-label','Opname bij '+tc(m.frame));
  audio.addEventListener('play',()=>{if(!rec&&current()!==m.frame){targetId=m.id;begin();v.currentTime=(m.frame+.14)/24}});
  const seconds=Math.max(1,Math.round(m.ms/1000)),tag=make('div','soundtime');tag.innerHTML=glyph('mic');tag.append(document.createTextNode(Math.floor(seconds/60)+':'+pad(seconds%60)));row.append(tag,audio)
 }
 return row
}
function render(){
 if(show!=='timing')timing.close();
 markers.sort((a,b)=>a.frame-b.frame||a.created.localeCompare(b.created));
 const list=$('list'),shown=markers.filter(x=>!hideDone||!x.done);
 const old=list.scrollTop;
 $('count').textContent=markers.length;$('total').textContent=cuts.length;
 const view=show==='notes';
 $('showNotes').classList.toggle('on',view);$('showShots').classList.toggle('on',show==='scenes');
 $('filter').hidden=!view;$('filter').classList.toggle('on',hideDone);
 $('filter').title=hideDone?'Alle feedback tonen':'Afgehandelde feedback verbergen';
 $('filter').setAttribute('aria-label',$('filter').title);
 list.replaceChildren();$('pins').replaceChildren();audioURLs.forEach(u=>URL.revokeObjectURL(u));audioURLs=[];
 for(const m of shown){
  const b=button('pin'+(m.done?' resolved':''),tc(m.frame)+' · '+(m.text||'Feedback'),'',()=>visit(m));
  b.style.left=m.frame/end*100+'%';$('pins').append(b)
 }
 if(show==='timing'){state();return}
 if(!view){
  if(timing.enabled()){
   const tools=make('div','pairs');
   for(const [name,first,last] of [['Badkamer',1174,1276],['Cabrio',1662,1800]]){
     const choice=button('btn','Herhaal Tako · '+name,'play',()=>timing.segment(first,last));
     choice.dataset.from=first;choice.append(document.createTextNode('Tako · '+name));tools.append(choice)
   }
   const menu=make('select','v8seek');
   menu.setAttribute('aria-label','Andere fragmenten herhalen');
   menu.append(new Option('Meer fragmenten herhalen…',''));
   for(const [title,start,until] of [['Bart in de intro',153,213],['Frank en de plas',393,466],['De koeien',591,656],['De duikbril en de salto',777,860],['Het blikje en opa Joop',856,984],['De explosie achter de auto',1535,1667],['Terug op het podium',1820,1918],['Laatste riff en slot',1854,1967]]){
    const it=new Option(tc(start).slice(0,5)+'   '+title,String(start));it.dataset.until=until;menu.append(it)
   }
   menu.onchange=()=>{
    if(!menu.value){timing.stopLoop();v.pause();return}
    timing.segment(Number(menu.value),Number(menu.selectedOptions[0].dataset.until))
   };
   tools.append(menu);list.append(tools);timing.syncButtons()
  }
  cuts.forEach(([f,name],i)=>{
    const b=button('sceneRow',name,'',()=>{seek(f);if(innerWidth<=860)$('stage').scrollIntoView({block:'start'})});
    const c=make('canvas');c.width=c.height=112;thumbnail(c.getContext('2d'),82+i,0,0,112,112);
    b.append(c,make('strong','',pad(i+1)+' · '+name),make('span','',tc(f)));list.append(b)
  })
 }else if(!shown.length){
  const empty=make('div','empty'),ic=make('i');ic.innerHTML=glyph('audio-lines');
  empty.append(ic,make('h2','',markers.length?'Alles afgehandeld':'Wat valt je op?'),make('p','',markers.length?'Gebruik het vinkje om alle feedback te zien.':'Pauzeer de clip en spreek je reactie in, schrijf een opmerking of teken op het beeld.'));
  list.append(empty)
 }else shown.forEach((m,i)=>list.append(item(m,i)));
 list.scrollTop=old;state()
}
$('showNotes').onclick=()=>{show='notes';render()};
$('showShots').onclick=()=>{show='scenes';render();$('list').querySelector('.active')?.scrollIntoView({block:'nearest'})};
$('filter').onclick=()=>{hideDone=!hideDone;render()};
async function download(){
 if(waiting||rec||pending||(!markers.length&&!timing.changed()))return;
 if(dirty()&&!confirm('Je hebt nog een concept. Alleen de bewaarde feedback exporteren?'))return;
 const files={},meta={project:'Saartje',version:8,fps:24,items:[],timing:timing.entries(),offsets:timing.saved()};
 const text=['Saartje · De hond uit Nuenen','Montage 08  /  24 fps  /  minuten:seconden:beeld',''];
 pending=true;state();
 try{
  for(const x of meta.timing)text.push('TIMING  '+x.shot+' · '+x.part+'  '+tc(x.from)+' → '+tc(x.to)+'  ('+(x.frames>0?'+':'')+x.frames+' beelden)');
  text.push('');
  for(const [i,m] of markers.entries()){
   const base=String(i+1).padStart(3,'0')+'_'+tc(m.frame).replaceAll(':','-');
   const {voice,thumb,...fields}=m;
   const obj={...fields,seconds:m.frame/24,time:tc(m.frame),shot:scene(m.frame)};
   text.push((m.done?'[x] ':'[ ] ')+tc(m.frame)+'   '+obj.shot);
   if(m.text)text.push(m.text);
   if(voice){
    obj.type=voice.type;obj.file='opnamen/'+base+(voice.type.includes('mp4')?'.m4a':voice.type.includes('ogg')?'.ogg':'.webm');
    files[obj.file]=new Uint8Array(await voice.arrayBuffer());text.push(obj.file)
   }
   if(thumb){
    obj.image='beelden/'+base+'.jpg';files[obj.image]=new Uint8Array(await thumb.arrayBuffer());text.push(obj.image)
   }
   text.push('');meta.items.push(obj)
  }
  files['feedback.json']=fflate.strToU8(JSON.stringify(meta,null,2));
  files['Feedback.txt']=fflate.strToU8(text.join('\n'));
  const u=URL.createObjectURL(new Blob([fflate.zipSync(files,{level:0})],{type:'application/zip'}));
  const link=make('a');link.download='Saartje-V8-feedback-'+new Date().toISOString().slice(0,10)+'.zip';link.href=u;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
  toast('Deel de gedownloade zip in de chat voor de volgende montage.')
 }catch{toast('Exporteren lukt niet. Je feedback is nog beschikbaar. Probeer opnieuw.')}
 finally{pending=false;state()}
}
$('export').onclick=download;
$('import').onclick=()=>$('inputzip').click();
$('inputzip').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 $('dialog').close();
 try{
  let size=0;
  if(file.size>300e6)throw Error();
  const files=fflate.unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:h=>{size+=h.originalSize;if(size>300e6)throw Error();return /^(feedback\.json|opnamen\/[\w-]+\.(m4a|ogg|webm)|beelden\/[\w-]+\.jpg)$/.test(h.name)}});
  const data=JSON.parse(fflate.strFromU8(files['feedback.json']));
  if(data.project!=='Saartje'||data.version!==8||!Array.isArray(data.items))throw Error();
  const add=[];
  for(const m of data.items){
   if(markers.some(x=>x.id===m.id)||add.some(x=>x.id===m.id))continue;
   if(!Number.isInteger(m.frame)||m.frame<0||m.frame>=1968||typeof m.id!=='string'||typeof m.text!=='string'||typeof m.created!=='string'||!Array.isArray(m.paths))throw Error();
   for(const p of m.paths)if(!/^#[a-fA-F0-9]{6}$/.test(p.c)||!Array.isArray(p.pts)||!p.pts.every(x=>Array.isArray(x)&&x.length===2&&x.every(Number.isFinite)))throw Error();
   if(m.file&&(!files[m.file]||!/^audio\/(mp4|ogg|webm)/.test(m.type)))throw Error();
   add.push({id:m.id,created:m.created,frame:m.frame,text:m.text,paths:m.paths,ms:Number(m.ms),done:!!m.done,thumb:m.image&&files[m.image]?new Blob([files[m.image]],{type:'image/jpeg'}):null,voice:m.file?new Blob([files[m.file]],{type:m.type}):null})
  }
  if(timing.enabled()&&data.timing?.length&&(!timing.changed()||confirm('Ook je huidige timing vervangen door de timing uit de zip?')))await timing.restore(data.offsets);
  for(const m of add){await store(m);markers.push(m)}
  show='notes';hideDone=false;render();toast(add.length+' nieuwe reacties geopend.')
 }catch{toast('Kies een ongewijzigd zipbestand uit deze montage.')}
 finally{e.target.value=''}
};
$('help').onclick=()=>{$('import').hidden=!ready;v.pause();$('dialog').showModal()};
$('close').onclick=()=>$('dialog').close();
document.addEventListener('keydown',e=>{
 if(!ready||$('dialog').open||$('devices').open||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
 const key=e.key.toLowerCase();
 if(key==='enter'&&!e.shiftKey&&e.target===$('note')){e.preventDefault();save();return}
 if(e.target.matches('input,textarea,select,audio'))return;
 if(key==='escape'){section.classList.remove('large');if(drawing)penMode(false);return}
 if(key==='enter'&&dirty()&&(e.target.tagName!=='BUTTON'||e.target===$('stop'))){save();return}
 if(![' ','arrowleft','arrowright','r','f','m','d','home','end'].includes(key))return;
 e.preventDefault();if(e.repeat&&!key.startsWith('arrow'))return;
 if(key===' ')toggle();
 if(key==='r')record();
 if(key==='f')$('expand').click();
 if(key==='d')$('pen').click();
 if(key==='m')$('vol').click();
 if(key==='arrowleft'||key==='arrowright')frameStep((key==='arrowleft'?-1:1)*(e.shiftKey?120:1));
 if(key==='home')seek(0);
 if(key==='end')seek(end-1)
});
window.onhashchange=()=>{if(!ready)unlock(location.hash.slice(1))};
