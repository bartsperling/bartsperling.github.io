import { vloer, stappenPerSeconde } from '../data/instellingen.js';
import { rng } from '../referentie/verdieping.js';
import { binnenVloer } from './obstakels.js';
import { maakPlas } from './plassen.js';

const afstand = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const tussen = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

// Snijd de hoek af met een kwadratische boog. Het hele pad blijft
// binnen de arena, ook bij een speler die strak langs de muur loopt.
function rondAf(pad, bocht) {
  const punten = [];
  let lengte = 0;
  function voeg(p) {
    if (punten.length) {
      const d = afstand(punten.at(-1), p);
      if (d < 0.01) return;
      lengte += d;
    }
    punten.push({ x: p.x, y: p.y, s: lengte });
  }
  voeg(pad[0]);
  for (let i = 1; i < pad.length - 1; i++) {
    const p = pad[i], voor = pad[i - 1], na = pad[i + 1];
    const a = tussen(p, voor, Math.min(0.48, bocht / afstand(p, voor)));
    const b = tussen(p, na, Math.min(0.48, bocht / afstand(p, na)));
    voeg(a);
    const n = Math.ceil((afstand(p, a) + afstand(p, b)) / 4);
    for (let j = 1; j <= n; j++) {
      const t = j / n;
      voeg(tussen(tussen(a, p, t), tussen(p, b, t), t));
    }
  }
  voeg(pad.at(-1));
  return { punten, lengte, s: 0 };
}

// Spel en waarschuwing lezen exact dezelfde boog op afstand in pixels.
// De stapgrootte hangt daardoor niet af van het aantal tussenpunten.
export function opBaan(baan, s) {
  const { punten, lengte } = baan;
  if (s <= 0) return punten[0];
  if (s >= lengte) return punten.at(-1);
  let l = 0, r = punten.length - 1;
  while (r - l > 1) {
    const m = (l + r) >> 1;
    if (punten[m].s < s) l = m;
    else r = m;
  }
  const a = punten[l], b = punten[r];
  return tussen(a, b, (s - a.s) / (b.s - a.s));
}

export function richtingBaan(baan, s = baan.s) {
  const a = opBaan(baan, s - 8), b = opBaan(baan, s + 8);
  return Math.atan2(b.y - a.y, b.x - a.x);
}

