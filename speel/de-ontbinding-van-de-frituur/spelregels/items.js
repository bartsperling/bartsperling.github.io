import { held, stappenPerSeconde, tegel, vloer } from '../data/instellingen.js';
import { winkel } from '../data/economie.js';
import { items, perNummer, tuning } from '../data/itemregels.js';
import { rng } from '../referentie/verdieping.js';
import { tegelMidden } from './obstakels.js';
import { berekenStats, maakSchoten } from '../referentie/stats.js';
import { toonVondst } from './presentatie.js';

// Sorteer ook vermenigvuldigers. Zelfs de afronding blijft zo onafhankelijk van de pakvolgorde.
export function herbereken(p) {
  p.items.sort((a, b) => a.nr - b.nr);
  const lijst = [...p.items, ...(p.gegeten ?? [])];
  if (p.items.some(i => i.groep === 'Sauzen')) {
    for (const i of p.items) if (i.metSaus) lijst.push({ mod: i.metSaus });
  }
  // De laadtijd hoort alleen bij het gekozen wapen. Sambal op de spatel
  // geeft extra bereik, maar de spatel hoeft geen straal op te laden.
  const { wapen, vlaggen } = maakSchoten(p.items, {}, 0)[0];
  for (const i of p.items) {
    if (i.wapen === wapen && i.laadtijdFactor) lijst.push({ mod: { vuurMaal: i.laadtijdFactor } });
  }
  p.stats = berekenStats(held, lijst);
  p.stats.bereik = Math.max(1, p.stats.bereik);
  p.maxHarten = p.items.reduce((som, i) => som + (i.harten ?? 0), held.harten);
  p.harten = Math.min(p.harten, p.maxHarten);
  if (p.wapen && p.wapen !== wapen) p.wachttijd = 0;
  else p.wachttijd = Math.min(p.wachttijd ?? 0, stappenPerSeconde / p.stats.vuur);
  p.wapen = wapen;
  p.vlaggen = vlaggen;
  p.laden = 0;
}

export function geefItem(p, nr, lading) {
  if (nr === 109) p.maatje ??= { soort: 'tako' };
  const item = perNummer.get(nr);
  let oud;
  if (item.gebruik) {
    oud = p.actief;
    if (oud) p.items = p.items.filter(i => !i.gebruik);
    p.actief = { nr, lading: lading ?? item.lading };
  }
  p.items.push(item);
  herbereken(p);
  if (item.vol) p.harten = p.maxHarten;
  else if (item.harten) p.harten += item.harten;
  return oud;
}

export function verwijderItem(p, nr) {
  if (nr === 109) delete p.maatje;
  p.items = p.items.filter(i => i.nr !== nr);
  if (p.actief?.nr === nr) p.actief = null;
  herbereken(p);
}

export function wisselItem(spel, nr) {
  const p = spel.speler;
  if (nr === 109 && p.maatje && (p.maatje.training || p.maatje.soort !== 'tako')) return;
  if (p.items.some(i => i.nr === nr)) verwijderItem(p, nr);
  else {
    geefItem(p, nr);
    spel.gezien?.add(nr);
  }
  if (!p.maatje) spel.tako = null;
}

export function laadBij(p, blokken) {
  if (p.actief) p.actief.lading = Math.min(perNummer.get(p.actief.nr).lading, p.actief.lading + blokken);
}

export function gebruikItem(spel) {
  const p = spel.speler, a = p.actief;
  if (!a || !p.harten || spel.snackkaart || spel.hondenkaart || spel.ontsluiten || p.rol) return false;
  const item = perNummer.get(a.nr);
  if (a.lading < item.lading) return false;
  if (item.gebruik === 'magnetron') {
    if (spel.magnetron) return false;
    spel.magnetron = tuning.magnetron.duur;
  }
  if (item.gebruik === 'kick') spel.trapAanval = { x: p.x, y: p.y, duur: tuning.kick.duur };
  if (item.gebruik === 'herrol') {
    let veranderd = false;
    for (const b of [...(spel.bladen ?? []), ...(spel.winkel ?? [])]) {
      if (!b.nr || b.verkocht) continue;
      const nr = trek(spel, b.plek ?? 'winkel');
      if (nr) {
        b.nr = nr;
        delete b.lading;
        veranderd = true;
      }
    }
    if (!veranderd) return false;
  }
  a.lading = 0;
  spel.geluiden.push('gebruiken');
  return true;
}

const afstand = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const midden = { x: vloer.x + vloer.breedte / 2, y: vloer.y + vloer.hoogte / 2 };

