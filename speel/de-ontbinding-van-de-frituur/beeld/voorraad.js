import { koelkast as tijden } from '../data/instellingen.js';

// Dezelfde tinten als de wand, het kastblad en de gelakte deuren.
const rand = '#1a1014', bruin = '#3b2327', balk = '#5e3a2c', hout = '#8a5a3a';
const stro = '#b98a58', licht = '#e0bd86', room = '#f6e6c0', wit = '#fffaf0';
const staal = '#1f3a4d', blauw = '#3b7a8c', rood = '#e8361c', geel = '#ffd23f';
const groen = '#56973a', appel = '#9fd14b', oranje = '#f59b1c', roest = '#c95a14';
const voorraad = new Map();

function blik(v, x, y, kleur, hoog = 7) {
  v(x, y - hoog, 6, hoog + 1, rand);
  v(x + 1, y - hoog, 4, hoog, kleur);
  v(x + 1, y - hoog, 4, 1, room);
  v(x + 1, y - 4, 4, 2, licht);
  v(x + 1, y - 4, 2, 1, wit);
  v(x + 1, y - 1, 4, 1, blauw);
}

function fles(v, x, y, kleur) {
  v(x + 1, y - 10, 4, 5, rand);
  v(x, y - 7, 6, 8, rand);
  v(x + 2, y - 9, 2, 4, kleur);
  v(x + 1, y - 6, 4, 6, kleur);
  v(x + 1, y - 5, 1, 2, appel);
  v(x + 2, y - 10, 2, 1, stro);
  v(x + 1, y - 3, 4, 2, room);
}

// Laat vrije stukken werkblad tussen de pannen en de snijplanken.
export function bereidingsplek(blad, extra) {
  const vel = document.createElement('canvas');
  vel.width = vel.height = 32;
  const ctx = vel.getContext('2d');
  ctx.drawImage(blad, 0, 0);
  const v = (x, y, b, h, kleur) => {
    ctx.fillStyle = kleur;
    ctx.fillRect(x, y, b, h);
  };
  if (extra === 1) {
    v(6, 4, 20, 8, balk);
    v(7, 3, 18, 8, hout);
    v(8, 4, 16, 6, stro);
    v(9, 6, 7, 4, bruin);
    v(9, 4, 7, 5, '#9e1b23');
    v(10, 3, 5, 5, rood);
    v(11, 5, 1, 1, room);
    v(12, 2, 4, 2, groen);
    v(13, 1, 1, 2, appel);
    for (const [x, y] of [[17, 7], [19, 5], [21, 8]]) {
      v(x, y, 3, 2, groen);
      v(x + 1, y - 1, 2, 1, appel);
    }
  } else {
    v(6, 5, 20, 3, rand);
    v(10, 4, 12, 8, bruin);
    v(9, 3, 14, 7, rand);
    v(10, 4, 12, 6, roest);
    v(11, 5, 3, 4, oranje);
    v(9, 3, 14, 2, staal);
    v(10, 2, 12, 2, blauw);
    v(11, 2, 4, 1, room);
    v(14, 0, 4, 2, rand);
  }
  return vel;
}

function plank(v, y, b) {
  v(0, y, b, 4, rand);
  v(0, y, b, 2, hout);
  v(0, y, b, 1, licht);
  v(4, y, 7, 1, room);
  v(b - 8, y + 1, 4, 1, balk);
}

// Een vak krijgt alleen een buitenstijl waar het meubel echt ophoudt.
// De planken, achterwand en inhoud sluiten aan op de vakken ernaast.
const tinten = [groen, roest, blauw, rood, stro, '#5b2a86', appel, '#9e1b23'];
function rek(v, vak, inhoud) {
  const { links, rechts, boven, onder, n } = vak;
  const x = links ? 0 : 1, eind = rechts ? 32 : 31;
  const top = boven ? 0 : 2;
  v(x, top, eind - x, 38 - top, rand);
  v(x, top + 1, eind - x, 34 - top, bruin);
  for (const y of [16, 31]) {
    v(x, y - 10, eind - x, 9, balk);
    v(x, y - 5, eind - x, 5, bruin);
    inhoud(v, y, (n + y) % 12);
    v(0, y, 32, 4, rand);
    v(0, y + 1, 32, 2, hout);
    v(0, y + 1, 32, 1, stro);
    v(4 + (y + n) % 14, y + 1, 7, 1, licht);
  }
  if (!boven) {
    v(0, 1, 32, 5, rand);
    v(0, 2, 32, 3, hout);
    v(0, 2, 32, 1, licht);
    v(4 + n, 3, 5, 1, stro);
  }
  if (onder) v(x, 35, eind - x, 3, balk);
  for (const kant of [links ? -1 : 0, rechts ? -1 : 28]) {
    if (kant < 0) continue;
    v(kant, top, 4, 38 - top, rand);
    v(kant + 1, top + 1, 2, 36 - top, hout);
    v(kant + 1, top + 1, 1, 32 - top, stro);
    for (const y of [4, 18, 33]) v(kant + 1, y, 1, 1, room);
  }
}

