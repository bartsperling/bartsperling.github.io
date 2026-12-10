// Frietchinees Legacy — engine/sprites-manor.js
// Pixel-art voor het voorhof (MANOR_HUB): de vier stationhouders uit de lore, hun kramen, het bouwbord,
// een dichtgetimmerde bouwplaats, en de iconen voor uitrusting en blauwdrukken. Alles procedureel,
// met de automatische #111118-outline.
(function (FL) {
  'use strict';
  const Pix = FL.Pix;
  const S = FL.Sprites;
  const OUT = Pix.OUT;

  // ---------- personages (16x30, voeten op y=29) ----------
  function legs(p, k, col, shoe) {
    const a = k ? 1 : 0;
    p.rect(5, 23, 3, 5 - a, col);
    p.rect(9, 23, 3, 5 - (1 - a), col);
    p.rect(4, 28 - a, 4, 2, shoe);
    p.rect(9, 28 - (1 - a), 4, 2, shoe);
  }
  function face(p, x, y, skin, skinDk) {
    p.ell(x, y, 4, 4, skin);
    p.ell(x, y + 1, 4, 3, skinDk, (xx, yy) => yy > y + 2);
    p.px(x - 2, y, OUT);
    p.px(x + 2, y, OUT);
  }

  // Bernard Eikenhout: ex-Praxis-medewerker in een oranje schort, met zijn egel Prikkie
  function bernard(k) {
    return Pix.sprite(16, 30, 8, 29, (p) => {
      legs(p, k, '#3a3a4a', '#2a1a10');
      p.rect(3, 12, 10, 12, '#5a6a7a');
      p.rect(4, 13, 8, 11, '#e8822a');
      p.hl(4, 11, 13, '#ffb060');
      p.rect(7, 16, 2, 2, '#ffffff');
      // armen met een hamer
      p.rect(2, 13, 2, 8, '#5a6a7a');
      p.rect(12, 13 + k, 2, 7, '#5a6a7a');
      p.rect(13, 9 + k, 1, 8, '#8a5530');
      p.rect(11, 8 + k, 5, 3, '#8a8090');
      face(p, 8, 7, '#e8b088', '#b87a50');
      // pet en grijze snor
      p.rect(3, 2, 10, 3, '#c0302a');
      p.rect(3, 4, 12, 1, '#8a1a18');
      p.hl(6, 10, 9, '#d8d8e0');
    });
  }
  const prikkie = (k) => Pix.sprite(11, 8, 5, 7, (p) => {
    p.ell(5, 5, 5, 3, '#6a4a2a');
    for (let i = 0; i < 5; i++) p.px(1 + i * 2, 1 + (i % 2) + k, '#3a2a1a');
    p.ell(9, 6, 2, 1.5, '#d8b888');
    p.px(10, 5, OUT);
    p.px(3, 7, '#3a2a1a'); p.px(7, 7, '#3a2a1a');
  });

  // Sausophie, de Zachte Zwelm van Zuringdorp: zuringgroene kap, een zwevende bol saus
  function sausophie(k) {
    return Pix.sprite(18, 32, 9, 31, (p) => {
      // gewaad tot de grond, golvend
      p.poly([[3, 30], [15, 30], [13, 12], [5, 12]], '#4a7a3a');
      p.poly([[4, 30], [9, 30], [8, 14], [5, 14]], '#5e9a48');
      for (let x = 3; x <= 15; x += 3) p.px(x, 30 - ((x + k) % 2), '#3a5a2a');
      p.hl(5, 13, 18, '#c88aff');
      // kap
      p.ell(9, 8, 6, 6, '#3a6a2e');
      p.ell(9, 9, 4, 4, '#2a1a30');
      p.px(8, 9, '#c88aff'); p.px(11, 9, '#c88aff');
      p.poly([[9, 0], [12, 4], [6, 4]], '#3a6a2e');
      // zwevende saus
      p.disc(16, 14 - k, 2, '#c0302a');
      p.px(15, 13 - k, '#ff8a7a');
    });
  }

  // Bamibrokbram: gele bouwhelm, een bamiblok onder de arm, een rol blauwdruk
  function bram(k) {
    return Pix.sprite(16, 30, 8, 29, (p) => {
      legs(p, k, '#3a5a8a', '#4a3020');
      p.rect(3, 12, 10, 12, '#c79a2e');
      p.rect(3, 18, 10, 2, '#f3efe2');
      p.rect(2, 13, 2, 8, '#c79a2e');
      p.rect(12, 13, 2, 8, '#c79a2e');
      // bamiblok
      p.rect(11, 15 - k, 5, 5, '#e8a838');
      p.hl(11, 15, 15 - k, '#ffd86a');
      p.px(13, 17 - k, '#8a5a1a');
      // blauwdruk onder de andere arm
      p.rect(0, 14, 3, 7, '#3a6aaa');
      p.vl(1, 14, 20, '#e8f0ff');
      face(p, 8, 7, '#c98e5e', '#9a6238');
      p.ell(8, 3, 6, 3, '#f6c431', (x, y) => y <= 4);
      p.hl(1, 14, 4, '#c9a23a');
      p.hl(5, 11, 10, '#5a3418');
    });
  }

  // Poortwachter Joris: gevangenisbewaker met vergiet-helm, sleutelbos en een frietvork-hellebaard
  function joris(k) {
    return Pix.sprite(20, 36, 10, 35, (p) => {
      p.rect(6, 29, 3, 5, '#3a2a3a'); p.rect(11, 29, 3, 5, '#3a2a3a');
      p.rect(5, 33, 4, 2, '#1a1220'); p.rect(11, 33, 4, 2, '#1a1220');
      p.rect(4, 15, 12, 15, '#6a2a2a');
      p.rect(5, 16, 10, 13, '#8a3a2a');
      p.hl(4, 15, 24, '#3a2a1a');
      // sleutelbos
      p.ring(13, 26, 2, '#f6c431');
      p.px(14, 28, '#f6c431'); p.px(12, 29, '#c9a23a');
      // hellebaard met frietvork-kop
      p.vl(18, 2 + k, 34, '#8a5530');
      for (const dx of [-2, 0, 2]) p.vl(18 + dx, 0 + k, 4 + k, '#c8c4d0');
      p.hl(16, 20, 4 + k, '#c8c4d0');
      p.rect(16, 16, 3, 4, '#e8b088');
      face(p, 10, 10, '#e8b088', '#b87a50');
      // vergiet-helm
      p.ell(10, 6, 6, 4, '#c8c4d0', (x, y) => y <= 7);
      for (let i = 0; i < 4; i++) p.px(6 + i * 3, 5, '#6a6a78');
      p.hl(3, 17, 7, '#8a8a96');
      p.hl(7, 13, 14, '#5a3418');
    });
  }

  // ---------- kramen ----------
  function awning(p, x0, x1, y, a, b) {
    for (let x = x0, i = 0; x < x1; x += 5, i++) {
      p.rect(x, y, 5, 6, i % 2 ? a : b);
      p.ell(x + 2.5, y + 6, 2.5, 1.5, i % 2 ? a : b, (xx, yy) => yy >= y + 6);
    }
  }
  function stallSmid() {
    return Pix.sprite(72, 56, 36, 55, (p) => {
      // achterwand met gereedschap
      p.rect(4, 12, 64, 42, '#6a4a30');
      for (let x = 6; x < 68; x += 6) p.vl(x, 12, 53, '#5a3e28');
      // gereedschapsbord (Praxis-oranje)
      p.rect(10, 18, 30, 16, '#e8822a');
      p.rect(13, 21, 2, 10, '#8a8090'); p.rect(12, 21, 4, 2, '#c8c4d0');
      p.rect(19, 21, 8, 2, '#c8c4d0'); p.rect(22, 23, 2, 8, '#8a5530');
      p.line(30, 21, 36, 31, '#c8c4d0', 1); p.line(36, 21, 30, 31, '#c8c4d0', 1);
      // flesdoppen-collectie op een plank
      p.hl(44, 64, 26, '#8a5530');
      for (let i = 0; i < 6; i++) p.disc(46 + i * 3.4, 24, 1.4, ['#c0302a', '#f6c431', '#3a7fe0'][i % 3]);
      // dak en luifel
      p.rect(0, 6, 72, 6, '#8a5530');
      p.poly([[0, 6], [72, 6], [66, 0], [6, 0]], '#5a3218');
      awning(p, 2, 70, 10, '#e8822a', '#f3efe2');
      // aambeeld en werkbank
      p.rect(2, 40, 68, 4, '#8a5530');
      p.rect(4, 44, 3, 11, '#5a3218'); p.rect(65, 44, 3, 11, '#5a3218');
      p.rect(46, 36, 14, 4, '#5a5a66'); p.rect(50, 40, 6, 4, '#3a3a44'); p.rect(44, 36, 4, 2, '#5a5a66');
      p.hl(46, 59, 36, '#8a8a96');
      // naambord
      p.rect(18, 46, 22, 7, '#f3efe2');
      p.hl(20, 37, 49, '#c0302a');
    });
  }
  function stallSaus() {
    return Pix.sprite(68, 58, 34, 57, (p) => {
      // tent in zuringgroen en paars
      p.poly([[2, 56], [66, 56], [56, 10], [12, 10]], '#4a2a6a');
      for (let i = 0; i < 6; i++) p.poly([[6 + i * 10, 56], [11 + i * 10, 56], [17 + i * 8, 10], [14 + i * 8, 10]], i % 2 ? '#5a3a7a' : '#3a2a5a');
      p.poly([[8, 12], [60, 12], [34, 0]], '#4a7a3a');
      p.line(8, 12, 34, 0, '#7aaa5a', 1);
      p.vl(34, 0, 4, '#f6c431');
      // opening met kaarsjes en een runensteen
      p.poly([[22, 56], [46, 56], [38, 22], [30, 22]], '#140c18');
      p.rect(30, 40, 8, 10, '#6a6080');
      p.vl(34, 42, 48, '#c88aff');
      p.line(32, 44, 36, 46, '#c88aff', 1);
      p.disc(26, 50, 1.5, '#ffd86a'); p.disc(42, 50, 1.5, '#ffd86a');
      // potjes saus
      for (let i = 0; i < 3; i++) { p.rect(6 + i * 5, 50, 4, 6, ['#c0302a', '#f6c431', '#7ae05a'][i]); p.hl(6 + i * 5, 9 + i * 5, 50, '#f3efe2'); }
    });
  }
  function stallBouw() {
    return Pix.sprite(72, 58, 36, 57, (p) => {
      // bouwkeet
      p.rect(6, 22, 42, 34, '#8a7a5a');
      for (let y = 24; y < 56; y += 4) p.hl(6, 47, y, '#6a5a40');
      p.rect(4, 18, 46, 4, '#5a4a30');
      p.rect(12, 30, 10, 8, '#ffd86a');
      p.rect(30, 34, 10, 22, '#4a3a2a');
      // steiger met bamiblokken
      for (const x of [52, 68]) p.vl(x, 4, 56, '#c8a050');
      for (const y of [10, 26, 42]) p.hl(50, 70, y, '#c8a050');
      p.rect(55, 36, 6, 6, '#e8a838'); p.rect(61, 36, 6, 6, '#d89828'); p.rect(58, 30, 6, 6, '#e8a838');
      p.rect(56, 20, 6, 6, '#e8a838');
      // tekentafel met blauwdruk
      p.rect(20, 46, 14, 2, '#8a5530');
      p.rect(20, 42, 14, 4, '#3a6aaa');
      p.hl(22, 32, 43, '#e8f0ff'); p.hl(22, 28, 45, '#e8f0ff');
    });
  }
  function stallClosed() {
    return Pix.sprite(60, 42, 30, 41, (p) => {
      // dichtgetimmerde bouwplaats
      for (let x = 2; x < 58; x += 7) {
        p.rect(x, 14, 6, 27, '#8a6a42');
        p.hl(x, x + 5, 14, '#b08a5a');
      }
      p.line(2, 18, 58, 34, '#6a4a2a', 2);
      p.line(2, 34, 58, 18, '#6a4a2a', 2);
      // bordje "bouwplaats"
      p.rect(18, 2, 24, 12, '#f6c431');
      for (let i = 0; i < 4; i++) p.line(18 + i * 6, 13, 22 + i * 6, 3, '#111118', 1);
      p.rect(22, 5, 16, 6, '#f6c431');
    });
  }
  function bouwbord() {
    return Pix.sprite(44, 46, 22, 45, (p) => {
      p.rect(6, 24, 3, 21, '#8a5530');
      p.rect(35, 24, 3, 21, '#8a5530');
      p.rect(0, 0, 44, 26, '#f3efe2');
      p.rect(2, 2, 40, 22, '#3a6aaa');
      // schets van Snackbar Lekkel met een kraan erboven
      p.rect(14, 12, 16, 10, '#e8f0ff');
      p.rect(13, 14, 18, 2, '#c0302a');
      p.vl(36, 4, 21, '#e8f0ff');
      p.hl(26, 39, 4, '#e8f0ff');
      p.vl(27, 4, 8, '#e8f0ff');
      p.rect(25, 8, 4, 3, '#f6c431');
      p.px(5, 5, '#ffffff'); p.px(8, 6, '#ffffff');
    });
  }

  // ---------- iconen (16x16) ----------
  const GEAR = {
    weapon(p, c, dk) {
      p.rect(9, 1, 5, 7, c);
      p.hl(9, 13, 1, Pix.shade(c, 0.35));
      for (let y = 3; y < 7; y += 2) p.hl(10, 12, y, dk);
      p.line(10, 8, 3, 14, '#8a5530', 2);
    },
    helm(p, c, dk) {
      p.ell(8, 6, 6, 4, c);
      p.ell(4, 6, 3, 3, c); p.ell(12, 6, 3, 3, c);
      p.rect(3, 9, 11, 4, c);
      p.hl(3, 13, 12, dk);
      p.px(6, 5, Pix.shade(c, 0.4));
    },
    chest(p, c, dk) {
      p.rect(3, 3, 10, 12, c);
      p.rect(1, 3, 3, 3, c); p.rect(12, 3, 3, 3, c);
      p.rect(6, 1, 4, 3, dk);
      p.hl(3, 12, 8, dk);
      p.rect(6, 9, 4, 3, Pix.shade(c, 0.3));
    },
    limbs(p, c, dk) {
      p.rect(2, 8, 6, 5, c); p.rect(9, 8, 6, 5, c);
      p.rect(2, 13, 7, 2, dk); p.rect(9, 13, 7, 2, dk);
      p.rect(3, 3, 3, 5, c); p.rect(10, 3, 3, 5, c);
    },
    cape(p, c, dk) {
      p.poly([[4, 1], [12, 1], [15, 15], [1, 15]], c);
      p.poly([[7, 1], [9, 1], [10, 15], [6, 15]], dk);
      p.hl(4, 11, 1, Pix.shade(c, 0.4));
    }
  };
  S.gearIcon = (slot, color) => {
    const key = 'gear:' + slot + ':' + color;
    if (!S.cache[key]) S.cache[key] = Pix.sprite(16, 16, 8, 8, (p) => GEAR[slot](p, color, Pix.shade(color, -0.35)));
    return S.cache[key];
  };
  // blauwdruk: opgerold blauw papier met het silhouet van het stuk
  S.blueprintIcon = (slot, color) => {
    const key = 'bp:' + slot + ':' + color;
    if (!S.cache[key]) {
      S.cache[key] = Pix.sprite(18, 18, 9, 9, (p) => {
        p.rect(1, 2, 16, 14, '#3a6aaa');
        p.vl(1, 2, 15, '#2a4a7a');
        p.ell(17, 9, 1.5, 7, '#5a8ad0');
        for (let x = 4; x < 16; x += 4) p.vl(x, 3, 14, '#4a7ab8');
        GEAR[slot](p, '#e8f0ff', color);
      });
    }
    return S.cache[key];
  };
  S.lockIcon = () => {
    if (!S.cache.lockIcon) {
      S.cache.lockIcon = Pix.sprite(10, 12, 5, 6, (p) => {
        p.ring(5, 4, 3, '#8a8090');
        p.rect(1, 5, 9, 7, '#c9a23a');
        p.px(5, 7, OUT); p.vl(5, 8, 9, OUT);
      });
    }
    return S.cache.lockIcon;
  };

  Object.assign(S.BUILDERS, {
    npcBernard0: () => bernard(0), npcBernard1: () => bernard(1),
    npcPrikkie0: () => prikkie(0), npcPrikkie1: () => prikkie(1),
    npcSausophie0: () => sausophie(0), npcSausophie1: () => sausophie(1),
    npcBram0: () => bram(0), npcBram1: () => bram(1),
    npcJoris0: () => joris(0), npcJoris1: () => joris(1),
    stallSmid, stallSaus, stallBouw, stallClosed, bouwbord
  });
})(window.FL = window.FL || {});
