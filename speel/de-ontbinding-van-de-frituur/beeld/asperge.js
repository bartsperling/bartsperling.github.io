import { doorgang } from '../data/verdiepingen.js';
import ontwerp from '../data/pixelart.json' with { type: 'json' };

// Bouw de auto in lagen van één pixel. Elk aanzicht heeft zijn eigen
// dieptebuffer, zodat je tijdens het draaien ook de voor- en achterkant ziet.
const palet = ontwerp.palet.map(k => parseInt(k, 16));
const modellen = new Map(), beelden = new Map();
const standen = 48, maat = 128;
const punt = (x, y, z) => x + 64 + (y + 24) * 128 + z * 128 * 48;

function model(slag, schade) {
  const sleutel = schade * 3 + slag;
  if (modellen.has(sleutel)) return modellen.get(sleutel);
  const vorm = new Map();
  function blok(x, y, z, b, d, h, kleur) {
    for (let i = x; i < x + b; i++) for (let j = y; j < y + d; j++) for (let k = z; k < z + h; k++) {
      vorm.set(punt(i, j, k), kleur);
    }
  }
  // Achteras en voorkant rusten op twee paar brede banden.
  blok(-39, -10, 4, 76, 21, 6, 20);
  for (const kant of [-1, 1]) for (const as of [-32, 30]) {
    for (let dx = -8; dx <= 8; dx++) for (let dz = -7; dz <= 7; dz++) {
      const r = Math.hypot(dx, dz);
      if (r > 7.9) continue;
      const x = as + dx, z = 7 + dz;
      blok(x, kant < 0 ? -18 : 12, z, 1, 7, 1, r > 6 && (dx + dz) % 4 === 0 ? 20 : 0);
      if (r < 5.5) vorm.set(punt(x, kant * 19, z), r < 2.2 ? 8 : r < 3.4 ? 20 : dz > 2 ? 7 : 21);
    }
  }
  // Geschilde ribbels lopen over de stengel, de kop loopt spits toe.
  for (let x = -47; x <= 54; x++) {
    const straal = Math.min(1, (55 - x) / 17, (x + 55) / 11);
    for (let y = -15; y <= 15; y++) {
      const u = y / (15.5 * straal);
      if (Math.abs(u) > 1) continue;
      const dikte = Math.round(8 * straal * Math.sqrt(1 - u * u));
      const top = 13 + dikte;
      for (let z = 13 - dikte; z <= top; z++) {
        const rand = Math.abs(y);
        const kleur = z < 10 ? 17 : z === 11 && x < 36 ? 19 : z < top - 1 ? 18
          : rand === 11 || rand === 9 || rand === 4 ? 19 : rand > 13 ? 17 : 18;
        vorm.set(punt(x, y, z), kleur);
      }
    }
  }
  // Overlappende schubben met een lichte nerf op elke punt.
  for (const [x, y, z, lengte, breedte] of [[43, 0, 15, 11, 6], [38, -7, 15, 10, 5],
    [38, 7, 15, 10, 5], [35, 0, 19, 12, 7], [30, 9, 15, 9, 5], [30, -9, 15, 9, 5]]) {
    for (let i = -lengte; i <= lengte; i++) {
      const r = Math.round((1 - Math.abs(i / lengte)) ** 0.72 * breedte);
      for (let j = -r; j <= r; j++) {
        const h = Math.round((r - Math.abs(j)) * 0.7);
        blok(x + i, y + j, z, 1, 1, h + 1, 17);
        if (h) vorm.set(punt(x + i, y + j, z + h), Math.abs(j) <= 1 ? 19 : 18);
      }
    }
  }
  // Cockpit, beklede zittingen en stuurwiel met een koperen hart.
  blok(-26, -10, 15, 51, 21, 7, 0);
  for (const x of [-14, 12]) {
    blok(x - 9, -9, 21, 18, 19, 2, 13);
    blok(x - 7, -7, 23, 14, 15, 1, 12);
    blok(x - 11, -9, 20, 4, 19, 11, 0);
    blok(x - 10, -8, 21, 4, 17, 9, 13);
    blok(x - 9, -7, 27, 4, 15, 3, 12);
    blok(x - 9, -6, 30, 3, 13, 1, 14);
    for (const y of [-6, 0, 6]) blok(x - 6, y, 24, 1, 1, 4, 11);
  }
  for (let i = 0; i < 36; i++) {
    const f = i * Math.PI / 18;
    blok(21, Math.round(6 * Math.cos(f)), 25 + Math.round(5 * Math.sin(f)), 2, 2, 2, 0);
  }
  blok(21, -5, 25, 2, 11, 1, 21);
  blok(20, -1, 24, 3, 3, 3, 8);
  for (const k of [-1, 1]) {
    for (const x of [-43, 41]) {
      blok(x - 2, k * 12 - 2, 11, 6, 5, 6, 0);
      blok(x - 1, k * 14 - 1, 12, 4, 3, 4, x < 0 ? 12 : 8);
      blok(x, k * 15, 14, 2, 1, 2, x < 0 ? 14 : 7);
    }
    // Beide nummerplaten lezen van links naar rechts.
    blok(-14, k * 16 - 1, 8, 29, 3, 14, 0);
    blok(-13, k * 17, 9, 27, 1, 12, 6);
    for (const [i, rij] of ['01001110010','11001010110','01001010010','01001010010','11101110111'].entries()) {
      for (let j = 0; j < rij.length; j++) if (rij[j] === '1') {
        blok((j - 5) * 2 * k - 1, k * 17, 18 - 2 * i, 2, 1, 2, 0);
      }
    }
    blok(-54, k * 7 - 2, 13, 10, 5, 5, 20);
    blok(-55, k * 7 - 2, 14, 9, 5, 3, 21);
    blok(-55, k * 7 - 1, 14, 1, 3, 2, 0);
    blok(-54, k * 7 - 1, 18, 8, 2, 1, 7);
  }
  blok(-46, -10, 20, 19, 21, 4, 20);
  for (let i = 0; i < 3; i++) {
    const x = -45 + 6 * i, z = 28 + (i === slag ? 3 : 0);
    blok(x, -8, 23, 5, 17, z - 23, 21);
    blok(x, -9, 24, 5, 19, 2, 8);
    blok(x, -8, z, 5, 17, 1, 7);
    blok(x + 1, -6, z, 3, 13, 1, 20);
  }
  // Breek het model zelf af. De afgebroken schubben en zuigers ontbreken
  // ook wanneer de wagen draait en bij het afzetten op de volgende vloer.
  if (schade) for (const p of vorm.keys()) {
    const x = p % 128 - 64, y = Math.floor(p / 128) % 48 - 24, z = Math.floor(p / 6144);
    const kartel = (Math.abs(y) * 3 + Math.floor(z / 3) * 5) % 7;
    const kop = (schade === 1 ? 39 : schade === 2 ? 35 : 23) + kartel;
    if (x >= kop || (schade >= 2 && (x < -40 - kartel || (x < -34 && z > 22))) ||
        (schade === 3 && (x > 20 && z < 12 || x < -27 && z >= 17))) {
      vorm.delete(p);
    } else if (x >= kop - 2 && z > 10) {
      vorm.set(p, z < 14 ? 3 : kartel < 3 ? 5 : 6);
    } else if (x > 23 && x <= 25 + kartel && z > 12) {
      vorm.set(p, 1);
    } else if (schade >= 2 && x < -22 && z > 10) {
      vorm.set(p, x < -38 || z > 22 ? 0 : z > 17 ? 20 : 2);
    }
  }
  // Alleen de buitenste laag is zichtbaar.
  const huid = [];
  for (const [p, kleur] of vorm) {
    const boven = !vorm.has(p + 6144);
    if (!boven && [1,-1,128,-128].every(d => vorm.has(p + d))) continue;
    huid.push([p % 128 - 64, Math.floor(p / 128) % 48 - 24, Math.floor(p / 6144), kleur, boven]);
  }
  modellen.set(sleutel, huid);
  return huid;
}

