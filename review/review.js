// The page a client sees: one video, notes at a moment in it. The link is /review/#<token>; what comes after # never reaches a web server's log.
// Bart opens it as #<token>.<key>: then he can tick off and remove. That key goes into this browser and out of the address, so copying the address is safe.
(() => {
const $ = i => document.getElementById(i), API = document.querySelector('meta[name=api]').content, video = $('video');
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private window */ } } };
const [token, given] = location.hash.slice(1).split('.');
if (given) { store.set('key ' + token, given); history.replaceState(null, '', '#' + token); }
addEventListener('hashchange', () => location.reload());
const edit = given || store.get('key ' + token) || '';
let own; try { own = JSON.parse(store.get('own ' + token)) || {}; } catch { own = {}; } // id -> the key to take that note back

let film = null, notes = [], shown = '', target = null, chosen = null; // chosen: the note he clicked, its drawing and selection are shown
/** What the next note is about, besides this moment: a selection and a drawing on one frame. */
let part = { in: null, out: null }, art = null, tool = null;
const ask = async (path, { method = 'GET', body, key = edit } = {}) => {
  const r = await fetch(`${API}/r/${encodeURIComponent(token)}${path}`, { method, headers: { ...(body && { 'content-type': 'application/json' }), ...(key && { 'x-key': key }) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(20000) });
  const data = await r.json(); if (!r.ok) throw Object.assign(new Error(data.error), { code: data.error }); return data;
};
const clock = t => { const s = Math.floor(t + 1e-3), h = Math.floor(s / 3600), two = n => String(n).padStart(2, '0'); return (h ? h + ':' + two(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + two(s % 60); };
/** The way Premiere writes it at this frame rate, counting every frame (non drop). */
const code = t => { const fps = Math.round(film.fps), f = Math.floor(t * film.fps + .01), two = n => String(n).padStart(2, '0'); return [Math.floor(f / fps / 3600), Math.floor(f / fps / 60) % 60, Math.floor(f / fps) % 60, f % fps].map(two).join(':'); };
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const picture = (id, d) => { const e = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); e.setAttribute('viewBox', '0 0 24 24'); e.setAttribute('class', 'i'); e.setAttribute('role', 'img'); e.setAttribute('aria-label', id); p.setAttribute('d', d); e.append(p); return e; };
const NS = 'http://www.w3.org/2000/svg';
const says = (text, stay) => { $('says').textContent = text; clearTimeout(says.t); if (!stay) says.t = setTimeout(() => { $('says').textContent = ''; }, 5000); };
const length = () => video.duration || film.duration || 0;
/** Where he is, also while the video is still jumping there. */
const here = () => target ?? video.currentTime;

function gone(text) { document.body.classList.remove('wait'); $('all').hidden = true; $('gone').textContent = text; $('gone').hidden = false; }

// ---------- video ----------
function tick() {
  const t = here(), d = length(); $('clock').textContent = clock(t); $('at').textContent = clock(moment()); $('past').style.transform = `scaleX(${d ? Math.min(1, t / d) : 0})`;
  $('line').setAttribute('aria-valuenow', Math.round(t)); $('line').setAttribute('aria-valuetext', clock(t));
  let on = chosen; if (on === null) for (const n of notes) if (n.at <= t + .05 && t < (n.until ?? n.at + 4)) on = n.id;
  if (tick.on !== on) { tick.on = on; for (const e of document.querySelectorAll('[data-id]')) e.classList.toggle('on', +e.dataset.id === on); }
  paint();
}
/** The moment of the next note. */
const moment = () => part.in ?? art?.at ?? here();
const jump = (t, note = null) => { chosen = note; target = Math.max(0, Math.min(length(), t)); video.currentTime = target; document.body.classList.add('begun'); tick(); };
const toggle = () => { document.body.classList.add('begun'); video.paused ? video.play().catch(() => {}) : video.pause(); };
video.addEventListener('seeked', () => { if (target !== null && Math.abs(video.currentTime - target) < .5) target = null; tick(); });
video.addEventListener('play', () => { target = null; chosen = null; pick(null); document.body.classList.add('playing', 'begun'); $('play').setAttribute('aria-label', 'Pauze'); const go = () => { tick(); if (!video.paused) requestAnimationFrame(go); }; go(); });
video.addEventListener('pause', () => { document.body.classList.remove('playing'); $('play').setAttribute('aria-label', 'Afspelen'); tick(); });
video.addEventListener('loadedmetadata', () => { $('art').setAttribute('viewBox', `0 0 ${video.videoWidth} ${video.videoHeight}`); $('total').textContent = '/ ' + clock(length()); $('line').setAttribute('aria-valuemax', Math.round(length())); document.body.classList.toggle('tall', video.videoHeight > video.videoWidth); marks(); tick(); });
video.addEventListener('error', () => { $('broken').hidden = false; $('big').hidden = true; });
$('big').onclick = $('play').onclick = video.onclick = toggle;
$('sound').onclick = () => { video.muted = !video.muted; document.body.classList.toggle('mute', video.muted); $('sound').setAttribute('aria-label', video.muted ? 'Geluid aan' : 'Geluid uit'); };
// an iPhone only knows full screen for the video itself
$('full').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else if ($('stage').requestFullscreen) $('stage').requestFullscreen().catch(() => {}); else video.webkitEnterFullscreen?.(); };
const line = $('line'), atX = x => { const r = line.getBoundingClientRect(); return (x - r.left) / r.width * length(); };
line.addEventListener('pointerdown', e => { if (e.button || e.target.closest('#marks button, .grab')) return; line.setPointerCapture(e.pointerId); line.held = true; jump(atX(e.clientX)); });
line.addEventListener('pointermove', e => { if (line.held) jump(atX(e.clientX)); });
for (const t of ['pointerup', 'pointercancel']) line.addEventListener(t, () => { line.held = false; });
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && tool) { e.preventDefault(); return undo(); }
  if (e.target.matches('input, textarea') || e.metaKey || e.ctrlKey || e.altKey || !film) return;
  if (e.target.closest('.grab') && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); const k = e.target.id === 'grabin' ? 'in' : 'out'; return move(k, part[k] + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 1 : 1 / film.fps)); }
  if (!film.owner && e.key.toLowerCase() === 'i') return setIn(); if (!film.owner && e.key.toLowerCase() === 'o') return setOut();
  if (e.key === 'Escape') { pick(null); chosen = null; tick(); }
  if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); toggle(); }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); video.pause(); jump(here() + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 5 : 1 / film.fps)); }
});

