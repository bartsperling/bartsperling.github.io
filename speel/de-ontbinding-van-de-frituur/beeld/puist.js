import { olie } from '../data/instellingen.js';
import { baasVak } from './plaatjes.js';
import { landing } from './spatten.js';

const inkt = '#321323', korst = '#81112e', rood = '#e8361c', roze = '#ff8b79';
const olijf = '#79601e', etter = '#e2e649', room = '#fff9bd', glans = '#fffaf0';

function bol(ctx, x, y, b, h, kleur) {
  ctx.fillStyle = kleur;
  for (let rij = -h; rij <= h; rij++) {
    const r = Math.round(b * Math.sqrt(1 - (rij / (h + 0.3)) ** 2));
    ctx.fillRect(x - r, y + rij, 2 * r + 1, 1);
  }
}

function klont(ctx, x, y, r) {
  x = Math.round(x);
  y = Math.round(y);
  bol(ctx, x, y, r + 1, r + 1, olijf);
  bol(ctx, x, y, r, r, etter);
  bol(ctx, x, y - Math.ceil(r * 0.3), Math.floor(0.78 * r), Math.floor(0.7 * r), room);
  ctx.fillStyle = glans;
  ctx.fillRect(x - 1, y - r, r, 1);
}

function druip(ctx, x, y, lengte, r) {
  ctx.fillStyle = olijf;
  ctx.fillRect(x - r, y, 2 * r + 1, lengte);
  ctx.fillStyle = etter;
  ctx.fillRect(x - r + 1, y, 2 * r - 1, lengte);
  klont(ctx, x, y + lengte, r);
}

// Eerst een gesloten, kloppende bult. Pas vlak voor het barsten komt
// het gezicht omhoog. Het laatste beeld loopt door in de eerste sprong.
export function tekenPuist(ctx, resterend, groei) {
  const druk = Math.min(1, groei * 1.65);
  const bons = Math.sin(resterend * 0.49);
  const b = Math.round(9 + 12 * druk);
  const h = Math.round(3 + 9 * druk + bons * druk);
  bol(ctx, 0, 3, b + 1, 7, inkt);
  bol(ctx, 0, 2, b, 7, korst);
  if (resterend > 23) {
    bol(ctx, 0, -2, b - 2, h, inkt);
    bol(ctx, 0, -2, b - 3, h - 1, rood);
    bol(ctx, -2, -5, b - 6, Math.max(1, h - 4), roze);
    for (const kant of [-1, 1]) {
      const x = kant * (b - 5);
      bol(ctx, x, 0, 4, 4, korst);
      klont(ctx, x, -1, 2);
      ctx.fillStyle = inkt;
      ctx.fillRect(x, -h - 3, 1, 7);
      ctx.fillRect(x - kant, -h - 4, 1, 2);
      ctx.fillRect(x - 2 * kant, -h - 5, 1, 2);
      ctx.fillStyle = korst;
      ctx.fillRect(x - 4 * kant, 1, 2, 4);
      ctx.fillRect(x - 5 * kant, 0, 2, 2);
      ctx.fillRect(x - 6 * kant, -3, 1, 4);
      ctx.fillRect(x - 8 * kant, 0, 3, 1);
    }
    const kop = Math.max(2, Math.round(3 + 5 * druk + bons));
    klont(ctx, 0, -h, kop);
    klont(ctx, -kop, -h + 3, Math.ceil(kop / 2));
    klont(ctx, kop - 1, -h + 2, Math.ceil(kop / 3));
    if (druk > 0.4) {
      druip(ctx, -kop + 1, -h + 3, Math.round(8 * druk), 2);
      druip(ctx, 3, -h + 4, Math.round(11 * druk), 2);
      bol(ctx, -1, 3, 2, 2, korst);
      bol(ctx, -1, 2, 1, 1, room);
    }
    return;
  }
  const vak = resterend > 17 ? 0 : resterend > 10 ? 1 : resterend > 4 ? 2 : 3;
  const beeld = baasVak('uitje', vak);
  if (beeld) ctx.drawImage(beeld, -24, -40);
}

