import { kamer, tegel, vloer } from '../data/instellingen.js';

const half = tegel / 2;

export function vak(plek, gebied = kamer) {
  const kolom = Math.floor((plek.x - vloer.x) / tegel);
  const rij = Math.floor((plek.y - vloer.y) / tegel);
  return rij * (gebied.kolommen ?? kamer.kolommen) + kolom;
}

export function tegelMidden({ kolom, rij }) {
  return { x: vloer.x + (kolom + 0.5) * tegel, y: vloer.y + (rij + 0.5) * tegel };
}

export function binnenVloer(x, y, straal, gebied = vloer) {
  return {
    x: Math.min(gebied.x + gebied.breedte - straal, Math.max(gebied.x + straal, x)),
    y: Math.min(gebied.y + gebied.hoogte - straal, Math.max(gebied.y + straal, y)),
  };
}

// Los beide assen apart op zodat je langs de rand kunt blijven lopen.
export function verplaats(figuur, dx, dy, obstakels) {
  const x = figuur.x + dx;
  const y = figuur.y + dy;
  const plek = binnenVloer(x, y, figuur.straal, obstakels.gebied);
  const marge = half + figuur.straal;
  for (const blok of obstakels) {
    if (figuur.spel?.vliegt && !blok.blokkeertVlucht) continue;
    if (Math.abs(figuur.y - blok.y) < marge && Math.abs(plek.x - blok.x) < marge) {
      plek.x = blok.x + Math.sign(figuur.x - blok.x) * marge;
    }
    if (Math.abs(plek.x - blok.x) < marge && Math.abs(plek.y - blok.y) < marge) {
      plek.y = blok.y + Math.sign(figuur.y - blok.y) * marge;
    }
  }
  Object.assign(figuur, plek);
  return { botsX: x !== plek.x, botsY: y !== plek.y };
}

// Het eerste snijpunt van een lijn met een blok, als fractie van de stap.
// Dit telt ook de afstand van de hand tot de tuit mee bij het schieten.
export function eersteBlok(van, tot, straal, obstakels, schot = false) {
  return eersteBotsing(van, tot, straal, obstakels, schot)?.fractie ?? Infinity;
}

export function eersteBotsing(van, tot, straal, obstakels, schot = false) {
  let eerste = null;
  const marge = half + straal;
  for (const blok of obstakels) {
    if (schot && !blok.blokkeertSchot) continue;
    let begin = 0, eind = 1;
    for (const as of ['x', 'y']) {
      const stap = tot[as] - van[as];
      const afstand = blok[as] - van[as];
      if (!stap) {
        if (Math.abs(afstand) >= marge) eind = -1;
        continue;
      }
      const a = (afstand - marge) / stap;
      const b = (afstand + marge) / stap;
      begin = Math.max(begin, Math.min(a, b));
      eind = Math.min(eind, Math.max(a, b));
    }
    if (begin < eind && (!eerste || begin < eerste.fractie)) eerste = { fractie: begin, blok };
  }
  return eerste;
}

// Alleen een omweg zoeken als de rechte lijn naar de speler geblokkeerd is.
export function volgdoel(vijand, speler, obstakels) {
  const vliegt = vijand.spel?.vliegt;
  const blokken = vliegt ? obstakels.gebied?.muur ?? obstakels.filter(o => o.blokkeertVlucht) : obstakels;
  const vrij = doel => eersteBlok(vijand, doel, vijand.straal, blokken) === Infinity;
  if (vrij(speler)) return speler;
  // Tegen de muur staat de kleinere speler soms dichterbij de wand
  // dan de prei kan komen. De vlucht hoeft maar tot het raakpunt vrij te zijn.
  if (vliegt && speler.straal) {
    const dx = speler.x - vijand.x, dy = speler.y - vijand.y;
    const afstand = Math.hypot(dx, dy);
    const raak = speler.straal + vijand.straal;
    if (afstand <= raak || vrij({ x: speler.x - dx * raak / afstand, y: speler.y - dy * raak / afstand })) return speler;
  }
  const raster = obstakels.gebied ?? kamer;
  const breedte = raster.kolommen;
  const begin = vak(vijand, raster), einde = vak(speler, raster);
  const dicht = (vliegt ? raster.dichtVlucht : raster.dicht) ?? new Set(blokken.map(o => vak(o, raster)));
  const vorige = new Map([[begin, null]]);
  const rij = [begin];
  for (const hier of rij) {
    if (hier === einde) break;
    for (const buur of [hier - 1, hier + 1, hier - breedte, hier + breedte]) {
      if (buur < 0 || buur >= breedte * raster.rijen || dicht.has(buur) || vorige.has(buur)) continue;
      if (Math.abs(hier % breedte - buur % breedte) > 1) continue;
      vorige.set(buur, hier);
      rij.push(buur);
    }
  }
  if (!vorige.has(einde)) return vijand;
  for (let i = einde; i !== null; i = vorige.get(i)) {
    const doel = tegelMidden({ kolom: i % breedte, rij: Math.floor(i / breedte) });
    if (vrij(doel)) return doel;
  }
  return vijand;
}

// Elke nieuwe lijst krijgt nieuwe aansluitingen, schaduwen en paden.
export function verwijderMeubels(spel, weg) {
  if (!weg.size) return;
  const gebied = spel.obstakels.gebied;
  spel.obstakels = spel.obstakels.filter(o => !weg.has(o));
  if (spel.inrichting) spel.inrichting = spel.inrichting.filter(o => !weg.has(o));
  if (gebied) {
    spel.obstakels.gebied = gebied;
    for (const o of weg) gebied.dicht?.delete(vak(o, gebied));
  }
  if (weg.has(spel.kast)) {
    spel.kast = null;
    spel.kijkt = 0;
  }
}
