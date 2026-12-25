import { gangstrook } from './kamer.js';
import { lantaarn, lampstand, tekenLamp, vlamstand } from './lantaarns.js';
import { autorit as r, doorgang } from '../data/verdiepingen.js';
import { stappenPerSeconde } from '../data/instellingen.js';
import { waren } from '../data/economie.js';
import { positieRit, wegvak } from '../spelregels/rit.js';
import { tekenPech } from './pech.js';
import { schrijf } from './letters.js';
import { plaatje } from './plaatjes.js';
import { tegelsVoor } from './aansluiten.js';
import { gloed } from './winkeldecor.js';
import { icoon } from './vondsten.js';
import { tekenScherven, tekenWagen, tekenInzittenden, wielpunt } from './auto.js';

const inkt = '#100d18', room = '#fff0cd', goud = '#ffcb47', groen = '#9fd14b';
const rond = Math.round;
const meubels = new Map();

function vak(c, x, y, b, h, kleur) {
  c.fillStyle = kleur;
  c.fillRect(rond(x), rond(y), b, h);
}

const stroken = new WeakMap();

function tunnel(c, rit, t, stil, licht) {
  const weg = rit.weg;
  vak(c, 0, 0, 640, 360, '#191420');
  if (!stroken.has(rit)) stroken.set(rit, gangstrook(rit.delen));
  c.drawImage(stroken.get(rit), weg, 0, 640, 360, 0, 0, 640, 360);
  c.save();
  c.beginPath();
  for (const d of rit.delen) {
    if (d.eind < weg - 32 || d.x > weg + 672) continue;
    c.rect(d.x - weg - 32, d.boven - 32, d.eind - d.x + 64, d.onder - d.boven + 64);
  }
  c.clip();
  if (!stil) for (let i = 0; i < 13; i++) {
    const x = 660 - (t * (14 + i % 5) + i * 141) % 710;
    const d = wegvak(rit, x + weg);
    vak(c, x, (i % 2 ? d.boven : d.onder - 15) + i * 7 % 14, 14 + i % 4 * 13, 1, '#fffaf045');
  }
  const lampen = [];
  if (!licht || !plaatje('lantaarn')) return lampen;
  for (const kant of [0, 1]) {
    const begin = Math.floor(weg / r.lampafstand) - 1;
    for (let i = begin; i <= begin + 5; i++) {
      const x = (i + kant * 0.5) * r.lampafstand - weg;
      if (x < -155 || x > 795) continue;
      const d = wegvak(rit, x + weg);
      if (Math.min(x + weg - d.x, d.eind - x - weg) < 38) continue;
      const y = kant ? d.onder + 14 : d.boven - 9;
      const lamp = { ...lantaarn([kant ? 'onder' : 'boven', i]), x, y };
      const stand = lampstand(lamp, t, !stil);
      tekenLamp(c, lamp, stand, vlamstand(lamp, t, !stil));
      lampen.push(stand);
      gloed(c, stand.x, y, 150, 0.27);
    }
  }
  return lampen;
}

function lichtOpWeg(c, lampen, t, stil) {
  if (!lampen.length) return;
  c.save();
  vak(c, 0, 0, 640, 360, '#100d1836');
  for (const { x, y } of lampen) {
    const sterkte = stil ? 1 : 0.96 + 0.04 * Math.sin(t / 4);
    gloed(c, x, y, 127, 0.23 * sterkte);
    gloed(c, x, y, 38, 0.54 * sterkte);
    gloed(c, x, y, 10, 0.82 * sterkte, '#fff0cd');
  }
  c.restore();
}

