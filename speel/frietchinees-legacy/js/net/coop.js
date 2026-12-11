// Frietchinees Legacy — samen spelen (versie 1.3)
// Twee of drie spelers op één scherm:
//  - lokaal: een extra controller meldt zich aan in het scherm "Samen spelen" (knop Y / driehoekje);
//  - online: de gastheer maakt een code van vier cijfers. Een vriend kiest op het titelscherm "Meedoen met
//    een code", krijgt het spelbeeld van de gastheer live te zien (met geluid) en stuurt alleen zijn
//    toetsen terug. Het spel zelf draait dus op één pc; er hoeft niets gelijk te lopen.
// De koppeling gaat via dezelfde gratis PeerJS-koppelserver als het meekijken.
// FL.Coop houdt bij wie er meedoet (slots); de run (states/run.js) zet er spelers voor neer en haalt ze weg.
(function (FL) {
  'use strict';
  const I = FL.Input;
  const D = FL.Draw;
  const U = FL.U;

  const PEERJS = 'js/lib/peerjs.min.js';     // PeerJS 1.5.4 (MIT), meegeleverd in het spel
  const PREFIX = 'frietlegacy-samen-';
  const COLORS = ['#ffd23f', '#5ac8e8', '#7ae05a'];
  const FPS = 30;

  const C = {
    slots: [null, null],                       // speler 2 en 3: { kind: 'pad' | 'net', nr, name, heir, device, index, conn, call }
    p1: { kind: 'local', skip: new Set() },    // speler 1: toetsenbord + controllers die niemand anders heeft
    state: 'uit',                              // online hosten: uit | bezig | open | fout
    code: null,
    msg: '',
    peer: null,
    stream: null,
    cap: null,
    capCtx: null,
    lastCap: 0,
    guest: null,                               // als je zelf bij iemand meespeelt
    entry: null,                               // codeveld op het titelscherm
    loading: false
  };

  C.active = () => C.slots.filter(Boolean);
  C.count = () => 1 + C.active().length;
  C.color = (nr) => COLORS[(nr || 1) - 1] || '#ffffff';
  const naam = () => (FL.Settings && FL.Settings.kijkNaam) || 'Gast';

  // ---------- wie doet er mee ----------
  // Een meespeler krijgt een eigen erfgenaam uit de bloedlijn: willekeurige (vrijgespeelde) klasse, geen afwijkingen.
  function makeHeir(slot) {
    const save = FL.Save.load() || FL.Save.fresh();
    const rng = new U.RNG(((Math.random() * 0xffffffff) >>> 0) || 1);
    const used = { names: new Set(), classes: new Set(), secret: true };
    if (save.currentHeir) used.classes.add(save.currentHeir.classId);
    for (const s of C.active()) if (s.heir) used.classes.add(s.heir.classId);
    const h = FL.Heirs.generate(save, rng, used);
    h.traits = [];
    h.coop = true;
    if (slot.kind === 'net' && slot.name) h.name = slot.name;
    return h;
  }

  C.addPad = function (index) {
    if (C.active().some((s) => s.kind === 'pad' && s.index === index)) return null;
    const i = C.slots.indexOf(null);
    if (i < 0) return null;
    const slot = { kind: 'pad', nr: i + 2, index, name: 'Controller ' + (index + 1), device: { kind: 'pad', index } };
    slot.heir = makeHeir(slot);
    C.slots[i] = slot;
    C.p1.skip.add(index);
    FL.Audio.sfx('fairyUnlock');
    return slot;
  };

  C.remove = function (slot) {
    const i = C.slots.indexOf(slot);
    if (i < 0) return;
    C.slots[i] = null;
    if (slot.kind === 'pad') C.p1.skip.delete(slot.index);
    if (slot.kind === 'net') {
      I.removeNet(slot.device);
      try { if (slot.conn && slot.conn.open) slot.conn.send({ t: 'weg' }); } catch (e) { /* */ }
      const conn = slot.conn, call = slot.call;
      setTimeout(() => { try { if (call) call.close(); } catch (e) { /* */ } try { if (conn) conn.close(); } catch (e2) { /* */ } }, 300);
    }
    FL.Audio.sfx('menuBack');
  };

  // ---------- online: de gastheer ----------
  function loadPeerJS(cb) {
    if (window.Peer) return cb(true);
    const sc = document.createElement('script');
    sc.src = PEERJS;
    sc.onload = () => cb(!!window.Peer);
    sc.onerror = () => { sc.remove(); cb(false); };
    document.head.appendChild(sc);
  }

  C.host = function () {
    if (C.state === 'bezig' || C.state === 'open') return;
    C.state = 'bezig';
    C.msg = '';
    loadPeerJS((ok) => {
      if (C.state !== 'bezig') return;
      if (!ok) { C.state = 'fout'; C.msg = 'Geen internet, of de koppelserver is niet bereikbaar.'; return; }
      openPeer(0);
    });
  };

  function openPeer(tries) {
    const code = String(1000 + Math.floor(Math.random() * 9000));
    const peer = new window.Peer(PREFIX + code, { debug: 0 });
    C.peer = peer;
    peer.on('open', () => {
      if (C.peer !== peer) return;
      C.code = code;
      C.state = 'open';
      C.msg = '';
      FL.Audio.sfx('fairyUnlock');
    });
    peer.on('connection', (conn) => onGuest(peer, conn));
    peer.on('disconnected', () => {
      if (C.peer === peer && !peer.destroyed) setTimeout(() => { try { if (C.peer === peer) peer.reconnect(); } catch (e) { /* */ } }, 3000);
    });
    peer.on('error', (e) => {
      if (C.peer !== peer) return;
      const type = (e && e.type) || 'onbekend';
      if (type === 'unavailable-id' && tries < 6) {           // code al in gebruik: een andere proberen
        try { peer.destroy(); } catch (e2) { /* */ }
        openPeer(tries + 1);
        return;
      }
      if (C.state === 'bezig') { C.state = 'fout'; C.msg = 'Een code maken lukt nu niet (' + type + ').'; C.peer = null; try { peer.destroy(); } catch (e3) { /* */ } }
    });
  }

  C.stopHost = function () {
    for (const s of C.active()) if (s.kind === 'net') C.remove(s);
    const peer = C.peer;
    C.peer = null;
    C.state = 'uit';
    C.code = null;
    setTimeout(() => { try { if (peer) peer.destroy(); } catch (e) { /* */ } }, 500);
    stopStream();
  };

  function onGuest(peer, conn) {
    const find = () => C.active().find((s) => s.conn === conn);
    conn.on('open', () => {
      const i = C.slots.indexOf(null);
      if (i < 0) {
        try { conn.send({ t: 'vol' }); } catch (e) { /* */ }
        setTimeout(() => { try { conn.close(); } catch (e2) { /* */ } }, 600);
        return;
      }
      const slot = { kind: 'net', nr: i + 2, conn, device: I.addNet(), name: String((conn.metadata && conn.metadata.naam) || 'Gast').slice(0, 14) };
      slot.heir = makeHeir(slot);
      C.slots[i] = slot;
      try { conn.send({ t: 'welkom', nr: slot.nr, v: FL.VERSION, klasse: FL.Heirs.className(slot.heir) }); } catch (e) { /* */ }
      startStream();
      try { slot.call = peer.call(conn.peer, C.stream, { metadata: { samen: true } }); } catch (e) { /* */ }
      FL.Audio.sfx('fairyUnlock');
    });
    conn.on('data', (d) => {
      const s = find();
      if (!s || !d || typeof d !== 'object') return;
      if (d.t === 'i') I.netApply(s.device, d.h | 0);
    });
    const weg = () => { const s = find(); if (s) C.remove(s); if (!C.active().some((x) => x.kind === 'net')) stopStream(); };
    conn.on('close', weg);
    conn.on('error', weg);
  }

  // Het spelbeeld (beide lagen) plus het geluid als één stroom naar de meespelers.
  function startStream() {
    if (C.stream) return;
    C.cap = document.createElement('canvas');
    C.cap.width = 960;
    C.cap.height = 540;
    C.capCtx = C.cap.getContext('2d');
    C.capCtx.imageSmoothingEnabled = false;
    C.stream = C.cap.captureStream(FPS);
    // pixel-art: liever scherp dan vloeiend als de verbinding krap is
    try { C.stream.getVideoTracks()[0].contentHint = 'detail'; } catch (e) { /* */ }
    try {
      const t = FL.Audio.captureTrack && FL.Audio.captureTrack();
      if (t) C.stream.addTrack(t);
    } catch (e) { /* dan zonder geluid */ }
  }
  function stopStream() {
    if (!C.stream) return;
    C.stream.getVideoTracks().forEach((t) => t.stop());
    C.stream = null;
  }

  // Na elke render (vanuit de GameManager): het beeld vastleggen zolang er iemand op afstand meespeelt.
  C.frame = function () {
    if (!C.stream || !C.active().some((s) => s.kind === 'net')) return;
    const now = performance.now();
    if (now - C.lastCap < 1000 / FPS - 2) return;
    C.lastCap = now;
    const c = C.capCtx;
    c.drawImage(document.getElementById('fx'), 0, 0, 960, 540);
    c.drawImage(document.getElementById('ui'), 0, 0, 960, 540);
  };

  // ---------- online: zelf meedoen bij iemand ----------
  C.join = function (code) {
    C.leave();
    const g = C.guest = { state: 'bezig', msg: 'Verbinden met spel ' + code + '...', code, nr: 0, klasse: '', peer: null, conn: null, video: null, t0: performance.now() };
    const fout = (m) => { if (C.guest === g) { g.state = 'fout'; g.msg = m; dropVideo(g); } };
    loadPeerJS((ok) => {
      if (C.guest !== g) return;
      if (!ok) return fout('Geen internet, of de koppelserver is niet bereikbaar.');
      const peer = g.peer = new window.Peer('frietlegacy-gast-' + Math.random().toString(36).slice(2, 12), { debug: 0 });
      peer.on('open', () => {
        if (C.guest !== g) return;
        const conn = g.conn = peer.connect(PREFIX + code, { reliable: true, metadata: { naam: naam(), v: FL.VERSION } });
        conn.on('open', () => { if (g.state === 'bezig') { g.state = 'wacht'; g.msg = 'Verbonden. Het beeld komt eraan...'; } });
        conn.on('data', (d) => {
          if (!d || typeof d !== 'object') return;
          if (d.t === 'welkom') { g.nr = d.nr | 0; g.klasse = String(d.klasse || ''); }
          else if (d.t === 'vol') fout('Dat spel zit al vol (drie spelers).');
          else if (d.t === 'weg') fout('De gastheer heeft je uit het spel gezet, of is gestopt.');
        });
        const dicht = () => { if (g.state !== 'fout') fout('De verbinding is verbroken.'); };
        conn.on('close', dicht);
        conn.on('error', dicht);
      });
      peer.on('call', (call) => {
        call.answer();
        call.on('stream', (st) => showVideo(g, st));
      });
      peer.on('error', (e) => {
        const type = (e && e.type) || 'onbekend';
        fout(type === 'peer-unavailable' ? 'Geen spel gevonden met code ' + code + '. Klopt de code, en staat het spel van je vriend open?' : 'Verbinden lukt niet (' + type + ').');
      });
    });
    setTimeout(() => { if (C.guest === g && (g.state === 'bezig' || (g.state === 'wacht' && !g.video))) fout('Er komt geen verbinding tot stand. Probeer het opnieuw.'); }, 20000);
  };

  function showVideo(g, stream) {
    if (C.guest !== g) return;
    dropVideo(g);
    const v = document.createElement('video');
    v.id = 'coopVideo';
    v.autoplay = true;
    v.playsInline = true;
    v.srcObject = stream;
    const stage = document.getElementById('stage');
    stage.insertBefore(v, document.getElementById('ui'));
    g.video = v;
    g.state = 'speelt';
    g.msg = '';
    g.tShow = performance.now();
    const p = v.play();
    if (p && p.catch) p.catch(() => { v.muted = true; const q = v.play(); if (q && q.catch) q.catch(() => {}); });
  }
  function dropVideo(g) {
    if (g && g.video) { try { g.video.srcObject = null; g.video.remove(); } catch (e) { /* */ } g.video = null; }
  }

  C.sendInput = function (mask) {
    const g = C.guest;
    if (g && g.conn && g.conn.open) { try { g.conn.send({ t: 'i', h: mask }); } catch (e) { /* */ } }
  };

  C.leave = function () {
    const g = C.guest;
    if (!g) return;
    C.guest = null;
    dropVideo(g);
    try { if (g.conn) g.conn.close(); } catch (e) { /* */ }
    const peer = g.peer;
    setTimeout(() => { try { if (peer) peer.destroy(); } catch (e) { /* */ } }, 300);
  };

  // ---------- het codeveld (titelscherm): echte toetsen, los van de spelbesturing ----------
  C.openEntry = function () { C.entry = { code: '', result: null, digit: 0 }; };
  // met een controller: omhoog/omlaag kiest het cijfer, A zet het neer (of verbindt), B wist (of gaat terug)
  C.padEntry = function () {
    const en = C.entry;
    if (!en || en.result) return;
    if (I.padAny('up')) { en.digit = (en.digit + 1) % 10; FL.Audio.sfx('menuMove'); }
    if (I.padAny('down')) { en.digit = (en.digit + 9) % 10; FL.Audio.sfx('menuMove'); }
    if (I.padAny('confirm')) {
      if (en.code.length < 4) { en.code += en.digit; en.digit = 0; FL.Audio.sfx('menuMove'); }
      else en.result = 'ok';
    } else if (I.padAny('pause') && en.code.length === 4) en.result = 'ok';
    else if (I.padAny('back')) {
      if (en.code.length) { en.code = en.code.slice(0, -1); FL.Audio.sfx('menuBack'); }
      else en.result = 'terug';
    }
  };
  I.onKey((e) => {
    const en = C.entry;
    if (!en || en.result) return;
    const m = /^(?:Digit|Numpad)([0-9])$/.exec(e.code);
    if (m && en.code.length < 4) { en.code += m[1]; FL.Audio.sfx('menuMove'); }
    else if (e.code === 'Backspace') { en.code = en.code.slice(0, -1); FL.Audio.sfx('menuBack'); }
    else if (e.code === 'Escape') en.result = 'terug';
    else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && en.code.length === 4) en.result = 'ok';
  });
  C.drawEntry = function (g, t) {
    const en = C.entry;
    if (!en) return;
    D.dim(g, 0.7);
    D.panel(g, 110, 80, 260, 116, { style: 'stone' });
    D.text(g, 'MEEDOEN MET EEN CODE', 240, 90, { color: '#ffd23f', align: 'center' });
    D.text(g, 'Typ de vier cijfers die je van je vriend kreeg.', 240, 104, { color: '#c9b98a', align: 'center' });
    for (let i = 0; i < 4; i++) {
      const x = 176 + i * 34;
      D.panel(g, x, 120, 28, 34, { style: i === en.code.length ? 'stone' : 'dark', border: i === en.code.length ? '#ffd23f' : undefined });
      if (en.code[i]) D.text(g, en.code[i], x + 14, 130, { color: '#ffffff', align: 'center', scale: 2 });
      else if (i === en.code.length && I.padMode()) {
        D.text(g, String(en.digit || 0), x + 14, 130, { color: '#ffd23f', align: 'center', scale: 2 });
        D.text(g, '▲', x + 14, 114, { color: '#ffd23f', align: 'center', raw: true });
        D.text(g, '▼', x + 14, 156, { color: '#ffd23f', align: 'center', raw: true });
      }
      else if (i === en.code.length && Math.floor(t * 2) % 2) D.text(g, '_', x + 14, 132, { color: '#ffd23f', align: 'center', scale: 2 });
    }
    if (I.padMode()) D.text(g, en.code.length === 4 ? 'A: verbinden   B: wissen' : '▲ ▼ cijfer   A: zet neer   B: ' + (en.code.length ? 'wissen' : 'terug'), 240, 166, { color: '#6a6070', align: 'center', raw: true });
    else D.text(g, en.code.length === 4 ? 'Enter: verbinden   Backspace: wissen   Esc: terug' : 'Backspace: wissen   Esc: terug', 240, 166, { color: '#6a6070', align: 'center' });
    D.text(g, 'Je ziet straks het scherm van je vriend.', 240, 180, { color: '#8a8090', align: 'center' });
  };

  // ---------- scherm "Samen spelen" (titelscherm en pauzemenu) ----------
  class Lobby {
    constructor(onClose) {
      this.onClose = onClose;
      this.t = 0;
      const items = [{
        label: () => (C.state === 'open' ? 'Online stoppen (code ' + C.code + ' vervalt)' : C.state === 'bezig' ? 'Even geduld, code wordt gemaakt...' : 'Online: maak een code'),
        action: () => { if (C.state === 'open') C.stopHost(); else C.host(); }
      }];
      for (const k of [0, 1]) {
        items.push({ label: 'Speler ' + (k + 2) + ' eruit zetten', disabled: () => !C.slots[k], action: () => { if (C.slots[k]) C.remove(C.slots[k]); } });
      }
      items.push({ label: 'Klaar', action: () => this.onClose() });
      this.menu = new FL.UI.Menu(items, { onBack: () => this.onClose() });
    }
    update(dt) {
      this.t += dt;
      // een controller meldt zich aan met Y (driehoekje)
      for (let i = 0; i < I.padCount(); i++) if (I.padPressed(i, 'talent')) C.addPad(i);
      this.menu.update(dt);
    }
    draw(g) {
      D.dim(g, 0.72);
      D.panel(g, 60, 20, 360, 230);
      D.text(g, 'SAMEN SPELEN', 240, 28, { color: '#ffd23f', align: 'center', scale: 2 });
      D.text(g, 'Twee of drie op een scherm. Meer spelers = sterkere vijanden.', 240, 48, { color: '#c9b98a', align: 'center' });
      const rij = (nr, tekst, vrij) => {
        const y = 62 + (nr - 1) * 14;
        g.fillStyle = D.OUT; g.fillRect(74, y, 9, 9);
        g.fillStyle = vrij ? '#3a3040' : C.color(nr); g.fillRect(75, y + 1, 7, 7);
        D.text(g, 'Speler ' + nr, 90, y + 1, { color: vrij ? '#6a6070' : C.color(nr) });
        D.text(g, tekst, 142, y + 1, { color: vrij ? '#6a6070' : '#f3efe2' });
      };
      rij(1, 'jij (toetsenbord of je eigen controller)', false);
      for (const k of [0, 1]) {
        const s = C.slots[k];
        rij(k + 2, s ? s.name + (s.kind === 'net' ? ' (online)' : '') + ' - ' + FL.Heirs.className(s.heir) : 'nog vrij', !s);
      }
      D.rule(g, 72, 408, 106);
      if (C.state === 'open') {
        D.text(g, 'CODE', 108, 116, { color: '#c9b98a', align: 'center' });
        D.text(g, C.code.split('').join(' '), 108, 128, { color: '#ffd23f', align: 'center', scale: 2 });
        D.text(g, 'Geef deze code door. Je vriend kiest op', 168, 114, { color: '#f3efe2' });
        D.text(g, 'het titelscherm "Meedoen met een code",', 168, 124, { color: '#f3efe2' });
        D.text(g, 'ziet jouw beeld en speelt gewoon mee.', 168, 134, { color: '#f3efe2' });
      } else {
        D.text(g, 'Online: maak hieronder een code en geef die door.', 240, 114, { color: '#f3efe2', align: 'center' });
        D.text(g, 'Je vriend kiest op het titelscherm "Meedoen met een code".', 240, 126, { color: '#f3efe2', align: 'center' });
      }
      D.text(g, 'Controller erbij: druk op die controller op Y (of driehoekje).', 240, 150, { color: '#8ad0ff', align: 'center' });
      D.rule(g, 72, 408, 164);
      this.menu.draw(g, 240, 172, { lh: 14 });
      if (C.msg) D.text(g, C.msg, 240, 234, { color: '#ff8a6a', align: 'center' });
      else D.text(g, 'Meedoen kan ook midden in een run (Esc > Samen spelen).', 240, 234, { color: '#6a6070', align: 'center' });
    }
  }
  C.Lobby = Lobby;

  // ---------- state: je speelt mee bij iemand anders ----------
  class GuestState {
    enter(params) {
      this.t = 0;
      this.menu = null;
      this.lastMask = -1;
      this.sendN = 0;
      if (FL.Audio.stopMusic) FL.Audio.stopMusic();
      C.join(String((params && params.code) || ''));
    }
    exit() { C.leave(); }
    stop() { FL.Game.change('TITLE_SCREEN', { menu: true }); }
    send(mask) {
      this.sendN++;
      if (mask !== this.lastMask || this.sendN >= 20) {
        this.sendN = 0;
        this.lastMask = mask;
        C.sendInput(mask);
      }
    }
    update(dt) {
      this.t += dt;
      const g = C.guest;
      if (!g) return;
      if (this.menu) {
        this.send(0);
        this.menu.update(dt);
        return;
      }
      if (g.state === 'fout') {
        if (I.pressed('confirm') || I.pressed('back')) this.stop();
        return;
      }
      if (I.pressed('pause') || I.pressed('back')) {
        FL.Audio.sfx('menuSelect');
        this.menu = new FL.UI.Menu([
          { label: 'Verder spelen', action: () => { this.menu = null; } },
          { label: 'Stoppen met meespelen', action: () => this.stop() }
        ], { onBack: () => { this.menu = null; } });
        return;
      }
      this.send(I.netMask());
    }
    render(g, ui) {
      g.fillStyle = '#0b0a10';
      g.fillRect(0, 0, 480, 270);
      const gs = C.guest;
      if (!gs) return;
      if (gs.state === 'speelt') {
        // het beeld van de gastheer ligt eronder; hier alleen wat uitleg erbovenop
        const sec = (performance.now() - gs.tShow) / 1000;
        if (sec < 7 && gs.nr) {
          const col = C.color(gs.nr);
          const a = sec > 6 ? 7 - sec : 1;
          ui.save();
          ui.globalAlpha = Math.round(a * 4) / 4;
          D.panel(ui, 130, 30, 220, 36, { style: 'stone', border: col });
          D.text(ui, 'JIJ BENT SPELER ' + gs.nr + (gs.klasse ? ' - ' + gs.klasse.toUpperCase() : ''), 240, 38, { color: col, align: 'center' });
          D.text(ui, 'Zoek het pijltje in jouw kleur. Esc: menu', 240, 50, { color: '#c9b98a', align: 'center' });
          ui.restore();
        }
      } else {
        D.text(ui, 'MEESPELEN', 240, 96, { color: '#ffd23f', align: 'center', scale: 2 });
        const lines = D.wrap(gs.msg, 380, 1);
        lines.forEach((ln, i) => D.text(ui, ln, 240, 126 + i * 12, { color: gs.state === 'fout' ? '#ff8a6a' : '#f3efe2', align: 'center' }));
        if (gs.state === 'fout') D.text(ui, 'Enter: terug naar het titelscherm', 240, 170, { color: '#6a6070', align: 'center' });
        else D.text(ui, '...'.slice(0, 1 + Math.floor(this.t * 3) % 3), 240, 150, { color: '#c9b98a', align: 'center' });
      }
      if (this.menu) {
        D.dim(ui, 0.6);
        D.panel(ui, 150, 100, 180, 56, { style: 'stone' });
        this.menu.draw(ui, 240, 114, { lh: 14 });
      }
    }
    getFX() { return {}; }
  }
  FL.States = FL.States || {};
  FL.States.CoopGuest = GuestState;

  FL.Coop = C;
})(window.FL = window.FL || {});
