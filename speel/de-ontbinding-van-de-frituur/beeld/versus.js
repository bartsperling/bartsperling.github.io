import { scherm } from '../data/instellingen.js';
import { intro } from '../data/bazen.js';
import { schrijf } from './letters.js';
import { plaatje } from './plaatjes.js';
import { baasIcoon } from './bazen.js';

const { breedte: w, hoogte: h } = scherm;
const midden = w / 2;
const inkt = '#190f21', wit = '#fffaf0', geel = '#ffd23f', rood = '#e8361c', mint = '#85ffdb';
const klem = t => Math.max(0, Math.min(1, t));
const uit = t => (1 - klem(t)) ** 3;
const rond = Math.round;

function vlak(ctx, kleur, ...punten) {
  ctx.fillStyle = kleur;
  ctx.beginPath();
  for (let i = 0; i < punten.length; i += 2) ctx.lineTo(rond(punten[i]), rond(punten[i + 1]));
  ctx.closePath();
  ctx.fill();
}

function glans(ctx, x, y, r, kleur) {
  if (r < 1) return;
  const b = r * 0.19;
  vlak(ctx, kleur, x - r * 1.65, y, x - b, y - b, x, y - r, x + b, y - b,
    x + r * 1.65, y, x + b, y + b, x, y + r, x - b, y + b);
}

// Eigen schuine blokletters, met scherpe sneden in de toppen en een
// harde lichtgrens. Teken de schaduwen van het hele woord in één keer.
const vormen = {
  V: 'M-8 0H19L21 5L28 50L48 0H74L38 78L8 85L3 11Z',
  S: 'M13 0H70L60 23H22V30L60 41L56 66L41 80H-8L0 58H36V54L-1 42L1 14Z',
  3: 'M1 0H52L64 12V30L54 39L64 47V66L50 80H-2L2 60H39V50H14V32H39V20H-4Z',
  2: 'M10 0H52L64 12V37L48 50L22 56V60H65L60 80H-1V45L15 34L40 29V20H22L18 27H-4Z',
  1: 'M10 10L32 0H48V60H63L59 80H-1L3 60H22V25L5 31Z',
  G: 'M15 0H64L60 21H24V59H43V50H32L35 33H66V65L51 80H12L0 68V15Z',
  O: 'M15 0H54L67 14V64L51 80H13L0 67V15ZM25 21V59H42V21Z',
  '!': 'M0 0H31L22 52H3ZM1 60H23L21 80H-1Z',
};
const titels = new Map();

function titel(ctx, woord, x, y, maat) {
  if (maat <= 0) return;
  if (!titels.has(woord)) {
    const letters = new Path2D();
    let lengte = 0;
    for (const letter of woord) {
      letters.addPath(new Path2D(vormen[letter]), new DOMMatrix().translate(lengte, 0));
      lengte += letter === '!' ? 31 : 76;
    }
    titels.set(woord, { letters, lengte });
  }
  const { letters, lengte } = titels.get(woord);
  ctx.save();
  ctx.translate(rond(x), rond(y));
  ctx.scale(maat, maat);
  ctx.transform(1, -0.10, -0.23, 1, 0, 0);
  ctx.translate(-lengte / 2 + 11, -34);
  ctx.lineJoin = 'round';
  for (const [dy, rand, kleur] of [[6, 18, inkt], [5, 9, '#a91b24'], [0, 7, inkt], [0, 3, wit]]) {
    ctx.save();
    ctx.translate(0, dy);
    ctx.strokeStyle = ctx.fillStyle = kleur;
    ctx.lineWidth = rand;
    ctx.stroke(letters);
    ctx.fill(letters, 'evenodd');
    ctx.restore();
  }
  ctx.clip(letters, 'evenodd');
  for (const [y, kleur] of [[-5, wit], [7, '#fff3a8'], [17, geel], [38, '#ff9621'], [63, rood]]) {
    vlak(ctx, kleur, -12, y, lengte / 2, y + 3, lengte + 10, y - 6, lengte + 10, 90, -12, 90);
  }
  if (woord === 'GO!') vlak(ctx, '#a51b26', -9, 79, lengte, 69, lengte, 88, -9, 88);
  ctx.restore();
}

