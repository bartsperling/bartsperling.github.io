import { positieAuto } from '../spelregels/auto.js';
import { tegelsVoor } from './aansluiten.js';
import { doorgang as d } from '../data/verdiepingen.js';
import { tegel, vloer } from '../data/instellingen.js';
import { aanzicht } from './asperge.js';
import { tekenSpeler } from './frietchinees.js';
import { sprite } from './plaatjes.js';
import { zitPose } from './tako.js';

const inkt = '#1a1014';
const rond = Math.round;
const deel = t => Math.max(0, Math.min(1, t));

function vlak(c, x, y, b, h, kleur) {
  c.fillStyle = kleur;
  c.fillRect(rond(x), rond(y), b, h);
}

function bol(c, x, y, r, h, kleur) {
  for (let j = -h; j <= h; j++) {
    const b = rond(r * Math.sqrt(1 - (j / (h + 0.3)) ** 2));
    vlak(c, x - b, y + j, 2 * b + 1, 1, kleur);
  }
}

// Het gat hoort bij het decor. De muur zelf blijft de grens van de kamer.
function breuk(c, g, t, klok) {
  c.save();
  c.translate(g.x, g.y);
  c.rotate(Math.atan2(g.dx, -g.dy));
  const rand = d.auto.gat / 2;
  for (let i = 0; i < tegel; i += 4) {
    const b = rand - [1, 5, 2, 0, 3, 5, 2, 6][i / 4];
    vlak(c, -b, i - tegel, 2 * b, 4, '#0f0b18');
    for (const k of [-1, 1]) {
      const x = k * b;
      vlak(c, x - 5, i - tegel, 10, 4, inkt);
      vlak(c, x - 3 + k * 2, i - tegel, 6, 3, i % 8 ? '#8a5a3a' : '#5e3a2c');
      vlak(c, x - 3 + k * 2, i - tegel, 4, 1, '#e0bd86');
    }
  }
  for (let i = 0; i < d.auto.brokken; i++) {
    const p = deel(t / (d.auto.puin - i % 8 * 4));
    const worp = (i * i * 17 + 5 * i + 11) % 83 / 83;
    const x = (i * 41 % 63 - 31) * (1 + p * (0.8 + worp * 1.65)), y = -8 + p * (10 + 87 * worp ** 2);
    const b = 3 + i * 19 % 9;
    const z = (17 + i % 6 * 6) * Math.abs(Math.sin(p * 2 * Math.PI)) * (1 - p);
    c.globalAlpha = 1 - 0.6 * p;
    vlak(c, x, y, b, 3, '#1a101483');
    c.save();
    c.translate(rond(x), rond(y - z));
    c.rotate(i + p * 6);
    vlak(c, -2, -2, b, b - 1, inkt);
    vlak(c, -1, -2, b - 2, b - 3, i % 2 ? '#3b7a8c' : '#8a5a3a');
    vlak(c, -1, -2, b - 2, 1, '#e0bd86');
    c.restore();
  }
  for (let i = 0; i < 13; i++) {
    const u = (klok + i * 17) % 69 / 69;
    const r = 4 + rond(8 * u + 7 * (1 - deel(t / d.auto.puin)));
    c.globalAlpha = (1 - u) * 0.48;
    bol(c, i * 11 % 47 - 23 + Math.sin(u * 6) * 3, 3 - u * 22, r, rond(r * 0.8), '#b9a499');
  }
  c.restore();
}

export function tekenGaten(c, spel, wissel) {
  const a = spel.auto, klok = spel.minderBeweging ? 0 : spel.lichtTijd ?? a.tijd;
  remspoor(c, a, a.tijd, false);
  if (a.aankomst && a.tijd > d.aankomen) remspoor(c, a, a.tijd, false, true);
  if (wissel?.soort === 'uitrijden') remspoor(c, a, wissel.tijd, true);
  breuk(c, a.inrit, spel.minderBeweging ? d.auto.puin : a.tijd, klok);
  if (wissel?.soort === 'uitrijden' && wissel.tijd >= d.vertrekken) {
    breuk(c, a.uitrit, wissel.tijd - d.vertrekken, klok);
  }
}