function bandensporen(c, rit, weg) {
  for (const [i, kant] of [-1, 1].entries()) {
    let vorig;
    for (const [j, pos] of rit.sporen.entries()) {
      const p = wielpunt(pos, kant);
      if (vorig && !pos.los) {
        const verf = pos.tinten[i];
        c.beginPath();
        c.moveTo(vorig.x - weg, vorig.y);
        c.lineTo(p.x - weg, p.y);
        c.lineWidth = verf ? 7 : 4;
        c.strokeStyle = verf ? verf[0] : '#100d18a3';
        c.stroke();
        if (verf) {
          c.lineWidth = j % 3 ? 5 : 2;
          c.strokeStyle = verf[1];
          c.stroke();
          vak(c, p.x - weg, p.y + kant * (3 + j % 6), 3, 2, verf[j % 3]);
        }
      }
      vorig = pos.los ? null : p;
    }
  }
}

// Schillen, vruchtvlees, zaden en spetters. De afdruk blijft op de vloer
// terwijl de grotere stukken met de klap mee omhoog vliegen.
function pulp(c, o, x, t, voor, stil, rit) {
  const { boven, onder } = wegvak(rit, o.x);
  const bron = plaatje(o.naam);
  const [rand, sap, pit] = o.pulp;
  const f = Math.min(1, t / 24);
  if (!voor) {
    for (let i = 0; i < 70; i++) {
      const hoek = i * 2.4, r = (8 + i * 11 % 39) * Math.min(1, (t + 1) / 5);
      const px = x + Math.cos(hoek) * r * 1.6, py = o.y + Math.sin(hoek) * r * 0.52;
      const b = 4 + i % 6;
      vak(c, px - b, py, 2 * b, 4, rand);
      vak(c, px - b + 1, py, 2 * b - 2, 2, sap);
      if (i % 3 === 0) vak(c, px, py, 2, 1, pit);
    }
    if (bron) c.drawImage(bron, x - 24, o.y - 5, 48, 12);
    return;
  }
  // Klodders glijden langs de wand omlaag. De banden sleuren draden pulp mee.
  if (Math.min(o.y - boven, onder - o.y) < 49) {
    const wand = o.y < r.midden ? boven - 14 : onder + 10;
    for (let i = 0; i < 9; i++) {
      const px = x + (i * 17 % 45) - 22, py = wand + i * 7 % 9 - 5;
      const h = 2 + rond((i % 4 + 1) * 3 * f);
      vak(c, px, py, i % 4 + 2, h, rand);
      vak(c, px, py, 1, h - 1, sap);
      vak(c, px - 1, py + h, 3, 2, sap);
    }
  }
  if (stil || f >= 1) return;
  for (let j = 0; j < 5; j++) {
    c.beginPath();
    c.moveTo(x, o.y);
    c.quadraticCurveTo(x + 54 * f, o.y - 100 * f, x + (j * 33 - 45) * f, o.y - (60 + j * 8) * 4 * f * (1 - f));
    c.lineWidth = Math.max(1, 4 - 4 * f);
    c.strokeStyle = j % 2 ? sap : rand;
    c.stroke();
  }
  for (let i = 0; i < 51; i++) {
    const deel = Math.min(1, f * (1 + (i % 6) / 7));
    const dx = Math.cos(i * 2.4) * (18 + i * 13 % 61);
    const dy = Math.sin(i * 2.4) * (22 + i * 17 % 45);
    const px = rond(x + dx * deel + 37 * deel);
    const py = rond(o.y + dy * deel - (38 + i * 23 % 45) * 4 * deel * (1 - deel));
    const b = 2 + i % 4;
    if (i % 5 === 0 && bron) {
      c.save();
      c.translate(px, py);
      c.rotate(i + deel * 7);
      c.drawImage(bron, 10 + i % 12, 12 + i % 9, 10, 9, -5, -4, 10, 9);
      c.restore();
    } else {
      vak(c, px, py, b + 2, b, rand);
      vak(c, px + 1, py, b, b - 1, sap);
      vak(c, px + 1, py, 1, 1, pit);
    }
  }
}

