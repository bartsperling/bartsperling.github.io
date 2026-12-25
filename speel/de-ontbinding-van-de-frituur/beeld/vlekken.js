import { olie, scherm, smoothie, tegel, vloer } from '../data/instellingen.js';
import { buitenlijst, muurkanten, plint, vloerPad } from './kamer.js';

const wandDiepte = tegel - buitenlijst;

// Projecteer de hoogte van de inslag op de naar buiten hellende wand.
export function plekOpMuur({ x, y, muur, hoogte, gebied }) {
  const diepte = Math.min(wandDiepte - 5, Math.max(6, Math.round(hoogte)));
  const kant = muurkanten.indexOf(muur);
  const deel = gebied?.wanden.find(w => w.kant === kant &&
    (kant % 2 ? Math.abs(x - w.x) < tegel && Math.abs(y - w.y) <= w.lengte / 2 + tegel / 2
      : Math.abs(y - w.y) < tegel && Math.abs(x - w.x) <= w.lengte / 2 + tegel / 2))?.deel ?? vloer;
  if (muur === 'boven') y = deel.y - diepte;
  if (muur === 'onder') y = deel.y + (deel.hoogte ?? vloer.hoogte) + diepte;
  if (muur === 'links') x = deel.x - diepte;
  if (muur === 'rechts') x = deel.x + (deel.breedte ?? vloer.breedte) + diepte;
  if (muur === 'links' || muur === 'rechts') y -= Math.round(hoogte / 2);
  return { x: Math.round(x), y: Math.round(y) };
}

export function begrensVlekken(ctx, muur, gebied) {
  if (gebied && !muur) return vloerPad(ctx, gebied);
  ctx.beginPath();
  if (gebied) {
    for (const { kant, lengte, x, y } of gebied.wanden) {
      if (muurkanten[kant] !== muur) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(kant * Math.PI / 2);
      ctx.rect(-lengte / 2, -wandDiepte, lengte, wandDiepte - plint);
      ctx.restore();
    }
  } else if (!muur) {
    ctx.rect(vloer.x, vloer.y, vloer.breedte, vloer.hoogte);
  } else {
    // Knip langs de schuine naden en laat zowel de lijst als de plint vrij.
    const kant = muurkanten.indexOf(muur);
    const b = (kant % 2 ? vloer.hoogte : vloer.breedte) / 2;
    const h = (kant % 2 ? vloer.breedte : vloer.hoogte) / 2;
    ctx.save();
    ctx.translate(scherm.breedte / 2, scherm.hoogte / 2);
    ctx.rotate(kant * Math.PI / 2);
    ctx.moveTo(-b - wandDiepte + 2, -h - wandDiepte);
    ctx.lineTo(b + wandDiepte - 2, -h - wandDiepte);
    ctx.lineTo(b + plint - 2, -h - plint);
    ctx.lineTo(-b - plint + 2, -h - plint);
    ctx.restore();
  }
  ctx.clip();
}

export function begrensSpetters(ctx, gebied) {
  vloerPad(ctx, gebied, wandDiepte);
}

const vloerTinten = ['#574242', '#534147', '#61473e', '#594244'];
const muurTinten = ['#772f24', '#8e3c21', '#733128', '#833322'];
const versVet = ['#efa02a', '#ec8627', '#ffb338', '#da7620'];

export function tekenOpSteen(ctx, vlek, leeftijd) {
  ctx.save();
  ctx.translate(vlek.x, vlek.y);
  ctx.rotate(vlek.steenHoek);
  const y = vlek.kant * (vlek.vorm % 2 + 1);
  const vers = leeftijd < olie.dofNa;
  if (vlek.groen) ctx.globalAlpha = Math.min(1, Math.max(0, vlek.duur - leeftijd) / smoothie.opdrogen);
  ctx.fillStyle = vlek.kleuren ? vlek.kleuren[vers ? 0 : 2] : vlek.groen ? '#62bf39' : vers ? '#ea982c' : '#a1744f';
  ctx.fillRect(-2, y - 2, 3, 4);
  ctx.fillRect(-3, y, 2, 2);
  ctx.fillRect(-1, -2 * y, 2, 2);
  ctx.fillStyle = vlek.kleuren ? vlek.kleuren[vers ? 1 : 0] : vlek.groen ? '#c4ff84' : vers ? '#ffdb77' : '#d09b57';
  ctx.fillRect(-2, y - 1, 2, 2);
  ctx.fillRect(-4, -2 * y, 1, 1);
  ctx.restore();
}