function schap(v, vak) {
  rek(v, vak, (v, y, n) => {
    for (let i = 0; i < 4; i++) {
      const x = 4 + 6 * i, kleur = tinten[(n + i * 3) % 8];
      if ((n + i) % 3 === 0) fles(v, x, y, kleur);
      else blik(v, x, y - 1, kleur, 6 + (n + i) % 4);
    }
  });
}

function boekenkast(v, vak) {
  rek(v, vak, (v, y, n) => {
    let x = 4;
    const stapel = n % 3 === 0;
    for (let i = 0; x < (stapel ? 16 : 27); i++) {
      const b = Math.min(28 - x, 3 + (i + n) % 4), h = 7 + (n * 3 + i * 7) % 5;
      const kleur = tinten[(i * 3 + n) % 8];
      v(x, y - h, b, h, rand);
      v(x, y - h + 1, b - 1, h - 1, kleur);
      v(x, y - h + 2, b - 1, 1, (i + n) % 2 ? stro : room);
      v(x, y - 2, b - 1, 1, stro);
      if (b > 4) v(x + 1, y - 5, 2, 2, bruin);
      x += b;
    }
    if (stapel) for (let i = 0; i < 3; i++) {
      const xp = 17 + (n + i) % 2, yp = y - 3 - i * 3;
      v(xp, yp, 10, 3, tinten[(i + n) % 8]);
      v(xp + 1, yp + 1, 9, 1, room);
    }
  });
}

function kruidenrek(v, vak) {
  rek(v, vak, (v, y, n) => {
    for (let i = 0; i < 3; i++) {
      const x = 4 + 8 * i, h = 7 + (n + 2 * i) % 4;
      v(x, y - h + 2, 8, h - 2, rand);
      v(x + 1, y - h, 6, 3, bruin);
      v(x + 1, y - h, 6, 1, licht);
      v(x + 1, y - h + 3, 6, h - 4, [roest, oranje, groen, rood, stro][(n + i) % 5]);
      v(x + 2, y - h + 3, 1, 3, room);
      v(x + 3, y - 4, 3, 2, licht);
      v(x + 5, y - h + 1, 1, 1, stro);
    }
  });
}

function vuilniszak(v, { n }) {
  const donker = n % 2 ? staal : '#3b2327';
  for (let y = 7; y < 30; y++) {
    const b = Math.min(13, 4 + y - 7, 6 + (29 - y) * 3);
    v(16 - b, y, b * 2, 1, rand);
    if (y < 28) v(17 - b, y, b * 2 - 2, 1, donker);
    if (y < 22) v(18 - b, y, 2, 1, n % 2 ? blauw : balk);
  }
  v(11, 3, 9, 4, rand);
  v(13, 4, 6, 3, donker);
  v(12, 8, 8, 2, roest);
  v(12, 8, 5, 1, geel);
  v(7, 17, 3, 1, licht);
  v(9, 14, 3, 2, stro);
  v(20, 20, 2, 6, rand);
  v(18, 24, 2, 3, rand);
  v(24, 27, 5, 2, groen);
  v(25, 26, 3, 2, appel);
}