function doel(c, o, x, t, stil) {
  const stuit = stil ? 0 : rond(2 * Math.sin(t / 5 + o.y));
  vak(c, x - 14, o.y, 29, 6, '#100d1875');
  if (o.pulp) {
    const vel = plaatje(o.naam);
    if (vel) c.drawImage(vel, x - 21, o.y - 34 + stuit, 42, 42);
  } else {
    if (!meubels.has(o.naam)) meubels.set(o.naam, tegelsVoor([o])[0]);
    const vel = meubels.get(o.naam);
    if (vel) c.drawImage(vel, x - 16, o.y + 10 - vel.height);
  }
}

// De planken lopen in treden omhoog. De lichte stroken wijzen naar de afzet.
function schans(c, x, y, t) {
  const b = r.schans.lengte, h = r.schans.breedte;
  const links = x - b / 2, top = y - h / 2;
  vak(c, links + 4, top + 5, b + 5, h, '#100d18a3');
  for (let i = 0; i < b; i += 4) {
    const op = Math.floor(i / 4);
    vak(c, links + i, top - op, 4, h + op, inkt);
    if (i > 0) vak(c, links + i, top + h - op, 3, op, '#5e3a2c');
    vak(c, links + i, top + 2 - op, 4, h - 4, i % 8 ? '#8a5a3a' : '#5e3a2c');
    for (const rand of [2, h - 7]) {
      vak(c, links + i, top + rand - op, 4, 5, i % 12 ? '#f59b1c' : inkt);
      vak(c, links + i, top + rand - op, 4, 1, i % 12 ? goud : '#3b7a8c');
    }
  }
  for (let i = 0; i < 3; i++) {
    const kleur = Math.floor(t / 5) % 3 === i ? room : goud;
    for (let j = -6; j <= 6; j++) {
      const dx = 4 + 17 * i + 12 - Math.abs(j) * 2;
      const dy = y + j * 2 - Math.floor(dx / 4);
      vak(c, links + dx - 2, dy - 1, 12, 5, inkt);
      vak(c, links + dx, dy, 7, 2, kleur);
    }
  }
  vak(c, x + b / 2 - 4, top - 15, 4, h, inkt);
  vak(c, x + b / 2 - 3, top - 14, 2, h - 2, '#fff0cd');
}

function landingsgolf(c, rit, stil) {
  const l = rit.landing;
  if (!l || stil) return;
  const f = (rit.tijd - l.tijd) / r.schans.golf;
  if (f >= 1) return;
  const x = l.x - rit.weg, y = l.y + 6;
  const straal = r.schans.straal * Math.sqrt(f + 0.06);
  c.save();
  c.globalAlpha = 1 - f;
  gloed(c, x, y, straal, 0.57, goud);
  c.translate(x, y);
  c.scale(1, doorgang.auto.verkorting);
  c.beginPath();
  c.arc(0, 0, straal, 0, 2 * Math.PI);
  c.lineWidth = 2 + 5 * (1 - f);
  c.strokeStyle = room;
  c.stroke();
  for (let i = 0; i < 41; i++) {
    const hoek = i * 2.4, d = straal * (0.8 + (i % 5) / 10);
    vak(c, Math.cos(hoek) * d, Math.sin(hoek) * d, 4 + i % 7, 3, i % 3 ? goud : room);
  }
  c.restore();
}

function wagen(c, spel, rit, stil) {
  const pos = positieRit(rit), t = rit.tijd;
  c.save();
  if (rit.afzet) {
    const f = (t - rit.afzet) / r.schans.vlucht;
    const hoogte = Math.min(rit.hoogte, pos.y - 78);
    const op = stil ? 6 : Math.max(6, hoogte);
    c.beginPath();
    c.ellipse(pos.x, pos.y + 6, 48 - op / 4, 13 - op / 10, 0, 0, Math.PI * 2);
    c.fillStyle = '#100d18aa';
    c.fill();
    c.translate(pos.x, pos.y - op);
    if (!stil) c.rotate((f - 0.5) * 0.43);
    c.translate(-pos.x, -pos.y);
  }
  tekenWagen(c, pos, t, !stil, !rit.afzet, rit.schade);
  tekenInzittenden(c, spel, rit, pos);
  banden(c, rit, pos, t, stil);
  c.restore();
}

