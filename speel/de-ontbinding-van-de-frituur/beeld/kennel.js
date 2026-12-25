import { honden, kennel, prijsHond } from '../data/kennel.js';
import { scherm } from '../data/instellingen.js';
import { achtergrondLiza, houtenBalie } from './huiskamer.js';
import { sprite } from './plaatjes.js';
import { gloed, stuk } from './winkeldecor.js';
import { schrijf } from './letters.js';
import { icoon, glinstering } from './vondsten.js';
import { maatjesPose, pasTako, rustTako, tekenTako } from './tako.js';

const inkt = '#191420', diep = '#100d18', room = '#fff0cd', goud = '#ffcb47';
const aqua = '#76f1d9', roze = '#ff9bb9', zacht = '#cbb4b4';
const midden = scherm.breedte / 2;

function vak(ctx, x, y, b, h, kleur) {
  ctx.fillStyle = kleur;
  ctx.fillRect(x, y, b, h);
}

function bord(ctx, x, y, b, h, kleur, vulling = inkt) {
  for (const [d, c] of [[3, diep], [0, kleur], [2, vulling]]) {
    const rand = c === diep ? 0 : d, op = c === diep ? 3 : 0;
    vak(ctx, x - b / 2 + rand, y + rand + op + 4, b - 2 * rand, h - 8 - 2 * rand, c);
    vak(ctx, x - b / 2 + rand + 4, y + rand + op, b - 8 - 2 * rand, h - 2 * rand, c);
  }
}

function maatje(ctx, soort, x, y, t, schaal, hoek, links = false) {
  const type = honden[soort];
  const ren = hoek != null;
  const afstand = t * 1.18;
  const pose = type.vel ? maatjesPose(type, { stil: ren ? 0 : t + 1, hoek: hoek ?? (links ? 7 : 1), afstand, wandelt: true })
    : ren ? pasTako(hoek, afstand) : rustTako(t, links);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(schaal, schaal);
  tekenTako(ctx, { x: 0, y: 0, tijd: t, soort, pose });
  ctx.restore();
}

const begroeting = [0, 5, 8, 9, 10, 11, 10, 11, 10, 9, 8, 5];
const praten = [4, 5, 6, 5, 4, 7, 5, 6, 4, 5, 6, 7, 5, 4, 6, 5, 7, 4];

export function lizaPose(t, kijk = 1, stil = false) {
  if (stil) return 12 + Math.round(kijk);
  if (t < 60) return begroeting[Math.floor(t / 5)];
  if (t < 132) return praten[Math.floor((t - 60) / 4)];
  const rust = (t - 132) % 372;
  if (rust < 233) return rust >= 144 && rust < 150 ? 15 : 12 + Math.round(kijk);
  if (rust < 245) return [1, 2, 1, 3][Math.floor((rust - 233) / 3)];
  if (rust < 330) return 0;
  return praten[Math.floor((rust - 330) / 4)];
}

function tekenLiza(ctx, vel, vak, x, voet) {
  ctx.save();
  ctx.translate(x, voet);
  // Beide opzij kijkende bronbeelden kijken rechts.
  if (vak === 12) ctx.scale(-1, 1);
  sprite(ctx, vel, vak, 0, 0);
  ctx.restore();
}

export function tekenKennel(ctx, spel) {
  const t = spel.minderBeweging ? 0 : spel.lichtTijd;
  const balie = spel.kennel.balie ?? kennel.balie;
  const { x, y } = balie;
  const kijk = 1 + Math.sign(spel.speler.x - x);
  gloed(ctx, x, y - 25, 74, 0.25);
  sprite(ctx, 'lizaklein', lizaPose(t, kijk, spel.minderBeweging), x, y - 10, 49);
  houtenBalie(ctx, balie);
  const plaatsen = [[40, 63], [50, 155], [238, 155]];
  const gasten = [...spel.kennel.aanbod];
  const maatjeHier = spel.speler.maatje;
  if (maatjeHier?.training && !gasten.includes(maatjeHier.soort)) gasten[0] = maatjeHier.soort;
  for (const [i, soort] of gasten.entries()) {
    const px = kennel.vloer.x + plaatsen[i][0], py = kennel.vloer.y + plaatsen[i][1];
    sprite(ctx, 'kennelhuis', 3, px, py, 76);
    if (soort === spel.speler.maatje?.soort && !spel.speler.maatje.training) continue;
    const fase = (t + i * 165) % 520;
    if (fase < 254) {
      const vel = honden[soort].vel;
      const adem = Math.round(Math.sin(fase / 21));
      ctx.save();
      ctx.beginPath();
      ctx.rect(px - 22, py - 60, 44, 38);
      ctx.clip();
      sprite(ctx, vel ?? 'tako-rust', vel ? 1 : 15, px - 2, py - 16 + adem, vel ? 35 : 40);
      ctx.restore();
      const zweef = Math.floor(fase / 6) % 10;
      schrijf(ctx, 'Z', px + 14, py - 37 - zweef, 1, room);
    } else {
      const afstand = Math.max(0, Math.min(42, fase - 254, 520 - fase));
      const kant = i === 2 ? -1 : 1;
      const richting = kant * (fase < 400 ? 1 : -1);
      const hoek = afstand < 42 ? (richting > 0 ? 2 : 6) : null;
      maatje(ctx, soort, px + kant * afstand, py - 17 + Math.round(afstand / 4), fase, 0.95, hoek, i === 2);
    }
  }
}