// Verspringende rijen tot aan de volgende bak. De voorste plank en de
// twee buitenstijlen worden per verbonden groep afgewerkt.
function oogst(v, n, piepers, boven, onder) {
  const soort = n % 4;
  const [basis, glans] = piepers ? [stro, licht] :
    [[roest, oranje], [groen, appel], ['#9e1b23', rood], ['#5b2a86', '#a45be0']][soort];
  const eerste = boven ? -2 : 5;
  for (let rij = 0; rij < (onder ? 4 : 2) + Number(boven); rij++) {
    for (let i = 0; i < 3; i++) {
      const t = (n + i * 7 + rij * 11) % 5;
      const x = 1 + i * 10 + (rij + n) % 2, y = eerste + rij * 7 + t % 3;
      if (y >= (onder ? 32 : 20)) continue;
      if (soort === 0 && !piepers) {
        for (let j = 0; j < 8; j++) {
          const b = Math.ceil((8 - j) * 0.62), dx = x + Math.floor(j / 2);
          v(dx, y + j, b + 2, 1, bruin);
          v(dx + 1, y + j, b, 1, j % 3 ? oranje : roest);
        }
        v(x + 1, y, 3, 1, geel);
        v(x + 2, y - 2, 3, 2, groen);
        v(x, y - 3, 3, 2, appel);
      } else {
        const lang = !piepers && soort === 3;
        const breedte = piepers ? 8 + t % 2 : lang ? 6 : 8;
        const hoogte = piepers ? 5 + t % 2 : lang ? 9 : 7;
        for (let j = 0; j < hoogte; j++) {
          const randje = Math.max(0, 2 - Math.min(j, hoogte - 1 - j));
          const dx = x + randje + (lang ? Math.floor(j / 3) : 0);
          const b = breedte - 2 * randje;
          v(dx, y + j, b + 1, 2, bruin);
          v(dx, y + j, b, 1, piepers && j >= hoogte - 2 ? hout : basis);
          if (j < hoogte - 3) v(dx + 1, y + j, b - 2, 1, glans);
        }
        v(x + 2, y + 1, 2, 1, piepers ? room : licht);
        if (piepers) {
          v(x + 4 + t % 3, y + 2, 1, 1, hout);
          v(x + 2, y + 3, 1, 1, balk);
        } else if (soort === 1) {
          v(x + 1, y + 3, 3, 1, groen);
          v(x + 4, y + 4, 2, 2, appel);
        } else {
          v(x + 2, y - 1, 5, 2, groen);
          v(x + 3, y - 2, 2, 2, appel);
        }
      }
    }
  }
}

function kist(v, vak, lading) {
  const { links, rechts, boven, onder, n } = vak;
  const top = boven ? 0 : 4, bodem = onder ? 32 : 30;
  v(0, top, 32, bodem - top, rand);
  v(0, top + 2, 32, bodem - top - 4, bruin);
  if (!boven) plank(v, top, 32);
  if (lading === 'transport') {
    for (let i = 0; i < 5; i++) {
      v(i * 7, top + 3, 6, bodem - top - 6, (i + n) % 4 ? hout : balk);
      v(i * 7, top + 3, 1, bodem - top - 6, stro);
      v(i * 7 + 2, 10 + (i * 7 + n) % 8, 1, 4, balk);
    }
    if (n % 3) {
      v(7, 11, 12, 9, bruin);
      v(7, 10, 11, 9, licht);
      v(8, 11, 9, 7, room);
      v(9, 12, 5, 1, roest);
      v(9, 14, 7, 1, hout);
      v(9, 16, 4, 1, stro);
    } else for (let i = 0; i < 14; i++) v(i + 8, 8 + i, 5, 1, stro);
  } else {
    oogst(v, n, lading === 'pieper', boven, onder);
  }
  if (!onder) {
    if (lading !== 'transport') plank(v, 20, 32);
    plank(v, 25, 32);
    v(0, 29, 32, 1, rand);
    if (n % 4 === 1 && lading !== 'transport') {
      v(10, 21, 12, 7, bruin);
      v(10, 20, 12, 7, room);
      v(12, 22, 7, 1, hout);
      v(12, 24, 4, 1, roest);
    }
  }
  for (const x of [links ? -1 : 0, rechts ? -1 : 28]) {
    if (x < 0) continue;
    v(x, top, 4, bodem - top, rand);
    v(x + 1, top + 1, 2, bodem - top - 2, hout);
    v(x + 1, top + 1, 1, bodem - top - 3, stro);
    v(x + 1, top + 3, 2, 1, licht);
    v(x + 1, bodem - 4, 2, 1, licht);
  }
}