// De lijnen lopen op verschillende snelheden naar de buitenranden.
// Dezelfde stap levert ook bij terugspoelen exact dezelfde tekening.
const warm = ['#7d1633', '#ba1d2c', '#ec381d', '#ff831a', '#ffcf4c'];
const koud = ['#142048', '#154667', '#097e92', '#28d9c0', mint];
function banen(ctx, kant, t) {
  const palet = kant < 0 ? warm : koud;
  const lengte = midden + 85;
  ctx.save();
  ctx.translate(midden - kant * 80, 0);
  ctx.scale(kant, 1);
  ctx.fillStyle = palet[1];
  ctx.fillRect(0, 0, lengte, h);
  for (let i = 0; i < 104; i++) {
    const x = (i * 197 + t * (4 + i % 9)) % (lengte + 300);
    const y = (i * 67 + 41) % (h + 96) - 48;
    const dik = 1 + (i * 7 % 6) ** 2;
    const r = 50 + i * 87 % 250;
    const helling = (y - h * 0.43) / 870;
    vlak(ctx, palet[i % 4], x - r, y - helling * r, x + 70, y + helling * 70 - dik,
      x + 70, y + helling * 70);
  }
  ctx.restore();
}

function flitsen(ctx, kant, t) {
  ctx.save();
  ctx.translate(kant < 0 ? 0 : w, h * 0.41);
  ctx.scale(-kant, 1);
  for (let i = 0; i < 38; i++) {
    const y = (i * 89 % (h + 52)) - h * 0.48;
    const x = (i * 157 + 330 - (t * (4 + i % 5)) % 330) % 330 - 200;
    // Laat de punt aanzetten op de wang en buiten beeld verdwijnen.
    // De blik van beide figuren blijft vrij.
    const l = (43 + i * 27 % 106) * klem((130 - x) / 88);
    const helling = y / 610;
    const dik = (1 + (i % 5 === 0 ? 6 : i % 3)) * klem((130 - x) / 55);
    const kleur = [inkt, kant < 0 ? geel : mint, wit, inkt][i % 4];
    vlak(ctx, kleur, x - 76, y + 76 * helling, x + l, y - l * helling, x - 76, y + dik + 76 * helling);
  }
  ctx.restore();
}

// Op een eigen laag loopt het zweet over de slaap. De druppel aan
// de tong bouwt op, laat los en trekt in zijn val een dunne draad mee.
function druppel(ctx, x, y, t, kleur, schaduw) {
  const val = klem((t - 0.52) / 0.48);
  const r = 5 * Math.min(1, t * 5);
  const punt = y + val * val * 76;
  const top = punt - Math.min(10 + val * 35, punt - y + 9);
  if (r < 1) return;
  vlak(ctx, schaduw, x, top - 3, x + r + 1, punt, x + 3, punt + r, x - 3, punt + r, x - r - 1, punt);
  vlak(ctx, kleur, x, top, x + r - 1, punt, x + 2, punt + r - 2, x - 2, punt + r - 2, x - r + 1, punt);
  ctx.fillStyle = wit;
  ctx.fillRect(rond(x - 2), rond(punt - 2), 2, 3);
}

