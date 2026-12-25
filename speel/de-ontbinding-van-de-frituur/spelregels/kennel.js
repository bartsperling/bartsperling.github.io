import { honden, kennel, prijsHond } from '../data/kennel.js';
import { economie } from '../data/economie.js';
import { tegel } from '../data/instellingen.js';
import { rng } from '../referentie/verdieping.js';
import { geefItem } from './items.js';
import { meld } from './economie.js';

export function aanbod(seed) {
  const kies = rng(seed);
  const gewoon = Object.keys(honden).filter(soort => !honden[soort].zeldzaam);
  const tako = kies() < kennel.kansTako;
  const drie = [];
  while (drie.length < 3) drie.push(...gewoon.splice(Math.floor(kies() * gewoon.length), 1));
  if (tako) drie[Math.floor(kies() * drie.length)] = 'tako';
  return drie;
}

export function bezoekKennel(run) {
  const { spel, verdieping } = run;
  const maatje = spel.speler.maatje;
  if (!spel.kennel) {
    spel.kennel = {
      aanbod: aanbod(spel.seed), eerste: maatje,
      laatste: verdieping.diepte === run.route.length,
      naBaas: !!run.bezocht.get(verdieping.baas)?.auto,
    };
    spel.obstakels.gebied = kennel.vloer;
    // Bij een deur boven blijft er een breed pad langs de balie.
    const { x, y, breedte } = kennel.balie;
    const balie = spel.kennel.balie = { x: x + (spel.deuren.some(d => d.y < 0) ? 76 : 0), y, breedte };
    for (let dx = (tegel - breedte) / 2; dx < breedte / 2; dx += tegel) {
      for (const dy of [0, -tegel]) spel.obstakels.push({ x: balie.x + dx, y: y + dy,
        naam: 'Kast', balie: true, blokkeertSchot: true });
    }
  } else spel.kennel.vertrokken = true;
}

export function trainingDicht(spel) {
  const k = spel.kennel, hond = spel.speler.maatje;
  if (k.laatste) return 'LAATSTE VERDIEPING - ALLEEN ADOPTIE';
  if (k.naBaas) return 'BAAS AL VERSLAGEN - ALLEEN ADOPTIE';
  if (hond?.training) return 'JE MAATJE IS AAN HET TRAINEN';
  if (k.gekocht) return 'TRAINEN KAN VANAF DE VOLGENDE KENNEL';
  if (k.vertrokken) return 'TRAINING GESLOTEN VOOR DEZE VERDIEPING';
  if (!hond || hond !== k.eerste) return 'KOM MET EEN MAATJE NAAR DE VOLGENDE KENNEL';
  if (hond.ufo && hond.dubbel) return 'JE MAATJE IS VOLLEDIG GETRAIND';
}

export function bijKennel(spel) {
  const p = spel.speler;
  if (!spel.kennel) return;
  const balie = spel.kennel.balie ?? kennel.balie;
  if (Math.abs(balie.x - p.x) <= balie.breedte / 2 && p.y >= balie.y && p.y - balie.y <= kennel.bereik) {
    return { soort: p.maatje ? 'training' : 'adoptie' };
  }
}

export function kanVoeren(spel) {
  const m = spel.speler.maatje;
  return m && honden[m.soort].voeren && !m.training && !spel.vijanden.length &&
    !spel.winkel && !spel.kennel && !spel.bommen?.length && !spel.einde;
}

function open(spel, soort, deur) {
  spel.hondenkaart = { soort, deur, keuze: 0, kijk: 0, tijd: 0, wissel: 0, fout: 0 };
  spel.geluiden.push('kaart');
  Object.assign(spel.speler, { vx: 0, vy: 0, pas: 0, knijp: 0, rol: null });
}

export function praatKennel(spel) {
  const plek = bijKennel(spel);
  if (plek) {
    const fout = plek.soort === 'training' ? trainingDicht(spel)
      : spel.speler.maatje && 'JE HEBT AL EEN MAATJE';
    if (fout) meld(spel, fout);
    else open(spel, plek.soort);
  } else if (kanVoeren(spel)) open(spel, 'voeren');
}

export function waarschuwBijDeur(spel, deur) {
  if (!spel.kennel || trainingDicht(spel)) return false;
  open(spel, 'vertrek', deur);
  return true;
}

