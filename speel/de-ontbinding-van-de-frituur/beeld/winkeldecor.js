import { winkel } from '../data/economie.js';
import { scherm } from '../data/instellingen.js';
import { vierWanden } from './kamer.js';
import { plaatje, sprite } from './plaatjes.js';
import { schrijf } from './letters.js';
import { glinstering, schaduw } from './vondsten.js';

export function stuk(ctx, naam, x, y, b, h) {
  const bron = plaatje('patatty-' + naam);
  if (bron) ctx.drawImage(bron, Math.round(x), Math.round(y), b ?? bron.width, h ?? bron.height);
}

export function gloed(ctx, x, y, straal, sterkte, kleur = '#ffae45') {
  ctx.save();
  ctx.globalAlpha *= sterkte;
  ctx.globalCompositeOperation = 'screen';
  const licht = ctx.createRadialGradient(x, y, 0, x, y, straal);
  licht.addColorStop(0, kleur);
  licht.addColorStop(1, kleur + '00');
  ctx.fillStyle = licht;
  ctx.fillRect(x - straal, y - straal, 2 * straal, 2 * straal);
  ctx.restore();
}

// Iedere pit heeft een eigen ritme. Het kleine dipje verzwakt ook de lichtvlek op de muur.
function lamp(ctx, x, y, maat, t, fase, licht) {
  const tijd = t + fase;
  const hoek = Math.sin(tijd / 51) * 0.035;
  const pit = y + maat * 0.69;
  const px = x - Math.round((pit - y) * hoek);
  const dip = tijd % 367;
  const kracht = 0.84 + 0.07 * Math.sin(tijd / 7) + 0.06 * Math.sin(tijd / 3.2)
    - (dip > 294 && dip < 304 ? 0.28 : 0);
  if (licht) gloed(ctx, px, pit + 14, maat * 1.5, 0.53 * kracht);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(hoek);
  sprite(ctx, 'patatty-decor', 0, 0, maat - Math.round(maat * 0.08), maat);
  ctx.restore();
  if (licht) gloed(ctx, px, pit, maat * 0.55, kracht, '#ffdc89');
}

function slinger(ctx, van, tot, y, boog, aantal, t, licht) {
  const stap = (tot - van) / aantal;
  ctx.fillStyle = '#391620';
  for (let x = van; x < tot; x++) {
    ctx.fillRect(x, y + Math.round(boog * Math.sin(Math.PI * (x - van) / (tot - van))), 1, 2);
  }
  for (let i = 0; i < aantal; i++) {
    const x = Math.round(van + (i + 0.5) * stap);
    const voet = y + Math.round(boog * Math.sin(Math.PI * (i + 0.5) / aantal)) + 8;
    sprite(ctx, 'winkel', 7, x, voet, 11);
    if (licht) gloed(ctx, x, voet - 4, 12, 0.47 + 0.27 * Math.sin(t / 22 - i), '#ff9097');
  }
}

function pot(ctx, x, plank, maat, t) {
  const stand = [3, 3, 4, 4, 3, 5, 3, 3, 3, 3, 5, 5, 3, 4][Math.floor(t / 13) % 14];
  schaduw(ctx, x, plank, maat * 0.2);
  sprite(ctx, 'patatty-decor', stand, x, plank + maat * 0.31, maat);
}

// Dezelfde projectie en hoeknaden als in de voorraadkast. Alleen de
// vloer en de vier getegelde vlakken zijn vast. Alle decor staat los.
let basis;
function maakSalon() {
  const { x, y, breedte, hoogte } = winkel.vloer;
  const vel = document.createElement('canvas');
  vel.width = scherm.breedte;
  vel.height = scherm.hoogte;
  const ctx = vel.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const tegels = document.createElement('canvas');
  tegels.width = 96;
  tegels.height = 32;
  const wand = tegels.getContext('2d');
  wand.imageSmoothingEnabled = false;
  stuk(wand, 'behang', 0, 0, 96, 17);
  stuk(wand, 'lijst', 0, 17, 96, 15);
  // De twee posters worden als onderdeel van de wand geprojecteerd.
  const papier = document.createElement('canvas');
  papier.width = breedte;
  papier.height = 18;
  const druk = papier.getContext('2d');
  druk.imageSmoothingEnabled = false;
  for (const kant of [-1, 1]) {
    sprite(druk, 'patatty-posters', kant < 0 ? 0 : 2, breedte / 2 + kant * 48, 18, 16);
  }
  ctx.fillStyle = '#915665';
  ctx.fillRect(x, y, breedte, hoogte);
  stuk(ctx, 'tapijt', x, y, breedte, hoogte);
  ctx.fillStyle = '#ac51789c';
  ctx.fillRect(x, y, breedte, hoogte);
  vierWanden(ctx, winkel.vloer, {
    tegels, posters: [papier], diepte: winkel.muur,
    dek: ['#1a1014', '#7b3246', '#eba76b', '#a34351', '#321b28'],
    voet: ['#5b2228', '#1a1014'],
  });
  return vel;
}

