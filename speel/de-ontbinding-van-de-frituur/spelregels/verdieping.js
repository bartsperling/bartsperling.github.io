import { START, maakVloer, rng } from '../referentie/verdieping.js';
import { bovenstukken, legeKamer, sjablonen } from '../data/kamers.js';
import { doorgang, plattegrond, soortenKamer, trap, verdiepingen } from '../data/verdiepingen.js';
import { tegel, vloer } from '../data/instellingen.js';
import { winkel } from '../data/economie.js';
import { kennel } from '../data/kennel.js';
import { bazen } from '../data/bazen.js';
import { verdeelInrichting } from './inrichting.js';
import { ingangen } from './kamer.js';
import { deelOp, groepeer, plaatsDelen, verschoven } from './vormen.js';

export const kanten = [
  { stap: -1, x: -1, y: 0, pijl: '←', ingang: ingangen[0] },
  { stap: 1, x: 1, y: 0, pijl: '→', ingang: ingangen[1] },
  { stap: -10, x: 0, y: -1, pijl: '↑', ingang: ingangen[2] },
  { stap: 10, x: 0, y: 1, pijl: '↓', ingang: ingangen[3] },
];

// De reeksen beginnen per verdieping opnieuw. Ook een extra poging om de
// plattegrond te maken verbruikt zo geen worp voor de kamerindelingen.
export function reeksen(seed, diepte) {
  const bron = rng(seed ^ Math.imul(diepte, 0x9e3779b9));
  const reeks = () => rng(Math.floor(bron() * 2 ** 32));
  return { plattegrond: reeks(), kamers: reeks(), vijanden: reeks(), items: reeks(), beloningen: reeks(), vormen: reeks(), etage: reeks(), inrichting: reeks(), kennel: reeks() };
}

// Reserveer de zijtak vóór het samenvoegen en het plaatsen van de trap.
// Hij grenst aan precies één gewone kamer of de startkamer.
function kiesKennel({ v, soort, eind }, grens, kies) {
  const vrij = [];
  for (const [cel, d] of v) {
    if (d >= v.get(eind[0]) || (soort.has(cel) && soort.get(cel) !== 'start')) continue;
    for (const { stap } of kanten) {
      const plek = cel + stap;
      if (plek <= 0 || plek >= grens || !(plek % 10) || v.has(plek) || soort.has(plek)) continue;
      if (kanten.some(k => plek + k.stap !== cel && (v.has(plek + k.stap) || soort.has(plek + k.stap)))) continue;
      vrij.push(plek);
    }
  }
  if (vrij.length) soort.set(vrij[Math.floor(kies() * vrij.length)], 'kennel');
  return vrij.length > 0;
}

// De extra kamer ligt buiten de bestaande omtrek. Zo overlapt ze nooit
// een deel van dezelfde kamer. Een deur en de trap delen geen wandvak.
function kiesTrap(v, kies, vrijeWand = false) {
  let beste, score = -1;
  for (const [cel, hoofd] of v.eigenaar) {
    if (v.kamers.get(hoofd).soort !== 'gewoon') continue;
    const groep = v.groepen.get(hoofd);
    const delen = plaatsDelen(groep ?? [cel]);
    const deel = delen.find(d => d.cel === cel);
    const bijStart = v.start === START && kanten.some(k => cel + k.stap === v.start);
    for (const { x, y, stap } of kanten) {
      if (delen.some(d => (d.dx - deel.dx) * x + (d.dy - deel.dy) * y > 0)) continue;
      if (deurenVan(v, cel).some(d => d.stap === stap)) continue;
      const punten = (groep?.length ?? 0) + (bijStart ? 4 : 0) + kies();
      if (vrijeWand && v.kamers.has(cel + stap)) continue;
      if (punten <= score) continue;
      score = punten;
      const breed = vloer.breedte + 2 * tegel, hoog = vloer.hoogte + 2 * tegel;
      const onder = { dx: x < 0 ? breed : 0, dy: y < 0 ? hoog : 0 };
      const boven = { dx: deel.dx + onder.dx + x * breed, dy: deel.dy + onder.dy + y * hoog };
      const voet = {
        x: deel.x + onder.dx + vloer.breedte * (1 + x) / 2 + (x ? 0 : tegel / 2),
        y: deel.y + onder.dy + vloer.hoogte * (1 + y) / 2 + (y ? 0 : tegel / 2),
      };
      onder.maxX = Math.max(...delen.map(d => d.dx));
      onder.maxY = Math.max(...delen.map(d => d.dy));
      beste = { cel, kamer: hoofd, onder, boven, voet, x, y };
    }
  }
  if (!beste) return null;
  const voorraad = bovenstukken.filter(k => k.verdieping <= v.diepte);
  const over = [];
  function maakStuk() {
    if (!over.length) over.push(...voorraad);
    const [ruimte] = over.splice(Math.floor(kies() * over.length), 1);
    return { ruimte, seed: Math.floor(kies() * 2 ** 32) };
  }
  const eerste = maakStuk();
  const aantal = trap.aantallen[Math.floor(kies() * trap.aantallen.length)];
  const { boven, onder, voet, x, y } = beste;
  // De extra vakken groeien van de begane grond af. Bij een trap links
  // of boven schuift de oorsprong mee zodat alle coördinaten positief zijn.
  const dx = aantal > 1 && x < 0 ? vloer.breedte : 0;
  const dy = aantal > 1 && y < 0 ? vloer.hoogte : 0;
  for (const deel of [boven, onder]) { deel.dx += dx; deel.dy += dy; }
  voet.x += dx;
  voet.y += dy;
  // Geef de bovenkaart een eigen reeks vaknummers buiten het raster beneden.
  const buren = v.groepen.get(beste.kamer) ?? [beste.cel];
  const dwars = Math.abs(y) + 10 * Math.abs(x);
  const kant = !buren.includes(beste.cel + dwars) && buren.includes(beste.cel - dwars) ? -1 : 1;
  const opzijX = kant * Math.abs(y), opzijY = kant * Math.abs(x);
  const vakken = [[0, 0], [opzijX, opzijY], [x + opzijX, y + opzijY], [x, y]];
  boven.delen = vakken.slice(0, aantal).map(([kolom, rij], i) => ({
    cel: 244 + kolom + 10 * rij,
    dx: boven.dx + kolom * vloer.breedte,
    dy: boven.dy + rij * vloer.hoogte,
    ...(i ? maakStuk() : eerste),
  }));
  return beste;
}

