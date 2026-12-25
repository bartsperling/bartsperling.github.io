import soorten from '../data/vijanden.json' with { type: 'json' };
import { gevecht, kamer, koelkast, proefrand, signalen, tegel } from '../data/instellingen.js';
import { arena, obstakels } from '../data/kamers.js';
import { zetBaasKlaar } from './bazen.js';
import { inrichten } from './inrichting.js';
import { rng } from '../referentie/verdieping.js';
import { maakSpeler } from './beweging.js';
import { tegelMidden, vak } from './obstakels.js';
import { maakGebied, verschoven } from './vormen.js';

const middenX = Math.floor(kamer.kolommen / 2);
const middenY = Math.floor(kamer.rijen / 2);
export const ingangen = [
  { kolom: 0, rij: middenY }, { kolom: kamer.kolommen - 1, rij: middenY },
  { kolom: middenX, rij: 0 }, { kolom: middenX, rij: kamer.rijen - 1 },
].map(tegelMidden);

export function veilig(plek, speler, deuren = ingangen) {
  return [speler, ...deuren].every(p => Math.hypot(p.x - plek.x, p.y - plek.y) >= gevecht.veiligeAfstand);
}

function leesKaart(kaart, start) {
  const indeling = { start, vijanden: [], obstakels: [] };
  if (kaart.length !== kamer.rijen) throw Error('Onjuiste kamerhoogte');
  for (const [rij, regel] of kaart.entries()) {
    if (regel.length !== kamer.kolommen) throw Error('Onjuiste kamerbreedte');
    for (const [kolom, teken] of [...regel].entries()) {
      if (teken === '.') continue;
      const plek = { kolom, rij };
      if (teken === 'F') {
        if (indeling.start) throw Error('Meerdere startplekken');
        indeling.start = plek;
      } else if (obstakels[teken]) {
        indeling.obstakels.push({ ...tegelMidden(plek), ...obstakels[teken], teken });
      } else {
        const soort = soorten.find(v => v.spel?.letter === teken);
        if (!soort) throw Error('Onbekende vijand ' + teken);
        indeling.vijanden.push({ ...plek, naam: soort.naam });
      }
    }
  }
  if (!indeling.start) throw Error('Startplek ontbreekt');
  return indeling;
}

// Het bestaande gevecht bepaalt soorten en aantallen. Schuif de
// bewoners naar de dichtstbijzijnde vrije, veilige vakken op het plan.
function plaatsBewoners(ruimte, basis) {
  const indeling = leesKaart(ruimte.opstelling, { kolom: 0, rij: middenY });
  const vrij = [];
  for (const [rij, regel] of ruimte.opstelling.entries()) for (let kolom = 1; kolom < kamer.kolommen - 1; kolom++) {
    const vak = { rij, kolom };
    if (rij && rij < kamer.rijen - 1 && regel[kolom] === '.' && veilig(tegelMidden(vak), ingangen[0])) vrij.push(vak);
  }
  for (const { naam, kolom, rij } of basis.vijanden) {
    const afstand = p => (kolom - p.kolom) ** 2 + (rij - p.rij) ** 2;
    if (!vrij.length) throw Error('Geen veilige plek voor ' + naam + ' in ' + ruimte.thema);
    const plek = vrij.reduce((a, b) => afstand(a) <= afstand(b) ? a : b);
    vrij.splice(vrij.indexOf(plek), 1);
    indeling.vijanden.push({ naam, ...plek });
  }
  return indeling;
}