function toonbank(ctx, t, kijk, stil) {
  achtergrondLiza(ctx, t);
  const x = 320 - Math.round((kijk - 1) * 5);
  gloed(ctx, x, 107, 148, 0.62);
  stuk(ctx, 'blad', -16, 138, 672, 85);
  tekenLiza(ctx, 'lizagroot', lizaPose(t, kijk, stil), x, 155);
  vak(ctx, 0, 210, 640, 150, '#151522');
  bord(ctx, 95, 10, 160, 39, aqua, '#163235');
  schrijf(ctx, 'LIZA', 95, 16, 2, room);
  schrijf(ctx, 'KENNELEIGENAAR', 95, 35, 1, aqua);
  const zin = ['CHEDDAR IS DE', 'ALLERBESTE HOND!'];
  const letters = stil ? 29 : Math.max(0, Math.floor((t - 56) / 2));
  if (!letters) return;
  bord(ctx, 128, 57, 214, 57, '#482b25', room);
  for (let i = 0; i < zin.length; i++) {
    const regel = zin[i].slice(0, Math.max(0, letters - i * zin[0].length));
    schrijf(ctx, regel, 128 - (zin[i].length - regel.length) * 6, 72 + 18 * i, 2, '#482b25');
  }
  if (letters >= 29) schrijf(ctx, '♥', x + 61, 43 + Math.round(Math.sin(t / 12) * 3), 3, roze);
}

function adoptie(ctx, spel, kaart, t) {
  const geld = spel.speler.munten;
  const kijk = spel.minderBeweging ? kaart.keuze : kaart.kijk;
  toonbank(ctx, t, kijk, spel.minderBeweging);
  bord(ctx, 571, 13, 106, 34, goud);
  icoon(ctx, 'frikandel', 548, 43, 26);
  schrijf(ctx, String(geld), 587, 23, 2, goud);
  for (const [i, soort] of spel.kennel.aanbod.entries()) {
    const hond = honden[soort], prijs = prijsHond(soort);
    const gekozen = kaart.keuze === i;
    const extra = gekozen && !spel.minderBeweging ? Math.round(6 * Math.sin(kaart.wissel / kennel.wissel * Math.PI)) : 0;
    const x = 320 + (i - 1) * 205 - Math.round((kijk - 1) * 6);
    const y = 228 - extra - (gekozen ? 4 : 0);
    if (gekozen) gloed(ctx, x, y - 40, 100, 0.85);
    sprite(ctx, 'kennelhuis', 3, x, y, 121);
    maatje(ctx, soort, x, y - 15, t + i * 99, hond.vel ? 1.5 : 1.7);
    if (gekozen) {
      for (const kant of [-1, 1]) glinstering(ctx, x + kant * 61, y - 46, (t + 16 * kant + 48) % 48 / 48, 16);
    }
    bord(ctx, x, y - 2, 193, 72, gekozen ? goud : '#836058', gekozen ? '#174046' : '#2c1f31');
    schrijf(ctx, hond.naam, x, y + 6, 2, gekozen ? goud : room);
    schrijf(ctx, hond.uitleg, x, y + 27, 1, room);
    if (hond.tweede) schrijf(ctx, hond.tweede, x, y + 38, 1, room);
    icoon(ctx, 'frikandel', x - 14, y + 67, 21);
    schrijf(ctx, String(prijs), x + 12, y + 49, 2, geld >= prijs ? goud : roze);
  }
  const tekort = prijsHond(spel.kennel.aanbod[kaart.keuze]) - geld;
  schrijf(ctx, tekort > 0 ? 'NOG ' + tekort + ' MUNTEN NODIG' : 'E / RB  ADOPTEREN', 320, 313, 2, tekort > 0 ? roze : goud);
  schrijf(ctx, '← →  KIEZEN', 96, 317, 1, room);
  schrijf(ctx, 'ESC / B  TERUG', 544, 317, 1, room);
  schrijf(ctx, 'JE NIEUWE MAATJE KAN VANAF DE VOLGENDE KENNEL TRAINEN', 320, 340, 1, zacht);
}