export function beginSchuiver(v, spel) {
  const a = v.signaal;
  // De eigen reeks van de baas laat de buit en de volgende kamers ongemoeid.
  if (!v.rit) v.ronde = (v.ronde ?? -1) + 1;
  const kies = rng(spel.seed ^ Math.imul(2 * v.ronde + v.rit + 1, 0x75bcd15));
  const speler = binnenVloer(spel.speler.x, spel.speler.y, v.straal);
  const x = vloer.x + vloer.breedte / 2, y = vloer.y + vloer.hoogte / 2;
  const b = vloer.breedte / 2 - v.straal, h = vloer.hoogte / 2 - v.straal;
  const kant = (v.rit || Math.abs(speler.x - v.x) < b * 0.5)
    ? (v.x < x ? 1 : -1) : Math.sign(speler.x - v.x);
  const teken = kies() < 0.5 ? -1 : 1;
  const pad = [v];
  const punt = (px, py) => pad.push(binnenVloer(px, py, v.straal));
  // Open met de rotonde. Wissel per reeks welke van de andere twee
  // daarna komt, zonder twee gelijke patronen achter elkaar te trekken.
  const n = a.patronen.length;
  const reeks = Math.floor(v.ronde / n);
  const volgorde = rng(spel.seed ^ Math.imul(reeks, 0x45d9f3b))() < 0.5 ? 1 : -1;
  const soort = v.rit ? a.patronen[(n + volgorde * (v.ronde % n)) % n] : 'zigzag';
  if (!v.rit) {
    // De eerste slag slingert om de lijn naar de laatst geziene voeten.
    // Bij heel weinig uitloop neemt hij een aanloop door de kamer.
    const aanloop = afstand(v, speler) < b * 0.62;
    const op = speler.y > y ? -1 : 1;
    const doel = aanloop ? { x: x + kant * b, y: y + op * h * 0.8 } : speler;
    const hoek = Math.atan2(doel.y - v.y, doel.x - v.x);
    const zijde = (v.y - y) * Math.cos(hoek) - (v.x - x) * Math.sin(hoek);
    const links = Math.abs(zijde) > h * 0.55 ? -Math.sign(zijde) : teken;
    for (const [t, z] of [[0.32, links], [0.68, -links]]) {
      const p = tussen(v, doel, t);
      const w = z * a.uitwijk * (0.78 + 0.46 * kies());
      punt(p.x - w * Math.sin(hoek), p.y + w * Math.cos(hoek));
    }
    punt(doel.x, doel.y);
    if (aanloop) {
      punt(doel.x - kant * a.bocht, y - op * h * 0.8);
      punt(speler.x, speler.y);
    }
  } else if (soort === 'rotonde') {
    // Eén omwenteling, met horizontale in- en uitrit. De speler
    // bepaalt naar welke helft de rotonde verschuift.
    const mx = x + (speler.x - x) * 0.27, my = y + (speler.y - y) * 0.19;
    const rx = b * (0.37 + kies() * 0.13), ry = h * (0.63 + kies() * 0.15);
    for (let i = 0; i <= 32; i++) {
      const t = i * Math.PI / 16;
      punt(mx + kant * rx * Math.sin(t), my + teken * ry * Math.cos(t));
    }
    punt(x + kant * b, speler.y);
  } else if (soort === 'kruis') {
    // Twee diagonalen met een haarspeld aan de overkant.
    punt(x - kant * b * 0.67, y + teken * h);
    punt(x + kant * b * 0.89, y - teken * h);
    punt(x + kant * b, y + teken * h * 0.95);
    punt(x - kant * b * 0.9, y - teken * h * (0.5 + 0.5 * kies()));
  } else {
    for (const fractie of [-0.55, -0.06, 0.51, 1]) {
      const op = pad.length % 2 ? teken : -teken;
      punt(x + kant * b * fractie, y + op * h * (0.75 + 0.25 * kies()));
    }
  }
  const baan = rondAf(pad, a.bocht);
  const tempo = spel.baas.woest ? v.spel.versnelling : 1;
  v.baan = { ...baan, soort, vooruit: a.tempo * tempo * a.vooruit / stappenPerSeconde };
  v.doel = pad.at(-1);
  v.koers = richtingBaan(v.baan);
}

export function schuiverStap(v, spel, tempo) {
  const { baan, signaal: a } = v;
  const afzet = 1 + a.trek * Math.sin(v.tijd * 4 * Math.PI / a.slag);
  const stap = a.tempo * tempo / stappenPerSeconde;
  baan.vooruit = stap * a.vooruit;
  baan.s = Math.min(baan.lengte, baan.s + stap * afzet);
  const p = opBaan(baan, baan.s);
  v.x = p.x;
  v.y = p.y;
  v.koers = richtingBaan(baan);
  // Leg de klodders langs de boog, ook als hij in één stap voorbij
  // een spoorpunt schiet. De afdruk wijkt met de afzet mee.
  while ((baan.volgende ?? 0) <= baan.s) {
    const s = baan.volgende ?? 0;
    const plek = opBaan(baan, s);
    const uit = 2 * Math.sin(s / a.spoor);
    spel.plassen.push(maakPlas({ x: plek.x - uit * Math.sin(v.koers), y: plek.y + uit * Math.cos(v.koers),
      naam: a.naam, spel: a, vorm: s }));
    baan.volgende = s + a.spoor;
  }
  return baan.s >= baan.lengte;
}