function portret(ctx, type, kant, t, stil) {
  const links = kant < 0;
  const beeld = plaatje(links ? 'frietchinees-profiel' : type.portret || '');
  const klap = t - intro.klap;
  const aanloop = uit((t - (links ? 0 : 4)) / 18);
  const stoot = 11 * uit(klap / 13) * Math.sin(Math.max(0, klap) * 0.42);
  const maat = rond(w * (0.50 + 0.046 * klem(t / intro.duel)));
  const x = rond(midden + (links ? -maat * 1.012 : maat * 0.124) + kant * (aanloop * w * 0.65 + stoot));
  const y = rond(h * 0.414 - maat * 0.39 + (stil ? 0 : Math.sin(t * 0.105 + kant) * 2));
  if (!beeld) {
    if (!links && type.vel && baasIcoon(ctx, type.vel, w * 0.755, h * 0.77, h * 0.65)) return;
    schrijf(ctx, links ? 'F' : type.letter, midden + kant * w / 4, h / 3, 10, wit);
    return;
  }
  ctx.drawImage(beeld, x, y, maat, maat);
  if (stil) return;
  const glimp = (start, duur) => Math.sin(Math.PI * klem((t - start) / duur));
  if (links) {
    glans(ctx, x + 0.698 * maat, y + 0.362 * maat, glimp(27, 21) * 16, wit);
    glans(ctx, x + 0.45 * maat, y + 0.06 * maat, glimp(53, 29) * 19, wit);
    druppel(ctx, x + 0.431 * maat, y + 0.368 * maat, t % 63 / 63, '#f6e6c0', '#7a2c12');
  } else if (type.schillen) {
    glans(ctx, x + 0.289 * maat, y + 0.421 * maat, glimp(27, 21) * 15, wit);
    glans(ctx, x + 0.166 * maat, y + 0.568 * maat, glimp(48, 23) * 18, '#fffac5');
    glans(ctx, x + 0.55 * maat, y + 0.346 * maat, glimp(67, 25) * 11, wit);
    druppel(ctx, x + 0.612 * maat, y + 0.46 * maat, (t + 16) % 40 / 40, '#a7e3ff', '#335774');
  } else if (type.vel === 'bernard') {
    glans(ctx, x + 0.235 * maat, y + 0.388 * maat, glimp(27, 21) * 17, wit);
    glans(ctx, x + 0.484 * maat, y + 0.198 * maat, glimp(67, 25) * 14, '#fffac5');
    druppel(ctx, x + 0.128 * maat, y + 0.655 * maat, t % 48 / 48, '#9fd14b', '#2f5d2a');
    druppel(ctx, x + 0.51 * maat, y + 0.757 * maat, (t + 16) % 46 / 46, '#9fd14b', '#2f5d2a');
  } else if (type.vel === 'eierbrij') {
    glans(ctx, x + 0.396 * maat, y + 0.376 * maat, glimp(49, 22) * 19, '#fffac5');
    glans(ctx, x + 0.049 * maat, y + 0.18 * maat, glimp(78, 16) * 14, wit);
    druppel(ctx, x + 0.442 * maat, y + 0.633 * maat, t % 49 / 49, '#9fd14b', '#2f5d2a');
  }
}

const opschriften = new Map();
function opschrift(naam, rand) {
  const sleutel = naam + rand;
  if (opschriften.has(sleutel)) return opschriften.get(sleutel);
  const vel = document.createElement('canvas');
  vel.width = (naam.length * 6 - 1) * 4 + 1;
  vel.height = 32;
  const verf = vel.getContext('2d');
  for (const [y, kleur] of [[3, rand], [0, wit]]) {
    for (const dx of [-0.5, 0.5]) schrijf(verf, naam, vel.width / 2 + dx, y, 4, kleur);
  }
  opschriften.set(sleutel, vel);
  return vel;
}

function naambalk(ctx, kant, naam, t) {
  const links = kant < 0;
  const accent = links ? geel : mint;
  const rand = links ? '#b62122' : '#057481';
  const x = midden + kant * (w * 0.248 + w * 0.62 * uit((t - (links ? 19 : 23)) / 16));
  const b = w * 0.241;
  ctx.save();
  ctx.translate(rond(x), rond(h * 0.837));
  ctx.transform(1, -0.07, -0.23, 1, 0, 0);
  vlak(ctx, rand, -b - 19, -20, b + 15, -29, b - 2, 32, -b - 31, 39);
  vlak(ctx, accent, -b - 16, -24, b + 17, -33, b + 4, 25, -b - 18, 31);
  vlak(ctx, inkt, -b - 26, -21, b + 29, -29, b - 5, -21, b + 9, -18, b - 9, 15,
    b + 24, 19, -b - 18, 26, -b + 3, 17, -b - 8, 15, -b - 3, -17);
  vlak(ctx, rand, b - 73, 23, b + 17, 18, b - 21, 24, b - 12, 26, b - 109, 29);
  const letters = opschrift(naam, rand);
  const breedte = Math.min(letters.width, rond(2 * b - 35));
  ctx.drawImage(letters, -breedte / 2, -16, breedte, 31);
  ctx.restore();
}

