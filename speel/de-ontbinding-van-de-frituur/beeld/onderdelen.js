import { tekenVijand } from './figuren.js';
import { vijandPlaatje } from './groente.js';

// Snijlijnen in het 44 × 44 aanzicht. Laat de lijn bij een wisselend
// silhouet meebuigen met de kleur van het loof en de rand van de helm.
function soldaat(x, y, groen, bruin) {
  const rand = 14 + Math.round(Math.abs(x - 22) * 0.5);
  if (y < rand - 3 || y <= rand + 3 && groen) return 'kruin';
  if (x > 10 && x < 34 && (y < 24 || y < 25 && bruin)) return 'helm';
  if (y > 37 && !bruin) return x < 22 ? 'voet-links' : 'voet-rechts';
  if (x < 15 && y > 15) return 'links';
  if (x > 28 && y > 15) return 'rechts';
  return 'lijf';
}

function wortel(x, y, groen) {
  if (y < 14 || y < 20 && groen) return 'loof';
  if (y > 37) return x < 22 ? 'voet-links' : 'voet-rechts';
  if (y > 29 && (x < 16 || x > 27)) return x < 22 ? 'hand-links' : 'hand-rechts';
  return y < 32 + Math.round(Math.abs(x - 22) / 3) ? 'kop' : 'punt';
}

function prei(x, y) {
  if (y < 14 && x > 11 && x < 32) return 'blad';
  if (x < 17 || x >= 27) return x < 22 ? 'vleugel-links' : 'vleugel-rechts';
  return y < 29 ? 'kop' : 'steel';
}

function beker(x, y) {
  if (y < 11) return 'rietje';
  if (y < 21) return 'drank';
  if (y < 26) return 'deksel';
  if (y > 37 + Math.floor(Math.abs(x - 22) / 4)) return 'bodem';
  return x < 22 + Math.floor((y - 31) / 3) ? 'beker-links' : 'beker-rechts';
}

function roosje(x, y) {
  return y < 30 ? (x < 22 ? 'blad-links' : 'blad-rechts') : 'voeten';
}

function eierbrij(x, y, groen) {
  if (groen) return 'slijm';
  if (y < 17) return 'dooier';
  if (y < 27) return x < 22 ? 'oog-links' : 'oog-rechts';
  if (x > 12 && x < 32 && y < 37) return 'bek';
  return x < 22 ? 'wit-links' : 'wit-rechts';
}

function psychokip(x, y) {
  if (y < 12) return 'kam';
  if (y < 24) return 'kop';
  if (y > 37) return x < 22 ? 'poot-links' : 'poot-rechts';
  return x < 12 ? 'vleugel-links' : x > 32 ? 'vleugel-rechts' : 'buik';
}

const knip = { volgen: soldaat, steken: wortel, duiken: prei, spugen: beker, eierbrij, psychokip };

// Maak één afdruk van precies de laatste houding, ook in een draai of duik.
export function laatsteBeeld(v, vorm) {
  if (!vijandPlaatje(v)) return null;
  const { b, h, boven } = vorm;
  const marge = 12;
  const vel = document.createElement('canvas');
  vel.width = b + 2 * marge;
  vel.height = h + 2 * marge;
  const ctx = vel.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.translate(marge + b / 2, marge - boven);
  tekenVijand(ctx, { ...v, flits: 0, pose: v.pose && { ...v.pose, raak: Infinity } });
  const pixels = ctx.getImageData(0, 0, vel.width, vel.height).data;
  return { pixels, marge, breedte: vel.width };
}

// Alleen voor de grote knal. Elke zichtbare pixel gaat naar één deel.
export function knipOnderdelen(v, vorm) {
  const kies = v.roosje ? roosje : knip[v.spel.vel ?? v.spel.actie];
  const afdruk = kies && laatsteBeeld(v, vorm);
  if (!afdruk) return [];
  const { pixels, marge, breedte } = afdruk;
  const { b, h } = vorm;
  const delen = new Map();
  const hoek = -(v.pose?.kantel ?? 0);
  const c = Math.cos(hoek), s = Math.sin(hoek);
  for (let i = 0; i < pixels.length; i += 4) {
    if (!pixels[i + 3]) continue;
    const x = i / 4 % breedte, y = Math.floor(i / 4 / breedte);
    const dx = x - marge - b / 2, dy = y - marge - h / 2;
    const groen = pixels[i + 1] > pixels[i] && pixels[i + 1] > pixels[i + 2];
    const bruin = pixels[i] > pixels[i + 1] + 30;
    const naam = kies(22 + (dx * c - dy * s) * 44 / b, 22 + (dy * c + dx * s) * 44 / h, groen, bruin);
    if (!delen.has(naam)) delen.set(naam, { naam, links: x, boven: y, rechts: x, onder: y, punten: [] });
    const deel = delen.get(naam);
    deel.links = Math.min(deel.links, x);
    deel.rechts = Math.max(deel.rechts, x);
    deel.boven = Math.min(deel.boven, y);
    deel.onder = Math.max(deel.onder, y);
    deel.punten.push(i);
  }
  return [...delen.values()].map(({ naam, links, boven, rechts, onder, punten }) => {
    const beeld = document.createElement('canvas');
    beeld.width = rechts - links + 1;
    beeld.height = onder - boven + 1;
    const laag = beeld.getContext('2d');
    const uit = laag.createImageData(beeld.width, beeld.height);
    for (const i of punten) {
      const x = i / 4 % breedte - links;
      const y = Math.floor(i / 4 / breedte) - boven;
      uit.data.set(pixels.subarray(i, i + 4), 4 * (y * beeld.width + x));
    }
    laag.putImageData(uit, 0, 0);
    return { naam, beeld, x: links - marge, y: boven - marge, b: beeld.width, h: beeld.height };
  });
}