export function tekenBijspatten(ctx, vlek, leeftijd, vers) {
  ctx.fillStyle = vlek.kleuren?.[vers ? 0 : 2] ?? (vers ? versVet : vloerTinten)[vlek.tint];
  for (const drup of vlek.bijspatten) {
    if (leeftijd + 1 < drup.duur) continue;
    const r = drup.maat - 1;
    ctx.fillRect(drup.x - r, drup.y - 1, r * 2, 2);
    if (r > 2) ctx.fillRect(drup.x - 2, drup.y - 2, 4, 4);
  }
}

function veegVakken(vlek, vak) {
  const { x, y, vorm, kant, b, h, uitloop } = vlek;
  // Een brede veeg, twee lobben, een ronde plas of een uitwaaierende spat.
  if (vak(x - b, y - 2, b * 2, 5) || vak(x - b + 2, y - h, b * 2 - 4, h * 2)) return true;
  if (uitloop && vak(x + kant * b, y - 2, uitloop, 4)) return true;
  const rand = x + kant * (b - 2) + uitloop;
  if (vorm === 0 && vak(rand, y - 1, kant * 9, 2)) return true;
  if (vorm === 1 && vak(rand, y - 4, kant * 7, 7)) return true;
  if (vorm === 2 && vak(x - 3, y - h - 1, 6, h * 2 + 3)) return true;
  if (vorm === 3 && vak(rand, y - 5, kant * 5, 4)) return true;
  const druppels = vlek.groen ? 1 : vorm + 2;
  for (let i = 0; i < druppels; i++) {
    const hoek = vlek.hoek + 2.4 * i;
    const dx = Math.round(Math.cos(hoek) * (b + 4 + i)) + uitloop;
    const dy = Math.round(Math.sin(hoek) * (h + 3 + i));
    if (vak(x + dx, y + dy, 2 + i % 2, 2)) return true;
  }
  return false;
}

export function inVeeg(vlek, voet) {
  if (vlek.muur || vlek.steenHoek != null) return false;
  return veegVakken(vlek, (x, y, b, h) =>
    voet.x >= Math.min(x, x + b) - 1 && voet.x <= Math.max(x, x + b) + 1
    && voet.y >= y - 1 && voet.y <= y + h + 1);
}

export function veeg(ctx, vlek, leeftijd, vers) {
  const { x, y, muur, kant, b, h, uitloop, kleuren } = vlek;
  const rand = x + kant * (b - 2) + uitloop;
  const vet = (vers ? versVet : muur ? muurTinten : vloerTinten)[vlek.tint];
  ctx.fillStyle = kleuren ? kleuren[vers ? 0 : 2] : vlek.groen ? '#62bf39' : vet;
  if (muur) {
    // Lopers zakken op elke wand richting de vloer.
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(muurkanten.indexOf(muur) * Math.PI / 2);
    ctx.translate(-x, -y);
  }
  veegVakken(vlek, (x, y, b, h) => ctx.fillRect(x, y, b, h));
  for (const loper of vlek.lopers) {
    const lengte = Math.round(loper.lengte * Math.min(1, leeftijd / olie.druipStappen));
    ctx.fillRect(x + loper.x, y + 2, loper.dikte, lengte);
    ctx.fillRect(x + loper.x - 1, y + 2 + lengte, loper.dikte + 2, 2);
  }
  const glans = vers ? '#ffdd72' : muur ? '#b65b2a' : '#705041';
  ctx.fillStyle = kleuren ? kleuren[vers ? 1 : 0] : vlek.groen ? '#c4ff84' : glans;
  ctx.fillRect(x - b + 2, y - h + 1, b - 1, 2);
  ctx.fillRect(rand - kant * 2, y + 1, kant * 2, 1);
  if (muur) ctx.restore();
}
