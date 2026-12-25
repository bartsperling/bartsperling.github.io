import { stappenPerSeconde, tegel, vloer } from './instellingen.js';
import ontwerp from './pixelart.json' with { type: 'json' };

export const economie = {
  start: { munten: 0, bitterballen: 1, sleutels: 0 },
  maximum: 99, pakken: 0.55 * tegel, bedienen: 1.15 * tegel,
  melding: 1.5 * stappenPerSeconde,
  oppakken: 24, uitpakken: 32,
  gelukMax: 10, gelukFactor: 0.1, powerbank: 0.05,
  tabel: [
    [0.22, 'niets'], [0.30, 'extra'], [0.45, 'munt'], [0.60, 'hart'],
    [0.80, 'sleutel'], [0.95, 'bitterbal'], [Infinity, 'krat'],
  ],
  varianten: {
    munt: [[0.94, 'frikandel'], [0.99, 'patatje'], [1, 'kroket']],
    sleutel: [[0.94, 'sleutel'], [0.99, 'dubbelSleutel'], [1, 'hoofdsleutel']],
    bitterbal: [[0.94, 'bitterbal'], [0.99, 'dubbelBal'], [1, 'schaal']],
    krat: [[0.8, 'frietkrat'], [1, 'koelbox']],
    powerbank: [[0.5, 'halveBank'], [1, 'heleBank']],
    extra: [[1/3, 'coupon'], [2/3, 'meal'], [1, 'sieraad']],
  },
  // De economische effecten kunnen al zonder actieve items worden gespeeld.
  coupon: ['twee', 'ballenfeest', 'sleutelactie', 'alles'],
  sieraad: ['tand', 'oorbel'], tandNa: 3, oorbelKans: 0.1,
  maaltijden: ['vol', 'geluk', 'broccoli'], gelukPerMeal: 1, broccoliSchade: 0.5,
  // Schaduw en hoofdkleur van de tien doosjes in het spelpalet.
  doosjes: [[22, 23], [20, 21], [17, 18], [10, 8], [13, 12],
    [22, 14], [4, 6], [11, 9], [18, 19], [1, 3]],
  kratten: {
    frietkrat: [['munt'], ['munt', 'sleutel', 'bitterbal', 'hart', 'sieraad']],
    koelbox: [['munt'], ['sleutel', 'bitterbal'], ['hart', 'coupon'], ['munt']],
  },
  geheim: [['munt', 'munt', 'munt', 'munt', 'munt'], ['krat', 'krat']],
  overvloed: ['munt', 'sleutel', 'bitterbal', 'hart'], aantal: 7,
};

export const bitterbal = {
  bal: 8, rem: 0.94, kaats: 0.64, stil: 0.12, maximum: 9,
  zet: { druppel: 4.7, spatel: 7.8, straal: 6, trap: 9, knal: 7, klodder: 3.5 },
  duur: 1.5 * stappenPerSeconde, sisTussen: 12, straal: 1.5 * tegel, schade: 100, eigenSchade: 1,
};

// Een kwart van het oppervlak, met een even zijde om alle deuren te centreren.
const zijde = 2 * Math.round(Math.sqrt(vloer.breedte * vloer.hoogte) / 4);
export const winkel = {
  aantal: 4, aanbieding: 0.20, itemPrijs: 15,
  vloer: {
    x: vloer.x + (vloer.breedte - zijde) / 2, y: vloer.y + (vloer.hoogte - zijde) / 2,
    breedte: zijde, hoogte: zijde,
  },
  muur: 20, zijruimte: tegel + 12, achterruimte: tegel + 4,
  afstand: 1.125 * tegel, breedte: 2 * tegel, overgang: 24,
  vrijPad: 5, achterBalie: 27,
  afwijzing: 24, keuzeDuur: 12,
  uitleg: {
    sleutel: 'OPENT EEN SLOT OF KOELBOX', dubbelSleutel: 'TWEE SNACKBARSLEUTELS',
    bitterbal: 'BLAAST EEN MUUR OF DEUR OPEN', dubbelBal: 'TWEE LOEIHETE BITTERBALLEN',
    hart: 'HERSTELT EEN HART',
  },
  prijzen: { sleutel: 3, bitterbal: 3, hart: 4, dubbelBal: 5, dubbelSleutel: 5, coupon: 6, sieraad: 7 },
  letter: 2, leesteken: 7, leestijd: 1.5 * stappenPerSeconde,
  groetDuur: 2 * stappenPerSeconde,
  juichen: stappenPerSeconde,
};

