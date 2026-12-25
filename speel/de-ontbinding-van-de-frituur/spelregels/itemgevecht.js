import { doorgang } from '../data/verdiepingen.js';
import { fles, stappenPerSeconde, vloer } from '../data/instellingen.js';
import { honden, kennel } from '../data/kennel.js';
import { spuitstand, tuitVan } from './knijpfles.js';
import { tuning as t } from '../data/itemregels.js';
import { raakbaar, raakVijand } from './vijanden.js';
import { schokgolf, tikBom } from './kaatsen.js';
import { binnenVloer, eersteBlok, verplaats, volgdoel } from './obstakels.js';

const afstand = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function dichtste(van, lijst, bereik, geschikt) {
  let doel;
  for (const v of lijst) {
    const d = afstand(van, v);
    if (d < bereik && geschikt(v)) {
      doel = v;
      bereik = d;
    }
  }
  return doel;
}

function verwond(v, schade, acties, brand = false, inslag) {
  if (!raakbaar(v)) return;
  if (brand) v.brand = t.brand.duur;
  // Doorgaande schade mag een aanval niet iedere stap onderbreken.
  v.levens = Math.max(0, v.levens - schade);
  if (v.levens || v.spel.actie === 'ontploffen') return;
  // Bij schade zonder eerder schot bestaat er nog geen duwrichting.
  // Geef alleen het laatste beeld een zet, de levende vijand blijft bewegen.
  acties.push({ soort: 'uiteen', sambal: !!inslag, versnipperd: !!inslag,
    vijand: { ...v, duwX: inslag?.x ?? 0, duwY: inslag?.y ?? 0 } });
  if (inslag) acties.push({ soort: 'pletten' });
}

export function plas(spel, schot, punt) {
  if (!schot.vlaggen?.has('ketchup')) return;
  (spel.ketchup ??= []).push({ x: punt.x, y: punt.y, duur: t.ketchup.duur,
    schade: schot.schade * t.ketchup.deel, straal: t.ketchup.straal });
}

export function buig(d, spel, stap) {
  if (!d.terug && d.vlaggen?.has('zoeken')) {
    const doel = dichtste(d, spel.vijanden, t.zoeken, v => raakbaar(v) && !d.geraakt?.has(v));
    if (doel) {
      const hoek = Math.atan2(d.vy, d.vx);
      const delta = Math.atan2(doel.y - d.y, doel.x - d.x) - hoek;
      const nieuw = hoek + Math.max(-t.stuurhoek, Math.min(t.stuurhoek, Math.atan2(Math.sin(delta), Math.cos(delta))));
      const snelheid = Math.hypot(d.vx, d.vy);
      d.vx = Math.cos(nieuw) * snelheid;
      d.vy = Math.sin(nieuw) * snelheid;
    }
  }
  if (!d.vlaggen?.has('golf')) return 0;
  const golf = s => t.golf * Math.sin(s * 2 * Math.PI / t.golflengte);
  return golf(d.afstand + stap) - golf(d.afstand);
}

export function slag(spel, schot, hoek, dikte, zijbaan = false) {
  const { speler: p, obstakels } = spel;
  const mep = schot.wapen === 'spatel';
  const grens = obstakels.gebied ?? vloer;
  const terugkaatsen = schot.vlaggen.has('stuiter') ? t.stuiters : 0;
  const lengte = mep ? t.spatel.bereik + (schot.vlaggen.has('sambal') ? t.spatel.sambalExtra : 0)
    : Math.hypot(grens.breedte, grens.hoogte) * (1 + terugkaatsen);
  const d = { ...schot,
    geraakt: new Set(), punten: [], leeftijd: 0, zijbaan, richting: hoek, bereik: lengte, terugkaatsen,
    duur: mep ? t.spatel.duur : t.straal.tikken * t.straal.tussen,
    straal: (mep ? t.spatel.breedte : t.straal.breedte) * dikte };
  if (mep) {
    if (d.vlaggen.has('ketchup')) spel.ketchup ??= [];
    d.getroffen = new Set();
    berekenBaan(spel, d, p);
  } else d.mik = p.blik;
  (spel.slagen ??= []).push(d);
}

