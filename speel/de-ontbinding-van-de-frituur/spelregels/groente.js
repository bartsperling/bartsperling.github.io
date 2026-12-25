import { gevecht, held, smoothie, stappenPerSeconde } from '../data/instellingen.js';
import { eersteBotsing, vak } from './obstakels.js';
import { maakPlas } from './plassen.js';
import { tikBom } from './kaatsen.js';

export function raken(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y) <= a.straal + b.straal + 1e-8;
}

export function raakSpeler(speler, naam, gebeurtenissen, schade = gevecht.contactSchade) {
  // De rol verdwijnt voor de eerste gewone pas, ook na een botsing.
  if (speler.bescherming || !speler.harten || speler.rol) return;
  if (speler.vlaggen?.has('papier') && !speler.papierGebruikt) {
    speler.papierGebruikt = true;
    speler.bescherming = held.bescherming;
    gebeurtenissen.push({ soort: 'schuif' });
    return;
  }
  if (speler.vlaggen?.has('toupet')) speler.toupetLos = true;
  speler.harten = Math.max(speler.oefenen ? 0.5 : 0, speler.harten - schade);
  speler.bescherming = held.bescherming;
  speler.geraaktDoor = naam;
  gebeurtenissen.push({ soort: speler.harten ? 'pijn' : 'dood' });
}

export function spuug(vijand, { speler, klodders }) {
  const { x, y, naam, spel } = vijand;
  const afstand = Math.hypot(speler.x - x, speler.y - y);
  const stappen = Math.max(1, Math.ceil(afstand * stappenPerSeconde / spel.klodderTempo));
  klodders.push({
    x, y, naam, spel, straal: spel.klodderStraal, stappen,
    vlucht: stappen, boog: Math.min(smoothie.boog, afstand * 0.15),
    vorm: Math.atan2(speler.y - y, speler.x - x) + vijand.tijd / spel.tussen * 2.4,
    vx: (speler.x - x) / stappen, vy: (speler.y - y) / stappen,
  });
}

export function verplaatsKlodders(spel, gebeurtenissen) {
  const { speler, obstakels, plassen } = spel;
  spel.klodders = spel.klodders.filter(k => {
    const tot = { x: k.x + k.vx, y: k.y + k.vy };
    const botsing = eersteBotsing(k, tot, k.straal, obstakels, true);
    k.x += k.vx * (botsing?.fractie ?? 1);
    k.y += k.vy * (botsing?.fractie ?? 1);
    k.stappen--;
    for (const bom of spel.bommen ?? []) {
      if (raken(k, bom)) tikBom(bom, k, k.vx, k.vy, 'klodder');
    }
    if (raken(k, speler)) raakSpeler(speler, k.naam, gebeurtenissen);
    else if (k.stappen > 0 && !botsing) return true;
    gebeurtenissen.push(botsing
      ? { soort: 'blop', x: k.x, y: k.y, steen: botsing.blok, duur: k.spel.plasDuur }
      : { soort: 'blop' });
    if (!obstakels.some(o => vak(o, spel.gebied) === vak(k, spel.gebied))) {
      plassen.push(maakPlas(k));
    }
    return false;
  });
}
