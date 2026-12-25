import { autorit as r, doorgang } from '../data/verdiepingen.js';
import { economie } from '../data/economie.js';
import { rng } from '../referentie/verdieping.js';

export const afgelegd = t => Math.round(t * (r.vaart + r.versnelling * t / doorgang.gang));

// De vloer bestaat uit rechte stukken. Tussen twee smallere doorgangen
// ligt minstens één breed stuk. De overlap moet de hele auto doorlaten.
function maakGang(kies) {
  const w = r.weg;
  const delen = [{ x: 0, eind: w.aanloop, boven: 88, onder: 288 }];
  const pak = lijst => lijst[Math.floor(kies() * lijst.length)];
  let breedOver = 0, kant = 0, herhaald = false;
  while (delen.at(-1).eind < afgelegd(doorgang.gang) + 768) {
    const vorige = delen.at(-1);
    const smal = !breedOver;
    const past = ([a, b]) => Math.min(vorige.onder, b) - Math.max(vorige.boven, a) >= w.opening &&
      !(a === vorige.boven && b === vorige.onder);
    const opties = (smal ? w.doorgangen : breedOver === 2 ? w.centrum : w.tussen).filter(past);
    const wissel = opties.filter(([a, b]) => smal ? Math.sign(a + b - 2 * r.midden) !== kant :
      w.doorgangen.some(([y, z]) => Math.sign(y + z - 2 * r.midden) !== kant && Math.min(b, z) - Math.max(a, y) >= w.opening));
    const [boven, onder] = pak(herhaald && wissel.length ? wissel : opties);
    if (smal) {
      const nieuw = Math.sign(boven + onder - 2 * r.midden);
      herhaald = kant === nieuw;
      kant = nieuw;
      breedOver = kies() < 0.32 ? 3 : 1;
    } else breedOver--;
    const x = vorige.eind;
    delen.push({ x, eind: x + pak(smal || breedOver === 1 ? w.lengtes : w.oversteken), boven, onder });
  }
  let ingang = r.midden;
  for (const [i, d] of delen.entries()) {
    const na = delen[i + 1] ?? d;
    d.ingang = ingang;
    ingang = d.uitgang = (Math.max(na.boven, d.boven) + Math.min(na.onder, d.onder)) / 2;
  }
  return delen;
}

export function wegvak(rit, x) {
  return rit.delen.find(d => d.eind > x) ?? rit.delen.at(-1);
}

// Alleen de looplijn van de inzittenden en de verdeling van de doelen
// buigen vóór een hoek af. De muren zelf blijven haaks.
export function middenlijn(rit, x) {
  const d = wegvak(rit, x), m = r.weg.aansturen;
  const t = Math.max(0, Math.min(1, (x - d.x - m) / (d.eind - d.x - 2 * m)));
  return d.ingang + (d.uitgang - d.ingang) * t;
}

function rijruimte(rit, x, maat) {
  const voor = wegvak(rit, x + maat.voor);
  const achter = wegvak(rit, x - maat.achter);
  return { boven: Math.max(voor.boven, achter.boven) + maat.boven,
    onder: Math.min(voor.onder, achter.onder) - maat.onder };
}

// Houd het aanloopvlak vrij en kies altijd een plek binnen één recht stuk.
// Stuur bewust uit de rijlijn om de afzet mee te pakken.
function zetSchansen(route, toeval) {
  const s = r.schans, rand = s.lengte / 2 + 12;
  return s.tijden.map(t => {
    const tijd = t + Math.round((2 * toeval() - 1) * s.speling);
    const richtpunt = afgelegd(tijd) + r.x;
    const d = wegvak(route, richtpunt);
    const x = Math.max(d.x + rand, Math.min(d.eind - rand, richtpunt));
    const ruimte = s.breedte / 2 + 13;
    const lijn = middenlijn(route, x) + (toeval() < 0.5 ? -1 : 1) * (s.uitwijk + toeval() * s.extra);
    const y = Math.round(Math.max(d.boven + ruimte, Math.min(d.onder - ruimte, lijn)));
    const landing = x + afgelegd(tijd + s.vlucht) - afgelegd(tijd);
    return { x, y, landing };
  });
}

function opSchans(route, x, y) {
  return route.schansen.some(s => Math.abs(x - s.x) < r.schans.lengte / 2 + 19 &&
    Math.abs(y - s.y) < r.schans.breedte / 2 + 19);
}

