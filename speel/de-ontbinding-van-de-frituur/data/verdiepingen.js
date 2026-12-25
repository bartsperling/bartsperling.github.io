import { stappenPerSeconde, tegel, vloer } from './instellingen.js';

// Voor de proef delen alle verdiepingen de beelden van de Voorraadkast.
export const verdiepingen = [
  { naam: 'VOORRAADKAST', voorraadkast: true },
  { naam: 'VOORRAADKAST', voorraadkast: true, tweede: true },
  { naam: 'AFDELING HOUT' },
  { naam: 'AFDELING HOUT', tweede: true },
  { naam: 'FRIKANDELLENGEVANGENIS' },
  { naam: 'FRIKANDELLENGEVANGENIS', tweede: true },
  { naam: 'FRIETOFJORD' },
  { naam: 'FRIETOFJORD', tweede: true },
  { naam: 'MAYONAISESLOT' },
  { naam: 'BUNKER VAN PATAT JAP' },
];

export const soortenKamer = {
  start: { naam: 'START', icoon: [8, 28, 62, 127, 54, 54, 54], kleur: '#87dcff' },
  gewoon: { gevecht: true, kleur: '#8de8b0' },
  kennel: { naam: 'KENNEL', icoon: [0, 20, 85, 65, 28, 62, 54], kleur: '#76f1d9' },
  baas: { naam: 'BAAS', icoon: [62, 127, 73, 73, 127, 62, 42], kleur: '#ff795d', gevecht: true },
  winkel: { naam: 'WINKEL', icoon: [62, 127, 85, 0, 34, 46, 62], kleur: '#ffa4d2', tot: 6, slotVanaf: 1 },
  schat: { naam: 'VIES HOEKJE', icoon: [62, 65, 127, 119, 119, 65, 127], kleur: '#f6cc76', tot: 8, slotVanaf: 2 },
  geheim: { verborgen: true, naam: 'SAUS UIT 1998', kleur: '#cda3ff', icoon: [28, 34, 2, 12, 8, 0, 8] },
  supergeheim: { verborgen: true, naam: 'SUPERGEHEIM', kleur: '#fff098', icoon: [28, 34, 2, 12, 8, 0, 8] },
  auto: { naam: 'ASPERGE 101', icoon: [0, 28, 54, 127, 93, 127, 34], kleur: '#8de8b0' },
};

export const doorgang = {
  breedte: 1.5 * tegel,
  lopen: Math.round(0.45 * stappenPerSeconde),
  vallen: Math.round(0.17 * stappenPerSeconde),
  optrekken: Math.round(0.3 * stappenPerSeconde),
  sleutel: Math.round(0.25 * stappenPerSeconde),
  onscherp: 3,
  bord: Math.round(1.7 * stappenPerSeconde),
  gang: 10 * stappenPerSeconde,
  instappen: 42, uitrijden: 108, aankomen: 134, terugrijden: 52, inrit: 74, vertrekken: 87,
  auto: {
    x: vloer.x + vloer.breedte / 2, y: vloer.y + vloer.hoogte / 2,
    bereik: 46, naast: 28, lengte: 102, breedte: 36, gat: 74, puin: 58, pruttel: 16,
    bocht: 40, doorschieten: 76, verkorting: 0.78, scherven: 56, brokken: 74,
    trilling: [6, -6, 5, -4, 3, -4, 3, -2, 1, -2, 1, -1],
  },
};

// Vakken vanaf de oorsprong op hetzelfde raster als de plattegrond.
// Draaien en spiegelen gebeurt vóór het kiezen van een plek.
export const plattegrond = {
  start: 75, grens: 160, factor: 2, extra: 2,
  // Ondergrens in echte deuren na het samenvoegen.
  naarBaas: [6, 7, 8, 8, 9, 9, 9, 9, 9, 9],
};

export const groteKamers = {
  vormen: [[0, 1], [0, 1, 2], [0, 1, 2, 12], [0, 1, 11],
    [0, 1, 2, 11], [0, 1, 10, 11], [0, 1, 11, 12]],
  perVerdieping: [3, 4, 5, 6, 6, 6, 6, 6, 6, 6],
  kansOpHerhaling: 0.05,
  volgen: 0.16, wakker: tegel * 2.5,
};

export const trap = {
  lengte: 2 * tegel, breedte: 2 * tegel, dimmen: 0.65,
  // Eén overloop, een L of een brede zolder.
  aantallen: [1, 3, 3, 3, 4, 4, 3, 3, 3, 4, 4],
  zicht: 3 * tegel, nadering: 2 * tegel, tempo: 0.54, diepte: 0.23, onscherp: 0.78,
};

export const autorit = {
  x: 124, midden: 188, baan: 16, snelheid: 5.1, sturen: 0.36,
  weg: {
    aanloop: 416, lengtes: [192, 240, 304, 352, 416], oversteken: [352, 384, 416, 480], los: 10,
    // Geef de uitstekende neus en wielen speling. De wielen staan door het aanzicht iets lager.
    wagen: { voor: 28, achter: 22, boven: 5, onder: 11 },
    doelen: { voor: 42, achter: 35, boven: 17, onder: 17 },
    // Vloerranden vanaf de bovenkant van het beeld, met ruimte voor de plint.
    doorgangen: [[72, 184], [72, 176], [192, 304], [200, 304]],
    centrum: [[120, 264], [104, 248], [128, 272]],
    tussen: [[72, 288], [88, 288], [104, 304], [72, 304], [96, 280], [72, 256]],
    opening: 80, aansturen: 56, terugveer: 7, afzet: 8,
  },
  botsingen: 3, bescherming: Math.round(0.2 * stappenPerSeconde), vonken: 21, brokken: 27,
  pech: { duur: 236, uitstap: 34, haak: 78, hijsen: 112, wegslepen: 158 },
  stuurhoek: Math.PI / 8, indraaien: 0.41, terugsturen: 0.15,
  vaart: 8.3, versnelling: 2.05, lampafstand: 232,
  eerste: 44, groepen: 25, punten: 10, doel: 650, raak: 16, plakken: 39,
  schans: {
    tijden: [72, 184, 302, 414, 526], speling: 14, breedte: 44, lengte: 64, uitwijk: 24, extra: 14,
    vlucht: 26, hoogte: 46, straal: 112, golf: 15,
  },
  voorraad: {
    afstand: 36, rij: 32, kant: 19, raak: 21,
    soorten: ['Krat', 'Transportkist', 'Aardappelbak'],
  },
  // Per vier bochten twee korte uitwijkers en twee langere oversteken.
  bochten: [
    { tussen: 16, afstanden: [1] }, { tussen: 20, afstanden: [1, 2, 2] },
    { tussen: 23, afstanden: [2, 3] }, { tussen: 27, afstanden: [3, 4] },
  ],
  prijzen: ['meal', 'sleutel', 'bitterbal', 'frikandel'],
  doelen: [
    { naam: 'tomaat', pulp: ['#901827', '#ec331e', '#ff9468'] },
    { naam: 'wortel', pulp: ['#9b2b15', '#f07115', '#ffd23f'] },
    { naam: 'broccolisoldaat', pulp: ['#294621', '#61932b', '#c2da42'] },
    { naam: 'vliegende-prei', pulp: ['#41732e', '#9fd14b', '#f6e6c0'] },
  ],
};