function score(c, rit) {
  const winst = !rit.pech && rit.score >= r.doel;
  const kleur = winst ? groen : goud;
  const tijd = Math.ceil((rit.duur - rit.tijd) / stappenPerSeconde);
  vak(c, 0, 0, 640, 41, inkt);
  schrijf(c, 'ASPERGE 101', 81, 5, 2, rit.pech ? '#ff795d' : groen);
  for (let i = 0; i < r.botsingen; i++) {
    const x = 81 + (i - (r.botsingen - 1) / 2) * 29;
    vak(c, x - 13, 25, 26, 9, i < r.botsingen - rit.schade ? groen : '#813040');
    vak(c, x - 12, 26, 24, 2, i < r.botsingen - rit.schade ? '#d7ec82' : '#461a26');
  }
  schrijf(c, rit.score + ' / ' + r.doel, 307, 7, 2, kleur);
  vak(c, 210, 26, 194, 7, '#503943');
  vak(c, 210, 26, Math.min(194, rond(194 * rit.score / r.doel)), 7, kleur);
  if (rit.pech) schrijf(c, 'PRIJS WEG', 452, 14, 1, '#ff795d');
  else icoon(c, rit.beloning, 433, 36, 32);
  schrijf(c, rit.pech ? 'PECH' : tijd + ' SEC', 570, 13, 2, rit.pech || tijd < 4 ? '#ff795d' : room);
  vak(c, 0, 338, 640, 22, inkt);
  const tip = winst ? 'RIJD UIT VOOR ' + waren[rit.beloning].naam : 'W / S   OF   ↑ / ↓      PAK DE SCHANSEN EN ONTWIJK DE MUREN';
  schrijf(c, rit.pech ? 'DAVID SAUS SNUIVER   -   REPARATIE' : tip, 320, 345, 1, kleur);
  if (rit.wacht) {
    vak(c, 16, 94, 256, 52, inkt);
    schrijf(c, 'W OF S OM TE STARTEN', 144, 102, 2, room);
    schrijf(c, 'SLOOP ' + r.doel / r.punten + ' DOELEN VOOR EEN PRIJS', 144, 128, 1, goud);
  }
}

function muurschade(c, rit, klap) {
  const t = rit.tijd - klap.tijd;
  if (t >= r.brokken) return;
  const x = rit.x + 36, y = klap.y, kant = klap.kant;
  if (t < 4) {
    gloed(c, x, y, 62 - t * 9, 0.9 - t * 0.18, '#ffd23f');
    vak(c, x - 16, y - 2, 33, 5, room);
    vak(c, x - 3, y - 13, 6, 27, room);
  }
  for (let i = 0; i < 19 && t < r.vonken; i++) {
    const px = x - t * (2 + i % 7);
    const py = y - kant * (2 + i % 6 * t / 2);
    vak(c, px, py - i % 3, 3 + i % 5, 2, i % 2 ? goud : room);
  }
  const f = (t + 1) / r.brokken;
  for (let i = 0; i < 10 + klap.schade * 3; i++) {
    const achter = klap.schade === 2 && i % 2;
    const px = x - (achter ? 76 : 0) + f * (Math.cos(i * 2.4) * 76 - (rit.pech ? 25 : 137));
    const py = y - kant * (i * 13 % 75) * f - 4 * f * (1 - f) * (18 + i * 19 % 51);
    const b = 3 + (i * 7 % 8);
    c.save();
    c.translate(rond(px), rond(py));
    c.rotate(i + f * 11);
    vak(c, -2, -2, b + 4, b + 2, inkt);
    vak(c, -1, -1, b + 2, b, achter ? '#3b7a8c' : '#2f5d2a');
    vak(c, 0, -1, b, b - 2, achter ? room : groen);
    vak(c, 1, -1, b - 2, 2, i % 3 ? '#fffaf0' : goud);
    c.restore();
  }
}

