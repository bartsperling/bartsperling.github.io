import { licht, proefrand, tegel, vloer } from '../data/instellingen.js';
import { trap } from '../data/verdiepingen.js';
import { trapPlek } from '../spelregels/vormen.js';
import { plaatje } from './plaatjes.js';
import { plekOpMuur } from './vlekken.js';
import { muurkanten } from './kamer.js';

function kamerLamp([wand, plek, gloed]) {
  const lengte = wand === 'links' || wand === 'rechts' ? vloer.hoogte : vloer.breedte;
  return lantaarn([wand, Math.round(plek * lengte / (lengte - 2 * proefrand * tegel)), gloed]);
}

export function kamerLampen(spel) {
  if (!spel.gebied) return spel.ruimte.lampen.map(kamerLamp);
  const lampen = [];
  for (const { kant, deel } of spel.gebied.wanden) {
    const wand = muurkanten[kant];
    const plekken = deel.ruimte.lampen.filter(([zijde]) => zijde === wand);
    if (!plekken.length && wand === 'onder') plekken.push([wand, 306]);
    for (const plek of plekken) {
      const lamp = kamerLamp(plek);
      lamp.x += deel.dx;
      lamp.y += deel.dy;
      lamp.sleutel += deel.cel;
      if (spel.trap) {
        const { langs, dwars } = trapPlek(spel.trap, lamp);
        if (langs >= 0 && langs <= trap.lengte && Math.abs(dwars) < trap.breedte / 2 + 20) continue;
      }
      lampen.push(lamp);
    }
  }
  return lampen;
}

export function lantaarn([wand, plek, gloed = licht.gloed]) {
  const zijkant = wand === 'links' || wand === 'rechts';
  const diepte = 8;
  const x = vloer.x + (zijkant ? (wand === 'links' ? -diepte : vloer.breedte + diepte) : plek);
  const y = vloer.y + (zijkant ? plek : (wand === 'boven' ? -9 : vloer.hoogte + 15));
  // Net als de voegen van de zijwanden lopen verticale lijnen in de
  // wereld van de buitenlijst naar de plint, iets naar het midden toe.
  const kant = wand === 'links' ? 1 : -1;
  const helling = zijkant ? Math.atan2(-kant * (vloer.hoogte / 2 + diepte), vloer.hoogte / 2 - plek) : 0;
  return {
    x, y, wand, zijkant, helling, gloed, bereik: licht.bereik, h: licht.lampHoogte,
    sleutel: x * 1051 + y * 7883, treffers: 0, uit: false, geraakt: -Infinity, kant: 1,
  };
}

// De bestaande oliedruppel bepaalt welke muur en welke hoogte geraakt
// worden. Ketchup, een klodder en rondvliegende spetters tellen niet mee.
export function raakLampen(lampen, acties, tijd, gebied) {
  let gedoofd = false;
  for (const actie of acties) {
    if (actie.soort !== 'spat' && actie.soort !== 'raak') continue;
    const punt = actie.muur && plekOpMuur({ ...actie, gebied });
    for (const lamp of lampen) {
      if (lamp.uit) continue;
      if (actie.muur !== lamp.wand || Math.hypot(punt.x - lamp.x, punt.y - lamp.y) > licht.raakMarge) {
        lamp.treffers = 0;
        continue;
      }
      const dwars = lamp.zijkant
        ? (lamp.wand === 'links' ? 1 : -1) * (actie.dy || punt.y - lamp.y)
        : -actie.dx || punt.x - lamp.x;
      lamp.kant = Math.sign(dwars) || -lamp.kant;
      lamp.geraakt = tijd;
      lamp.uit = ++lamp.treffers >= licht.treffers;
      if (lamp.uit) gedoofd = true;
    }
  }
  return gedoofd;
}

