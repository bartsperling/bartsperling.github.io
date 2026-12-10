// Frietchinees Legacy — engine/sprites.js
// Alle sprites als echte pixel art, procedureel geschilderd met de Pix-Painter op het
// 1:1-pixelraster en voorzien van een 1px #111118 outline. Geen externe afbeeldingen.
(function (FL) {
  'use strict';
  const Pix = FL.Pix;
  const OUT = Pix.OUT;
  const sh = Pix.shade;
  const S = { cache: {} };

  // ---------- algemene paletten ----------
  const C = {
    gold: '#f6c431', goldHi: '#fff2a0', goldDk: '#b07a12', goldDk2: '#6e4a0c',
    wood: '#8a5530', woodHi: '#b4783e', woodDk: '#5a3218', woodDk2: '#3a1e10',
    iron: '#8a8ea0', ironHi: '#cfd3e0', ironDk: '#545868',
    mayo: '#f8efc8', mayoHi: '#fffbe8', mayoDk: '#d8c88a', mayoDk2: '#a8945a',
    frik: '#a8502e', frikHi: '#d07848', frikDk: '#6e2e18',
    kroket: '#c8822e', kroketHi: '#e8ac52', kroketDk: '#8a5218',
    bitter: '#9a6030', bitterHi: '#c88a48', bitterDk: '#5e3818',
    flame: '#ffd23f', flameHi: '#fff6c0', flameMid: '#ff9a2a', flameDk: '#d8481a',
    candle: '#efe6cc', candleDk: '#bfb08a',
    red: '#c0302a', redDk: '#7a1a18', blue: '#3a7fe0', blueDk: '#1f4a90', green: '#5a9a3a', greenDk: '#2e5a22',
    stone: '#6a6080', stoneHi: '#948aa8', stoneDk: '#40384e'
  };
  S.C = C;

  // ================= DE FRIETCHINEES =================
  const HERO_PAL = {
    skin: '#f1c08e', skinDark: '#c98e5e', hair: '#1b1a22', hairHi: '#4a4658',
    shirt: '#d8572a', shirtDark: '#a63d1c', apron: '#f3efe2', apronShade: '#cfc6ae',
    stain: '#d9a845', text: '#d4282c', pants: '#3b3552', pantsDark: '#28223a', shoes: '#2a1d14',
    blush: '#f08a7a', mouth: '#7a2020'
  };
  S.HERO_PAL = HERO_PAL;

  // Pose-beschrijving (pixelcoördinaten in een 32x36-canvas, oorsprong voeten (16,34)):
  // b: bob van romp/hoofd, legs: [achtervoet x, lift, voorvoet x, lift], hand-posities, gezicht.
  function heroPose(name, k) {
    const base = { b: 0, legs: [12, 0, 18, 0], hb: [10, 26], hf: [22, 26], face: 'happy', lean: 0, tuck: false };
    switch (name) {
      case 'idle':
        return Object.assign(base, { b: k === 2 || k === 3 ? 1 : 0, hb: [10, 26 + (k === 2 || k === 3 ? 1 : 0)], hf: [22, 26 + (k === 2 || k === 3 ? 1 : 0)] });
      case 'run': {
        const L = [
          [9, 0, 21, 0], [11, 2, 19, 0], [14, 3, 16, 0],
          [21, 0, 9, 0], [19, 0, 11, 2], [16, 0, 14, 3]
        ][k];
        const up = k === 2 || k === 5 ? -1 : 0;
        const sw = [1, 0, -1, -1, 0, 1][k];
        return Object.assign(base, { b: up, legs: L, hb: [11 - sw * 3, 25 + up], hf: [22 + sw * 3, 25 + up], lean: 1 });
      }
      case 'jump':
        return Object.assign(base, { b: -1, legs: [12, 3, 19, 4], hb: [8, 16], hf: [24, 15], tuck: true });
      case 'fall':
        return Object.assign(base, { b: 0, legs: [11, 1, 20, 0], hb: [7, 15], hf: [25, 14] });
      case 'attack':
        return Object.assign(base, { b: 0, legs: [10, 0, 21, 0], hb: [9, 24], hf: [26, 20], lean: 1, face: 'fierce' });
      case 'down':
        return Object.assign(base, { b: -1, legs: [12, 4, 19, 4], hb: [9, 18], hf: [20, 30], tuck: true, face: 'fierce' });
      case 'hurt':
        return Object.assign(base, { b: 0, legs: [10, 1, 20, 2], hb: [6, 14], hf: [26, 13], face: 'ouch', lean: -1 });
      case 'dash':
        return Object.assign(base, { b: 1, legs: [7, 2, 20, 0], hb: [6, 22], hf: [24, 24], lean: 2, face: 'fierce' });
      case 'cast':
        return Object.assign(base, { b: 0, legs: [11, 0, 20, 0], hb: [9, 24], hf: [25, 10], face: 'fierce' });
      default:
        return base;
    }
  }

  function paintHero(p, pose, pal) {
    const b = pose.b;
    const L = pose.lean || 0;
    // ---- benen ----
    const hipY = 27 + b;
    const leg = (hx, fx, lift, col, shoeCol) => {
      const fy = 31 - lift;
      p.line(hx, hipY, fx, fy, col, 3);
      p.rect(fx - 1, fy + 1, 4, 2, shoeCol);
      p.px(fx + 3, fy + 2, shoeCol);
    };
    leg(13 + Math.min(0, L), pose.legs[0], pose.legs[1], pal.pantsDark, sh(pal.shoes, -0.2));
    // ---- achterste arm ----
    const shB = [11 + L, 19 + b];
    p.line(shB[0], shB[1], pose.hb[0], pose.hb[1], pal.shirtDark, 2);
    p.rect(pose.hb[0] - 1, pose.hb[1] - 1, 2, 2, pal.skinDark);
    // ---- romp (plomp) ----
    const cx = 16 + L, cy = 21 + b;
    p.ell(cx, cy, 7.5, 7, pal.shirt);
    p.ell(cx + 0.5, cy + 1, 7, 6, pal.shirtDark, (x, y) => x <= cx - 4 || y >= cy + 5);
    // schort (voorkant)
    p.ell(cx + 2, cy + 0.5, 5.5, 6.5, pal.apron, (x, y) => x >= cx - 2 && y >= cy - 5);
    p.ell(cx + 2, cy + 0.5, 5.5, 6.5, pal.apronShade, (x, y) => x >= cx - 2 && y >= cy + 4);
    // schortbandjes
    p.vl(cx - 2, cy - 6, cy - 3, pal.apron);
    p.hl(cx - 7, cx - 3, cy + 1, pal.apronShade);
    p.px(cx - 8, cy, pal.apron);
    p.px(cx - 8, cy + 2, pal.apron);
    // "LEKKEL!!" in rode vetletters (op pixelformaat: een krabbel die je herkent)
    const T = pal.text;
    const tx = cx - 1, ty = cy - 1;
    [[0, 0], [0, 1], [1, 1], [3, 0], [3, 1], [4, 0], [6, 0], [6, 1], [7, 1], [8, 0], [9, 0], [9, 1]].forEach(([dx, dy]) => {
      if (tx + dx <= cx + 7) p.px(tx + dx, ty + dy, T);
    });
    // vetvlekken
    p.px(cx + 1, cy + 3, pal.stain);
    p.px(cx + 5, cy - 3, pal.stain);
    p.px(cx + 4, cy + 4, pal.stain);
    p.px(cx - 1, cy - 4, pal.stain);
    // ---- voorste been (over de romp) ----
    leg(18 + Math.max(0, L), pose.legs[2], pose.legs[3], pal.pants, pal.shoes);
    // ---- hoofd ----
    const hx = 17 + L, hy = 10 + b;
    p.disc(hx, hy, 5.5, pal.skin);
    p.disc(hx, hy, 5.5, pal.skinDark, (x, y) => (x < hx - 3 && y > hy - 1) || y >= hy + 4);
    // oor
    p.rect(hx - 5, hy, 2, 2, pal.skinDark);
    // kort zwart haar
    p.disc(hx, hy, 5.5, pal.hair, (x, y) => y < hy - 2 || (x < hx - 2 && y < hy + 1));
    p.rect(hx - 6, hy - 3, 2, 3, pal.hair);
    p.px(hx + 1, hy - 2, pal.hair);
    p.px(hx + 3, hy - 2, pal.hair);
    p.px(hx - 1, hy - 5, pal.hairHi);
    p.px(hx, hy - 5, pal.hairHi);
    p.px(hx + 2, hy - 4, pal.hairHi);
    // kapsels van de erfgenamen (de stamvader heeft kort haar)
    if (pal.hairStyle === 'long') {
      p.rect(hx - 7, hy - 3, 3, 9, pal.hair);
      p.rect(hx - 8, hy + 3, 2, 4, pal.hair);
      p.px(hx - 6, hy - 1, pal.hairHi);
      p.px(hx - 7, hy + 2, pal.hairHi);
      p.rect(hx - 6, hy - 6, 2, 2, pal.bow || '#e8487a');
    } else if (pal.hairStyle === 'bun') {
      p.disc(hx - 4, hy - 6, 2.5, pal.hair);
      p.px(hx - 5, hy - 7, pal.hairHi);
      p.hl(hx - 5, hx - 3, hy - 4, pal.bow || '#ffd23f');
    } else if (pal.hairStyle === 'spiky') {
      p.px(hx - 3, hy - 7, pal.hair); p.px(hx - 1, hy - 7, pal.hair); p.px(hx + 1, hy - 7, pal.hair);
      p.px(hx - 2, hy - 6, pal.hair); p.px(hx, hy - 6, pal.hair);
      p.px(hx + 3, hy - 5, pal.hair);
    } else if (pal.hairStyle === 'bald') {
      p.disc(hx, hy, 5.5, pal.skin, (x, y) => y < hy - 2 && x > hx - 3);
      p.px(hx - 1, hy - 4, '#ffffff');
    }
    if (pal.beard) {
      p.hl(hx, hx + 4, hy + 4, pal.hair);
      p.hl(hx + 1, hx + 3, hy + 5, pal.hair);
    }
    // gezicht
    const ex = hx + 1, ey = hy;
    if (pose.face === 'ouch') {
      p.px(ex, ey - 1, OUT); p.px(ex + 1, ey, OUT); p.px(ex, ey + 1, OUT); p.px(ex + 2, ey - 1, OUT); p.px(ex + 2, ey + 1, OUT);
      p.px(ex + 4, ey - 1, OUT); p.px(ex + 4, ey + 1, OUT);
      p.rect(ex + 2, ey + 3, 2, 2, pal.mouth);
    } else if (pose.face === 'fierce') {
      p.hl(ex, ex + 1, ey - 1, OUT); p.px(ex + 1, ey, OUT);
      p.hl(ex + 3, ex + 4, ey - 1, OUT); p.px(ex + 3, ey, OUT);
      p.hl(ex + 1, ex + 3, ey + 3, pal.mouth);
      p.px(ex - 1, ey + 2, pal.blush);
    } else {
      // blije dichtgeknepen oogjes ^ ^ en een brede glimlach
      p.px(ex - 1, ey, OUT); p.px(ex, ey - 1, OUT); p.px(ex + 1, ey, OUT);
      p.px(ex + 3, ey, OUT); p.px(ex + 4, ey - 1, OUT);
      p.px(ex - 1, ey + 2, pal.blush); p.px(ex + 4, ey + 2, pal.blush);
      p.hl(ex + 1, ex + 3, ey + 3, pal.mouth);
      p.px(ex, ey + 2, pal.mouth);
      p.px(ex + 2, ey + 4, '#e86a5a');
    }
    // ---- voorste arm ----
    const shF = [20 + L, 19 + b];
    p.line(shF[0], shF[1], pose.hf[0], pose.hf[1], pal.shirt, 2);
    p.rect(pose.hf[0] - 1, pose.hf[1] - 1, 3, 3, pal.skin);
    p.px(pose.hf[0] + 1, pose.hf[1] + 1, pal.skinDark);
    return { hand: { x: pose.hf[0] - 16, y: pose.hf[1] - 34 } };
  }

  const ANIMS = { idle: 4, run: 6, jump: 1, fall: 1, attack: 1, down: 1, hurt: 1, dash: 1, cast: 1 };
  S.hero = (palette) => {
    const pal = Object.assign({}, HERO_PAL, palette || {});
    const key = 'hero:' + JSON.stringify(pal);
    if (S.cache[key]) return S.cache[key];
    const frames = {};
    for (const a of Object.keys(ANIMS)) {
      frames[a] = [];
      for (let k = 0; k < ANIMS[a]; k++) {
        frames[a].push(Pix.sprite(32, 36, 16, 34, (p) => paintHero(p, heroPose(a, k), pal)));
      }
    }
    S.cache[key] = frames;
    return frames;
  };

  // ================= Wapens & slag-effecten =================
  function spatula(p) {
    // wijst naar rechts; greep op (2,4)
    p.hl(1, 9, 4, C.woodDk);
    p.hl(2, 8, 3, C.wood);
    p.px(3, 3, C.woodHi);
    p.rect(9, 3, 2, 3, C.ironDk);
    p.rect(11, 1, 6, 7, C.iron);
    p.rect(11, 1, 6, 1, C.ironHi);
    p.rect(11, 1, 1, 7, C.ironHi);
    p.vl(13, 2, 6, C.ironDk);
    p.vl(15, 2, 6, C.ironDk);
    p.hl(12, 16, 7, C.ironDk);
  }

  // Halve-maan-slag in pixels: R = buitenstraal (px), ext = 0..1 uitgezwaaid deel.
  function paintSlash(p, R, ext, down) {
    const c = R + 2;
    const inner = R * 0.6;
    for (let y = -R - 1; y <= R + 1; y++) {
      for (let x = -R - 1; x <= R + 1; x++) {
        const d = Math.hypot(x + 0.5, y + 0.5);
        if (d > R || d < inner) continue;
        let a = Math.atan2(y + 0.5, x + 0.5);
        let t;
        if (down) {
          if (a < Math.PI * 0.1 || a > Math.PI * 0.9) continue;
          t = (a - Math.PI * 0.1) / (Math.PI * 0.8);
          t = 1 - Math.abs(t - 0.5) * 2;
        } else {
          if (a < -Math.PI / 2 || a > Math.PI / 2) continue;
          t = (a + Math.PI / 2) / Math.PI;
          if (t > ext) continue;
          t = t / Math.max(0.01, ext);
        }
        const rr = (d - inner) / (R - inner);
        let col;
        if (rr > 0.78) col = '#ffffff';
        else if (rr > 0.45) col = '#fff4c2';
        else col = '#ffd86a';
        // uitlopende staart: dither richting het begin van de zwaai
        if (t < 0.35 && Pix.bayer(x + c, y + c) > t / 0.35) continue;
        p.px(x + c, y + c, col);
      }
    }
  }
  S.slash = (R, k, down) => {
    R = Math.max(8, Math.round(R));
    const key = 'slash:' + R + ':' + k + ':' + (down ? 1 : 0);
    if (S.cache[key]) return S.cache[key];
    const ext = [0.45, 0.8, 1, 1][k];
    const s = R * 2 + 4;
    const spr = Pix.sprite(s, s, R + 2, R + 2, (p) => paintSlash(p, R, ext, down));
    S.cache[key] = spr;
    return spr;
  };

  // ================= Munten & pickups =================
  S.coinFrames = (big) => {
    const key = 'coin:' + (big ? 1 : 0);
    if (S.cache[key]) return S.cache[key];
    const r = big ? 4.5 : 3.5;
    const s = big ? 12 : 10;
    const widths = [1, 0.7, 0.25, 0.7];
    const fr = widths.map((wk, i) => Pix.sprite(s, s, s / 2, s / 2, (p) => {
      const cx = s / 2, cy = s / 2;
      const rx = Math.max(0.6, r * wk);
      if (wk < 0.3) {
        p.rect(Math.floor(cx) - 1, Math.round(cy - r), 2, Math.round(r * 2), C.goldDk);
        p.vl(Math.floor(cx) - 1, Math.round(cy - r) + 1, Math.round(cy + r) - 2, C.gold);
        return;
      }
      p.ell(cx, cy, rx, r, C.goldDk);
      p.ell(cx, cy, Math.max(0.5, rx - 1), r - 1, C.gold);
      if (wk > 0.9) {
        // "F" van Frietopolis
        p.vl(cx - 1, cy - 2, cy + 1, C.goldDk);
        p.hl(cx - 1, cx + 1, cy - 2, C.goldDk);
        p.px(cx, cy - 0.5, C.goldDk);
        if (big) p.hl(cx - 1, cx, cy - 0.5, C.goldDk);
      }
      p.px(cx - rx + 1, cy - r + 2, C.goldHi);
      if (i !== 2) p.px(cx - rx + 2, cy - r + 1, C.goldHi);
    }));
    S.cache[key] = fr;
    return fr;
  };

  // ================= Bouwer-tabel =================
  const BUILDERS = {
    spatula: () => Pix.sprite(19, 9, 2, 4, spatula),

    // ---- Knakbert-oefenpop: een knakworst op een paal, met een geïrriteerde blik ----
    dummy: () => Pix.sprite(20, 40, 10, 38, (p) => {
      p.rect(9, 22, 2, 15, C.woodDk);
      p.vl(9, 22, 36, C.wood);
      p.rect(4, 35, 12, 3, C.woodDk);
      p.hl(5, 14, 35, C.wood);
      // dwarslat (armen)
      p.rect(3, 15, 14, 2, C.wood);
      p.hl(3, 16, 15, C.woodHi);
      // worst
      p.ell(10, 13, 4.5, 11, '#c86a4a');
      p.ell(10.5, 13, 4, 10.5, '#a84e34', (x) => x >= 11);
      p.ell(9, 10, 1.5, 6, '#e8987a');
      p.px(10, 2, '#7a3020'); p.px(10, 24, '#7a3020');
      // touw
      p.hl(6, 13, 16, '#d8c08a');
      // gezicht
      p.px(8, 9, OUT); p.px(12, 9, OUT);
      p.hl(7, 8, 8, OUT); p.hl(12, 13, 8, OUT);
      p.hl(9, 11, 12, '#5a1a10');
      // vlekje mosterd
      p.px(12, 18, '#e3b22b'); p.px(8, 20, '#e3b22b');
    }),

    // ---- Mayo-Klodder (springer) ----
    mayoIdle0: () => mayoBlob(0),
    mayoIdle1: () => mayoBlob(1),
    mayoJump: () => mayoBlob(2),
    mayoLand: () => mayoBlob(3),

    // ---- Bitterbal-Vleermuis ----
    batHang: () => bat(-1),
    batFly0: () => bat(0),
    batFly1: () => bat(1),
    batFly2: () => bat(2),

    // ---- Kroketten-Kanon (wandgeschut) ----
    kanon: () => Pix.sprite(30, 22, 4, 11, (p) => {
      // muurplaat
      p.rect(1, 2, 6, 18, C.ironDk);
      p.rect(2, 3, 4, 16, C.iron);
      p.px(3, 5, C.ironHi); p.px(3, 16, C.ironHi);
      // loop: een reuzenkroket met ijzeren banden
      p.ell(15, 11, 10, 6, C.kroket);
      p.ell(15, 12, 10, 5, C.kroketDk, (x, y) => y >= 14);
      for (let i = 0; i < 9; i++) p.px(8 + ((i * 7) % 15), 8 + ((i * 5) % 6), C.kroketHi);
      p.rect(9, 5, 2, 12, C.ironDk);
      p.rect(18, 5, 2, 12, C.ironDk);
      p.vl(9, 5, 16, C.iron); p.vl(18, 5, 16, C.iron);
      // monding
      p.rect(24, 7, 4, 9, C.ironDk);
      p.rect(25, 8, 2, 7, '#1a1218');
    }),
    kanonBroken: () => Pix.sprite(30, 22, 4, 11, (p) => {
      p.rect(1, 2, 6, 18, C.ironDk);
      p.rect(2, 3, 4, 16, C.iron);
      p.ell(11, 14, 5, 4, C.kroketDk);
      p.rect(9, 10, 2, 8, C.ironDk);
      p.px(14, 11, C.kroket); p.px(12, 12, C.kroketHi);
    }),
    kroket: () => Pix.sprite(14, 8, 7, 4, (p) => {
      p.ell(7, 4, 6, 2.6, C.kroket);
      p.ell(7, 4.5, 6, 2, C.kroketDk, (x, y) => y >= 5);
      p.px(4, 3, C.kroketHi); p.px(7, 2, C.kroketHi); p.px(10, 3, C.kroketHi);
    }),

    // ---- Frikandel-Bewaker (met pannendeksel-schild) ----
    guardWalk0: () => guard(0),
    guardWalk1: () => guard(1),
    guardWind: () => guard(2),
    guardThrust: () => guard(3),

    // ---- breekbare meubels ----
    table: () => Pix.sprite(30, 16, 15, 15, (p) => {
      p.rect(2, 3, 26, 3, C.woodHi);
      p.hl(2, 27, 3, sh(C.woodHi, 0.3));
      p.hl(2, 27, 5, C.wood);
      p.rect(4, 6, 2, 9, C.woodDk);
      p.rect(24, 6, 2, 9, C.woodDk);
      p.rect(9, 6, 12, 2, C.woodDk);
      // tafellaken met mayovlek
      p.rect(8, 2, 14, 6, '#d8d0c0');
      p.hl(8, 21, 2, '#f3efe2');
      p.px(9, 7, '#b8b0a0'); p.px(13, 7, '#b8b0a0'); p.px(17, 7, '#b8b0a0'); p.px(21, 7, '#b8b0a0');
      p.px(14, 3, C.mayoDk); p.px(15, 3, C.mayoDk);
      // bord met frikandel
      p.rect(11, 1, 6, 2, '#e8e8f0');
      p.rect(12, 0, 4, 1, C.frik);
    }),
    chair: () => Pix.sprite(12, 20, 6, 19, (p) => {
      p.rect(2, 2, 2, 17, C.woodDk);
      p.vl(2, 2, 17, C.wood);
      p.rect(2, 10, 8, 2, C.woodHi);
      p.rect(8, 12, 2, 7, C.woodDk);
      p.rect(3, 12, 1, 7, C.woodDk);
      p.rect(4, 3, 1, 6, C.red);
      p.px(3, 1, C.woodHi);
    }),
    vase: () => Pix.sprite(14, 16, 7, 15, (p) => {
      // saus-pot met mayo
      p.ell(7, 9, 5, 5.5, '#4a6aa8');
      p.ell(7, 10, 5, 4.5, '#2e4a80', (x, y) => x >= 9 || y >= 13);
      p.rect(4, 2, 6, 3, '#4a6aa8');
      p.hl(4, 9, 2, '#7a9ad8');
      p.rect(5, 1, 4, 2, C.mayo);
      p.px(5, 3, C.mayo); p.px(8, 4, C.mayo);
      p.hl(3, 10, 9, '#e8d8a0');
      p.px(4, 7, '#9ab8f0');
    }),
    barrel: () => Pix.sprite(16, 19, 8, 18, (p) => {
      p.ell(8, 9.5, 6.5, 8.5, C.wood);
      p.ell(8, 9.5, 6.5, 8.5, C.woodDk, (x) => x >= 11);
      p.ell(8, 9.5, 6.5, 8.5, C.woodHi, (x) => x <= 3);
      p.hl(2, 13, 4, C.ironDk); p.hl(2, 13, 15, C.ironDk);
      p.hl(2, 13, 9, C.ironDk);
      p.vl(6, 2, 17, C.woodDk); p.vl(10, 2, 17, C.woodDk);
      p.rect(5, 1, 6, 1, C.woodDk);
      // "VET"-stempel
      p.px(5, 11, C.mayo); p.px(7, 11, C.mayo); p.px(6, 12, C.mayo);
    }),
    candelabra: () => Pix.sprite(16, 32, 8, 31, (p) => {
      p.rect(4, 28, 8, 2, C.goldDk);
      p.hl(5, 10, 28, C.gold);
      p.rect(7, 10, 2, 18, C.goldDk);
      p.vl(7, 10, 27, C.gold);
      p.rect(2, 9, 12, 2, C.goldDk);
      p.hl(2, 13, 9, C.gold);
      for (const x of [2, 7, 12]) {
        p.rect(x, 4, 2, 5, C.candle);
        p.vl(x + 1, 4, 8, C.candleDk);
      }
    }),

    // ---- kisten ----
    chestBrons: () => chest(false, false),
    chestBronsOpen: () => chest(true, false),
    chestZilver: () => chest(false, true),
    chestZilverOpen: () => chest(true, true),

    // ---- pickups ----
    frikandel: () => Pix.sprite(16, 7, 8, 6, (p) => {
      p.rect(2, 2, 12, 3, C.frik);
      p.hl(2, 13, 2, C.frikHi);
      p.hl(2, 13, 4, C.frikDk);
      p.px(1, 3, C.frikDk); p.px(14, 3, C.frikDk);
      // speciaal: mayo, curry, uitjes
      p.hl(4, 11, 1, C.mayo);
      p.px(5, 1, '#d8402a'); p.px(8, 1, '#d8402a'); p.px(11, 1, '#d8402a');
      p.px(6, 0, '#f3efe2'); p.px(9, 0, '#f3efe2');
    }),
    sausfles: () => Pix.sprite(9, 14, 4, 13, (p) => {
      p.rect(2, 5, 5, 8, '#3a7fe0');
      p.vl(2, 5, 12, '#7ab0ff');
      p.rect(3, 2, 3, 3, '#e8e8f0');
      p.rect(3, 1, 3, 1, C.red);
      p.rect(3, 8, 3, 3, '#f3efe2');
      p.px(4, 9, '#3a7fe0');
    }),

    // ---- decor-entiteiten ----
    torch: () => Pix.sprite(10, 14, 5, 8, (p) => {
      p.rect(3, 6, 4, 2, C.ironDk);
      p.rect(4, 8, 2, 5, C.wood);
      p.px(4, 8, C.woodHi);
      p.rect(2, 5, 6, 2, C.iron);
      p.hl(2, 7, 5, C.ironHi);
    }),
    flame0: () => flame(0),
    flame1: () => flame(1),
    flame2: () => flame(2),
    candleFlame0: () => Pix.sprite(3, 5, 1, 4, (p) => { p.px(1, 1, C.flameHi); p.px(1, 2, C.flame); p.px(1, 3, C.flameMid); }, { outline: false }),
    candleFlame1: () => Pix.sprite(3, 5, 1, 4, (p) => { p.px(1, 0, C.flameHi); p.px(1, 1, C.flame); p.px(0, 2, C.flame); p.px(1, 2, C.flame); p.px(1, 3, C.flameMid); }, { outline: false }),
    chandelier: () => Pix.sprite(44, 20, 22, 0, (p) => {
      p.vl(22, 0, 7, C.ironDk);
      p.rect(21, 7, 3, 3, C.goldDk);
      p.hl(4, 40, 12, C.goldDk);
      p.hl(4, 40, 11, C.gold);
      p.line(22, 9, 5, 11, C.goldDk);
      p.line(22, 9, 39, 11, C.goldDk);
      p.rect(19, 12, 7, 3, C.goldDk);
      p.hl(19, 25, 12, C.gold);
      p.px(22, 16, C.goldDk);
      for (const x of [4, 13, 22, 31, 39]) {
        p.rect(x, 8, 2, 4, C.candle);
        p.px(x + 1, 10, C.candleDk);
      }
    }),
    lectern: () => Pix.sprite(20, 26, 10, 25, (p) => {
      p.rect(8, 10, 4, 14, C.woodDk);
      p.vl(8, 10, 23, C.wood);
      p.rect(4, 23, 12, 2, C.woodDk);
      p.poly([[2, 9], [18, 5], [18, 9], [2, 12]], C.wood);
      // open dagboek
      p.poly([[3, 7], [10, 5], [10, 9], [3, 11]], '#efe6cc');
      p.poly([[10, 5], [17, 3], [17, 7], [10, 9]], '#e0d4b0');
      p.line(4, 8, 8, 7, '#8a7a5a');
      p.line(11, 6, 15, 5, '#8a7a5a');
      p.line(4, 9, 7, 8, '#8a7a5a');
      p.px(16, 8, C.red); p.px(16, 9, C.red); p.px(16, 10, C.red);
    }),
    takoCar: () => Pix.sprite(52, 28, 26, 27, (p) => {
      // de Asperge 101: een groene asperge op wieltjes
      p.ell(24, 17, 21, 6.5, '#7ab04a');
      p.ell(24, 18, 21, 5.5, '#4e7e2e', (x, y) => y >= 21);
      p.ell(24, 15, 18, 2, '#a8d878', (x, y) => y <= 13);
      // aspergekop
      p.ell(45, 14, 5, 6, '#9a7ab8');
      p.ell(46, 14, 4, 5, '#7a5a98', (x) => x >= 47);
      p.px(44, 11, '#c8b0e0'); p.px(43, 13, '#c8b0e0');
      // schubjes
      for (const x of [12, 20, 28, 36]) { p.px(x, 16, '#4e7e2e'); p.px(x + 1, 15, '#4e7e2e'); }
      // cockpit + Tako de Worsthond
      p.rect(20, 5, 12, 7, '#2a2433');
      p.rect(21, 6, 10, 5, '#9ad0e8');
      p.ell(26, 8, 4, 3, '#8a4a22');
      p.rect(28, 7, 4, 2, '#8a4a22');
      p.px(31, 7, OUT);
      p.px(27, 7, OUT);
      p.rect(23, 5, 2, 4, '#5a2a10');
      // wielen
      for (const x of [11, 37]) {
        p.disc(x, 23, 4, '#2a2433');
        p.disc(x, 23, 2, '#8a8ea0');
        p.px(x, 23, '#cfd3e0');
      }
    }),
    omaRina: () => Pix.sprite(20, 26, 10, 25, (p) => {
      const ghost = '#d8e8ff';
      p.ell(10, 13, 7, 10, ghost);
      p.poly([[3, 15], [17, 15], [17, 24], [14, 21], [11, 24], [8, 21], [5, 24], [3, 21]], ghost);
      p.ell(10, 6, 5, 3, '#b8c8e8');
      p.px(7, 11, '#3a4a6a'); p.px(12, 11, '#3a4a6a');
      p.hl(8, 11, 15, '#8a9ab8');
      p.rect(6, 3, 8, 2, '#a8b8d8');
    }, { outlineColor: '#6a7aa8' })
  };

  function mayoBlob(k) {
    const dims = [[8, 6], [8.5, 5.5], [6, 8], [10, 4.5]][k];
    return Pix.sprite(24, 20, 12, 19, (p) => {
      const [rx, ry] = dims;
      const cy = 19 - ry;
      p.ell(12, cy, rx, ry, C.mayo);
      p.ell(12, cy + 1, rx, ry - 1, C.mayoDk, (x, y) => y >= cy + ry - 2 || x >= 12 + rx - 2);
      p.ell(10, cy - ry * 0.35, rx * 0.4, ry * 0.3, C.mayoHi);
      // druppel bovenop
      p.px(12, cy - ry, C.mayo);
      if (k !== 2) p.px(12, cy - ry - 1, C.mayo);
      // oogjes
      const ey = Math.round(cy - 1);
      p.rect(13, ey, 2, 2, OUT); p.rect(17 - (k === 2 ? 2 : 0), ey, 2, 2, OUT);
      p.px(13, ey, '#ffffff'); p.px(17 - (k === 2 ? 2 : 0), ey, '#ffffff');
      p.hl(14, 16, ey + 3, C.mayoDk2);
    });
  }

  function bat(k) {
    return Pix.sprite(30, 20, 15, 10, (p) => {
      const wingCol = '#4a2a4a', wingHi = '#6e3e66';
      if (k < 0) {
        // hangend, vleugels om zich heen
        p.rect(14, 0, 2, 3, '#3a2a2a');
        p.ell(15, 9, 5, 6, wingCol);
        p.ell(15, 10, 4, 4, C.bitter);
        p.px(13, 11, '#ffdd44'); p.px(17, 11, '#ffdd44');
        return;
      }
      const wy = [-5, 0, 4][k];
      p.poly([[13, 9], [2, 9 + wy], [5, 12 + wy * 0.4], [8, 11], [11, 13]], wingCol);
      p.poly([[17, 9], [28, 9 + wy], [25, 12 + wy * 0.4], [22, 11], [19, 13]], wingCol);
      p.line(13, 9, 3, 9 + wy, wingHi);
      p.line(17, 9, 27, 9 + wy, wingHi);
      // de bitterbal
      p.disc(15, 11, 5, C.bitter);
      p.disc(15, 11, 5, C.bitterDk, (x, y) => y >= 13 || x >= 18);
      p.px(13, 8, C.bitterHi); p.px(16, 9, C.bitterHi); p.px(12, 11, C.bitterHi);
      p.px(17, 13, C.bitterHi);
      // oortjes + ogen + tandjes
      p.px(12, 6, wingCol); p.px(18, 6, wingCol);
      p.px(13, 10, '#ffdd44'); p.px(17, 10, '#ffdd44');
      p.px(14, 13, '#ffffff'); p.px(16, 13, '#ffffff');
    });
  }

  function guard(k) {
    return Pix.sprite(40, 40, 16, 38, (p) => {
      const walk = k === 1;
      // benen
      p.rect(12, 30, 3, 6, C.frikDk);
      p.rect(18, 30, 3, 6, C.frikDk);
      p.rect(walk ? 10 : 11, 36, 5, 2, '#2a1d14');
      p.rect(walk ? 19 : 18, 36, 5, 2, '#2a1d14');
      // lijf: een frikandel in harnas
      p.rect(10, 10, 13, 21, C.frik);
      p.vl(10, 10, 30, C.frikHi);
      p.vl(22, 10, 30, C.frikDk);
      p.px(13, 14, C.frikDk); p.px(19, 22, C.frikDk); p.px(15, 27, C.frikDk);
      // borstplaat
      p.rect(11, 17, 11, 8, C.iron);
      p.hl(11, 21, 17, C.ironHi);
      p.hl(11, 21, 24, C.ironDk);
      p.px(16, 20, C.ironDk);
      // helm (vergiet)
      p.ell(16.5, 9, 7, 5, C.iron);
      p.hl(9, 23, 10, C.ironDk);
      for (const x of [12, 15, 18, 21]) p.px(x, 7, C.ironDk);
      p.px(13, 5, C.ironHi); p.px(14, 5, C.ironHi);
      p.rect(23, 9, 3, 2, C.iron);
      // ogen
      p.px(19, 12, OUT); p.px(21, 12, OUT);
      p.hl(19, 21, 11, OUT);
      // speer (frietvork)
      const reach = k === 3 ? 14 : k === 2 ? -4 : 0;
      const sy = k === 2 ? 15 : 19;
      p.hl(14 + reach, 30 + reach, sy, C.woodDk);
      p.hl(15 + reach, 29 + reach, sy - 1, C.wood);
      p.rect(31 + reach, sy - 3, 1, 7, C.ironHi);
      for (const dy of [-3, 0, 3]) p.hl(32 + reach, 35 + reach, sy + dy, C.ironHi);
      p.px(22, sy, C.frikHi);
      // pannendeksel-schild aan de voorkant (bij de stoot gaat het opzij)
      if (k !== 3) {
        p.ell(25, 22, 4, 8, C.iron);
        p.ell(25, 22, 3, 7, C.ironDk, (x) => x >= 26);
        p.rect(24, 21, 3, 2, C.woodDk);
        p.px(23, 16, C.ironHi); p.px(23, 18, C.ironHi);
        p.vl(22, 17, 27, C.ironHi);
      }
      if (k === 2) {
        p.px(17, 1, '#ff3a2a'); p.px(17, 2, '#ff3a2a'); p.px(17, 4, '#ff3a2a');
      }
    });
  }

  function chest(open, silver) {
    const body = silver ? '#8a8ea0' : C.wood, bodyHi = silver ? '#cfd3e0' : C.woodHi, bodyDk = silver ? '#545868' : C.woodDk;
    const band = silver ? '#3a3e50' : C.goldDk, bandHi = silver ? '#ffffff' : C.gold;
    return Pix.sprite(24, 22, 12, 21, (p) => {
      p.rect(2, 11, 20, 10, body);
      p.hl(2, 21, 11, bodyHi);
      p.hl(2, 21, 20, bodyDk);
      p.rect(2, 11, 2, 10, band); p.rect(20, 11, 2, 10, band);
      p.vl(2, 11, 20, bandHi);
      if (!open) {
        p.rect(2, 5, 20, 6, body);
        p.ell(12, 6, 10, 3, body, (x, y) => y <= 5);
        p.hl(3, 20, 4, bodyHi);
        p.rect(2, 4, 2, 7, band); p.rect(20, 4, 2, 7, band);
        p.rect(10, 9, 4, 5, band);
        p.rect(11, 10, 2, 2, bandHi);
        p.px(11, 12, OUT);
      } else {
        // deksel open + gouden gloed
        p.rect(2, 1, 20, 4, bodyDk);
        p.hl(2, 21, 1, body);
        p.rect(4, 6, 16, 5, '#2a1810');
        p.rect(5, 8, 14, 3, C.gold);
        p.px(7, 7, C.goldHi); p.px(12, 7, C.goldHi); p.px(16, 8, C.goldHi);
        p.rect(10, 11, 4, 3, band);
      }
    });
  }

  function flame(k) {
    return Pix.sprite(9, 12, 4, 11, (p) => {
      const h = [8, 9, 7][k], sway = [0, 1, -1][k];
      p.ell(4.5, 11 - h / 2, 3, h / 2, C.flameDk);
      p.ell(4.5 + sway * 0.5, 11 - h / 2 + 1, 2.2, h / 2 - 1, C.flameMid);
      p.ell(4.5 + sway * 0.5, 11 - h / 2 + 2, 1.3, h / 2 - 2, C.flame);
      p.px(4 + sway, 11 - h + 1, C.flameHi);
      p.px(4, 9, C.flameHi);
    }, { outline: false });
  }

  // ================= Oplevering 2: biomen, teleporters en poorten =================
  Object.assign(BUILDERS, {
    // ---- breekbare meubels van de andere biomen ----
    crate: () => Pix.sprite(18, 18, 9, 17, (p) => {
      p.rect(1, 1, 16, 16, C.woodDk);
      p.rect(2, 2, 14, 14, C.wood);
      p.hl(2, 15, 2, C.woodHi);
      p.line(3, 3, 14, 14, C.woodDk, 2);
      p.line(3, 3, 14, 14, C.woodHi);
      p.hl(2, 15, 8, C.woodDk);
      p.vl(2, 2, 15, C.woodHi);
      for (const [x, y] of [[2, 2], [15, 2], [2, 15], [15, 15]]) p.px(x, y, C.ironHi);
      // stempel van de vishandel: een visje
      p.hl(10, 13, 5, '#1e4a6a'); p.px(14, 4, '#1e4a6a'); p.px(14, 6, '#1e4a6a');
    }),
    urn: () => Pix.sprite(14, 20, 7, 19, (p) => {
      p.ell(7, 12, 6, 6.5, '#8a3aa0');
      p.ell(7, 13, 6, 5.5, '#5a1a70', (x, y) => x >= 9 || y >= 17);
      p.rect(4, 3, 6, 4, '#8a3aa0');
      p.rect(3, 2, 8, 2, '#c9a23a');
      p.hl(3, 10, 2, '#ffd86a');
      p.hl(2, 11, 11, '#c9a23a');
      p.hl(2, 11, 12, '#ffd86a');
      p.px(5, 14, '#ff6ad8'); p.px(6, 15, '#ff6ad8'); p.px(8, 15, '#ff6ad8'); p.px(9, 14, '#ff6ad8');
      p.px(4, 8, '#c86ad8');
      p.rect(5, 18, 4, 1, '#5a1a70');
    }),
    bucket: () => Pix.sprite(14, 14, 7, 13, (p) => {
      p.poly([[1, 4], [12, 4], [11, 13], [2, 13]], '#6a6e7c');
      p.poly([[8, 4], [12, 4], [11, 13], [8, 13]], '#4a4e5c');
      p.vl(2, 5, 12, '#a8acb8');
      p.hl(1, 12, 6, '#3a3e48'); p.hl(2, 11, 11, '#3a3e48');
      p.hl(2, 11, 4, '#e3b22b');
      p.hl(3, 10, 3, '#fff0a0');
      p.line(1, 4, 6, 0, '#8a8ea0');
      p.line(6, 0, 12, 4, '#8a8ea0');
    }),

    // ---- lichtbronnen ----
    lanternWall: () => Pix.sprite(14, 20, 7, 4, (p) => {
      p.rect(0, 3, 7, 2, C.ironDk);
      p.vl(6, 0, 5, C.ironDk);
      p.rect(3, 5, 8, 2, C.ironDk);
      p.rect(3, 7, 8, 9, '#3a2a18');
      p.rect(4, 8, 6, 7, '#ffd27a');
      p.vl(4, 8, 14, '#fff4c0');
      p.vl(7, 8, 14, '#3a2a18');
      p.rect(2, 16, 10, 2, C.ironDk);
      p.hl(2, 11, 16, C.iron);
      p.rect(5, 18, 4, 1, C.ironDk);
    }),
    lanternHang: () => Pix.sprite(12, 18, 6, 0, (p) => {
      p.rect(5, 0, 2, 3, C.ironDk);
      p.rect(2, 3, 8, 2, C.ironDk);
      p.rect(2, 5, 8, 9, '#3a2a18');
      p.rect(3, 6, 6, 7, '#ffd27a');
      p.vl(3, 6, 12, '#fff4c0');
      p.vl(6, 6, 12, '#3a2a18');
      p.rect(1, 14, 10, 2, C.ironDk);
      p.hl(1, 10, 14, C.iron);
      p.px(5, 16, C.ironDk); p.px(6, 16, C.ironDk);
    }),
    cageHang: () => Pix.sprite(12, 18, 6, 0, (p) => {
      p.rect(5, 0, 2, 3, '#5a4a40');
      p.rect(2, 3, 8, 2, '#5a4a40');
      p.rect(3, 5, 6, 9, '#2a1a10');
      p.rect(4, 9, 4, 4, '#ff9a3a');
      p.px(5, 8, '#ffd23f'); p.px(6, 7, '#ffd23f');
      for (const x of [2, 5, 9]) p.vl(x, 5, 14, '#6a5a50');
      p.rect(2, 14, 8, 2, '#5a4a40');
    }),
    brazier: () => Pix.sprite(18, 14, 9, 4, (p) => {
      p.rect(7, 6, 4, 8, '#8a6a1e');
      p.vl(7, 6, 13, '#c9a23a');
      p.poly([[1, 2], [16, 2], [13, 7], [4, 7]], '#c9a23a');
      p.poly([[9, 2], [16, 2], [13, 7], [9, 7]], '#8a6a1e');
      p.hl(1, 16, 2, '#ffd86a');
      p.hl(2, 15, 1, '#3a1a3a');
      p.px(5, 4, '#ff6ad8'); p.px(12, 4, '#ff6ad8');
      p.rect(4, 12, 10, 2, '#8a6a1e');
    }),
    brazierHang: () => Pix.sprite(18, 12, 9, 0, (p) => {
      p.line(2, 6, 9, 0, '#c9a23a');
      p.line(15, 6, 9, 0, '#c9a23a');
      p.poly([[1, 6], [16, 6], [13, 11], [4, 11]], '#c9a23a');
      p.poly([[9, 6], [16, 6], [13, 11], [9, 11]], '#8a6a1e');
      p.hl(1, 16, 6, '#ffd86a');
      p.hl(2, 15, 5, '#3a1a3a');
      p.px(6, 8, '#ff6ad8'); p.px(11, 8, '#ff6ad8');
    }),
    pinkFlame0: () => pinkFlame(0),
    pinkFlame1: () => pinkFlame(1),
    pinkFlame2: () => pinkFlame(2),

    // ---- Frietportaal (teleporter) ----
    telePad: () => Pix.sprite(48, 16, 24, 15, (p) => {
      p.poly([[2, 8], [45, 8], [42, 15], [5, 15]], '#4a4458');
      p.poly([[24, 8], [45, 8], [42, 15], [24, 15]], '#36304a');
      p.rect(2, 6, 44, 3, '#7a7092');
      p.hl(2, 45, 6, '#a89ec0');
      // runen van gestolde mayo
      for (const x of [8, 16, 31, 39]) { p.rect(x, 10, 2, 3, '#f3e8c0'); p.px(x + 2, 11, '#f3e8c0'); }
      p.rect(21, 10, 6, 3, '#ffd23f');
      p.hl(22, 25, 11, '#fff6c0');
      // twee frietvork-pilaartjes
      for (const x of [3, 42]) {
        p.rect(x, 0, 3, 6, '#545868');
        p.vl(x, 0, 5, '#8a8ea0');
        p.px(x + 1, 0, '#ffd23f');
      }
    }),

    // ---- Baasdeur ----
    bossDoor: () => Pix.sprite(56, 70, 28, 69, (p) => {
      // stenen boog
      p.rect(0, 14, 56, 56, '#3e3650');
      p.ell(28, 16, 28, 16, '#3e3650', (x, y) => y < 16);
      p.rect(2, 16, 52, 54, '#5a5070');
      p.ell(28, 16, 26, 14, '#5a5070', (x, y) => y < 16);
      for (let y = 22; y < 68; y += 8) { p.hl(2, 6, y, '#3e3650'); p.hl(49, 53, y, '#3e3650'); }
      // deurvleugels
      p.rect(7, 18, 42, 52, '#3a1e10');
      p.ell(28, 18, 21, 12, '#3a1e10', (x, y) => y < 18);
      for (let x = 10; x < 48; x += 6) p.vl(x, 8, 69, '#2a140a');
      p.vl(28, 7, 69, OUT);
      p.rect(7, 30, 42, 4, '#545868'); p.hl(7, 48, 30, '#8a8ea0');
      p.rect(7, 54, 42, 4, '#545868'); p.hl(7, 48, 54, '#8a8ea0');
      for (let x = 9; x < 48; x += 5) { p.px(x, 32, '#cfd3e0'); p.px(x, 56, '#cfd3e0'); }
      // zegel van gestolde mayo met een kroon van de Vettige Vier
      p.disc(28, 44, 9, OUT);
      p.disc(28, 44, 8, '#f3e8c0');
      p.disc(28, 45, 6, '#d8c88a');
      p.poly([[22, 46], [22, 40], [25, 43], [28, 38], [31, 43], [34, 40], [34, 46]], '#b07a12');
      p.hl(22, 34, 46, '#f6c431');
      p.px(28, 41, '#c0302a');
      // druipende mayo
      for (const [x, l] of [[20, 5], [24, 8], [33, 4], [37, 7]]) { p.vl(x, 52, 52 + l, '#f3e8c0'); p.px(x, 53 + l, '#d8c88a'); }
      // schedel-sluitstuk
      p.disc(28, 6, 4, '#e8e0c8');
      p.px(26, 6, OUT); p.px(30, 6, OUT); p.hl(27, 29, 9, '#a8a088');
    }),

    // ---- De grote poort naar de Bunker van Patat Jap ----
    bunkerGate: () => Pix.sprite(52, 72, 26, 71, (p) => {
      p.rect(0, 10, 52, 62, '#2c2c36');
      p.ell(26, 12, 26, 12, '#2c2c36', (x, y) => y < 12);
      p.rect(3, 12, 46, 60, '#4a4a56');
      p.ell(26, 12, 23, 10, '#4a4a56', (x, y) => y < 12);
      p.rect(7, 16, 38, 56, '#18181e');
      p.ell(26, 16, 19, 9, '#18181e', (x, y) => y < 16);
      // ijzeren valhek
      for (let x = 10; x < 44; x += 5) { p.vl(x, 8, 71, '#545868'); p.vl(x + 1, 8, 71, '#3a3a44'); }
      for (const y of [24, 40, 56]) { p.hl(7, 44, y, '#6a6a78'); p.hl(7, 44, y + 1, '#3a3a44'); }
      // paars embleem van Patat Jap
      p.disc(26, 34, 6, '#40206a');
      p.disc(26, 34, 4, '#6a3aa0');
      p.px(25, 33, '#d8b0ff');
      p.px(26, 30, '#b06cff'); p.px(22, 34, '#b06cff'); p.px(30, 34, '#b06cff'); p.px(26, 38, '#b06cff');
      // vier lege zegelkassen (worden bij een verslagen baas verlicht)
      for (const x of [9, 19, 33, 43]) {
        p.rect(x - 3, 2, 6, 6, '#3a3a44');
        p.rect(x - 2, 3, 4, 4, '#18181e');
      }
    })
  });

  function pinkFlame(k) {
    return Pix.sprite(9, 12, 4, 11, (p) => {
      const sway = [0, 1, -1][k], hgt = [10, 9, 11][k];
      p.ell(4, 8, 3.5, 3.5, '#8a2aa0');
      p.poly([[1, 8], [7, 8], [4 + sway, 11 - hgt]], '#8a2aa0');
      p.ell(4, 8, 2.5, 2.5, '#ff6ad8');
      p.poly([[2, 8], [6, 8], [4 + sway, 12 - hgt]], '#ff6ad8');
      p.ell(4, 9, 1.5, 1.5, '#ffd8f4');
    }, { outline: false });
  }

  S.BUILDERS = BUILDERS;
  S.get = (name) => {
    if (!S.cache[name]) {
      if (!BUILDERS[name]) throw new Error('Onbekende sprite: ' + name);
      S.cache[name] = BUILDERS[name]();
    }
    return S.cache[name];
  };

  // ================= Spreuk-iconen (16x16) =================
  const ICONS = {
    frietwerpmes(p) {
      for (const [x, y] of [[3, 12], [6, 10]]) {
        p.line(x, y, x + 7, y - 7, '#c98a1e', 3);
        p.line(x, y, x + 7, y - 7, '#f6c945', 1);
      }
      p.px(13, 2, '#fff1a8');
    },
    bamischijf(p) {
      p.disc(8, 8, 6.5, '#e08a2c');
      p.ring(8, 8, 4, '#f2b04f');
      p.px(7, 7, '#7a3e12'); p.px(10, 9, '#7a3e12'); p.px(6, 10, '#7a3e12');
      p.px(9, 5, '#f7d36b');
    },
    sambalcirkel(p) {
      p.ring(8, 8, 5, '#ff7a4a');
      for (const [x, y] of [[8, 2], [14, 8], [8, 14], [2, 8]]) {
        p.disc(x, y, 2, '#d92b1c');
        p.px(x - 1, y - 1, '#ffb08a');
      }
    },
    bitterbalboemerang(p) {
      for (let a = -2.4; a < 0.9; a += 0.15) p.px(8 + Math.cos(a) * 6, 8 + Math.sin(a) * 6, '#ffd86a');
      p.disc(10, 11, 3.5, C.bitter);
      p.px(9, 10, C.bitterHi); p.px(11, 12, C.bitterDk);
    },
    breakdancezaag(p) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        p.line(8, 8, 8 + Math.cos(a) * 7, 8 + Math.sin(a) * 7, C.frik, 2);
      }
      p.disc(8, 8, 2.5, '#f3efe2');
    },
    flesdoppenstorm(p) {
      const caps = [[5, 10, '#c9302c'], [11, 11, '#2c6fc9'], [8, 5, '#e3b22b']];
      for (const [x, y, c] of caps) {
        p.disc(x, y, 3.5, c);
        p.disc(x, y, 1.5, Pix.shade(c, 0.4));
      }
    },
    koudfrituurvet(p) {
      p.ell(8, 9, 5, 6, '#e3c05a');
      p.poly([[8, 1], [12, 7], [4, 7]], '#e3c05a');
      p.line(3, 9, 13, 9, '#dff4ff');
      p.line(8, 4, 8, 14, '#dff4ff');
      p.line(5, 6, 11, 12, '#dff4ff');
      p.line(11, 6, 5, 12, '#dff4ff');
    },
    mayowaaier(p) {
      for (const [x, y] of [[4, 4], [11, 8], [4, 12]]) {
        p.ell(x + 1, y, 3, 2, C.mayo);
        p.px(x + 2, y - 1, C.mayoHi);
        p.px(x, y + 1, C.mayoDk);
      }
    }
  };
  S.ICONS = ICONS;
  S.icon = (id) => {
    const key = 'icon:' + id;
    if (!S.cache[key]) S.cache[key] = Pix.sprite(18, 18, 9, 9, (p) => { if (ICONS[id]) ICONS[id](p); });
    return S.cache[key];
  };

  // ================= projectiel-sprites =================
  const PROJ = {
    fry: () => Pix.sprite(18, 6, 9, 3, (p) => {
      p.rect(1, 1, 15, 4, '#e8b83a');
      p.hl(1, 15, 1, '#fff1a8');
      p.hl(1, 15, 4, '#c98a1e');
      p.rect(15, 1, 2, 4, '#c98a1e');
    }),
    bami0: () => bami(0),
    bami1: () => bami(1),
    sambal: () => Pix.sprite(14, 14, 7, 7, (p) => {
      p.disc(7, 7, 5.5, '#d92b1c');
      p.disc(6, 6, 3, '#ff7a4a');
      p.px(5, 4, '#ffffff'); p.px(4, 5, '#ffd0b0');
    }),
    bitterbal: () => Pix.sprite(16, 16, 8, 8, (p) => {
      p.disc(8, 8, 6.5, C.bitter);
      p.disc(8, 8, 6.5, C.bitterDk, (x, y) => x + y > 18);
      for (const [x, y] of [[6, 5], [9, 7], [5, 9], [10, 11], [8, 4]]) p.px(x, y, C.bitterHi);
      p.px(5, 4, '#ffe8c0');
    }),
    zaag: () => Pix.sprite(40, 40, 20, 20, (p) => {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const x = 20 + Math.cos(a) * 12, y = 20 + Math.sin(a) * 12;
        const tx = -Math.sin(a), ty = Math.cos(a);
        p.line(x - tx * 5, y - ty * 5, x + tx * 5, y + ty * 5, C.frik, 4);
        p.line(x - tx * 4 - Math.cos(a), y - ty * 4 - Math.sin(a), x + tx * 4 - Math.cos(a), y + ty * 4 - Math.sin(a), C.frikHi, 1);
      }
      p.disc(20, 20, 4, '#f3efe2');
      p.disc(20, 20, 2, '#cfc6ae');
    }),
    capR: () => cap('#c9302c'),
    capB: () => cap('#2c6fc9'),
    capY: () => cap('#e3b22b'),
    capG: () => cap('#3aa04a'),
    mayo: () => Pix.sprite(14, 10, 7, 5, (p) => {
      p.ell(7, 5, 6, 3.6, C.mayo);
      p.ell(6, 6, 4, 2, C.mayoDk);
      p.px(9, 3, '#ffffff'); p.px(10, 3, '#ffffff');
    }),
    mayoEnemy: () => Pix.sprite(16, 12, 8, 6, (p) => {
      p.ell(8, 6, 7, 4.6, '#f6eab4');
      p.ell(7, 7, 5, 2.6, '#e9d27a');
      p.px(10, 3, '#ffffff'); p.px(11, 3, '#ffffff');
      p.px(5, 5, OUT); p.px(9, 5, OUT);
    }),
    ice: () => Pix.sprite(14, 14, 7, 7, (p) => {
      p.line(1, 7, 13, 7, '#dff4ff');
      p.line(7, 1, 7, 13, '#dff4ff');
      p.line(3, 3, 11, 11, '#a8dcff');
      p.line(11, 3, 3, 11, '#a8dcff');
    }, { outline: false })
  };
  function bami(k) {
    return Pix.sprite(22, 22, 11, 11, (p) => {
      p.disc(11, 11, 9, '#e08a2c');
      p.disc(11, 11, 9, '#b8641a', (x, y) => x + y > 26);
      p.ring(11, 11, 6, '#f2b04f');
      const off = k ? 1 : 0;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + off * 0.8;
        p.line(11, 11, 11 + Math.cos(a) * 7, 11 + Math.sin(a) * 7, '#f7d36b');
      }
      for (const [x, y] of [[8, 7], [14, 9], [9, 14], [13, 15], [6, 11]]) p.px(x, y, '#7a3e12');
    });
  }
  function cap(col) {
    return Pix.sprite(14, 14, 7, 7, (p) => {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const r = i % 2 ? 5.5 : 4.5;
        p.px(7 + Math.cos(a) * r, 7 + Math.sin(a) * r, Pix.shade(col, -0.3));
      }
      p.disc(7, 7, 4.5, col);
      p.disc(7, 7, 2, Pix.shade(col, 0.45));
    });
  }
  S.proj = (name) => {
    const key = 'proj:' + name;
    if (!S.cache[key]) S.cache[key] = PROJ[name]();
    return S.cache[key];
  };

  S.init = () => {
    S.hero(null);
    for (const n of Object.keys(BUILDERS)) S.get(n);
    for (const n of Object.keys(PROJ)) S.proj(n);
    for (const id of Object.keys(ICONS)) S.icon(id);
    S.coinFrames(false);
    S.coinFrames(true);
  };

  FL.Sprites = S;
})(window.FL = window.FL || {});