export function tekenRit(c, spel, rit, trillen) {
  const t = rit.tijd, weg = rit.weg, stil = spel.minderBeweging;
  c.save();
  if (trillen && !stil && rit.schok) {
    const kracht = Math.ceil(rit.schok / 2);
    c.translate(rit.schok % 2 ? kracht : -kracht, rond(Math.sin(t * 2) * kracht * 0.65));
  }
  const lampen = tunnel(c, rit, t, stil || !!rit.pech, spel.lamplicht !== false);
  const zichtbaar = rit.doelen.filter(o => o.x - weg > -120 && o.x - weg < 675);
  for (const s of rit.schansen) if (s.x - weg > -48 && s.x - weg < 688) {
    schans(c, s.x - weg, s.y, stil ? 0 : t);
  }
  for (const o of zichtbaar) if (o.raak && o.pulp) pulp(c, o, o.x - weg, t - o.raak, false, stil, rit);
  bandensporen(c, rit, weg);
  if (!rit.pech) {
    for (const o of zichtbaar) if (!o.raak) doel(c, o, o.x - weg, t, stil);
    landingsgolf(c, rit, stil);
  }
  for (const o of zichtbaar) {
    if (!o.raak) continue;
    const x = o.x - weg, leeftijd = t - o.raak;
    if (o.pulp) pulp(c, o, x, leeftijd, true, stil, rit);
    else if (!stil) {
      c.save();
      c.translate(-weg + leeftijd * 4, 0);
      tekenScherven(c, o, leeftijd * 1.6, o.landing ? Math.atan2(o.y - rit.landing.y, o.x - rit.landing.x) : -0.5);
      c.restore();
    }
    if (!o.landing && leeftijd < 19) {
      const px = x + leeftijd * 3, py = o.y - 40 - leeftijd;
      schrijf(c, '+' + r.punten, px + 1, py + 1, 1, inkt);
      schrijf(c, '+' + r.punten, px, py, 1, goud);
    }
  }
  if (!rit.pech) wagen(c, spel, rit, stil);
  const l = rit.landing;
  if (l?.punten && t - l.tijd < 29) {
    const x = rit.x + 82, y = Math.max(50, l.y - 45 - (t - l.tijd));
    schrijf(c, '+' + l.punten, x + 1, y + 2, 2, inkt);
    schrijf(c, '+' + l.punten, x, y, 2, goud);
  }
  lichtOpWeg(c, lampen, t, stil);
  c.restore();
  if (rit.pech) tekenPech(c, spel, rit);
  if (!stil) for (const klap of rit.klappen) muurschade(c, rit, klap);
  c.restore();
  score(c, rit);
  const rand = Math.min(t, rit.duur - t);
  if (!rit.wacht && rand < 9) {
    c.save();
    c.globalAlpha = 1 - rand / 9;
    vak(c, 0, 0, 640, 360, inkt);
    c.restore();
  }
}

function banden(c, rit, pos, t, stil) {
  for (const [i, kant] of [-1, 1].entries()) {
    const verf = rit.verf[i];
    if (!verf || verf.tot <= t) continue;
    for (const as of [-32, 30]) {
      const wiel = wielpunt(pos, kant, as);
      for (let j = 0; j < 6; j++) {
        const hoek = j * 1.13 + (stil ? 0 : t * 0.5);
        vak(c, wiel.x + Math.cos(hoek) * 7, wiel.y - 5 + Math.sin(hoek) * 5, 3, 2, verf.kleur[j % 2]);
      }
    }
  }
}