export function maakSpel(ruimte = kamer, seed = gevecht.kamerSeed) {
  let kaart = ruimte.kaart;
  if (proefrand && kaart && kaart.length !== kamer.rijen) {
    // De vaste gevechtskaarten blijven gecentreerd in de grotere ruimte.
    const rand = '.'.repeat(kamer.kolommen);
    kaart = [rand, ...kaart.map(rij => '.' + rij + '.'), rand];
  }
  const basis = kaart ? leesKaart(kaart) : ruimte;
  const indeling = ruimte.opstelling ? plaatsBewoners(ruimte, basis) : basis;
  const speler = maakSpeler(indeling.start);
  const toeval = rng(seed);
  const v = ruimte.verdieping;
  const groei = Math.min(4, v) + 0.8 * Math.min(5, Math.max(0, v - 5));
  const aantallen = new Map();
  const vijanden = indeling.vijanden.map(plek => {
    const soort = soorten.find(s => s.naam === plek.naam);
    const { naam, spel, aankondiging } = soort;
    const punt = tegelMidden(plek);
    if (!veilig(punt, speler)) throw Error(naam + ' te dicht bij speler of ingang');
    if (soort.vanaf > v) throw Error(naam + ' te vroeg op deze verdieping');
    if (!signalen[aankondiging]) throw Error('Onbekende aankondiging voor ' + naam);
    const aantal = aantallen.get(naam) ?? 0;
    aantallen.set(naam, aantal + 1);
    return {
      ...punt, naam, spel, aankondiging, signaal: signalen[aankondiging],
      levens: soort.levens + groei * (soort.groei ?? 0),
      straal: gevecht.straal, flits: 0, fase: 'rust', tijd: 0,
      rust: spel.rust + aantal * gevecht.startVerschil,
      verliestRoosje: spel.roosje && toeval() < spel.roosje.kans,
      koers: Math.floor(toeval() * 4), slag: 0, dwaalSeed: seed + aantal, thuis: punt,
    };
  });
  return {
    speler, vijanden, obstakels: indeling.obstakels ?? [], seed,
    druppels: [], klodders: [], plassen: [], geluiden: [], gepakt: [],
  };
}

export function richtIn(verdieping, cel) {
  const { kamers, groepen, diepte, extra, inrichting: plan } = verdieping;
  const { seed, soort, bewoner } = kamers.get(cel);
  const ruimte = bewoner ? arena : inrichten(plan.get(cel), kamers.get(cel).ruimte, seed);
  function maak(ruimte, nummer) {
    const spel = maakSpel({ ...ruimte, verdieping: diepte }, nummer);
    const inhoud = rng(verdieping.voorraadSeed ^ nummer);
    for (const o of spel.obstakels) {
      o.decorSeed = ruimte.decorSeed ?? nummer;
      if (ruimte.bereiden && o.naam === 'Kast') {
        o.bereiden = true;
        o.breekbaar = false;
      }
      if (o.naam !== 'Koelkast') continue;
      o.hart = inhoud() < koelkast.kans;
      o.stand = 0;
    }
    return spel;
  }
  const spel = Object.assign(maak(ruimte, seed), { cel, soort, ruimte });
  if (bewoner) zetBaasKlaar(spel, bewoner, diepte);
  const trap = verdieping.trap?.kamer === cel ? verdieping.trap : null;
  if (!groepen.has(cel) && !trap) return spel;
  const gebied = maakGebied(groepen.get(cel) ?? [cel], trap);
  const wacht = [];
  const inrichting = [], vijanden = [];
  for (const deel of gebied.delen) {
    const k = deel.boven ? deel : kamers.get(deel.cel);
    deel.ruimte = deel.cel === cel ? ruimte : inrichten(plan.get(deel.cel), k?.ruimte ?? extra.get(deel.cel), seed);
    const stuk = deel.cel === cel ? spel : maak(deel.ruimte, k?.seed ?? (seed ^ deel.cel));
    for (const o of stuk.obstakels) inrichting.push({ ...o, ...verschoven(o, deel) });
    for (const v of stuk.vijanden) {
      const thuis = verschoven(v, deel);
      if (deel.boven) wacht.push({ ...v, ...thuis, thuis, vanBoven: true, slaapt: deel.cel !== trap.boven.delen[0].cel });
      else vijanden.push({ ...v, ...thuis, thuis, slaapt: true });
    }
  }
  const blokken = [...inrichting, ...gebied.muur];
  gebied.dicht = new Set(blokken.map(o => vak(o, gebied)));
  gebied.dichtVlucht = new Set(gebied.muur.map(o => vak(o, gebied)));
  // Beweging, zicht en schoten ontvangen dezelfde lijst met botsingen.
  blokken.gebied = gebied;
  return Object.assign(spel, { gebied, trap, wacht, vijanden, inrichting, obstakels: blokken });
}
