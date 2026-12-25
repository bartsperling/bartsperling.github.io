import { begroetingen } from '../data/patatty.js';
import { winkel } from '../data/economie.js';
import { rng } from '../referentie/verdieping.js';

// Een eigen stapel per run. De winkelvoorraad en beloningen blijven gelijk.
export function begroet(stapel) {
  if (!stapel.over.length) {
    const toeval = rng(stapel.seed++ ^ 0x70617461);
    const rij = begroetingen.map((_, i) => i);
    for (let i = rij.length - 1; i > 0; i--) {
      const j = Math.floor(toeval() * (i + 1));
      [rij[i], rij[j]] = [rij[j], rij[i]];
    }
    const eind = rij.length - 1;
    if (rij[eind] === stapel.laatste) [rij[0], rij[eind]] = [rij[eind], rij[0]];
    stapel.over = rij;
  }
  stapel.laatste = stapel.over.pop();
  const zin = begroetingen[stapel.laatste].join('\n');
  let tekst = '';
  const stem = [];
  for (const deel of zin.split(/(-| |\n)/)) {
    if (deel === '-') continue;
    if (/^[A-Z]/.test(deel)) stem[tekst.length] = deel;
    tekst += deel;
  }
  return { tekst, stem, aantal: 0, wacht: 0, lezen: winkel.leestijd };
}

// Zowel rustig uitlezen als met twee aparte drukken tonen en doorgaan.
export function verder(kaart, geluiden) {
  const p = kaart.praatje;
  if (p.aantal < p.tekst.length) {
    p.aantal = p.tekst.length;
    return;
  }
  kaart.praatje = null;
  geluiden.push('kaart');
}

export function praatStap(kaart, geluiden) {
  const p = kaart.praatje;
  if (p.aantal === p.tekst.length) {
    if (--p.lezen <= 0) verder(kaart, geluiden);
    return;
  }
  if (p.wacht > 0) {
    p.wacht--;
    return;
  }
  const klank = p.stem[p.aantal];
  if (klank) {
    const klinker = klank.match(/[AEIOUY]/)?.[0] ?? 'E';
    geluiden.push('stem' + (klinker === 'Y' ? 'I' : klinker));
  }
  const teken = p.tekst[p.aantal++];
  p.wacht = (/[.,!?]/.test(teken) ? winkel.leesteken : winkel.letter) - 1;
}
