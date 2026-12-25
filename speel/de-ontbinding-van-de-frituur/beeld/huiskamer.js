import { kennel } from '../data/kennel.js';
import { sprite } from './plaatjes.js';
import { gloed } from './winkeldecor.js';
import { schrijf } from './letters.js';

const inkt = '#1a1014', noot = '#3b2327', hout = '#5e3a2c', eik = '#8a5a3a';
const honing = '#b98a58', licht = '#e0bd86', room = '#f6e6c0', goud = '#ffd23f';

function vak(c, x, y, b, h, kleur) {
  c.fillStyle = kleur;
  c.fillRect(x, y, b, h);
}

function ovaal(c, x, y, r, h, kleur) {
  for (let j = -h; j <= h; j++) {
    const b = Math.round(r * Math.sqrt(1 - (j / (h + 0.3)) ** 2));
    vak(c, x - b, y + j, 2 * b + 1, 1, kleur);
  }
}

function kleed(c, x, y) {
  for (const [r, h, k] of [[69, 51, noot], [67, 49, honing], [64, 47, licht],
    [62, 45, '#7a2c12'], [59, 43, '#9e1b23'], [52, 38, '#7a2c12'],
    [50, 36, honing], [48, 34, '#9e1b23']]) ovaal(c, x, y, r, h, k);
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16;
    const px = x + Math.round(56 * Math.cos(a)), py = y + Math.round(40 * Math.sin(a));
    vak(c, px - 2, py, 5, 1, licht);
    vak(c, px, py - 1, 1, 3, licht);
  }
  for (const [dx, dy] of [[-16, -4], [-6, -12], [6, -12], [16, -4]]) ovaal(c, x + dx, y + dy, 4, 5, honing);
  ovaal(c, x, y + 6, 12, 8, honing);
  for (const k of [-1, 1]) ovaal(c, x + k * 8, y + 10, 7, 5, honing);
}

function plankenvloer(c, x, y, b, h) {
  vak(c, x, y, b, h, noot);
  for (let j = 0; j < h; j += 16) {
    for (let i = -j % 64; i < b; i += 64) {
      const px = Math.max(i, 0), w = Math.min(b, i + 64) - px - 1;
      const n = (i + j * 13 + 128) / 16;
      vak(c, x + px, y + j, w, 15, [eik, '#915737', '#865035'][n % 3]);
      vak(c, x + px, y + j, w, 1, honing);
      vak(c, x + px, y + j + 14, w, 1, hout);
      vak(c, x + px + 3, y + j + 4, 2, 2, hout);
      vak(c, x + px + 3, y + j + 6, 2, 1, honing);
      if (w > 32) {
        vak(c, x + px + 8 + n % 17, y + j + 3, w - 26, 1, '#e0bd8633');
        vak(c, x + px + 7, y + j + 9, 13 + n % 11, 1, '#3b232733');
      }
    }
  }
}

function wand(c, b, m) {
  for (let j = 0; j < m; j++) {
    const d = b / 2 + m - j;
    const kleur = j < 2 || j === m - 1 ? inkt : j < 5 ? eik : j < 8 ? noot :
      j === m - 6 ? honing : j >= m - 5 ? hout : '#7a2c12';
    vak(c, -d, j, d * 2, 1, kleur);
    vak(c, -d, j, 2, 1, inkt);
    vak(c, -d + 2, j, 2, 1, honing);
    if (j < 8 || j >= m - 6) continue;
    for (let x = -b / 2; x <= b / 2; x += 16) {
      const p = Math.round(x * (1 + (m - j) / b));
      vak(c, p, j, 2, 1, noot);
      vak(c, p + 2, j, 1, 1, eik);
    }
  }
  for (let j = 0; j < 12; j++) vak(c, -b / 2, m + j, b, 1, '#1a1014' + (72 - j * 6).toString(16).padStart(2, '0'));
}

function lamp(c, x, y, t, maat) {
  const sterkte = 0.56 + 0.05 * Math.sin(t / 9);
  gloed(c, x, y - maat / 3, maat * 1.65, sterkte);
  vak(c, x - 1, y - maat, 2, maat / 3, inkt);
  sprite(c, 'tuinsprites', Math.floor(t / 8) % 4, x, y, maat);
  gloed(c, x, y - maat / 3, maat / 2, 0.45);
}

export function achtergrondLiza(c, t) {
  plankenvloer(c, 0, 0, 640, 160);
  vak(c, 0, 0, 640, 160, '#3b232794');
  for (const x of [68, 202, 438, 572]) {
    vak(c, x - 11, 0, 22, 158, noot);
    vak(c, x - 8, 0, 16, 158, hout);
    vak(c, x - 7, 0, 2, 158, eik);
    lamp(c, x, 96, t + x, 96);
  }
}

export function tekenHuiskamer(c, spel) {
  const { x, y, breedte: b, hoogte: h } = kennel.vloer;
  const t = spel.minderBeweging ? 0 : spel.lichtTijd;
  plankenvloer(c, x, y, b, h);
  kleed(c, x + b / 2, y + 106);
  c.save();
  c.translate(x + b / 2, y + h / 2);
  for (let i = 0; i < 4; i++) {
    c.save();
    c.translate(0, -(i % 2 ? b : h) / 2 - kennel.muur);
    wand(c, i % 2 ? h : b, kennel.muur);
    c.restore();
    c.rotate(Math.PI / 2);
  }
  c.restore();
  for (const kant of [-1, 1]) {
    for (const dy of [15, h - 29]) {
      const px = x + b / 2 + kant * (b / 2 - 15);
      lamp(c, px, y + dy, t + px, 38);
    }
  }
}

export function houtenBalie(c, { x, y, breedte: b }) {
  const l = x - b / 2;
  vak(c, l + 1, y + 5, b, 16, '#1a101475');
  vak(c, l + 2, y - 9, b - 4, 26, inkt);
  vak(c, l + 4, y - 7, b - 8, 22, noot);
  for (let i = 6; i < b - 6; i += 12) {
    vak(c, l + i, y - 2, 10, 15, hout);
    vak(c, l + i, y + 1, 9, 11, eik);
    vak(c, l + i + 1, y + 1, 1, 11, honing);
  }
  vak(c, l, y - 18, b, 18, inkt);
  vak(c, l + 2, y - 16, b - 4, 14, hout);
  vak(c, l + 2, y - 16, b - 4, 10, honing);
  vak(c, l + 2, y - 12, b - 4, 1, eik);
  vak(c, l + 2, y - 6, b - 4, 1, licht);
  vak(c, x - 19, y - 3, 38, 17, inkt);
  vak(c, x - 18, y - 2, 36, 14, honing);
  vak(c, x - 16, y, 32, 10, noot);
  schrijf(c, 'LIZA', x, y + 1, 1, room);
  for (const kant of [-1, 1]) schrijf(c, '♥', x + kant * 39, y + 1, 1, licht);
  // Baliebel en gastenboek.
  ovaal(c, x + 44, y - 12, 7, 3, inkt);
  ovaal(c, x + 44, y - 15, 5, 4, goud);
  vak(c, x + 41, y - 17, 3, 2, room);
  vak(c, x + 43, y - 21, 3, 3, inkt);
  vak(c, x - 52, y - 20, 20, 12, noot);
  vak(c, x - 51, y - 19, 18, 8, room);
  vak(c, x - 43, y - 19, 1, 8, honing);
  for (const dx of [-50, -41]) for (const dy of [-17, -15]) vak(c, x + dx, y + dy, 6, 1, honing);
}
