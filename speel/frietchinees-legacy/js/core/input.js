// Frietchinees Legacy — core/input.js
// Toetsenbord + gamepad. Toetsaanslagen worden "gelatcht" zodat een snelle tik
// tussen twee fixed-steps nooit verloren gaat (belangrijk voor jump-buffer en pogo).
(function (FL) {
  'use strict';

  const KEYMAP = {
    left: ['ArrowLeft', 'KeyA'],
    right: ['ArrowRight', 'KeyD'],
    up: ['ArrowUp', 'KeyW'],
    down: ['ArrowDown', 'KeyS'],
    jump: ['Space', 'KeyK', 'KeyZ'],
    attack: ['KeyJ', 'KeyX'],
    spell: ['KeyL', 'KeyC'],
    talent: ['KeyI', 'KeyV'],
    dash: ['ShiftLeft', 'ShiftRight', 'KeyU'],
    pause: ['Escape', 'KeyP'],
    confirm: ['Enter', 'NumpadEnter', 'Space', 'KeyJ', 'KeyZ'],
    back: ['Escape', 'Backspace'],
    cycleSpell: ['KeyQ'],
    map: ['KeyM', 'Tab'],
    help: ['F1'],
    debug: ['F3'],
    fxPreview: ['F4'],
    reroll: ['KeyR'],
    flaskHP: ['Digit1', 'KeyH'],
    flaskMP: ['Digit2', 'KeyG'],
    minimap: ['KeyN']
  };

  // Standard gamepad mapping (Xbox-indeling).
  const PADMAP = {
    jump: [0], attack: [2], spell: [1], talent: [3], dash: [5, 7], pause: [9],
    confirm: [0], back: [1], cycleSpell: [4], map: [8], flaskHP: [6], flaskMP: [10], minimap: [11],
    up: [12], down: [13], left: [14], right: [15],
    reroll: [3]   // Y: in het erfgenamenscherm (daar doet talent niks)
  };

  const GAME_KEYS = new Set([].concat(...Object.values(KEYMAP), ['Tab', 'F1', 'F3', 'F4']));
  const down = new Set();
  const pressed = new Set();
  const released = new Set();
  let padNow = {};       // alle controllers samen (menu's, of als er maar één speler is)
  let padPrev = {};
  const listeners = [];
  const padListeners = [];
  // wat er het laatst is gebruikt: 'keys' (toetsenbord/muis) of 'pad'. Bepaalt welke knoppen in beeld staan.
  let last = 'keys';
  // ---- samen spelen (v1.3): per speler een eigen "apparaat" ----
  //   null                          alles samen: toetsenbord + alle controllers (+ meespelers op afstand in menu's)
  //   { kind: 'local', skip: Set }  speler 1: toetsenbord + de controllers die niemand anders heeft
  //   { kind: 'pad', index }        één controller
  //   { kind: 'net', held, pressed, released }   een meespeler op afstand (toetsen komen over het netwerk)
  // De run zet met I.use() het apparaat van de speler die aan de beurt is; daarbuiten staat het op null.
  const pads = [];       // per controller: { now, prev }
  const netDevs = [];
  let device = null;
  // wat een meespeler op afstand in menu's en dialogen mag: bladeren en bevestigen, niet pauzeren of afsluiten
  const NET_MENU = { left: 1, right: 1, up: 1, down: 1, confirm: 1, attack: 1, jump: 1 };
  const NET_ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'attack', 'spell', 'talent', 'dash', 'confirm', 'cycleSpell', 'flaskHP', 'flaskMP'];

  window.addEventListener('keydown', (e) => {
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    last = 'keys';
    if (!down.has(e.code)) pressed.add(e.code);
    down.add(e.code);
    for (const fn of listeners) fn(e);
  });
  window.addEventListener('keyup', (e) => {
    if (down.has(e.code)) released.add(e.code);
    down.delete(e.code);
  });
  window.addEventListener('blur', () => {
    for (const k of down) released.add(k);
    down.clear();
  });

  function pollPad() {
    padPrev = padNow;
    padNow = {};
    // staat de meekijk-vraag open, dan is die van de controller (zie net/kijk.js)
    const list = FL.Kijk && FL.Kijk.blocking && FL.Kijk.blocking() ? [] : (navigator.getGamepads ? navigator.getGamepads() : []);
    const n = Math.max(list.length, pads.length);
    for (let i = 0; i < n; i++) {
      const st = pads[i] || (pads[i] = { now: {}, prev: {} });
      st.prev = st.now;
      st.now = {};
      const p = list[i];
      if (!p) continue;
      for (const act in PADMAP) {
        for (const bi of PADMAP[act]) {
          if (p.buttons[bi] && p.buttons[bi].pressed) st.now[act] = true;
        }
      }
      // geen standaard-indeling (sommige controllers in Firefox): de kruistoetsen zitten dan op een "hat"-as
      if (p.mapping !== 'standard' && p.axes.length > 9) {
        const h = p.axes[9];
        if (h > -1.1 && h < 1.1 && Math.abs(h) > 0.05) {
          const d = Math.round((h + 1) * 3.5) % 8;   // 0 = omhoog, met de klok mee
          if (d === 7 || d === 0 || d === 1) st.now.up = true;
          if (d >= 1 && d <= 3) st.now.right = true;
          if (d >= 3 && d <= 5) st.now.down = true;
          if (d >= 5 && d <= 7) st.now.left = true;
        }
      }
      const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
      if (ax < -0.45) st.now.left = true;
      if (ax > 0.45) st.now.right = true;
      if (ay < -0.6) st.now.up = true;
      if (ay > 0.6) st.now.down = true;
      let any = false;
      for (const k in st.now) { padNow[k] = true; any = true; }
      if (!any) for (const b of p.buttons) if (b && b.pressed) { any = true; break; }
      if (any) last = 'pad';
    }
    let fresh = false;
    for (const k in padNow) if (!padPrev[k]) { fresh = true; break; }
    if (fresh) for (const fn of padListeners) fn();
  }

  // Knoppen in uitleg-teksten: met een controller in de hand zie je A/B/X/Y in plaats van toetsen.
  // Eerst hele zinnen die anders lopen, daarna losse toetsnamen.
  const PAD_LINES = {
    'I talent  M kaart  N minimap  F1 hulp': 'Y talent  Select kaart  R3 minimap',
    'OMHOOG praten / gebruiken  F1 hulp': 'OMHOOG praten / gebruiken',
    'F1: sluiten': 'B: sluiten',
    'Pijltjes / WASD': 'linker stick / kruistoetsen',
    'Spatie / K / Z (vasthouden = hoger)': 'A (vasthouden = hoger)',
    'J / X': 'X', 'L / C': 'B', 'I / V': 'Y', 'Shift / U': 'RB / RT', 'M / Tab': 'Select',
    'Esc / P': 'Start', '1 / 2': 'LT / L3', 'F3 / F4': '-',
    'Meedoen kan ook midden in een run (Esc > Samen spelen).': 'Meedoen kan ook midden in een run (Start > Samen spelen).',
    'Druk op Enter of aanvallen om te beginnen': 'Druk op A of X om te beginnen',
    'Draagbare fles: herstelt de helft van je HP. Drink hem met toets 1.': 'Draagbare fles: herstelt de helft van je HP. Drink hem met LT.',
    'Een Frikandel-Smoothie (toets 1).': 'Een Frikandel-Smoothie (LT).',
    'Enter ingedrukt houden: sneller   Esc: overslaan': 'A ingedrukt houden: sneller   B: overslaan',
    'Typ de vier cijfers die je van je vriend kreeg.': 'Kies de vier cijfers die je van je vriend kreeg.'
  };
  const PAD_WORDS = [
    [/Pijltjes \+ Enter of klikken/g, 'Kruistoetsen + A'],
    [/Enter\/Spatie/g, 'A'], [/Enter \/ Esc/g, 'A / B'], [/M\/Esc/g, 'Select/B'],
    [/\bR: Herkansing/g, 'Y: Herkansing'],
    [/Pijltjes/g, 'Kruistoetsen'], [/\bEnter\b/g, 'A'], [/\bEsc\b/g, 'B']
  ];
  const PAD_TEST = /Enter|Esc|Pijltjes|F1|toets 1|WASD|\bR: |^[A-Z0-9]{1,5} \/ [A-Z0-9]{1,5}$|^Typ de|Spatie/;
  function padText(s) {
    if (!PAD_TEST.test(s)) return s;
    if (PAD_LINES[s] !== undefined) return PAD_LINES[s];
    for (const [re, to] of PAD_WORDS) s = s.replace(re, to);
    return s;
  }

  // trillen bij klappen (alleen als je met een controller speelt)
  function rumble(strength, seconds) {
    if (last !== 'pad' || (FL.Settings && FL.Settings.rumble === false)) return;
    const list = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of list) {
      const v = p && p.vibrationActuator;
      if (!v || !v.playEffect) continue;
      try {
        const r = v.playEffect('dual-rumble', {
          duration: Math.round(Math.max(0.05, Math.min(0.6, seconds)) * 1000),
          strongMagnitude: Math.min(1, strength), weakMagnitude: Math.min(1, strength * 1.3)
        });
        if (r && r.catch) r.catch(() => {});
      } catch (e) { /* controller zonder trilmotor */ }
    }
  }
  // toetsenbord: 0 = niet, 1 = ingedrukt gehouden / net ingedrukt / net losgelaten in `set`
  function key(a, set) {
    const ks = KEYMAP[a];
    if (ks) for (const k of ks) if (set.has(k)) return true;
    return false;
  }
  // controllers van een lokale speler: alle die niet aan iemand anders zijn gegeven
  function localPad(a, skip, which) {
    for (let i = 0; i < pads.length; i++) {
      if (skip && skip.has(i)) continue;
      const st = pads[i];
      if (which === 'held' ? st.now[a] : which === 'pressed' ? st.now[a] && !st.prev[a] : !st.now[a] && st.prev[a]) return true;
    }
    return false;
  }

  const I = {
    KEYMAP,
    PADMAP,
    poll: pollPad,
    held(a) {
      const d = device;
      if (d && d.kind === 'net') return !!d.held[a];
      if (d && d.kind === 'pad') return !!(pads[d.index] && pads[d.index].now[a]);
      if (key(a, down)) return true;
      if (d) return localPad(a, d.skip, 'held');
      if (padNow[a]) return true;
      if (NET_MENU[a]) for (const n of netDevs) if (n.held[a]) return true;
      return false;
    },
    pressed(a) {
      const d = device;
      if (d && d.kind === 'net') return !!d.pressed[a];
      if (d && d.kind === 'pad') { const st = pads[d.index]; return !!(st && st.now[a] && !st.prev[a]); }
      if (key(a, pressed)) return true;
      if (d) return localPad(a, d.skip, 'pressed');
      if (padNow[a] && !padPrev[a]) return true;
      if (NET_MENU[a]) for (const n of netDevs) if (n.pressed[a]) return true;
      return false;
    },
    released(a) {
      const d = device;
      if (d && d.kind === 'net') return !!d.released[a];
      if (d && d.kind === 'pad') { const st = pads[d.index]; return !!(st && !st.now[a] && st.prev[a]); }
      if (key(a, released)) return true;
      if (d) return localPad(a, d.skip, 'released');
      return !padNow[a] && !!padPrev[a];
    },
    anyPressed() {
      if (pressed.size > 0) return true;
      for (const k in padNow) if (padNow[k] && !padPrev[k]) return true;
      return false;
    },
    // ---- samen spelen ----
    NET_ACTIONS,
    use(d) { device = d || null; },
    get device() { return device; },
    padCount() { return pads.length; },
    // drukt controller i nu net op deze actie? (los van wie er aan de beurt is)
    padPressed(i, a) { const st = pads[i]; return !!(st && st.now[a] && !st.prev[a]); },
    padConnected(i) { const l = navigator.getGamepads ? navigator.getGamepads() : []; return !!l[i]; },
    addNet() {
      const d = { kind: 'net', held: {}, pressed: {}, released: {}, mask: 0 };
      netDevs.push(d);
      return d;
    },
    removeNet(d) { const i = netDevs.indexOf(d); if (i >= 0) netDevs.splice(i, 1); },
    // nieuwe stand van de knoppen van een meespeler op afstand (bitmasker in de volgorde van NET_ACTIONS)
    netApply(d, mask) {
      for (let i = 0; i < NET_ACTIONS.length; i++) {
        const a = NET_ACTIONS[i], on = !!(mask & (1 << i));
        if (on && !d.held[a]) d.pressed[a] = true;
        if (!on && d.held[a]) d.released[a] = true;
        d.held[a] = on;
      }
      d.mask = mask;
    },
    // de eigen knoppen als bitmasker (voor wie zelf op afstand meespeelt)
    netMask() {
      const keep = device;
      device = null;
      let m = 0;
      for (let i = 0; i < NET_ACTIONS.length; i++) {
        const a = NET_ACTIONS[i];
        if (key(a, down) || padNow[a]) m |= 1 << i;
      }
      device = keep;
      return m;
    },
    axisX() {
      return (I.held('right') ? 1 : 0) - (I.held('left') ? 1 : 0);
    },
    endStep() {
      pressed.clear();
      released.clear();
      for (const n of netDevs) { n.pressed = {}; n.released = {}; }
    },
    onKey(fn) { listeners.push(fn); },
    onPad(fn) { padListeners.push(fn); },        // elke nieuwe knopdruk op een controller
    padMode() { return last === 'pad'; },
    usedMouse() { last = 'keys'; },
    padText,
    rumble,
    // controllers samen: is deze actie net ingedrukt? (los van het toetsenbord)
    padAny(a) { return !!(padNow[a] && !padPrev[a]); },
    keyName(code) {
      return code.replace('Key', '').replace('Arrow', 'Pijl ').replace('ShiftLeft', 'Shift')
        .replace('ShiftRight', 'Shift R').replace('Space', 'Spatie').replace('Escape', 'Esc')
        .replace('Backspace', 'Backspace').replace('NumpadEnter', 'Num Enter');
    }
  };

  FL.Input = I;
})(window.FL = window.FL || {});