function verdeel(diepte, laatste, kies) {
  const { tweede } = verdiepingen[diepte - 1];
  const voorraad = sjablonen.filter(k => k.verdieping <= diepte && k.moeilijkheid !== (tweede ? 1 : 3));
  const gebruikt = new Set();
  return soort => {
    if (!soortenKamer[soort].gevecht) return legeKamer;
    // Eerst ongebruikte kamers, daarna de langst geleden gekozen indelingen.
    if (gebruikt.size === voorraad.length) gebruikt.clear();
    const over = voorraad.filter(k => !gebruikt.has(k));
    const oudste = Math.min(...over.map(k => laatste.get(k) ?? 0));
    let keuze = over.filter(k => (laatste.get(k) ?? 0) === oudste);
    if (soort === 'baas') {
      const zwaarste = Math.max(...keuze.map(k => k.moeilijkheid));
      keuze = keuze.filter(k => k.moeilijkheid === zwaarste);
    }
    const kamer = keuze[Math.floor(kies() * keuze.length)];
    gebruikt.add(kamer);
    laatste.set(kamer, diepte);
    return kamer;
  };
}

function padNaarBaas(v, baas) {
  const pad = new Set([baas]);
  for (const cel of pad) {
    if (!v.get(cel)) break;
    const kant = kanten.find(k => v.get(cel + k.stap) === v.get(cel) - 1);
    pad.add(cel + kant.stap);
  }
  return pad;
}

