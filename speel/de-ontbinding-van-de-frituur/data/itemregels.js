import lijst from './items.json' with { type: 'json' };
import { stappenPerSeconde as sec, tegel } from './instellingen.js';

// De nummers, teksten, vindplaatsen en benodigde lading komen uit het ontwerp.
const regels = {
  // Licht, basis, dop en schaduw van de dop uit het palet van de itemiconen.
  1: { mod: { schadeMaal: 2, vuurMaal: 0.66, schotsnelheid: -0.25 }, vlaggen: ['dik'], kleur: '#fff2bb', saus: 'mayo', fles: [7, 6, 9, 10] },
  2: { mod: { bereik: 0.25 }, vlaggen: ['ketchup'], kleur: '#ff5349', saus: 'ketchup', fles: [14, 12, 7, 5] },
  3: { wapen: 'straal', laadtijdFactor: 1 / 3, vlaggen: ['sambal'], kleur: '#ff713b', fles: [9, 12, 19, 18] },
  4: { mod: { schade: 0.5 }, vlaggen: ['golf'], kleur: '#b98a58', saus: 'curry', fles: [4, 2, 6, 4] },
  7: { vlaggen: ['doorboren'], kleur: '#ffc923', saus: 'mosterd', fles: [7, 6, 8, 9] },
  8: { aantal: 3, mod: { vuurMaal: 0.51 }, kleur: '#ff9863', fles: [14, 12, 8, 10, 7, 6, 8, 9], waaier: ['curry', 'mayo', 'mosterd'] },
  14: { mod: { vuurMaal: 5.5, schadeMaal: 0.2 }, vlaggen: ['mini'], kleur: '#9ad9ef' },
  16: { mod: { schade: 1 }, vlaggen: ['zoeken'], kleur: '#ffde48' },
  17: { wapen: 'spatel', mod: { schadeMaal: 3, vuurMaal: 0.8 }, vlaggen: ['brand'] },
  20: { mod: { bereik: 1 }, vlaggen: ['prikker'] },
  25: { vlaggen: ['papier'] },
  26: { vlaggen: ['stuiter'] },
  29: { gebruik: 'kick' },
  30: { gebruik: 'magnetron' },
  36: { gebruik: 'herrol' },
  45: { harten: 1, vol: true },
  46: { vlaggen: ['terug'] },
  56: { metSaus: { schadeMaal: 1.5 } },
  63: { mod: { geluk: 5 }, vlaggen: ['toupet'] },
  72: { vlaggen: ['kaart'] },
  87: { mod: { snelheid: -0.2 }, vlaggen: ['opvallen'] },
  89: { vlaggen: ['glijden'] },
  90: { mod: { schade: 1, bereik: -3 } },
  98: { mod: { schade: 1.5 } },
  109: { vlaggen: ['tako'] },
  115: { mod: { schade: 0.5 } },
  116: { mod: { schade: 1 } },
  118: { mod: { tempo: 0.4 } },
  120: { mod: { snelheid: 0.2 } },
  122: { harten: 1 },
};

// Bij combinaties deelt het schot de fles die in de hand zichtbaar is.
const voorrang = [3, 8, 2, 4, 7, 1];
export function flesVan(bezit) {
  let fles;
  for (const item of bezit ?? []) {
    if (item.fles && (!fles || voorrang.indexOf(item.nr) < voorrang.indexOf(fles.nr))) fles = item;
  }
  return fles;
}

// Basiskleur, glans en donkere rand, ook voor de spetters na de inslag.
export const saustinten = {
  ketchup: ['#e8361c', '#ff8fa3', '#7a2c12'],
  curry: ['#8a5a3a', '#b98a58', '#3b2327'],
  mayo: ['#f6e6c0', '#fffaf0', '#b98a58'],
  mosterd: ['#ffd23f', '#fff39a', '#c95a14'],
};

// Eén regel voor het oppakken en vergelijken. T bewaart de volledige tekst.
const kort = {
  1: 'DUBBELE SCHADE, TRAGER SCHIETEN', 2: 'BIJTENDE PLASSEN, +0,25 BEREIK',
  3: 'LAAD 1 SEC. VOOR EEN VUURSTRAAL', 4: 'GOLVENDE SCHOTEN, +0,5 SCHADE',
  7: 'SCHIET DOOR VIJANDEN HEEN', 8: 'DRIE SCHOTEN, TRAGER VUREN',
  14: '5,5X ZO SNEL, 20% SCHADE', 16: 'ZOEKENDE SCHOTEN, +1 SCHADE',
  17: 'MEP VAN DICHTBIJ, 3X SCHADE EN BRAND', 20: 'DOOR STENEN HEEN, +1 BEREIK',
  25: 'BLOKKEERT EERSTE KLAP PER KAMER', 26: 'SCHOTEN STUITEREN TWEE KEER',
  29: 'VUURTRAP, 40 SCHADE RONDOM JE', 30: 'NA 3 SEC. 60 SCHADE AAN ALLES',
  36: 'VERVANGT LOSSE ITEMS IN DE KAMER', 45: '+1 HART EN ALLE HARTEN VOL',
  46: 'JE SCHOTEN KOMEN TERUG', 56: 'MET SAUS DOE JE 1,5X SCHADE',
  63: '+5 GELUK TOT JE GERAAKT WORDT', 72: 'TOONT DE HELE KAART',
  87: 'TRAGER EN EERDER GEZIEN', 89: 'JE GLIJDT DOOR NA ELKE STAP',
  90: '+1 SCHADE, -3 BEREIK', 98: '+1,5 SCHADE', 109: 'BIJT VOOR 2,5 EN HAALT JE BUIT',
  115: '+0,5 SCHADE', 116: '+1 SCHADE', 118: '+0,4 VUURSNELHEID',
  120: '+0,2 SNELHEID', 122: '+1 HART',
};

export const items = lijst.filter(i => i.eerste_versie).map(i => ({
  kleur: i.soort === 'actief' ? '#9aefbf' : i.soort === 'hulpje' ? '#ffacd1' : '#ffcb73',
  ...i, ...regels[i.nr], kort: kort[i.nr],
}));
export const perNummer = new Map(items.map(i => [i.nr, i]));

export const tuning = {
  dik: 1.65, mini: 0.66, golf: 10, golflengte: 95, stuurhoek: 0.145, zoeken: 6 * tegel,
  ketchup: { straal: 22, duur: 2 * sec, tussen: sec / 2, deel: 0.3 },
  straal: { laden: sec, tikken: 9, tussen: 2, breedte: 10, gloed: 1.3, stap: 5, terugslag: 5 },
  spatel: { bereik: 1.85 * tegel, breedte: 19, duur: 19, sambalExtra: 12,
    contact: 4, actiefTot: 8, terugslag: 10, vonken: 12 },
  brand: { tussen: sec / 2, duur: 3 * sec, schade: 1 },
  magnetron: { duur: 3 * sec, schade: 60 },
  kick: { straal: 3 * tegel, schade: 40, duur: 18 },
  stuiters: 2, uitglijden: 18, eerderWakker: 3 * tegel, eerderStart: 12,
  tako: { snelheid: 178, straal: 7, schade: 2.5, pauze: 36, volgen: 26 },
  melding: 2 * sec,
  winkelKans: 0.5, geheimKans: 0.2, pakken: 0.6 * tegel,
};
