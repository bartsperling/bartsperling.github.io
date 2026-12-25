import { items, perNummer, saustinten, tuning } from '../data/itemregels.js';
import { fles, scherm, stappenPerSeconde, vloer } from '../data/instellingen.js';
import { tuitVan } from '../spelregels/knijpfles.js';
import { schrijf } from './letters.js';
import { glinstering, icoon, schaduw } from './vondsten.js';
import ontwerp from '../data/pixelart.json' with { type: 'json' };
import { sprite } from './plaatjes.js';

const iconen = new Map();
for (const [vel, { nummers }] of Object.entries(ontwerp.itemvellen)) {
  nummers?.forEach((nr, vak) => iconen.set(nr, { vel, vak }));
}

const inkt = '#191420', room = '#fff0cd', goud = '#ffcb47', groen = '#91f5b2';
const vlak = (ctx, x, y, b, h, kleur) => {
  ctx.fillStyle = kleur;
  ctx.fillRect(x, y, b, h);
};

// Zelfde flesvorm bij de vondst, op het menu en in de proefbalk.
const flesiconen = new Map();
function flesicoon(nr) {
  if (flesiconen.has(nr)) return flesiconen.get(nr);
  const vel = document.createElement('canvas');
  vel.width = vel.height = 32;
  const c = vel.getContext('2d');
  if (!sprite(c, 'items-a', iconen.get(2).vak, 16, 32, 32)) return;
  const beeld = c.getImageData(0, 0, 32, 32);
  const p = beeld.data;
  const tinten = perNummer.get(nr).fles;
  for (let i = 0; i < p.length; i += 4) {
    const k = (p[i] << 16) | (p[i + 1] << 8) | p[i + 2];
    if (k !== 0xe8361c && k !== 0x9e1b23) continue;
    const y = Math.floor(i / 128);
    const band = nr === 8 ? (y < 18 ? 0 : y < 24 ? 4 : 6) : 0;
    const verf = parseInt(ontwerp.palet[tinten[band + Number(k === 0x9e1b23)]], 16);
    p.set([verf >> 16, verf >> 8 & 255, verf & 255], i);
  }
  c.putImageData(beeld, 0, 0);
  flesiconen.set(nr, vel);
  return vel;
}

export function itemBeeld(ctx, nr, x, voet, maat = 24) {
  const fles = [4, 7, 8].includes(nr) && flesicoon(nr);
  if (fles) return ctx.drawImage(fles, Math.round(x - maat / 2), Math.round(voet - maat), maat, maat);
  const icoon = iconen.get(nr);
  if (icoon && sprite(ctx, icoon.vel, icoon.vak, x, voet, maat)) return;
  const item = perNummer.get(nr);
  vlak(ctx, x - maat / 2, voet - maat, maat, maat, inkt);
  vlak(ctx, x - maat / 2 + 1, voet - maat + 1, maat - 2, maat - 3, item.kleur);
  schrijf(ctx, item.naam[0], x, voet - maat / 2 - 4, 1, inkt);
}

export function uitleg(item) {
  return item.effect.toUpperCase().replaceAll('×', 'X').replaceAll('−', '-').replaceAll(':', ' -');
}