export function slinger(lamp, tijd) {
  const duur = tijd - lamp.geraakt;
  if (!Number.isFinite(duur) || duur < 0 || duur > 90) return 0;
  return lamp.kant * licht.zwaai * Math.sin(duur * licht.slinger) * Math.exp(-duur * licht.demping);
}

// Een vaste, onafhankelijke reeks per lont. Wissel kleine trekjes af
// met langzamere vlagen zonder de toevalsreeksen van het spel aan te raken.
function ruis(sleutel, t) {
  function waarde(n) {
    let z = Math.imul(n ^ sleutel, 0x45d9f3b);
    z = Math.imul(z ^ z >>> 16, 0x45d9f3b);
    return (z ^ z >>> 16) / 2147483648;
  }
  const i = Math.floor(t), f = t - i;
  return waarde(i) + (waarde(i + 1) - waarde(i)) * f * f * (3 - 2 * f);
}

export function vlamstand(lamp, tijd, bewegen = true) {
  if (!bewegen) return { licht: licht.sterkte, kern: licht.sterkte, hoogte: 3, buig: 0 };
  const n = lamp.sleutel;
  const wind = ruis(n, tijd / licht.wind);
  const trek = ruis(n + 11, tijd / licht.trek);
  const vonk = ruis(n + 27, tijd / licht.vonk);
  const warmte = 0.57 * wind + 0.43 * trek;
  return {
    licht: licht.sterkte + licht.flakkering * warmte,
    kern: licht.sterkte + licht.gloedRondGlas * (0.35 * wind + 0.45 * trek + 0.2 * vonk),
    hoogte: 3 + Math.round(1.2 * trek + 0.9 * vonk),
    buig: Math.round(0.7 * wind + 0.6 * vonk),
  };
}

// Het scharnier blijft aan de muur. Projecteer de ketting, het glas en
// de lichtkern met dezelfde hoek en verkorting als de hoogte van de wand.
export function lampstand(lamp, tijd, bewegen) {
  const zij = lamp.zijkant;
  const lengte = zij ? 11 + licht.ketting : 8;
  const schaal = zij ? licht.verkorting : 1;
  const haakX = Math.round(lamp.x + lengte * schaal * Math.sin(lamp.helling));
  const haakY = Math.round(lamp.y - lengte * schaal * Math.cos(lamp.helling));
  const hoek = bewegen ? slinger(lamp, tijd) : 0;
  const t = (tijd - lamp.geraakt) / licht.veertijd;
  const zak = t > 0 && t < 1 ? Math.round((bewegen ? licht.inzakken : 1) * Math.sin(t * Math.PI * 2) * (1 - t)) : 0;
  return {
    hoek, zak, haakX, haakY, schaal,
    x: haakX - (lengte + zak) * schaal * Math.sin(lamp.helling + hoek),
    y: haakY + (lengte + zak) * schaal * Math.cos(lamp.helling + hoek),
  };
}

