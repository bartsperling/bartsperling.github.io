import { opening, proefrand, scherm, tegel, vloer } from '../data/instellingen.js';
import { schrijf } from './letters.js';
import { tekenLampen, verlicht } from './licht.js';
import { tekenSpeler } from './frietchinees.js';

const inkt = '#191420', donker = '#100e19', room = '#fff0cd', goud = '#ffcb47';
const midden = scherm.breedte / 2;
const deel = n => Math.max(0, Math.min(1, n));

function vak(ctx, x, y, b, h, kleur) {
  ctx.fillStyle = kleur;
  ctx.fillRect(Math.round(x), Math.round(y), b, h);
}

function ovaal(ctx, x, y, b, h, kleur) {
  for (let i = -h; i <= h; i++) {
    const w = Math.round(b * Math.sqrt(1 - (i / (h + 0.3)) ** 2));
    vak(ctx, x - w, y + i, 2 * w + 1, 1, kleur);
  }
}

function drup(ctx, x, y, lengte, dikte = 2) {
  vak(ctx, x - 1, y - lengte, 3, lengte, '#d57918');
  vak(ctx, x - 1, y - lengte, 2, lengte, goud);
  ovaal(ctx, x, y, dikte, dikte, '#a34717');
  ovaal(ctx, x, y - 1, dikte, dikte, '#ffa824');
  vak(ctx, x - 1, y - 2, 2, 2, room);
}

function logo(ctx) {
  const titel = 'DE ONTBINDING VAN DE';
  vak(ctx, midden - 161, 48, 322, 24, '#100e19cb');
  schrijf(ctx, titel, midden, 55, 2, donker);
  schrijf(ctx, titel, midden, 53, 2, room);
  for (const kant of [-1, 1]) {
    const x = midden + kant * 140;
    vak(ctx, x - 12, 59, 25, 2, '#c38744');
    vak(ctx, x - 4, 56, 9, 8, inkt);
    ovaal(ctx, x, 59, 3, 3, goud);
    vak(ctx, x - 1, 57, 2, 2, room);
  }
  // De onderkant van de letters is dikker en donkerder. De olie
  // loopt vanaf de voet van de F, de I en de laatste U naar beneden.
  for (const dx of [-3, 0, 3]) for (const dy of [-3, 10]) {
    schrijf(ctx, 'FRITUUR', midden + dx, 77 + dy, 7, donker);
  }
  for (const [dy, kleur] of [[7, '#74261d'], [4, '#c54e1e'], [0, goud]]) {
    schrijf(ctx, 'FRITUUR', midden, 77 + dy, 7, kleur);
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 77, scherm.breedte, 5);
  ctx.clip();
  schrijf(ctx, 'FRITUUR', midden, 77, 7, '#fff3a8');
  ctx.restore();
  for (const [dx, h] of [[-140, 11], [-47, 6], [91, 9]]) drup(ctx, midden + dx, 125 + h, h);
}

function knop(ctx, knop, actief) {
  const { y, naam } = knop;
  const b = opening.knopBreedte, h = opening.knopHoogte, x = midden - b / 2;
  vak(ctx, x - 3, y + 1, b + 6, h + 5, donker);
  vak(ctx, x, y - 2, b, h + 10, donker);
  vak(ctx, x, y + 4, b, h, actief ? '#ad481c' : '#102333');
  vak(ctx, x, y, b, h, actief ? '#f59b1c' : '#386072');
  vak(ctx, x + 2, y + 1, b - 4, h - 4, actief ? goud : '#213747');
  vak(ctx, x + 2, y + 1, b - 4, 2, actief ? '#fff3a8' : '#65838b');
  for (const kant of [-1, 1]) {
    const cx = midden + kant * (b / 2 - 9);
    vak(ctx, cx - 2, y + 14, 4, 4, actief ? '#ae531b' : '#0d1822');
    vak(ctx, cx - 1, y + 14, 2, 2, actief ? room : '#b98a58');
    if (actief) schrijf(ctx, kant < 0 ? '→' : '←', cx + 24 * kant, y + 9, 2, room);
  }
  schrijf(ctx, naam, midden, y + 9, 2, actief ? inkt : room);
}

export function tekenTitel(ctx, staat, spel, achtergrond) {
  const tijd = spel.minderBeweging ? 0 : staat.tijd;
  ctx.drawImage(achtergrond, 0, 0);
  tekenLampen(ctx, spel, !spel.minderBeweging);
  verlicht(ctx, spel, !spel.minderBeweging);
  vak(ctx, 0, 0, scherm.breedte, scherm.hoogte, '#100e193d');
  if (staat.stand === 'uit') {
    vak(ctx, 0, 0, scherm.breedte, scherm.hoogte, '#100e19b8');
    schrijf(ctx, 'SPEL AFGESLOTEN', midden, scherm.hoogte / 2 - 34, 3, goud);
    schrijf(ctx, 'SLUIT DIT TABBLAD OF DRUK OP ENTER', midden, scherm.hoogte / 2 + 14, 1, room);
    return;
  }
  ctx.save();
  ctx.translate(0, proefrand * tegel);
  ctx.save();
  ctx.translate(0, -18);
  logo(ctx);
  ctx.restore();
  ovaal(ctx, midden, 205, 37, 6, '#100e1980');
  ctx.save();
  ctx.translate(midden, 190);
  ctx.scale(2, 2);
  tekenSpeler(ctx, spel.speler, { naam: 'rust', beeld: tijd % 225 > 215 ? 3 : 0,
    adem: Math.round(Math.sin(tijd / 16)) });
  ctx.restore();
  opening.knoppen.forEach((k, i) => knop(ctx, k, i === staat.keuze));
  ctx.restore();
  schrijf(ctx, '↑↓ KIEZEN    ENTER / A    ' + staat.melding, midden, scherm.hoogte - 18, 1, room);
}

