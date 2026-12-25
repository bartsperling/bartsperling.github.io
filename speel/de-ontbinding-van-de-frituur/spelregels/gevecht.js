import { fles, stappenPerSeconde, tegel } from '../data/instellingen.js';
import { maakSchoten } from '../referentie/stats.js';
import { flesVan, tuning } from '../data/itemregels.js';
import { buig, itemStap, plas, slag } from './itemgevecht.js';
import { verliesToupet } from './items.js';
import { rolStap, stap } from './beweging.js';
import { bommenStap } from './bitterbal.js';
import { tikBom } from './kaatsen.js';
import { binnenVloer, eersteBotsing } from './obstakels.js';
import { raakSpeler, raken, verplaatsKlodders } from './groente.js';
import { afronden, beweegVijanden, raakbaar, raakVijand } from './vijanden.js';
import { plasOnderVoeten, verouderPlas } from './plassen.js';
import { trap } from '../data/verdiepingen.js';
import { trapPlek } from './vormen.js';
import { naBaasTreffers } from './bazen.js';
export { maakSpel } from './kamer.js';

function knijp(spel, richting, gebeurtenissen) {
  const { speler, druppels } = spel;
  speler.knijp = Math.max(0, speler.knijp - 1);
  if (speler.wachttijd > 0) speler.wachttijd--;
  if (!richting) {
    speler.laden = 0;
    speler.wachttijd = Math.max(0, speler.wachttijd);
    return;
  }
  speler.blik = richting;
  if (speler.wapen === 'straal') speler.laden = Math.min(tuning.straal.laden, speler.laden + 1);
  if (speler.wachttijd > 1e-8 || (speler.wapen === 'straal' && speler.laden < tuning.straal.laden)) return;

  const graden = Math.atan2(richting.y, richting.x) * 180 / Math.PI;
  const flesSaus = flesVan(speler.items)?.saus;
  const waaier = speler.items.find(i => i.waaier)?.waaier;
  for (const [i, schot] of maakSchoten(speler.items, speler.stats, graden).entries()) {
    schot.saus = waaier?.[i] ?? flesSaus;
    const hoek = schot.hoek * Math.PI / 180;
    const dikte = (schot.vlaggen.has('dik') ? tuning.dik : 1) * (schot.vlaggen.has('mini') ? tuning.mini : 1);
    if (schot.wapen !== 'schot') {
      slag(spel, schot, hoek, dikte, schot.hoek !== graden);
      continue;
    }
    const snelheid = fles.pixelsPerSeconde * schot.snelheid / stappenPerSeconde;
    // Alleen de snelheid op het moment van knijpen gaat mee in de druppel.
    druppels.push({
      x: speler.x + richting.x * fles.afstand,
      y: speler.y + richting.y * fles.afstand,
      vx: Math.cos(hoek) * snelheid + speler.vx * fles.meebewegen,
      vy: Math.sin(hoek) * snelheid + speler.vy * fles.meebewegen,
      schade: schot.schade, saus: schot.saus, straal: fles.straal * dikte, vlaggen: schot.vlaggen,
      stuiters: schot.vlaggen.has('stuiter') ? tuning.stuiters : 0,
      geraakt: schot.vlaggen.has('doorboren') ? new Set() : null,
      richting, leeftijd: 0,
      bereik: schot.bereik * tegel, afstand: 0,
    });
  }
  speler.laden = 0;
  speler.wachttijd += stappenPerSeconde / speler.stats.vuur;
  speler.knijp = fles.knijpStappen;
  gebeurtenissen.push(speler.wapen === 'spatel' ? { soort: 'knijp', zwaai: true } :
    speler.wapen === 'straal' ? { soort: 'knijp', sambal: true } : { soort: 'knijp' });
}

function raaktOnderweg(vijand, van, tot) {
  const dx = tot.x - van.x;
  const dy = tot.y - van.y;
  const projectie = (vijand.x - van.x) * dx + (vijand.y - van.y) * dy;
  const deel = Math.max(0, Math.min(1, projectie / (dx * dx + dy * dy || 1)));
  return raken(vijand, { x: van.x + dx * deel, y: van.y + dy * deel, straal: tot.straal });
}