// Elke ruimte heeft een eigen worp. Alleen al geziene nummers vallen af.
function trek(spel, plek) {
  const opties = plek => items.filter(i => i.plek.includes(plek) && !spel.gezien.has(i.nr));
  let keuze = opties(plek);
  if (!keuze.length) keuze = opties('vies_hoekje');
  if (!keuze.length) return;
  const item = keuze[Math.floor(rng(spel.itemSeed++)() * keuze.length)];
  spel.gezien.add(item.nr);
  return item.nr;
}

function vrijePlek(spel, doel) {
  const vrij = [];
  const grens = spel.obstakels.gebied ?? vloer;
  const bezet = [...spel.obstakels, ...spel.bladen, ...(spel.buit ?? [])];
  for (let rij = 0; rij < grens.hoogte / tegel; rij++) {
    for (let kolom = 0; kolom < grens.breedte / tegel; kolom++) {
      const plek = tegelMidden({ kolom, rij });
      if (spel.winkel) {
        plek.x += grens.x - vloer.x;
        plek.y += grens.y - vloer.y;
        if (plek.x > grens.x + grens.breedte - tegel / 2 || plek.y > grens.y + grens.hoogte - tegel / 2) continue;
      }
      if (bezet.some(o => afstand(plek, o) < tegel)) continue;
      if (spel.auto && afstand(spel.auto, plek) < 2 * tegel) continue;
      if ((spel.soort === 'baas' || doel !== midden) && afstand(plek, spel.speler) < tegel) continue;
      vrij.push(plek);
    }
  }
  return vrij.sort((a, b) => afstand(a, doel) - afstand(b, doel))[0] ?? doel;
}

export function plaatsBlad(spel, plek) {
  const nr = trek(spel, plek);
  const doel = plek === 'baas' ? { x: midden.x + 3 * tegel, y: midden.y } : midden;
  if (nr) spel.bladen.push({ ...vrijePlek(spel, doel), plek, nr });
}

export function plaatsItems(spel, verdieping, gezien) {
  spel.gezien = gezien;
  spel.bladen = [];
  spel.itemSeed = verdieping.itemSeed ^ Math.imul(spel.cel, 0x9e3779b9);
  const kies = rng(spel.itemSeed++);
  if (spel.soort === 'schat') plaatsBlad(spel, 'vies_hoekje');
  if (spel.soort === 'geheim' && kies() < tuning.geheimKans) plaatsBlad(spel, 'geheim');
  if (spel.winkel && kies() >= 1 - tuning.winkelKans) {
    const nr = trek(spel, 'winkel');
    const i = Math.floor(kies() * spel.winkel.length);
    const oud = spel.winkel[i];
    const normaal = winkel.itemPrijs;
    if (nr) spel.winkel[i] = { nr, normaal, prijs: oud.prijs < oud.normaal ? Math.ceil(normaal / 2) : normaal };
  }
}

export function ontvangItem(spel, bron) {
  const oud = geefItem(spel.speler, bron.nr, bron.lading);
  toonVondst(spel, bron);
  if (bron.prijs) spel.geluiden.push('kassa');
  if (oud) {
    if (bron.prijs) {
      const { x, y } = spel.speler;
      spel.bladen.push({ x, y, ...oud, wacht: true, plek: 'winkel' });
    } else Object.assign(bron, oud, { wacht: true });
  } else if (!bron.prijs) spel.bladen.splice(spel.bladen.indexOf(bron), 1);
}

export function ruilblad(spel) {
  if (!spel.speler.actief) return;
  return spel.bladen?.find(b => !b.wacht && perNummer.get(b.nr).gebruik && afstand(b, spel.speler) <= tuning.pakken);
}

export function pakBlad(spel) {
  if (!spel.speler.harten || spel.snackkaart || spel.speler.rol) return;
  for (const b of spel.bladen ?? []) {
    if (b.nr === 109 && spel.speler.maatje) continue;
    if (afstand(b, spel.speler) > tuning.pakken) b.wacht = false;
    else if (!b.wacht && !(spel.speler.actief && perNummer.get(b.nr).gebruik)) return ontvangItem(spel, b);
  }
}

export function verliesToupet(spel) {
  const p = spel.speler;
  if (!p.toupetLos) return;
  p.toupetLos = false;
  const item = p.items.find(i => i.vlaggen?.includes('toupet'));
  if (!item) return;
  verwijderItem(p, item.nr);
  spel.bladen ??= [];
  const doel = { x: p.x - p.looprichting.x * tegel, y: p.y - p.looprichting.y * tegel };
  const plek = vrijePlek(spel, doel);
  spel.bladen.push({ ...plek, nr: item.nr, plek: 'vies_hoekje', wacht: true, los: true });
}