// De vetlaag gebruikt het silhouet van het actuele animatiebeeld.
// Daardoor blijft het vet ook bij de klap op het schort en het hoofd.
let laag;
function bedekt(ctx, speler, pose, nat, tijd) {
  if (!laag) {
    const vel = document.createElement('canvas');
    vel.width = vel.height = 64;
    laag = vel.getContext('2d');
    laag.imageSmoothingEnabled = false;
  }
  laag.clearRect(0, 0, 64, 64);
  laag.save();
  laag.translate(32, 48);
  tekenSpeler(laag, speler, pose);
  laag.restore();
  laag.save();
  laag.globalCompositeOperation = 'source-atop';
  laag.globalAlpha = nat * 0.52;
  vak(laag, 0, 0, 64, 64, '#ffb01c');
  for (let i = 0; i < 10; i++) {
    const x = 17 + 3 * i;
    const eind = Math.round(9 + nat * (9 + i * 19 % 28) + 2 * Math.sin(tijd / 7 + i));
    laag.globalAlpha = nat * 0.77;
    vak(laag, x, 0, 3, eind, i % 2 ? '#f79915' : '#ffcc31');
    vak(laag, x, eind - 1, 2, 2, goud);
    vak(laag, x, eind - 4, 1, 2, '#fff3a8');
  }
  laag.globalAlpha = nat;
  vak(laag, 20, 15, 20, 2, '#fff3a8');
  vak(laag, 25, 13, 7, 2, room);
  laag.restore();
  ctx.drawImage(laag.canvas, -32, -48);
}

function houding(tijd) {
  const na = tijd - opening.inslag;
  if (na < 0) return { naam: 'schrik', beeld: 0 };
  if (na < 8) return { naam: 'rol-omlaag', beeld: 4, druk: Math.max(0, 7 - na) };
  if (na < 18) return { naam: 'rol-omlaag', beeld: 5 };
  if (tijd < opening.opstaan) return { naam: 'rol-omlaag', beeld: na < 25 ? 1 : 0 };
  const t = tijd - opening.opstaan;
  return { naam: 'krabben', beeld: 0, adem: 0, tijd: t };
}

function afdruipen(ctx, tijd) {
  // Eerst uitrekken, dan loslaten. Na de vrije val blijft een platte
  // glimmende druppel tussen de al aanwezige oliespetters liggen.
  const sporen = [[-11, -9, 4], [9, -23, 12], [-6, -29, 21], [11, -6, 32], [-12, -9, 44], [4, -26, 52]];
  for (const [x, y, begin] of sporen) {
    const t = tijd - begin;
    if (t < 0 || t > 33) continue;
    const trek = Math.min(t, 12);
    const val = Math.max(0, t - 12);
    const lengte = Math.min(9, Math.round(trek * 0.7));
    const punt = y + lengte + 0.24 * val * val;
    if (punt < 8) drup(ctx, x, punt, Math.max(0, lengte - val * 2), 2);
    else {
      ctx.save();
      ctx.globalAlpha = deel((33 - t) / 9);
      ovaal(ctx, x, 9, 4, 1, '#f59b1c');
      vak(ctx, x - 2, 8, 3, 1, room);
      ctx.restore();
    }
  }
}

function opspatten(ctx, na) {
  // Bij de inslag schiet het vet in twee waaiers langs de schouders.
  for (const kant of [-1, 1]) for (let i = 0; i < 8; i++) {
    const t = (na - i % 4) / (14 + i);
    if (t < 0 || t >= 1) continue;
    const x = kant * (10 + t * (16 + (i * 13 + kant * 5) % 31));
    const y = 6 - 4 * (10 + i * 4) * t * (1 - t);
    drup(ctx, x, y, Math.round(4 * Math.abs(1 - 2 * t)), i % 2 + 1);
  }
}

export function binnenvallen(ctx, spel, tijd, kamerbeeld) {
  const { speler } = spel;
  const t = deel(tijd / opening.inslag);
  const na = tijd - opening.inslag;
  const uit = deel((tijd - opening.opstaan - 39) / (opening.duur - opening.opstaan - 39));
  const schaal = 1 + (opening.dichtbij - 1) * (1 - uit * uit * (3 - 2 * uit));
  const val = Math.round((t * t - 1) * vloer.hoogte / 2);
  const stuiter = na > 0 && na < 13 ? -Math.round(6 * Math.sin(Math.PI * na / 13)) : 0;
  ctx.save();
  vak(ctx, 0, 0, scherm.breedte, scherm.hoogte, inkt);
  ctx.translate(midden, scherm.hoogte / 2);
  ctx.scale(schaal, schaal);
  ctx.translate(-speler.x, -speler.y);
  // De laatste beelden gaan over in de normale belichting van de speler.
  const klaar = deel((uit - 0.64) / 0.36);
  kamerbeeld(klaar > 0);
  ctx.globalAlpha = 1 - klaar;
  ctx.translate(speler.x, speler.y);
  ovaal(ctx, 0, 8, Math.round(4 + 10 * t * t), 3, '#19142088');
  ctx.translate(0, val + stuiter);
  if (na < 0) {
    for (let i = 0; i < 9; i++) {
      const hoogte = 12 + (tijd * 2 + i * 21) % 46;
      drup(ctx, i * 4 - 16, -hoogte, 4 + i % 5, 1 + i % 2);
    }
  } else if (na < 25) opspatten(ctx, na);
  bedekt(ctx, speler, houding(tijd), 1 - deel((na - 8) / 95), tijd);
  if (tijd >= opening.opstaan) afdruipen(ctx, tijd - opening.opstaan);
  ctx.restore();
}
