// Frietchinees Legacy — game/templates.js
// Bibliotheek van handgemaakte kamer-templates voor de CastleGenerator (1x1, 2x1, 1x2, 2x2 cellen).
// Elk template beschrijft alleen de vorm (planken, blokken, kuilen, frietvork-spijkers) en
// "knooppunten" (vijand, meubel, licht, kist). De generator kiest welke deuren open gaan en het
// bioom vult de knooppunten in (een 'ground'-vijand wordt in het slot een Frikandel-Bewaker, een
// 'prop' in de Frietofjord een krat, enz.). Templates kunnen op open deuren reageren met t.has().
// Coördinaten zijn tegels; t.F = de rij waarop iets op de vloer staat.
// Bioom-codes: C = Mayonaiseslot, J = Frietofjord, M = Frituurpsychose-Tempel, G = Frikandellengevangenis.
// Elke combinatie van deuren wordt automatisch op bereikbaarheid getest (tools/validate-castle.js).
(function (FL) {
  'use strict';
  const TILE = FL.TILE;
  const ALL = 'CJMG';
  const LIST = [];

  // Ladders van planken naar een plafonddeur (1 cel hoog): rijen 12/9/6/3, laatste plank onder de deur.
  const UP17 = {
    A: [[9, 13, 12], [16, 20, 9], [9, 13, 6], [13, 17, 3]],
    B: [[16, 20, 12], [9, 13, 9], [16, 20, 6], [12, 16, 3]],
    C: [[4, 8, 12], [8, 12, 9], [11, 15, 6], [13, 17, 3]],
    D: [[21, 25, 12], [17, 21, 9], [14, 18, 6], [12, 16, 3]]
  };

  class Builder {
    constructor(room, tpl, open, rng) {
      this.room = room;
      this.tpl = tpl;
      this.open = new Set(open);
      this.rng = rng;
      this.w = room.w;
      this.h = room.h;
      this.F = room.h - 3;
    }
    has(slot) { return this.open.has(slot); }
    plat(x0, x1, y) { this.room.fill(x0, y, x1, y, TILE.ONEWAY); }
    solid(x0, y0, x1, y1) { this.room.fill(x0, y0, x1, y1, TILE.SOLID); }
    clear(x0, y0, x1, y1) { this.room.fill(x0, y0, x1, y1, TILE.EMPTY); }
    spikes(x0, x1, y) { this.room.fill(x0, y, x1, y, TILE.SPIKE); }
    // kuil in de vloer (1 diep); spiky = frietvorken op de bodem
    pit(x0, x1, spiky) {
      this.clear(x0, this.h - 2, x1, this.h - 2);
      if (spiky) this.spikes(x0, x1, this.h - 2);
    }
    foe(kind, x, y, props) { this.room.spawn('foe', x, y, Object.assign({ kind }, props || {})); }
    prop(x, y) { this.room.spawn('prop', x, y); }
    light(x, y) { this.room.spawn('light', x, y); }
    hang(x, y) { this.room.spawn('hang', x, y === undefined ? 2 : y); }
    chest(x, y, tier) { this.room.spawn('chest', x, y, { tier: tier || 'brons' }); }
    spawn(type, x, y, props) { this.room.spawn(type, x, y, props); }
    deco(type, x, y, props) { this.room.deco(type, x, y, props); }
    pick(arr) { return arr[this.rng.int(0, arr.length - 1)]; }
    // Ladder naar plafonddeur T<i>; geeft true als de deur open is (en de ladder er dus staat).
    upT(i, style) {
      if (!this.has('T' + i)) return false;
      const ox = i * FL.CELL_W;
      if (this.h === FL.CELL_H) {
        const st = UP17[style || this.pick(['A', 'B', 'C', 'D'])];
        for (const [a, b, y] of st) this.plat(ox + a, ox + b, y);
      } else {
        // hoge kamer: zigzag van de vloer tot onder het plafond
        let k = style === 'B' ? 1 : 0;
        for (let y = this.h - 5; y > 4; y -= 3, k++) {
          if (k % 2) this.plat(ox + 16, ox + 20, y);
          else this.plat(ox + 9, ox + 13, y);
        }
        this.plat(ox + 12, ox + 17, 3);
      }
      return true;
    }
  }

  // def(id, naam(en), breedte, hoogte, deur-slots, biomen, bouwfunctie, opties)
  // naam: één naam, of 'Slot|Fjord|Tempel|Gevangenis'
  function def(id, name, cw, ch, doors, biomes, build, o) {
    const names = String(name).split('|');
    LIST.push({
      id, cw, ch, build, biomes,
      names: { C: names[0], J: names[1] || names[0], M: names[2] || names[0], G: names[3] || names[0] },
      doors: doors.split(/\s+/).filter(Boolean).map((s) => ({ side: s[0], idx: +s.slice(1) })),
      tags: (o && o.tags) || [],
      weight: (o && o.weight) || 1,
      max: (o && o.max) || 0
    });
  }

  // =====================================================================
  // SPECIALE KAMERS
  // =====================================================================
  def('poort', 'De Poort', 1, 1, 'R0', 'C', (t) => {
    const F = t.F;
    t.plat(15, 19, 11);
    t.deco('cobweb', 2, 2, { side: 'l' });
    t.deco('cobweb', 27, 2, { side: 'r' });
    t.deco('window', 11, 4, { moon: true });
    t.deco('window', 21, 4);
    t.deco('banner', 7, 3);
    t.deco('banner', 25, 3);
    t.spawn('bunkergate', 3, F);
    t.spawn('player', 10, F);
    t.spawn('tako', 7, F);
    t.spawn('diary', 13, F, { entry: 'dag1' });
    t.spawn('vase', 15, F);
    t.spawn('barrel', 17, F);
    t.spawn('dummy', 22, F);
    t.spawn('candelabra', 25, F);
    t.spawn('vase', 17, 10);
    t.spawn('torch', 10, 7);
    t.spawn('torch', 19, 7);
    t.spawn('chandelier', 16, 2);
  }, { tags: ['start'] });

  def('teleA', 'Frietportaal|Vuurtoren-portaal|Visioenportaal|Ontsnappingsluik', 1, 1, 'L0 R0 T0 B0', ALL, (t) => {
    const F = t.F;
    t.spawn('teleporter', 7, F);
    if (!t.upT(0, 'B')) t.plat(18, 23, 11);
    t.light(4, 8);
    t.light(25, 8);
    t.prop(24, F);
  }, { tags: ['tele'] });

  def('teleB', 'Portaalkapel|Portaalsteiger|Portaalheiligdom|Portaalcel', 1, 1, 'L0 R0 T0 B0', ALL, (t) => {
    const F = t.F;
    t.spawn('teleporter', 22, F);
    if (!t.upT(0, 'C')) { t.plat(6, 10, 11); t.prop(8, 10); }
    t.light(10, 7);
    t.light(19, 7);
    t.hang(15);
  }, { tags: ['tele'] });

  const bossRoom = (t, doorX) => {
    const F = t.F;
    t.spawn('bossdoor', doorX, F);
    t.light(doorX - 4, 7);
    t.light(doorX + 4, 7);
  };
  def('bossL', 'Voorkamer van de Baas', 1, 1, 'L0', ALL, (t) => { bossRoom(t, 21); t.prop(7, t.F); }, { tags: ['boss'] });
  def('bossR', 'Voorkamer van de Baas', 1, 1, 'R0', ALL, (t) => { bossRoom(t, 8); t.prop(22, t.F); }, { tags: ['boss'] });
  def('bossT', 'Voorkamer van de Baas', 1, 1, 'T0', ALL, (t) => { t.upT(0, 'A'); bossRoom(t, 23); }, { tags: ['boss'] });
  def('bossB', 'Voorkamer van de Baas', 1, 1, 'B0', ALL, (t) => { bossRoom(t, 23); t.prop(6, t.F); }, { tags: ['boss'] });

  // =====================================================================
  // 1x1 — ALGEMEEN (alle biomen; het bioom kleedt ze aan)
  // =====================================================================
  def('hal', 'Hal|Kade|Gebedsgang|Cellengang', 1, 1, 'L0 R0 T0 B0', ALL, (t) => {
    const F = t.F;
    if (!t.upT(0)) { t.plat(6, 10, 11); t.plat(19, 23, 11); t.prop(8, 10); }
    t.foe('ground', 21, F);
    t.prop(5, F);
    t.prop(24, F);
    t.light(9, 7);
    t.light(20, 7);
  });

  def('verhoging', 'Troonzaal|Vismarkt|Altaarkamer|Verhoorkamer', 1, 1, 'L0 R0 T0 B0', ALL, (t) => {
    const F = t.F;
    if (t.has('B0')) { t.solid(8, 13, 11, 14); t.solid(18, 13, 21, 14); } else t.solid(9, 13, 20, 14);
    if (t.has('T0')) { t.plat(9, 13, 10); t.plat(15, 19, 7); t.plat(13, 17, 4); }
    t.prop(10, 12);
    t.prop(19, 12);
    t.foe('ground', 5, F);
    t.foe('air', 23, 2);
    t.light(5, 7);
    t.light(24, 7);
  });

  def('kuilen', 'Kuilenzaal|Wrakhal|Valkuilgang|Martelgang', 1, 1, 'L0 R0 T0', ALL, (t) => {
    const F = t.F;
    t.pit(7, 9, true);
    t.pit(20, 22, true);
    if (!t.upT(0, 'A')) { t.plat(12, 17, 12); t.chest(15, 11); }
    t.foe('ground', 15, F);
    t.prop(4, F);
    t.prop(25, F);
    t.light(14, 6);
  });

  def('zuilen', 'Zuilengang|Paalwoningen|Zuilentempel|Steunpilaren', 1, 1, 'L0 R0 T0 B0', ALL, (t) => {
    const F = t.F;
    t.deco('pillar', 7, 2);
    t.deco('pillar', 22, 2);
    if (!t.upT(0, 'C')) { t.plat(10, 19, 10); t.foe('ground', 15, 9); }
    t.foe('air', 12, 2);
    t.prop(4, F);
    t.prop(25, F);
    t.light(11, 7);
    t.light(18, 7);
  });

  def('balkon', 'Balkonzaal|Netloods|Galerij|Wachtersbalkon', 1, 1, 'L0 R0 T0 B0', ALL, (t) => {
    const F = t.F;
    t.plat(3, 10, 12);
    t.plat(19, 26, 12);
    t.plat(9, 20, 9);
    if (t.has('T0')) { t.plat(16, 20, 6); t.plat(12, 16, 3); }
    t.prop(6, 11);
    t.prop(23, 11);
    t.foe('ground', 12, 8);
    t.foe('ground', 8, F);
    t.light(4, 6);
    t.light(25, 6);
  });

  def('trap', 'Trappenhuis|Loopplanken|Trappentempel|Wenteltrap', 1, 1, 'L0 R0 T0 B0', ALL, (t) => {
    const F = t.F;
    t.plat(4, 8, 12);
    t.plat(9, 13, 9);
    t.plat(16, 20, 9);
    t.plat(21, 25, 12);
    if (t.has('T0')) { t.plat(12, 17, 6); t.plat(13, 17, 3); }
    t.prop(11, 8);
    t.foe('air', 18, 2);
    t.foe('ground', 20, F);
    t.light(6, 7);
    t.light(23, 7);
  });

  def('kuip', 'Kelderkuip|Getijdenpoel|Offerkuil|Kerkergat', 1, 1, 'L0 R0 T0', ALL, (t) => {
    const F = t.F;
    t.clear(10, 15, 19, 15);
    t.foe('ground', 15, 15);
    t.prop(11, 15);
    t.prop(18, 15);
    if (!t.upT(0, 'B')) t.plat(11, 18, 10);
    t.prop(4, F);
    t.light(8, 8);
    t.light(21, 8);
  });

  def('kruispunt', 'Kruispunt|Splitsing|Kruisgang|Knooppunt', 1, 1, 'L0 R0 T0 B0', ALL, (t) => {
    const F = t.F;
    t.plat(3, 7, 9);
    t.plat(22, 26, 9);
    if (!t.upT(0, 'A')) t.plat(11, 18, 8);
    t.foe('air', 5, 2);
    t.foe('air', 24, 2);
    t.prop(5, 8);
    t.prop(24, 8);
    t.light(14, 5);
  });

  def('schans', 'Schans|Golfbreker|Treden|Barricade', 1, 1, 'L0 R0 T0 B0', ALL, (t) => {
    const F = t.F;
    t.solid(6, 14, 8, 14);
    t.solid(21, 14, 23, 14);
    if (!t.upT(0, 'D')) { t.plat(11, 18, 11); t.prop(14, 10); }
    t.foe('ground', 15, F);
    t.foe('wall', 2, 6, { facing: 1 });
    t.prop(4, F);
    t.light(25, 7);
  });

  def('spitsroeden', 'Spitsroeden|Zoutkristalgang|Vorkengang|Pijnbank', 1, 1, 'L0 R0 T0', ALL, (t) => {
    const F = t.F;
    t.spikes(8, 21, 14);
    t.plat(7, 11, 12);
    t.plat(18, 22, 12);
    if (t.has('T0')) { t.plat(12, 17, 9); t.plat(9, 13, 6); t.plat(13, 17, 3); } else { t.plat(12, 17, 9); t.chest(15, 8, 'brons'); }
    t.foe('air', 14, 2);
    t.prop(4, F);
    t.prop(25, F);
    t.light(14, 5);
  });

  def('wachtpost', 'Wachtpost|Uitkijkpost|Poortwacht|Cipierskamer', 1, 1, 'L0 R0 B0', ALL, (t) => {
    const F = t.F;
    t.plat(4, 9, 10);
    t.plat(20, 25, 10);
    t.foe('wall', 27, 6, { facing: -1 });
    t.foe('ground', 9, F);
    t.prop(6, 9);
    t.prop(23, 9);
    t.prop(20, F);
    t.light(14, 7);
  });

  def('voorraad', 'Voorraadkamer|Pakhuis|Offerkamer|Opslag', 1, 1, 'L0 R0 T0 B0', ALL, (t) => {
    const F = t.F;
    for (const x of [4, 6, 8, 21, 23, 25]) t.prop(x, F);
    if (!t.upT(0)) { t.plat(9, 20, 10); t.prop(11, 9); t.prop(18, 9); }
    t.foe('ground', 12, F);
    t.light(14, 6);
  });

  def('verdiept', 'Verzonken zaal|Droogdok|Verzonken heiligdom|Verzonken cel', 1, 1, 'L0 R0 T0', ALL, (t) => {
    const F = t.F;
    t.solid(2, 13, 8, 14);
    t.solid(21, 13, 27, 14);
    t.clear(9, 15, 20, 15);
    t.foe('ground', 14, 15);
    t.prop(17, 15);
    t.prop(5, 12);
    t.prop(24, 12);
    if (!t.upT(0, 'B')) { t.plat(11, 18, 10); t.chest(14, 9); }
    t.light(5, 8);
    t.light(24, 8);
  });

  def('vlonder', 'Vlonderzaal|Steigerzaal|Zweefvloer|Loopbrug', 1, 1, 'L0 R0 T0 B0', ALL, (t) => {
    const F = t.F;
    t.plat(4, 25, 12);
    if (t.has('T0')) { t.plat(9, 13, 9); t.plat(14, 18, 6); t.plat(12, 16, 3); }
    t.foe('ground', 8, 11);
    t.foe('ground', 21, F);
    t.prop(15, 11);
    t.prop(23, 11);
    t.prop(4, F);
    t.light(5, 6);
    t.light(24, 6);
  });

  def('hoek', 'Hoekkamer|Ankerplaats|Nis|Isoleercel', 1, 1, 'L0 R0 T0 B0', ALL, (t) => {
    const F = t.F;
    t.solid(2, 2, 6, 7);
    t.solid(23, 2, 27, 7);
    if (!t.upT(0)) { t.plat(9, 20, 10); t.foe('ground', 14, 9); }
    t.foe('air', 15, 2);
    t.prop(5, F);
    t.prop(24, F);
    t.light(8, 9);
    t.light(21, 9);
  });

  def('ringzaal', 'Ringzaal|Kielhaalbak|Kringzaal|Luchtplaats', 1, 1, 'L0 R0 T0', ALL, (t) => {
    const F = t.F;
    t.plat(5, 9, 12);
    t.plat(20, 24, 12);
    t.plat(10, 19, 9);
    if (t.has('T0')) { t.plat(13, 17, 6); t.plat(11, 15, 3); }
    else t.chest(15, 8, t.rng.chance(0.25) ? 'zilver' : 'brons');
    t.foe('ground', 12, F);
    t.foe('ground', 18, F);
    t.light(3, 7);
    t.light(26, 7);
  });

  def('rommel', 'Rommelkamer|Wrakhoutkamer|Scherfkamer|Afvalput', 1, 1, 'L0 R0 T0 B0', ALL, (t) => {
    const F = t.F;
    t.solid(5, 13, 7, 14);
    t.solid(22, 12, 24, 14);
    t.prop(6, 12);
    t.prop(23, 11);
    if (!t.upT(0, 'B')) t.plat(11, 18, 10);
    t.prop(10, F);
    t.prop(19, F);
    t.foe('air', 9, 2);
    t.foe('air', 20, 2);
    t.light(14, 6);
  });

  def('smal', 'Smalle doorgang|Vissersgang|Smalle gang|Kruipgang', 1, 1, 'L0 R0', ALL, (t) => {
    const F = t.F;
    t.solid(2, 2, 27, 9);
    t.foe('ground', 15, F);
    t.prop(6, F);
    t.prop(23, F);
    t.light(10, 11);
    t.light(19, 11);
  });

  def('schacht', 'Schacht|Zeegat|Lichtschacht|Valluik', 1, 1, 'T0 B0 L0 R0', ALL, (t) => {
    const F = t.F;
    t.solid(2, 2, 9, 9);
    t.solid(20, 2, 27, 9);
    if (t.has('T0')) { t.plat(10, 14, 12); t.plat(15, 19, 9); t.plat(10, 14, 6); t.plat(13, 17, 3); }
    else { t.plat(11, 18, 10); t.prop(14, 9); }
    t.foe('air', 12, 11);
    t.prop(5, F);
    t.prop(24, F);
    t.light(6, 11);
    t.light(23, 11);
  });

  def('golven', 'Golvende gang|Branding|Golfgang|Zuchtgang', 1, 1, 'L0 R0 B0', ALL, (t) => {
    const F = t.F;
    t.solid(7, 14, 9, 14);
    t.solid(20, 14, 22, 14);
    t.plat(4, 8, 11);
    t.plat(21, 25, 11);
    t.plat(11, 18, 9);
    t.foe('ground', 15, 8);
    t.foe('air', 5, 2);
    t.prop(25, 10);
    t.light(14, 5);
  });

  def('kluis', 'Kluis|Kapiteinshut|Schatkamer|Bewijskamer', 1, 1, 'L0 R0', ALL, (t) => {
    const F = t.F;
    t.solid(12, 12, 17, 14);
    t.chest(15, 11, t.rng.chance(0.4) ? 'zilver' : 'brons');
    t.foe('ground', 6, F);
    t.foe('ground', 23, F);
    t.prop(9, F);
    t.prop(20, F);
    t.light(10, 7);
    t.light(19, 7);
    t.hang(15);
  }, { weight: 0.7 });

  def('tribune', 'Tribune|Visafslag|Preekstoel|Rechtbank', 1, 1, 'L0 R0 T0 B0', ALL, (t) => {
    const F = t.F;
    t.plat(3, 6, 12);
    t.plat(3, 6, 9);
    t.plat(23, 26, 12);
    t.plat(23, 26, 9);
    t.prop(4, 8);
    t.prop(25, 8);
    if (!t.upT(0, 'A')) t.plat(10, 19, 9);
    t.foe('ground', 14, F);
    t.foe('wall', 2, 5, { facing: 1 });
    t.light(14, 5);
  });

  def('valkuil', 'Valkuil|Bodemloze steiger|Afgrond|Diepe put', 1, 1, 'L0 R0 T0', ALL, (t) => {
    const F = t.F;
    t.pit(9, 20, true);
    t.plat(10, 13, 12);
    t.plat(16, 19, 12);
    if (t.has('T0')) { t.plat(12, 17, 9); t.plat(9, 13, 6); t.plat(13, 17, 3); }
    t.foe('air', 14, 4);
    t.prop(5, F);
    t.prop(24, F);
    t.light(5, 7);
    t.light(24, 7);
  });

  def('dubbel', 'Dubbele zaal|Dubbeldeks|Tweelingzaal|Dubbele cel', 1, 1, 'L0 R0 T0 B0', ALL, (t) => {
    const F = t.F;
    t.plat(2, 11, 9);
    t.plat(18, 27, 9);
    if (!t.upT(0, 'B')) t.plat(12, 17, 11);
    t.foe('ground', 6, 8);
    t.foe('ground', 22, 8);
    t.prop(9, F);
    t.prop(20, F);
    t.light(14, 6);
  });

  def('nissen', 'Nissengang|Fuikengang|Nissentempel|Strafnissen', 1, 1, 'L0 R0 T0 B0', ALL, (t) => {
    const F = t.F;
    for (const x of [5, 11, 18, 24]) t.solid(x, 2, x + 1, 8);
    t.prop(8, F);
    t.prop(21, F);
    if (!t.upT(0, 'A')) t.plat(8, 21, 11);
    t.foe('ground', 15, F);
    t.foe('air', 8, 9);
    t.light(14, 10);
  });

  // =====================================================================
  // 1x1 — MAYONAISESLOT
  // =====================================================================
  def('eetzaal', 'Eetzaal', 1, 1, 'L0 R0 T0 B0', 'C', (t) => {
    const F = t.F;
    t.spawn('table', 8, F); t.spawn('chair', 5, F); t.spawn('chair', 11, F);
    t.spawn('table', 21, F); t.spawn('chair', 18, F); t.spawn('chair', 24, F);
    t.foe('ground', 15, F);
    if (!t.upT(0)) t.plat(12, 17, 10);
    t.hang(8);
    t.hang(21);
  });

  def('bibliotheek', 'Sausbibliotheek', 1, 1, 'L0 R0 T0', 'C', (t) => {
    const F = t.F;
    t.deco('bookshelf', 4, F);
    t.deco('bookshelf', 22, F);
    t.plat(19, 25, 9);
    t.plat(4, 10, 9);
    if (!t.upT(0, 'B')) { t.plat(11, 18, 12); t.chest(15, 11, 'zilver'); }
    t.spawn('diary', 9, F, { entry: 'dag2' });
    t.foe('air', 15, 2);
    t.foe('ground', 18, F);
    t.spawn('candelabra', 13, F);
  }, { weight: 0.5, max: 1 });

  def('wapenzaal', 'Wapenzaal', 1, 1, 'L0 R0 T0 B0', 'C', (t) => {
    const F = t.F;
    t.deco('armor', 5, F);
    t.deco('armor', 9, F);
    t.deco('armor', 20, F);
    t.deco('armor', 24, F);
    if (!t.upT(0)) { t.plat(10, 19, 10); t.foe('ground', 15, 9); }
    t.foe('ground', 12, F);
    t.light(7, 7);
    t.light(22, 7);
  });

  def('kapel', 'Mayokapel', 1, 1, 'L0 R0 B0', 'C', (t) => {
    const F = t.F;
    t.deco('window', 7, 3, { moon: true });
    t.deco('window', 20, 3);
    t.plat(10, 19, 11);
    t.spawn('candelabra', 11, 10);
    t.spawn('candelabra', 18, 10);
    t.foe('air', 14, 2);
    t.foe('ground', 22, F);
    t.prop(5, F);
  });

  def('kantelen', 'Kantelengang', 1, 1, 'L0 R0 T0', 'C', (t) => {
    const F = t.F;
    for (const x of [4, 10, 19, 25]) t.solid(x, 12, x + 1, 14);
    if (!t.upT(0, 'A')) t.plat(12, 17, 9);
    t.foe('ground', 15, F);
    t.foe('wall', 27, 7, { facing: -1 });
    t.prop(7, F);
    t.prop(22, F);
    t.light(14, 6);
  });

  // =====================================================================
  // 1x1 — FRIETOFJORD
  // =====================================================================
  def('steiger', 'Steiger', 1, 1, 'L0 R0 T0', 'J', (t) => {
    const F = t.F;
    t.pit(5, 24, true);
    t.plat(4, 9, 12);
    t.plat(12, 17, 12);
    t.plat(20, 25, 12);
    if (t.has('T0')) { t.plat(9, 13, 9); t.plat(16, 20, 6); t.plat(13, 17, 3); } else t.plat(9, 20, 8);
    t.foe('air', 14, 2);
    t.foe('ground', 14, 11);
    t.prop(6, 11);
    t.prop(23, 11);
    t.light(14, 5);
  });

  def('netloods', 'Netloods', 1, 1, 'L0 R0 T0 B0', 'J', (t) => {
    const F = t.F;
    t.deco('net', 4, 3);
    t.deco('net', 20, 3);
    if (!t.upT(0)) t.plat(9, 20, 10);
    t.prop(5, F); t.prop(7, F); t.prop(23, F);
    t.foe('ground', 18, F);
    t.foe('air', 10, 2);
    t.hang(15);
  });

  def('vuurtoren', 'Vuurtorenvoet', 1, 1, 'L0 R0 T0', 'J', (t) => {
    const F = t.F;
    t.solid(12, 9, 17, 14);
    t.plat(6, 10, 12);
    t.plat(19, 23, 12);
    if (t.has('T0')) { t.plat(9, 13, 6); t.plat(13, 17, 3); }
    t.foe('ground', 15, 8);
    t.prop(13, 8);
    t.prop(5, F);
    t.prop(24, F);
    t.foe('wall', 2, 6, { facing: 1 });
    t.hang(8);
    t.hang(21);
  });

  def('flessenpost', 'Flessenpostkamer', 1, 1, 'L0 R0 B0', 'J', (t) => {
    const F = t.F;
    t.deco('caps', 6, 4);
    t.deco('caps', 18, 5);
    t.plat(4, 9, 12);
    t.plat(20, 25, 12);
    t.chest(7, 11);
    t.foe('ground', 11, F);
    t.foe('ground', 19, F);
    t.prop(23, 11);
    t.hang(15);
  }, { weight: 0.7 });

  def('kielwater', 'Kielwater', 1, 1, 'L0 R0 T0', 'J', (t) => {
    const F = t.F;
    t.pit(4, 11, true);
    t.pit(18, 25, true);
    t.plat(5, 10, 12);
    t.plat(19, 24, 12);
    if (!t.upT(0, 'A')) t.plat(12, 17, 9);
    t.foe('air', 7, 2);
    t.foe('air', 22, 2);
    t.prop(14, F);
    t.hang(14);
  });

  // =====================================================================
  // 1x1 — FRITUURPSYCHOSE-TEMPEL
  // =====================================================================
  def('zwevend', 'Zwevende Frietzaal', 1, 1, 'L0 R0 T0 B0', 'M', (t) => {
    const F = t.F;
    t.plat(5, 8, 12);
    t.plat(10, 13, 9);
    t.plat(16, 19, 9);
    t.plat(21, 24, 12);
    if (t.has('T0')) { t.plat(12, 17, 6); t.plat(13, 17, 3); } else t.plat(12, 17, 6);
    t.foe('air', 8, 2);
    t.foe('air', 21, 2);
    t.prop(14, F);
    t.light(4, 7);
    t.light(25, 7);
  });

  def('offeraltaar', 'Offeraltaar', 1, 1, 'L0 R0 B0', 'M', (t) => {
    const F = t.F;
    t.deco('idol', 6, F);
    t.deco('idol', 22, F);
    t.plat(10, 19, 12);
    t.chest(15, 11, t.rng.chance(0.3) ? 'zilver' : 'brons');
    t.foe('ground', 11, F);
    t.foe('ground', 19, F);
    t.light(10, 6);
    t.light(19, 6);
  }, { weight: 0.7 });

  def('muurschildering', 'Visioenzaal', 1, 1, 'L0 R0 T0', 'M', (t) => {
    const F = t.F;
    t.deco('mural', 9, 3);
    if (!t.upT(0, 'C')) t.plat(4, 9, 11);
    t.plat(20, 25, 11);
    t.foe('ground', 15, F);
    t.foe('air', 22, 2);
    t.prop(6, F);
    t.prop(23, 10);
    t.light(14, 12);
  });

  def('gordijnen', 'Gordijnenzaal', 1, 1, 'L0 R0 T0 B0', 'M', (t) => {
    const F = t.F;
    t.deco('drape', 3, 2);
    t.deco('drape', 24, 2);
    if (!t.upT(0, 'B')) t.plat(9, 20, 10);
    t.foe('ground', 8, F);
    t.foe('ground', 21, F);
    t.prop(15, F);
    t.light(14, 6);
  });

  // =====================================================================
  // 1x1 — FRIKANDELLENGEVANGENIS
  // =====================================================================
  def('cellen', 'Cellenblok', 1, 1, 'L0 R0 T0 B0', 'G', (t) => {
    const F = t.F;
    t.deco('bars', 3, 9);
    t.deco('bars', 22, 9);
    t.plat(2, 9, 8);
    t.plat(20, 27, 8);
    if (!t.upT(0, 'A')) t.plat(11, 18, 11);
    t.prop(5, 7);
    t.prop(24, 7);
    t.foe('ground', 15, F);
    t.foe('ground', 6, F);
    t.light(14, 5);
  });

  def('ketenzaal', 'Ketenzaal', 1, 1, 'L0 R0 T0', 'G', (t) => {
    const F = t.F;
    t.deco('shackles', 6, 6);
    t.deco('shackles', 21, 6);
    t.deco('chain', 10, 2, { len: 5 });
    t.deco('chain', 19, 2, { len: 4 });
    t.spikes(12, 17, 14);
    t.plat(11, 18, 12);
    if (t.has('T0')) { t.plat(9, 13, 9); t.plat(14, 18, 6); t.plat(13, 17, 3); }
    t.foe('air', 14, 2);
    t.prop(5, F);
    t.prop(24, F);
    t.light(8, 9);
  });

  def('strafkamer', 'Strafkamer', 1, 1, 'L0 R0 B0', 'G', (t) => {
    const F = t.F;
    t.deco('tally', 5, 5);
    t.deco('tally', 21, 7);
    t.solid(9, 12, 20, 12);
    t.foe('ground', 14, 11);
    t.foe('ground', 6, F);
    t.prop(24, F);
    t.prop(12, 11);
    t.light(14, 8);
  });

  def('riool', 'Vetriool', 1, 1, 'L0 R0 T0', 'G', (t) => {
    const F = t.F;
    t.solid(2, 2, 27, 6);
    t.pit(10, 19, true);
    t.plat(11, 18, 12);
    if (t.has('T0')) { t.clear(12, 2, 17, 6); t.plat(13, 17, 9); t.plat(12, 16, 6); t.plat(13, 17, 3); }
    t.foe('ground', 15, 11);
    t.foe('ground', 5, F);
    t.prop(24, F);
    t.light(7, 9);
    t.light(22, 9);
  });

  // =====================================================================
  // 2x1 — BREDE ZALEN
  // =====================================================================
  def('feestzaal', 'Grote Feestzaal|Grote Visafslag|Grote Psychosezaal|Grote Luchtplaats', 2, 1, 'L0 R0 T0 T1 B0 B1', ALL, (t) => {
    const F = t.F;
    for (const x of [8, 20]) { t.prop(x, F); t.prop(x - 3, F); t.prop(x + 3, F); }
    if (!t.upT(0, 'A')) t.plat(10, 19, 10);
    if (!t.upT(1, 'D')) { t.plat(36, 41, 12); t.plat(44, 49, 9); t.plat(37, 42, 6); }
    t.foe('ground', 25, F);
    t.foe('ground', 40, F);
    t.foe('ground', 52, F);
    t.hang(15);
    t.hang(45);
    t.light(30, 7);
  });

  def('galerij2', 'Portrettengalerij|Lange Kade|Lange Gebedsgalerij|Lange Cellengang', 2, 1, 'L0 R0 T0 T1 B0 B1', ALL, (t) => {
    const F = t.F;
    t.plat(4, 10, 11);
    t.plat(49, 55, 11);
    t.plat(19, 27, 9);
    t.plat(32, 40, 9);
    t.upT(0, 'C');
    t.upT(1, 'D');
    t.foe('ground', 30, F);
    t.foe('air', 23, 2);
    t.foe('air', 36, 2);
    for (const x of [7, 24, 36, 52]) t.prop(x, x === 24 || x === 36 ? 8 : 10);
    for (const x of [12, 30, 47]) t.light(x, 6);
  });

  def('kuilen2', 'Kuilenhal|Wrakkenkerkhof|Vorkenveld|Folterhal', 2, 1, 'L0 R0 T0 T1', ALL, (t) => {
    const F = t.F;
    t.pit(8, 11, true);
    t.pit(22, 26, true);
    t.pit(34, 38, true);
    t.pit(48, 51, true);
    t.plat(22, 26, 12);
    t.plat(34, 38, 12);
    if (!t.upT(0, 'A')) { t.plat(12, 17, 12); }
    if (!t.upT(1, 'B')) { t.plat(42, 47, 12); t.chest(45, 11); }
    t.foe('ground', 17, F);
    t.foe('ground', 43, F);
    t.foe('air', 30, 2);
    t.prop(4, F);
    t.prop(55, F);
    t.light(30, 7);
  });

  def('tweeverdiep', 'Tweede Verdieping|Dubbeldekkerkade|Hemelse Gang|Bovengang', 2, 1, 'L0 R0 T0 T1 B0 B1', ALL, (t) => {
    const F = t.F;
    t.plat(2, 26, 9);
    t.plat(33, 57, 9);
    t.plat(27, 32, 12);
    if (t.has('T0')) { t.plat(9, 13, 6); t.plat(13, 17, 3); }
    if (t.has('T1')) { t.plat(39, 43, 6); t.plat(43, 47, 3); }
    t.foe('ground', 12, 8);
    t.foe('ground', 48, 8);
    t.foe('ground', 30, F);
    for (const x of [6, 20, 40, 53]) t.prop(x, 8);
    t.prop(18, F);
    t.prop(42, F);
    t.light(30, 5);
  });

  def('bruggen2', 'Brugzaal|Hangbruggen|Regenboogbruggen|Loopbruggen', 2, 1, 'L0 R0 T0 T1', ALL, (t) => {
    const F = t.F;
    t.pit(6, 53, true);
    t.plat(5, 10, 12);
    t.plat(14, 19, 11);
    t.plat(23, 28, 12);
    t.plat(31, 36, 12);
    t.plat(40, 45, 11);
    t.plat(49, 54, 12);
    if (t.has('T0')) { t.plat(9, 13, 9); t.plat(16, 20, 6); t.plat(13, 17, 3); } else t.plat(20, 26, 8);
    if (t.has('T1')) { t.plat(39, 43, 8); t.plat(46, 50, 6); t.plat(43, 47, 3); } else t.plat(33, 39, 8);
    t.foe('air', 18, 3);
    t.foe('air', 42, 3);
    t.foe('ground', 25, 11);
    t.prop(52, 11);
    t.prop(7, 11);
    t.light(30, 5);
  });

  def('zuilen2', 'Zuilenhal|Palenrij|Hoge Zuilenhal|Pilarenkerker', 2, 1, 'L0 R0 T0 T1 B0 B1', ALL, (t) => {
    const F = t.F;
    for (const x of [8, 22, 37, 51]) t.deco('pillar', x, 2);
    if (!t.upT(0, 'C')) t.plat(11, 19, 12);
    if (!t.upT(1, 'D')) t.plat(40, 48, 12);
    t.plat(21, 25, 12);
    t.plat(34, 38, 12);
    t.plat(26, 33, 9);
    t.chest(30, 8);
    t.foe('ground', 15, F);
    t.foe('ground', 45, F);
    t.foe('wall', 2, 6, { facing: 1 });
    t.foe('wall', 57, 6, { facing: -1 });
    t.prop(29, F);
    t.prop(31, F);
    t.light(15, 6);
    t.light(45, 6);
  });

  def('barricade2', 'Barricadegang|Golfbrekers|Treedgang|Barricadegang', 2, 1, 'L0 R0 B0 B1', ALL, (t) => {
    const F = t.F;
    t.solid(9, 13, 11, 14);
    t.solid(24, 12, 27, 14);
    t.solid(33, 12, 36, 14);
    t.solid(48, 13, 50, 14);
    t.plat(16, 21, 10);
    t.plat(38, 43, 10);
    t.foe('ground', 30, F);
    t.foe('ground', 19, F);
    t.foe('ground', 42, F);
    t.prop(25, 11);
    t.prop(35, 11);
    t.light(10, 7);
    t.light(49, 7);
  });

  def('eetzaal2', 'Banketzaal', 2, 1, 'L0 R0 T0 T1 B0 B1', 'C', (t) => {
    const F = t.F;
    for (const x of [9, 22, 37, 50]) {
      if ((x === 50 && t.has('B1')) || (x === 9 && t.has('B0'))) continue;
      t.spawn('table', x, F); t.spawn('chair', x - 3, F); t.spawn('chair', x + 3, F);
    }
    t.deco('painting', 14, 4, { variant: 'frietchinees' });
    t.deco('painting', 28, 4, { variant: 'peking' });
    t.deco('painting', 44, 4, { variant: 'landschap' });
    if (!t.upT(0, 'B')) t.plat(11, 19, 10);
    if (!t.upT(1, 'A')) t.plat(41, 49, 10);
    t.foe('ground', 30, F);
    t.foe('ground', 44, F);
    t.hang(15);
    t.hang(30);
    t.hang(45);
  });

  def('haven2', 'Vettige Haven', 2, 1, 'L0 R0 T0 T1', 'J', (t) => {
    const F = t.F;
    t.pit(8, 51, true);
    t.plat(7, 14, 12);
    t.plat(18, 25, 12);
    t.plat(29, 31, 10);
    t.plat(35, 42, 12);
    t.plat(46, 53, 12);
    if (t.has('T0')) { t.plat(9, 13, 9); t.plat(16, 20, 6); t.plat(13, 17, 3); }
    if (t.has('T1')) { t.plat(40, 44, 9); t.plat(46, 50, 6); t.plat(43, 47, 3); }
    t.deco('net', 26, 3);
    t.foe('air', 20, 2);
    t.foe('air', 40, 2);
    t.foe('ground', 50, 11);
    t.prop(10, 11);
    t.prop(37, 11);
    t.hang(30);
  });

  def('tempelhof2', 'Binnenhof van Shinkie', 2, 1, 'L0 R0 T0 T1 B0 B1', 'M', (t) => {
    const F = t.F;
    t.deco('mural', 24, 3);
    t.deco('idol', 9, F);
    t.deco('idol', 50, F);
    t.plat(13, 18, 12);
    t.plat(41, 46, 12);
    t.plat(19, 40, 9);
    if (t.has('T0')) { t.plat(12, 16, 6); t.plat(13, 17, 3); }
    if (t.has('T1')) { t.plat(43, 47, 6); t.plat(43, 47, 3); }
    t.chest(30, 8, 'zilver');
    t.foe('ground', 25, F);
    t.foe('ground', 35, F);
    t.foe('air', 30, 2);
    t.light(20, 6);
    t.light(39, 6);
  }, { weight: 0.6 });

  def('cellen2', 'Lange Cellengang', 2, 1, 'L0 R0 T0 T1 B0 B1', 'G', (t) => {
    const F = t.F;
    for (const x of [5, 19, 33, 47]) t.deco('bars', x, 10);
    t.plat(3, 26, 9);
    t.plat(33, 56, 9);
    if (t.has('T0')) { t.plat(13, 17, 6); t.plat(13, 17, 3); }
    if (t.has('T1')) { t.plat(43, 47, 6); t.plat(43, 47, 3); }
    t.plat(27, 32, 12);
    t.foe('ground', 10, 8);
    t.foe('ground', 50, 8);
    t.foe('ground', 30, F);
    t.prop(22, 8);
    t.prop(37, 8);
    t.prop(8, F);
    t.light(30, 5);
  });

  // =====================================================================
  // 1x2 — HOGE KAMERS
  // =====================================================================
  // Hoge kamer: vloer op rij 32, bovendeuren (L0/R0) hebben een drempel op rij 15.
  const tallClimb = (t, styleRight) => {
    // zigzag van de vloer naar beide drempels en het plafond
    const a = styleRight ? [16, 21] : [8, 13], b = styleRight ? [8, 13] : [16, 21];
    t.plat(a[0], a[1], 29);
    t.plat(b[0], b[1], 26);
    t.plat(a[0], a[1], 23);
    t.plat(b[0], b[1], 20);
    t.plat(4, 9, 17);
    t.plat(20, 25, 17);
    t.plat(11, 18, 14);
    t.plat(b[0], b[1], 11);
    t.plat(a[0], a[1], 8);
    t.plat(b[0], b[1], 5);
  };

  def('toren', 'Toren|Uitkijkmast|Visioentoren|Valtoren', 1, 2, 'L0 L1 R0 R1 T0 B0', ALL, (t) => {
    const F = t.F;
    tallClimb(t, t.rng.chance(0.5));
    if (t.has('T0')) t.plat(13, 17, 3);
    if (t.has('B0')) { t.spikes(6, 10, F); t.spikes(19, 23, F); }
    else { t.prop(5, F); t.prop(24, F); }
    t.foe('air', 9, 2);
    t.foe('air', 20, 18);
    t.foe('wall', 2, 22, { facing: 1 });
    t.prop(14, 13);
    t.light(3, 9);
    t.light(26, 9);
    t.light(3, 25);
    t.light(26, 25);
  });

  def('trappenhuis', 'Wenteltrappenhuis|Touwladders|Hemeltrap|Kerkertrap', 1, 2, 'L0 L1 R0 R1 T0 B0', ALL, (t) => {
    const F = t.F;
    t.plat(4, 9, 29);
    t.plat(10, 15, 26);
    t.plat(16, 21, 23);
    t.plat(20, 25, 20);
    t.plat(14, 19, 17);
    t.plat(4, 12, 17);
    t.plat(20, 26, 17);
    t.plat(9, 14, 14);
    t.plat(15, 20, 11);
    t.plat(9, 14, 8);
    t.plat(15, 20, 5);
    if (t.has('T0')) t.plat(13, 17, 3);
    t.foe('ground', 12, F);
    t.foe('air', 14, 2);
    t.foe('ground', 7, 16);
    t.prop(23, 16);
    t.prop(24, F);
    t.light(14, 21);
    t.light(14, 9);
  });

  def('lichtschacht', 'Lichtschacht|Mastkoker|Lichtzuil|Luchtkoker', 1, 2, 'L1 R1 T0 B0 L0 R0', ALL, (t) => {
    const F = t.F;
    t.solid(2, 18, 6, 25);
    t.solid(23, 18, 27, 25);
    t.plat(8, 13, 29);
    t.plat(16, 21, 26);
    t.plat(8, 13, 23);
    t.plat(16, 21, 20);
    t.plat(7, 13, 17);
    t.plat(16, 22, 17);
    t.plat(3, 6, 17);
    t.plat(23, 26, 17);
    t.plat(10, 19, 14);
    t.plat(16, 21, 11);
    t.plat(8, 13, 8);
    t.plat(16, 21, 5);
    if (t.has('T0')) t.plat(13, 17, 3);
    t.foe('air', 14, 2);
    t.foe('air', 14, 20);
    t.chest(4, 16, 'brons');
    t.prop(25, 16);
    t.prop(5, F);
    t.light(14, 28);
    t.light(14, 9);
  });

  def('silo', 'Mayosilo|Vetsilo|Offersilo|Vetput', 1, 2, 'L1 R1 T0 L0 R0', ALL, (t) => {
    const F = t.F;
    t.pit(9, 20, true);
    t.plat(9, 13, 29);
    t.plat(16, 20, 29);
    t.plat(4, 8, 26);
    t.plat(21, 25, 26);
    t.plat(10, 19, 23);
    t.plat(4, 8, 20);
    t.plat(21, 25, 20);
    t.plat(10, 19, 17);
    t.plat(4, 8, 14);
    t.plat(21, 25, 14);
    t.plat(11, 18, 11);
    t.plat(16, 20, 8);
    t.plat(9, 13, 5);
    if (t.has('T0')) t.plat(13, 17, 3);
    t.foe('air', 6, 2);
    t.foe('air', 23, 2);
    t.foe('ground', 14, 22);
    t.prop(14, 16);
    t.prop(4, F);
    t.prop(25, F);
    t.light(14, 27);
    t.light(14, 7);
  });

  def('bergruimte', 'Opslagtoren|Mastenloods|Reliekentoren|Wachttoren', 1, 2, 'L0 L1 R0 R1 B0', ALL, (t) => {
    const F = t.F;
    t.solid(2, 15, 11, 16);
    t.solid(18, 15, 27, 16);
    t.plat(12, 17, 15);
    t.plat(4, 9, 29);
    t.plat(10, 15, 26);
    t.plat(16, 21, 23);
    t.plat(12, 17, 20);
    t.plat(13, 17, 17);
    t.plat(5, 10, 11);
    t.plat(19, 24, 11);
    t.prop(4, 14);
    t.prop(7, 14);
    t.prop(22, 14);
    t.prop(25, 14);
    t.chest(14, 14);
    t.foe('ground', 20, 14);
    t.foe('ground', 14, F);
    t.foe('air', 14, 2);
    t.light(8, 26);
    t.light(21, 26);
    t.light(14, 8);
  });

  def('kerkerput', 'Kerkerput', 1, 2, 'L0 L1 R0 R1 T0 B0', 'G', (t) => {
    const F = t.F;
    tallClimb(t, true);
    if (t.has('T0')) t.plat(13, 17, 3);
    t.deco('chain', 6, 2, { len: 8 });
    t.deco('chain', 23, 2, { len: 6 });
    t.deco('bars', 3, 26);
    t.foe('ground', 20, F);
    t.foe('ground', 14, 13);
    t.foe('air', 22, 2);
    t.prop(6, F);
    t.light(26, 25);
    t.light(3, 9);
  });

  def('vuurtoren2', 'Vuurtoren', 1, 2, 'L0 L1 R0 R1 T0 B0', 'J', (t) => {
    const F = t.F;
    tallClimb(t, false);
    if (t.has('T0')) t.plat(13, 17, 3);
    t.deco('caps', 4, 20);
    t.deco('net', 20, 4);
    t.foe('air', 9, 2);
    t.foe('ground', 14, 13);
    t.foe('wall', 27, 22, { facing: -1 });
    t.prop(5, F);
    t.prop(24, F);
    t.hang(14, 2);
    t.light(14, 25);
  });

  def('psychotoren', 'Psychosetoren', 1, 2, 'L0 L1 R0 R1 T0 B0', 'M', (t) => {
    const F = t.F;
    tallClimb(t, true);
    if (t.has('T0')) t.plat(13, 17, 3);
    t.deco('drape', 3, 18);
    t.deco('drape', 24, 18);
    t.deco('mural', 9, 25);
    t.foe('air', 8, 2);
    t.foe('air', 21, 2);
    t.foe('ground', 7, 16);
    t.prop(24, F);
    t.light(14, 21);
    t.light(14, 6);
  });

  // =====================================================================
  // 2x2 — GROTE ZALEN
  // =====================================================================
  const bigClimb = (t, ox) => {
    // klimroute in één celkolom van een 2x2-kamer (vloer → middenvloer → plafond)
    // treden om de 3 rijen (één gewone sprong = max. 3 tegels omhoog); rij 17 is de middenvloer
    t.plat(ox + 9, ox + 13, 29);
    t.plat(ox + 16, ox + 20, 26);
    t.plat(ox + 9, ox + 13, 23);
    t.plat(ox + 16, ox + 20, 20);
    t.plat(ox + 9, ox + 13, 14);
    t.plat(ox + 16, ox + 20, 11);
    t.plat(ox + 9, ox + 13, 8);
    t.plat(ox + 15, ox + 19, 5);
  };

  def('troonzaal4', 'Grote Troonzaal|Grote Scheepshal|Hemelpaleis|Grote Kerkerzaal', 2, 2, 'L0 L1 R0 R1 T0 T1 B0 B1', ALL, (t) => {
    const F = t.F;
    // middenvloer met twee gaten
    t.solid(2, 16, 5, 16);
    t.solid(23, 16, 36, 16);
    t.solid(54, 16, 57, 16);
    t.plat(6, 22, 17);
    t.plat(37, 53, 17);
    t.plat(4, 8, 15);
    t.plat(51, 55, 15);
    bigClimb(t, 0);
    bigClimb(t, 30);
    if (t.has('T0')) t.plat(13, 17, 3);
    if (t.has('T1')) t.plat(43, 47, 3);
    t.chest(30, 15, t.rng.chance(0.5) ? 'zilver' : 'brons');
    t.foe('ground', 26, 15);
    t.foe('ground', 33, 15);
    t.foe('ground', 30, F);
    t.foe('air', 15, 2);
    t.foe('air', 45, 2);
    t.foe('wall', 2, 22, { facing: 1 });
    t.foe('wall', 57, 22, { facing: -1 });
    t.prop(5, F);
    t.prop(55, F);
    t.prop(20, 16);
    t.prop(40, 16);
    t.hang(30);
    t.light(24, 24);
    t.light(36, 24);
    t.light(24, 8);
    t.light(36, 8);
  });

  def('atrium4', 'Atrium|Droogdokhal|Psychose-atrium|Binnenplaats', 2, 2, 'L0 L1 R0 R1 T0 T1 B0 B1', ALL, (t) => {
    const F = t.F;
    // spiegelsymmetrische trappen (links en rechts) rond een open middenschacht
    const both = (x0, x1, y) => { t.plat(x0, x1, y); t.plat(59 - x1, 59 - x0, y); };
    both(5, 9, 29);
    both(10, 14, 26);
    both(16, 21, 23);
    both(10, 15, 20);
    both(2, 10, 17);
    both(12, 18, 14);
    both(13, 19, 11);
    both(9, 13, 8);
    both(14, 18, 5);
    t.plat(27, 32, 26);
    t.plat(22, 37, 14);
    if (t.has('T0')) t.plat(13, 17, 3);
    if (t.has('T1')) t.plat(42, 46, 3);
    t.foe('ground', 30, F);
    t.foe('ground', 30, 13);
    t.foe('air', 30, 2);
    t.foe('air', 15, 22);
    t.foe('air', 44, 22);
    t.prop(7, 16);
    t.prop(52, 16);
    t.prop(15, F);
    t.prop(45, F);
    t.chest(30, 25);
    t.light(30, 9);
    t.light(6, 22);
    t.light(53, 22);
  });

  def('kazerne4', 'Kazerne|Scheepswerf|Kloostervleugel|Strafblok', 2, 2, 'L0 L1 R0 R1 T0 T1 B0 B1', ALL, (t) => {
    const F = t.F;
    // twee verdiepingen, verbonden door een trappenhuis in het midden
    t.solid(2, 15, 24, 16);
    t.solid(35, 15, 57, 16);
    t.plat(25, 34, 15);
    t.plat(26, 30, 29);
    t.plat(30, 34, 26);
    t.plat(25, 29, 23);
    t.plat(30, 34, 20);
    t.plat(26, 30, 17);
    if (t.has('B0')) t.clear(13, 15, 16, 16);
    if (t.has('B1')) t.clear(43, 15, 46, 16);
    if (t.has('T0')) { t.plat(9, 13, 12); t.plat(16, 20, 9); t.plat(9, 13, 6); t.plat(13, 17, 3); }
    else { t.plat(8, 16, 12); t.prop(12, 11); }
    if (t.has('T1')) { t.plat(46, 50, 12); t.plat(39, 43, 9); t.plat(46, 50, 6); t.plat(42, 46, 3); }
    else { t.plat(43, 51, 12); t.prop(47, 11); }
    if (t.has('B0')) { t.plat(13, 16, 15); }
    if (t.has('B1')) { t.plat(43, 46, 15); }
    t.foe('ground', 10, 14);
    t.foe('ground', 50, 14);
    t.foe('ground', 18, F);
    t.foe('ground', 42, F);
    t.foe('air', 30, 2);
    t.prop(5, 14);
    t.prop(55, 14);
    t.prop(6, F);
    t.prop(54, F);
    t.light(18, 8);
    t.light(42, 8);
    t.light(18, 25);
    t.light(42, 25);
  });

  def('grot4', 'Mayogrot|Zoutgrot|Droomgrot|Frikandellengrot', 2, 2, 'L0 L1 R0 R1 T0 T1', ALL, (t) => {
    const F = t.F;
    t.solid(20, 26, 39, 31);
    t.solid(26, 20, 33, 25);
    t.pit(4, 18, true);
    t.pit(41, 55, true);
    t.plat(5, 9, 29);
    t.plat(12, 16, 26);
    t.plat(43, 47, 26);
    t.plat(50, 54, 29);
    t.plat(16, 21, 23);
    t.plat(38, 43, 23);
    t.plat(3, 8, 17);
    t.plat(51, 56, 17);
    t.plat(10, 15, 20);
    t.plat(44, 49, 20);
    t.plat(18, 24, 17);
    t.plat(35, 41, 17);
    t.plat(9, 13, 14);
    t.plat(46, 50, 14);
    t.plat(16, 20, 11);
    t.plat(39, 43, 11);
    t.plat(9, 13, 8);
    t.plat(46, 50, 8);
    t.plat(16, 20, 5);
    t.plat(39, 43, 5);
    if (t.has('T0')) t.plat(13, 17, 3);
    if (t.has('T1')) t.plat(43, 47, 3);
    t.chest(29, 19, 'zilver');
    t.foe('ground', 30, 19);
    t.foe('air', 30, 2);
    t.foe('air', 10, 22);
    t.foe('air', 49, 22);
    t.prop(24, 25);
    t.prop(35, 25);
    t.light(30, 8);
    t.light(6, 23);
    t.light(53, 23);
  }, { weight: 0.7 });

  const Templates = {
    LIST,
    Builder,
    byId: {},
    // Templates voor een bioom (code C/J/M/G), optioneel gefilterd op tag.
    forBiome(code, tag) {
      return LIST.filter((tp) => tp.biomes.includes(code) && (tag ? tp.tags.includes(tag) : !tp.tags.length));
    },
    slotKey(d) { return d.side + d.idx; }
  };
  for (const tp of LIST) Templates.byId[tp.id] = tp;
  FL.Templates = Templates;
})(window.FL = window.FL || {});