export function maakRoute(seed, { kort = false } = {}) {
  const laatste = new Map();
  const roulatie = new Map();
  return verdiepingen.map(({ naam }, index) => {
    const diepte = index + 1;
    const r = reeksen(seed, diepte);
    const minimum = kort ? 0 : plattegrond.naarBaas[index];
    const maat = kort ? { start: START, grens: 80, factor: 1 } : { ...plattegrond, afstand: minimum + 1 };
    // Een gewone geheime kamer moet minstens één grote buur houden.
    // De supergeheime kamer en de winkel zijn beide eindpunten.
    const metKennel = r.kennel() < kennel.kans;
    let plan;
    do {
      plan = maakVloer(diepte, r.plattegrond, maat);
    } while ((plan.geheimBuren === 1 && kanten.some(k => plan.soort.get(plan.eind[2] + k.stap) === 'geheim')) ||
      (metKennel && !kiesKennel(plan, maat.grens, r.kennel)));
    const { v, soort, eind } = plan;
    const kies = verdeel(diepte, laatste, r.kamers);
    const kamers = new Map();
    // Reserveer ook bij een echte baas de worp van de tijdelijke groep.
    // Zo veranderen de andere kamers van een bestaande seed niet.
    const baas = eind[0];
    for (const cel of new Set([baas, ...v.keys(), ...soort.keys()])) {
      let type = soort.get(cel) ?? 'gewoon';
      if (diepte > (soortenKamer[type].tot ?? Infinity)) type = 'gewoon';
      kamers.set(cel, {
        cel, soort: type, ruimte: kies(type),
        seed: Math.floor((type === 'kennel' ? r.kennel() : r.vijanden()) * 2 ** 32),
      });
    }
    const beschikbaar = bazen.filter(b => b.verdieping === diepte || b.levens[diepte]);
    if (beschikbaar.length) kamers.get(baas).bewoner = beschikbaar[Math.floor(r.vijanden() * beschikbaar.length)];
    const verdieping = { naam, diepte, kamers, baas, start: maat.start, voorraadSeed: Math.floor(r.beloningen() * 2 ** 32) };
    verdieping.winkelSeed = Math.floor(r.items() * 2 ** 32);
    if (!index) verdieping.mealSeed = Math.floor(r.items() * 2 ** 32);
    verdieping.itemSeed = Math.floor(r.items() * 2 ** 32);
    verdieping.open = new Set();
    verdieping.geforceerd = new Set();
    for (const kamer of kamers.values()) kamer.buitSeed = Math.floor(r.beloningen() * 2 ** 32);
    const pad = padNaarBaas(v, baas);
    Object.assign(verdieping, groepeer(verdieping, r.vormen, maat, pad, v.get(baas) - minimum));
    verdieping.trap = kiesTrap(verdieping, r.etage);
    // Als alleen de kleine winkel en een trap naast het geheim liggen,
    // houd de oefenroute intact en schuif het geheim naar een vrije wand.
    const trapCel = verdieping.trap?.cel;
    const naastTrap = trapCel + verdieping.trap?.x + 10 * verdieping.trap?.y;
    const buren = c => kanten.map(k => c + k.stap).filter(n => kamers.has(n));
    if (kamers.get(naastTrap)?.soort === 'geheim' && buren(naastTrap).some(c => kamers.get(c).soort === 'winkel') &&
        buren(naastTrap).every(c => c === trapCel || kamers.get(c).soort === 'winkel')) {
      const plekken = [];
      for (let c = 1; c < maat.grens; c++) {
        if (c % 10 === 0 || kamers.has(c)) continue;
        const naast = buren(c).filter(n => n !== naastTrap);
        if (naast.length && naast.every(n => !['winkel', 'baas', 'supergeheim'].includes(kamers.get(n).soort))) {
          plekken.push({ cel: c, aantal: naast.length });
        }
      }
      const plek = plekken.sort((a, b) => b.aantal - a.aantal)[0];
      if (plek) {
        kamers.set(plek.cel, { ...kamers.get(naastTrap), cel: plek.cel });
        kamers.delete(naastTrap);
        verdieping.eigenaar.delete(naastTrap);
        verdieping.eigenaar.set(plek.cel, plek.cel);
      }
    }
    verdieping.inrichting = verdeelInrichting(verdieping, r.inrichting, roulatie);
    // Verplaats alleen een trap die de laatste toegang tot een geheim
    // blokkeert. Neem de bestaande zolder mee, zodat de indelingen en
    // vaste oefenroutes beneden niet opnieuw worden getrokken.
    const t = verdieping.trap;
    const buur = t && t.cel + t.x + 10 * t.y;
    if (t && kamers.has(buur) && !kanten.some(k => buur + k.stap !== t.cel &&
      kamers.has(buur + k.stap) && kamers.get(buur + k.stap).soort !== 'winkel')) {
      const nieuw = kiesTrap({ ...verdieping, trap: null }, reeksen(seed, diepte).etage, true);
      // Houd de volgorde waarin de vier inrichtingen per thema zijn geloot.
      const verhuisd = new Map(t.boven.delen.map((d, i) => [d.cel, nieuw.boven.delen[i].cel]));
      verdieping.inrichting = new Map([...verdieping.inrichting].map(([cel, plan]) =>
        [verhuisd.get(cel) ?? cel, plan]));
      verdieping.trap = nieuw;
    }
    return verdieping;
  });
}

function tekenVoor(kamer, bezocht) {
  return kamer.soort === 'baas' && bezocht?.get(kamer.cel)?.auto ? 'auto' : kamer.soort;
}

// Twee kanten van dezelfde fysieke doorgang delen één sleutel. Een grote
// kamer kan met meerdere verschillende muren aan hetzelfde geheim grenzen.
export function verbinding(a, b) {
  return Math.min(a, b) + '-' + Math.max(a, b);
}