function vraag(ctx, spel, kaart, t) {
  const hond = spel.speler.maatje;
  const voeren = kaart.soort === 'voeren';
  const weg = kaart.soort === 'vertrek';
  const kans = kennel.sleutelKans * (hond.ufo ? kennel.snel : 1) * 100;
  const regels = weg ? ['NU WEGGAAN?', 'DAN VERVALT HONDENTRAINING OP DEZE VERDIEPING.',
    'ADOPTEREN KAN LATER NOG.', 'BLIJVEN', 'WEGGAAN'] :
    voeren ? [honden[hond.soort].naam, 'GEEF EEN FRIKANDEL VOOR 1 MUNT.',
      String(kans).replace('.', ',') + '% KANS OP ' + (hond.dubbel ? '2 SLEUTELS' : 'EEN SLEUTEL'), 'TERUG', 'VOEREN'] :
      ['HONDENTRAINING', 'LAAT JE MAATJE HIER EN VERSLA DE BAAS ZONDER HEM.',
        'VOLGENDE VERDIEPING KOMT HIJ TERUG MET EEN BLIJVENDE BONUS.', 'TERUG', 'TRAINEN'];
  vak(ctx, 0, 0, 640, 360, '#100b1abc');
  bord(ctx, 320, 65, 438, 225, weg ? roze : aqua);
  maatje(ctx, hond.soort, 320, 128, t, 2);
  schrijf(ctx, regels[0], 320, 145, 2, weg ? roze : goud);
  schrijf(ctx, regels[1], 320, 174, 1, room);
  schrijf(ctx, regels[2], 320, 189, 1, room);
  for (let i = 0; i < 2; i++) {
    const x = i ? 405 : 235;
    const hier = kaart.keuze === i;
    bord(ctx, x, 211, 150, 37, hier ? room : '#805867', hier ? goud : inkt);
    schrijf(ctx, regels[3 + i], x, 223, 2, hier ? inkt : zacht);
  }
  schrijf(ctx, kaart.fout ? 'GEEN MUNTEN OF AL GENOEG SLEUTELS' : '← →  KIEZEN     E / RB  BEVESTIGEN     ESC / B  TERUG',
    320, 265, 1, kaart.fout ? roze : room);
}

export function tekenHondenkaart(ctx, spel) {
  const kaart = spel.hondenkaart;
  const t = spel.minderBeweging ? 0 : kaart.tijd;
  ctx.save();
  ctx.scale(scherm.breedte / 640, scherm.hoogte / 360);
  if (!spel.minderBeweging) {
    const deel = Math.min(1, (t + 1) / kennel.wissel);
    ctx.globalAlpha *= Math.min(1, deel * 2);
    ctx.translate(0, Math.round(22 * (1 - deel) ** 3));
  }
  if (kaart.soort === 'adoptie') adoptie(ctx, spel, kaart, t);
  else vraag(ctx, spel, kaart, t);
  ctx.restore();
}

export function tekenTerugkomst(ctx, spel) {
  const { tijd, bonus } = spel.terugkomst;
  if (tijd < kennel.vallen) return;
  const m = spel.speler.maatje, hond = honden[m.soort];
  const effect = bonus === 'ufo' ? 'UFO - OVER HINDERNISSEN EN SNELLER HELPEN' :
    hond.schade ? 'DUBBELE SCHADE' : hond.haalt ? 'DUBBELE WAARDE VAN OPGEHAALDE MUNTEN, SLEUTELS EN BALLEN' : 'TWEE SLEUTELS BIJ EEN TREFFER';
  ctx.save();
  ctx.globalAlpha *= Math.min(1, (kennel.terug - tijd) / 18);
  const y = 52 + (spel.minderBeweging ? 0 : Math.round(Math.max(0, 12 - (tijd - kennel.vallen)) ** 2 / 9));
  bord(ctx, midden, y, Math.max(292, effect.length * 6 + 26), 54, goud);
  schrijf(ctx, hond.naam + (hond.voeren ? ' ZIJN TERUG!' : ' IS TERUG!'), midden, y + 10, 2, goud);
  schrijf(ctx, effect, midden, y + 34, 1, room);
  ctx.restore();
}