function voer(spel) {
  const p = spel.speler;
  p.munten -= kennel.voerPrijs;
  const kans = kennel.sleutelKans * (p.maatje.ufo ? kennel.snel : 1);
  const raak = rng(p.maatje.voerSeed++)() < kans;
  const aantal = raak ? Math.min(economie.maximum - p.sleutels, p.maatje.dubbel ? 2 : 1) : 0;
  p.sleutels += aantal;
  if (spel.tako) spel.tako.gevoerd = kennel.voeren;
  spel.geluiden.push('smak', aantal ? 'sleutel' : 'tegenvaller');
  meld(spel, ['GEEN SLEUTEL', '+1 SLEUTEL', '+2 SLEUTELS'][aantal]);
}

export function bedienKennel(spel, actie) {
  const kaart = spel.hondenkaart;
  if (!kaart) return;
  const { soort, keuze, deur } = kaart;
  const p = spel.speler;
  if (actie === 'links' || actie === 'rechts') {
    const n = soort === 'adoptie' ? 3 : 2;
    kaart.keuze = (keuze + n + (actie === 'links' ? -1 : 1)) % n;
    kaart.wissel = kennel.wissel;
    kaart.fout = 0;
    spel.geluiden.push('kiezen');
    return;
  }
  if (actie !== 'koop' && actie !== 'terug') return;
  const ja = actie === 'koop' && keuze === 1;
  if (soort === 'vertrek') {
    if (ja) {
      spel.kennel.vertrokken = true;
      spel.naarBuiten = deur;
    } else {
      p.x = deur.ingang.x - deur.x * tegel;
      p.y = deur.ingang.y - deur.y * tegel;
      spel.wachtBijDeur = deur;
    }
  } else if (soort === 'adoptie' && actie === 'koop') {
    const hond = spel.kennel.aanbod[keuze];
    const prijs = prijsHond(hond);
    if (p.maatje || p.munten < prijs) {
      kaart.fout = kennel.wissel * 2;
      spel.geluiden.push('dicht');
      return;
    }
    p.munten -= prijs;
    if (hond === 'tako') geefItem(p, 109);
    else p.maatje = { soort: hond, voerSeed: spel.seed };
    spel.gezien.add(109);
    spel.kennel.gekocht = true;
    spel.geluiden.push('kassa', 'plong');
    meld(spel, honden[hond].naam + ' GEADOPTEERD');
  } else if (soort === 'training' && ja && !trainingDicht(spel)) {
    const hond = p.maatje;
    const ufo = !hond.ufo && (hond.dubbel || rng(spel.seed ^ 0x764239bd)() < 0.5);
    hond.training = ufo ? 'ufo' : 'dubbel';
    spel.tako = null;
    meld(spel, 'JE MAATJE KOMT VOLGENDE VERDIEPING TERUG');
    spel.geluiden.push('plong');
  } else if (soort === 'voeren' && ja && kanVoeren(spel)) {
    if (p.munten < kennel.voerPrijs || p.sleutels >= economie.maximum || p.gratis.sleutels) {
      kaart.fout = kennel.wissel * 2;
      spel.geluiden.push('dicht');
      return;
    }
    voer(spel);
  }
  spel.hondenkaart = null;
}

export function hondenkaartStap(spel) {
  const kaart = spel.hondenkaart;
  kaart.tijd++;
  kaart.kijk += (kaart.keuze - kaart.kijk) * 0.19;
  if (kaart.wissel) kaart.wissel--;
  if (kaart.fout) kaart.fout--;
  return spel.geluiden.splice(0).map(soort => ({ soort }));
}

// Alleen de echte overstap naar een nieuwe verdieping keert de bonus uit.
export function haalMaatjeOp(run) {
  const { spel } = run;
  const m = spel.speler.maatje;
  if (!m?.training) return;
  spel.terugkomst = { tijd: 0, bonus: m.training };
  m[m.training] = true;
  delete m.training;
  run.bord = 0;
}

export function terugkomstStap(spel, acties) {
  const terug = spel.terugkomst;
  if (!terug) return;
  if (++terug.tijd === kennel.vallen) acties.push({ soort: 'plong' });
  if (terug.tijd >= kennel.terug) spel.terugkomst = null;
}