function kreet(ctx, tekst, t) {
  if (!tekst || t < intro.roep) return;
  const b = tekst.length * 6 + 13;
  const s = 1 - uit((t - intro.roep) / 8) + 0.1 * Math.sin(Math.PI * klem((t - intro.roep - 5) / 10));
  ctx.save();
  ctx.translate(w - b - 19, h * 0.115);
  ctx.scale(s, s);
  ctx.transform(1, -0.085, -0.1, 1, 0, 0);
  for (const [d, kleur] of [[4, inkt], [0, wit]]) {
    vlak(ctx, kleur, -b - d, -16 - d, b + d, -16 - d, b + d, 15 + d, -b * 0.28 + d, 15 + d,
      -b * 0.9 - d * 2, 30 + d * 1.5, -b * 0.64 - d, 15 + d, -b - d, 15 + d);
  }
  schrijf(ctx, tekst, 0, -7, 2, inkt);
  ctx.restore();
}

function vonken(ctx, x, y, t, bereik) {
  if (t <= 0 || t >= 30) return;
  const p = t / 30;
  ctx.save();
  ctx.translate(rond(x), rond(y));
  for (let i = 0; i < 29; i++) {
    ctx.save();
    ctx.rotate(i * 2.4);
    const r = (0.25 + 0.75 * (1 - uit(p))) * (0.5 + (i * 43 % 29) / 40) * bereik;
    const dik = (1 - p) * (2 + i % 4);
    vlak(ctx, [wit, geel, rood][i % 3], r, 0, r - dik * 9, -dik, r - dik * 16, 0, r - dik * 8, dik * 0.6);
    ctx.restore();
  }
  ctx.restore();
}

// Twee helften schuiven langs dezelfde schuine snede van elkaar af.
// Een smalle, knikkende bliksem volgt die snede tot het beeld opengaat.
function helft(ctx, type, kant, t, stil, opening) {
  const rand = midden + kant * opening;
  const boven = rand + h * 0.149, onder = rand - h * 0.149;
  const zijde = kant < 0 ? 0 : w;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(zijde, 0);
  ctx.lineTo(boven, 0);
  ctx.lineTo(onder, h);
  ctx.lineTo(zijde, h);
  ctx.clip();
  ctx.translate(kant * opening, 0);
  banen(ctx, kant, t);
  portret(ctx, type, kant, t, stil);
  flitsen(ctx, kant, t);
  vlak(ctx, inkt, 0, h * 0.90, w, h * 0.86, w, h, 0, h);
  const donker = kant < 0 ? warm[0] : koud[1];
  vlak(ctx, donker, zijde, h, zijde - kant * 220, h, zijde - kant * 146, h - 4,
    zijde - kant * 217, h - 6, zijde, h - 21);
  for (let i = 0; i < 7; i++) {
    const x = zijde - kant * (36 + 14 * i);
    vlak(ctx, inkt, x, h, x - 8, h, x + 5, h - 21, x + 13, h - 21);
  }
  ctx.restore();
  const puls = stil ? 0 : Math.sin(t * 0.28);
  const kleur = kant < 0 ? geel : mint;
  for (const [d, tint] of [[13, inkt], [9, kleur], [4, wit]]) {
    const l = kant * d;
    vlak(ctx, tint, boven - kant, 0, boven + l, 0, onder + l, h, onder - kant, h);
  }
  const punt = kant < 0 ? 0.22 : 0.74;
  const x = rand + h * 0.298 * (0.5 - punt);
  vlak(ctx, wit, x - 2, h * punt, x + kant * (14 + puls * 7), h * (punt - kant * 0.073),
    x + 1, h * (punt + 0.017));
}