function koelkast(v) {
  // Afgeronde, vergeelde emaille met een beschadigde hoek en oude magneetjes.
  v(5, 0, 22, 43, rand);
  v(3, 2, 26, 39, rand);
  v(4, 2, 24, 37, stro);
  v(6, 1, 20, 37, licht);
  v(5, 3, 20, 33, room);
  v(6, 3, 18, 1, wit);
  v(6, 7, 1, 25, wit);
  v(4, 6, 23, 1, licht);
  v(4, 16, 24, 2, bruin);
  v(6, 18, 18, 1, wit);
  for (const y of [10, 20]) {
    v(7, y, 4, 6, rand);
    v(7, y, 3, 5, blauw);
    v(7, y, 1, 4, wit);
  }
  v(16, 10, 4, 3, rood);
  v(17, 10, 2, 1, '#ff8fa3');
  v(14, 21, 8, 8, stro);
  v(13, 21, 8, 7, wit);
  v(14, 23, 5, 1, stro);
  v(14, 25, 4, 1, stro);
  v(16, 20, 3, 3, blauw);
  v(21, 34, 5, 4, hout);
  v(23, 32, 2, 4, roest);
  v(19, 35, 3, 2, stro);
  v(5, 39, 21, 2, staal);
  for (let i = 7; i < 24; i += 3) v(i, 39, 1, 2, rand);
  v(8, 42, 16, 2, '#1a101483');
}

function prullenbak(v) {
  // Een afgeronde bodem en twee doorlopende ovalen rond de mond.
  // Laat ook rond omgevallen vuil een vrije pixel tot aan de tegelrand.
  function ovaal(x, y, b, h, kleur) {
    for (let i = -h; i <= h; i++) {
      const w = Math.round(b * Math.sqrt(1 - (i / (h + 0.3)) ** 2));
      v(x - w, y + i, 2 * w + 1, 1, kleur);
    }
  }
  ovaal(15, 23, 13, 3, '#1a10147a');
  ovaal(6, 12, 5, 8, rand);
  ovaal(6, 12, 4, 7, blauw);
  for (let i = 0; i < 17; i++) {
    const x = 5 + i, y = 4 + Math.floor(i / 5), h = 17 + Math.floor(i / 4);
    v(x, y, 1, h, rand);
    v(x, y + 1, 1, h - 2, staal);
    v(x, y + 2, 1, 5, blauw);
    v(x, y + 8, 1, 1, blauw);
    if (i % 7 < 5) v(x, y + 2, 1, 1, licht);
    if (i === 1 || i === 3) v(x, y + 1, 1, h - 2, rand);
    if (i === 2) v(x, y + 2, 1, h - 4, blauw);
  }
  ovaal(21, 17, 7, 11, rand);
  ovaal(21, 17, 6, 10, blauw);
  ovaal(22, 17, 5, 8, staal);
  ovaal(22, 17, 4, 7, rand);
  v(19, 7, 4, 1, room);
  v(17, 9, 2, 1, stro);
  v(21, 20, 5, 4, '#2f5d2a');
  v(22, 18, 3, 3, appel);
  v(24, 22, 6, 4, bruin);
  v(25, 22, 4, 2, rood);
  for (const [x, y] of [[15, 27], [21, 29], [27, 18]]) {
    v(x, y, 4, 2, roest);
    v(x, y, 3, 1, geel);
  }
  v(8, 24, 6, 4, licht);
  v(10, 23, 3, 3, wit);
  v(6, 28, 2, 1, groen);
}

