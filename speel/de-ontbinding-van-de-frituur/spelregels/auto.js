import { doorgang as d } from '../data/verdiepingen.js';
import { koelkast, tegel, vloer } from '../data/instellingen.js';
import { verwijderMeubels } from './obstakels.js';
import { kanten, uitgangen } from './verdieping.js';

// Ook een nog verborgen doorgang moet na de inslag bruikbaar blijven.
export function routeAuto(deuren) {
  const vrij = kant => !deuren.some(deur => deur.x === kant.x && deur.y === kant.y);
  const gaten = kanten.filter(vrij).map(k => ({
    x: k.ingang.x + k.x * tegel / 2, y: k.ingang.y + k.y * tegel / 2, dx: k.x, dy: k.y,
  }));
  // Bij vier deuren past de auto nog naast de deur in de lange wand.
  for (const dy of [-1, 1]) {
    if (gaten.length >= 2) break;
    if (!gaten.some(g => g.dy === dy)) gaten.push({
      x: d.auto.x + dy * 3 * tegel, y: d.auto.y + dy * vloer.hoogte / 2, dx: 0, dy,
    });
  }
  const [inrit, uitrit] = gaten;
  return { inrit, uitrit };
}

export function zetAutoKlaar(run, aankomst = false) {
  const { spel, verdieping } = run;
  const deuren = verdieping.kamers ? uitgangen(verdieping, spel.cel, run.bezocht, true) : spel.deuren;
  const { inrit, uitrit } = routeAuto(deuren);
  const { x, y } = d.auto;
  // De auto ramt de meubels, maar kan niet boven een kuil parkeren.
  // Na het afzetten blijft de speler aan de binnenkant van de terugweg.
  const parkeerRij = aankomst ? (inrit.dy === 1 ? 2 : -1) : 0;
  const plekken = [];
  for (const rij of [0, -1, 1, -2, 2]) for (const kolom of [0, -1, 1, -2, 2, -3, 3]) {
    const plek = { x: x + kolom * tegel, y: y + rij * tegel };
    if (spel.obstakels.some(o => o.naam === 'Kuil' && Math.abs(o.x - plek.x) < tegel && Math.abs(o.y - plek.y) < tegel)) continue;
    plekken.push({ ...plek, score: Math.abs(rij - parkeerRij) + Math.abs(kolom) * 2 });
  }
  const plek = plekken.sort((a, b) => a.score - b.score)[0] ?? d.auto;
  spel.auto = { x: plek.x, y: plek.y, inrit, uitrit, tijd: 0, aankomst, vernield: [] };
}

export function bijAuto({ auto, speler }) {
  return auto && !auto.aankomst && auto.tijd >= d.inrit &&
    Math.hypot(speler.x - auto.x, speler.y - auto.y) <= d.auto.bereik;
}

const deel = t => Math.max(0, Math.min(1, t));
const zacht = t => t * t * (3 - 2 * t);

