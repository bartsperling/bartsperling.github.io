import { stappenPerSeconde } from '../data/instellingen.js';

export const presentatie = {
  duur: 2 * stappenPerSeconde, hap: [25, 39, 53], oordeel: 65,
  vertraag: 8, overgang: 16, ruilIn: 12, ruilUit: 7,
};

export function toonVondst(spel, { nr, soort, lading, beschermd }, maaltijd) {
  const nieuw = { nr, soort, lading, maaltijd, beschermd, tijd: 0 };
  if (spel.presentatie) (spel.wachtrij ??= []).push(nieuw);
  else spel.presentatie = nieuw;
  spel.meldtijd = 0;
}

// De presentatie telt echte tijd. De hele kamer, inclusief animaties,
// gebruikt dezelfde vertraagde klok. Eten zet die klok volledig stil.
export function presentatieStap(spel, speel) {
  const p = spel.presentatie;
  if (!p) return true;
  const { duur, hap, oordeel, vertraag, overgang } = presentatie;
  if (p.tijd === 0) speel(p.maaltijd ? 'kaart' : 'plong');
  if (p.maaltijd && hap.includes(p.tijd)) speel('smak');
  if (p.maaltijd && p.tijd === oordeel) speel(p.maaltijd === 'broccoli' ? 'tegenvaller' : 'gebruiken');
  const eind = duur - ++p.tijd;
  if (!eind) spel.presentatie = spel.wachtrij?.shift();
  if (p.maaltijd) return false;
  const herstel = Math.max(0, 1 - eind / overgang);
  p.rest = (p.rest ?? 0) + (1 + herstel * herstel * (vertraag - 1)) / vertraag;
  if (p.rest < 1) return false;
  p.rest--;
  return true;
}