function tafel(v, { links, rechts, boven, onder, n }, soort) {
  const boek = soort === 'boek', ijs = soort === 'ijs';
  const lichtBlad = boek ? stro : ijs ? '#87dcff' : '#9dbac0';
  const blad = boek ? hout : ijs ? '#5289a3' : blauw;
  const top = boven ? 0 : 1, rug = boven ? 0 : 4;
  const eind = onder ? 32 : 20;
  v(0, top, 32, 31 - top, rand);
  v(0, rug, 32, eind - rug, blad);
  if (!boven) {
    v(0, 2, 32, 2, lichtBlad);
    v(0, 2, 32, 1, boek ? licht : room);
  }
  if (boek) {
    for (let i = 0; i < 4; i++) v((i * 11 + n) % 25, 5 + i * 4, 6, 1, balk);
    if (!links || n % 3) {
      // Twee opengeslagen bladzijden, rode bladwijzer en notities.
      const x = 5 + n % 4;
      v(x - 1, 7, 21, 12, bruin);
      v(x, 6, 19, 12, roest);
      for (const kant of [0, 10]) {
        v(x + kant, 5, 9, 11, licht);
        v(x + kant, 5, 8, 10, room);
        for (let j = 0; j < 3; j++) v(x + kant + 1, 8 + j * 2, 5 - (n + j + kant) % 3, 1, j ? hout : roest);
      }
      v(x + 9, 6, 1, 11, stro);
      v(x + 8, 14, 2, 6, rood);
    } else {
      v(5, 9, 12, 9, bruin);
      v(6, 8, 11, 9, '#9e1b23');
      v(7, 9, 1, 7, stro);
      v(9, 10, 5, 2, licht);
      v(20, 10, 6, 6, rand);
      v(21, 11, 4, 3, staal);
      for (let j = 0; j < 7; j++) v(22 + j, 10 - j, 2, 1, room);
    }
  } else if (ijs) {
    // Eén glasplaat en één greep over de hele breedte.
    for (let i = 0; i < 3; i++) {
      const kant = 3 + i;
      const x = links ? 0 : kant;
      v(x, 5 + i, 32 - x - (rechts ? 0 : kant), 13 - i * 2, [staal, blauw, lichtBlad][i]);
    }
    const start = 6 + n % 5;
    for (let j = 0; j < 6; j++) v(start + j * 2, 13 - j, n % 2 ? 2 : 5, 1, room);
    if (!links) {
      v(8, 15, 13, 2, staal);
      v(9, 15, 11, 1, wit);
    }
    if (!rechts) for (let i = 0; i < 5; i++) v(21 + i, 7 + i % 2, 1, 2 + i % 3, wit);
  } else if (!links || n % 2) {
    v(4, 6, 24, 12, lichtBlad);
    v(5, 6, 22, 11, rand);
    v(6, 7, 20, 9, staal);
    v(6, 11, 20, 5, blauw);
    for (const [x, y] of [[8, 10], [11, 12], [20, 10], [22, 13], [14, 13]]) {
      v(x, y, 4, 3, '#87dcff');
      v(x + 1, y - 1, 2, 2, wit);
    }
    v(14, 1, 4, 9, staal);
    v(15, 2, 2, 7, room);
    v(17, 7, 3, 3, lichtBlad);
  } else {
    for (let i = 0; i < 5; i++) {
      const x = 6 + i * 4;
      v(x, 6, 4, 11, staal);
      v(x, 7, 3, 8, room);
      v(x, 8, 1, 6, lichtBlad);
    }
  }
  if (!onder) {
    v(0, 20, 32, 1, lichtBlad);
    v(0, 22, 32, 7, boek ? balk : staal);
    if (ijs) {
      v(0, 22, 32, 5, lichtBlad);
      v(6, 23, 18, 3, staal);
      for (let x = 7; x < 24; x += 2) v(x, 24, 1, 2, blauw);
      if (!rechts) v(26, 24, 2, 2, appel);
    } else {
      v(4, 22, 24, 6, boek ? hout : blauw);
      v(12, 23, 8, 2, rand);
      v(13, 23, 6, 1, boek ? oranje : lichtBlad);
    }
  }
  for (const x of [links ? -1 : 0, rechts ? -1 : 29]) {
    if (x < 0) continue;
    v(x, top, 3, 32 - top, rand);
    v(x + 1, top + 1, 1, 28 - top, lichtBlad);
  }
}

function koelkastVariant(v, vak) {
  koelkast(v);
  if (vak.n % 3 === 1) {
    v(11, 4, 10, 11, room);
    v(14, 6, 7, 8, wit);
    v(16, 5, 3, 3, groen);
    v(15, 10, 5, 1, stro);
    v(15, 12, 3, 1, stro);
  } else if (vak.n % 3 === 2) {
    v(9, 8, 12, 7, room);
    v(16, 10, 4, 3, blauw);
    v(12, 7, 3, 3, roest);
    v(21, 10, 2, 3, stro);
  }
}