export function tekenItemMenu(ctx, spel, trillen, run) {
  const p = spel.speler;
  const keuze = spel.itemKeuze ?? 0;
  const i = items[keuze];
  const aan = nr => p.items.some(j => j.nr === nr);
  const x = scherm.breedte / 2 - 268, y = scherm.hoogte / 2 - 157;
  vlak(ctx, 0, 0, scherm.breedte, scherm.hoogte, '#100b1ad9');
  ctx.translate(x, y);
  vlak(ctx, 0, 0, 536, 314, '#a84a34');
  vlak(ctx, 2, 2, 532, 307, goud);
  vlak(ctx, 4, 4, 528, 303, inkt);
  schrijf(ctx, 'ITEMS', 55, 17, 2, goud);
  schrijf(ctx, p.items.length + ' AAN', 140, 21, 1, groen);
  schrijf(ctx, run ? 'SEED ' + run.seed : 'KAMER ' + spel.nummer, 251, 21, 1, room);
  schrijf(ctx, 'V  TRILLING ' + (trillen ? 'AAN' : 'UIT'), 443, 21, 1, room);
  for (const [k, item] of items.entries()) {
    const cx = 46 + k % 6 * 49, cy = 63 + Math.floor(k / 6) * 40;
    const gekozen = k === keuze, actief = aan(item.nr);
    vlak(ctx, cx - 23, cy - 19, 46, 38, gekozen ? goud : actief ? groen : '#524057');
    vlak(ctx, cx - 21, cy - 17, 42, 34, actief ? '#244644' : gekozen ? '#734033' : '#2b2132');
    itemBeeld(ctx, item.nr, cx - 6, cy + 15, 30);
    const cijfer = String(item.nr);
    vlak(ctx, cx + 20 - cijfer.length * 6, cy - 16, cijfer.length * 6 + 1, 10, inkt);
    schrijf(ctx, cijfer, cx + 21 - cijfer.length * 3, cy - 14, 1, gekozen ? goud : room);
    if (actief) schrijf(ctx, '+', cx + 15, cy + 6, 1, groen);
  }
  vlak(ctx, 326, 44, 190, 195, '#2b2132');
  schrijf(ctx, 'STATS', 374, 57, 2, room);
  if (p.bon) icoon(ctx, p.bon, 452, 77, 28);
  if (p.sieraad) icoon(ctx, p.sieraad, 489, 77, 28);
  const stats = [['SCHADE', 'schade'], ['SCHOTEN / SEC', 'vuur'], ['SNELHEID', 'snelheid'],
    ['BEREIK', 'bereik'], ['SCHOTSNELHEID', 'schotsnelheid'], ['GELUK', 'geluk']];
  for (const [n, [label, sleutel]] of stats.entries()) {
    schrijf(ctx, label, 339 + label.length * 3, 88 + n * 24, 1, room);
    schrijf(ctx, p.stats[sleutel].toFixed(2).replace('.', ','), 472, 84 + n * 24, 2, goud);
  }
  schrijf(ctx, i.naam.toUpperCase(), 190, 248, i.naam.length > 27 ? 1 : 2, i.kleur);
  schrijf(ctx, i.soort.toUpperCase() + (i.lading ? ' / ' + i.lading : '') + (aan(i.nr) ? '   AAN' : '   UIT'),
    451, 251, 1, aan(i.nr) ? groen : room);
  schrijf(ctx, uitleg(i), 268, 271, 1, room);
  schrijf(ctx, '← ↑ ↓ →  KIEZEN      ENTER  AAN / UIT      T OF ESC  VERDER', 268, 290, 1, goud);
}

// Ritme, spronghoogte en kanteling zoals bij de losse vondsten.
// Zwaardere spullen veren kort op. De rest wiegt in zijn eigen tempo.
const beweging = {
  1: [88, 3, 0.1], 2: [80, 4, 0.12], 3: [64, 4, 0.18], 4: [96, 3, 0.08],
  7: [94, 3, 0.09], 8: [104, 3, 0.08], 14: [100, 3, 0.07], 16: [78, 4, 0.15],
  17: [68, 4, 0.23], 20: [80, 5, 0.2], 25: [91, 4, 0.16], 26: [89, 4, 0.2],
  29: [66, 5, 0.22], 30: [113, 2, 0.04], 36: [62, 5, 0.28], 45: [96, 4, 0.1],
  46: [76, 4, 0.17], 56: [73, 4, 0.22], 63: [92, 4, 0.17], 72: [68, 5, 0.2],
  87: [90, 3, 0.14], 89: [79, 4, 0.17], 90: [58, 4, 0.16], 98: [83, 4, 0.22],
  109: [74, 3, 0.09], 115: [72, 4, 0.17], 116: [77, 4, 0.15], 118: [66, 4, 0.21],
  120: [84, 5, 0.19], 122: [95, 4, 0.08],
};

export function tekenItem(ctx, nr, x, y, tijd, rustig, maat = 28) {
  const [duur, sprong, hoek] = beweging[nr] ?? [80, 3, 0.1];
  const fase = (tijd + nr * 7) % duur / duur;
  const golf = Math.sin(fase * Math.PI * 2);
  const veer = [14, 30, 36, 90, 120].includes(nr);
  const wieg = veer ? Math.max(0, -golf) : golf;
  const op = rustig ? 0 : Math.round(sprong * (veer ? wieg : (1 + golf) / 2));
  schaduw(ctx, x, y, maat * 0.35, op);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y - op - maat / 2));
  if (!rustig) ctx.rotate(hoek * wieg);
  if (!rustig && nr === 109) {
    const vak = [0, 1, 3, 1, 0, 2, 3, 1][Math.floor(fase * 8)];
    sprite(ctx, 'tako-rust', vak, 0, maat * 0.31, maat);
  } else itemBeeld(ctx, nr, 0, maat / 2, maat);
  if (!rustig && fase < 0.27) glinstering(ctx, maat * 0.27, -maat * 0.29, fase / 0.27);
  ctx.restore();
}