// ---------- a selection ----------
function parts() {
  const d = length(), { in: a, out: b } = part, left = t => t / d * 100 + '%';
  $('in').textContent = a === null ? 'In' : 'In ' + clock(a); $('out').textContent = b === null ? 'Uit' : 'Uit ' + clock(b); $('in').classList.toggle('on', a !== null); $('out').classList.toggle('on', b !== null); $('nopart').hidden = a === null;
  $('range').hidden = $('grabout').hidden = b === null; $('grabin').hidden = a === null;
  if (a !== null) { $('grabin').style.left = left(a); $('grabin').setAttribute('aria-valuetext', clock(a)); } if (b !== null) { $('range').style.left = left(a); $('range').style.width = (b - a) / d * 100 + '%'; $('grabout').style.left = left(b); $('grabout').setAttribute('aria-valuetext', clock(b)); }
  tick();
}
const setIn = () => { video.pause(); const t = here(); part = { in: t, out: part.out !== null && part.out > t + .04 ? part.out : null }; begun(); parts(); if (part.out === null) says('Spoel naar het eind van het stuk en kies Uit.'); };
const setOut = () => { video.pause(); const t = here(), a = part.in ?? 0; if (t <= a + .04) return says(part.in === null ? 'Spoel eerst naar het eind van het stuk.' : 'Het eind moet na het begin liggen. Spoel verder en kies dan Uit.'); part = { in: a, out: t }; begun(); parts(); };
/** Dragging a handle: the picture goes along, so he sees where it lands. */
const move = (k, t) => { const gap = .04, d = length(); t = k === 'in' ? Math.max(0, Math.min(t, (part.out ?? d) - gap)) : Math.min(d, Math.max(t, part.in + gap)); part = { ...part, [k]: t }; jump(t); parts(); };
$('in').onclick = setIn; $('out').onclick = setOut; $('nopart').onclick = () => { part = { in: null, out: null }; parts(); };
for (const [id, k] of [['grabin', 'in'], ['grabout', 'out']]) { const g = $(id);
  g.addEventListener('pointerdown', e => { if (e.button) return; e.stopPropagation(); g.setPointerCapture(e.pointerId); g.held = true; video.pause(); });
  g.addEventListener('pointermove', e => { if (g.held) move(k, atX(e.clientX)); }); for (const t of ['pointerup', 'pointercancel']) g.addEventListener(t, () => { g.held = false; }); }

