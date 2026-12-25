import { vloer } from '../data/instellingen.js';
import { schilPunt } from '../spelregels/snarlsjel.js';
import { baasVak } from './plaatjes.js';
import { tekenLek, tekenPuist } from './puist.js';
import { stofDuur, uiValBeeld, uiValDuur } from './uiposes.js';

const inkt = '#1a1014', geel = '#ffdb71', rood = '#ff5547', wit = '#fff4d8';
const rond = 2 * Math.PI;

// Getrapte cirkels in hele pixels. Eerst de donkere rand van de hele
// wolk, dan de lichte binnenkant, zodat de pluimen in elkaar overlopen.
function pluk(ctx, x, y, r, kleur) {
  ctx.fillStyle = kleur;
  for (let rij = -r; rij <= r; rij++) {
    const b = Math.floor(Math.sqrt((r + 0.35) ** 2 - rij * rij));
    ctx.fillRect(x - b, y + rij, 2 * b + 1, 1);
  }
}

function wolk(ctx, x, y, t, schaal, dx = 0, dy = 0) {
  if (t < 0 || t >= 1) return;
  const pluimen = [];
  const uit = 1 - (1 - t) ** 4;
  for (let i = 0; i < 7; i++) {
    const hoek = i * 2.4 + t * 0.65;
    const r = Math.round(schaal * (3 + i % 4) * Math.min(1, 0.5 + t * 5) * (1 - t ** 1.5));
    if (r <= 0) continue;
    const px = x + schaal * uit * (Math.cos(hoek) * 12 - 9 * dx);
    const py = y + schaal * (uit * (Math.sin(hoek) * 7 - 7 * dy) - t * (7 + i));
    pluimen.push({ x: Math.round(px), y: Math.round(py), r });
  }
  ctx.save();
  ctx.globalAlpha *= Math.min(1, 2 * (1 - t));
  for (const [d, kleur] of [[1, '#5e3a2c'], [0, '#b98a58'], [-1, '#e0bd86']]) {
    for (const p of pluimen) {
      if (p.r + d > 0) pluk(ctx, p.x, p.y + Math.min(0, d), p.r + d, kleur);
    }
  }
  for (const p of pluimen) {
    if (p.r > 2) pluk(ctx, p.x - 1, p.y - Math.ceil(p.r / 2), Math.floor(p.r / 3), '#f6e6c0');
  }
  ctx.restore();
}

// Lokale coördinaten rond zijn voeten. Achter hem stuift het oude stof
// nog op. Een tweede, lagere wolk trekt bij de onthulling voor hem langs.
export function tekenUiStof(ctx, v, voor) {
  const { bloot: t, stof } = v.pose;
  if (voor) {
    for (const kant of [-1, 1]) wolk(ctx, kant * (4 + t * 0.9), 7, t / 24, 1.15, -kant);
    return;
  }
  wolk(ctx, 0, -6, t / 32, 2);
  for (const w of stof) {
    wolk(ctx, w.x - v.x - 6 * w.dx, w.y - v.y + 10 - 6 * w.dy,
      (t - w.begin) / stofDuur, 0.72, w.dx, w.dy);
  }
}

export function tekenUiVal(ctx, rest, t) {
  if (t >= uiValDuur) return;
  const beeld = baasVak('snarlsjel-val', uiValBeeld(t));
  if (!beeld) return;
  ctx.save();
  ctx.translate(Math.round(rest.x), Math.round(rest.y + rest.straal / 2));
  if (rest.rechts) ctx.scale(-1, 1);
  ctx.globalAlpha *= Math.min(1, (uiValDuur - t) / 10);
  ctx.drawImage(beeld, -beeld.width / 2, -beeld.height);
  for (const kant of [-1, 1]) wolk(ctx, kant * 18, -1, (t - 30) / 21, 0.83, -kant);
  ctx.restore();
}

function cirkel(ctx, straal, kleur, vulling, einde = rond) {
  ctx.beginPath();
  ctx.arc(0, 0, straal, -Math.PI / 2, einde - Math.PI / 2);
  if (vulling) {
    ctx.fillStyle = vulling;
    ctx.fill();
  }
  ctx.lineWidth = 4;
  ctx.strokeStyle = inkt;
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = kleur;
  ctx.stroke();
}