export const waren = {
  frikandel: { naam: 'FRIKANDEL', letter: 'M', kleur: '#ffcb47', teller: 'munten', waarde: 1 },
  patatje: { naam: 'PATATJE', letter: '5M', kleur: '#ffcb47', teller: 'munten', waarde: 5 },
  kroket: { naam: 'GOUDEN KROKET', letter: '10', kleur: '#fff098', teller: 'munten', waarde: 10 },
  bitterbal: { naam: 'BITTERBAL', letter: 'B', kleur: '#ff915a', teller: 'bitterballen', waarde: 1 },
  dubbelBal: { naam: '2 BITTERBALLEN', letter: '2B', kleur: '#ff915a', teller: 'bitterballen', waarde: 2 },
  schaal: { naam: 'GOUDEN SCHAAL', letter: 'B', kleur: '#fff098', teller: 'bitterballen', onbeperkt: true },
  sleutel: { naam: 'SLEUTEL', letter: 'S', kleur: '#89e6ff', teller: 'sleutels', waarde: 1 },
  dubbelSleutel: { naam: '2 SLEUTELS', letter: '2S', kleur: '#89e6ff', teller: 'sleutels', waarde: 2 },
  hoofdsleutel: { naam: 'HOOFDSLEUTEL', letter: 'S', kleur: '#fff098', teller: 'sleutels', onbeperkt: true },
  hart: { naam: 'HART', letter: 'H', kleur: '#ff667f', waarde: 1 },
  frietkrat: { naam: 'FRIETKRAT', letter: 'K', kleur: '#dfb788' },
  koelbox: { naam: 'KOELBOX', letter: 'K', kleur: '#89e6ff', slot: true },
  halveBank: { naam: 'HALVE POWERBANK', letter: 'P', kleur: '#a5dc77', lading: 0.5 },
  heleBank: { naam: 'POWERBANK', letter: 'P', kleur: '#a5dc77', lading: 1 },
  twee: { naam: '2 VOOR DE PRIJS VAN 1', verdubbel: 'munten' },
  sleutelactie: { naam: 'SLEUTELACTIE', verdubbel: 'sleutels' },
  ballenfeest: { naam: 'BALLENFEEST', verdubbel: 'bitterballen' },
  alles: { naam: 'ALLES EROP EN ERAAN', uitleg: 'ALLE HARTEN VOL' },
  tand: { naam: 'GOUDEN TAND', uitleg: 'ELKE DERDE MUNT TELT DUBBEL' },
  oorbel: { naam: 'KROKETOORBEL', uitleg: '10% KANS OP BITTERBAL ALS BUIT' },
};
for (const naam of economie.coupon) {
  const bon = waren[naam];
  Object.assign(bon, { letter: 'C', kleur: '#93edb8', vak: 'bon' });
  if (bon.verdubbel) bon.uitleg = 'DUBBELE ' + bon.verdubbel.toUpperCase();
}
for (const naam of economie.sieraad) Object.assign(waren[naam], { letter: 'J', kleur: '#ffaff1', vak: 'sieraad' });
for (const [i, tinten] of economie.doosjes.entries()) {
  const kleur = '#' + ontwerp.palet[tinten[1]];
  waren['meal' + i] = { naam: 'MYSTERY MEAL', letter: '?', kleur, vak: 'bon', meal: i, tinten };
}