const scherven = new WeakMap();
function stukken(o) {
  if (scherven.has(o)) return scherven.get(o);
  const beeld = tegelsVoor([o])[0];
  if (!beeld) return [];
  const delen = [];
  // Snijd de deur in één stuk los. Versplinter de rest van het echte meubel.
  const deur = o.naam === 'Koelkast';
  const rij = (y, h, start, einde) => {
    for (let x = start; x < einde; x += 8) delen.push({ beeld, x, y, b: Math.min(8, einde - x), h });
  };
  if (deur) delen.push({ beeld, x: 4, y: 17, b: 24, h: 22 });
  for (let y = 0; y < beeld.height;) {
    const h = Math.min(7, beeld.height - y, deur && y < 17 ? 17 - y : deur && y < 39 ? 39 - y : 7);
    if (deur && y >= 17 && y < 39) {
      rij(y, h, 0, 4);
      rij(y, h, 28, 32);
    } else rij(y, h, 0, 32);
    y += h;
  }
  scherven.set(o, delen);
  return delen;
}

export function tekenScherven(c, o, leeftijd, richting) {
  const tijd = leeftijd / d.auto.scherven;
  if (tijd >= 1) return;
  for (const [i, stuk] of stukken(o).entries()) {
    const { beeld, x, y, b, h } = stuk;
    const p = deel(tijd * (1 + i % 5 * 0.17));
    const hoek = richting + (i ? i * 2.4 : 0.82);
    const r = (i ? 25 + i * 37 % 66 : 83) * (1 - (1 - p) ** 2);
    const px = rond(o.x + x + b / 2 - 16 + Math.cos(hoek) * r);
    const py = rond(o.y + (16 - beeld.height + y + h / 2) * (1 - p) + Math.sin(hoek) * r * 0.7);
    const sprong = (i ? 32 + i % 4 * 13 : 79) * Math.abs(Math.sin(1.75 * Math.PI * p)) * (1 - p);
    c.save();
    c.globalAlpha = Math.min(1, (1 - p) * 4);
    vlak(c, px - b / 2, py, b, 3, '#100d1873');
    c.translate(px, py - rond(sprong));
    c.rotate(p * (i % 2 ? -1 : 1) * (5 + i % 6));
    c.drawImage(beeld, x, y, b, h, -rond(b / 2), -rond(h / 2), b, h);
    c.restore();
  }
}

export function wielpunt(pos, kant, as = -32) {
  const c = Math.cos(pos.hoek), s = Math.sin(pos.hoek);
  return { x: pos.x + as * c - kant * 15 * s, y: pos.y + 7 + (as * s + kant * 15 * c) * d.auto.verkorting };
}

function remspoor(c, a, tijd, weg, terug = false) {
  const begin = terug ? d.aankomen : weg ? d.instappen : 4;
  const einde = terug ? d.aankomen + d.terugrijden : weg ? d.vertrekken : d.inrit;
  c.save();
  if (terug) {
    c.beginPath();
    c.rect(vloer.x, vloer.y, vloer.breedte, vloer.hoogte);
    c.clip();
  }
  c.strokeStyle = '#100d1899';
  c.lineWidth = 4;
  c.lineJoin = 'round';
  for (const kant of [-1, 1]) {
    c.beginPath();
    for (let t = begin; t <= Math.min(tijd, einde); t++) {
      const p = wielpunt(positieAuto(a, t, weg), kant);
      c.lineTo(rond(p.x), rond(p.y));
    }
    c.stroke();
  }
  c.restore();
}

