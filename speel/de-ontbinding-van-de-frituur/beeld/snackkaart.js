import { waren, winkel } from '../data/economie.js';
import { scherm } from '../data/instellingen.js';
import { bezwaar } from '../spelregels/economie.js';
import { sprite } from './plaatjes.js';
import { schrijf } from './letters.js';
import { tekenItem, uitleg as itemUitleg } from './items.js';
import { kaartje, vergelijk } from './presentatie.js';
import { perNummer } from '../data/itemregels.js';
import { icoon, schaduw, tekenVondst } from './vondsten.js';
import { achterToonbank, gloed, stuk } from './winkeldecor.js';

const inkt = '#2c1220', room = '#fff0cd', goud = '#ffcb47', roze = '#ffa4c3';

function gezicht(t, juich) {
  if (juich) return juich > winkel.juichen * 0.39 ? 4 : 5;
  const knipper = t % 187;
  if (knipper >= 174 && knipper < 185) return knipper >= 177 && knipper < 182 ? 2 : 1;
  return t % 417 > 285 && t % 417 < 354 ? 3 : 0;
}

// De jurk verdwijnt achter het blad. Alleen de onderste zes pixelrijen
// van de twee ellebogen liggen ervoor, bij alle zes de houdingen.
export function leunOpBalie(ctx, pose, schuif = 0) {
  if (!sprite(ctx, 'patatty-dichtbij', pose, 320 + schuif, 192)) schrijf(ctx, 'PATATTY-CHAN', 320 + schuif, 96, 2, roze);
  stuk(ctx, 'blad', 0, 180);
  ctx.save();
  ctx.translate(schuif, 0);
  for (const x of [289, 360]) schaduw(ctx, x, 185, 13);
  ctx.beginPath();
  const rijen = [[55, 75, 126, 147], [56, 75, 127, 147], [57, 74, 128, 146],
    [58, 73, 129, 145], [59, 72, 130, 144], [60, 70, 131, 143]];
  for (const [i, [a, b, c, d]] of rijen.entries()) {
    ctx.rect(224 + a, 180 + i, b - a, 1);
    ctx.rect(224 + c, 180 + i, d - c, 1);
  }
  ctx.clip();
  sprite(ctx, 'patatty-dichtbij', pose, 320, 192);
  ctx.restore();
}

function dichtbij(ctx, spel) {
  const t = spel.minderBeweging ? 0 : spel.lichtTijd;
  const schuif = spel.minderBeweging ? 0 : -Math.round(4 * spel.snackkaart.kijk);
  const x = 320 + schuif;
  leunOpBalie(ctx, gezicht(t, spel.juich), schuif);
  for (const kant of [-1, 1]) {
    const fase = (t + 270 + kant * 52) % (spel.juich ? 47 : 138) / (spel.juich ? 47 : 138);
    if (!spel.juich && fase > 0.67) continue;
    const deel = spel.juich ? fase : fase / 0.67;
    const px = x + kant * (82 + 17 * deel + 4 * Math.sin(deel * 7));
    const py = 116 - 69 * deel;
    ctx.save();
    ctx.globalAlpha *= Math.sin(Math.PI * deel);
    sprite(ctx, 'winkel', 7, px, py, (spel.juich ? 18 : 11) + 6 * deel);
    ctx.restore();
  }
}

function etiket(ctx, waar, gekozen, x) {
  const korting = waar.prijs < waar.normaal;
  const kleur = waar.verkocht ? '#b69792' : korting ? roze : goud;
  const b = waar.verkocht ? 66 : korting ? 72 : 54;
  ctx.fillStyle = gekozen ? room : '#65212a';
  ctx.fillRect(x - b / 2, 229, b, 22);
  ctx.fillStyle = inkt;
  ctx.fillRect(x - b / 2 + 2, 231, b - 4, 18);
  if (waar.verkocht) schrijf(ctx, 'VERKOCHT', x, 236, 1, kleur);
  else {
    if (korting) schrijf(ctx, 'HALF', x - 16, 236, 1, roze);
    schrijf(ctx, String(waar.prijs), x + (korting ? 6 : -9), 233, 2, kleur);
    icoon(ctx, 'frikandel', x + (korting ? 21 : 9), 249, 18);
  }
}