function berekenBaan(spel, d, begin) {
  const grens = spel.obstakels.gebied ?? vloer;
  const lengte = d.bereik;
  let terugkaatsen = d.terugkaatsen;
  d.x = begin.x;
  d.y = begin.y;
  d.vx = Math.cos(d.richting);
  d.vy = Math.sin(d.richting);
  d.afstand = 0;
  d.geraakt.clear();
  d.punten.length = 0;
  d.punten.push({ x: d.x, y: d.y });
  for (; d.afstand < lengte; d.afstand += t.straal.stap) {
    const stap = Math.min(t.straal.stap, lengte - d.afstand);
    const zij = buig(d, spel, stap);
    const x = d.x + d.vx * stap - d.vy * zij, y = d.y + d.vy * stap + d.vx * zij;
    const punt = binnenVloer(x, y, 0, grens);
    // Als de tuit tegen de muur staat, teken geen teruglopend stukje
    // over de hand. Een stuiterende straal mag wel weer de kamer in.
    if (!terugkaatsen && (punt.x - d.x) * d.vx + (punt.y - d.y) * d.vy < 0) break;
    if (eersteBlok(d, punt, 0, grens.muur ?? []) !== Infinity) break;
    d.punten.push(punt);
    Object.assign(d, punt);
    if (punt.x !== x || punt.y !== y) {
      if (!terugkaatsen) break;
      if (punt.x !== x) d.vx *= -1;
      if (punt.y !== y) d.vy *= -1;
      terugkaatsen--;
    }
    if (d.vlaggen.has('zoeken')) {
      for (const v of spel.vijanden) if (afstand(v, punt) <= v.straal) d.geraakt.add(v);
    }
  }
  if (d.wapen !== 'spatel' && d.vlaggen.has('terug')) d.punten.push(...d.punten.slice(0, -1).reverse());
}

// De greep beweegt mee. Ook met speciaalsaus kan elke baan een vijand
// maar één keer raken. Achter de rug is de zwaai altijd voorbij.
function spatelStap(spel, d, acties) {
  const p = spel.speler;
  if (p.rol || p.wapen !== 'spatel') return false;
  const dx = p.x - d.punten[0].x, dy = p.y - d.punten[0].y;
  for (const punt of d.punten) {
    punt.x += dx;
    punt.y += dy;
  }
  d.x += dx;
  d.y += dy;
  const ux = Math.cos(d.richting), uy = Math.sin(d.richting);
  if (!d.zijbaan) p.zwaai = { x: ux, y: uy, tijd: d.leeftijd, breed: spel.slagen.some(s => s.zijbaan) };
  if (d.leeftijd <= t.spatel.actiefTot) {
    const raakt = v => (v.x - p.x) * ux + (v.y - p.y) * uy >= 0 &&
      d.punten.some(punt => afstand(punt, v) <= v.straal + d.straal);
    spel.klodders = spel.klodders.filter(k => !raakt(k));
    if (d.leeftijd === t.spatel.contact) plas(spel, d, d);
    if (d.leeftijd >= t.spatel.contact) for (const b of spel.bommen ?? []) {
      if (raakt(b)) tikBom(b, d, ux, uy, 'spatel');
    }
    if (d.leeftijd >= t.spatel.contact) for (const v of spel.vijanden) {
      if (d.getroffen.has(v) || !raakbaar(v) || !raakt(v)) continue;
      d.getroffen.add(v);
      raakVijand(v, d.schade, ux, uy);
      if (d.vlaggen.has('brand')) v.brand = t.brand.duur;
      plas(spel, d, v);
      acties.push({ soort: 'raak', spatel: true, x: v.x, y: v.y, hoogte: fles.hoogte,
        straal: v.straal, dx: ux, dy: uy, zijde: 0 });
      if (!v.levens && v.spel.actie !== 'ontploffen') {
        acties.push({ soort: 'uiteen', spatel: true, vijand: { ...v } });
      }
    }
  }
  return ++d.leeftijd < d.duur;
}

// De hele lichtende rand telt mee, ook tussen twee meetpunten van een
// schuine of golvende baan. Neem de plaatselijke richting voor de brokken.
function straalTreffer(d, v) {
  const bereik = v.straal + d.straal * t.straal.gloed;
  let vorige = d.punten[0];
  for (let i = 1; i < d.punten.length; i++) {
    const punt = d.punten[i];
    const dx = punt.x - vorige.x, dy = punt.y - vorige.y;
    const x = v.x - vorige.x, y = v.y - vorige.y;
    vorige = punt;
    const kwadraat = dx * dx + dy * dy;
    if (!kwadraat) continue;
    const deel = Math.max(0, Math.min(1, (x * dx + y * dy) / kwadraat));
    if ((x - deel * dx) ** 2 + (y - deel * dy) ** 2 <= bereik ** 2) {
      const lengte = Math.sqrt(kwadraat);
      return { x: dx / lengte, y: dy / lengte };
    }
  }
  if (d.punten.length === 1 && afstand(v, vorige) <= bereik) return { x: d.vx, y: d.vy };
}

function slagStap(spel, d, acties) {
  if (d.wapen === 'spatel') return spatelStap(spel, d, acties);
  const p = spel.speler;
  if (p.rol || p.wapen !== 'straal') return false;
  // Na loslaten blijft de hand nog even gericht. Alle zijstralen beginnen
  // aan diezelfde tuit. Reken terug van beeldhoogte naar de vloer voor schade.
  p.spuit ??= spuitstand(d.mik, d.leeftijd);
  const tuit = tuitVan(p.spuit, p, d.mik);
  const begin = { x: tuit.x, y: tuit.y + fles.hoogte };
  if (begin.x !== d.punten[0]?.x || begin.y !== d.punten[0]?.y || d.vlaggen.has('zoeken')) {
    berekenBaan(spel, d, begin);
  }
  if (d.leeftijd % t.straal.tussen === 0) {
    for (const b of spel.bommen ?? []) {
      const richting = straalTreffer(d, b);
      if (richting) tikBom(b, d, richting.x, richting.y, 'straal');
    }
    for (const v of spel.vijanden) {
      if (!raakbaar(v)) continue;
      const inslag = straalTreffer(d, v);
      if (!inslag) continue;
      verwond(v, d.schade, acties, d.vlaggen.has('brand'), inslag);
      if (!d.leeftijd) plas(spel, d, v);
    }
    if (!d.leeftijd) plas(spel, d, d);
  }
  return ++d.leeftijd < d.duur;
}

