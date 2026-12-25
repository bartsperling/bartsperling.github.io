import { tegel } from '../data/instellingen.js';
import { doorgang, soortenKamer } from '../data/verdiepingen.js';
import { plaatje, sprite } from './plaatjes.js';

const rand = '#1a1014', staal = '#1f3a4d', glans = '#3b7a8c';
const koper = '#b98a58', brons = '#8a5a3a', licht = '#e0bd86';
const half = doorgang.breedte / 2;

function balk(ctx, x, y, b, h, kleur) {
  ctx.fillStyle = kleur;
  ctx.fillRect(x, y, b, h);
}

// Zeven pixels breed, zodat ook een volle kaart dezelfde tekens houdt.
export function pictogram(ctx, icoon, x, y, kleur) {
  ctx.fillStyle = kleur;
  for (const [rij, bits] of icoon.entries()) {
    for (let i = 0; i < 7; i++) if (bits & (64 >> i)) ctx.fillRect(x - 3 + i, y - 3 + rij, 1, 1);
  }
}

function klink(ctx, x, y) {
  balk(ctx, x - 1, y - 1, 3, 3, rand);
  balk(ctx, x - 1, y - 1, 2, 2, koper);
  balk(ctx, x - 1, y - 1, 1, 1, '#f6e6c0');
}

// Lokaal ligt de doorgang altijd boven. De planken lopen door onder de
// schuif. Het licht op de dorpel wordt smaller terwijl die zakt.
function drempel(ctx, stand, loopt) {
  const plank = plaatje('vloer');
  balk(ctx, -half, 0, 2 * half, tegel, '#5e3a2c');
  if (plank) ctx.drawImage(plank, -half, 0, half * 2, tegel);
  for (let y = 0; y < tegel; y++) {
    ctx.globalAlpha = (loopt ? 0.62 : 0.98) * (1 - y / tegel) ** 0.65;
    balk(ctx, -half, y, half * 2, 1, '#100e19');
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 6; i++) {
    ctx.globalAlpha = (6 - i) / 30 * (1 - stand);
    const b = half + i;
    balk(ctx, -b, tegel + i * 2, 2 * b, 2, '#f59b1c');
  }
  ctx.globalAlpha = 1;
  balk(ctx, -half, 29, half * 2, 3, '#3b2327');
  balk(ctx, -half, 30, half * 2, 1, stand ? brons : licht);
  if (!stand && !loopt) {
    for (let n = 0; n < 4; n++) for (const kant of [-1, 1]) {
      balk(ctx, kant * n * 2 - 1, 19 + n, 3, 2, '#3b2327');
      balk(ctx, kant * n * 2 - 1, 18 + n, 3, 2, '#ffd23f');
    }
  }
}

const roze = '#ff8fa3', bes = '#9e1b23', room = '#fffaf0', goud = '#ffd23f';

function kussendeur(ctx, stand) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(-half, 0, half * 2, tegel);
  ctx.clip();
  ctx.translate(0, Math.round(26 * (stand - 1)));
  balk(ctx, -half, 4, 2 * half, 28, rand);
  // Gestikte ruiten lopen smaller naar de dorpel toe.
  for (let y = 5; y < 31; y++) {
    for (let x = -half; x < half; x++) {
      const dx = Math.abs((x * (0.9 + y / 180) + 60) % 12 - 6);
      const dy = Math.abs((y + 3) % 10 - 5);
      const naad = Math.abs(dx + dy * 1.2 - 6);
      const kleur = y === 30 || naad < 0.63 ? '#c4496b'
        : y > 27 || naad < 1.6 ? '#eb6688' : (y > 5 && (y + 3) % 5 === 1) ? '#ffc3c4' : roze;
      balk(ctx, x, y, 1, 1, kleur);
    }
  }
  for (const [x, y] of [[-13, 12], [13, 12], [-13, 22], [13, 22], [-19, 17], [19, 17]]) {
    balk(ctx, x - 1, y - 1, 3, 3, bes);
    balk(ctx, x - 1, y - 1, 2, 2, room);
  }
  // Het hart en het sleutelgat zitten in het kussen, in hetzelfde vlak als de deur.
  const rijen = [6, 8, 9, 10, 10, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
  for (const [i, b] of rijen.entries()) {
    const y = 13 + i;
    balk(ctx, -b - 1, y, b * 2 + 2, 3, rand);
    balk(ctx, -b, y, b * 2, 2, i > 8 ? '#f59b1c' : goud);
    if (i < 2) balk(ctx, -2 + i, y, 4 - 2 * i, 2, bes);
    if (i === 2) balk(ctx, -7, y, 4, 1, room);
  }
  balk(ctx, -2, 16, 4, 5, rand);
  balk(ctx, -3, 17, 6, 3, rand);
  balk(ctx, -1, 20, 2, 4, rand);
  balk(ctx, -2, 23, 4, 1, rand);
  ctx.restore();
}