// Houd de stukken tussen de sprongen open. Alleen bij de landing
// staat een compacte stapel, met een vrij stuk vloer aan weerszijden.
function zetVoorraad(route, doelen, toeval) {
  const v = r.voorraad;
  const maat = { voor: v.kant, achter: v.kant, boven: v.kant, onder: v.kant };
  for (const s of route.schansen) {
    const midden = middenlijn(route, s.landing);
    const naam = v.soorten[Math.floor(toeval() * v.soorten.length)];
    for (const dx of [-v.afstand, 0, v.afstand]) {
      const x = s.landing + dx;
      const { boven, onder } = rijruimte(route, x, maat);
      const y = Math.round(Math.max(boven + v.rij, Math.min(onder - v.rij, midden)));
      for (const dy of [-v.rij, 0, v.rij]) {
        if (y + dy < boven || y + dy > onder) continue;
        if (doelen.some(o => Math.abs(o.x - x) < 32 && Math.abs(o.y - y - dy) < 30)) continue;
        const type = dx || dy ? { naam } : r.doelen[Math.floor(toeval() * r.doelen.length)];
        doelen.push({ ...type, x, y: y + dy, stapel: true });
      }
    }
  }
}

export function beginRit(run, passagier) {
  const zaad = run.seed ^ Math.imul(run.verdieping.diepte, 0x45d9f3b);
  const groep = rng(zaad ^ 0x7162), prijs = rng(zaad ^ 0x7310);
  const weg = rng(zaad ^ 0x4a1f);
  const route = { delen: maakGang(weg) };
  route.schansen = zetSchansen(route, rng(zaad ^ 0x7d8b));
  const kies = reeks => reeks[Math.floor(groep() * reeks.length)];
  const banen = [-2, -1, 0, 1, 2];
  const doelen = [], bochten = [];
  let baan = kies(banen), tel = r.eerste;
  for (let i = 0; i < r.groepen; i++) {
    if (i) {
      // Schud per reeks, zodat elke rit even lang blijft. Kies de grootste
      // haalbare oversteek als de gewenste afstand niet vanaf deze baan past.
      if (!bochten.length) bochten.push(...r.bochten);
      const [bocht] = bochten.splice(Math.floor(groep() * bochten.length), 1);
      const afstand = Math.min(kies(bocht.afstanden), 2 + Math.abs(baan));
      baan = kies(banen.filter(j => Math.abs(j - baan) === afstand));
      tel += bocht.tussen;
    }
    for (let j = 0; j < 3; j++) {
      const type = j === 1 && i % 2 ? { naam: i % 6 === 1 ? 'Koelkast' : 'Krat' } : kies(r.doelen);
      const x = afgelegd(tel) + r.x + 47 + j * 38;
      const lijn = middenlijn(route, x - 30);
      const { boven, onder } = rijruimte(route, x - 30, r.weg.doelen);
      const doel = Math.round(lijn + r.baan * baan + (groep() - 0.5) * 10);
      const y = Math.max(boven + 12, Math.min(onder - 12, doel));
      if (!opSchans(route, x, y)) doelen.push({ ...type, x, y, groep: i });
    }
  }
  zetVoorraad(route, doelen, rng(zaad ^ 0x9821));
  let beloning = r.prijzen[Math.floor(prijs() * r.prijzen.length)];
  if (beloning === 'meal') beloning += Math.floor(prijs() * economie.doosjes.length);
  return { soort: 'gang', tijd: 0, duur: doorgang.gang, passagier, doelen, beloning,
    ...route, schade: 0, contact: 0, bescherming: 0, klappen: [], hoogte: 0,
    weg: 0, x: r.x, y: r.midden, vy: 0, hoek: 0, score: 0, sporen: [], verf: [null, null], schok: 0 };
}

function raakWand(rit, acties) {
  const { boven, onder } = rijruimte(rit, rit.weg + rit.x, r.weg.wagen);
  if (rit.y > boven + r.weg.los && rit.y < onder - r.weg.los) rit.contact = 0;
  const kant = rit.y < boven ? -1 : rit.y > onder ? 1 : 0;
  if (!kant) return;
  const van = rit.y;
  rit.y = kant < 0 ? boven : onder;
  rit.vy = 0;
  if (rit.contact === kant) return;
  rit.contact = kant;
  // Ook tijdens de bescherming blijft de muur dicht. Een aanhoudende
  // schram wordt na afloop van die tijd geen tweede klap.
  if (rit.bescherming) return;
  rit.bescherming = r.bescherming;
  rit.schade++;
  rit.schok = r.bescherming;
  const rand = kant < 0 ? boven - r.weg.wagen.boven : onder + r.weg.wagen.onder;
  rit.y -= kant * r.weg.afzet;
  rit.bots = { kant, y: rand, tijd: rit.tijd, verschil: van - rit.y, schade: rit.schade };
  rit.klappen.push(rit.bots);
  acties.push({ soort: 'metaalslag' }, { soort: 'banden' }, { soort: 'splinters' });
  if (rit.schade >= r.botsingen) {
    rit.hoogte = 0;
    rit.afzet = null;
    rit.pech = rit.tijd;
    rit.duur = rit.tijd + r.pech.duur;
  }
}