function duel(ctx, type, tijd, stil) {
  const t = stil ? 83 : tijd;
  const weg = klem((t - intro.duel + intro.open) / intro.open);
  const opening = rond((midden + 86) * weg ** 2);
  const slag = t - intro.klap;
  const schok = stil ? 0 : uit(slag / 12) * Math.sin(Math.max(slag, 0) * 2.2);
  ctx.save();
  ctx.translate(rond(schok * 5), 0);
  if (schok) {
    ctx.fillStyle = inkt;
    ctx.fillRect(-6, 0, w + 12, h);
  }
  helft(ctx, type, -1, t, stil, opening);
  helft(ctx, type, 1, t, stil, opening);
  ctx.save();
  ctx.translate(-opening, 0);
  naambalk(ctx, -1, 'FRIETCHINEES', t);
  ctx.restore();
  ctx.save();
  ctx.translate(opening, 0);
  naambalk(ctx, 1, type.naam.toUpperCase(), t);
  kreet(ctx, type.roep, t);
  ctx.restore();
  if (slag >= -4 && weg < 0.45) {
    const x = midden, y = h * 0.535;
    const maat = (1 + 1.3 * uit((slag + 4) / 5) - 0.12 * Math.sin(Math.PI * klem(slag / 9))) * (1 - weg / 0.45);
    ctx.save();
    ctx.translate(x, rond(y));
    ctx.scale(maat, maat);
    vlak(ctx, '#a91b24', -92, 48, -50, 0, -98, -22, -24, -23, -8, -69,
      31, -32, 99, -55, 55, -10, 88, 17, 22, 30, 2, 71, -18, 29);
    vlak(ctx, inkt, -106, 52, -62, 8, -85, -14, -15, -23, -17, -53,
      17, -32, 109, -55, 54, -3, 84, 11, 17, 33, 5, 62, -18, 31);
    ctx.restore();
    titel(ctx, 'VS', x, y, 0.83 * maat);
    vonken(ctx, x, y, slag, 226);
    if (!stil) glans(ctx, x + 36, y - 41, 15 * Math.sin(Math.PI * klem((slag - 3) / 19)), wit);
  }
  ctx.restore();
}

function aftellen(ctx, tijd, stil, onder) {
  const go = tijd >= intro.start;
  const stap = tijd - intro.duel;
  const tel = go ? tijd - intro.start : stap % intro.tel;
  const woord = go ? 'GO!' : String(3 - Math.floor(stap / intro.tel));
  const duur = go ? intro.go : intro.tel;
  const p = stil ? 0.5 : tel / duur;
  const weg = klem((p - 0.71) / 0.29);
  const stempel = 1 + 0.39 * uit(tel / 6) - 0.11 * Math.sin(Math.PI * klem((tel - 4) / 7));
  const maat = (stil ? 1 : stempel) * (go ? 0.88 : 0.71);
  const y = h / 2 + (onder ? 80 : -104);
  ctx.save();
  if (!go) {
    ctx.fillStyle = '#100a1d36';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.globalAlpha = 1 - weg * weg;
  ctx.translate(midden, rond(y + (onder ? 1 : -1) * weg * weg * 42));
  for (const kant of [-1, 1]) {
    ctx.save();
    ctx.scale(kant, 1);
    const l = (go ? 189 : 129) * (1 - weg * 0.65);
    const kleur = kant > 0 ? mint : geel;
    vlak(ctx, inkt, 0, -22, l, -18, l - 37, -5, l + 30, 0, l - 26, 6, l - 3, 12, 0, 25);
    vlak(ctx, kleur, 4, -12, l - 19, -12, l - 67, -4, l + 12, 0, l - 66, 3, l - 38, 9, 0, 14);
    vlak(ctx, wit, 0, -6, l - 32, 0, 0, 5);
    ctx.restore();
  }
  if (!stil) vonken(ctx, 0, 0, tel, go ? 238 : 135);
  titel(ctx, woord, 0, 0, maat * (1 + weg * 0.33));
  ctx.restore();
}

export function tekenVersus(ctx, spel, tijd) {
  if (tijd < 0 || tijd >= intro.start + intro.go) return;
  if (tijd < intro.duel) duel(ctx, spel.baas.type, tijd, spel.minderBeweging);
  else aftellen(ctx, tijd, spel.minderBeweging, spel.baas.startOnder);
}
