'use strict';
const byId=id=>document.getElementById(id);
const video=byId('film'),still=byId('back'),toggle=byId('toggle'),save=byId('save'),input=byId('name');
const buttons=Array.from(document.querySelectorAll('.pick button'));
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const cuts={
  gitaar:{lines:['Gitaarles','op rij 1.'],color:'#d2ff43',no:'01'},
  pit:{lines:['Vooraan','is plek.'],color:'#ff9973',no:'02'},
  samen:{lines:['Eindelijk','kan iedereen.'],color:'#ffd765',no:'03'}
};
let key='gitaar',frame=0;
function title(){return input.value.trim().toLocaleUpperCase('nl-NL')||'VOLUIT'}
input.addEventListener('input',()=>{
  byId('fest').textContent=title();
  byId('notice').textContent='';
});
input.addEventListener('focus',()=>input.select());
function update(){
  const t=video.ended?6:Math.min(6,video.currentTime||0);
  byId('clock').textContent='0:0'+Math.floor(t)+' / 0:06';
  byId('bar').style.transform='scaleX('+(t/6)+')';
}
function tick(){
  update();
  if(!video.paused&&!video.ended)frame=requestAnimationFrame(tick);
}
function display(playing){
  byId('symbol').setAttribute('d',playing?'M4 3H8V17H4ZM12 3H16V17H12Z':'M5 2L18 10 5 18Z');
  toggle.setAttribute('aria-label',playing?'Pauzeer teaser':'Speel teaser af');
  cancelAnimationFrame(frame);
  tick();
}
function play(){
  if(video.ended)video.currentTime=0;
  video.play().catch(e=>{
    if(e.name!=='AbortError'&&video.paused)display(false);
  });
}
video.addEventListener('playing',()=>{still.hidden=true;display(true)});
video.addEventListener('pause',()=>display(false));
video.addEventListener('ended',()=>{display(false);still.hidden=false});
video.addEventListener('error',()=>{
  still.hidden=false;
  byId('notice').textContent='De video kon niet laden. Je kunt wel een poster maken.';
});
toggle.addEventListener('click',()=>video.paused?play():video.pause());
buttons.forEach(btn=>btn.addEventListener('click',()=>{
  const selected=btn.dataset.key;
  if(key===selected){video.currentTime=0;play();return}
  video.pause();
  key=selected;
  const cut=cuts[key];
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  byId('notice').textContent='';
  byId('code').textContent='Live  /  '+cut.no;
  document.querySelectorAll('#strap span').forEach((el,i)=>el.textContent=cut.lines[i]);
  byId('strap').style.color=cut.color;
  byId('bar').style.background=cut.color;
  video.setAttribute('aria-label','Stille concertteaser voor '+btn.childNodes[1].textContent.toLowerCase().trim());
  still.hidden=false;
  still.src=key+'.jpg';
  video.poster=still.src;
  video.src=key+'.mp4';
  video.load();update();
  if(!motion.matches)play();
}));
document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause()});
if('IntersectionObserver' in window)new IntersectionObserver(items=>{if(!items[0].isIntersecting)video.pause()}).observe(video);
save.addEventListener('click',async()=>{
  save.disabled=true;
  const id=key,cut=cuts[id],name=title();
  video.pause();
  const c=document.createElement('canvas'),ctx=c.getContext('2d');
  c.width=1080;c.height=1080;
  try{
    if(still.hidden&&video.readyState>=2)ctx.drawImage(video,0,0,1080,1080);
    else{await still.decode();ctx.drawImage(still,0,0,1080,1080)}
    const g=ctx.createLinearGradient(0,0,0,1080);
    g.addColorStop(0,'rgba(0,0,0,.4)');g.addColorStop(.33,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.79)');
    ctx.fillStyle=g;ctx.fillRect(0,0,1080,1080);
    await document.fonts.ready;
    ctx.fillStyle='#fffef6';
    ctx.font='48px Anton, sans-serif';ctx.fillText(name,52,96,745);
    ctx.font='23px Plex, monospace';ctx.textAlign='right';ctx.fillText('LIVE  /  '+cut.no,1028,86);
    ctx.fillStyle=cut.color;
    ctx.textAlign='left';ctx.font='129px Anton, sans-serif';
    cut.lines.forEach((s,i)=>ctx.fillText(s.toLocaleUpperCase('nl-NL'),50,813+i*136,978));
    ctx.fillRect(53,996,975,3);
    ctx.font='19px Plex, monospace';ctx.fillText('CAMERA   /   BART SPERLING',53,1036);
    ctx.textAlign='right';ctx.fillText('BARTSPERLING.COM',1028,1036);
    const link=byId('download');
    link.href=c.toDataURL('image/png');link.download='Bart-Sperling-'+id+'.png';
    byId('result').src=link.href;
    byId('poster').showModal();
  }catch{byId('notice').textContent='De poster is nog niet klaar. Probeer het opnieuw zodra je beeld hebt.'}
  finally{save.disabled=false}
});

byId('close').addEventListener('click',()=>byId('poster').close());
byId('poster').addEventListener('click',e=>{
  if(e.target!==e.currentTarget)return;
  const r=e.currentTarget.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.currentTarget.close();
});