function vlieg(druppel, spel, gebeurtenissen) {
  const { speler, vijanden, obstakels } = spel;
  // Test het hele afgelegde stukje. Bij het eerste beeld hoort de afstand
  // tussen de hand en de tuit daar ook bij, voor contact van heel dichtbij.
  const van = druppel.afstand === 0 ? speler : { x: druppel.x, y: druppel.y };
  druppel.leeftijd++;
  const snelheid = Math.hypot(druppel.vx, druppel.vy);
  if (druppel.terug) {
    const af = Math.hypot(speler.x - druppel.x, speler.y - druppel.y);
    if (af <= speler.straal + druppel.straal) {
      plas(spel, druppel, druppel);
      return false;
    }
    druppel.vx = (speler.x - druppel.x) / af * snelheid;
    druppel.vy = (speler.y - druppel.y) / af * snelheid;
  }
  const stap = Math.min(snelheid, druppel.bereik - druppel.afstand);
  const zij = buig(druppel, spel, stap);
  druppel.x += (druppel.vx * stap - druppel.vy * zij) / snelheid;
  druppel.y += (druppel.vy * stap + druppel.vx * zij) / snelheid;
  druppel.afstand += stap;
  const blokken = druppel.vlaggen?.has('prikker') ? obstakels.gebied?.muur ?? [] : obstakels;
  const botsing = eersteBotsing(van, druppel, druppel.straal, blokken, true);
  if (botsing) {
    druppel.x = van.x + (druppel.x - van.x) * botsing.fractie;
    druppel.y = van.y + (druppel.y - van.y) * botsing.fractie;
  }
  for (const bom of spel.bommen ?? []) {
    if (!raaktOnderweg(bom, van, druppel)) continue;
    tikBom(bom, druppel, druppel.vx, druppel.vy, 'druppel');
    if (druppel.geraakt || druppel.vlaggen?.has('terug')) continue;
    plas(spel, druppel, bom);
    gebeurtenissen.push({ soort: 'spat', saus: druppel.saus, x: bom.x, y: bom.y,
      hoogte: fles.hoogte, dx: druppel.vx / snelheid, dy: druppel.vy / snelheid });
    return false;
  }
  for (const doel of vijanden) {
    if (!raakbaar(doel) || druppel.geraakt?.has(doel) || !raaktOnderweg(doel, van, druppel)) continue;
    plas(spel, druppel, doel);
    raakVijand(doel, druppel.schade, druppel.vx, druppel.vy);
    // Afstand van de vlieglijn tot het midden, met teken voor de geraakte kant.
    const opzij = (druppel.y - doel.y) * doel.duwX - (druppel.x - doel.x) * doel.duwY;
    const uitgeschakeld = doel.levens <= 0 && doel.spel.actie !== 'ontploffen';
    gebeurtenissen.push({
      soort: 'raak', saus: druppel.saus, x: doel.x, y: doel.y, hoogte: fles.hoogte,
      dx: doel.duwX, dy: doel.duwY, straal: doel.straal,
      zijde: Math.max(-1, Math.min(1, opzij / (doel.straal + druppel.straal))),
      uitgeschakeld, vijand: uitgeschakeld ? { ...doel } : null,
    });
    if (!druppel.geraakt && !druppel.terug && druppel.vlaggen?.has('terug')) {
      druppel.terug = true;
      druppel.geraakt = new Set([doel]);
      druppel.bereik += druppel.afstand;
      return true;
    }
    if (!druppel.geraakt) return false;
    druppel.geraakt.add(doel);
  }
  const plek = binnenVloer(druppel.x, druppel.y, druppel.straal, obstakels.gebied);
  // Bepaal bij een hoek welke van de twee muren als eerste geraakt werd.
  const langsX = druppel.x === plek.x ? 0 : (druppel.x - plek.x) / (druppel.x - van.x);
  const langsY = druppel.y === plek.y ? 0 : (druppel.y - plek.y) / (druppel.y - van.y);
  const voorbij = Math.max(langsX, langsY);
  let muur = null;
  if (voorbij > 0) {
    if (langsX >= langsY) muur = druppel.x < plek.x ? 'links' : 'rechts';
    else muur = druppel.y < plek.y ? 'boven' : 'onder';
    plek.x = druppel.x - voorbij * (druppel.x - van.x);
    plek.y = druppel.y - voorbij * (druppel.y - van.y);
  } else if (botsing?.blok.muur) {
    const { x, y } = botsing.blok;
    muur = Math.abs(x - plek.x) > Math.abs(y - plek.y)
      ? x > plek.x ? 'rechts' : 'links'
      : y > plek.y ? 'onder' : 'boven';
  } else if (!botsing && druppel.afstand < druppel.bereik) return true;
  if ((muur || botsing) && druppel.stuiters && druppel.afstand < druppel.bereik) {
    const horizontaal = muur ? muur === 'links' || muur === 'rechts'
      : Math.abs(botsing.blok.x - plek.x) > Math.abs(botsing.blok.y - plek.y);
    const as = horizontaal ? 'vx' : 'vy';
    druppel[as] *= -1;
    Object.assign(druppel, plek);
    druppel.stuiters--;
    druppel.geraakt?.clear();
    return true;
  }
  if (!druppel.terug && druppel.vlaggen?.has('terug')) {
    Object.assign(druppel, plek);
    druppel.terug = true;
    druppel.bereik += druppel.afstand;
    druppel.geraakt?.clear();
    return true;
  }
  const hoogte = fles.hoogte * Math.min(1, (1 - druppel.afstand / druppel.bereik) / (1 - fles.dalenVanaf));
  plas(spel, druppel, plek);
  gebeurtenissen.push({
    soort: 'spat', saus: druppel.saus, ...plek, hoogte, muur,
    steen: muur ? undefined : botsing?.blok,
    dx: druppel.vx / snelheid, dy: druppel.vy / snelheid,
  });
  return false;
}