const modellen = {
  Schap: [schap, 38], Boekenkast: [boekenkast, 38], Kruidenrek: [kruidenrek, 38],
  Koelkast: [koelkastVariant, 44], Prullenbak: [prullenbak, 32], Vuilniszak: [vuilniszak, 32],
  Krat: [kist, 32, 'groente'], Aardappelbak: [kist, 32, 'pieper'], Transportkist: [kist, 32, 'transport'],
  Leestafel: [tafel, 32, 'boek'], Vrieskist: [tafel, 32, 'ijs'], Afwasblok: [tafel, 32, 'afwas'],
};

export function tekenKoelkast(ctx, o, beeld) {
  const links = o.x - 16, boven = o.y - 28;
  ctx.drawImage(beeld, links, boven);
  if (!o.stand) return;
  const open = Math.min(1, o.stand / tijden.opendraaien);
  ctx.save();
  ctx.translate(links, boven);
  const v = (x, y, b, h, kleur) => {
    ctx.fillStyle = kleur;
    ctx.fillRect(x, y, b, h);
  };
  v(4, 17, 24, 22, rand);
  v(5, 18, 22, 20, blauw);
  v(7, 19, 18, 18, staal);
  for (const y of [26, 34]) {
    v(6, y, 20, 2, licht);
    v(7, y, 17, 1, wit);
  }
  v(8, 29, 4, 5, hout);
  v(8, 28, 4, 2, groen);
  v(20, 30, 4, 4, stro);
  v(20, 30, 4, 1, room);
  if (o.hart || (o.gepakt && o.stand >= o.gepakt && o.stand - o.gepakt < tijden.tonen)) {
    const y = o.hart ? 19 : 18 - Math.round((o.stand - o.gepakt) * 0.61);
    for (const [i, rij] of ['0110110','1111111','1111111','0111110','0011100','0001000'].entries()) {
      for (let j = 0; j < 7; j++) if (rij[j] === '1') v(17 + j, y + i, 1, 1, j < 3 ? '#ff8fa3' : bruin);
    }
    v(18, y + 1, 1, 1, wit);
  }
  // De onderdeur draait om het rechter scharnier. Voorbij het midden
  // zie je de binnenkant en de onderste flessenhouder.
  const hoek = open * Math.PI * 0.82;
  const breed = Math.round(24 * Math.cos(hoek));
  const zak = Math.round(12 * Math.sin(hoek));
  const b = Math.max(2, Math.abs(breed));
  ctx.translate(28, 17);
  ctx.transform(1, (breed > 0 ? -1 : 1) * zak / b, 0, 1, 0, 0);
  if (breed > 0) ctx.drawImage(beeld, 4, 17, 24, 22, -b, 0, b, 22);
  else {
    v(0, 0, b, 22, rand);
    v(1, 1, b - 1, 20, stro);
    if (b > 5) {
      v(2, 2, b - 4, 16, room);
      v(2, 14, b - 4, 4, blauw);
      v(2, 14, b - 4, 1, wit);
    }
  }
  ctx.restore();
}

export function meubel(naam, hoeken, n = 0) {
  if (!modellen[naam]) return;
  const langs = i => hoeken && !['buiten', 'verticaal'].includes(hoeken[i]);
  const dwars = i => hoeken && !['buiten', 'horizontaal'].includes(hoeken[i]);
  const vak = { links: langs(0), rechts: langs(1), boven: dwars(0), onder: dwars(2), n };
  const sleutel = [naam, vak.links, vak.rechts, vak.boven, vak.onder, n].join('/');
  if (!voorraad.has(sleutel)) {
    const [teken, hoogte, inhoud] = modellen[naam];
    const vel = document.createElement('canvas');
    vel.width = 32;
    vel.height = hoogte;
    const ctx = vel.getContext('2d');
    if (naam === 'Prullenbak' && n % 2) {
      ctx.translate(32, 0);
      ctx.scale(-1, 1);
    }
    teken((x, y, b, h, kleur) => {
      ctx.fillStyle = kleur;
      ctx.fillRect(x, y, b, h);
    }, vak, inhoud);
    voorraad.set(sleutel, vel);
  }
  return voorraad.get(sleutel);
}