export function tekenBladen(ctx, spel) {
  for (const { x, y, nr, los } of spel.bladen ?? []) {
    if (!los) {
      schaduw(ctx, x, y + 6, 17);
      sprite(ctx, 'items-b', 14, x, y + 17, 38);
      if (spel.soort === 'schat') sprite(ctx, 'items-b', 15, x - 21, y + 13, 16);
    }
    tekenItem(ctx, nr, x, y + (los ? 5 : 0), spel.lichtTijd ?? 0, spel.minderBeweging);
  }
}

export function tekenItemStatus(ctx, spel) {
  const { speler: p } = spel;
  if (p.actief) {
    const { nr, lading } = p.actief;
    const totaal = perNummer.get(nr).lading;
    itemBeeld(ctx, nr, 20, 29, 22);
    for (let k = 0; k < totaal; k++) vlak(ctx, 35, 28 - (k + 1) * 24 / totaal, 10, 24 / totaal - 1, k < lading ? groen : '#694e60');
    schrijf(ctx, 'SPATIE', 29, 31, 1, room);
  }
  if (spel.magnetron || spel.ping) schrijf(ctx, spel.ping ? 'PING!' : String(Math.ceil(spel.magnetron / stappenPerSeconde)),
    scherm.breedte / 2, 48, 3, goud);
}


// Ronde pixelstempels in het palet van de fles. Eerst alle donkere randen
// en dan de vulling, zodat de klodders ook in een bocht één stroom vormen.
const stempels = new Map();
function klodder(ctx, x, y, r, kleur) {
  const sleutel = kleur + '/' + r;
  if (!stempels.has(sleutel)) {
    const vel = document.createElement('canvas');
    vel.width = vel.height = 2 * r + 1;
    const c = vel.getContext('2d');
    c.fillStyle = kleur;
    for (let j = -r; j <= r; j++) {
      const b = Math.floor(Math.sqrt((r + 0.3) ** 2 - j * j));
      c.fillRect(r - b, r + j, 2 * b + 1, 1);
    }
    stempels.set(sleutel, vel);
  }
  ctx.drawImage(stempels.get(sleutel), Math.round(x) - r, Math.round(y) - r);
}

function sausstraal(ctx, punten, breedte, tijd, kleuren, fase) {
  const [basis, glans, rand] = kleuren;
  const delen = [], spetters = [];
  let afstand = 0;
  for (let i = 1; i < punten.length; i++) {
    const a = punten[i - 1], b = punten[i];
    const dx = b.x - a.x, dy = b.y - a.y;
    const lengte = Math.hypot(dx, dy);
    if (!lengte) continue;
    const nx = -dy / lengte, ny = dx / lengte;
    const stappen = Math.ceil(lengte / 3);
    for (let j = 0; j < stappen; j++) {
      const d = afstand + j * lengte / stappen;
      const stroom = d - tijd * 4 + fase;
      const k = Math.min(1, d / 16);
      const golf = Math.sin(stroom * 0.17) + 0.54 * Math.sin(stroom * 0.39);
      const zij = k * (1.45 * Math.sin(stroom * 0.105) + 0.55 * golf);
      const x = a.x + dx * j / stappen + nx * zij;
      const y = a.y + dy * j / stappen + ny * zij;
      const r = Math.max(1, Math.round(breedte * k * (0.92 + 0.18 * golf)));
      const licht = Math.sin(stroom * 0.19) + Math.cos(stroom * 0.38 + 2.4);
      delen.push({ x, y, r, licht });
      if (d < 21 || j || i % 5) continue;
      const kant = i % 2 ? -1 : 1;
      const f = ((tijd + i * 7) % 12) / 12;
      const los = kant * (r - 1 + 8 * f);
      const straal = Math.max(1, Math.round((0.42 - 0.3 * f) * breedte));
      spetters.push({ x: x + nx * los + dx * f, y: y + ny * los + dy * f + 6 * f * f, r: straal });
    }
    afstand += lengte;
  }
  for (const { x, y, r } of delen) klodder(ctx, x, y, r, rand);
  for (const { x, y, r } of spetters) klodder(ctx, x, y, r, rand);
  for (const { x, y, r } of delen) klodder(ctx, x, y - 1, Math.max(0, r - 2), basis);
  for (const { x, y, r, licht } of delen) {
    if (r < 4 || licht < 0.36) continue;
    klodder(ctx, x - r * 0.31, y - r * 0.44, Math.round(licht * r * 0.12), glans);
    if (licht > 1.65) vlak(ctx, Math.round(x) + 2, Math.round(y) - 1, 2, 1, room);
  }
  for (const { x, y, r } of spetters) {
    klodder(ctx, x, y, r - 1, basis);
    if (r >= 2) vlak(ctx, Math.round(x) - 1, Math.round(y) - 1, 2, 1, glans);
  }
}

