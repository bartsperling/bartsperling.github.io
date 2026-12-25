import { olie, smoothie, tegel, vloer } from '../data/instellingen.js';
import { plekOpMuur } from './vlekken.js';
import { muurkanten } from './kamer.js';

export function spatgebied(deel) {
  const { x, y, breedte: b, hoogte: h } = deel;
  const wanden = [[x + b / 2, y, b], [x + b, y + h / 2, h],
    [x + b / 2, y + h, b], [x, y + h / 2, h]];
  return { ...deel, delen: [deel],
    wanden: wanden.map(([x, y, lengte], kant) => ({ x, y, lengte, kant, deel })) };
}

// Volg de worp tot de eerste wand. De klodder en zijn vlek delen één eindpunt.
export function landing(x, y, dx, dy, hoogte, gebied) {
  if (gebied) {
    let deel = 1, muur = null;
    for (const w of gebied.wanden) {
      const zij = w.kant % 2;
      const t = zij ? (w.x - x) / dx : (w.y - y) / dy;
      if (!(t >= 0 && t < deel)) continue;
      if (Math.abs(zij ? y + dy * t - w.y : x + dx * t - w.x) > w.lengte / 2) continue;
      deel = t;
      muur = muurkanten[w.kant];
    }
    const punt = { x: Math.round(x + deel * dx), y: Math.round(y + deel * dy) };
    return { ...(muur ? plekOpMuur({ ...punt, muur, hoogte, gebied }) : punt), deel, muur };
  }
  const tx = dx ? ((dx > 0 ? vloer.x + vloer.breedte : vloer.x) - x) / dx : Infinity;
  const ty = dy ? ((dy > 0 ? vloer.y + vloer.hoogte : vloer.y) - y) / dy : Infinity;
  const deel = Math.min(1, tx, ty);
  x = Math.round(x + deel * dx);
  y = Math.round(y + deel * dy);
  if (deel === 1) return { x, y, deel, muur: null };
  const muur = tx < ty ? (dx > 0 ? 'rechts' : 'links') : (dy > 0 ? 'onder' : 'boven');
  return { ...plekOpMuur({ x, y, muur, hoogte }), deel, muur };
}

// Elke wand heeft een kant die de kamer in wijst. De dwarsrichting
// loopt mee met de draaiing waarmee de muurvlek wordt getekend.
const naarBinnen = {
  boven: [0, 1], rechts: [-1, 0], onder: [0, -1], links: [1, 0],
};

// Zoek per wand het eerste natte punt aan de vloerrand. Een spat in een
// hoek kan twee wanden raken. De vloeistof bepaalt zelf waar ze ligt.
export function muurcontacten({ x, y }, bereik, stap, nat, gebied) {
  const geraakt = [];
  const rand = stap / 2;
  function zoek(muur, langs, afstand, lengte, punt) {
    if (afstand > bereik + rand) return;
    const midden = Math.floor(langs / stap) * stap + rand;
    for (let d = 0; d <= bereik + rand; d += stap) {
      for (const plek of d ? [midden + d, midden - d] : [midden]) {
        if (plek < 0 || plek >= lengte) continue;
        const p = punt(plek);
        if (nat(p.x, p.y)) {
          geraakt.push({ ...p, muur });
          return;
        }
      }
    }
  }
  for (const deel of gebied?.delen ?? [vloer]) {
    const { breedte = vloer.breedte, hoogte = vloer.hoogte } = deel;
    const dx = x - deel.x, dy = y - deel.y;
    const wand = kant => !gebied || gebied.wanden.some(w => w.deel === deel && w.kant === kant);
    if (dx >= 0 && wand(3)) zoek('links', dy, dx, hoogte, t => ({ x: deel.x + rand, y: deel.y + t }));
    if (dx <= breedte && wand(1)) zoek('rechts', dy, breedte - dx, hoogte, t => ({ x: deel.x + breedte - rand, y: deel.y + t }));
    if (dy >= 0 && wand(0)) zoek('boven', dx, dy, breedte, t => ({ x: deel.x + t, y: deel.y + rand }));
    if (dy <= hoogte && wand(2)) zoek('onder', dx, hoogte - dy, breedte, t => ({ x: deel.x + t, y: deel.y + hoogte - rand }));
  }
  return geraakt;
}