function reiziger(c, spel, wissel, pos, achter) {
  const weg = wissel.soort === 'uitrijden', t = wissel.tijd;
  const stoel = achter ? -12 : 14;
  const begin = achter ? (weg && spel.tako || { x: spel.speler.x - d.auto.naast, y: spel.speler.y }) : spel.speler;
  const zit = wissel.soort === 'gang' ? 1 : weg ? deel((t - (achter ? 9 : 0)) / (d.instappen - 9))
    : 1 - deel((t - d.inrit - (achter ? 12 : 0)) / (d.aankomen - d.inrit - 12));
  const x = pos.x + stoel * Math.cos(pos.hoek), y = pos.y - 7 + stoel * Math.sin(pos.hoek) * d.auto.verkorting;
  const sprong = spel.minderBeweging ? 0 : Math.sin(zit * Math.PI) * 29;
  c.save();
  c.translate(rond(begin.x + (x - begin.x) * zit), rond(begin.y + (y - begin.y) * zit - sprong));
  const schaal = 1 - zit * 0.19;
  c.scale(schaal, schaal);
  if (zit > 0.8) {
    c.beginPath();
    c.rect(-30, -60, 60, 60 + rond((1 - zit) * 50));
    c.clip();
  }
  const links = Math.cos(pos.hoek) < 0;
  if (achter) {
    const { vel, vak } = zitPose(wissel.passagier, t, links);
    if (links) c.scale(-1, 1);
    sprite(c, vel, vak, 0, 5);
  } else {
    const hoek = wissel.soort === 'gang' && Math.abs(pos.hoek) >= Math.PI / 24
      ? (pos.hoek > 0 ? 1 : 3)
      : zit < 0.35 ? 0 : (rond(2 - pos.hoek * 4 / Math.PI) + 8) % 8;
    tekenSpeler(c, spel.speler, { naam: 'draai', beeld: hoek, hoek });
  }
  c.restore();
}

export function tekenAuto(c, spel, wissel) {
  const a = spel.auto, weg = wissel?.soort === 'uitrijden', aan = wissel?.soort === 'aankomen';
  const t = weg ? wissel.tijd : a.tijd;
  const klok = spel.minderBeweging ? 0 : (spel.lichtTijd ?? a.tijd);
  const pos = positieAuto(a, t, weg);
  c.save();
  c.beginPath();
  c.rect(vloer.x - tegel, vloer.y - tegel, vloer.breedte + 2 * tegel, vloer.hoogte + 2 * tegel);
  c.clip();
  tekenWagen(c, pos, klok, !spel.minderBeweging, true, a.schade);
  c.restore();
  if (!spel.minderBeweging) for (const v of a.vernield) tekenScherven(c, v.meubel, a.tijd - v.begin, v.richting);
  if (weg || aan) tekenInzittenden(c, spel, wissel, pos);
}

export function tekenWagen(c, pos, klok, motor, schaduw = true, schade = 0) {
  const { x, y, hoek } = pos;
  c.save();
  c.translate(x, y + 6);
  c.scale(1, d.auto.verkorting);
  c.rotate(hoek);
  if (schaduw) bol(c, 0, 0, 53, 17, '#100d1899');
  c.restore();
  if (motor) {
    c.save();
    for (let i = 0; i < 6; i++) {
      const f = (klok + i * 9) % 51 / 51, r = 2 + rond(f * 4);
      const uitlaat = wielpunt(pos, i % 2 ? 0.5 : -0.5, -56 - f * 23);
      c.globalAlpha = 1 - f;
      if (schade >= 2) {
        const rook = wielpunt(pos, 0, -38 - f * 33);
        bol(c, rook.x, rook.y - 23 - f * 33, r + 4, r + 4, '#1a1014');
        bol(c, rook.x, rook.y - 25 - f * 33, r + 2, r + 1, '#5e3a2c');
      } else {
        bol(c, uitlaat.x, uitlaat.y - 13 - f * 17, r, r, '#e0bd86');
        bol(c, uitlaat.x, uitlaat.y - 14 - f * 17, r - 1, r - 1, '#fffaf0');
      }
    }
    c.restore();
  }
  c.drawImage(aanzicht(hoek, motor ? Math.floor(klok / 4) % 3 : 0, schade), rond(x) - 64, rond(y) - 64);
}

export function tekenInzittenden(c, spel, wissel, pos) {
  const eerst = Math.sin(pos.hoek) > 0;
  if (wissel.passagier && eerst) reiziger(c, spel, wissel, pos, true);
  reiziger(c, spel, wissel, pos, false);
  if (wissel.passagier && !eerst) reiziger(c, spel, wissel, pos, true);
}