function zachteStijl(ctx) {
  for (let y = 0; y < tegel; y++) {
    const x = half - 2 + Math.floor((tegel - y) / 9);
    const rond = y % 10 === 0 || y === 31 ? 2 : 0;
    balk(ctx, x - 2, y, 13, 1, rand);
    balk(ctx, x - 1, y, 11, 1, bes);
    balk(ctx, x + rond, y, 8 - rond * 2, 1, roze);
    if (!rond) balk(ctx, x + 2, y, 2, 1, '#ffc3c4');
    if (y % 10 === 2) balk(ctx, x + 2, y, 4, 1, room);
  }
}

function schuif(ctx, stand, winkel) {
  if (winkel) return kussendeur(ctx, stand);
  const bodem = 6 + Math.round(26 * stand);
  ctx.save();
  ctx.beginPath();
  ctx.rect(-half, 0, half * 2, tegel + 2);
  ctx.clip();
  ctx.translate(0, bodem);
  balk(ctx, -half, 0, half * 2, 3, '#1a101494');
  for (let rij = -32; rij < -6; rij += 7) {
    balk(ctx, -half, rij, half * 2, 7, rand);
    balk(ctx, -half, rij, half * 2, 5, staal);
    balk(ctx, -half, rij, half * 2, 1, glans);
    balk(ctx, -17, rij + 1, 14, 1, '#f6e6c035');
    for (const x of [-18, 18]) klink(ctx, x, rij + 3);
  }
  balk(ctx, -half, -6, half * 2, 6, rand);
  balk(ctx, -half, -5, half * 2, 3, brons);
  for (let x = -half; x < half; x += 8) {
    for (let i = 0; i < 3; i++) balk(ctx, x + i, -5 + i, 4, 1, '#3b2327');
  }
  balk(ctx, -half, -6, half * 2, 1, licht);
  ctx.restore();
}

function hangslot(ctx, tijd, rustig) {
  const t = (tijd ?? 0) / doorgang.sleutel;
  const weg = Math.max(0, (t - 1) * 2);
  if (weg >= 1) return;
  ctx.save();
  ctx.globalAlpha *= 1 - weg;
  if (!rustig) ctx.translate(Math.round(weg * 8), Math.round(weg * weg * 13 - 3 * Math.sin(t * Math.PI)));
  if (!sprite(ctx, 'uitpakken', 4 + Math.min(3, Math.floor(t * 4)), 0, 10, 24)) {
    balk(ctx, -5, -5, 10, 10, rand);
    balk(ctx, -4, -4, 8, 8, koper);
    balk(ctx, -4, -4, 8, 1, licht);
    balk(ctx, -2, -3, 4, 3, rand);
    balk(ctx, -1, 0, 2, 3, rand);
  }
  if (tijd !== null && t < 0.65) {
    ctx.save();
    ctx.translate(-Math.round(11 * (1 - t)), -Math.round(6 * (1 - t)));
    if (!rustig) ctx.rotate(t * Math.PI);
    sprite(ctx, 'vondsten', 4, 0, 9, 18);
    ctx.restore();
  }
  if (t > 0.4) sprite(ctx, 'winkel', 6, 8, 0, 8 + Math.round(10 * Math.sin(Math.PI * (t - 0.4) / 1.1)));
  ctx.restore();
}

