// Frietchinees Legacy — game/biomes.js
// De vier biomen van het kasteel (Rogue Legacy: kasteel / bos / toren / donkere kerker), elk met
// palet, muziek, moeilijkheid, vijandtabel, breekbare meubels, lichtbronnen en eigen muurdecor.
// dress() kleedt een kamer aan: de knooppunten uit de templates ('foe', 'prop', 'light', 'hang')
// worden concrete spawns en lege muurvlakken krijgen bioom-decor (ramen, netten, muurschilderingen,
// celtralies...). Alles is deterministisch per kamer-seed.
(function (FL) {
  'use strict';
  const TILE = FL.TILE;
  const Pix = FL.Pix;
  const OUT = Pix.OUT;
  const TP = FL.TILE_PX;

  // ------------------------------------------------------------------
  // Bioom-definities
  // ------------------------------------------------------------------
  const LIST = [
    {
      code: 'C', id: 'mayonaiseslot', palette: 'mayonaiseslot', music: 'castle', dark: false, enemyScale: 1,
      short: 'Mayonaiseslot', name: 'Het Mayonaiseslot', sub: 'Glibberige mayolagen en druipende kantelen', boss: 'smeltor',
      color: '#ffd23f', map: '#6a5a8a', mapHi: '#9a8ac0', mapCur: '#b8a8e0',
      foes: {
        ground: [['guard', 1], ['mayo', 1.2], ['knakbert', 0.9], ['pup', 0.5], ['vorkval', 0.3]],
        air: [['bat', 1], ['vetdruppel', 0.5]],
        wall: [['kanon', 1]]
      },
      props: [['table', 1], ['chair', 1], ['vase', 1.2], ['barrel', 1], ['candelabra', 0.6]],
      light: { type: 'torch' }, hang: { type: 'chandelier' },
      banner: '#9a1e1e',
      decor: [['window', 3], ['painting', 3], ['banner', 3], ['armor', 2], ['chain', 1]],
      cobwebs: 0.5
    },
    {
      code: 'J', id: 'frietofjord', palette: 'frietofjord', music: 'fjord', dark: false, enemyScale: 1.4,
      short: 'Frietofjord', name: 'De Frietofjord', sub: 'Heilig water dat naar frituurvet ruikt', boss: 'zoutwond',
      color: '#8ad0ff', map: '#2e6a6a', mapHi: '#4a9a9a', mapCur: '#7ac8c8',
      foes: {
        ground: [['zoutvaatje', 1.1], ['mayo', 0.8], ['pup', 0.8], ['guard', 0.6], ['kaasplak', 0.6], ['knakbert', 0.4], ['vorkval', 0.45]],
        air: [['kraai', 1.2], ['bat', 0.6], ['stekelbal', 0.4]],
        wall: [['kanon', 1], ['vetspuwer', 0.4]]
      },
      props: [['crate', 1.5], ['barrel', 1.2], ['bucket', 1], ['vase', 0.5]],
      light: { type: 'lamp', style: 'lantern' }, hang: { type: 'lamp', style: 'lantern', hang: true },
      banner: '#1e5a8a',
      decor: [['window', 2], ['net', 3], ['caps', 2], ['banner', 1], ['chain', 1]],
      cobwebs: 0.3
    },
    {
      code: 'M', id: 'tempel', palette: 'tempel', music: 'tempel', dark: false, enemyScale: 1.8,
      short: 'Tempel', name: 'De Frituurpsychose-Tempel', sub: 'Het visioen van Friethoudster Shinkie', boss: 'snarlsjel',
      color: '#ff6ad8', map: '#8a3a6a', mapHi: '#c05a96', mapCur: '#e88ac0',
      foes: {
        ground: [['knakworstbert', 1], ['pepertje', 1], ['kaasplak', 0.8], ['guard', 0.6], ['mayo', 0.5], ['vorkval', 0.5]],
        air: [['uienring', 1.2], ['bat', 0.5], ['stekelbal', 0.6]],
        wall: [['vetspuwer', 1], ['kanon', 0.6]]
      },
      props: [['urn', 1.5], ['vase', 1], ['candelabra', 1]],
      light: { type: 'lamp', style: 'brazier' }, hang: { type: 'lamp', style: 'brazier', hang: true },
      banner: '#8a3aa0',
      decor: [['mural', 1], ['drape', 2], ['banner', 2], ['idol', 2], ['window', 1]],
      cobwebs: 0
    },
    {
      code: 'G', id: 'gevangenis', palette: 'gevangenis', music: 'gevangenis', dark: true, enemyScale: 2.2,
      short: 'Gevangenis', name: 'De Frikandellengevangenis', sub: 'Pikdonker. Alleen je lichtcirkel houdt je bij je verstand', boss: 'eierbrij',
      color: '#ff7a3a', map: '#6a3a3a', mapHi: '#9a5a50', mapCur: '#c88070',
      foes: {
        ground: [['golem', 0.7], ['knakbert', 1], ['knakworstbert', 0.6], ['pup', 0.6], ['pepertje', 0.6], ['guard', 0.6], ['vorkval', 0.6]],
        air: [['vetdruppel', 1], ['uienring', 0.6], ['bat', 0.5], ['stekelbal', 0.5]],
        wall: [['kanon', 1], ['vetspuwer', 0.8]]
      },
      props: [['crate', 1], ['barrel', 1], ['bucket', 1.3]],
      light: { type: 'torch', chance: 0.55 }, hang: { type: 'lamp', style: 'cage', hang: true },
      banner: '#5a1a1a',
      decor: [['bars', 2], ['shackles', 3], ['tally', 2], ['chain', 3]],
      cobwebs: 0.7
    }
  ];

  // ------------------------------------------------------------------
  // Extra muurdecor (pixelcoördinaten; X/Y = linksboven van de ankertegel)
  // ------------------------------------------------------------------
  const DECOR = FL.DECOR;

  // Visnet met kurken drijvers (4 x 3 tegels)
  DECOR.net = function (p, X, Y) {
    const w = 64;
    p.rect(X, Y, w, 3, OUT);
    p.hl(X + 1, X + w - 2, Y + 1, '#a08a58');
    p.px(X + 1, Y, '#545868'); p.px(X + w - 2, Y, '#545868');
    const mesh = 'rgba(214,198,150,0.55)', knot = 'rgba(240,226,180,0.75)';
    for (let x = 0; x < w; x++) {
      const bottom = 26 + Math.round(14 * Math.sin((Math.PI * x) / (w - 1)));
      for (let y = 3; y <= bottom; y++) {
        const a = (x + y) % 8 === 0, b = (x - y + 64) % 8 === 0;
        if (a && b) p.px(X + x, Y + y, knot);
        else if (a || b) p.px(X + x, Y + y, mesh);
      }
    }
    for (const fx of [10, 32, 54]) {
      const fy = Y + 26 + Math.round(14 * Math.sin((Math.PI * fx) / (w - 1)));
      p.disc(X + fx, fy, 3.5, OUT);
      p.disc(X + fx, fy, 2.5, '#d8572a');
      p.px(X + fx - 1, fy - 1, '#ffb070');
    }
    // vastgeraakt visgraatje
    p.hl(X + 22, X + 30, Y + 18, '#e8e0c8');
    for (const k of [24, 26, 28]) { p.px(X + k, Y + 17, '#e8e0c8'); p.px(X + k, Y + 19, '#e8e0c8'); }
    p.poly([[X + 30, Y + 18], [X + 34, Y + 15], [X + 34, Y + 21]], '#e8e0c8');
  };

  // Plankje met de flesdoppen van Bernard Eikenhout (2 x 2 tegels)
  DECOR.caps = function (p, X, Y) {
    p.rect(X - 1, Y - 1, 34, 26, OUT);
    p.rect(X, Y, 32, 24, '#5a3a22');
    p.hl(X, X + 31, Y, '#8a5a32');
    p.hl(X, X + 31, Y + 23, '#3a2414');
    const cols = ['#c9302c', '#2c6fc9', '#e3b22b', '#3aa04a', '#e8e8f0', '#b06cff'];
    const r = FL.hash2(X, Y, 3);
    let k = 0;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        if ((r >>> (k + 2)) % 7 === 0) { k++; continue; }
        const cx = X + 5 + col * 7 + (row % 2) * 2, cy = Y + 5 + row * 7;
        const c = cols[(r >>> k) % cols.length];
        p.disc(cx, cy, 3, OUT);
        p.disc(cx, cy, 2.4, c);
        p.px(cx - 1, cy - 1, Pix.shade(c, 0.45));
        p.px(cx + 1, cy + 1, Pix.shade(c, -0.35));
        k++;
      }
    }
    // spijkertje bovenin
    p.px(X + 16, Y - 3, '#8a8ea0'); p.vl(X + 16, Y - 2, Y, '#545868');
  };

  // Muurschildering van Shinkie's visioen (12 x 5 tegels)
  DECOR.mural = function (p, X, Y, o, P) {
    const w = 192, h = 80;
    p.rect(X - 2, Y - 2, w + 4, h + 4, OUT);
    p.rect(X - 1, Y - 1, w + 2, h + 2, P.stoneDk);
    const bands = ['#3a0e3a', '#5a1a50', '#8a2a6a', '#c04a7a', '#e87a5a'];
    for (let j = 0; j < h; j++) {
      const k = (j / h) * (bands.length - 1);
      const i = Math.floor(k), f = k - i;
      for (let x = 0; x < w; x++) {
        let c = bands[i];
        if (i + 1 < bands.length && Pix.bayer(x, j) < f) c = bands[i + 1];
        p.px(X + x, Y + j, c);
      }
    }
    // stralen vanuit de heilige puntzak
    const cx = X + 112, cy = Y + 44;
    for (let a = 0; a < 16; a++) {
      const ang = (a / 16) * Math.PI * 2;
      p.line(cx, cy, cx + Math.cos(ang) * 70, cy + Math.sin(ang) * 46, 'rgba(255,216,106,0.22)');
    }
    // de puntzak friet
    p.poly([[cx - 14, cy - 6], [cx + 14, cy - 6], [cx, cy + 24]], OUT);
    p.poly([[cx - 12, cy - 5], [cx + 12, cy - 5], [cx, cy + 21]], '#d8402a');
    p.poly([[cx - 12, cy - 5], [cx + 12, cy - 5], [cx + 6, cy + 4], [cx - 6, cy + 4]], '#f3efe2');
    for (let i = -9; i <= 9; i += 3) {
      const top = cy - 18 - ((i * 7 + 21) % 6);
      p.rect(cx + i - 1, top, 3, cy - 5 - top, OUT);
      p.rect(cx + i, top + 1, 1, cy - 6 - top, '#ffd86a');
    }
    p.hl(cx - 11, cx + 11, cy - 6, '#fff4c0');
    // Friethoudster Shinkie, zittend als een mens
    const sx = X + 38, sy = Y + 70;
    p.ell(sx, sy - 14, 11, 14, OUT);
    p.ell(sx, sy - 14, 10, 13, '#9a6a44');
    p.ell(sx + 2, sy - 11, 5, 8, '#e8d0b0');
    p.disc(sx, sy - 34, 9, OUT);
    p.disc(sx, sy - 34, 8, '#9a6a44');
    p.ell(sx + 4, sy - 31, 4, 3, '#e8d0b0');
    p.px(sx + 7, sy - 32, OUT);
    p.px(sx - 2, sy - 36, OUT); p.px(sx + 3, sy - 36, OUT);
    p.poly([[sx - 8, sy - 40], [sx - 4, sy - 46], [sx - 2, sy - 39]], '#7a4a2a');
    p.poly([[sx + 8, sy - 40], [sx + 4, sy - 46], [sx + 2, sy - 39]], '#7a4a2a');
    // pootje houdt een friet omhoog
    p.line(sx + 9, sy - 20, sx + 16, sy - 28, '#9a6a44', 2);
    p.rect(sx + 15, sy - 36, 2, 9, '#ffd86a');
    // zwevende frieten en het oog van de psychose
    for (const [fx, fy, l] of [[X + 150, Y + 16, 8], [X + 170, Y + 34, 6], [X + 82, Y + 14, 7], [X + 160, Y + 58, 9], [X + 74, Y + 52, 6]]) {
      p.line(fx, fy, fx + 3, fy + l, OUT, 2);
      p.line(fx, fy, fx + 3, fy + l, '#ffd86a');
    }
    p.ell(X + 112, Y + 12, 12, 6, OUT);
    p.ell(X + 112, Y + 12, 11, 5, '#f3efe2');
    p.disc(X + 112, Y + 12, 4, '#8a3aa0');
    p.disc(X + 112, Y + 12, 2, OUT);
    p.px(X + 110, Y + 10, '#ffffff');
    // afgebladderde verf
    const r = FL.hash2(X, Y, 19);
    for (let i = 0; i < 9; i++) {
      const fx = X + ((r >>> i) * 37 % w), fy = Y + ((r >>> (i + 3)) * 13 % h);
      p.rect(fx, fy, 2 + (i % 3), 2, P.wall[0]);
    }
  };

  // Wandkleed / gordijn met koord (3 x 6 tegels)
  DECOR.drape = function (p, X, Y, o, P) {
    const col = o.color || P.plank, dk = Pix.shade(col, -0.35), hi = Pix.shade(col, 0.3);
    p.rect(X - 2, Y, 52, 4, OUT);
    p.rect(X - 1, Y + 1, 50, 2, '#c9a23a');
    p.disc(X - 2, Y + 2, 2.5, '#ffd86a');
    p.disc(X + 49, Y + 2, 2.5, '#ffd86a');
    for (const side of [0, 1]) {
      const x0 = side ? X + 26 : X;
      p.rect(x0 - 1, Y + 4, 24, 72, OUT);
      for (let y = 0; y < 70; y++) {
        // naar het koord toe ingesnoerd
        const pinch = y > 30 && y < 46 ? Math.round(6 * Math.sin(((y - 30) / 16) * Math.PI)) : 0;
        const xa = side ? x0 + pinch : x0, xb = side ? x0 + 21 : x0 + 21 - pinch;
        for (let x = xa; x <= xb; x++) {
          const fold = (x - x0 + (y >> 3)) % 6;
          p.px(x, Y + 5 + y, fold === 0 ? dk : fold === 3 ? hi : col);
        }
      }
      p.hl(x0, x0 + 21, Y + 75, '#c9a23a');
      const kx = side ? x0 + 4 : x0 + 17;
      p.rect(kx - 2, Y + 36, 5, 4, '#ffd86a');
      p.px(kx, Y + 41, '#ffd86a'); p.px(kx, Y + 43, '#c9a23a');
    }
  };

  // Gouden frituur-idool op een sokkel; anker = grondtegel (2 x 3 tegels)
  DECOR.idol = function (p, X, Y) {
    const bx = X + 16, by = Y + TP;
    p.rect(bx - 13, by - 12, 26, 12, OUT);
    p.rect(bx - 12, by - 11, 24, 11, '#6a4a6a');
    p.hl(bx - 12, bx + 11, by - 11, '#8a6a8a');
    p.hl(bx - 10, bx + 9, by - 6, '#4a2a4a');
    // dikke frituurgod met friettulband
    p.ell(bx, by - 24, 11, 12, OUT);
    p.ell(bx, by - 24, 10, 11, '#c9a23a');
    p.ell(bx - 3, by - 27, 4, 5, '#ffd86a');
    p.ell(bx, by - 20, 6, 4, '#8a6a1e');
    p.disc(bx, by - 42, 8, OUT);
    p.disc(bx, by - 42, 7, '#c9a23a');
    p.px(bx - 3, by - 43, OUT); p.px(bx + 3, by - 43, OUT);
    p.hl(bx - 2, bx + 2, by - 39, '#8a6a1e');
    for (let i = -6; i <= 6; i += 2) p.vl(bx + i, by - 56 + Math.abs(i), by - 48, '#ffd86a');
    p.hl(bx - 7, bx + 7, by - 48, '#d8402a');
    // offergaven aan de voet
    p.rect(bx - 10, by - 15, 5, 3, '#d8402a');
    p.rect(bx + 6, by - 15, 4, 3, '#f3efe2');
    p.px(bx + 7, by - 16, '#ffd86a');
  };

  // Celtralies van de ankertegel tot aan de vloer (5 tegels breed)
  DECOR.bars = function (p, X, Y, o, P, room) {
    let ty = Math.floor(Y / TP);
    const tx = Math.floor(X / TP);
    while (ty < room.h && room.get(tx + 2, ty) !== TILE.SOLID) ty++;
    const bottom = ty * TP, w = 80;
    p.rect(X - 2, Y - 2, w + 4, bottom - Y + 2, OUT);
    p.rect(X, Y, w, bottom - Y, '#0a060a');
    p.dither(X, Y, w, bottom - Y, '#160e16', 0.3);
    // een gevangen frikandel kijkt door de tralies
    const fy = bottom - 20;
    p.rect(X + 30, fy, 14, 20, '#4a2216');
    p.rect(X + 31, fy + 1, 12, 18, '#6e2e18');
    p.px(X + 34, fy + 5, '#f3efe2'); p.px(X + 40, fy + 5, '#f3efe2');
    p.px(X + 34, fy + 6, OUT); p.px(X + 40, fy + 6, OUT);
    // tralies
    for (let x = X + 3; x < X + w - 2; x += 8) {
      p.rect(x - 1, Y, 4, bottom - Y, OUT);
      p.rect(x, Y, 2, bottom - Y, '#545868');
      p.vl(x, Y, bottom - 1, '#8a8ea0');
    }
    for (const yy of [Y + 2, Y + Math.round((bottom - Y) / 2)]) {
      p.rect(X - 1, yy - 1, w + 2, 5, OUT);
      p.rect(X, yy, w, 3, '#3a3e50');
      p.hl(X, X + w - 1, yy, '#8a8ea0');
    }
    // hangslot
    const ly = Y + Math.round((bottom - Y) / 2) + 4;
    p.rect(X + w - 14, ly, 7, 6, OUT);
    p.rect(X + w - 13, ly + 1, 5, 4, '#b07a12');
    p.px(X + w - 11, ly + 2, OUT);
  };

  // Muurboeien met ketting (2 x 2 tegels)
  DECOR.shackles = function (p, X, Y) {
    p.rect(X + 11, Y - 1, 10, 7, OUT);
    p.rect(X + 12, Y, 8, 5, '#545868');
    p.px(X + 13, Y + 1, '#8a8ea0'); p.px(X + 18, Y + 1, '#8a8ea0');
    for (const [sx, ex] of [[13, 5], [18, 26]]) {
      for (let k = 0; k <= 8; k++) {
        const t = k / 8;
        const x = Math.round(X + sx + (ex - sx) * t), y = Math.round(Y + 5 + 16 * t + Math.sin(t * Math.PI) * 4);
        p.rect(x, y, 2, 2, (k & 1) ? '#545868' : '#8a8ea0');
      }
      p.rect(X + ex - 3, Y + 22, 8, 5, OUT);
      p.rect(X + ex - 2, Y + 23, 6, 3, '#6a6e7c');
      p.rect(X + ex, Y + 24, 2, 1, OUT);
    }
  };

  // Turfstreepjes van een gevangene (3 x 2 tegels)
  DECOR.tally = function (p, X, Y, o, P) {
    const col = Pix.shade(P.wall[0], 0.35), dk = P.mortar;
    const r = FL.hash2(X, Y, 23);
    const groups = 3 + (r % 4);
    for (let gI = 0; gI < groups; gI++) {
      const bx = X + 2 + (gI % 3) * 15, gy = Y + 3 + (gI >= 3 ? 14 : 0);
      const marks = gI === groups - 1 ? 1 + ((r >>> 4) % 4) : 4;
      for (let k = 0; k < marks; k++) {
        p.vl(bx + k * 3, gy, gy + 9, col);
        p.vl(bx + k * 3 + 1, gy + 1, gy + 9, dk);
      }
      if (marks === 4) p.line(bx - 1, gy + 8, bx + 10, gy + 1, col);
    }
  };

  // Voetafdrukken van de decor-typen, in tegels (anker = linksboven, tenzij 'floor').
  const FOOT = {
    window: { w: 2, h: 3 }, painting: { w: 2, h: 2 }, banner: { w: 1, h: 3 }, net: { w: 4, h: 3 },
    caps: { w: 2, h: 2 }, mural: { w: 12, h: 5 }, drape: { w: 3, h: 5 }, shackles: { w: 2, h: 2 },
    tally: { w: 3, h: 2 }, chain: { w: 1, h: 4 }, cobweb: { w: 1, h: 1 },
    armor: { w: 1, h: 3, floor: true }, idol: { w: 2, h: 4, floor: true }, bars: { w: 5, h: 3, bars: true },
    bookshelf: { w: 3, h: 4, floor: true }, pillar: { w: 1, h: 3 }, gate: { w: 2, h: 4, floor: true }
  };

  function pickW(rng, table) {
    let sum = 0;
    for (const [, w] of table) sum += w;
    let r = rng.next() * sum;
    for (const [v, w] of table) { r -= w; if (r <= 0) return v; }
    return table[table.length - 1][0];
  }

  // ------------------------------------------------------------------
  // Aankleden
  // ------------------------------------------------------------------
  function dress(room, biome, rng) {
    const w = room.w, h = room.h;
    const T = room.T;
    const occ = new Uint8Array(w * h);
    const mark = (x0, y0, fw, fh) => {
      for (let y = y0 - 1; y <= y0 + fh; y++) {
        for (let x = x0 - 1; x <= x0 + fw; x++) if (x >= 0 && y >= 0 && x < w && y < h) occ[y * w + x] = 1;
      }
    };
    const air = (x, y) => room.get(x, y) === TILE.EMPTY;
    const floorAt = (x, y) => { const t = room.get(x, y + 1); return t === TILE.SOLID || t === TILE.ONEWAY; };
    const wideFloor = (x, y) => floorAt(x - 1, y) && floorAt(x, y) && floorAt(x + 1, y) && air(x - 1, y) && air(x + 1, y);
    const roomFor = (x, y, hgt) => {
      for (let dy = 0; dy < hgt; dy++) for (const dx of [-1, 0, 1]) if (room.get(x + dx, y - dy) === TILE.SOLID) return false;
      return floorAt(x - 1, y) && floorAt(x + 1, y);
    };

    // decor uit het template reserveren
    for (const d of room.decor) {
      const f = FOOT[d.type] || { w: 2, h: 2 };
      if (f.floor) mark(d.tx, d.ty - f.h + 1, f.w, f.h);
      else mark(d.tx, d.ty, f.w, f.h);
    }

    // knooppunten omzetten in concrete spawns
    const out = [];
    const propMarks = [];
    for (const sp of room.spawns) {
      if (sp.type === 'foe') {
        const kind = sp.props.kind;
        if (rng.next() > 0.85 && kind !== 'wall') continue;
        let type = pickW(rng, biome.foes[kind] || biome.foes.ground);
        const props = Object.assign({}, sp.props);
        let ty = sp.ty;
        // een frietvork-val is 2 tegels breed en heeft links en rechts vloer nodig; de golem past alleen
        // waar hij 3 tegels hoog en 2 breed ruimte heeft
        if ((type === 'vorkval' && !wideFloor(sp.tx, sp.ty)) || (type === 'golem' && !roomFor(sp.tx, sp.ty, 3))) {
          type = (biome.foes.ground.find(([t]) => t !== 'vorkval' && t !== 'golem') || ['guard'])[0];
        }
        if (type === 'bat' || type === 'vetdruppel') {
          // aan het dichtstbijzijnde plafond of de plank erboven hangen
          for (let k = 0; k < 8 && ty > 0; k++) {
            if (room.get(sp.tx, ty - 1) !== TILE.EMPTY) break;
            ty--;
          }
        }
        out.push(mk(type, sp.tx, ty, props));
      } else if (sp.type === 'prop') {
        const ptype = pickW(rng, biome.props);
        // een kandelaar hoort niet voor een raam, schilderij of banier uit het template te staan
        if (ptype === 'candelabra' && (occ[sp.ty * w + sp.tx] || occ[Math.max(0, sp.ty - 1) * w + sp.tx])) continue;
        propMarks.push([sp.tx, sp.ty - 1]);
        out.push(mk(ptype, sp.tx, sp.ty, {}));
      } else if (sp.type === 'light') {
        mark(sp.tx, sp.ty, 1, 1);
        const L = biome.light;
        if (L.chance && rng.next() > L.chance) continue;
        out.push(mk(L.type, sp.tx, sp.ty, { style: L.style }));
      } else if (sp.type === 'hang') {
        mark(sp.tx - 2, sp.ty, 5, 3);
        const L = biome.hang;
        out.push(mk(L.type, sp.tx, sp.ty, { style: L.style, hang: !!L.hang }));
      } else {
        if (sp.type === 'teleporter' || sp.type === 'bossdoor' || sp.type === 'bunkergate') mark(sp.tx - 3, sp.ty - 5, 7, 6);
        out.push(sp);
      }
    }
    room.spawns = out;
    // achter meubels (kandelaars!) komt geen raam of ander wanddecor te hangen
    for (const [mx, my] of propMarks) mark(mx, my, 1, 2);
    function mk(type, tx, ty, props) {
      return { type, tx, ty, x: tx * T + T / 2, y: (ty + 1) * T, props };
    }

    // spinnenwebben in de bovenhoeken
    if (biome.cobwebs > 0) {
      if (air(2, 2) && rng.chance(biome.cobwebs)) { room.deco('cobweb', 2, 2, { side: 'l' }); mark(2, 2, 1, 1); }
      if (air(w - 3, 2) && rng.chance(biome.cobwebs)) { room.deco('cobweb', w - 3, 2, { side: 'r' }); mark(w - 3, 2, 1, 1); }
    }

    // lege muurvlakken vullen
    const cells = room.cw * room.ch;
    const want = cells * 3 + rng.int(0, cells);
    let placed = 0;
    for (let tries = 0; tries < cells * 60 && placed < want; tries++) {
      const type = pickW(rng, biome.decor);
      const f = FOOT[type];
      const tx = rng.int(3, w - 4 - f.w);
      let ty = rng.int(2, h - 4);
      let ok = true;
      if (f.floor) {
        // staat op de vloer: zoek de eerste vaste grond onder (tx..tx+w-1)
        while (ty < h - 1 && !(room.get(tx, ty + 1) === TILE.SOLID)) ty++;
        if (ty >= h - 2) continue;
        for (let x = tx; x < tx + f.w && ok; x++) {
          if (room.get(x, ty + 1) !== TILE.SOLID) ok = false;
          for (let y = ty - f.h + 1; y <= ty && ok; y++) if (!air(x, y) || occ[y * w + x]) ok = false;
        }
        if (!ok) continue;
        room.deco(type, tx, ty, {});
        mark(tx, ty - f.h + 1, f.w, f.h);
      } else if (f.bars) {
        // celtralies: minstens 3 en hooguit 6 rijen boven een vaste vloer, vrije ruimte ervoor
        let fy = ty;
        while (fy < h - 1 && room.get(tx + 2, fy) !== TILE.SOLID) fy++;
        const rows = fy - ty;
        if (rows < 3 || rows > 6) continue;
        for (let x = tx; x < tx + f.w && ok; x++) {
          if (room.get(x, fy) !== TILE.SOLID) ok = false;
          for (let y = ty; y < fy && ok; y++) if (!air(x, y) || occ[y * w + x]) ok = false;
        }
        if (!ok) continue;
        room.deco(type, tx, ty, {});
        mark(tx, ty, f.w, rows);
      } else {
        for (let y = ty; y < ty + f.h && ok; y++) {
          for (let x = tx; x < tx + f.w && ok; x++) if (!air(x, y) || occ[y * w + x]) ok = false;
        }
        if (!ok) continue;
        if (type === 'chain') {
          // kettingen hangen altijd aan het plafond
          if (room.get(tx, ty - 1) !== TILE.SOLID) continue;
          let len = 0;
          while (len < 6 && air(tx, ty + len + 1) && !occ[(ty + len + 1) * w + tx]) len++;
          if (len < 2) continue;
          room.deco('chain', tx, ty, { len: Math.min(len, 2 + rng.int(0, 3)) });
          mark(tx, ty, 1, len);
        } else {
          room.deco(type, tx, ty, type === 'banner' || type === 'drape' ? { color: type === 'banner' ? biome.banner : undefined } : {});
          mark(tx, ty, f.w, f.h);
        }
      }
      placed++;
    }
  }

  const Biomes = {
    LIST,
    byCode: {},
    byId: {},
    FOOT,
    dress
  };
  for (const b of LIST) { Biomes.byCode[b.code] = b; Biomes.byId[b.id] = b; }
  FL.Biomes = Biomes;
})(window.FL = window.FL || {});
