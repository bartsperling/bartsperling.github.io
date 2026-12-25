import { autorit } from '../data/verdiepingen.js';
import { honden } from '../data/kennel.js';
import { middenlijn, positieRit } from '../spelregels/rit.js';
import { tekenWagen } from './auto.js';
import { tekenSpeler } from './frietchinees.js';
import { maatjesPose, pasTako, tekenTako } from './tako.js';
import { david } from './david.js';

const p = autorit.pech;
const rond = Math.round;
const deel = t => Math.max(0, Math.min(1, t));
const zacht = t => deel(t) ** 2 * (3 - 2 * deel(t));
const inkt = '#1a1014', goud = '#ffd23f';

function blok(c, x, y, b, h, kleur) {
  c.fillStyle = kleur;
  c.fillRect(rond(x), rond(y), b, h);
}

function takel(c, x, y, t) {
  const zak = zacht((t - p.haak + 32) / 32);
  if (!zak) return;
  const knoop = rond((y - 53) * zak);
  for (let i = knoop - 6; i > 0; i -= 6) {
    blok(c, x - 3, i, 6, 8, inkt);
    blok(c, x - 2, i, 4, 5, '#3b7a8c');
    blok(c, x - 1, i, 1, 4, '#f6e6c0');
  }
  for (const kant of [-1, 1]) {
    const span = zacht((t - p.haak) / (p.hijsen - p.haak));
    for (let i = 0; i <= 43 * span; i++) {
      blok(c, x + 0.82 * kant * i - 2, knoop + i, 5, 2, inkt);
      blok(c, x + 0.82 * kant * i - 1, knoop + i, 2, 1, i % 4 ? '#b9a499' : '#f6e6c0');
    }
  }
  blok(c, x - 12, knoop - 11, 24, 15, inkt);
  blok(c, x - 10, knoop - 9, 20, 10, goud);
  for (let i = 0; i < 10; i++) for (const dx of [-5, 3]) blok(c, x + dx - i / 2, knoop - 9 + i, 4, 1, inkt);
  blok(c, x - 3, knoop + 3, 6, 4, '#e0bd86');
}

function uitstappen(c, spel, rit, t, auto, maatje) {
  const stoel = maatje ? -12 : 14;
  const spring = deel((t - (maatje ? 10 : 2)) / (p.uitstap - 10));
  const afstand = Math.max(0, t - p.uitstap - (maatje ? 10 : 0)) * 3.2;
  const x = rond(auto.x + stoel + (maatje ? 56 : 60) * spring + afstand);
  if (x > 680) return;
  const sprong = spel.minderBeweging ? 0 : Math.sin(spring * Math.PI) * 29;
  const grond = middenlijn(rit, rit.weg + x) + (maatje ? 15 : 8);
  const y = rond(auto.y - 6 + (grond - auto.y + 6) * spring - sprong);
  if (maatje) {
    const soort = rit.passagier;
    const pose = honden[soort].vel ? maatjesPose(honden[soort], { hoek: 2, stil: 0, afstand }) : pasTako(2, afstand);
    tekenTako(c, { soort, tijd: t, pose, x, y, spel: { vliegt: spring === 1 && spel.speler.maatje?.ufo } }, spel.minderBeweging);
  } else {
    if (spring === 1) blok(c, x - 11, y + 4, 22, 4, '#100d1873');
    c.save();
    c.translate(x, y);
    tekenSpeler(c, spel.speler, afstand ? { naam: 'rechts', hoek: 2, beeld: Math.floor(afstand / 6) % 10 }
      : { naam: 'draai', hoek: 2, beeld: 2 });
    c.restore();
  }
}

export function tekenPech(c, spel, rit) {
  const t = rit.tijd - rit.pech;
  const rem = 1 - (1 - deel(t / 19)) ** 2;
  const pos = positieRit(rit);
  const x = pos.x + 65 * rem;
  const y = pos.y + (middenlijn(rit, rit.weg + x) - pos.y) * rem * 0.85;
  const hijs = zacht((t - p.hijsen) / (p.wegslepen - p.hijsen));
  const weg = zacht((t - p.wegslepen) / (p.duur - p.wegslepen - 8));
  const wagen = { x: rond(x - 295 * weg), y: rond(y - 52 * hijs), hoek: pos.hoek * (1 - rem) };
  const monteur = rond(-20 + (x - 35) * deel((t - 9) / (p.haak - 9)) - 210 * weg);
  const vloer = middenlijn(rit, rit.weg + monteur) + 28;
  if (hijs) {
    const onder = middenlijn(rit, rit.weg + wagen.x) + 12;
    blok(c, wagen.x - 42, onder, 84, 7, '#100d186b');
    blok(c, wagen.x - 35, onder - 2, 70, 10, '#100d1836');
  }
  tekenWagen(c, wagen, t, false, !hijs, rit.schade);
  if (!spel.minderBeweging) for (let i = 0; i < 10; i++) {
    const f = (i * 13 + t) % 37 / 37;
    const b = rond(4 + 12 * f);
    blok(c, wagen.x - 44 - f * 23 + Math.sin(i * 3) * 7, wagen.y - 21 - f * 39, b, b, i % 2 ? '#372b33a8' : '#6b5b5dad');
  }
  takel(c, wagen.x, wagen.y, t);
  david(c, monteur, vloer, t, t < p.haak || weg > 0, weg > 0);
  if (rit.passagier) uitstappen(c, spel, rit, t, { x, y }, true);
  uitstappen(c, spel, rit, t, { x, y }, false);
}