const afdrukken = new WeakMap();
function afdruk(beeld) {
  if (!afdrukken.has(beeld)) {
    const vel = beeld.cloneNode();
    const ctx = vel.getContext('2d');
    ctx.drawImage(beeld, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#1a1014';
    ctx.fillRect(0, 0, vel.width, vel.height);
    afdrukken.set(beeld, vel);
  }
  return afdrukken.get(beeld);
}

const gedoofd = new WeakMap();
function donker(glas, zij) {
  if (!gedoofd.has(glas)) {
    const vel = glas.cloneNode();
    const ctx = vel.getContext('2d');
    ctx.drawImage(glas, 0, 0);
    // Alleen de warme pixels in het venster verliezen hun licht.
    const pixels = ctx.getImageData(0, 0, vel.width, vel.height);
    const begin = zij ? 8 : 13, eind = zij ? 14 : 18;
    for (let y = begin; y <= eind; y++) for (let x = 0; x < vel.width; x++) {
      const i = (y * vel.width + x) * 4;
      if (pixels.data[i + 1] < 130) continue;
      const glans = pixels.data[i + 2] > 220;
      pixels.data.set(glans ? [59, 122, 140] : [31, 58, 77], i);
    }
    ctx.putImageData(pixels, 0, 0);
    gedoofd.set(glas, vel);
  }
  return gedoofd.get(glas);
}

function lont(ctx, zij, vlam) {
  // Houd de glans en de spijlen van het glas vrij. Het uiteinde buigt
  // verder mee met de tocht dan de brede voet van de vlam.
  const x = zij ? -2 : 0, y = zij ? 14 : 10;
  ctx.fillStyle = vlam.hoogte < 3 ? '#e0bd86' : '#f6e6c0';
  ctx.fillRect(x - 2, y - 5, 4, 5);
  ctx.fillStyle = '#c95a14';
  ctx.fillRect(x - 1, y - Math.min(3, vlam.hoogte), 3, Math.min(3, vlam.hoogte));
  ctx.fillRect(x, y - vlam.hoogte, 1, vlam.hoogte);
  ctx.fillRect(x + vlam.buig, y - vlam.hoogte, 1, 1);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(x, y - 2, 2, 2);
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(x, y - 1, 1, 1);
}

function steunOpWand(ctx, beeld, zij, kant) {
  if (!zij) return ctx.drawImage(beeld, 0, 0, 14, 9, -7, -8, 14, 9);
  // Vanuit de hoogte zie je vooral de montageplaat en de bovenkant
  // van de beugel. Zijn uiteinde valt precies op het draaipunt.
  ctx.save();
  ctx.transform(0.38 * kant, -0.12, 0, 0.94, 0, 0);
  ctx.drawImage(beeld, -16, -9);
  ctx.restore();
}

export function tekenLamp(ctx, lamp, stand, vlam) {
  const { haakX, haakY, schaal, hoek, zak } = stand;
  const zij = Boolean(lamp.zijkant && plaatje('lamp-steun') && plaatje('lamp-glas'));
  const steun = zij ? plaatje('lamp-steun') : plaatje('lantaarn');
  const glas = zij ? plaatje('lamp-glas') : steun;
  const kant = lamp.wand === 'links' ? 1 : -1;
  // Ontbreekt een deel van het zijaanzicht, hang dan het kortere
  // vooraanzicht op dezelfde plek met een iets langere ketting.
  const ketting = lamp.zijkant ? licht.ketting + (zij ? 0 : 3) : 0;
  const lichaam = zij ? [0, 0, 14, 21, -7, ketting, 14, 21] : [0, 8, 14, 16, -7, 0, 14, 16];
  function hang() {
    ctx.rotate(lamp.helling + hoek);
    ctx.scale(zij ? -kant : 1, schaal);
  }
  ctx.save();
  ctx.translate(haakX, haakY);
  if (vlam) {
    // De steun ligt dicht tegen de tegels. De schaduw van het glas
    // ligt verder weg en volgt de slinger terug over de muur.
    ctx.save();
    ctx.globalAlpha = 0.48;
    ctx.translate(0, 2);
    steunOpWand(ctx, afdruk(steun), zij, kant);
    ctx.translate(zij ? -kant * 3 : 1, 1);
    hang();
    ctx.translate(0, zak);
    ctx.drawImage(afdruk(glas), ...lichaam);
    ctx.restore();
  }
  steunOpWand(ctx, steun, zij, kant);
  hang();
  if (ketting + zak > 0) {
    ctx.drawImage(steun, zij ? 15 : 6, zij ? 7 : 4, 2, 2, -1, 0, 2, ketting + zak + 1);
  }
  ctx.translate(0, zak);
  ctx.drawImage(lamp.uit ? donker(glas, zij) : glas, ...lichaam);
  if (vlam && !lamp.uit) {
    ctx.translate(0, ketting);
    lont(ctx, zij, vlam);
  }
  ctx.restore();
}