export function aanzicht(hoek, slag, schade = 0) {
  const nr = (Math.round(hoek * standen / (2 * Math.PI)) + standen) % standen;
  const sleutel = (schade * standen + nr) * 3 + slag;
  if (beelden.has(sleutel)) return beelden.get(sleutel);
  const c = Math.cos(nr * Math.PI * 2 / standen), s = Math.sin(nr * Math.PI * 2 / standen);
  const vel = document.createElement('canvas');
  vel.width = vel.height = maat;
  const ctx = vel.getContext('2d'), beeld = ctx.createImageData(maat, maat);
  const diepte = new Float32Array(maat * maat).fill(-Infinity);
  const pixels = new Uint8Array(maat * maat);
  for (const [x, y, z, kleur, boven] of model(slag, schade)) {
    const voor = x * s + y * c;
    const px = Math.round(64 + x * c - y * s);
    const py = Math.round(71 + voor * doorgang.auto.verkorting - z * 0.8);
    const afstand = voor + z;
    for (const i of [0, 1, maat, maat + 1]) {
      const p = px + maat * py + i;
      if (diepte[p] >= afstand) continue;
      diepte[p] = afstand;
      pixels[p] = !boven && kleur === 18 ? 17 : kleur;
    }
  }
  for (let i = 0; i < pixels.length; i++) {
    if (diepte[i] === -Infinity && [1,-1,maat,-maat].every(d => !Number.isFinite(diepte[i + d]))) continue;
    const k = palet[pixels[i]];
    beeld.data.set([k >> 16, k >> 8 & 255, k & 255, 255], i * 4);
  }
  ctx.putImageData(beeld, 0, 0);
  beelden.set(sleutel, vel);
  return vel;
}