// Eén positie en draairichting voor de botsing, de carrosserie en de inzittenden.
export function positieAuto(a, tijd, weg) {
  const g = weg ? a.uitrit : a.inrit;
  const dx = g.x - a.x, dy = g.y - a.y;
  const afstand = Math.hypot(dx, dy), neus = d.auto.lengte / 2;
  const richting = Math.atan2(weg ? dy : -dy, weg ? dx : -dx);
  if (a.aankomst && tijd > d.aankomen) {
    // De wagen draait leeg naar het bestaande gat. Bij de linkermuur
    // rijdt hij achteruit. De laatste meters staan haaks op de muur.
    const t = deel((tijd - d.aankomen) / d.terugrijden);
    const dwars = zacht(deel(t / 0.62)), langs = t * t;
    const uit = (neus + tegel) * langs;
    const draai = Math.atan2(g.dy, Math.abs(g.dx));
    const schuin = g.dx < 0 ? Math.atan2(-dy, -dx) : Math.atan2(dy, dx);
    const hoek = (schuin + (draai - schuin) * dwars) * zacht(deel(t / 0.4));
    return { x: Math.round(a.x + dx * (g.dx ? langs : dwars) + g.dx * uit),
      y: Math.round(a.y + dy * (g.dy ? langs : dwars) + g.dy * uit), hoek };
  }
  let langs, slip, hoek;
  if (weg) {
    const t = deel((tijd - d.instappen) / (d.vertrekken - d.instappen));
    const na = deel((tijd - d.vertrekken) / (d.uitrijden - d.vertrekken));
    langs = (afstand - neus) * t * t + (2 * neus + tegel) * na;
    slip = -12 * Math.sin(t * Math.PI);
    hoek = richting * zacht(deel(t * 1.7));
  } else {
    const draai = deel((tijd - d.auto.bocht) / (d.inrit - d.auto.bocht));
    const rem = deel(tijd / d.auto.bocht);
    const voorbij = Math.min(d.auto.doorschieten, afstand * 0.55);
    langs = (afstand + neus + voorbij) * (1 - rem) ** 2 - voorbij * (1 - zacht(draai));
    slip = tijd < d.inrit ? 23 * Math.sin(Math.PI * tijd / d.inrit) ** 2 : 0;
    const zwenk = deel((tijd - d.auto.bocht + 16) / (d.inrit - d.auto.bocht + 4));
    hoek = richting * (1 - zacht(zwenk)) - (richting ? 0.42 : 1.38) * Math.sin(Math.PI * zwenk);
  }
  return { x: Math.round(a.x + (dx * langs - dy * slip) / afstand),
    y: Math.round(a.y + (dy * langs + dx * slip) / afstand), hoek };
}

function bots(spel, t, weg, acties) {
  const a = spel.auto, pos = positieAuto(a, t, weg);
  const c = Math.cos(pos.hoek), s = Math.sin(pos.hoek);
  const geraakt = new Set();
  for (const o of spel.inrichting ?? spel.obstakels) {
    if (!o.blokkeertSchot || o.balie) continue;
    const dx = o.x - pos.x, dy = (o.y - pos.y) / d.auto.verkorting;
    const lang = Math.max(0, Math.abs(dx * c + dy * s) - d.auto.lengte / 2);
    const dwars = Math.max(0, Math.abs(dy * c - dx * s) - d.auto.breedte / 2);
    if (Math.hypot(lang, dwars) > tegel / 2) continue;
    geraakt.add(o);
    const koel = o.naam === 'Koelkast';
    acties.push({ soort: koel ? 'metaalslag' : 'splinters' });
    a.vernield.push({ meubel: o, begin: a.tijd, richting: Math.atan2(dy, dx) });
    // Geen nieuwe worp. Een ongebruikt half hart uit de kast komt op de grond.
    if (koel && o.hart) {
      (spel.buit ??= []).push({ soort: 'hart', x: o.x, y: o.y, herstel: koelkast.herstel });
      o.hart = false;
    }
  }
  verwijderMeubels(spel, geraakt);
}

export function motorStap(spel, overgang, acties) {
  const a = spel.auto;
  if (!a || a.vertrokken) return;
  if (a.aankomst && a.tijd >= d.aankomen) {
    if (a.tijd === d.aankomen) acties.push({ soort: 'optrekken' });
    a.tijd++;
    a.vertrokken = a.tijd >= d.aankomen + d.terugrijden;
    return;
  }
  const weg = overgang?.soort === 'uitrijden';
  a.tijd++;
  const t = weg ? overgang.tijd + 1 : a.tijd;
  if (weg ? t >= d.instappen : t <= d.inrit) bots(spel, t, weg, acties);
  if (weg) {
    if (t === d.instappen) acties.push({ soort: 'optrekken' });
    if (t === d.vertrekken) acties.push({ soort: 'muurbreuk' });
  } else {
    if (t === 1) acties.push({ soort: 'muurbreuk' });
    if (t === d.auto.bocht - 24) acties.push({ soort: 'banden' });
  }
  if ((!weg || t < d.instappen) && t % d.auto.pruttel === 0) acties.push({ soort: 'motor' });
}