function takoStap(spel, acties) {
  const { speler: p, obstakels } = spel;
  const m = p.maatje, type = honden[m.soort];
  const hond = spel.tako ??= { x: p.x + (spel.terugkomst ? 42 : spel.soort === 'start' ? -doorgang.auto.naast : 0), y: p.y,
    straal: t.tako.straal, wacht: 0, soort: m.soort, spel: { vliegt: !!m.ufo } };
  hond.tijd = (hond.tijd ?? 0) + 1;
  if (hond.gevoerd) hond.gevoerd--;
  if (spel.terugkomst && spel.terugkomst.tijd < kennel.vallen + kennel.plof) return;
  if (hond.wacht) hond.wacht--;
  const vijand = type.schade && dichtste(hond, spel.vijanden, Infinity, v => !v.slaapt && raakbaar(v));
  const buit = type.haalt && !vijand && dichtste(hond, spel.buit ?? [], Infinity, b =>
    !b.inhoud && !b.prijs && !b.ritprijs && afstand(p, b) > t.tako.volgen);
  if (hond.draagt && !spel.buit?.includes(hond.draagt)) hond.draagt = null;
  const doel = hond.draagt ? p : vijand || buit || p;
  const stap = volgdoel(hond, doel, obstakels);
  const d = afstand(hond, stap);
  if (d && (doel !== p || hond.draagt || afstand(p, hond) > t.tako.volgen)) {
    const deel = Math.min(1, t.tako.snelheid * (m.ufo ? kennel.snel : 1) / stappenPerSeconde / d);
    verplaats(hond, (stap.x - hond.x) * deel, (stap.y - hond.y) * deel, obstakels);
  }
  if (hond.draagt) {
    Object.assign(hond.draagt, { x: hond.x, y: hond.y });
    if (m.dubbel && !type.schade) hond.draagt.dubbeleBuit = true;
    if (afstand(hond, p) < hond.straal + p.straal) hond.draagt = null;
  } else if (vijand && afstand(hond, vijand) <= hond.straal + vijand.straal && !hond.wacht) {
    hond.hapX = vijand.x - hond.x;
    hond.hapY = vijand.y - hond.y;
    raakVijand(vijand, type.schade * (m.dubbel ? 2 : 1), hond.hapX, hond.hapY);
    hond.wacht = t.tako.pauze;
    acties.push({ soort: 'raak', x: vijand.x, y: vijand.y, hoogte: fles.hoogte, straal: vijand.straal,
      dx: vijand.duwX, dy: vijand.duwY, zijde: 0, uitgeschakeld: !vijand.levens && vijand.spel.actie !== 'ontploffen',
      vijand: { ...vijand } });
  } else if (buit && afstand(hond, buit) <= hond.straal) hond.draagt = buit;
}

export function itemStap(spel, acties) {
  const trap = spel.trapAanval;
  if (trap) {
    if (trap.duur === t.kick.duur) {
      schokgolf(spel, { ...trap, straal: t.kick.straal }, 'trap');
      for (const v of spel.vijanden) {
        if (afstand(trap, v) <= t.kick.straal + v.straal) verwond(v, t.kick.schade, acties, true);
      }
    }
    if (!--trap.duur) spel.trapAanval = null;
  }
  if (spel.magnetron && !--spel.magnetron) {
    for (const v of spel.vijanden) verwond(v, t.magnetron.schade, acties);
    spel.ping = stappenPerSeconde;
    acties.push({ soort: 'goud' });
  } else if (spel.ping) spel.ping--;
  for (const v of spel.vijanden) {
    if (v.brand && --v.brand % t.brand.tussen === 0) verwond(v, t.brand.schade, acties);
  }
  if (spel.ketchup?.length) spel.ketchup = spel.ketchup.filter(k => {
    if (--k.duur % t.ketchup.tussen === 0) {
      for (const v of spel.vijanden) if (afstand(k, v) <= k.straal + v.straal) verwond(v, k.schade, acties);
    }
    return k.duur > 0;
  });
  spel.speler.zwaai = null;
  spel.speler.spuit = null;
  if (spel.slagen?.length) spel.slagen = spel.slagen.filter(d => slagStap(spel, d, acties));
  if (spel.speler.maatje && !spel.speler.maatje.training) takoStap(spel, acties);
  else if (spel.tako) spel.tako = null;
}
