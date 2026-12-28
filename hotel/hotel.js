'use strict';
const get = id => document.getElementById(id);
const naam = get('naam'), pas = get('pas'), ga = get('ga'), melding = get('melding');
const repo = 'bartsperling/bartsperling.github.io';
const branch = 'hotel-verbinding';
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const utf = new TextEncoder();
get('toon').onclick = () => {
  const show = pas.type === 'password';
  pas.type = show ? 'text' : 'password';
  get('toon').textContent = show ? 'Verberg' : 'Toon';
  get('toon').setAttribute('aria-pressed',String(show));
};

async function route() {
  // The host changes on each start. Only a sealed envelope is stored on GitHub.
  const file = '/receptie.bin';
  const api = 'https://api.github.com/repos/'+repo+'/git/';
  const raw = 'https://raw.githubusercontent.com/'+repo+'/'+branch+file+'?t='+Date.now();
  const options = () => ({cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)});
  // Use the raw bytes. The GitHub contents endpoint may transcode binary data as text.
  for (const url of [raw,api+'trees/'+branch]) {
    try {
      const response = await fetch(url,options());
      if (!response.ok) continue;
      let data;
      if (url===raw) {
        data = new Uint8Array(await response.arrayBuffer());
      } else {
        const entry = (await response.json()).tree.find(e=>e.path===file.slice(1) && e.type==='blob');
        if (!entry || !/^[0-9a-f]{40}$/.test(entry.sha)) continue;
        const blob = await fetch(api+'blobs/'+entry.sha,options());
        if (!blob.ok) continue;
        data = bytes((await blob.json()).content);
        if(data.length!==entry.size) continue;
      }
      if (data.length>60 && data.length<1200) return data;
    } catch {}
  }
  throw Error('Het hotel is nog niet bereikbaar. Vraag Bart of het open is en probeer het straks opnieuw.');
}
async function unlock(data) {
  try {
    const entry = naam.value.trim().toLowerCase()+'\0'+pas.value.trim();
    const material = await crypto.subtle.importKey('raw',utf.encode(entry),'PBKDF2',false,['deriveKey']);
    const key = await crypto.subtle.deriveKey({name:'PBKDF2',salt:data.slice(0,16),iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['decrypt']);
    const plain = await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(16,28)},key,data.slice(28));
    const info = JSON.parse(new TextDecoder().decode(plain));
    if (!/^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/.test(info.host) || !/^[\w-]{43}$/.test(info.pass)) throw Error();
    return info;
  } catch {
    throw Error('De spelersnaam of het wachtwoord klopt niet. Probeer het nog eens.');
  }
}
get('login').onsubmit = async e => {
  e.preventDefault();
  if (ga.disabled) return;
  ga.disabled = true;
  melding.className = '';
  melding.textContent = 'Je kamersleutel wordt gecontroleerd…';
  try {
    const info = await unlock(await route());
    let ok = false;
    try {
      const res = await fetch(info.host+'/open',{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(9500)});
      ok = res.ok && (await res.text())===info.check;
    } catch {}
    if (!ok) throw Error('Het hotel is nu dicht. Vraag Bart om het hotel te starten en probeer het zo nog eens.');
    // Use a per-run pass. The player's password stays in this browser.
    const form = document.createElement('form');
    form.action = info.host+'/in';
    form.method = 'post';
    const field = document.createElement('input');
    field.type='hidden'; field.name='pas'; field.value=info.pass;
    form.append(field); document.body.append(form);
    melding.textContent = 'Ingecheckt! Het hotel gaat open…';
    pas.value = '';
    form.submit();
    form.remove();
    setTimeout(()=>{ga.disabled=false},4000);
  } catch (err) {
    melding.textContent=err.message;
    melding.className='fout';
    ga.disabled=false;
  }
};
if (window.top === window && window.isSecureContext && crypto.subtle) {
  ga.disabled=false;
  window.addEventListener('pageshow',()=>{
    ga.disabled=false;
    melding.className='';
    melding.textContent='Speel op je computer in Chrome of Edge.';
  });
}
else melding.textContent='Open de beveiligde hotelpagina rechtstreeks in je browser.';
