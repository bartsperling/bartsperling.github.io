import { scherm, tegel, stappenPerSeconde } from './instellingen.js';
import { tuning } from './itemregels.js';

export const kennel = {
  kans: 0.1, kansTako: 0.2, prijs: 5, prijsTako: 10,
  sleutelKans: 0.25, voerPrijs: 1, snel: 1.5, bereik: 1.7 * tegel,
  vallen: 32, plof: 17, terug: stappenPerSeconde * 3, wissel: 12, voeren: 44,
  muur: 24,
  vloer: { x: scherm.breedte / 2 - 144, y: scherm.hoogte / 2 - 88, breedte: 288, hoogte: 176 },
  balie: { x: scherm.breedte / 2, y: scherm.hoogte / 2 - 52, breedte: 128 },
};

export const honden = {
  bijter: { naam: 'BABY JOOP', letter: 'J', kleur: '#ffac62', schade: 0.5, vel: 'babyjoop',
    uitleg: 'BIJT VOOR 0,5 SCHADE' },
  haler: { naam: 'MAYOVLEKJE', letter: 'M', kleur: '#fffaf0', haalt: true, vel: 'mayovlek',
    uitleg: 'BRENGT JE LOSSE BUIT' },
  zoeker: { naam: 'BILLEN', letter: 'B', kleur: '#ff9bb9', voeren: true, vel: 'billen', dans: 'billen-dans',
    uitleg: 'VOER VOOR 1 MUNT', tweede: '25% KANS OP EEN SLEUTEL' },
  tako: { naam: 'TAKO', letter: 'T', kleur: '#ffaac4', schade: tuning.tako.schade, haalt: true,
    uitleg: 'BIJT VOOR 2,5 SCHADE', tweede: 'EN HAALT JE BUIT', zeldzaam: true },
};

export function prijsHond(soort) {
  return honden[soort].zeldzaam ? kennel.prijsTako : kennel.prijs;
}