function barst(ctx, gat, v, puist) {
  const t = v.tijd - gat.los, r = gat.straal;
  if (t >= v.signaal.omhoog) return;
  const groei = Math.min(1, v.tijd / gat.los);
  ctx.save();
  ctx.translate(Math.round(gat.x), Math.round(gat.y));
  cirkel(ctx, r, puist ? geel : rood, t < 0 ? '#95193266' : '#ffe5a966');
  cirkel(ctx, r, wit, null, rond * groei);
  if (puist) {
    tekenPuist(ctx, -t, groei);
    ctx.restore();
    return;
  }
  ctx.fillStyle = inkt;
  for (let i = 0; i < 6; i++) {
    ctx.rotate(rond / 6);
    const lengte = Math.round(r * (0.32 + groei * 0.63));
    ctx.fillStyle = inkt;
    ctx.fillRect(0, -1, lengte, 3);
    ctx.fillRect(Math.round(lengte / 2), 0, 2, Math.round(9 * groei));
    ctx.fillStyle = t > -9 ? wit : rood;
    ctx.fillRect(0, -1, lengte, 1);
  }
  const b = Math.round(4 + 8 * groei);
  pluk(ctx, 0, 0, b + 1, inkt);
  pluk(ctx, 0, -1, b, '#7a2c12');
  pluk(ctx, -2, -Math.round(6 * groei), b - 2, t < -9 ? '#c95a14' : geel);
  wolk(ctx, 0, 0, t / v.signaal.omhoog, 1.8);
  ctx.restore();
}

export function tekenUiVloer(ctx, v, stil) {
  if (v.fase === 'herstel' && v.signaal.soort === 'uitbarsten') {
    for (const kant of [-1, 1]) wolk(ctx, v.x + kant * 21, v.y + 6, v.tijd / 25, 1.2, -kant);
  }
  for (const gat of v.gaten ?? []) barst(ctx, gat, v, false);
  for (const puist of v.puisten ?? []) barst(ctx, puist, v, true);
  if (!stil && v.signaal?.soort === 'springen' && (v.fase === 'aanval' || v.fase === 'herstel')) {
    ctx.save();
    ctx.translate(Math.round(v.x), Math.round(v.y));
    tekenLek(ctx, v.tijd, v.hoogte, v.afzet.x - v.x, v.afzet.y - v.y);
    ctx.restore();
  }
  if (v.signaal?.soort === 'springen' && v.doel) {
    ctx.save();
    ctx.translate(Math.round(v.doel.x), Math.round(v.doel.y));
    cirkel(ctx, v.straal, geel, '#ff962d66');
    ctx.restore();
  }
  if (!v.ring) return;
  const ring = v.ring, a = ring.aanval;
  ctx.save();
  ctx.translate(v.x, v.y);
  const p = schilPunt(ring, 0, 84);
  ctx.rotate(p.hoek);
  const hoek = Math.PI * (a.opening - 1) / a.aantal;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 106, -hoek, hoek);
  ctx.closePath();
  ctx.fillStyle = '#50f4ad55';
  ctx.fill();
  ctx.strokeStyle = '#87ffc6';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  for (let i = Math.ceil(a.opening / 2); i <= a.aantal - Math.ceil(a.opening / 2); i++) {
    ctx.beginPath();
    for (let r = a.start; r <= 110; r += 6) {
      const q = schilPunt(ring, i, r);
      ctx.lineTo(q.x, q.y);
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = v.tijd > a.duur * 0.8 ? wit : '#ff627ca8';
    ctx.stroke();
  }
}

export function tekenSchilring(ctx, ring, stil) {
  const a = ring.aanval;
  for (let i = Math.ceil(a.opening / 2); i <= a.aantal - Math.ceil(a.opening / 2); i++) {
    const p = schilPunt(ring, i);
    if (p.x < vloer.x - p.straal || p.x > vloer.x + vloer.breedte + p.straal ||
        p.y < vloer.y - p.straal || p.y > vloer.y + vloer.hoogte + p.straal) continue;
    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y));
    ctx.rotate(p.hoek + (stil ? 0 : ring.kant * ring.r * 0.12));
    ctx.beginPath();
    ctx.arc(0, 0, a.straal, -2.35, 2.35);
    for (const [breedte, kleur] of [[9, inkt], [6, '#ee5f8a'], [3, wit]]) {
      ctx.lineWidth = breedte;
      ctx.strokeStyle = kleur;
      ctx.stroke();
    }
    ctx.restore();
  }
}
