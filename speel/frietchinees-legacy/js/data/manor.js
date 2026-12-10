// Frietchinees Legacy — data/manor.js
// Het landgoed (Rogue Legacy: de Manor). Snackbar Lekkel, het thuis van de Frietchinees, groeit met elke
// upgrade uit tot een frituurpaleis: elke node in de bouwboom tekent een eigen vleugel, toren, kraam of
// bouwsel op het landgoed (in de bouwboom én op de achtergrond van het voorhof). Kosten stijgen per
// gekocht niveau van die node én met het totaal aantal gekochte niveaus (zoals in het origineel).
//
// node: { id, name, rl, max, base, inc, parents, at: [x,y] badge in de bouwtekening, desc(level) }
// effect-velden worden in game/meta.js uitgelezen.
(function (FL) {
  'use strict';

  const pct = (v) => Math.round(v * 100) + '%';

  const NODES = [
    // ---------- de stam ----------
    { id: 'snackbar', name: 'Snackbar Lekkel', rl: 'Manor', max: 0, base: 0, inc: 0, parents: [], at: [200, 158], root: true,
      desc: () => 'Het thuis van de Frietchinees. Hieruit groeit het hele landgoed.' },

    // ---------- stations op het voorhof ----------
    { id: 'smid', name: 'Bernards Gereedschapskraam', rl: 'Blacksmith', max: 1, base: 50, inc: 0, parents: ['snackbar'], at: [128, 174],
      desc: () => 'Bernard Eikenhout (ex-Praxis) smeedt uitrusting uit gevonden blauwdrukken.' },
    { id: 'stovenares', name: 'Sausophies Sauskeet', rl: 'Enchantress', max: 1, base: 75, inc: 0, parents: ['snackbar'], at: [264, 176],
      desc: () => 'Sausophie, de Zachte Zwelm van Zuringdorp, bindt gevonden runen aan je uitrusting.' },
    { id: 'architect', name: 'Bamibrokbrams Bouwkeet', rl: 'Architect', max: 1, base: 250, inc: 0, parents: ['smid'], at: [104, 178],
      desc: () => 'Bamibrokbram kan het kasteel van je vorige run precies zo laten staan (40% goudbelasting).' },

    // ---------- stats ----------
    { id: 'hp', name: 'Frikandellenvleugel', rl: 'Health Up', max: 50, base: 50, inc: 30, parents: ['snackbar'], at: [136, 140],
      hp: 10, desc: (l) => '+10 Max HP per niveau (nu +' + l * 10 + ').' },
    { id: 'mp', name: 'Saustoren', rl: 'Mana Up', max: 50, base: 50, inc: 30, parents: ['snackbar'], at: [257, 70],
      mp: 10, desc: (l) => '+10 Max MP per niveau (nu +' + l * 10 + ').' },
    { id: 'str', name: 'Kroketten-Trainingszaal', rl: 'Attack Up', max: 50, base: 60, inc: 35, parents: ['hp'], at: [301, 112],
      str: 2, desc: (l) => '+2 Kracht per niveau (nu +' + l * 2 + ').' },
    { id: 'int', name: 'Bibliotheek der Sausgeheimen', rl: 'Magic Damage Up', max: 50, base: 60, inc: 35, parents: ['mp'], at: [138, 100],
      int: 2, desc: (l) => '+2 Intelligentie per niveau (nu +' + l * 2 + ').' },
    { id: 'armor', name: 'Pannendeksel-Muur', rl: 'Armor Up', max: 50, base: 60, inc: 30, parents: ['hp'], at: [58, 180],
      armor: 4, desc: (l) => '+4 Pantser per niveau (nu +' + l * 4 + ').' },
    { id: 'weight', name: 'Wapenkamer', rl: 'Equip Up', max: 40, base: 60, inc: 30, parents: ['smid'], at: [266, 150],
      weight: 10, desc: (l) => '+10 draaggewicht voor uitrusting (nu +' + l * 10 + ').' },
    { id: 'crit', name: 'Messenslijperij', rl: 'Crit Chance Up', max: 25, base: 120, inc: 60, parents: ['str'], at: [105, 82],
      crit: 0.02, desc: (l) => '+2% knisperkans per niveau (nu +' + l * 2 + '%).' },
    { id: 'critDmg', name: 'Sambal-Smidse', rl: 'Crit Damage Up', max: 25, base: 120, inc: 60, parents: ['crit'], at: [281, 128],
      critDmg: 0.05, desc: (l) => '+5% knisperschade per niveau (nu +' + l * 5 + '%).' },
    { id: 'gold', name: 'Fooienpot-Toren', rl: 'Gold Gain Up', max: 20, base: 200, inc: 100, parents: ['stovenares'], at: [200, 70],
      gold: 0.1, desc: (l) => '+10% goud uit alles per niveau (nu +' + l * 10 + '%).' },
    { id: 'haggle', name: 'Bernards Kortingsbonnen', rl: 'Haggle', max: 5, base: 400, inc: 250, parents: ['smid'], at: [148, 182],
      haggle: 0.05, desc: (l) => '-5% op de prijzen van Bernard en Sausophie per niveau (nu -' + l * 5 + '%).' },
    { id: 'keepGold', name: 'Joris\' Tolhuisje', rl: 'Gold Retention', max: 5, base: 300, inc: 200, parents: ['gold'], at: [309, 172],
      keepGold: 0.1, desc: (l) => 'Poortwachter Joris laat je ' + l * 10 + '% van je goud houden (+10% per niveau).' },
    { id: 'potion', name: 'Frikandel-Keuken', rl: 'Potion Up', max: 10, base: 150, inc: 75, parents: ['hp'], at: [100, 160],
      potion: 0.1, desc: (l) => 'Frikandellen en sausflesjes herstellen ' + l * 10 + '% meer (+10% per niveau).' },
    { id: 'iframes', name: 'Pindagenade-Kapel', rl: 'Invuln Time Up', max: 5, base: 250, inc: 150, parents: ['armor'], at: [84, 112],
      iframes: 0.1, desc: (l) => '+0,1 s onkwetsbaar na een treffer per niveau (nu +' + (l / 10).toFixed(1).replace('.', ',') + ' s).' },
    { id: 'drempel', name: 'Drempelzegen', rl: 'Room Guard Up', max: 4, base: 200, inc: 150, parents: ['iframes'], at: [222, 181],
      roomGuard: 0.25, desc: (l) => 'Bij elke nieuwe kamer ben je even onkwetsbaar: 0,5 s plus 0,25 s per niveau (nu ' + (0.5 + l * 0.25).toFixed(2).replace('.', ',') + ' s).' },
    { id: 'deathDefy', name: 'Oma Rina\'s Altaar', rl: 'Death Defy', max: 5, base: 400, inc: 250, parents: ['iframes'], at: [169, 178],
      deathDefy: 0.05, desc: (l) => 'Oma Rina redt je eenmaal per run van een dodelijke klap: ' + l * 5 + '% kans (+5% per niveau).' },
    { id: 'manaCost', name: 'Sausleidingen', rl: 'Mana Cost Down', max: 5, base: 300, inc: 150, parents: ['int'], at: [254, 118],
      manaCost: 0.05, desc: (l) => 'Spreuken kosten ' + l * 5 + '% minder saus (MP) (-5% per niveau).' },
    { id: 'reroll', name: 'Kraamkamer', rl: 'Randomize Children', max: 1, base: 600, inc: 0, parents: ['potion'], at: [200, 120],
      reroll: 1, desc: () => 'Eén keer per generatie kun je in de stamboom (R) drie nieuwe kinderen laten komen.' },

    // ---------- klassen ontgrendelen ----------
    { id: 'unlock_mayoschurk', name: 'Mayokelder', rl: 'Unlock Knave', max: 1, base: 500, inc: 0, parents: ['str'], at: [74, 158],
      unlock: 'mayoschurk', desc: () => 'Ontgrendelt de Mayoschurk als erfgenaam.' },
    { id: 'unlock_bamibrokdelver', name: 'Bamibrok-Mijn', rl: 'Unlock Miner', max: 1, base: 600, inc: 0, parents: ['gold'], at: [17, 162],
      unlock: 'bamibrokdelver', desc: () => 'Ontgrendelt de Bamibrok-Delver als erfgenaam.' },
    { id: 'unlock_saussteler', name: 'Sausstelersgilde', rl: 'Unlock Spellthief', max: 1, base: 750, inc: 0, parents: ['int'], at: [325, 158],
      unlock: 'saussteler', desc: () => 'Ontgrendelt de Saussteler als erfgenaam.' },
    { id: 'unlock_wokshinobi', name: 'Wok-Dojo', rl: 'Unlock Shinobi', max: 1, base: 900, inc: 0, parents: ['unlock_mayoschurk'], at: [45, 156],
      unlock: 'wokshinobi', desc: () => 'Ontgrendelt de Wok-Shinobi als erfgenaam.' },
    { id: 'unlock_vlekgeest', name: 'Vlek 37-Crypte', rl: 'Unlock Lich', max: 1, base: 1100, inc: 0, parents: ['unlock_saussteler'], at: [353, 158],
      unlock: 'vlekgeest', desc: () => 'Ontgrendelt de Vlekgeest (erfgoed van Opa Joop) als erfgenaam.' },
    // v1.2: de Sambaldraak is uit het spel; zijn nest is nu een gewone (stevige) stat-upgrade onder dezelfde id,
    // zodat wie hem al gekocht had er iets voor terugkrijgt.
    { id: 'unlock_sambaldraak', name: 'Verlaten Sambaldrakennest', rl: 'Attack + Magic Up', max: 1, base: 2500, inc: 0, parents: ['unlock_vlekgeest', 'unlock_wokshinobi'], at: [384, 146],
      str: 6, int: 6, desc: () => 'De Sambaldraak is uitgevlogen, maar zijn nest gloeit nog na: +6 Kracht en +6 Intelligentie.' },

    // ---------- klassen upgraden ----------
    { id: 'upgrade_frituurridder', name: 'Sauspaladijns-Vaandel', rl: 'Upgrade Knight', max: 1, base: 1000, inc: 0, parents: ['armor'], at: [166, 106],
      upgrade: 'frituurridder', desc: () => 'Frituurridders worden Sauspaladijnen: sterker (+10%) en een beter schild.' },
    { id: 'upgrade_sausmagier', name: 'Aartssausmagiërs-Vaandel', rl: 'Upgrade Mage', max: 1, base: 1000, inc: 0, parents: ['int'], at: [234, 104],
      upgrade: 'sausmagier', desc: () => 'Sausmagiërs worden Aartssausmagiërs: +10% en een vierde spreuk in het sausrek.' },
    { id: 'upgrade_kroketkrijger', name: 'Kroketkoninklijk Vaandel', rl: 'Upgrade Barbarian', max: 1, base: 1000, inc: 0, parents: ['str'], at: [200, 96],
      upgrade: 'kroketkrijger', desc: () => 'Kroketkrijgers worden Kroketkoning(in): +10% en een zwaardere kreet.' },
    { id: 'upgrade_mayoschurk', name: 'Sluipmoord-Vaandel', rl: 'Upgrade Knave', max: 1, base: 1500, inc: 0, parents: ['unlock_mayoschurk'], at: [74, 130],
      upgrade: 'mayoschurk', desc: () => 'Mayoschurken worden Mayo-Sluipmoordenaars: +10% en een sterkere mist.' },
    { id: 'upgrade_bamibrokdelver', name: 'Speleologen-Vaandel', rl: 'Upgrade Miner', max: 1, base: 1500, inc: 0, parents: ['unlock_bamibrokdelver'], at: [17, 134],
      upgrade: 'bamibrokdelver', desc: () => 'Bamibrok-Delvers worden Speleologen: +10% en een fellere frituurlamp.' },
    { id: 'upgrade_saussteler', name: 'Sauszwaard-Vaandel', rl: 'Upgrade Spellthief', max: 1, base: 1500, inc: 0, parents: ['unlock_saussteler'], at: [325, 130],
      upgrade: 'saussteler', desc: () => 'Sausstelers worden Sauszwaarden: +10% en een goedkopere Dubbele Dosis.' },
    { id: 'upgrade_wokshinobi', name: 'Wok-Grootmeester-Vaandel', rl: 'Upgrade Shinobi', max: 1, base: 1800, inc: 0, parents: ['unlock_wokshinobi'], at: [45, 128],
      upgrade: 'wokshinobi', desc: () => 'Wok-Shinobi worden Grootmeesters van de Wok: +10% en een verdere flits.' },
    { id: 'upgrade_vlekgeest', name: 'Vlekkoninklijk Vaandel', rl: 'Upgrade Lich', max: 1, base: 1800, inc: 0, parents: ['unlock_vlekgeest'], at: [353, 130],
      upgrade: 'vlekgeest', desc: () => 'Vlekgeesten worden Vlekkoning(in): +10% en een gunstigere ruil.' }
  ];

  const byId = {};
  for (const n of NODES) byId[n.id] = n;

  // ================= Bouwtekening =================
  // Alles op een canvas van 400x200 pixels, grond op y = 186. Elk bouwdeel krijgt f = niveau/max (0..1):
  // torens en vleugels groeien mee met het aantal gekochte niveaus.
  const ART_W = 400, ART_H = 200, GY = 186;
  const OUT = '#111118';

  function bricks(p, x, y, w, h, base, dark) {
    p.rect(x, y, w, h, base);
    for (let yy = y + 3; yy < y + h; yy += 4) {
      p.hl(x, x + w - 1, yy, dark);
      const off = ((yy - y) / 4) % 2 ? 0 : 3;
      for (let xx = x + off; xx < x + w; xx += 6) p.vl(xx, yy - 3, yy - 1, dark);
    }
  }
  function roof(p, x0, x1, y, h, col, hi) {
    p.poly([[x0 - 2, y], [x1 + 2, y], [(x0 + x1) / 2, y - h]], col);
    p.line(x0 - 2, y, (x0 + x1) / 2, y - h, hi, 1);
  }
  function win(p, x, y, lit, w, h) {
    w = w || 4; h = h || 5;
    p.rect(x, y, w, h, lit ? '#ffd86a' : '#2a2238');
    if (lit) { p.px(x, y, '#fff6c0'); p.hl(x, x + w - 1, y + h - 1, '#e0a040'); }
  }
  function flag(p, x, y, col, gold) {
    p.vl(x, y, y + 14, gold ? '#f6c431' : '#8a8090');
    p.rect(x + 1, y, 7, 5, col);
    p.px(x + 8, y + 1, col);
    p.px(x + 1, y + 4, Pix().shade(col, -0.3));
    if (gold) p.disc(x, y - 1, 1.2, '#fff0a0');
  }
  function cottage(p, x, w, h, wall, wallDk, roofCol, roofHi) {
    const top = GY - h;
    bricks(p, x, top, w, h, wall, wallDk);
    roof(p, x, x + w - 1, top, 12, roofCol, roofHi);
    win(p, x + 4, top + 5, true);
    p.rect(x + w - 9, GY - 10, 5, 10, '#4a2a18');
    p.px(x + w - 6, GY - 5, '#f6c431');
    return top;
  }
  const Pix = () => FL.Pix;

  // Elk bouwdeel: laag (0 achter, 1 midden, 2 voor) en een tekenfunctie (p, f, level).
  const PIECES = {
    gold: { layer: 0, draw(p, f) {
      const top = 126 - (34 + Math.round(60 * f));
      bricks(p, 191, top, 18, 130 - top, '#c9a23a', '#8a6a1e');
      // de fooienpot bovenop, vol munten
      p.ell(200, top - 4, 11, 7, '#b07a12');
      p.ell(200, top - 6, 9, 4, '#f6c431');
      for (let i = 0; i < 5; i++) p.disc(194 + i * 3, top - 8 - (i % 2), 1.6, '#fff0a0');
      win(p, 198, top + 8, true, 4, 6);
    } },
    int: { layer: 0, draw(p, f) {
      const top = GY - (70 + Math.round(30 * f));
      bricks(p, 118, top, 40, GY - top, '#6a5a8a', '#4a3e66');
      p.ell(138, top, 20, 12, '#5a3fb0', (x, y) => y <= top);
      p.ell(138, top - 2, 14, 8, '#7a5ad0', (x, y) => y <= top - 2);
      p.vl(138, top - 16, top - 12, '#f6c431');
      for (let i = 0; i < 3; i++) win(p, 123 + i * 11, top + 8, true, 6, 8);
      // boekenplanken achter de ramen
      for (let i = 0; i < 3; i++) p.hl(123 + i * 11, 128 + i * 11, top + 12, '#8a3a2a');
    } },
    mp: { layer: 0, draw(p, f) {
      const top = GY - (96 + Math.round(50 * f));
      bricks(p, 248, top, 18, GY - top, '#3a5a8a', '#24406a');
      p.poly([[245, top], [269, top], [257, top - 18]], '#3a7fe0');
      p.line(245, top, 257, top - 18, '#8ad0ff', 1);
      // saus die van de punt druipt
      p.vl(257, top - 18, top - 12, '#c0302a');
      for (let y = top + 10; y < GY - 20; y += 18) win(p, 255, y, true, 4, 7);
    } },
    drempel: { layer: 2, draw(p, f) {
      // een gezegende drempel met een lichtblauw boogje; elk niveau een lampje erbij
      p.rect(214, GY - 3, 17, 3, '#6a5a8a');
      p.hl(214, 230, GY - 3, '#b8a8e0');
      p.vl(215, GY - 15, GY - 4, '#8a8ea0');
      p.vl(229, GY - 15, GY - 4, '#8a8ea0');
      p.hl(216, 228, GY - 16, '#8ad0ff');
      const n = Math.max(1, Math.round(f * 4));
      for (let i = 0; i < n; i++) p.px(218 + i * 3, GY - 14, '#c8ecff');
    } },
    iframes: { layer: 0, draw(p) {
      const top = GY - 64;
      bricks(p, 74, top, 20, 64, '#b8a88a', '#8a7a5e');
      roof(p, 74, 93, top, 16, '#7a5a3a', '#a07a4a');
      // pinda-vormig glas-in-loodraam
      p.ell(84, top + 14, 4, 6, '#c88a48');
      p.ell(84, top + 12, 3, 2.5, '#e8b070');
      p.ell(84, top + 17, 3, 2.5, '#e8b070');
      p.vl(84, top - 22, top - 16, '#f6c431');
      p.hl(82, 86, top - 20, '#f6c431');
    } },
    str: { layer: 0, draw(p, f) {
      const top = GY - (62 + Math.round(24 * f));
      bricks(p, 284, top, 34, GY - top, '#8a5a2b', '#5e3c1b');
      p.rect(282, top - 4, 38, 5, '#5e3c1b');
      // kroketten-halter op het dak
      p.rect(290, top - 9, 22, 2, '#8a8090');
      p.ell(290, top - 8, 3, 5, '#c8822e');
      p.ell(312, top - 8, 3, 5, '#c8822e');
      win(p, 289, top + 10, true, 6, 7);
      win(p, 307, top + 10, true, 6, 7);
    } },
    crit: { layer: 0, draw(p, f) {
      const top = GY - (80 + Math.round(36 * f));
      bricks(p, 98, top, 14, GY - top, '#7a7088', '#544a64');
      p.poly([[96, top], [114, top], [105, top - 12]], '#3a3448');
      // gekruiste messen
      p.line(100, top - 16, 110, top - 6, '#e8e8f0', 1);
      p.line(110, top - 16, 100, top - 6, '#e8e8f0', 1);
      win(p, 103, top + 8, true);
    } },
    hp: { layer: 1, draw(p, f) {
      const top = GY - (40 + Math.round(16 * f));
      bricks(p, 112, top, 48, GY - top, '#c96a3a', '#8a4422');
      p.rect(110, top - 4, 52, 5, '#d8572a');
      p.hl(110, 161, top - 4, '#ff8a5a');
      // frikandelvormige ramen
      for (let i = 0; i < 3; i++) {
        p.rect(117 + i * 14, top + 8, 9, 4, '#ffd86a');
        p.hl(117 + i * 14, 125 + i * 14, top + 11, '#c8822e');
      }
    } },
    weight: { layer: 1, draw(p, f) {
      const top = GY - (38 + Math.round(16 * f));
      bricks(p, 240, top, 48, GY - top, '#6a6a78', '#44444e');
      p.rect(238, top - 4, 52, 5, '#4a4a56');
      // schildjes en spatels aan de gevel
      for (let i = 0; i < 3; i++) {
        p.ell(250 + i * 14, top + 12, 4, 5, ['#c0302a', '#3a7fe0', '#f6c431'][i]);
        p.px(250 + i * 14, top + 11, '#ffffff');
      }
    } },
    critDmg: { layer: 1, draw(p, f, lvl, has) {
      const base = has.weight ? GY - (38 + Math.round(16 * (has.weight / 40))) - 4 : GY - 40;
      const top = base - (24 + Math.round(16 * f));
      bricks(p, 276, top, 9, base - top, '#8a3a2a', '#5a2418');
      p.rect(275, top - 2, 11, 3, '#3a2a2a');
      // rode sambalgloed en rook
      p.rect(277, top - 1, 7, 1, '#ff5a2a');
      p.disc(282, top - 6, 2, 'rgba(120,110,120,0.7)');
      p.disc(285, top - 11, 3, 'rgba(120,110,120,0.5)');
    } },
    manaCost: { layer: 1, draw(p, f, lvl, has) {
      // sausleidingen van de saustoren naar de keuken
      const y0 = has.mp ? 110 : 128;
      p.line(256, y0, 256, 130, '#8a8090', 2);
      p.line(256, 130, 238, 130, '#8a8090', 2);
      p.hl(238, 256, 129, '#c8c4d0');
      p.disc(256, y0, 2, '#3a7fe0');
      p.px(247, 131, '#c0302a');
    } },
    potion: { layer: 1, draw(p) {
      const top = GY - 30;
      bricks(p, 92, top, 20, 30, '#e8dcb8', '#b8a888');
      p.rect(90, top - 3, 24, 4, '#7a8a5a');
      p.rect(105, top - 12, 4, 9, '#5a5066');
      // stoom uit de schoorsteen
      p.disc(107, top - 16, 2, 'rgba(240,240,250,0.6)');
      p.disc(110, top - 20, 3, 'rgba(240,240,250,0.4)');
      p.rect(96, top + 8, 7, 5, '#ffd86a');
      p.ell(99, top + 10, 3, 1.4, '#7a3a22');
    } },
    unlock_bamibrokdelver: { layer: 1, draw(p) {
      // mijningang met rails
      const top = GY - 30;
      p.rect(4, top, 26, 30, '#5a4a3a');
      p.dither(4, top, 26, 30, '#3a2e24', 0.3);
      p.rect(9, top + 10, 16, 20, '#140c10');
      p.rect(8, top + 8, 18, 3, '#8a5a30');
      p.vl(8, top + 8, GY - 1, '#8a5a30');
      p.vl(25, top + 8, GY - 1, '#8a5a30');
      p.hl(2, 32, GY - 2, '#8a8090');
      for (let x = 4; x < 32; x += 5) p.vl(x, GY - 3, GY - 1, '#5a3218');
      p.rect(12, GY - 9, 10, 6, '#c79a2e');
      p.px(14, GY - 9, '#fff0a0');
    } },
    unlock_wokshinobi: { layer: 1, draw(p) {
      const top = GY - 28;
      bricks(p, 34, top, 24, 28, '#d8c8a0', '#a89870');
      // pagodedak in wokgroen
      p.poly([[30, top], [62, top], [56, top - 6], [36, top - 6]], '#2b6f4a');
      p.poly([[34, top - 6], [58, top - 6], [46, top - 14]], '#1b4a30');
      p.px(30, top - 1, '#ffd23f'); p.px(62, top - 1, '#ffd23f');
      p.rect(42, GY - 12, 8, 12, '#7a3a22');
    } },
    unlock_mayoschurk: { layer: 1, draw(p) {
      const top = GY - 26;
      bricks(p, 62, top, 26, 26, '#2f2f3a', '#1d1d25');
      roof(p, 62, 87, top, 10, '#1d1d25', '#4a4a5a');
      // kelderluik met mayo die eruit lekt
      p.rect(66, GY - 8, 12, 8, '#140c10');
      p.hl(65, 79, GY - 9, '#f3e8c0');
      p.vl(70, GY - 8, GY - 5, '#f3e8c0');
      win(p, 80, top + 6, false);
    } },
    unlock_saussteler: { layer: 1, draw(p) {
      cottage(p, 312, 26, 30, '#1f6fa8', '#144a72', '#0e2e4a', '#3a8ad0');
      p.ell(325, GY - 32, 3, 2, '#c0302a');
    } },
    unlock_vlekgeest: { layer: 1, draw(p) {
      // de crypte van Vlek 37 met afwasmiddel-flesje als ornament
      const top = GY - 30;
      bricks(p, 340, top, 26, 30, '#4f7f8a', '#33555c');
      p.ell(353, top, 13, 8, '#33555c', (x, y) => y <= top);
      p.rect(348, GY - 14, 10, 14, '#140c10');
      p.ell(353, GY - 14, 5, 4, '#140c10', (x, y) => y <= GY - 14);
      p.rect(351, top - 14, 4, 6, '#7ae05a');
      p.rect(352, top - 16, 2, 2, '#e8e8f0');
      p.px(352, top - 12, '#cfffc0');
    } },
    unlock_sambaldraak: { layer: 1, draw(p) {
      // rots met een verlaten nest: alleen nog een paar gloeiende sambal-eierschalen
      p.ell(383, GY - 10, 16, 12, '#6a5a50', (x, y) => y <= GY);
      p.dither(368, GY - 22, 32, 22, '#4a3e36', 0.3);
      p.ell(383, GY - 24, 11, 4, '#8a6a3a');
      p.ell(380, GY - 26, 3, 2, '#d8402a');
      p.ell(386, GY - 26, 2, 2, '#b0201a');
      p.px(380, GY - 27, '#ffd23f');
      p.px(384, GY - 30, '#ff8a2a');
      p.px(383, GY - 33, '#ffd23f');
    } },
    reroll: { layer: 1, draw(p) {
      // kraamkamer: een balkonnetje bovenop de snackbar met een wiegje
      p.rect(178, 112, 44, 14, '#f3e8c0');
      p.rect(176, 110, 48, 3, '#c0302a');
      win(p, 184, 115, true, 8, 7);
      p.ell(207, 121, 6, 3, '#e8487a');
      p.hl(201, 213, 118, '#8a5530');
      p.disc(205, 118, 1.5, '#f1c08e');
    } },
    snackbar: { layer: 1, draw(p) {
      // Snackbar Lekkel zelf: witte tegels, rood-geel luifel, toonbank en de neonfrikandel op het dak
      const x0 = 160, top = 126;
      p.rect(x0, top, 80, GY - top, '#f3efe2');
      for (let y = top + 2; y < GY; y += 6) p.hl(x0, x0 + 79, y, '#d8d2c0');
      for (let x = x0 + 5; x < x0 + 80; x += 6) p.vl(x, top, GY - 1, '#e2dccb');
      p.rect(x0 - 2, top - 3, 84, 4, '#8a8090');
      // luifel
      for (let i = 0; i < 14; i++) p.rect(x0 - 2 + i * 6, top + 14, 6, 7, i % 2 ? '#f6c431' : '#c0302a');
      for (let i = 0; i < 14; i++) p.ell(x0 + 1 + i * 6, top + 21, 3, 1.5, i % 2 ? '#f6c431' : '#c0302a', (x, y) => y >= top + 21);
      // toonbank met friet
      p.rect(x0 + 6, top + 26, 46, 16, '#2a1a20');
      p.rect(x0 + 8, top + 28, 42, 6, '#ffd86a');
      for (let i = 0; i < 6; i++) p.rect(x0 + 12 + i * 6, top + 31, 2, 4, '#f6c431');
      p.rect(x0 + 4, top + 42, 50, 4, '#8a5530');
      // deur
      p.rect(x0 + 60, top + 26, 14, GY - top - 26, '#7a3a22');
      p.px(x0 + 71, top + 40, '#f6c431');
      // neonfrikandel
      p.rect(x0 + 26, top - 14, 28, 9, '#7a3a22');
      p.ell(x0 + 40, top - 10, 13, 3, '#c8822e');
      p.hl(x0 + 30, x0 + 50, top - 11, '#e8ac52');
      p.vl(x0 + 32, top - 5, top - 3, '#8a8090');
      p.vl(x0 + 48, top - 5, top - 3, '#8a8090');
    } },
    upgrade_frituurridder: { layer: 2, draw(p) { flag(p, 166, 98, '#d8572a', true); } },
    upgrade_kroketkrijger: { layer: 2, draw(p) { flag(p, 200, 86, '#8a5a2b', true); } },
    upgrade_sausmagier: { layer: 2, draw(p) { flag(p, 234, 96, '#5a3fb0', true); } },
    upgrade_mayoschurk: { layer: 2, draw(p) { flag(p, 74, 136, '#2f2f3a', true); } },
    upgrade_bamibrokdelver: { layer: 2, draw(p) { flag(p, 17, 140, '#c79a2e', true); } },
    upgrade_saussteler: { layer: 2, draw(p) { flag(p, 325, 128, '#1f6fa8', true); } },
    upgrade_wokshinobi: { layer: 2, draw(p) { flag(p, 45, 134, '#2b6f4a', true); } },
    upgrade_vlekgeest: { layer: 2, draw(p) { flag(p, 353, 130, '#4f7f8a', true); } },
    smid: { layer: 2, draw(p) {
      // wegwijzer met hamer: Bernard staat met zijn kraam op het voorhof
      p.vl(128, GY - 16, GY - 1, '#8a5530');
      p.rect(121, GY - 22, 15, 8, '#b4783e');
      p.rect(124, GY - 20, 6, 2, '#8a8090');
      p.rect(129, GY - 21, 2, 6, '#8a5530');
    } },
    haggle: { layer: 2, draw(p) {
      // kortingsbon aan het bordje
      p.rect(141, GY - 14, 14, 9, '#fff4d0');
      p.hl(141, 154, GY - 14, '#c0302a');
      p.rect(144, GY - 11, 2, 2, '#c0302a');
      p.rect(149, GY - 9, 2, 2, '#c0302a');
      p.line(143, GY - 7, 152, GY - 12, '#c0302a', 1);
    } },
    stovenares: { layer: 2, draw(p) {
      p.vl(264, GY - 16, GY - 1, '#8a5530');
      p.rect(257, GY - 22, 15, 8, '#5a3fb0');
      p.vl(264, GY - 21, GY - 16, '#c88aff');
      p.line(261, GY - 20, 267, GY - 16, '#c88aff', 1);
    } },
    architect: { layer: 2, draw(p) {
      p.vl(104, GY - 14, GY - 1, '#8a5530');
      p.rect(97, GY - 20, 15, 8, '#3a6aaa');
      for (let i = 0; i < 3; i++) p.hl(99, 109, GY - 18 + i * 2, '#e8f0ff');
    } },
    keepGold: { layer: 2, draw(p) {
      // tolhuisje met slagboom
      p.rect(300, GY - 18, 14, 18, '#7a5a3a');
      p.poly([[298, GY - 18], [316, GY - 18], [307, GY - 25]], '#c0302a');
      p.rect(303, GY - 14, 8, 5, '#ffd86a');
      p.rect(314, GY - 10, 18, 2, '#f3efe2');
      for (let x = 316; x < 332; x += 6) p.rect(x, GY - 10, 3, 2, '#c0302a');
    } },
    deathDefy: { layer: 2, draw(p) {
      // altaartje met de geest van Oma Rina als blauw vlammetje
      p.rect(163, GY - 10, 13, 10, '#8a8090');
      p.hl(162, 176, GY - 10, '#c8c4d0');
      p.ell(169, GY - 15, 3, 4, '#8ad0ff');
      p.ell(169, GY - 16, 1.5, 2.5, '#e8f8ff');
    } },
    armor: { layer: 2, draw(p, f) {
      // lage muur met pannendeksels over de hele breedte van het landgoed
      const h = 5 + Math.round(5 * f);
      for (let x = 0; x < ART_W; x += 26) {
        if (x > 150 && x < 250) continue;   // de ingang van de snackbar blijft vrij
        p.rect(x, GY - h, 20, h, '#7a7088');
        p.hl(x, x + 19, GY - h, '#a89cb8');
        p.ell(x + 10, GY - h - 1, 4, 3, '#c8c4d0');
        p.px(x + 10, GY - h - 3, '#5a5066');
      }
    } }
  };

  // Teken het hele landgoed volgens de niveaus in `levels` (id -> niveau). Geeft een canvas met outlines.
  function drawManor(levels) {
    const c = FL.Pix.canvas(ART_W, ART_H);
    const p = new FL.Pix.Painter(c);
    const has = {};
    for (const n of NODES) has[n.id] = n.root ? 1 : levels[n.id] || 0;
    for (const layer of [0, 1, 2]) {
      for (const n of NODES) {
        const pc = PIECES[n.id];
        if (!pc || pc.layer !== layer || !has[n.id]) continue;
        const f = n.max > 0 ? has[n.id] / n.max : 1;
        pc.draw(p, f, has[n.id], has);
      }
    }
    // het LEKKEL!!-bord over de luifel
    const sign = FL.PixFont.render('LEKKEL!!', '#ffd23f', { outline: OUT });
    p.g.drawImage(sign, 200 - Math.floor(sign.width / 2), 128);
    return FL.Pix.outline(c);
  }

  FL.Manor = {
    NODES, byId, ART_W, ART_H, GY, PIECES, drawManor, pct
  };
})(window.FL = window.FL || {});