function inslag(plek) {
  const { x, y, dx = 0, dy = 0, muur } = plek;
  if (plek.steen) {
    // Leg het raakpunt net binnen de geraakte rand, ook bij een schampschot.
    const blok = plek.steen;
    const breedte = tegel / 2 - 4;
    const langs = d => Math.max(4 - breedte, Math.min(breedte - 4, d));
    const linksRechts = Math.abs(x - blok.x) >= Math.abs(y - blok.y);
    const nx = linksRechts ? Math.sign(x - blok.x) : 0;
    const ny = linksRechts ? 0 : Math.sign(y - blok.y);
    const voet = {
      x: blok.x + (nx ? nx * breedte : langs(x - blok.x)),
      y: blok.y + (ny ? ny * breedte : langs(y - blok.y)),
    };
    return { start: voet, voet, schuif: 0, hoek: Math.atan2(ny, nx), worp: olie.worpMuur };
  }
  if (muur) {
    const [nx, ny] = naarBinnen[muur];
    const schuif = (dx * ny - dy * nx) * olie.meeschuiven;
    return {
      start: plekOpMuur(plek), voet: { x, y }, schuif,
      hoek: Math.atan2(ny, nx), worp: olie.worpMuur,
    };
  }
  if (plek.soort === 'raak' && plek.straal) {
    // Bij een schampschot ligt het raakpunt verder langs de ronding.
    const { zijde, straal } = plek;
    const voor = Math.sqrt(1 - zijde * zijde);
    const nx = -dx * voor - dy * zijde;
    const ny = -dy * voor + dx * zijde;
    const voet = { x: x + nx * straal, y: y + ny * straal };
    return {
      start: { x: voet.x, y: voet.y - plek.hoogte }, voet, schuif: 0,
      hoek: Math.atan2(ny, nx), worp: olie.worpTreffer,
    };
  }
  return { start: { x, y }, voet: { x, y }, schuif: 0, hoek: Math.atan2(dy, dx) };
}

// Kies alle vormen en banen één keer per inslag, los van de spelregels.
export function maakSpat(plek, toeval = Math.random) {
  const { start, voet, schuif, hoek, worp } = inslag(plek);
  const muur = plek.muur ?? null;
  const groeneWand = muur && plek.soort === 'blop';
  const aantal = groeneWand ? smoothie.muurSpetters : olie.spetters - Math.floor(toeval() * 3);
  const opVloer = muur && !groeneWand ? Math.floor(toeval() * (olie.maxVloerdruppels + 1)) : 0;
  const breedte = 0.8 + toeval() * 0.4;
  const spetters = [];
  for (let i = 0; i < aantal; i++) {
    const fractie = 2 * (i + toeval()) / aantal - 1;
    const richting = hoek + fractie * (worp ? olie.spreiding * breedte : Math.PI);
    const afstand = (worp ?? olie.worpMuur) * (0.4 + toeval() * 0.8);
    const x = voet.x + Math.cos(richting) * afstand + Math.sin(hoek) * schuif;
    const y = voet.y + Math.sin(richting) * afstand - Math.cos(hoek) * schuif;
    spetters.push({
      x: Math.round(x), y: Math.round(y),
      boog: (muur ? 2 : 4) + toeval() * 6,
      duur: olie.spetterStappen - Math.floor(toeval() * 6),
      maat: groeneWand ? 2 : 2 + Math.floor(toeval() * 4),
    });
  }
  // Verspreid de blijvende druppels over de waaier, ook bij een kleine spat.
  const bijspatten = [];
  for (let i = 0; i < opVloer; i++) {
    const drup = spetters[Math.floor((i + toeval()) * aantal / opVloer)];
    bijspatten.push(drup);
  }
  const afdruk = muur ? start : voet;
  const uitloop = Math.round(schuif);
  const vlek = {
    x: Math.round(afdruk.x), y: Math.round(afdruk.y), muur, steenHoek: plek.steen ? hoek : null,
    groen: plek.soort === 'blop', duur: plek.duur,
    start, spetters, bijspatten, uitloop,
  };
  if (groeneWand) {
    const kant = toeval() < 0.5 ? 1 : -1;
    return {
      ...vlek, kant, b: 3 + Math.floor(toeval() * 3), h: 2, hoek: toeval() * Math.PI * 2,
      lopers: [{ x: kant, dikte: 1, lengte: 3 }],
    };
  }
  const b = 4 + Math.floor(toeval() * 8);
  const lopers = [];
  const aantalLopers = muur ? Math.floor(toeval() * (olie.maxLopers + 1)) : 0;
  for (let i = 0; i < aantalLopers; i++) {
    lopers.push({
      x: Math.round(b * (2 * (i + 0.25 + 0.5 * toeval()) / aantalLopers - 1)),
      dikte: aantalLopers === 1 ? 3 : 1 + Math.floor(toeval() * 2),
      lengte: 3 + Math.floor(toeval() * 6),
    });
  }
  return {
    ...vlek, lopers, b, h: 3 + Math.floor(toeval() * 3),
    kant: Math.sign(uitloop) || (toeval() < 0.5 ? 1 : -1),
    vorm: Math.floor(toeval() * 4), tint: Math.floor(toeval() * 4), hoek: toeval() * Math.PI * 2,
  };
}