function knuffel(ctx, vak, x, voet, maat, hoek = 0) {
  schaduw(ctx, x, voet, maat * 0.31);
  ctx.save();
  ctx.translate(x, voet);
  ctx.rotate(hoek);
  sprite(ctx, 'patatty-knuffels', vak, 0, Math.round(maat * 0.09), maat);
  ctx.restore();
}

export function tekenSalon(ctx, spel) {
  const { x, y, breedte, hoogte } = winkel.vloer;
  const midden = scherm.breedte / 2, rechts = x + breedte, onder = y + hoogte;
  const t = spel.minderBeweging ? 0 : spel.lichtTijd;
  ctx.save();
  basis ??= maakSalon();
  ctx.drawImage(basis, 0, 0);
  if (spel.lamplicht !== false) {
    gloed(ctx, midden, y + hoogte * 0.43, breedte * 0.7, 0.25, '#ffb290');
  }

  // Een lik mayo bij het uiteinde van de balie en een drup bij het kussen.
  const { x: bx, y: by, kant } = spel.balie;
  ctx.globalAlpha = 0.72;
  sprite(ctx, 'patatty-knuffels', 7, bx + (kant ? -kant * 9 : 41), by + (kant ? 52 : 25), 22);
  sprite(ctx, 'patatty-knuffels', 6, x + 36, onder - 34, 15);
  ctx.globalAlpha = 1;

  // De knuffels zitten laag in de hoeken, vrij van alle drempels.
  const golf = Math.sin(t / 37);
  knuffel(ctx, 3, x + 16, onder - 14, 30, golf * 0.035);
  knuffel(ctx, 5, x + 29, onder - 10, 18, -golf * 0.045);
  const friet = [0, 1, 0, 2, 0][Math.min(4, Math.floor(t % 198 / 12))];
  knuffel(ctx, friet, rechts - 16, onder - 13, 30);
  const kop = onder + winkel.muur + 11;
  schrijf(ctx, 'PATATTY-CHAN', midden, kop, 2, '#ffabc2');
  for (const kant of [-1, 1]) sprite(ctx, 'winkel', 7, midden + kant * 86, kop + 14, 14);
  ctx.restore();
}

export function achterToonbank(ctx, spel) {
  const t = spel.minderBeweging ? 0 : spel.lichtTijd;
  const kijk = spel.minderBeweging ? 0 : spel.snackkaart.kijk;
  const licht = spel.lamplicht !== false;
  stuk(ctx, 'wand', -3 - kijk, 0, 646, 180);
  ctx.fillStyle = '#2c0e33a0';
  ctx.fillRect(0, 0, 640, 180);
  ctx.save();
  ctx.translate(-Math.round(2 * kijk), 0);
  slinger(ctx, 147, 320, -4, 21, 7, t, licht);
  slinger(ctx, 320, 493, -4, 21, 7, t + 39, licht);
  sprite(ctx, 'patatty-posters', 0, 87, 118, 79);
  stuk(ctx, 'foto', 505, 12, 92, 86);
  ctx.fillStyle = '#33112431';
  ctx.fillRect(-6, 0, 652, 180);
  if (!spel.minderBeweging) glinstering(ctx, 511, 18, Math.min(1, t % 310 / 24), 12);
  ctx.restore();

  ctx.save();
  ctx.translate(-Math.round(3 * kijk), 0);
  stuk(ctx, 'plank', 4, 161, 195, 12);
  stuk(ctx, 'plank', 467, 131);
  stuk(ctx, 'plank', 467, 170);
  for (let i = 0; i < 4; i++) stuk(ctx, 'mayo', 526 + i * 19, 104, 12, 27);
  for (let i = 0; i < 3; i++) stuk(ctx, 'friet', 496 + i * 31, 139, 31, 31);
  sprite(ctx, 'patatty-decor', 6, 489, 142, 54);
  sprite(ctx, 'patatty-decor', 7, 152, 180, 90);
  pot(ctx, 53, 161, 81, t);
  pot(ctx, 606, 170, 61, t + 95);
  for (const kant of [-1, 1]) {
    lamp(ctx, 320 + kant * 142, -3, 82, t, kant < 0 ? 23 : 184, licht);
  }
  ctx.restore();
  if (licht) gloed(ctx, 320, 122, 159, 0.5, '#ff5376');
}