// ---------- drawing ----------
const begun = () => document.body.classList.add('begun');
/** One line or arrow, first a dark edge and then the colour, so it can be seen on every picture. */
function shape({ k, p }, W, H) {
  const at = i => [p[i] * W, p[i + 1] * H]; if (k === 'arrow') {
    const [x, y] = at(0), [X, Y] = at(2), len = Math.hypot(X - x, Y - y) || 1, u = (X - x) / len, v = (Y - y) / len, h = Math.min(len * .45, Math.max(W, H) * .03);
    return `M${x} ${y}L${X} ${Y}M${X - h * (u + v * .62)} ${Y - h * (v - u * .62)}L${X} ${Y}L${X - h * (u - v * .62)} ${Y - h * (v + u * .62)}`; }
  let d = `M${at(0).join(' ')}`; for (let i = 2; i < p.length - 2; i += 2) { const [x, y] = at(i), [X, Y] = at(i + 2); d += `Q${x} ${y} ${(x + X) / 2} ${(y + Y) / 2}`; } return d + `L${at(p.length - 2).join(' ')}`;
}
function paint() {
  const t = here(), near = a => a && video.paused && Math.abs(a.at - t) < .6 / film.fps, note = chosen !== null && notes.find(n => n.id === chosen)?.art, now = near(art) ? art : near(note) ? note : null, is = now ? JSON.stringify(now.s) : '', W = video.videoWidth, H = video.videoHeight;
  if (paint.is === is || !W) return; paint.is = is;
  $('art').replaceChildren(...['edge', 'ink'].map((c, i) => { const g = document.createElementNS(NS, 'g'); g.setAttribute('class', c); g.setAttribute('stroke-width', Math.max(W, H) * (i ? .0055 : .0095)); for (const s of now?.s || []) { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', shape(s, W, H)); g.append(e); } return g; }));
}
function pick(what) {
  tool = tool === what ? null : what; document.body.classList.toggle('draws', !!tool); $('drawing').hidden = !tool; $('cut').hidden = !!tool; for (const k of ['arrow', 'pen']) $(k).setAttribute('aria-pressed', tool === k);
  if (tool) { if (!video.videoWidth) { pick(null); return says('Wacht even tot de video geladen is.'); } video.pause(); begun(); if (art) jump(art.at); }
  lines();
}
function lines() { $('undo').disabled = !art; for (const k of ['arrow', 'pen']) $(k).classList.toggle('on', !!art?.s.some(s => s.k === k)); if (film) tick(); }
const undo = () => { if (!art) return; art = art.s.length > 1 ? { ...art, s: art.s.slice(0, -1) } : null; lines(); };
$('arrow').onclick = () => pick('arrow'); $('pen').onclick = () => pick('pen'); $('undo').onclick = undo; $('ready').onclick = () => pick(null);
const board = $('art'); let line1 = null;
/** From the screen to 0..1 across the picture itself, without the black bars around it. */
const spot = e => { const m = board.getScreenCTM(), one = (v, max) => Math.round(Math.min(1, Math.max(0, v / max)) * 1e4) / 1e4; return [one((e.clientX - m.e) / m.a, video.videoWidth), one((e.clientY - m.f) / m.d, video.videoHeight)]; };
const count = () => art ? art.s.reduce((n, s) => n + s.p.length, 0) : 0;
board.addEventListener('pointerdown', e => {
  if (!tool || e.button || line1) return; e.preventDefault(); if (art?.s.length >= 60 || count() > 3900) return says('Er staat genoeg op dit beeld.');
  board.setPointerCapture(e.pointerId); const [x, y] = spot(e); line1 = { id: e.pointerId, x: e.clientX, y: e.clientY, s: { k: tool, p: [x, y, x, y] } }; art = { at: art?.at ?? Math.round(here() * 1e4) / 1e4, s: [...(art?.s || []), line1.s] }; paint.is = null; tick();
});
board.addEventListener('pointermove', e => {
  if (e.pointerId !== line1?.id) return; const { p, k } = line1.s;
  if (k === 'arrow') [p[2], p[3]] = spot(e); else for (const c of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const [x, y] = spot(c), n = p.length; if (Math.hypot(x - p[n - 2], y - p[n - 1]) > .004 && count() < 3990) p.push(x, y); }
  paint();
});
for (const t of ['pointerup', 'pointercancel']) board.addEventListener(t, e => {
  if (e.pointerId !== line1?.id) return; const { s, x, y } = line1, p = s.p; line1 = null;
  // a tap with the arrow: an arrow that points at that spot, coming from the side where there is room
  if (Math.hypot(e.clientX - x, e.clientY - y) < 8 && s.k === 'arrow') { const [X, Y] = p, W = video.videoWidth, H = video.videoHeight, l = Math.max(W, H) * .09; s.p = [X + (X * W > l ? -l : l) / W, Y + (Y * H > l ? -l : l) / H, X, Y].map(v => Math.min(1, Math.max(0, v))); }
  if (s.k === 'pen' && p.length === 4) p[2] = Math.min(1, p[0] + .002); // a dot
  paint.is = null; lines();
});

// ---------- notes ----------
function marks() {
  const d = length(); if (!d) return;
  $('marks').replaceChildren(...notes.filter(n => n.until !== null).map(n => { const i = make('i', n.done ? 'done' : ''); i.dataset.id = n.id; i.style.left = n.at / d * 100 + '%'; i.style.width = Math.min(100 - n.at / d * 100, (n.until - n.at) / d * 100) + '%'; return i; }), ...notes.map(n => { const b = make('button', n.done ? 'done' : ''); b.dataset.id = n.id; b.style.left = Math.min(100, n.at / d * 100) + '%'; b.title = n.text ? `${n.name}: ${n.text.slice(0, 80)}` : n.name; b.setAttribute('aria-label', `Feedback op ${clock(n.at)}`); b.onclick = () => show(n, true); return b; }));
}
function show(n, scroll) { video.pause(); pick(null); jump(n.art?.at ?? n.at, n.id); if (scroll) $('notes').querySelector(`[data-id="${n.id}"]`)?.scrollIntoView({ block: 'nearest' }); }
const when = (n, how) => n.until === null ? how(n.at) : `${how(n.at)} - ${how(n.until)}`;
function draw(force) {
  const now = JSON.stringify(notes); if (now === shown && !force) return; shown = now; tick.on = undefined;
  const todo = notes.filter(n => !n.done).length; $('count').textContent = !notes.length ? '' : film.owner && todo !== notes.length ? `${todo} van ${notes.length} open` : notes.length;
  $('copy').hidden = !film.owner || !notes.length;
  $('notes').replaceChildren(...notes.map(n => {
    const li = make('li', n.done ? 'done' : ''), who = make('div', 'who'), t = make('b', '', when(n, clock)); if (n.art) t.append(picture('met tekening', 'm5 19 1-4L16 5l3 3L9 18z')); li.dataset.id = n.id; li.tabIndex = 0;
    li.onclick = e => { if (!e.target.closest('button')) show(n); }; li.onkeydown = e => { if (e.key === 'Enter' && e.target === li) show(n); };
    who.append(t, make('span', '', n.name));
    if (film.owner) { const b = make('button', '', n.done ? 'Toch niet' : 'Afvinken'); b.onclick = () => change(b, async () => { await ask('/notes/' + n.id, { method: 'PATCH', body: { done: !n.done } }); n.done = !n.done; }); who.append(b); }
    else if (own[n.id]) { const b = make('button', '', 'Verwijderen'); b.onclick = () => change(b, async () => { await ask('/notes/' + n.id, { method: 'DELETE', key: own[n.id] }); notes = notes.filter(x => x !== n); }); who.append(b); }
    li.append(who); if (n.text) li.append(make('p', '', n.text)); return li;
  }), ...(notes.length ? [] : [make('li', 'none', film.owner ? 'Nog geen feedback.' : 'Zet de video stil waar je iets ziet en typ wat je anders wilt.')]));
  marks(); tick();
}
async function change(button, job) { button.disabled = true; try { await job(); } catch { says('Dat lukte niet. Probeer het nog eens.'); } draw(true); }
$('copy').onclick = async () => {
  const text = `${film.title}\n\n` + notes.filter(n => !n.done).map(n => `${when(n, code)}  ${n.name}: ${[n.text, n.art && `(tekening op ${code(n.art.at)})`].filter(Boolean).join(' ')}`).join('\n');
  try { await navigator.clipboard.writeText(text); says('Gekopieerd, met tijdcodes.'); } catch { says('Kopiëren lukte niet.'); }
};

// ---------- writing ----------
const input = $('text'), draft = 'draft ' + token;
$('name').value = store.get('name') || ''; input.value = store.get(draft) || '';
input.onfocus = () => { video.pause(); begun(); };
input.oninput = () => { if (!video.paused) video.pause(); store.set(draft, input.value); };
input.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); $('write').requestSubmit(); } };
$('write').onsubmit = async e => {
  e.preventDefault(); const text = input.value.trim(), name = $('name').value.trim();
  if (!text && !art) { says('Typ eerst je feedback.'); return input.focus(); }
  if (!name) { $('name').hidden = false; says('Vul nog even je naam in.'); return $('name').focus(); }
  if ($('post').disabled) return; $('post').disabled = true; pick(null); const three = v => Math.round(v * 1000) / 1000, at = three(moment());
  try {
    const { own: mine, ...n } = await ask('/notes', { method: 'POST', body: { at, until: part.out === null ? null : Math.max(at, three(part.out)), art, name, text } });
    own[n.id] = mine; store.set('own ' + token, JSON.stringify(own)); store.set('name', name); $('name').hidden = true;
    notes = [...notes.filter(x => x.id !== n.id), n].sort((a, b) => a.at - b.at || a.id - b.id); input.value = ''; store.set(draft, ''); part = { in: null, out: null }; art = null; chosen = n.id; lines(); parts(); draw();
    says('Geplaatst. Bart ziet het.'); $('notes').querySelector(`[data-id="${n.id}"]`)?.scrollIntoView({ block: 'nearest' });
  } catch (e) { says(e.code === 'many' ? 'Er staan al te veel notities bij deze video.' : e.code === 'missing' ? 'Deze review is gestopt.' : 'Plaatsen lukte niet. Je tekst staat er nog, probeer het nog eens.', true); }
  $('post').disabled = false;
};

// ---------- start ----------
const LOST = 'Deze link werkt niet meer. Vraag Bart om een nieuwe.';
async function load() { film = await ask(''); notes = film.notes; draw(); }
(async () => {
  if (!token) return gone(LOST);
  try { await load(); } catch (e) { return gone(e.code === 'missing' ? LOST : e.code === 'pause' ? 'Er is vandaag heel veel gekeken. Morgen doet deze link het weer.' : 'De video is nu niet te laden. Ververs de pagina, of probeer het later nog eens.'); }
  if (film.owner) $('write').hidden = true;
  $('title').textContent = film.title; document.title = film.title + ' | Bart Sperling'; $('total').textContent = '/ ' + clock(film.duration);
  video.src = `${API}/r/${encodeURIComponent(token)}/video#t=0.001`; /* or an iPhone shows nothing until it plays */ document.body.classList.remove('wait');
  setInterval(() => { if (!document.hidden) load().catch(() => {}); }, 30e3); // what somebody else wrote meanwhile
})();
})();
