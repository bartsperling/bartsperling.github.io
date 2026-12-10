// Frietchinees Legacy — engine/sprites-bosses.js
// Pixel-art van de vijf eindbazen (oplevering 6), procedureel en met de automatische #111118-outline:
//   Smeltor de Kaasschicht (smeltend kaasblok), Kapitein Zoutwond (zoutvaatjes-kapitein met anker),
//   Snarlsjel de Ui (in drie schillen), Eierbrij de Slijmer (in drie maten), Krudebulk (de vetentiteit
//   waarmee Patat Jap versmelt). Patat Jap zelf gebruikt de heldensprites van de bloedlijn in donkere kleuren.
(function (FL) {
  'use strict';
  const Pix = FL.Pix;
  const S = FL.Sprites;
  const OUT = Pix.OUT;

  // ---------- Smeltor de Kaasschicht (56x50, k = mond dicht/open) ----------
  function smeltor(k) {
    return Pix.sprite(56, 50, 28, 49, (p) => {
      const c = '#f6c431', hi = '#ffe07a', dk = '#c9901a', hole = '#b07a12';
      // kaaswig
      p.poly([[6, 14], [50, 6], [52, 40], [4, 42]], c);
      p.poly([[6, 14], [50, 6], [50, 10], [8, 18]], hi);
      p.rect(4, 36, 48, 6, dk);
      // gaten
      for (const [x, y, r] of [[14, 24, 3], [40, 18, 2], [44, 32, 3], [24, 36, 2], [34, 26, 1]]) p.disc(x, y, r, hole);
      // smeltende druppels onderaan
      for (const [x, len] of [[8, 6], [15, 3], [22, 7], [30, 4], [37, 8], [45, 5]]) {
        p.rect(x, 41, 3, len, c);
        p.rect(x, 41 + len, 3, 1, dk);
        p.px(x + 1, 41 + len + 1, dk);
      }
      // boze ogen
      for (const ex of [20, 34]) {
        p.disc(ex, 21, 4, '#ffffff');
        p.disc(ex + (ex < 28 ? 1 : -1), 22, 2, OUT);
      }
      p.line(15, 15, 24, 18, OUT, 2);
      p.line(39, 15, 30, 18, OUT, 2);
      // mond
      if (k) {
        p.ell(27, 31, 7, 4, '#7a2010');
        p.hl(22, 32, 28, '#ffffff');
      } else {
        p.line(20, 31, 34, 30, OUT, 2);
      }
    });
  }

  // ---------- Kapitein Zoutwond (44x54) ----------
  function zoutwond(k, hold) {
    return Pix.sprite(44, 54, 22, 53, (p) => {
      // houten been en laars
      p.rect(16 - k, 42, 4, 11, '#8a5a30');
      p.rect(24 + k, 42, 6, 9, '#2a2a3a');
      p.rect(23 + k, 50, 9, 3, '#1a1a24');
      // jas
      p.rect(12, 22, 20, 21, '#1e4a7a');
      p.rect(12, 22, 3, 21, '#2a6aa8');
      p.rect(20, 22, 2, 21, '#f6c431');
      for (let y = 25; y < 41; y += 5) p.px(21, y, '#ffffff');
      p.rect(10, 39, 24, 4, '#163a60');
      // riem
      p.rect(12, 32, 20, 3, '#3a2a1a');
      p.rect(20, 32, 4, 3, '#ffd23f');
      // hoofd met zoutwitte baard
      p.ell(22, 15, 7, 7, '#e8b088');
      p.ell(22, 20, 9, 6, '#f3f3f6', (x, y) => y > 16);
      for (let x = 15; x < 30; x += 2) p.px(x, 26, '#d8d8e0');
      p.disc(19, 13, 1, OUT);
      p.rect(23, 11, 5, 4, OUT); // ooglap
      p.line(14, 9, 30, 14, OUT);
      // steek (driekanthoed) in de vorm van een zoutvaatjesdop met gaatjes
      p.poly([[8, 9], [36, 9], [30, 2], [14, 2]], '#d8dce6');
      p.hl(8, 36, 9, '#a8acb8');
      for (const x of [16, 20, 24, 28]) p.px(x, 5, OUT);
      p.rect(19, 0, 6, 2, '#a8acb8');
      // armen
      p.rect(7, 24, 5, 12, '#1e4a7a');
      p.disc(9, 37, 2, '#e8b088');
      p.rect(32, 24, 5, 12, '#1e4a7a');
      p.disc(34, 37, 2, '#e8b088');
      if (hold) {
        // anker in de hand
        p.vl(37, 26, 46, '#6a6e78'); p.vl(38, 26, 46, '#8a8e98');
        p.ring(37, 25, 2, '#8a8e98');
        p.line(32, 45, 37, 48, '#8a8e98', 2); p.line(43, 45, 38, 48, '#8a8e98', 2);
      }
    });
  }
  function anchor() {
    return Pix.sprite(20, 22, 10, 11, (p) => {
      p.ring(10, 3, 2, '#8a8e98');
      p.rect(9, 5, 3, 13, '#8a8e98');
      p.vl(9, 5, 17, '#c8ccd6');
      p.rect(5, 8, 11, 2, '#6a6e78');
      p.line(2, 14, 9, 19, '#8a8e98', 2);
      p.line(18, 14, 11, 19, '#8a8e98', 2);
      p.px(2, 13, '#c8ccd6'); p.px(18, 13, '#c8ccd6');
    });
  }

  // ---------- Snarlsjel de Ui (layer 3/2/1 = buitenste schil eraf, k = plat/hoog) ----------
  function snarlsjel(layer, k) {
    const sz = [0, 40, 50, 60][layer];
    const w = sz + 4, h = sz + 10;
    return Pix.sprite(w, h, Math.floor(w / 2), h - 1, (p) => {
      const cx = w / 2, cy = h - sz / 2 - 2 + (k ? 1 : 0), rx = sz / 2, ry = sz / 2 - (k ? 2 : 0);
      const skins = [['#e8c0d8', '#c890b0'], ['#c86a9a', '#9a3a6a'], ['#a8507a', '#7a2a50'], ['#8a5a30', '#5a3a1a']];
      const skin = skins[layer];
      p.ell(cx, cy, rx, ry, skin[0]);
      // schillijnen
      for (let i = -2; i <= 2; i++) {
        const x = Math.round(cx + i * rx * 0.33);
        for (let y = Math.round(cy - ry + 3); y < cy + ry - 2; y++) {
          const dx = (x - cx) * Math.sqrt(Math.max(0, 1 - Math.pow((y - cy) / ry, 2)));
          p.px(Math.round(cx + dx), y, skin[1]);
        }
      }
      p.ell(cx, cy, rx, ry, 'rgba(255,255,255,0.18)', (x, y) => x < cx - rx * 0.4 && y < cy);
      // spruitje bovenop
      const top = Math.round(cy - ry);
      p.line(cx, top + 1, cx - 3, top - 6, '#5a9a3a', 2);
      p.line(cx, top + 1, cx + 4, top - 8, '#7ac04a', 2);
      // wortels onderaan
      for (let i = -2; i <= 2; i++) p.vl(Math.round(cx + i * 2), Math.round(cy + ry), Math.round(cy + ry + 2), '#d8c8a0');
      // boze ogen met tranen
      const ey = Math.round(cy - ry * 0.15);
      for (const s of [-1, 1]) {
        const ex = Math.round(cx + s * rx * 0.35);
        p.disc(ex, ey, Math.max(2, Math.round(sz / 14)), '#ffffff');
        p.disc(ex - s, ey + 1, Math.max(1, Math.round(sz / 24)), OUT);
        p.line(ex - s * 5, ey - 6, ex + s * 2, ey - 3, OUT, 2);
        p.vl(ex + s * 2, ey + 4, ey + 8, '#8ad0ff');
      }
      // grommende mond
      const my = Math.round(cy + ry * 0.4);
      p.rect(Math.round(cx - rx * 0.35), my, Math.round(rx * 0.7), 3, '#3a1020');
      for (let x = Math.round(cx - rx * 0.3); x < cx + rx * 0.3; x += 3) p.px(x, my, '#ffffff');
    });
  }

  // ---------- Eierbrij de Slijmer (size 3/2/1, k = plat/hoog) ----------
  function eierbrij(size, k) {
    const W = [0, 26, 42, 62][size], H = [0, 20, 32, 46][size];
    return Pix.sprite(W + 2, H + 2, Math.floor((W + 2) / 2), H + 1, (p) => {
      const cx = (W + 2) / 2, base = H + 1;
      const rx = W / 2 - (k ? 0 : 2), ry = (H * (k ? 0.8 : 1)) / 2;
      const cy = base - ry;
      // eiwit-slijm
      p.ell(cx, cy, rx, ry, '#f3efe2');
      p.ell(cx, cy + ry * 0.4, rx, ry * 0.6, '#d8d0c0', (x, y) => y > cy + ry * 0.3);
      for (let i = 0; i < size + 2; i++) p.px(Math.round(cx - rx + 3 + i * (rx * 2 - 6) / (size + 1)), Math.round(base - 1), '#c8c0b0');
      // dooier
      const yr = Math.max(3, Math.round(rx * 0.45));
      p.disc(cx, cy - ry * 0.15, yr, '#f6a820');
      p.disc(cx - yr * 0.3, cy - ry * 0.15 - yr * 0.3, Math.max(1, Math.round(yr * 0.35)), '#ffd86a');
      // ogen in de dooier
      const ey = Math.round(cy - ry * 0.2);
      for (const s of [-1, 1]) {
        p.disc(Math.round(cx + s * yr * 0.45), ey, Math.max(1, Math.round(yr * 0.25)), '#ffffff');
        p.px(Math.round(cx + s * yr * 0.45), ey, OUT);
      }
      if (size >= 2) p.hl(Math.round(cx - yr * 0.3), Math.round(cx + yr * 0.3), Math.round(ey + yr * 0.55), '#7a3a10');
      // glimmer
      p.px(Math.round(cx - rx * 0.6), Math.round(cy - ry * 0.4), '#ffffff');
    });
  }

  // ---------- Krudebulk (120x112, k = mond dicht/open) ----------
  function krudebulk(k) {
    return Pix.sprite(120, 112, 60, 111, (p) => {
      const fat = '#c8902a', fatHi = '#f0c050', fatDk = '#8a5a18', krok = '#a85a1a';
      // berg van vet
      p.ell(60, 70, 56, 44, fat);
      p.ell(60, 100, 58, 14, fatDk, (x, y) => y > 96);
      p.ell(44, 46, 26, 18, fatHi, (x, y) => y < 50);
      // ingesmolten kroketten en frietjes
      for (const [x, y, w, h] of [[14, 72, 14, 6], [92, 64, 16, 6], [30, 92, 12, 5], [84, 92, 14, 5]]) {
        p.rect(x, y, w, h, krok);
        p.hl(x, x + w - 1, y, '#d88a3a');
        p.hl(x, x + w - 1, y + h - 1, '#6a3010');
      }
      for (const [x, y] of [[22, 54], [98, 50], [70, 30], [50, 104]]) { p.rect(x, y, 3, 10, '#f6d860'); p.px(x + 1, y, '#fff6c0'); }
      // armen
      p.ell(10, 80, 10, 20, fatDk);
      p.ell(110, 80, 10, 20, fatDk);
      // Patat Japs gezicht, half versmolten op het voorhoofd
      p.ell(60, 34, 13, 12, '#8a7a9a');
      p.rect(48, 22, 24, 4, '#2a2433');
      p.disc(55, 34, 2, '#ff3a3a'); p.disc(65, 34, 2, '#ff3a3a');
      p.px(55, 34, '#ffffff'); p.px(65, 34, '#ffffff');
      p.hl(54, 66, 41, OUT);
      // grote ogen van Krudebulk
      for (const ex of [36, 84]) {
        p.disc(ex, 56, 7, '#ffffff');
        p.disc(ex + (ex < 60 ? 2 : -2), 57, 3, OUT);
      }
      // bek
      if (k) {
        p.ell(60, 80, 22, 13, '#3a0a0a');
        p.ell(60, 86, 14, 6, '#a82020');
        for (let x = 42; x < 80; x += 6) { p.rect(x, 68, 3, 4, '#fff6c0'); p.rect(x + 2, 90, 3, 3, '#fff6c0'); }
      } else {
        p.ell(60, 78, 20, 4, '#3a0a0a');
        for (let x = 44; x < 78; x += 6) p.rect(x, 75, 3, 3, '#fff6c0');
      }
      // druppels
      for (const [x, len] of [[24, 8], [40, 5], [76, 7], [96, 6]]) { p.rect(x, 108, 2, Math.min(3, len), fatDk); }
    });
  }

  // ---------- De Mega-Mosterdkroket (46x26; bitten = met een hap eruit) en zijn sokkel ----------
  function megaKroket(bitten) {
    return Pix.sprite(46, 26, 23, 25, (p) => {
      const c = '#c8822e', hi = '#e8ac52', dk = '#8a5218';
      p.ell(23, 14, 21, 10, c);
      p.ell(23, 17, 21, 8, dk, (x, y) => y >= 19);
      p.ell(19, 9, 13, 4, hi, (x, y) => y < 10);
      for (let i = 0; i < 28; i++) p.px(5 + ((i * 11) % 36), 7 + ((i * 7) % 13), i % 3 ? hi : dk);
      // een streep mosterd eroverheen
      let px = 9, py = 14;
      for (let i = 0; i < 7; i++) {
        const nx = px + 4, ny = i % 2 ? 14 : 10;
        p.line(px, py, nx, ny, '#e3b22b', 2);
        px = nx; py = ny;
      }
      p.px(12, 8, '#ffffff'); p.px(13, 8, '#fff6c0'); p.px(12, 9, '#fff6c0');
      if (bitten) {
        const inside = (x, y) => ((x - 23) / 21) * ((x - 23) / 21) + ((y - 14) / 10) * ((y - 14) / 10) < 0.92;
        p.g.globalCompositeOperation = 'destination-out';
        p.disc(5, 9, 7, '#000000');
        p.disc(4, 17, 4, '#000000');
        p.g.globalCompositeOperation = 'source-over';
        // de ragout langs de hap
        for (let a = 0; a < 64; a++) {
          const x = Math.round(5 + Math.cos(a / 64 * Math.PI * 2) * 8), y = Math.round(9 + Math.sin(a / 64 * Math.PI * 2) * 8);
          if (inside(x, y)) p.px(x, y, '#f3e0a8');
        }
        for (let a = 0; a < 40; a++) {
          const x = Math.round(4 + Math.cos(a / 40 * Math.PI * 2) * 5), y = Math.round(17 + Math.sin(a / 40 * Math.PI * 2) * 5);
          if (inside(x, y)) p.px(x, y, '#e8c888');
        }
      }
    });
  }
  function kroketSokkel() {
    return Pix.sprite(32, 26, 16, 25, (p) => {
      p.rect(2, 0, 28, 4, '#6a5e80'); p.hl(2, 29, 0, '#948aa8');
      p.rect(6, 4, 20, 17, '#4a4058'); p.vl(6, 4, 20, '#6a5e80'); p.vl(25, 4, 20, '#33243a');
      p.rect(1, 21, 30, 5, '#6a5e80'); p.hl(1, 30, 21, '#948aa8'); p.hl(1, 30, 25, '#33243a');
      // paars zegel van Patat Jap
      p.rect(14, 8, 4, 8, '#b06cff'); p.rect(12, 10, 8, 4, '#b06cff'); p.px(15, 11, '#e8d0ff');
    });
  }

  Object.assign(S.BUILDERS, {
    megaKroket0: () => megaKroket(false), megaKroket1: () => megaKroket(true), kroketSokkel,
    smeltor0: () => smeltor(0), smeltor1: () => smeltor(1),
    zoutwond0: () => zoutwond(0, true), zoutwond1: () => zoutwond(1, true), zoutwondThrow: () => zoutwond(0, false),
    anker: anchor,
    snarlsjel3a: () => snarlsjel(3, 0), snarlsjel3b: () => snarlsjel(3, 1),
    snarlsjel2a: () => snarlsjel(2, 0), snarlsjel2b: () => snarlsjel(2, 1),
    snarlsjel1a: () => snarlsjel(1, 0), snarlsjel1b: () => snarlsjel(1, 1),
    eierbrij3a: () => eierbrij(3, 0), eierbrij3b: () => eierbrij(3, 1),
    eierbrij2a: () => eierbrij(2, 0), eierbrij2b: () => eierbrij(2, 1),
    eierbrij1a: () => eierbrij(1, 0), eierbrij1b: () => eierbrij(1, 1),
    krudebulk0: () => krudebulk(0), krudebulk1: () => krudebulk(1)
  });

  // Patat Jap: de heldensprites van de bloedlijn, maar dan in de kleuren van de Duistere Zoon.
  S.patatJapPalette = (heir) => {
    const base = (FL.Heirs.palette && heir) ? FL.Heirs.palette(heir) : {};
    return Object.assign({}, base, {
      skin: '#9a8aa8', skinDark: '#6a5a7a', shirt: '#2a2433', shirtDark: '#18141e',
      apron: '#1e1a24', apronShade: '#141018', stain: '#3a2a4a', text: '#b06cff',
      pants: '#18141e', pantsDark: '#0e0a12', shoes: '#0e0a12', blush: '#5a4a6a', mouth: '#ff3a3a'
    });
  };
})(window.FL = window.FL || {});