// Tijdens het afzetten rekt een sliert mee, daarna breekt hij.
// Bij het neerkomen perst het lijf aan beide kanten een straal naar buiten.
export function tekenLek(ctx, t, hoogte, dx, dy) {
  if (hoogte) {
    if (t >= 13) return;
    for (let i = 0; i <= 10; i++) {
      const p = i / 10;
      if (t > 8 && Math.abs(p - 0.5) < (t - 8) * 0.11) continue;
      const x = Math.round(dx * (1 - p));
      const y = Math.round(dy * (1 - p) + 5 - hoogte * p * p);
      const r = i < 2 || i > 8 ? 3 : t < 6 ? 2 : 1;
      bol(ctx, x, y, r, r + 1, olijf);
      bol(ctx, x, y - 1, r - 1, r, etter);
    }
  } else if (t < 16) {
    for (const kant of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const p = Math.min(1, t / (11 + i * 2));
        if (p === 1) continue;
        klont(ctx, kant * (12 + p * (12 + i * 6)), 5 - (1 - p) * (8 + 4 * (10 + 3 * i) * p), 3 - i);
      }
    }
  }
}

function maakPus({ x, y, gebied, dood }) {
  x = Math.round(x);
  y = Math.round(y);
  const spatten = [];
  for (let i = 0; i < (dood ? 22 : 13); i++) {
    const hoek = i * 2.4 + (x + y) * 0.13;
    const r = (dood ? 21 : 15) + (i * 13 % 25);
    const eind = landing(x, y, Math.cos(hoek) * r, Math.sin(hoek) * r * 0.68, 9 + i % 8, gebied);
    spatten.push({ ...eind, r: 1 + i % 4, boog: 13 + i * 7 % 23,
      duur: Math.max(4, Math.round((13 + i % 11) * eind.deel)) });
  }
  return { x, y, dood, spatten };
}

function spuit(ctx, vlek, t) {
  for (const d of vlek.spatten) {
    const p = t / d.duur;
    if (p >= 1) continue;
    const x = vlek.x + (d.x - vlek.x) * p;
    const y = vlek.y + (d.y - vlek.y) * p - (1 - p) * (16 + 4 * p * d.boog);
    if (d.r > 2) {
      const staart = p < 0.45 ? 1 : -1;
      klont(ctx, x - Math.sign(d.x - vlek.x) * 2, y + staart * d.r, d.r - 1);
      if (p < 0.38) klont(ctx, x, y + d.r * 2 + 3, 1);
    }
    klont(ctx, x, y, d.r);
  }
}

function smeer(ctx, { x, y, spatten, dood }, muur, t) {
  const nat = t < olie.dofNa;
  if (!muur) {
    const groei = 1 - (1 - Math.min(1, (t + 1) / 19)) ** 3;
    const r = Math.ceil((dood ? 16 : 12) * groei);
    bol(ctx, x, y, r + 4, Math.ceil(r * 0.67), inkt);
    bol(ctx, x, y, r + 3, Math.ceil(r * 0.6), korst);
    bol(ctx, x, y, r, Math.ceil(r * 0.47), nat ? etter : olijf);
    for (const [dx, dy, maat] of [[-1, 0.24, 0.43], [0.83, -0.29, 0.52], [0.4, 0.33, 0.43]]) {
      const b = Math.ceil(maat * r), h = Math.ceil(b * 0.51);
      const px = x + Math.round(dx * r), py = y + Math.round(dy * r);
      bol(ctx, px, py, b + 1, h + 1, olijf);
      bol(ctx, px, py, b, h, nat ? etter : olijf);
    }
    if (nat && t > 3) {
      bol(ctx, x - 2, y - 2, Math.ceil(r * 0.65), 2, room);
      klont(ctx, x + r - 2, y + 1, 3);
      klont(ctx, x - r, y - 2, 2);
    }
  }
  for (const d of spatten) {
    if (t < d.duur || d.muur !== muur) continue;
    bol(ctx, d.x, d.y, d.r + 1, 2, olijf);
    if (nat) bol(ctx, d.x, d.y - 1, d.r, 1, d.r > 2 ? room : etter);
  }
}

// Alleen verf. De etter ligt onder de voeten en veroorzaakt geen schade.
export const pus = { maak: maakPus, vlieg: spuit, resten: smeer, vlucht: 24 };
