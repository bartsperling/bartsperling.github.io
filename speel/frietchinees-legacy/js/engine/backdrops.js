// Frietchinees Legacy — engine/backdrops.js
// Pixel-art-achtergronden (480x270), procedureel geschilderd en gecachet:
// titelscherm (nachtlucht, bitterbalmaan, Frietopolis, het Mayonaiseslot met puntzak-torens
// en druipende mayo-kantelen, voorgrondheuvel) en het kerkhof voor het doodsscherm.
(function (FL) {
  'use strict';
  const U = FL.U;
  const Pix = FL.Pix;
  const OUT = Pix.OUT;
  const W = 480, H = 270;
  const B = {};
  let cacheTitle = null, cacheGrave = null;

  function painter() { const c = Pix.canvas(W, H); return [c, new Pix.Painter(c)]; }

  // verticale lucht in banden met ordered dithering ertussen
  function sky(p, cols, y0, y1) {
    const n = cols.length - 1;
    for (let y = y0; y < y1; y++) {
      const k = ((y - y0) / (y1 - y0)) * n;
      const i = Math.min(n - 1, Math.floor(k));
      const f = k - i;
      for (let x = 0; x < W; x++) p.px(x, y, Pix.bayer(x, y) < f ? cols[i + 1] : cols[i]);
    }
  }

  function stars(p, rng, n, maxY) {
    for (let i = 0; i < n; i++) {
      const x = rng.int(0, W - 1), y = rng.int(0, maxY);
      const c = rng.chance(0.2) ? '#fff6d0' : rng.chance(0.5) ? '#a898d8' : '#6a5a98';
      p.px(x, y, c);
      if (c === '#fff6d0' && rng.chance(0.4)) { p.px(x - 1, y, '#6a5a98'); p.px(x + 1, y, '#6a5a98'); p.px(x, y - 1, '#6a5a98'); p.px(x, y + 1, '#6a5a98'); }
    }
  }

  // De maan is een bitterbal: korstig, goudbruin, met kruimels.
  function bitterbalMoon(p, cx, cy, r, rng) {
    for (let k = 3; k >= 1; k--) {
      p.disc(cx, cy, r + k * 4, `rgba(120,80,140,${0.07 * (4 - k)})`, (x, y) => Pix.bayer(x, y) < 0.6);
    }
    p.disc(cx, cy, r + 1, OUT);
    p.disc(cx, cy, r, '#c88a48');
    p.disc(cx, cy, r, '#9a6030', (x, y) => (x - cx) + (y - cy) * 0.8 > r * 0.45);
    p.disc(cx - r * 0.25, cy - r * 0.25, r * 0.55, '#e0a860', (x, y) => Pix.bayer(x, y) < 0.7);
    for (let i = 0; i < 40; i++) {
      const a = rng.range(0, Math.PI * 2), d = rng.range(0, r - 2);
      const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
      p.px(x, y, rng.chance(0.5) ? '#f0c878' : '#6e4220');
    }
    p.px(cx - r * 0.5, cy - r * 0.5, '#fff0c0');
    p.px(cx - r * 0.5 + 1, cy - r * 0.5, '#fff0c0');
  }

  // ---------- Het Mayonaiseslot ----------
  const NIGHT = {
    stone: '#3a3050', stoneDk: '#2a2238', stoneHi: '#4e4268', mayo: '#cfc290', mayoDk: '#8a7e58',
    roof: '#6a2430', roofHi: '#a8463a', roofStripe: '#c8b890', fries: '#c8a040', window: '#ffb04a', windowDk: '#a85a1a',
    cliff: '#1c1428', cliffHi: '#2a2038', flag: '#e3b22b'
  };
  const DAY = {
    stone: '#8a80a8', stoneDk: '#6a6088', stoneHi: '#b0a8c8', mayo: '#fff6d0', mayoDk: '#d8c88a',
    roof: '#c03a3a', roofHi: '#e86a4a', roofStripe: '#fff0d0', fries: '#ffd23f', window: '#ffe0a0', windowDk: '#d89a4a',
    cliff: '#4a3e60', cliffHi: '#6a5e80', flag: '#ffd23f'
  };

  function castle(P, seed) {
    const [c, p] = painter();
    const rng = new U.RNG(seed);
    const windows = [];
    // rots
    p.poly([[200, 270], [232, 214], [262, 196], [300, 192], [470, 190], [480, 196], [480, 270]], OUT);
    p.poly([[204, 270], [235, 216], [264, 198], [300, 194], [470, 192], [478, 198], [478, 270]], P.cliff);
    for (let i = 0; i < 60; i++) {
      const x = rng.int(230, 476), y = rng.int(200, 268);
      if (y > 270 - (x - 200) * 1.6 + 60) p.hl(x, x + rng.int(2, 6), y, P.cliffHi);
    }
    const wall = (x, y, w, h) => {
      p.rect(x - 1, y - 1, w + 2, h + 2, OUT);
      p.rect(x, y, w, h, P.stone);
      p.rect(x, y, 2, h, P.stoneHi);
      p.rect(x + w - 3, y, 3, h, P.stoneDk);
      for (let yy = y + 5; yy < y + h; yy += 6) {
        const off = ((yy / 6) | 0) % 2 ? 4 : 0;
        p.hl(x + 2, x + w - 4, yy, P.stoneDk);
        for (let xx = x + off; xx < x + w - 3; xx += 8) p.px(xx, yy - 3, P.stoneDk);
      }
    };
    const crenel = (x, y, w) => {
      for (let xx = x; xx < x + w - 3; xx += 6) {
        p.rect(xx - 1, y - 5, 5, 6, OUT);
        p.rect(xx, y - 4, 3, 5, P.stone);
        p.px(xx, y - 4, P.mayo);
        p.px(xx + 1, y - 4, P.mayo);
      }
      // mayo-laag over de kantelen, druipend
      p.hl(x, x + w - 1, y, P.mayo);
      p.hl(x, x + w - 1, y + 1, P.mayoDk);
      for (let xx = x + 2; xx < x + w - 2; xx += rng.int(3, 7)) {
        const len = rng.int(1, 6);
        p.vl(xx, y + 1, y + 1 + len, P.mayoDk);
        p.px(xx, y + 2 + len, P.mayo);
      }
    };
    const win = (x, y, tall) => {
      p.rect(x - 1, y - 1, 5, tall + 2, OUT);
      p.rect(x, y, 3, tall, P.window);
      p.px(x + 1, y, P.windowDk);
      p.hl(x, x + 2, y + tall - 1, P.windowDk);
      windows.push([x + 1, y + (tall >> 1)]);
    };
    // puntzak-dak met friet erin
    const coneRoof = (cx, y, w, h) => {
      p.poly([[cx - w / 2 - 1, y + 1], [cx, y - h - 1], [cx + w / 2 + 1, y + 1]], OUT);
      p.poly([[cx - w / 2, y], [cx, y - h], [cx + w / 2, y]], P.roof);
      for (let k = 1; k < 5; k++) {
        const t = k / 5;
        p.line(cx - w / 2 + w * t, y - 1, cx + (t - 0.5) * w * 0.25, y - h * 0.75, P.roofStripe);
      }
      for (let yy = y - h + 3; yy < y; yy++) {
        const half = ((yy - (y - h)) / h) * (w / 2);
        if ((yy & 3) === 0) p.hl(cx - half + 1, cx + half - 1, yy, P.roofHi);
      }
      // friet steekt uit de punt
      for (const dx of [-2, 0, 2]) p.vl(cx + dx, y - h - 6 + Math.abs(dx), y - h + 1, P.fries);
      p.px(cx, y - h - 7, OUT);
      // vlaggetje
      p.vl(cx + 5, y - h - 14, y - h - 4, OUT);
      p.rect(cx + 6, y - h - 14, 6, 3, P.flag);
      p.px(cx + 12, y - h - 13, P.flag);
    };
    // achterste muren
    wall(282, 136, 170, 58);
    crenel(282, 136, 170);
    // hoofdtoren
    wall(334, 66, 40, 72);
    crenel(334, 66, 40);
    coneRoof(354, 62, 48, 40);
    // zijtorens
    wall(262, 104, 30, 90);
    crenel(262, 104, 30);
    coneRoof(277, 100, 36, 28);
    wall(430, 92, 30, 102);
    crenel(430, 92, 30);
    coneRoof(445, 88, 36, 32);
    // ramen
    win(272, 118, 6); win(276, 150, 6); win(440, 108, 6); win(444, 140, 6); win(442, 170, 6);
    win(346, 80, 8); win(358, 80, 8); win(352, 104, 6);
    win(300, 150, 5); win(316, 158, 5); win(392, 150, 5); win(408, 160, 5); win(380, 168, 5);
    // poort
    p.rect(343, 168, 22, 27, OUT);
    p.ell(354, 170, 11, 7, OUT);
    p.rect(345, 170, 18, 25, '#1a1018');
    p.ell(354, 171, 9, 6, '#1a1018');
    for (let xx = 347; xx < 362; xx += 3) p.vl(xx, 166, 194, P.stoneDk);
    // mayo die langs de muren omlaag loopt
    for (let i = 0; i < 18; i++) {
      const x = rng.int(286, 448), y0 = rng.int(140, 170), len = rng.int(4, 18);
      p.vl(x, y0, y0 + len, P.mayoDk);
      p.px(x, y0 + len + 1, P.mayo);
    }
    return { img: c, windows };
  }

  function city(rng) {
    const [c, p] = painter();
    const chimneys = [];
    const base = 206;
    p.poly([[0, 200], [60, 186], [140, 192], [210, 182], [260, 196], [260, 270], [0, 270]], '#160c26');
    let x = 0;
    while (x < 250) {
      const w = rng.int(14, 26), h = rng.int(18, 46);
      p.rect(x, base - h, w, h + 70, '#1a1030');
      p.hl(x, x + w - 1, base - h, '#2a1a40');
      if (rng.chance(0.5)) {
        // puntdakje
        p.poly([[x - 1, base - h], [x + w / 2, base - h - rng.int(6, 12)], [x + w, base - h]], '#1a1030');
      }
      for (let yy = base - h + 4; yy < base + 10; yy += 6) {
        for (let xx = x + 3; xx < x + w - 2; xx += 5) {
          if (rng.chance(0.35)) p.px(xx, yy, rng.chance(0.7) ? '#ffb04a' : '#e08a2a');
        }
      }
      if (rng.chance(0.55)) {
        const cx = x + rng.int(3, w - 5);
        p.rect(cx, base - h - 9, 4, 9, '#120a22');
        p.hl(cx, cx + 3, base - h - 9, '#2a1a40');
        chimneys.push([cx * 2 + 4, (base - h - 10) * 2]);
      }
      x += w + rng.int(0, 4);
    }
    return { img: c, chimneys };
  }

  function foreground(rng) {
    const [c, p] = painter();
    // heuvel linksonder waar de held staat
    p.poly([[0, 214], [60, 208], [140, 214], [190, 230], [230, 270], [0, 270]], OUT);
    p.poly([[0, 216], [60, 210], [140, 216], [188, 232], [226, 270], [0, 270]], '#141c14');
    p.poly([[0, 230], [120, 228], [200, 270], [0, 270]], '#0e140e');
    for (let x = 0; x < 200; x++) {
      const y = x < 60 ? 216 - (x / 60) * 6 : x < 140 ? 210 + ((x - 60) / 80) * 6 : 216 + ((x - 140) / 48) * 16;
      if (rng.chance(0.35)) p.vl(x, y - rng.int(1, 3), y, '#2a3a20');
    }
    // pad naar het slot
    p.poly([[150, 270], [170, 238], [196, 236], [190, 270]], '#2a2418');
    p.hl(170, 195, 236, '#3a3222');
    // wegwijzer
    p.rect(197, 210, 2, 26, '#3a2414');
    p.rect(186, 208, 22, 8, OUT);
    p.rect(187, 209, 20, 6, '#6a4424');
    p.hl(187, 206, 209, '#8a5a30');
    p.poly([[207, 208], [212, 212], [207, 216]], OUT);
    p.poly([[207, 209], [210, 212], [207, 215]], '#6a4424');
    p.hl(190, 202, 212, '#d8c88a');
    // vettige grassprieten op de voorgrond
    for (let x = 0; x < 230; x += 2) {
      if (rng.chance(0.5)) p.vl(x, 262 - rng.int(0, 5), 270, '#0a100a');
    }
    return c;
  }

  B.title = () => {
    if (cacheTitle) return cacheTitle;
    const rng = new U.RNG(4242);
    const [skyC, sp] = painter();
    sky(sp, ['#07040f', '#0e0820', '#1a0e32', '#2c1644', '#42204e', '#5a2c50'], 0, 230);
    sp.rect(0, 230, W, 40, '#5a2c50');
    stars(sp, rng, 140, 170);
    bitterbalMoon(sp, 400, 46, 19, rng);
    // verre bergen
    sp.poly([[0, 196], [40, 176], [90, 188], [150, 166], [210, 184], [270, 170], [330, 182], [400, 168], [480, 180], [480, 230], [0, 230]], '#1e1234');
    const night = castle(NIGHT, 77);
    const day = castle(DAY, 77);
    cacheTitle = {
      sky: skyC,
      castleNight: night.img,
      castleDay: day.img,
      windows: night.windows,
      city: city(rng),
      fore: foreground(rng)
    };
    return cacheTitle;
  };

  // pixel-wolk
  B.cloud = (w, h, seed) => {
    const c = Pix.canvas(w, h);
    const p = new Pix.Painter(c);
    const rng = new U.RNG(seed);
    for (let i = 0; i < 6; i++) {
      const cx = rng.range(w * 0.2, w * 0.8), cy = rng.range(h * 0.45, h * 0.65);
      p.ell(cx, cy, rng.range(w * 0.15, w * 0.3), rng.range(h * 0.25, h * 0.45), '#1c1230');
    }
    for (let i = 0; i < 4; i++) {
      const cx = rng.range(w * 0.25, w * 0.75), cy = rng.range(h * 0.35, h * 0.5);
      p.ell(cx, cy, rng.range(w * 0.1, w * 0.2), rng.range(h * 0.2, h * 0.3), '#2a1c40', (x, y) => Pix.bayer(x, y) < 0.6);
    }
    return c;
  };

  // ---------- kerkhof ----------
  B.graveyard = () => {
    if (cacheGrave) return cacheGrave;
    const rng = new U.RNG(1313);
    const [c, p] = painter();
    sky(p, ['#05040c', '#0c0a1c', '#16122c', '#221a3a', '#2e2244'], 0, 210);
    p.rect(0, 210, W, 60, '#2e2244');
    stars(p, rng, 90, 140);
    bitterbalMoon(p, 92, 54, 16, rng);
    p.poly([[0, 196], [80, 182], [170, 192], [260, 178], [360, 190], [480, 176], [480, 240], [0, 240]], '#140e22');
    // kale boom
    const branch = (x, y, a, len, w) => {
      if (len < 4) return;
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      p.line(x, y, x2, y2, '#0a0812', w);
      branch(x2, y2, a - rng.range(0.3, 0.6), len * 0.68, Math.max(1, w - 1));
      branch(x2, y2, a + rng.range(0.3, 0.6), len * 0.62, Math.max(1, w - 1));
    };
    branch(420, 236, -Math.PI / 2 - 0.1, 34, 4);
    // hek
    for (let x = 0; x < W; x += 7) {
      p.vl(x, 206, 232, '#0e0a16');
      p.px(x, 205, '#0e0a16');
    }
    p.hl(0, W - 1, 212, '#0e0a16');
    p.hl(0, W - 1, 226, '#0e0a16');
    // grafjes op de achtergrond
    for (let i = 0; i < 9; i++) {
      const x = rng.int(10, 460), h = rng.int(10, 18), w = rng.int(8, 12);
      if (x > 170 && x < 310) continue;
      p.rect(x - 1, 236 - h - 1, w + 2, h + 2, OUT);
      p.rect(x, 236 - h, w, h, '#3a3448');
      p.ell(x + w / 2, 236 - h, w / 2, 3, '#3a3448');
      p.vl(x, 236 - h, 235, '#4e4860');
      p.hl(x + 2, x + w - 3, 236 - h + 4, '#2a2436');
    }
    // grond
    p.rect(0, 236, W, 34, OUT);
    p.rect(0, 237, W, 33, '#141c14');
    for (let x = 0; x < W; x++) if (rng.chance(0.4)) p.vl(x, 237 - rng.int(1, 3), 237, '#1e2a1a');
    p.dither(0, 244, W, 26, '#0e140e', 0.5);
    // mist
    for (let y = 222; y < 250; y++) p.dither(0, y, W, 1, 'rgba(150,150,190,0.18)', 0.35 - Math.abs(y - 236) / 60);
    cacheGrave = c;
    return c;
  };

  // De grafsteen: een staande kroket van steen.
  B.tombstone = () => {
    const w = 150, h = 170;
    const c = Pix.canvas(w + 4, h + 4);
    const p = new Pix.Painter(c);
    const cx = (w + 4) / 2;
    p.rect(cx - 60, 48, 120, h - 46, OUT);
    p.ell(cx, 50, 61, 48, OUT);
    p.rect(cx - 59, 50, 118, h - 50, '#6e6880');
    p.ell(cx, 50, 59, 46, '#6e6880');
    p.ell(cx, 50, 59, 46, '#8a849c', (x, y) => x < cx - 40);
    p.rect(cx - 59, 50, 19, h - 52, '#8a849c');
    p.rect(cx + 44, 50, 15, h - 52, '#585268');
    // kroket-korstjes
    const rng = new U.RNG(99);
    for (let i = 0; i < 90; i++) {
      const x = rng.int(cx - 56, cx + 56), y = rng.int(10, h - 6);
      p.px(x, y, rng.chance(0.5) ? '#5a546a' : '#9a94ac');
    }
    // binnenrand
    p.ring(cx, 52, 50, '#5a546a');
    p.rect(cx - 50, 52, 1, h - 60, '#5a546a');
    p.rect(cx + 50, 52, 1, h - 60, '#5a546a');
    // barst
    p.line(cx + 36, 20, cx + 30, 40, '#3a3448');
    p.line(cx + 30, 40, cx + 38, 56, '#3a3448');
    // mos
    for (let i = 0; i < 26; i++) p.px(rng.int(cx - 60, cx + 60), rng.int(h - 8, h), rng.chance(0.5) ? '#3a5a2a' : '#4e7a3a');
    return c;
  };

  FL.Backdrops = B;
})(window.FL = window.FL || {});