export function speelStap(spel, lopen, richten, rolGevraagd = false) {
  const { speler, vijanden } = spel;
  if (speler.harten === 0) return [];
  const gebeurtenissen = [];
  speler.bescherming = Math.max(0, speler.bescherming - 1);
  spel.plassen = spel.plassen.filter(verouderPlas);
  const wasAanHetRollen = Boolean(speler.rol);
  const rolt = rolStap(speler, lopen, rolGevraagd, spel.obstakels);
  if (speler.rol?.tijd === 1) gebeurtenissen.push({ soort: 'rol' });
  const langs = spel.trap && trapPlek(spel.trap, speler).langs;
  const tempo = langs > 0 && langs < trap.lengte ? trap.tempo : plasOnderVoeten(spel)?.factor;
  if (!rolt) stap(speler, lopen, spel.obstakels, tempo, wasAanHetRollen);
  knijp(spel, rolt ? null : richten, gebeurtenissen);
  beweegVijanden(spel, gebeurtenissen);
  itemStap(spel, gebeurtenissen);
  if (spel.bommen?.length) bommenStap(spel, gebeurtenissen);
  spel.druppels = spel.druppels.filter(d => vlieg(d, spel, gebeurtenissen));
  if (spel.baas?.levens) naBaasTreffers(spel, gebeurtenissen);
  spel.vijanden = vijanden.filter(v => afronden(v, spel, gebeurtenissen));
  if (!spel.vijanden.length) {
    if (vijanden.length && speler.harten) gebeurtenissen.push({ soort: 'vrij' });
    // Liggende smurrie droogt in haar eigen tijd op en vertraagt nog wel.
    spel.klodders = [];
  } else {
    verplaatsKlodders(spel, gebeurtenissen);
    // Na het lopen controleren, zodat je direct veilig bent zodra je eruit stapt.
    const plas = plasOnderVoeten(spel);
    if (plas) raakSpeler(speler, plas.naam, gebeurtenissen, plas.schade);
  }
  if (speler.toupetLos) verliesToupet(spel);
  return gebeurtenissen;
}