// De schaduw, de afzet en de botsingen blijven op de vloer. In de lucht
// stuurt de speler door en kan hij de plek van de klap nog veranderen.
function spring(rit, pos, acties) {
  const s = r.schans, t = rit.tijd;
  if (!rit.afzet) {
    const as = rit.weg + pos.x;
    const schans = rit.schansen.find(o => !o.gebruikt && as >= o.x && as < o.x + s.lengte / 2 &&
      Math.abs(pos.y - o.y) <= s.breedte / 2);
    if (!schans) return;
    schans.gebruikt = true;
    rit.afzet = t;
    acties.push({ soort: 'afzet' });
  }
  const deel = (t - rit.afzet) / s.vlucht;
  if (deel < 1) {
    rit.hoogte = 4 * deel * (1 - deel) * s.hoogte;
    return;
  }
  rit.afzet = null;
  rit.hoogte = 0;
  rit.landing = { x: rit.weg + pos.x, y: pos.y, tijd: t, punten: 0 };
  rit.schok = Math.max(rit.schok, 9);
  acties.push({ soort: 'landing' });
}

// Na een frontale klap veert de wagen terug naar de doorgang. Laat de
// neus, de banden en de treffers ook tijdens die paar stappen samenvallen.
export function positieRit(rit) {
  const b = rit.bots;
  if (!b || rit.tijd - b.tijd >= r.weg.terugveer) return rit;
  const f = (rit.tijd - b.tijd) / r.weg.terugveer;
  return { x: rit.x - 19 * Math.sin(Math.PI * f), y: rit.y + b.verschil * (1 - f) ** 2,
    hoek: rit.hoek - b.kant * r.stuurhoek * Math.sin(Math.PI * f) };
}

export function rijStap(rit, stuur, acties) {
  if (rit.wacht && !stuur) return;
  rit.wacht = false;
  const t = ++rit.tijd;
  if (rit.schok) rit.schok--;
  if (rit.bescherming) rit.bescherming--;
  if (rit.pech) {
    const sinds = t - rit.pech;
    if (sinds === r.pech.haak) acties.push({ soort: 'schuif' });
    if (sinds === r.pech.hijsen) acties.push({ soort: 'optrekken' });
    if (sinds > r.pech.uitstap && sinds % 14 === 0) acties.push({ soort: 'stap' });
    return;
  }
  const weg = rit.weg = afgelegd(t);
  rit.vy += (stuur * r.snelheid - rit.vy) * r.sturen;
  rit.y += rit.vy;
  raakWand(rit, acties);
  if (rit.pech) return;
  // De neus volgt de stuurbeweging al vóór de volle zijdelingse snelheid.
  // Laat 'm na een tikje via dezelfde tussenbeelden terugveren.
  const indraaien = stuur && rit.vy;
  const doelhoek = indraaien ? r.stuurhoek * stuur : 0;
  rit.hoek += (doelhoek - rit.hoek) * (indraaien ? r.indraaien : r.terugsturen);
  if (Math.abs(rit.hoek) < 0.006) rit.hoek = 0;
  if (t % 13 === 1) acties.push({ soort: 'motor' });
  const pos = positieRit(rit);
  spring(rit, pos, acties);
  const landing = rit.landing?.tijd === t;
  const knallen = new Set();
  if (!rit.afzet) for (const o of rit.doelen) {
    if (o.raak) continue;
    const dx = o.x - weg - pos.x;
    const dy = o.y - pos.y;
    if (landing) {
      if (Math.hypot(dx, dy / doorgang.auto.verkorting) > r.schans.straal) continue;
      rit.landing.punten += r.punten;
      o.landing = true;
    } else {
      const spoor = dy - dx * Math.tan(pos.hoek) * doorgang.auto.verkorting;
      if (dx > 49 || dx < -22 || Math.abs(spoor) > (o.pulp ? r.raak : r.voorraad.raak)) continue;
    }
    o.raak = t;
    rit.schok = Math.max(rit.schok, o.pulp ? 4 : 3);
    rit.score += r.punten;
    knallen.add(o.pulp ? 'pletten' : o.naam === 'Koelkast' ? 'metaalslag' : 'splinters');
    if (rit.score === r.doel) acties.push({ soort: 'goud' });
    if (o.pulp) {
      for (const [i, kant] of [-1, 1].entries()) {
        if (Math.abs(dy - kant * 14) < 27) rit.verf[i] = { kleur: o.pulp, tot: t + r.plakken };
      }
    }
  }
  for (const soort of knallen) acties.push({ soort, gang: true });
  rit.sporen.push({ x: pos.x + weg, y: pos.y, hoek: pos.hoek, los: !!rit.afzet,
    tinten: rit.verf.map(v => v?.tot > t ? v.kleur : null) });
  if (rit.sporen.length > 42) rit.sporen.shift();
}
