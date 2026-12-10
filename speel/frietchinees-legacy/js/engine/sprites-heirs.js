// Frietchinees Legacy — engine/sprites-heirs.js
// Extra pixel art voor oplevering 3: drakenvleugels (Sambaldraak), het pannendeksel-schild,
// de Cheddar-Golf, de frituurlamp, talent-iconen voor de HUD en de stamboom, en het icoon
// van de klasse-spreuk Sambalspuug. Alles procedureel met #111118-outline.
(function (FL) {
  'use strict';
  const Pix = FL.Pix;
  const S = FL.Sprites;
  const C = S.C;
  const OUT = Pix.OUT;

  // ---------- Drakenvleugels (3 frames), scharnier op (3,4) ----------
  function wing(k) {
    return Pix.sprite(22, 18, 3, 4, (p) => {
      const lift = [-5, 0, 5][k];
      const tip = [2 + lift, 6, 10 + lift][k];
      // botten
      p.line(3, 4, 12, 2 + lift, '#7a1410', 2);
      p.line(12, 2 + lift, 20, tip, '#7a1410', 1);
      // vlies
      p.poly([[3, 4], [12, 2 + lift], [20, tip], [15, 13], [9, 14], [4, 10]], '#b0201a');
      p.poly([[5, 8], [12, 5 + lift], [17, tip + 2], [13, 12], [8, 13]], '#d8481a');
      // vingerlijnen
      p.line(12, 2 + lift, 13, 12, '#7a1410', 1);
      p.line(16, 4 + lift / 2, 15, 12, '#7a1410', 1);
      p.px(20, tip, '#ffd23f');
    });
  }

  Object.assign(S.BUILDERS, {
    wing0: () => wing(0),
    wing1: () => wing(1),
    wing2: () => wing(2),

    // ---- Pannendeksel van de Frituurridder (zijaanzicht), greep links ----
    lid: () => Pix.sprite(10, 22, 2, 11, (p) => {
      p.ell(5, 11, 3, 10, C.ironDk);
      p.ell(5, 11, 2, 9, C.iron);
      p.vl(4, 3, 18, C.ironHi);
      p.vl(6, 4, 17, '#6a6e80');
      p.rect(1, 9, 2, 5, C.woodDk);
      p.px(1, 10, C.woodHi);
      p.px(5, 1, '#fff6c0');
    }),
    // geüpgradede variant: Sauspaladijn heeft een vergulde deksel
    lidGold: () => Pix.sprite(10, 22, 2, 11, (p) => {
      p.ell(5, 11, 3, 10, C.goldDk);
      p.ell(5, 11, 2, 9, C.gold);
      p.vl(4, 3, 18, C.goldHi);
      p.vl(6, 4, 17, C.goldDk);
      p.rect(1, 9, 2, 5, C.woodDk);
      p.px(1, 10, C.woodHi);
      p.px(5, 11, '#c0302a');
    }),

    // ---- Cheddar-Golf (Corgi-Verrader): halve maan van gesmolten kaas ----
    cheddarWave: () => Pix.sprite(18, 30, 9, 15, (p) => {
      p.ell(8, 15, 7, 14, '#c9761a');
      p.ell(9, 15, 6, 13, '#e3a72f');
      p.ell(10, 15, 4, 11, '#ffd23f');
      p.g.globalCompositeOperation = 'destination-out';
      p.ell(4, 15, 6, 13, '#000');
      p.g.globalCompositeOperation = 'source-over';
      p.px(13, 9, '#fff6c0');
      p.px(14, 15, '#fff6c0');
      p.px(13, 21, '#fff6c0');
      // druipers
      p.vl(11, 27, 29, '#e3a72f');
      p.vl(12, 2, 3, '#e3a72f');
    }),

    // ---- Corgi-oortjes boven op het hoofd van de Verrader ----
    corgiEars: () => Pix.sprite(14, 7, 7, 6, (p) => {
      p.poly([[1, 6], [3, 0], [6, 6]], '#e3a72f');
      p.poly([[8, 6], [11, 0], [13, 6]], '#e3a72f');
      p.px(3, 3, '#f6d6c0'); p.px(11, 3, '#f6d6c0');
    }),

    // ---- Frituurlamp op de helm van de Bamibrok-Delver ----
    headLamp: () => Pix.sprite(9, 7, 4, 6, (p) => {
      p.rect(1, 2, 7, 4, '#c79a2e');
      p.hl(1, 7, 2, '#ffd86a');
      p.rect(5, 3, 3, 2, '#fff6c0');
      p.px(0, 5, '#8f6c1c');
    }),

    // ---- Vlekgeest-kroon (geüpgrade: Vlekkoning(in)) ----
    lichCrown: () => Pix.sprite(11, 6, 5, 5, (p) => {
      p.rect(1, 2, 9, 3, '#8ad0ff');
      p.px(1, 1, '#8ad0ff'); p.px(5, 0, '#8ad0ff'); p.px(5, 1, '#8ad0ff'); p.px(9, 1, '#8ad0ff');
      p.px(5, 3, '#ffffff');
    }),

    // ---- Kroon voor de Kroketkoning(in) ----
    kingCrown: () => Pix.sprite(11, 6, 5, 5, (p) => {
      p.rect(1, 2, 9, 3, C.gold);
      p.px(1, 1, C.gold); p.px(5, 0, C.gold); p.px(5, 1, C.gold); p.px(9, 1, C.gold);
      p.px(3, 3, '#c0302a'); p.px(7, 3, '#3a7fe0');
      p.hl(1, 9, 2, C.goldHi);
    }),

    // ---- Wok-hoofdband van de Shinobi ----
    headband: () => Pix.sprite(14, 6, 7, 3, (p) => {
      p.rect(2, 1, 11, 3, '#2b6f4a');
      p.hl(2, 12, 1, '#4a9a6a');
      p.line(2, 3, 0, 5, '#2b6f4a', 1);
      p.rect(8, 2, 2, 1, '#c0c8d0');
    })
  });

  // ---------- spreuk-icoon Sambalspuug ----------
  S.ICONS.sambalvuur = (p) => {
    p.poly([[2, 9], [8, 3], [10, 8], [14, 6], [11, 13], [5, 14]], '#d8481a');
    p.poly([[5, 11], [8, 6], [10, 10], [12, 9], [10, 12]], '#ffb23a');
    p.disc(8, 11, 1.5, '#fff6c0');
  };

  // ---------- talent-iconen (16x16) ----------
  const TALENT = {
    dekselschild(p) {
      p.ell(8, 8, 6.5, 6.5, C.ironDk);
      p.ell(8, 8, 5.5, 5.5, C.iron);
      p.disc(8, 8, 1.5, C.woodDk);
      p.px(5, 5, C.ironHi); p.px(6, 4, C.ironHi);
    },
    spreukwissel(p) {
      p.line(3, 6, 12, 6, '#9fd0ff', 1);
      p.poly([[12, 3], [15, 6], [12, 9]], '#9fd0ff');
      p.line(4, 11, 13, 11, '#c9a0ff', 1);
      p.poly([[4, 8], [1, 11], [4, 14]], '#c9a0ff');
    },
    lekkelkreet(p) {
      p.disc(4, 8, 3, '#f1c08e');
      p.rect(5, 7, 2, 3, '#7a2020');
      for (const r of [5, 8, 11]) {
        for (let a = -0.9; a <= 0.9; a += 0.18) p.px(4 + Math.cos(a) * r, 8 + Math.sin(a) * r, '#ffd23f');
      }
    },
    mayomist(p) {
      p.disc(6, 9, 4, C.mayoDk);
      p.disc(10, 7, 4.5, C.mayo);
      p.disc(8, 11, 3.5, C.mayoHi);
      p.px(9, 6, '#ffffff');
    },
    wokflits(p) {
      p.poly([[9, 1], [4, 9], [8, 9], [6, 15], [13, 6], [9, 6]], '#ffd23f');
      p.poly([[9, 3], [6, 8], [9, 8]], '#fff6c0');
    },
    frituurlamp(p) {
      p.rect(4, 6, 8, 7, '#c79a2e');
      p.hl(4, 11, 6, '#ffd86a');
      p.rect(6, 8, 4, 3, '#fff6c0');
      p.hl(6, 9, 4, '#8f6c1c');
      p.vl(8, 2, 4, '#8f6c1c');
    },
    dubbeledosis(p) {
      p.disc(5, 9, 3.5, '#d92b1c');
      p.disc(11, 7, 4.5, '#ff5a2a');
      p.px(10, 5, '#ffffff');
      p.hl(2, 4, 2, '#ffd23f'); p.vl(3, 1, 3, '#ffd23f');
    },
    afwasmiddelruil(p) {
      p.rect(5, 4, 6, 10, '#3ab0a0');
      p.hl(5, 10, 4, '#7ae0d0');
      p.rect(7, 1, 2, 3, '#f3efe2');
      p.rect(6, 8, 4, 3, '#f3efe2');
      p.px(7, 9, '#d9342b'); p.px(8, 9, '#3a7fe0');
    },
    sambalvuur(p) {
      p.poly([[1, 8], [7, 4], [15, 2], [11, 8], [15, 14], [7, 12]], '#d8481a');
      p.poly([[4, 8], [8, 6], [12, 5], [10, 8], [12, 11], [8, 10]], '#ffb23a');
      p.px(9, 8, '#fff6c0');
    },
    cheddargolf(p) {
      p.ell(9, 8, 5, 7, '#e3a72f');
      p.g.globalCompositeOperation = 'destination-out';
      p.ell(6, 8, 4, 6, '#000');
      p.g.globalCompositeOperation = 'source-over';
      p.px(12, 5, '#fff6c0');
      p.px(2, 4, '#e3a72f'); p.px(3, 12, '#e3a72f');
    }
  };
  S.talentIcon = (id) => {
    const key = 'talent:' + id;
    if (!S.cache[key]) S.cache[key] = Pix.sprite(18, 18, 9, 9, (p) => { if (TALENT[id]) TALENT[id](p); });
    return S.cache[key];
  };

  // ---------- trait-iconen (11x11): één herkenbaar symbool per afwijking ----------
  const TRAIT = {
    NEARSIGHTED(p) { p.ring(3, 5, 2, '#9fd0ff'); p.ring(7, 5, 2, '#9fd0ff'); p.px(5, 5, '#9fd0ff'); },
    FARSIGHTED(p) { p.ring(3, 5, 2, '#ffd23f'); p.ring(7, 5, 2, '#ffd23f'); p.hl(2, 8, 2, '#ffd23f'); },
    COLOR_BLIND(p) { p.disc(5, 5, 4, '#8a8a8a'); p.disc(5, 5, 4, '#d0d0d0', (x) => x > 5); },
    NOSTALGIC(p) { p.rect(1, 2, 8, 6, '#c9a46a'); p.rect(2, 3, 6, 4, '#7a5a30'); p.px(3, 4, '#f3e0b0'); },
    VERTIGO(p) { p.ring(5, 5, 3.5, '#c9a0ff'); p.poly([[7, 1], [9, 3], [6, 3]], '#c9a0ff'); },
    DWARFISM(p) { p.disc(5, 7, 2.5, C.bitter); p.px(4, 6, C.bitterHi); },
    GIGANTISM(p) { p.ell(5, 5, 3, 4.5, C.kroket); p.px(4, 3, C.kroketHi); },
    ECTOMORPH(p) { p.rect(4, 1, 2, 9, '#e8b83a'); p.vl(4, 1, 9, '#fff1a8'); },
    ENDOMORPH(p) { p.disc(5, 5, 4, '#d8c88a'); p.disc(4, 4, 1.5, '#fffbe8'); },
    HYPERGONADISM(p) { p.poly([[1, 5], [6, 2], [6, 8]], '#d92b1c'); p.rect(6, 4, 4, 3, '#ff7a4a'); },
    FLEXIBLE(p) { for (let x = 1; x < 10; x++) p.px(x, 5 + Math.round(Math.sin(x * 1.1) * 2.5), '#f6c945'); },
    DYSLEXIA(p) { p.rect(1, 2, 3, 6, '#f3efe2'); p.rect(6, 2, 3, 6, '#f3efe2'); p.px(2, 4, OUT); p.px(7, 6, OUT); },
    STEREO_BLIND(p) { p.rect(1, 3, 8, 5, '#c8822e'); p.hl(1, 8, 3, '#e8ac52'); },
    COPROLALIA(p) { p.rect(1, 1, 8, 6, '#f3efe2'); p.poly([[2, 7], [4, 7], [2, 9]], '#f3efe2'); p.hl(2, 7, 3, '#d9342b'); p.hl(3, 6, 5, '#d9342b'); },
    IBS(p) { p.disc(3, 6, 2.5, '#7a5a30'); p.disc(6, 5, 3, '#8a6a3a'); p.disc(7, 7, 2, '#5a3a1a'); },
    CIP(p) { p.poly([[5, 9], [1, 4], [3, 1], [5, 3], [7, 1], [9, 4]], '#5a5060'); p.line(1, 9, 9, 1, '#d9342b', 1); },
    DEMENTIA(p) { p.disc(5, 4, 3.5, '#c9a0ff'); p.rect(2, 4, 7, 5, '#c9a0ff'); p.px(4, 4, OUT); p.px(6, 4, OUT); p.px(3, 9, '#c9a0ff'); p.px(7, 9, '#c9a0ff'); },
    SAVANT(p) { p.rect(1, 1, 8, 8, '#f3efe2'); p.px(3, 3, OUT); p.px(5, 5, OUT); p.px(7, 7, OUT); },
    TUNNEL_VISION(p) { p.rect(0, 0, 10, 10, '#2a2433'); p.disc(5, 5, 2.5, '#ffd23f'); }
  };
  S.traitIcon = (id) => {
    const key = 'trait:' + id;
    if (!S.cache[key]) S.cache[key] = Pix.sprite(12, 12, 6, 6, (p) => { p.g.translate(1, 1); if (TRAIT[id]) TRAIT[id](p); p.g.setTransform(1, 0, 0, 1, 0, 0); });
    return S.cache[key];
  };
})(window.FL = window.FL || {});