export function deurenVan(v, cel, bezocht, ookVerborgen = false) {
  const { kamers, diepte, trap } = v;
  return kanten.flatMap(kant => {
    const buur = kamers.get(cel + kant.stap);
    if (!buur) return [];
    const id = verbinding(cel, buur.cel);
    const geheim = !!(soortenKamer[buur.soort].verborgen || soortenKamer[kamers.get(cel)?.soort]?.verborgen);
    if (geheim && (buur.soort === 'winkel' || kamers.get(cel)?.soort === 'winkel')) return [];
    if (geheim && trap && id === verbinding(trap.cel, trap.cel + trap.x + 10 * trap.y)) return [];
    const verborgen = geheim && !v.open.has(id);
    if (verborgen && !ookVerborgen) return [];
    const slot = !geheim && !v.open.has(id) && diepte >= (soortenKamer[buur.soort].slotVanaf ?? Infinity);
    return [{ ...kant, id, doel: buur.cel, soort: tekenVoor(buur, bezocht), slot,
      verborgen, geforceerd: v.geforceerd.has(id) }];
  });
}

function deelVan(v, cel) {
  const hoofd = v.eigenaar.get(cel);
  const groep = v.groepen.get(hoofd);
  const deel = plaatsDelen(groep ?? [cel]).find(d => d.cel === cel);
  if (hoofd === v.trap?.kamer) {
    deel.dx += v.trap.onder.dx;
    deel.dy += v.trap.onder.dy;
  }
  return deel;
}

function kleineKamer(v, cel) {
  const soort = v.kamers.get(cel).soort;
  return soort === 'winkel' ? winkel : soort === 'kennel' ? kennel : null;
}

function drempel(v, cel, kant) {
  const plek = verschoven(kant.ingang, deelVan(v, cel));
  const klein = kleineKamer(v, cel);
  if (klein) {
    plek.x -= kant.x * (klein.vloer.x - vloer.x);
    plek.y -= kant.y * (klein.vloer.y - vloer.y);
  }
  return plek;
}

export function uitgangen(v, cel, bezocht, ookVerborgen = false) {
  const deuren = [];
  for (const deel of v.groepen.get(cel) ?? [cel]) {
    if (!v.kamers.has(deel)) continue;
    for (const deur of deurenVan(v, deel, bezocht, ookVerborgen)) {
      const doel = v.eigenaar.get(deur.doel);
      if (doel === cel) continue;
      const terug = kanten.find(k => k.stap === -deur.stap);
      deuren.push({ ...deur, doel, deel,
          muur: kleineKamer(v, deel)?.muur ?? tegel,
          overkant: kleineKamer(v, deur.doel)?.muur ?? tegel,
        ingang: drempel(v, deel, deur),
        aankomst: drempel(v, deur.doel, terug),
      });
    }
  }
  return deuren;
}

export function minimap({ verdieping, bezocht, spel, overgang }) {
  if (spel.boven) {
    const delen = spel.trap.boven.delen;
    const actief = deelOp(spel.gebied, spel.speler)?.cel ?? delen[0].cel;
    const bezet = new Set(spel.vijanden.map(v => deelOp(spel.gebied, v)?.cel));
    return delen.map(({ cel }) => ({ cel, groep: spel.cel, soort: 'gewoon',
      bezocht: true, actief: cel === actief, vijand: bezet.has(cel) }));
  }
  const onderweg = overgang?.soort === 'doorlopen';
  // Pas als de voeten de drempel passeren, onthullen we de nieuwe buren.
  if (onderweg && overgang.tijd < doorgang.lopen / 2) {
    if (overgang.nieuw) {
      bezocht = new Map(bezocht);
      bezocht.delete(spel.cel);
    }
    spel = overgang.van;
  }
  const kaart = [];
  const zichtbaar = new Set(bezocht.keys());
  for (const kamer of bezocht.values()) for (const deur of kamer.deuren) zichtbaar.add(deur.doel);
  const plek = onderweg && spel !== overgang.van ? overgang.deur.aankomst : spel.speler;
  const actief = spel.gebied ? (deelOp(spel.gebied, plek)?.cel ?? spel.trap?.cel) : spel.cel;
  const vijanden = new Set(spel.gebied ? spel.vijanden.map(v => deelOp(spel.gebied, v)?.cel) : []);
  for (const [cel, groep] of verdieping.eigenaar) {
    if (!spel.speler.vlaggen?.has('kaart') && !zichtbaar.has(groep)) continue;
    kaart.push({
      cel, groep, soort: tekenVoor(verdieping.kamers.get(groep), bezocht),
      bezocht: bezocht.has(groep), actief: actief === cel, vijand: vijanden.has(cel),
    });
  }
  return kaart;
}