function stijl(ctx, aan, kleur) {
  for (let y = 0; y < tegel; y++) {
    const x = half - 2 + Math.floor((tegel - y) / 9);
    balk(ctx, x - 2, y, 13, 1, rand);
    balk(ctx, x, y, 9, 1, staal);
    balk(ctx, x, y, 2, 1, glans);
    balk(ctx, x + 3, y, 1, 1, '#1a1014');
    balk(ctx, x + 5, y, 2, 1, y < 24 ? koper : brons);
  }
  for (const [x, y] of [[half + 1, 2], [half - 2, 25]]) {
    balk(ctx, x - 3, y - 1, 15, 10, rand);
    balk(ctx, x - 2, y, 13, 7, staal);
    balk(ctx, x - 2, y, 13, 2, glans);
    balk(ctx, x + 1, y, 7, 1, '#f6e6c060');
    klink(ctx, x + 4, y + 4);
  }
  balk(ctx, half + 1, 12, 6, 11, rand);
  balk(ctx, half + 2, 13, 4, 8, aan ? kleur : '#9e1b23');
  balk(ctx, half + 3, 14, 2, 5, aan ? '#fffaf0' : '#e8361c');
}

// Bij de bovenste deur staat de speler met zijn hoofd voor het slot.
// Laat de sleutel en de openspringende beugel vóór de speler zien.
export function tekenSlot(ctx, spel) {
  const slot = spel.ontsluiten;
  if (!slot) return;
  const deur = spel.deuren.find(d => d.id === slot.id);
  const d = 1.5 * tegel - 20;
  ctx.save();
  ctx.translate(deur.ingang.x + d * deur.x, deur.ingang.y + d * deur.y);
  if (deur.y < 0 && !spel.minderBeweging) ctx.translate(Math.round(15 * Math.min(1, slot.tijd / 5)), 0);
  if (deur.soort === 'winkel') {
    const t = slot.tijd / doorgang.sleutel;
    if (t <= 1.25) {
      ctx.rotate(Math.atan2(deur.x, -deur.y));
      ctx.rotate(Math.min(1, t) * Math.PI / 2);
      sprite(ctx, 'vondsten', 4, 0, 10, 22);
      if (t > 0.45) sprite(ctx, 'winkel', 6, 7, 1, 12);
    }
  } else hangslot(ctx, slot.tijd, spel.minderBeweging);
  ctx.restore();
}

export function tekenDeur(ctx, deur, stand, loopt) {
  const type = soortenKamer[deur.soort];
  const hoek = Math.atan2(deur.x, -deur.y);
  ctx.save();
  const muur = deur.muur ?? tegel;
  const d = tegel / 2 + muur;
  ctx.translate(deur.ingang.x + deur.x * d, deur.ingang.y + deur.y * d);
  ctx.rotate(hoek);
  ctx.scale(1, muur / tegel);
  drempel(ctx, stand, loopt);
  if (!loopt) schuif(ctx, stand, deur.soort === 'winkel');
  for (const kant of [1, -1]) {
    ctx.save();
    ctx.scale(kant, 1);
    if (deur.soort === 'winkel') zachteStijl(ctx);
    else stijl(ctx, stand === 0, type.kleur);
    ctx.restore();
  }
  if (!loopt) {
    balk(ctx, -half, 0, 2 * half, 6, rand);
    const winkel = deur.soort === 'winkel';
    balk(ctx, -half, 1, 2 * half, 3, winkel ? roze : staal);
    balk(ctx, -half, 1, 2 * half, 1, winkel ? room : glans);
    for (const x of [-15, 15]) klink(ctx, x, 3);
    if (deur.slot && !winkel) {
      ctx.save();
      ctx.translate(0, 20);
      ctx.rotate(-hoek);
      hangslot(ctx, null, true);
      ctx.restore();
    }
    if (type.icoon) {
      ctx.translate(0, 6);
      ctx.rotate(-hoek);
      balk(ctx, -8, -6, 16, 13, rand);
      balk(ctx, -7, -5, 14, 11, type.kleur);
      balk(ctx, -6, -4, 12, 9, '#3b2327');
      pictogram(ctx, type.icoon, 0, 0, type.kleur);
    }
  }
  ctx.restore();
}