function artikelen(ctx, spel) {
  const kaart = spel.snackkaart;
  const t = spel.lichtTijd;
  const kijk = spel.minderBeweging ? 0 : Math.round(3 * kaart.kijk);
  for (const [i, waar] of spel.winkel.entries()) {
    const gekozen = kaart.keuze === i;
    const x = [96, 228, 412, 544][i] - kijk;
    if (gekozen) {
      const golf = spel.minderBeweging ? 0 : Math.round(2 * Math.sin(t / 10) + 6 * kaart.wissel / winkel.keuzeDuur);
      gloed(ctx, x, 210, 54, 0.7);
      for (const kant of [-1, 1]) {
        const px = x + kant * (42 + golf);
        schrijf(ctx, kant < 0 ? '→' : '←', px, 198, 2, inkt);
        schrijf(ctx, kant < 0 ? '→' : '←', px, 196, 2, room);
      }
    }
    if (!waar.verkocht) {
      ctx.save();
      ctx.translate(x, 222);
      const maat = gekozen ? 1.94 : 1.65;
      ctx.scale(maat, maat);
      if (waar.nr) tekenItem(ctx, waar.nr, 0, 0, t + i * 41, spel.minderBeweging, 28);
      else tekenVondst(ctx, waar.soort, 0, 0, t + i * 41, spel.minderBeweging);
      ctx.restore();
    }
    etiket(ctx, waar, gekozen, x);
  }
}

function voorkant(ctx, spel) {
  const { keuze, fout } = spel.snackkaart;
  const waar = spel.winkel[keuze];
  const artikel = waar.nr ? perNummer.get(waar.nr) : waren[waar.soort];
  const uitleg = waar.nr ? itemUitleg(artikel) : artikel.uitleg ?? winkel.uitleg[waar.soort];
  const reden = waar.verkocht ? 'VERKOCHT' : bezwaar(spel.speler, waar);
  const nieuw = kaartje(spel.speler, waar);
  const ruil = !waar.verkocht && nieuw.oud;
  const status = reden ?? (ruil ? 'E / RB  RUILEN' : 'E / RB  KOPEN');
  stuk(ctx, 'paneel', 0, 254);
  if (ruil) {
    const open = Math.min(1, (spel.snackkaart.tijd - winkel.overgang / 2) / winkel.keuzeDuur,
      1 - spel.snackkaart.wissel / winkel.keuzeDuur);
    vergelijk(ctx, spel, nieuw, 254, 262, open);
  } else {
    schrijf(ctx, artikel.naam.toUpperCase(), 224, 272, artikel.naam.length > 21 ? 2 : 3, room);
    schrijf(ctx, uitleg, 224, 300, uitleg.length > 32 ? 1 : 2, roze);
    ctx.fillStyle = '#945044';
    ctx.fillRect(428, 270, 2, 49);
  }
  const geld = ruil ? 546 : 520;
  icoon(ctx, 'frikandel', geld - 24, 295, 30);
  schrijf(ctx, String(spel.speler.munten), geld + 14, 270, 3, goud);
  schrijf(ctx, 'MUNTEN', geld, 301, 1, room);
  schrijf(ctx, '← →  KIEZEN', 118, 327, 2, room);
  const dx = fout && !spel.minderBeweging ? Math.round(Math.sin(fout) * 3) : 0;
  schrijf(ctx, status, 320 + dx, 327, status.length > 19 ? 1 : 2, fout ? '#ff725b' : reden ? roze : goud);
  schrijf(ctx, 'ESC / B  TERUG', 522, 327, 2, room);
}

function tekstbalk(ctx, spel, praatje) {
  const klaar = praatje.aantal === praatje.tekst.length;
  const t = spel.minderBeweging ? 0 : spel.lichtTijd;
  const regels = praatje.tekst.slice(0, praatje.aantal).split('\n');
  stuk(ctx, 'paneel', 38, 229, 564, 97);
  ctx.fillStyle = inkt;
  ctx.fillRect(48, 239, 544, 77);
  const pose = klaar ? 3 : t % 18 < 5 ? 5 : gezicht(t, 0);
  sprite(ctx, 'patatty-dichtbij', pose, 93, 318, 84);
  schrijf(ctx, 'PATATTY-CHAN ♥', 189, 244, 1, roze);
  for (const [i, zin] of regels.entries()) {
    schrijf(ctx, zin, 147 + zin.length * 6, 262 + i * 22, 2, room);
  }
  schrijf(ctx, klaar ? 'E / RB  VERDER' : 'E / RB  HELE ZIN', 516, 304, 1, goud);
  if (klaar) schrijf(ctx, '↓', 579, 303 + Math.round(2 * Math.sin(t / 7)), 1, goud);
}

export function tekenSnackkaart(ctx, spel) {
  const deel = spel.snackkaart.tijd / winkel.overgang;
  ctx.save();
  ctx.scale(scherm.breedte / 640, scherm.hoogte / 360);
  if (spel.snackkaart.praatje) {
    tekstbalk(ctx, spel, spel.snackkaart.praatje);
    ctx.restore();
    return;
  }
  if (deel >= 0.5) {
    ctx.fillStyle = inkt;
    ctx.fillRect(0, 0, 640, 360);
    achterToonbank(ctx, spel);
    dichtbij(ctx, spel);
    artikelen(ctx, spel);
    voorkant(ctx, spel);
  }
  ctx.globalAlpha = 1 - Math.abs(2 * deel - 1);
  ctx.fillStyle = '#1c0c1a';
  ctx.fillRect(0, 0, 640, 360);
  ctx.restore();
}
