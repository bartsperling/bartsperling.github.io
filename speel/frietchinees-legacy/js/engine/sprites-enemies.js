// Frietchinees Legacy — engine/sprites-enemies.js
// Pixel art voor oplevering 4: de elf nieuwe vijand-archetypes uit de lore (Knakbert, Knakworstbert,
// Vetdruppel, Patatzak-Mimic, Uienring-Spook, Kaasschicht-Plak, Sambal-Pepertje, Flesdop-Kraai,
// Bamiblok-Golem, Cheddar-Pup, Zoutvaatje-Schutter), de omgevingsvallen (Frietvork-val, Stekelbitterbal,
// Vetspuwer), de uitdagingskist met haar vijf conditie-iconen en het rune-icoon.
// Alles procedureel; de outline (#111118) komt automatisch uit Pix.sprite.
(function (FL) {
  'use strict';
  const Pix = FL.Pix;
  const S = FL.Sprites;
  const C = S.C;
  const OUT = Pix.OUT;

  const K = {
    knak: '#c86a5a', knakHi: '#e8927a', knakDk: '#8a3e34', knakDk2: '#5e2620',
    worst: '#a84a34', worstHi: '#d07050', worstDk: '#6e2a1e',
    shirt: '#ddd4b4', shirtDk: '#b4a884', stain: '#b89a3a',
    fat: '#f0c43a', fatHi: '#fff09a', fatDk: '#b8861a',
    batter: '#d89a3a', batterHi: '#f0c868', batterDk: '#9a6420',
    ghost: '#a88ae0', ghostHi: '#e0d0ff', ghostDk: '#6a4aa8',
    cheese: '#f6c431', cheeseHi: '#fff2a0', cheeseDk: '#c8901a',
    pep: '#d8281c', pepHi: '#ff6a4a', pepDk: '#8a1410', stem: '#5a9a3a', stemDk: '#2e5a22',
    crow: '#2e2840', crowHi: '#4e4468', crowDk: '#18141f', beak: '#e3b22b', cap: '#c0302a',
    bami: '#c8822e', bamiHi: '#e8ac52', bamiDk: '#8a5218', bamiDk2: '#5e3410', noodle: '#f0d080',
    corgi: '#e0893a', corgiHi: '#f6b060', corgiDk: '#a85a1e', white: '#fbf3e0', pink: '#f08a7a',
    glass: '#cfe2ec', glassHi: '#ffffff', glassDk: '#8aa4b4', salt: '#f4f4f0'
  };
  S.EC = K;

  // ---------- Knakbert: sjokkende knakworst in een groezelig hemd ----------
  function knakbert(k) {
    return Pix.sprite(24, 34, 12, 32, (p) => {
      const step = k === 1 ? 1 : 0;
      p.rect(8, 27, 3, 4 - step, K.knakDk);
      p.rect(13, 27, 3, 4 + step - 1, K.knakDk);
      p.rect(7, 31 - step, 5, 2, '#3a2a22');
      p.rect(12, 30 + step, 5, 2, '#3a2a22');
      // lijf: een knakworst
      p.ell(12, 17, 6, 11.5, K.knak);
      p.ell(12, 17, 6, 11.5, K.knakDk, (x) => x >= 16);
      p.vl(8, 9, 24, K.knakHi);
      p.px(12, 5, K.knakDk2); p.px(11, 4, K.knakDk2); p.px(13, 4, K.knakDk2);
      // groezelig hemd
      p.rect(7, 18, 11, 8, K.shirt);
      p.vl(16, 18, 25, K.shirtDk);
      p.px(9, 21, K.stain); p.px(10, 22, K.stain); p.px(14, 24, K.stain); p.px(13, 20, '#8ab43a');
      // gezicht: chagrijnig
      p.hl(9, 16, 10, K.knakDk2);
      p.hl(10, 11, 12, OUT); p.hl(14, 15, 12, OUT);
      p.px(10, 13, '#f3efe2'); p.px(14, 13, '#f3efe2');
      p.hl(11, 14, 16, K.knakDk2); p.px(10, 17, K.knakDk2); p.px(15, 17, K.knakDk2);
      // armpjes
      const sw = k === 2 ? -5 : k === 1 ? 1 : -1;
      p.line(7, 18, 3, 22 + sw, K.knak, 2);
      p.line(17, 18, 21, 22 - sw - (k === 2 ? 4 : 0), K.knak, 2);
      // vliegjes rond zijn hoofd
      p.px(4 + k, 3, OUT); p.px(19 - k, 1, OUT);
    });
  }

  // ---------- Knakworstbert: draait zich om en lanceert stinkbollen ----------
  function knakworstbert(k) {
    return Pix.sprite(28, 34, 14, 32, (p) => {
      if (k === 0) {
        p.rect(10, 27, 3, 4, K.worstDk); p.rect(15, 27, 3, 4, K.worstDk);
        p.rect(9, 31, 5, 2, '#2a1d14'); p.rect(14, 31, 5, 2, '#2a1d14');
        p.ell(14, 16, 5.5, 12, K.worst);
        p.ell(14, 16, 5.5, 12, K.worstDk, (x) => x >= 17);
        p.vl(10, 8, 24, K.worstHi);
        // broek met bretels
        p.rect(9, 22, 11, 6, '#3b3552');
        p.vl(11, 10, 22, '#2a5a9a'); p.vl(17, 10, 22, '#2a5a9a');
        p.px(11, 23, C.gold); p.px(17, 23, C.gold);
        // gezicht: valse grijns
        p.hl(12, 13, 9, OUT); p.hl(16, 17, 9, OUT);
        p.hl(12, 17, 13, K.worstDk); p.px(13, 14, '#f3efe2'); p.px(15, 14, '#f3efe2');
        p.line(9, 14, 6, 19, K.worst, 2); p.line(19, 14, 22, 18, K.worst, 2);
      } else {
        // voorovergebogen, kont naar het doelwit (links in de sprite = achterkant)
        const puff = k === 2;
        p.rect(9, 27, 3, 4, K.worstDk); p.rect(15, 27, 3, 4, K.worstDk);
        p.rect(8, 31, 5, 2, '#2a1d14'); p.rect(14, 31, 5, 2, '#2a1d14');
        p.ell(14, 20, 11, 6, K.worst);
        p.ell(14, 20, 11, 6, K.worstDk, (x, y) => y >= 23);
        p.hl(6, 20, 15, K.worstHi);
        p.rect(4, 18, 9, 9, '#3b3552');
        p.vl(12, 15, 26, '#2a5a9a');
        // hoofd rechts, kijkt achterom
        p.disc(24, 19, 3.5, K.worst);
        p.px(24, 18, OUT); p.px(26, 18, OUT);
        p.hl(23, 26, 21, K.worstDk);
        if (puff) { p.px(1, 20, '#8ab43a'); p.px(2, 19, '#8ab43a'); p.px(1, 22, '#5e8a22'); }
      }
    });
  }

  // ---------- Vetdruppel ----------
  function vetHang(k) {
    return Pix.sprite(14, 20, 7, 0, (p) => {
      const ry = k ? 7 : 6;
      p.poly([[3.5, 6], [10.5, 6], [7, 0]], K.fat);
      p.ell(7, 6 + ry * 0.7, 5, ry, K.fat);
      p.ell(7, 6 + ry * 0.7, 5, ry, K.fatDk, (x, y) => x >= 10 || y >= 6 + ry * 1.5);
      p.px(5, 7, K.fatHi); p.px(5, 8, K.fatHi); p.px(6, 6, K.fatHi);
      p.px(5, 10 + k, OUT); p.px(9, 10 + k, OUT);
      p.px(7, 13 + k, K.fatDk);
    });
  }
  function vetFall() {
    return Pix.sprite(14, 20, 7, 10, (p) => {
      p.poly([[4, 9], [10, 9], [7, 0]], K.fat);
      p.ell(7, 12, 5, 6, K.fat);
      p.ell(7, 12, 5, 6, K.fatDk, (x, y) => x >= 10 || y >= 16);
      p.px(5, 8, K.fatHi); p.px(5, 10, K.fatHi);
      p.px(5, 12, OUT); p.px(9, 12, OUT);
      p.hl(6, 8, 15, OUT);
    });
  }
  function vetPuddle(k) {
    return Pix.sprite(24, 10, 12, 9, (p) => {
      const rx = k ? 10 : 9, ry = k ? 3 : 3.6;
      p.ell(12, 9 - ry, rx, ry, K.fat);
      p.ell(12, 9 - ry, rx, ry, K.fatDk, (x, y) => y >= 8);
      p.hl(6, 10, 9 - ry * 2 + 1, K.fatHi);
      p.px(9, 5, OUT); p.px(14, 5, OUT);
      p.px(9, 4, '#ffffff'); p.px(14, 4, '#ffffff');
    });
  }

  // ---------- Patatzak-Mimic: een kist met frietjes als tanden ----------
  function mimic(k) {
    return Pix.sprite(24, 26, 12, 25, (p) => {
      const open = k === 0 ? 5 : 9;
      const legs = k === 2;
      // romp
      p.rect(2, 15, 20, 9, C.wood);
      p.hl(2, 21, 23, C.woodDk);
      p.rect(2, 15, 2, 9, C.goldDk); p.rect(20, 15, 2, 9, C.goldDk);
      // bek
      p.rect(4, 14, 16, 2, '#3a0e18');
      p.ell(12, 15, 6, 2, '#d84a6a');
      // deksel, opengeklapt
      const ly = 14 - open;
      p.rect(2, ly - 4, 20, 5, C.wood);
      p.hl(2, 21, ly - 4, C.woodHi);
      p.rect(2, ly - 4, 2, 5, C.goldDk); p.rect(20, ly - 4, 2, 5, C.goldDk);
      p.rect(4, ly + 1, 16, open - 1, '#3a0e18');
      // frietjes-tanden boven en onder
      for (let x = 5; x <= 18; x += 3) {
        p.rect(x, ly + 1, 2, 3, '#f6d04a');
        p.rect(x + 1, 12, 2, 3, '#f6d04a');
      }
      // oogjes in het deksel
      p.px(7, ly - 2, '#ff3a2a'); p.px(16, ly - 2, '#ff3a2a');
      if (legs) {
        p.rect(5, 24, 2, 2, C.woodDk); p.rect(17, 24, 2, 2, C.woodDk);
      }
    });
  }

  // ---------- Uienring-Spook ----------
  function onion(k) {
    return Pix.sprite(22, 26, 11, 11, (p) => {
      // spooksliert
      const t = k ? 1 : 0;
      p.poly([[4, 13], [18, 13], [17, 21 + t], [14, 18 - t], [11, 23 - t], [8, 18 + t], [5, 21 - t]], K.ghost);
      p.poly([[7, 14], [15, 14], [14, 18], [11, 20], [8, 18]], K.ghostHi);
      // de uienring (met gat)
      const inRing = (x, y) => {
        const a = (x + 0.5 - 11) / 9, b = (y + 0.5 - 9) / 6.5;
        const c = (x + 0.5 - 11) / 4.5, d = (y + 0.5 - 9) / 2.8;
        return a * a + b * b <= 1 && c * c + d * d > 1;
      };
      p.ell(11, 9, 9, 6.5, K.batter, inRing);
      p.ell(11, 9, 9, 6.5, K.batterDk, (x, y) => inRing(x, y) && y >= 12);
      p.ell(11, 9, 9, 6.5, K.batterHi, (x, y) => inRing(x, y) && y <= 4);
      for (const [x, y] of [[4, 8], [6, 12], [16, 4], [18, 9], [13, 13], [8, 4]]) p.px(x, y, K.batterDk);
      // ogen en mond op de voorkant
      p.rect(6, 6, 2, 2, '#ffffff'); p.rect(14, 6, 2, 2, '#ffffff');
      p.px(7, 7, OUT); p.px(14, 7, OUT);
      p.hl(9, 13, 13, K.batterDk);
      // traantjes (uien!)
      p.px(6, 9 + k, '#8ad0ff'); p.px(16, 10 - k, '#8ad0ff');
    });
  }

  // ---------- Kaasschicht-Plak (zijaanzicht, oorsprong = contactvlak) ----------
  function cheese(k) {
    return Pix.sprite(18, 12, 9, 11, (p) => {
      const top = k ? 3 : 4;
      p.rect(1, top, 16, 11 - top, K.cheese);
      p.hl(1, 16, top, K.cheeseHi);
      p.hl(1, 16, 10, K.cheeseDk);
      for (const [x, y] of [[3, 7], [13, 6], [9, 9]]) { p.px(x, y, K.cheeseDk); p.px(x + 1, y, K.cheeseDk); }
      // smeltranden
      p.px(1, 11, K.cheese); p.px(16, 11, K.cheese); p.px(5 + k, 11, K.cheese);
      p.px(6, top + 2, '#ffffff'); p.px(11, top + 2, '#ffffff');
      p.px(6, top + 3, OUT); p.px(11, top + 3, OUT);
    });
  }

  // ---------- Sambal-Pepertje ----------
  function pepper(k) {
    return Pix.sprite(16, 22, 8, 21, (p) => {
      // pootjes
      const a = k === 0 ? 1 : k === 1 ? -1 : 0;
      p.line(6, 16, 5 - a, 20, K.stemDk, 1);
      p.line(10, 16, 11 + a, 20, K.stemDk, 1);
      p.hl(3 - a, 6 - a, 20, OUT); p.hl(10 + a, 13 + a, 20, OUT);
      // peper
      p.ell(8, 10, 4.5, 7, K.pep);
      p.poly([[5, 14], [11, 14], [6, 19]], K.pep);
      p.ell(8, 10, 4.5, 7, K.pepDk, (x, y) => x >= 11 || y >= 15);
      p.vl(5, 5, 13, K.pepHi);
      // steeltje
      p.rect(7, 1, 2, 3, K.stem);
      p.line(8, 1, 11, 0, K.stem, 1);
      p.px(6, 3, K.stemDk);
      // boze oogjes
      p.hl(5, 7, 7, OUT); p.hl(9, 11, 7, OUT);
      p.px(6, 8, '#ffffff'); p.px(10, 8, '#ffffff');
      p.px(6, 9, OUT); p.px(10, 9, OUT);
      p.hl(7, 9, 12, K.pepDk);
    });
  }

  // ---------- Flesdop-Kraai ----------
  function crow(k) {
    return Pix.sprite(28, 20, 14, 10, (p) => {
      // lijf
      p.ell(12, 11, 7, 4.5, K.crow);
      p.poly([[5, 9], [0, 7], [1, 11], [5, 12]], K.crowDk);
      p.disc(19, 8, 4, K.crow);
      p.px(20, 7, '#ffd23f'); p.px(21, 7, OUT);
      // snavel + flesdop
      p.poly([[22, 7], [27, 9], [22, 10]], K.beak);
      p.rect(24, 10, 3, 2, K.cap);
      p.px(25, 10, C.ironHi);
      // vleugels
      if (k === 0) p.poly([[8, 9], [16, 9], [11, 1]], K.crowHi);
      else if (k === 1) p.poly([[8, 11], [16, 11], [11, 18]], K.crowHi);
      else { p.ell(11, 11, 5, 3, K.crowHi); p.vl(10, 15, 18, K.beak); p.vl(14, 15, 18, K.beak); }
      p.px(13, 12, K.crowDk);
    });
  }

  // ---------- Bamiblok-Golem ----------
  function golem(k) {
    return Pix.sprite(36, 46, 18, 44, (p) => {
      const sink = k === 3 ? 2 : 0;
      const lA = k === 1 ? 2 : 0, lB = k === 1 ? 0 : k === 0 ? 2 : 0;
      p.rect(9, 37, 7, 6 - lA, K.bamiDk); p.rect(20, 37, 7, 6 - lB, K.bamiDk);
      p.rect(8, 42 - lA, 9, 2, K.bamiDk2); p.rect(19, 42 - lB, 9, 2, K.bamiDk2);
      // het blok
      const y0 = 8 + sink;
      p.rect(5, y0, 26, 29, K.bami);
      p.hl(5, 30, y0, K.bamiHi);
      p.rect(27, y0, 4, 29, K.bamiDk);
      p.hl(5, 30, y0 + 28, K.bamiDk2);
      // mie-slierten, groente
      const N = [[7, 12, 14], [12, 15, 22], [8, 20, 16], [18, 24, 26], [10, 28, 20], [20, 31, 25], [7, 33, 12]];
      for (const [x0, y, x1] of N) { p.hl(x0, x1, y + sink, K.noodle); p.px(x1 + 1, y + 1 + sink, K.noodle); }
      p.px(15, 18 + sink, C.green); p.px(23, 13 + sink, C.green); p.px(9, 26 + sink, C.red); p.px(24, 30 + sink, C.red);
      // ogen: gloeiende frituurkooltjes
      p.rect(11, 15 + sink, 4, 3, '#2a1408'); p.rect(21, 15 + sink, 4, 3, '#2a1408');
      p.rect(12, 16 + sink, 2, 1, '#ffd23f'); p.rect(22, 16 + sink, 2, 1, '#ffd23f');
      p.hl(14, 22, 23 + sink, K.bamiDk2);
      // armen
      if (k === 2) {
        p.rect(0, 0, 6, 15, K.bami); p.rect(30, 0, 6, 15, K.bami);
        p.vl(5, 0, 14, K.bamiDk); p.vl(35, 0, 14, K.bamiDk);
        p.rect(0, 0, 6, 3, K.bamiHi); p.rect(30, 0, 6, 3, K.bamiHi);
      } else if (k === 3) {
        p.rect(1, 26, 7, 16, K.bami); p.rect(28, 26, 7, 16, K.bami);
        p.hl(1, 7, 41, K.bamiDk2); p.hl(28, 34, 41, K.bamiDk2);
      } else {
        p.rect(0, 15, 6, 15, K.bami); p.rect(30, 15, 6, 15, K.bami);
        p.vl(5, 15, 29, K.bamiDk); p.vl(35, 15, 29, K.bamiDk);
        p.hl(0, 5, 29, K.bamiDk2); p.hl(30, 35, 29, K.bamiDk2);
      }
    });
  }

  // ---------- Cheddar-Pup ----------
  function pup(k) {
    return Pix.sprite(26, 18, 13, 16, (p) => {
      const bark = k === 2;
      const hy = bark ? -1 : 0;
      // pootjes
      const a = k === 0 ? 1 : k === 1 ? -1 : 0;
      for (const [x, d] of [[6, a], [9, -a], [14, a], [17, -a]]) p.rect(x + d, 13, 2, 3, K.corgiDk);
      // lijf + buik
      p.ell(12, 10, 8, 4, K.corgi);
      p.ell(12, 11, 7, 2.5, K.white, (x, y) => y >= 11);
      p.hl(6, 16, 6, K.corgiHi);
      // staartje
      p.disc(4, 8, 1.6, K.corgiHi);
      // kop
      p.disc(19, 7 + hy, 4, K.corgi);
      p.ell(21.5, 9 + hy, 2.5, 1.6, K.white);
      p.poly([[16, 5 + hy], [16.5, 0 + hy], [19, 4 + hy]], K.corgi);
      p.poly([[19, 4 + hy], [21, 0 + hy], [22, 5 + hy]], K.corgi);
      p.px(17, 3 + hy, K.pink); p.px(21, 3 + hy, K.pink);
      p.px(20, 6 + hy, OUT);
      p.px(24, 8 + hy, OUT);
      if (bark) { p.px(23, 10 + hy, '#c0302a'); p.px(24, 10 + hy, '#c0302a'); }
      // kaasbandje (Cheddar!)
      p.hl(16, 19, 10 + hy, K.cheese);
      p.px(17, 11 + hy, K.cheeseHi);
    });
  }

  // ---------- Zoutvaatje-Schutter ----------
  function salt(k) {
    return Pix.sprite(20, 28, 10, 26, (p) => {
      p.rect(5, 23, 3, 3, '#545868'); p.rect(12, 23, 3, 3, '#545868');
      p.rect(4, 10, 12, 14, K.glass);
      p.rect(5, 15 - k, 10, 8 + k, K.salt);
      p.vl(5, 11, 22, K.glassHi);
      p.vl(15, 10, 23, K.glassDk);
      p.hl(4, 15, 23, K.glassDk);
      // dop met gaatjes + piratenbandana
      p.rect(4, 5, 12, 5, C.iron);
      p.ell(10, 5, 6, 2, C.iron);
      p.hl(5, 14, 9, C.ironDk);
      p.px(7, 4, C.ironDk); p.px(10, 3, C.ironDk); p.px(13, 4, C.ironDk);
      p.rect(4, 6, 12, 2, '#c0302a');
      p.px(16, 7, '#c0302a'); p.px(17, 8, '#c0302a'); p.px(16, 9, '#7a1a18');
      // gezicht op het glas
      p.px(7, 13, OUT); p.px(12, 13, OUT);
      p.hl(8, 11, 17, OUT);
      p.px(6, 12, OUT);
    });
  }

  // ---------- Frietvork-val (2 tegels breed, oorsprong = vloeroppervlak midden) ----------
  function vorkval(stage) {
    return Pix.sprite(34, 22, 17, 21, (p) => {
      p.rect(1, 19, 32, 3, C.ironDk);
      p.hl(1, 32, 19, C.iron);
      for (let x = 3; x < 32; x += 4) p.rect(x, 20, 2, 1, '#1a1218');
      const hgt = [0, 4, 17][stage];
      if (!hgt) return;
      for (let i = 0; i < 4; i++) {
        const x = 4 + i * 8;
        // steel met vier tanden, in de top een frietje
        p.rect(x + 1, 19 - hgt + 4, 2, hgt - 4, C.ironDk);
        p.vl(x + 1, 19 - hgt + 4, 18, C.iron);
        for (const dx of [0, 1, 2, 3]) p.vl(x + dx, 19 - hgt, 19 - hgt + 3, C.ironHi);
        if (stage === 2 && i % 2 === 0) p.rect(x + 1, 19 - hgt - 2, 2, 3, '#f6d04a');
      }
    });
  }

  // ---------- Stekelbitterbal ----------
  function spikeball(k) {
    return Pix.sprite(20, 20, 10, 10, (p) => {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + (k ? Math.PI / 8 : 0);
        const ca = Math.cos(a), sa = Math.sin(a);
        p.poly([[10 + ca * 9, 10 + sa * 9], [10 + Math.cos(a + 0.45) * 5, 10 + Math.sin(a + 0.45) * 5], [10 + Math.cos(a - 0.45) * 5, 10 + Math.sin(a - 0.45) * 5]], C.ironHi);
      }
      p.disc(10, 10, 6, C.bitter);
      p.disc(10, 10, 6, C.bitterDk, (x, y) => x + y >= 22);
      p.px(8, 7, C.bitterHi); p.px(7, 8, C.bitterHi); p.px(12, 12, C.bitterDk);
    });
  }

  // ---------- Vetspuwer (muurmondstuk, oorsprong = muurvlak midden) ----------
  const vetspuwer = () => Pix.sprite(16, 20, 1, 10, (p) => {
    p.rect(1, 1, 5, 18, C.ironDk);
    p.rect(2, 2, 3, 16, C.iron);
    p.px(3, 4, C.ironHi); p.px(3, 15, C.ironHi);
    p.rect(5, 6, 6, 8, C.iron);
    p.hl(5, 10, 6, C.ironHi);
    p.rect(10, 5, 4, 10, C.ironDk);
    p.rect(12, 8, 2, 4, '#1a1218');
    p.px(7, 12, K.fatDk);
  });

  // ---------- Uitdagingskist ----------
  function fairyChest(state) {
    return Pix.sprite(28, 24, 14, 23, (p) => {
      const locked = state === 'locked';
      const body = locked ? '#5a5866' : '#5a3a8a', bodyHi = locked ? '#7a7888' : '#8a5ac0', bodyDk = locked ? '#3a3846' : '#3a2260';
      const band = locked ? '#3a3e50' : C.gold, bandHi = locked ? '#8a8ea0' : C.goldHi;
      p.rect(3, 12, 22, 11, body);
      p.hl(3, 24, 12, bodyHi);
      p.hl(3, 24, 22, bodyDk);
      p.rect(3, 12, 2, 11, band); p.rect(23, 12, 2, 11, band);
      p.hl(3, 24, 17, band);
      if (state !== 'open') {
        p.rect(3, 5, 22, 7, body);
        p.ell(14, 6, 11, 4, body, (x, y) => y <= 6);
        p.hl(4, 23, 4, bodyHi);
        p.rect(3, 4, 2, 8, band); p.rect(23, 4, 2, 8, band);
        p.rect(11, 8, 6, 7, band);
        p.disc(14, 11, 2, locked ? '#6a6a7a' : '#ff6ad8');
        p.px(13, 10, locked ? '#9a9aaa' : '#ffd0f4');
        p.px(5, 5, bandHi); p.px(22, 5, bandHi);
      } else {
        p.rect(3, 1, 22, 4, bodyDk);
        p.hl(3, 24, 1, body);
        p.rect(5, 6, 18, 6, '#1a1030');
        p.rect(6, 9, 16, 3, '#c88aff');
        p.px(9, 8, '#ffffff'); p.px(14, 7, '#f0d0ff'); p.px(19, 8, '#ffffff');
        p.rect(11, 12, 6, 3, band);
      }
      if (locked) {
        // kettingen kruislings
        for (let i = 0; i < 9; i++) {
          p.px(4 + i * 2.4, 6 + i * 1.8, '#cfd3e0');
          p.px(24 - i * 2.4, 6 + i * 1.8, '#cfd3e0');
        }
        p.rect(12, 14, 4, 4, '#8a8ea0');
        p.px(13, 15, OUT);
      }
    });
  }

  // ---------- conditie-iconen (11x11) ----------
  const COND_ICON = {
    NO_HIT: (p) => {
      p.disc(3.5, 4, 2.5, '#d92b1c'); p.disc(7.5, 4, 2.5, '#d92b1c');
      p.poly([[1, 5], [10, 5], [5.5, 10]], '#d92b1c');
      p.px(3, 3, '#ff8a7a');
      p.line(0, 10, 10, 0, '#f3efe2', 1);
    },
    NO_JUMP: (p) => {
      p.poly([[5.5, 0], [10, 5], [7, 5], [7, 9], [4, 9], [4, 5], [1, 5]], '#9fe07a');
      p.line(0, 10, 10, 0, '#d92b1c', 1);
    },
    KILL_ALL: (p) => {
      p.disc(5.5, 4.5, 4, '#f3efe2');
      p.rect(3, 7, 5, 3, '#f3efe2');
      p.rect(3, 4, 2, 2, OUT); p.rect(6, 4, 2, 2, OUT);
      p.px(4, 9, OUT); p.px(6, 9, OUT);
    },
    TIME_LIMIT: (p) => {
      p.hl(1, 9, 0, C.woodHi); p.hl(1, 9, 10, C.woodHi);
      p.poly([[2, 1], [9, 1], [5.5, 5.5]], '#bfe0ff');
      p.poly([[5.5, 5.5], [9, 10], [2, 10]], '#bfe0ff');
      p.poly([[4, 8], [7, 8], [8, 10], [3, 10]], C.gold);
      p.px(5, 4, C.gold);
    },
    DONT_LOOK: (p) => {
      p.ell(5.5, 5.5, 5, 3, '#f3efe2');
      p.disc(5.5, 5.5, 2, '#3a7fe0');
      p.px(5, 5, OUT);
      p.line(0, 10, 10, 0, '#d92b1c', 1);
    }
  };
  S.condIcon = (id) => {
    const key = 'cond:' + id;
    if (!S.cache[key]) S.cache[key] = Pix.sprite(12, 12, 6, 6, (p) => { if (COND_ICON[id]) COND_ICON[id](p); });
    return S.cache[key];
  };

  // ---------- rune-icoon: een stenen tablet met een gloeiend teken ----------
  S.runeIcon = (color) => {
    const key = 'rune:' + color;
    if (!S.cache[key]) {
      S.cache[key] = Pix.sprite(14, 16, 7, 8, (p) => {
        p.rect(2, 2, 10, 13, '#6a6080');
        p.ell(7, 2.5, 5, 2.5, '#6a6080');
        p.vl(2, 2, 14, '#948aa8');
        p.hl(2, 11, 14, '#40384e');
        p.vl(7, 4, 12, color);
        p.line(4, 6, 10, 9, color, 1);
        p.line(10, 6, 4, 9, color, 1);
        p.px(7, 4, '#ffffff');
      });
    }
    return S.cache[key];
  };

  // ---------- behekst portret: exact het schilderij van de muur (zelfde tekenfunctie als het decor) ----------
  S.PORTRAIT_VARIANTS = ['frietchinees', 'peking', 'landschap', 'kroket', 'patatjap'];
  S.portrait = (variant) => {
    const key = 'portrait:' + variant;
    if (!S.cache[key]) {
      S.cache[key] = Pix.sprite(36, 36, 18, 17, (p) => {
        FL.DECOR.painting(p, 2, 2, { variant }, null, { seed: 0 });
      }, { outline: false });
    }
    return S.cache[key];
  };
  // gloeiende ogen die in het portret verschijnen (ook in een landschap of stilleven)
  S.portraitEyes = (k) => {
    const key = 'portraitEyes:' + k;
    if (!S.cache[key]) {
      S.cache[key] = Pix.sprite(12, 6, 6, 3, (p) => {
        for (const x of [2, 8]) {
          p.rect(x - 1, 1, 3, 3, k ? '#ffe0a0' : '#ff3a2a');
          p.px(x, 2, k ? '#ffffff' : '#ffd23f');
        }
      }, { outline: false });
    }
    return S.cache[key];
  };

  Object.assign(S.BUILDERS, {
    knakbert0: () => knakbert(0), knakbert1: () => knakbert(1), knakbertStink: () => knakbert(2),
    worstbert0: () => knakworstbert(0), worstbertAim: () => knakworstbert(1), worstbertFire: () => knakworstbert(2),
    vetHang0: () => vetHang(0), vetHang1: () => vetHang(1), vetFall: () => vetFall(),
    vetPuddle0: () => vetPuddle(0), vetPuddle1: () => vetPuddle(1),
    mimic0: () => mimic(0), mimic1: () => mimic(1), mimicHop: () => mimic(2),
    onion0: () => onion(0), onion1: () => onion(1),
    cheese0: () => cheese(0), cheese1: () => cheese(1),
    pepper0: () => pepper(0), pepper1: () => pepper(1), pepperIdle: () => pepper(2),
    crowUp: () => crow(0), crowDown: () => crow(1), crowPerch: () => crow(2),
    golem0: () => golem(0), golem1: () => golem(1), golemRaise: () => golem(2), golemSlam: () => golem(3),
    pup0: () => pup(0), pup1: () => pup(1), pupBark: () => pup(2),
    salt0: () => salt(0), salt1: () => salt(1),
    vorkvalDown: () => vorkval(0), vorkvalWarn: () => vorkval(1), vorkvalUp: () => vorkval(2),
    spikeball0: () => spikeball(0), spikeball1: () => spikeball(1),
    vetspuwer: vetspuwer,
    fairyChest: () => fairyChest('closed'), fairyChestOpen: () => fairyChest('open'), fairyChestLocked: () => fairyChest('locked'),
    // projectielen
    stinkbal: () => Pix.sprite(10, 10, 5, 5, (p) => {
      p.disc(5, 5, 3.6, '#6e5a2a');
      p.disc(5, 5, 3.6, '#4a3a18', (x, y) => x + y >= 11);
      p.px(4, 3, '#a8904a'); p.px(6, 6, '#8ab43a');
    }),
    flesdop: () => Pix.sprite(8, 8, 4, 4, (p) => {
      p.disc(4, 4, 3, K.cap);
      for (let i = 0; i < 8; i++) p.px(4 + Math.round(Math.cos(i * 0.785) * 3.4), 4 + Math.round(Math.sin(i * 0.785) * 3.4), '#7a1a18');
      p.px(3, 3, '#ff8a7a');
    }),
    zoutkorrel: () => Pix.sprite(5, 5, 2, 2, (p) => { p.rect(1, 1, 3, 3, K.salt); p.px(1, 1, '#ffffff'); p.px(3, 3, '#b8c8d0'); }),
    frietvorkWerp: () => Pix.sprite(26, 7, 13, 3, (p) => {
      p.hl(0, 17, 3, C.woodDk); p.hl(1, 16, 2, C.wood);
      p.vl(18, 0, 6, C.ironHi);
      for (const dy of [0, 3, 6]) p.hl(19, 25, dy, C.ironHi);
    }),
    uienTraan: () => Pix.sprite(7, 9, 3, 4, (p) => {
      p.poly([[3.5, 0], [6, 5], [1, 5]], '#8ad0ff');
      p.disc(3.5, 5.5, 2.4, '#8ad0ff');
      p.px(2, 5, '#ffffff');
    })
  });
})(window.FL = window.FL || {});