function borrelrand(ctx, eind, voor, breedte, tijd, kleuren) {
  ctx.save();
  ctx.translate(eind.x, eind.y);
  ctx.rotate(Math.atan2(eind.y - voor.y, eind.x - voor.x));
  for (let i = -2; i <= 2; i++) {
    const fase = (tijd + (i + 2) * 5) % 9 / 9;
    const r = Math.max(1, Math.round(breedte * (0.25 + 0.19 * Math.sin(fase * Math.PI))));
    const y = Math.round(i * breedte * 0.36);
    const x = Math.round(fase * 2) - 1;
    for (const [straal, kleur] of [[r, kleuren[2]], [r - 1, kleuren[0]]]) {
      ctx.beginPath();
      ctx.arc(x, y, straal, 0, Math.PI * 2);
      ctx.fillStyle = kleur;
      ctx.fill();
    }
    vlak(ctx, x, y - 1, 1, 1, kleuren[1]);
  }
  ctx.restore();
}

export function tekenItemAanvallen(ctx, spel) {
  const p = spel.speler;
  if (spel.trapAanval) {
    const { x, y, duur } = spel.trapAanval;
    ctx.save();
    ctx.globalAlpha = duur / tuning.kick.duur;
    ctx.beginPath();
    ctx.arc(x, y, tuning.kick.straal, 0, 2 * Math.PI);
    ctx.fillStyle = '#ff68255e';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fff396';
    ctx.stroke();
    ctx.restore();
  }
  if (p.laden) {
    vlak(ctx, p.x - 15, p.y - 47, 30, 5, inkt);
    vlak(ctx, p.x - 14, p.y - 46, 28 * p.laden / tuning.straal.laden, 3, '#ff6437');
    if (!p.spuit && ontwerp.tuit[spel.pose?.naam]) {
      const hoek = spel.pose.hoek * Math.PI / 4;
      const tuit = tuitVan(spel.pose, p, { x: Math.sin(hoek), y: Math.cos(hoek) });
      const r = Math.floor(p.laden / tuning.straal.laden * 3);
      vlak(ctx, tuit.x - r, tuit.y - r, 2 * r + 1, 2 * r + 1, '#e8361c');
      vlak(ctx, tuit.x, tuit.y, 1, 1, '#fff3a5');
    }
  }
  for (const d of spel.slagen ?? []) {
    if (d.wapen === 'spatel' || !d.punten.length) continue;
    const grens = spel.obstakels.gebied ?? vloer;
    const onder = grens.y + grens.hoogte;
    // De baan wordt op de vloer berekend, het beeld hangt op tuithoogte.
    // Laat bij de onderste plint die hoogte wegvallen, ook bij een stuiter.
    const punten = d.punten.map((p, i) => i && p.y === onder ? { x: p.x, y: onder + fles.hoogte } : p);
    if (punten.length === 1 && d.vy > 0 && punten[0].y >= onder && punten[0].y < onder + fles.hoogte) {
      punten.push({ x: punten[0].x, y: onder + fles.hoogte });
    }
    if (punten.length < 2) continue;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (d.duur + 1 - d.leeftijd) / 5);
    const tijd = spel.minderBeweging ? 0 : d.leeftijd;
    const breedte = d.straal * Math.min(1, (d.duur + 2 - d.leeftijd) / 6);
    const kleuren = saustinten[d.saus] ?? ['#e8361c', '#ffbc68', '#9e1b23'];
    ctx.translate(0, -fles.hoogte);
    sausstraal(ctx, punten, breedte, tijd, kleuren, d.richting * 33);
    borrelrand(ctx, punten.at(-1), punten.at(-2), breedte, tijd, kleuren);
    ctx.restore();
  }
}

export function tekenKetchup(ctx, spel) {
  if (!spel.ketchup?.length) return;
  // Alleen voor het beeld samenvoegen. Iedere plas behoudt zijn eigen
  // schade en levensduur, ook bij drie bijna identieke inslagen.
  const getekend = [];
  for (const k of spel.ketchup ?? []) {
    if (getekend.some(p => (p.x - k.x) ** 2 + (p.y - k.y) ** 2 < k.straal ** 2)) continue;
    getekend.push(k);
    ctx.save();
    ctx.globalAlpha *= Math.min(0.7, k.duur / 18);
    ctx.translate(Math.round(k.x), Math.round(k.y));
    ctx.scale(Math.round(k.x + k.y) % 2 ? -1 : 1, 0.67);
    const maat = k.straal * 3;
    sprite(ctx, 'sauslaagjes', 4, -2, maat * 0.47, maat);
    ctx.restore();
  }
}
