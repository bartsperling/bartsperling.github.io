import { vloer } from '../data/instellingen.js';
import { schrijf } from './letters.js';
import { baasVak } from './plaatjes.js';
import { valBeeld, valBernard } from './baasposes.js';
import { opBaan, richtingBaan } from '../spelregels/psychose.js';

const inkt = '#1a1014', room = '#fffaf0', goud = '#ffd23f';
function vak(ctx, x, y, b, h, kleur) {
  ctx.fillStyle = kleur;
  ctx.fillRect(Math.round(x), Math.round(y), b, h);
}

// Los van het lijf, zodat de vliegen doorvliegen als een pose even aanhoudt.
export function tekenVliegen(ctx, v) {
  const t = v.pose?.t ?? v.tijd;
  const zit = v.pose?.draaihoek !== undefined ||
    (v.pose?.vel === 'bernard-schuiven' && v.pose.beeld > 1 && v.pose.beeld < 14);
  for (let i = 0; i < 3; i++) {
    const fase = t * (0.054 + 0.008 * i) + 2.1 * i;
    const x = Math.sin(fase) * 31 + 3 * Math.sin(4 * fase);
    const y = (zit ? -42 : -51) + Math.cos(fase * 2) * -9 + 3 * Math.cos(5 * fase);
    vak(ctx, x - 2, y - 1, 5, 3, inkt);
    vak(ctx, x - 1, y + 2, 3, 1, inkt);
    const slag = Math.floor(t / 2 + i) % 2;
    for (const kant of [-1, 1]) vak(ctx, x - 1 + kant * (2 + slag), y - 3 + slag * 2, 2, 2, room);
  }
}

function bol(ctx, x, y, r, kleur) {
  const b = Math.max(1, Math.round(0.65 * r));
  vak(ctx, x - r, y - b, r * 2 + 1, b * 2 + 1, kleur);
  vak(ctx, x - b, y - r, b * 2 + 1, r * 2 + 1, kleur);
}

function klont(ctx, x, y, r, mais) {
  bol(ctx, x, y, r + 1, inkt);
  bol(ctx, x, y, r, mais ? '#f59b1c' : '#7a2c12');
  bol(ctx, x, y - 1, r - 1, mais ? goud : '#d36b24');
  vak(ctx, x - r + 1, y - r + 1, r, 1, room);
}

// De golf ontstaat op de plek die hij zojuist passeerde. Bij een verticale
// schuiver waaiert hij naar de zijkanten uit. De plas zelf ligt op de vloer.
export function tekenGolf(ctx, v) {
  const t = v.tijd;
  const koers = v.koers ?? Math.PI;
  const x = -Math.cos(koers), y = -Math.sin(koers);
  const opbouw = Math.min(1, (t + 1) / 7);
  // Eén doorlopende krul. Eerst de hele buitenrand, daarna de lagen
  // binnenin, zodat de donkere lijn alleen aan de buitenkant verschijnt.
  const slag = t * Math.PI * 4 / v.signaal.slag;
  const hoogte = opbouw * (31 + 4 * Math.sin(slag));
  const kam = [];
  for (let i = 0; i <= 30; i++) {
    const s = i / 30;
    const achter = (9 + 64 * s - 35 * s ** 3) * opbouw;
    const px = v.x + x * achter + y * s * 23;
    const py = v.y + 6 + y * achter - hoogte * (1 - Math.cos(s * Math.PI)) / 2;
    kam.push({ px, py, r: Math.round(7 - s * 5 + Math.sin(slag - s * 12)) });
  }
  for (const [d, kleur] of [[1, inkt], [0, '#7a2c12'], [-1, '#b7511c'], [-3, '#dd7223']]) {
    for (const { px, py, r } of kam) {
      if (r + d > 0) bol(ctx, px, py + Math.min(d, 0), r + d, kleur);
    }
  }
  for (const [i, { px, py, r }] of kam.entries()) {
    if ((i - Math.floor(t / 2) + 99) % 11 < 3) vak(ctx, px - 1, py - r + 1, 3, 1, room);
    if ((i + t) % 15 === 0 && r > 3) klont(ctx, px, py + 1, 2, true);
  }
  for (let i = 0; i < 11; i++) {
    const stap = (t + i * 7) % 23 / 23;
    const boog = 4 * stap * (1 - stap);
    const r = (24 + stap * (31 + 4 * (i % 5))) * opbouw;
    const opzij = Math.sin(2.4 * i) * (6 + stap * 14);
    const px = v.x + x * r - y * opzij;
    const py = v.y + y * r + x * opzij + 6 - boog * (16 + (i % 4) * 10) * opbouw;
    const dik = Math.ceil((2 + (i % 2)) * (1 - 0.45 * stap));
    klont(ctx, px, py, dik, i % 4 === 0);
  }
}

