// Frietchinees Legacy — meekijken (versie 2)
// De maker (Bart) kan vanaf zijn eigen pagina (bartsperling.com/frietkeuken/) live meekijken en helpen.
//  - Alleen als de speler het goed vindt: bij de eerste start komt er een korte vraag, en in Opties kan het uit.
//  - Het spel zoekt elke paar tellen of de makerpagina openstaat. Zo niet, dan gebeurt er niets.
//  - Staat ze open, dan gaat er een paar keer per seconde een klein statusbericht heen (wie, waar, HP, goud).
//  - Pas als de maker jouw spel aanklikt, gaat er ook beeld (en geluid) heen. Dan staat er LIVE in de hoek.
//  - Van de maker kunnen cadeautjes (FL.Extras.gift) en korte berichten komen.
// Verbinding: PeerJS (meegeleverd in js/lib), via dezelfde gratis koppelserver als samen spelen.
(function (FL) {
  'use strict';

  const PEERJS = 'js/lib/peerjs.min.js';
  const MAKER = 'frietlegacy-maker-bs7k2q';  // vaste naam van de makerpagina; moet gelijk zijn aan die in /frietkeuken/
  const FPS = 20;
  const ZOEK = 15000;                        // zo vaak kijken of de makerpagina openstaat (ms)

  const K = {
    state: 'uit',                            // uit | laden | zoekt | live | fout
    peer: null,
    conn: null,
    stream: null,
    cap: null,
    capCtx: null,
    call: null,
    lastCap: 0,
    lastStat: 0,
    lastSent: '',
    timer: null,
    msgs: [],
    badge: null
  };

  const S = () => FL.Settings || {};
  const save = () => { if (FL.UI && FL.UI.applySettings) FL.UI.applySettings(); else if (FL.Save) FL.Save.saveSettings(S()); };
  const naam = () => String(S().kijkNaam || '').trim().slice(0, 14);

  function loadPeerJS(cb) {
    if (window.Peer) return cb(true);
    const sc = document.createElement('script');
    sc.src = PEERJS;
    sc.onload = () => cb(!!window.Peer);
    sc.onerror = () => { sc.remove(); cb(false); };
    document.head.appendChild(sc);
  }

  // ---------- aan / uit ----------
  K.init = function () {
    K.badge = document.createElement('div');
    K.badge.id = 'kijkLive';
    K.badge.textContent = 'LIVE: de maker kijkt mee';
    K.badge.className = 'hidden';
    document.body.appendChild(K.badge);
    if (/[?&]test\b/.test(location.search)) return;           // de integratietest niet storen
    // tabblad dicht of weg: meteen afmelden bij de maker
    window.addEventListener('pagehide', () => { if (K.conn && K.conn.open) { send({ t: 'weg' }); try { K.peer.destroy(); } catch (e) { /* */ } } });
    if (S().meekijken === undefined) K.showIntro();
    else if (S().meekijken) start();
  };

  K.setEnabled = function (on) {
    S().meekijken = !!on;
    save();
    if (on) start(); else stop();
  };

  function start() {
    if (K.state !== 'uit' && K.state !== 'fout') return;
    K.state = 'laden';
    loadPeerJS((ok) => {
      if (K.state !== 'laden') return;
      if (!ok) { K.state = 'fout'; return; }
      openPeer();
    });
  }

  function openPeer() {
    const peer = K.peer = new window.Peer('frietlegacy-speler-' + Math.random().toString(36).slice(2, 12), { debug: 0 });
    peer.on('open', () => { if (K.peer === peer) { K.state = 'zoekt'; zoek(); } });
    peer.on('disconnected', () => {
      if (K.peer === peer && !peer.destroyed) setTimeout(() => { try { if (K.peer === peer) peer.reconnect(); } catch (e) { /* */ } }, 4000);
    });
    peer.on('error', (e) => {
      if (K.peer !== peer) return;
      const type = (e && e.type) || '';
      if (type === 'peer-unavailable') return later();       // makerpagina staat niet open: gewoon later nog eens
      if (type === 'network' || type === 'server-error' || type === 'socket-error' || type === 'socket-closed') return later();
      // iets ernstigers (browser kan geen WebRTC, ...): stil opgeven tot de volgende keer dat het spel start
      K.state = 'fout';
      try { peer.destroy(); } catch (e2) { /* */ }
      K.peer = null;
    });
  }

  function stop() {
    clearTimeout(K.timer);
    K.timer = null;
    stopStream();
    const peer = K.peer, conn = K.conn;
    K.peer = null;
    K.conn = null;
    K.state = 'uit';
    try { if (conn && conn.open) conn.send({ t: 'weg' }); } catch (e) { /* */ }
    setTimeout(() => { try { if (peer) peer.destroy(); } catch (e) { /* */ } }, 300);
  }

  function later() {
    if (K.state === 'uit' || K.state === 'fout') return;
    K.state = 'zoekt';
    clearTimeout(K.timer);
    K.timer = setTimeout(zoek, ZOEK);
  }

  // ---------- de makerpagina zoeken ----------
  function zoek() {
    const peer = K.peer;
    if (!peer || peer.destroyed || K.state !== 'zoekt') return;
    if (peer.disconnected) return later();
    if (document.hidden) return later();                     // tabblad op de achtergrond: niet zoeken
    let conn;
    try {
      conn = peer.connect(MAKER, { reliable: true, metadata: { naam: naam(), v: FL.VERSION } });
    } catch (e) { return later(); }
    K.conn = conn;
    const timeout = setTimeout(() => { if (K.conn === conn && !conn.open) { try { conn.close(); } catch (e) { /* */ } K.conn = null; later(); } }, 12000);
    conn.on('open', () => {
      clearTimeout(timeout);
      if (K.conn !== conn) return;
      K.state = 'live';
      K.lastSent = '';
      send({ t: 'hallo', naam: naam(), v: FL.VERSION, scherm: innerWidth + 'x' + innerHeight, pad: !!(FL.Input && FL.Input.padMode && FL.Input.padMode()) });
      status(true);
      // hartslag (loopt ook door als het tabblad op de achtergrond staat), zodat de makerpagina weet dat je er nog bent
      clearInterval(K.hart);
      K.hart = setInterval(() => { if (K.conn === conn && conn.open) status(true); else clearInterval(K.hart); }, 3000);
    });
    conn.on('data', onData);
    const dicht = () => {
      clearTimeout(timeout);
      if (K.conn !== conn) return;
      K.conn = null;
      stopStream();
      later();
    };
    conn.on('close', dicht);
    conn.on('error', dicht);
  }

  function send(o) {
    const c = K.conn;
    if (c && c.open) { try { c.send(o); } catch (e) { /* */ } }
  }

  // ---------- wat de maker stuurt ----------
  function onData(d) {
    if (!d || typeof d !== 'object') return;
    if (d.t === 'kijk') {
      if (d.aan) startStream(); else stopStream();
    } else if (d.t === 'cadeau') {
      const r = FL.Extras && FL.Extras.gift ? FL.Extras.gift(String(d.kind || '')) : { ok: false, tekst: 'kan nu niet' };
      send({ t: 'cadeau-ok', kind: d.kind, ok: !!r.ok, tekst: r.tekst || '' });
      status(true);
    } else if (d.t === 'bericht') {
      const txt = schoon(d.tekst);
      if (txt) { K.msgs.push(txt); send({ t: 'bericht-ok' }); }
    } else if (d.t === 'ping') {
      send({ t: 'pong', id: d.id });
    }
  }

  // het pixelfont kent geen emoji en vreemde tekens
  function schoon(s) {
    return String(s || '').replace(/[^\p{L}\p{N} .,!?'"():;\-+/&€%#@*]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 64);
  }

  // ---------- status ----------
  function status(force) {
    const G = FL.Game;
    const st = G.state || {};
    const o = { t: 'stat', s: G.stateName || '', fps: Math.round(G.fps || 0), live: !!K.stream };
    if (st.heir) {
      o.erf = st.heir.name || '';
      try { o.klasse = FL.Heirs.className(st.heir); } catch (e) { o.klasse = ''; }
    }
    if (st.player && st.player.stats) {
      const p = st.player;
      o.hp = Math.max(0, Math.round(p.hp)); o.maxHP = Math.round(p.stats.maxHP);
      o.mp = Math.max(0, Math.round(p.mp)); o.maxMP = Math.round(p.stats.maxMP);
      o.dood = !!p.dead;
    }
    if (typeof st.gold === 'number') o.goud = Math.round(st.gold);
    if (typeof st.kills === 'number') o.kills = st.kills;
    if (typeof st.time === 'number' && G.stateName === 'CASTLE_RUN') o.tijd = Math.floor(st.time);
    if (st.room && st.room.biome) o.gebied = st.room.biome.name || '';
    else if (G.stateName === 'MANOR_HUB') o.gebied = 'Het voorhof';
    if (st.roomsSeen) o.kamers = st.roomsSeen;
    if (st.boss && st.boss.name) o.baas = st.boss.name;
    if (FL.Coop) o.spelers = FL.Coop.count();
    if (st.pause) o.pauze = true;
    if (document.hidden) o.weg = true;
    if (FL.Input && FL.Input.padMode) o.pad = !!FL.Input.padMode();
    // De tijd telt elke seconde door; de rest alleen versturen als er echt iets veranderd is.
    const key = JSON.stringify(o);
    if (!force && key === K.lastSent) return;
    K.lastSent = key;
    send(o);
  }

  // ---------- beeld ----------
  function startStream() {
    if (K.stream || !K.peer || !K.conn) return;
    K.cap = document.createElement('canvas');
    K.cap.width = 960;
    K.cap.height = 540;
    K.capCtx = K.cap.getContext('2d');
    K.capCtx.imageSmoothingEnabled = false;
    if (!K.cap.captureStream) { send({ t: 'kijk-fout', tekst: 'Deze browser kan geen beeld delen.' }); return; }
    K.stream = K.cap.captureStream(FPS);
    try { K.stream.getVideoTracks()[0].contentHint = 'detail'; } catch (e) { /* */ }
    try {
      const t = FL.Audio.captureTrack && FL.Audio.captureTrack();
      if (t) K.stream.addTrack(t.clone ? t.clone() : t);
    } catch (e) { /* dan zonder geluid */ }
    grab();
    try {
      K.call = K.peer.call(MAKER, K.stream, { metadata: { kijk: true } });
      if (K.call) K.call.on('close', () => { if (K.call) stopStream(); });
    } catch (e) { stopStream(); return; }
    if (K.badge) K.badge.className = '';
    status(true);
  }

  function stopStream() {
    const call = K.call;
    K.call = null;
    if (call) { try { call.close(); } catch (e) { /* */ } }
    if (K.stream) {
      K.stream.getTracks().forEach((t) => { try { t.stop(); } catch (e) { /* */ } });
      K.stream = null;
    }
    if (K.badge) K.badge.className = 'hidden';
  }

  function grab() {
    const c = K.capCtx;
    if (!c) return;
    c.drawImage(document.getElementById('fx'), 0, 0, 960, 540);
    c.drawImage(document.getElementById('ui'), 0, 0, 960, 540);
  }

  // Na elke render (vanuit de GameManager).
  K.frame = function (G) {
    const now = performance.now();
    if (K.stream && now - K.lastCap >= 1000 / FPS - 2) { K.lastCap = now; grab(); }
    if (K.conn && K.conn.open && now - K.lastStat > 500) { K.lastStat = now; status(false); }
    // berichten pas laten zien als er een scherm is dat banners kan tonen (kasteel of voorhof)
    if (K.msgs.length && G.state && G.state.showBanner && !G.fade && !(G.state.banner && G.state.banner.t < G.state.banner.dur)) {
      G.state.showBanner('BERICHT VAN DE MAKER', K.msgs.shift(), '#ff6ad8', 5);
      if (FL.Audio) FL.Audio.sfx('rune');
    }
  };

  // Voor het optiemenu: korte status achter "Meekijken".
  K.label = function () {
    if (!S().meekijken) return 'Uit';
    if (K.stream) return 'Aan - maker kijkt nu';
    if (K.state === 'live') return 'Aan - maker is online';
    return 'Aan';
  };

  // ---------- de vraag bij de eerste start ----------
  K.showIntro = function () {
    if (document.getElementById('kijkIntro')) return;
    const box = document.createElement('div');
    box.id = 'kijkIntro';
    box.innerHTML =
      '<div class="kijk-kaart" role="dialog" aria-labelledby="kijkTitel">' +
      '<h2 id="kijkTitel">Mag de maker meekijken?</h2>' +
      '<p>Ik ben Bart, ik heb dit spel gemaakt. Als ik online ben, kan ik <span class="kijk-live">live</span> meekijken met hoe je speelt, ' +
      'en je onderweg een cadeautje of berichtje sturen.</p>' +
      '<p>Er gaat alleen spelbeeld en spelgeluid heen. Geen camera, geen microfoon, niks van je computer. ' +
      'Als ik kijk, staat er LIVE in de hoek. Je kunt het altijd uitzetten in Opties.</p>' +
      '<label>Je naam (hoeft niet)<input id="kijkNaamVeld" maxlength="14" autocomplete="off" spellcheck="false"></label>' +
      '<div class="kijk-knoppen"><button type="button" class="kijk-ja">Prima, kijk maar mee</button>' +
      '<button type="button" class="kijk-nee">Liever niet</button></div>' +
      '<small>Met een controller: A is ja, B is nee.</small></div>';
    document.body.appendChild(box);
    const veld = box.querySelector('#kijkNaamVeld');
    veld.value = naam();
    let klaar = false;
    const sluit = (ja) => {
      if (klaar) return;
      klaar = true;
      S().kijkNaam = schoon(veld.value).slice(0, 14);
      box.remove();
      K.setEnabled(ja);
    };
    box.querySelector('.kijk-ja').addEventListener('click', () => sluit(true));
    box.querySelector('.kijk-nee').addEventListener('click', () => sluit(false));
    // toetsen in de kaart niet doorgeven aan het spel
    box.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); sluit(true); }
      else if (e.key === 'Escape') { e.preventDefault(); sluit(false); }
    });
    box.addEventListener('keyup', (e) => e.stopPropagation());
    // controller: eerst alles loslaten, dan A of B
    let los = false;
    const poll = () => {
      if (klaar) return;
      const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : [];
      const a = pads.some((p) => p.buttons[0] && p.buttons[0].pressed);
      const b = pads.some((p) => p.buttons[1] && p.buttons[1].pressed);
      if (!a && !b) los = true;
      else if (los && (a || b)) { K.wachtLos = true; sluit(a); requestAnimationFrame(loslaten); return; }
      requestAnimationFrame(poll);
    };
    // na een keuze met de controller: het spel pas weer laten luisteren als de knop los is
    const loslaten = () => {
      const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : [];
      if (pads.some((p) => p.buttons.some((x) => x && x.pressed))) requestAnimationFrame(loslaten);
      else K.wachtLos = false;
    };
    requestAnimationFrame(poll);
    setTimeout(() => { try { veld.focus({ preventScroll: true }); } catch (e) { /* */ } }, 50);
  };

  // Is er een vraag open? Dan wacht het titelscherm even met toetsen.
  K.blocking = () => !!(K.wachtLos || document.getElementById('kijkIntro'));

  FL.Kijk = K;
})(window.FL = window.FL || {});