// Alleen de eerstvolgende bocht verraadt zich. De pijltjes liggen op
// de echte boog, ook als hij na een slinger bijna op zichzelf terugkomt.
export function tekenBocht(ctx, v) {
  const { baan, signaal, tijd } = v;
  const tot = Math.min(baan.lengte, baan.s + baan.vooruit);
  const start = v.fase === 'aankondiging';
  const flits = start && tijd > 0.78 * (v.rit ? signaal.keren : signaal.duur);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(v.x, v.y);
  for (let s = baan.s; s < tot; s += 4) {
    const p = opBaan(baan, Math.min(tot, s + 4));
    ctx.lineTo(p.x, p.y);
  }
  ctx.lineWidth = v.straal * 2;
  ctx.strokeStyle = start ? '#ef681c44' : '#f59b1c22';
  ctx.stroke();
  ctx.setLineDash([4, 6]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = flits ? room : '#ffc857cc';
  ctx.stroke();
  ctx.setLineDash([]);
  for (let s = tot; s > baan.s + 24; s -= 40) {
    const p = opBaan(baan, s);
    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y));
    ctx.rotate(richtingBaan(baan, s));
    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.lineTo(1, 0);
    ctx.lineTo(-6, 6);
    ctx.lineWidth = 5;
    ctx.strokeStyle = inkt;
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = flits || s === tot ? room : goud;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

export function tekenKreet(ctx, v, stil) {
  const aanval = v.fase === 'aankondiging' && v.signaal.titel;
  const roep = v.fase === 'herstel' && v.signaal.soort !== 'schuiven' && v.tijd < v.spel.roepDuur;
  if (!aanval && !roep) return;
  const tekst = aanval || v.spel.roep;
  const b = tekst.length * 3 + 7;
  // Houd de tekst boven de speelvloer en uit de buurt van de levensbalk.
  const naast = v.y < vloer.y + 80 ? (v.x < vloer.x + vloer.breedte / 2 ? 1 : -1) * (b + 44) : 0;
  const x = Math.round(Math.max(vloer.x + b, Math.min(v.x + naast, vloer.x + vloer.breedte - b)));
  const y = vloer.y - 22 - (stil ? 0 : Math.round(2 * Math.sin(v.tijd * 0.25)));
  const kleur = aanval ? goud : room;
  vak(ctx, x - b - 2, y - 10, 2 * b + 4, 20, inkt);
  vak(ctx, x - b, y - 8, 2 * b, 16, kleur);
  for (let i = 0; i < 6; i++) vak(ctx, x - 4 + i, y + 8 + i, 7 - i, 1, kleur);
  schrijf(ctx, tekst, x, y - 4, 1, inkt);
}

function munt(ctx, w, stil) {
  const draai = stil ? 1 : Math.abs(Math.cos(w.tijd * 0.26));
  const b = 2 + Math.round(4 * draai);
  const x = Math.round(w.x), y = Math.round(w.y) - 4;
  for (let i = 3; i > 0; i--) {
    vak(ctx, x - w.vx * i * 1.7 - 2, y - w.vy * i * 1.7 - 2, 4, 4, '#ffc33388');
  }
  vak(ctx, x - b - 1, y - 5, 2 * b + 2, 10, inkt);
  vak(ctx, x - b + 1, y - 7, 2 * b - 2, 14, inkt);
  vak(ctx, x - b, y - 4, b * 2, 8, '#c95a14');
  vak(ctx, x - b + 1, y - 6, 2 * b - 2, 11, goud);
  if (b >= 5) {
    vak(ctx, x - 3, y - 2, 6, 2, '#c95a14');
    vak(ctx, x - 1, y - 4, 2, 6, '#c95a14');
    for (const j of [-3, 1]) vak(ctx, x + j, y + 1, 2, 2, '#c95a14');
  }
  vak(ctx, x - b + 1, y - 4, 2, 3, room);
  if (!stil && w.tijd - w.kaats < 6) {
    const r = 9 + w.tijd - w.kaats;
    for (const i of [-1, 1]) {
      vak(ctx, x + r * i, y - 1, 4, 2, room);
      vak(ctx, x - 1, y + r * i, 2, 4, room);
    }
  }
}

export function tekenWorp(ctx, w, stil) {
  if (!w.doel) return munt(ctx, w, stil);
  const t = w.tijd / w.vlucht;
  const hoogte = w.aanval.hoogte * 4 * t * (1 - t) + 38 * (1 - t);
  ctx.save();
  ctx.translate(Math.round(w.x), Math.round(w.y - hoogte));
  if (!stil) ctx.rotate(0.24 * Math.sin(t * Math.PI * 4));
  vak(ctx, -13, -3, 26, 6, inkt);
  vak(ctx, -10, -5, 20, 10, inkt);
  vak(ctx, -12, -2, 24, 4, '#3b7a8c');
  vak(ctx, -9, 2, 18, 2, '#1f3a4d');
  vak(ctx, -10, -3, 20, 4, '#f6e6c0');
  const op = stil ? 0 : Math.round(5 * Math.sin(t * Math.PI));
  vak(ctx, 1, -8 - op, 10, 8, inkt);
  vak(ctx, 2, -7 - op, 8, 6, '#c95a14');
  vak(ctx, 3, -6 - op, 6, 4, '#e0bd86');
  vak(ctx, -10, -5 - op, 11, 5, inkt);
  vak(ctx, -8, -7 - op, 7, 7, inkt);
  vak(ctx, -9, -4 - op, 9, 4, room);
  vak(ctx, -7, -6 - op, 5, 3, room);
  vak(ctx, -6, -6 - op, 4, 4, '#f59b1c');
  vak(ctx, -6, -6 - op, 2, 2, goud);
  ctx.restore();
}

export function tekenVal(ctx, rest, t) {
  if (t >= valBernard.duur) return;
  const beeld = baasVak('bernard-val', valBeeld(t));
  if (!beeld) return;
  ctx.save();
  ctx.translate(Math.round(rest.x), Math.round(rest.y + rest.straal / 2));
  if (rest.links) ctx.scale(-1, 1);
  ctx.globalAlpha *= Math.min(1, (valBernard.duur - t) / 10);
  const sprong = t < 18 ? Math.round(9 * Math.sin(Math.PI * t / 18)) : 0;
  ctx.drawImage(beeld, -beeld.width / 2, -beeld.height - sprong);
  ctx.restore();
}
