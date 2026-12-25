import { stappenPerSeconde, tegel } from './instellingen.js';

const tijd = seconden => Math.round(seconden * stappenPerSeconde);

// GO valt op de eerste speelbare stap. De letters verdwijnen terwijl je al loopt.
export const intro = {
  duel: tijd(2), klap: tijd(0.35), roep: 55, open: tijd(0.25),
  tel: tijd(0.65), go: tijd(0.5),
  get start() { return this.duel + 3 * this.tel; },
};

export function introKlank(t, type) {
  if (type?.stem && t === intro.roep) return type.stem;
  if (t === 0 || t === intro.duel - intro.open) return 'zwaai';
  if (t === intro.klap) return 'duel';
  if (t === intro.start) return 'startsein';
  if (t >= intro.duel && t < intro.start && (t - intro.duel) % intro.tel === 0) return 'aftellen';
}

export const baasgevecht = {
  versus: intro.start, brulAfstand: 2.5 * tegel, woestOnder: 0.4,
  saus: 1.65 * tegel, kansTweedeHart: 0.5,
};

const kip = {
  naam: 'Dik psychokipje', vel: 'psychokip', letter: 'K', kleuren: ['#ffbd38', '#fff397', '#be4b29'],
  levens: 3.5, straal: 11, rust: tijd(0.35),
  patroon: [
    { soort: 'sprint', beeld: 'rennen', duur: tijd(0.4), tempo: 265, afstand: 3.4 * tegel, herstel: tijd(0.7) },
  ],
};

export const eierbrij = {
  naam: 'Eierbrij de Slijmer', vel: 'eierbrij', portret: 'eierbrij-profiel', roep: 'BLUB.', letter: 'E',
  kleuren: ['#8ee544', '#e3ff92', '#438338'],
  levens: { 1: 120, 3: 220, 7: 450 }, straal: 23, rust: tijd(0.65),
  splits: { bij: 0.5, duur: tijd(0.65), straal: 16, afstand: 3.5 * tegel, rust: tijd(0.6), verschil: tijd(0.4) },
  versnelling: 1.28,
  patroon: [
    { soort: 'glijden', beeld: 'glijden', duur: tijd(0.75), tempo: 232, afstand: 8 * tegel, herstel: tijd(0.8),
      spoor: 13, naam: 'Slijm van Eierbrij', plasStraal: 12, plasDuur: tijd(2.4), loopFactor: 0.5, plasSchade: 0.5 },
    { soort: 'eieren', beeld: 'slurpen', geluid: 'slurp', duur: tijd(0.6), herstel: tijd(1.5),
      naam: 'Ei van Eierbrij', aantal: 2, perHelft: 1, maximum: 3, spreiding: 1.6 * tegel, straal: 8, hoogte: 31,
      tempo: 230, vlucht: tijd(0.4), broeden: tijd(1.15), kip },
  ],
};

const psychose = {
  soort: 'schuiven', beeld: 'zitten', titel: 'PRAXIS PSYCHOSE', geluid: 'slurp',
  duur: tijd(0.64), tempo: 448, herstel: tijd(1.5), ritten: 2, keren: tijd(0.32),
  slag: tijd(0.27), trek: 0.19, vooruit: tijd(0.34), bocht: 1.3 * tegel, uitwijk: 2.2 * tegel,
  patronen: ['rotonde', 'kruis', 'slalom'],
  naam: 'Diarree van Bernard', spoor: 11, plasStraal: 14, plasDuur: tijd(2.6),
  vloeistof: 'diarree', loopFactor: 0.5, plasSchade: 0.5,
};

const munten = {
  soort: 'munten', beeld: 'werpen', naam: 'Unieke munt', duur: tijd(0.57), herstel: tijd(1.3),
  aantal: 3, hoek: Math.PI / 10, tempo: 158, straal: 6, kaatsen: 1, vlucht: tijd(2.8),
};

const ontbijt = {
  soort: 'ontbijt', beeld: 'dienblad', naam: 'Ontbijt van Bernard', duur: tijd(0.72),
  herstel: tijd(1.45), aantal: 3, spreiding: 2 * tegel, vlucht: tijd(0.76), tussen: tijd(0.12),
  straal: 20, hoogte: 55, vloeistof: 'ontbijt', plasStraal: 20, plasDuur: tijd(2),
  loopFactor: 0.5, plasSchade: 0.5,
};

export const bernard = {
  naam: 'Bernard Eikenhout', kort: 'BERNARD', letter: 'B', roep: 'GAAF EN UNIEK!',
  roepDuur: tijd(0.92), stem: 'gaaf',
  vel: 'bernard', portret: 'bernard-profiel',
  kleuren: ['#ff9b27', '#ffed91', '#a53814'], verdieping: 4, levens: 280, straal: 22,
  rust: tijd(0.75), versnelling: 1.22, patroon: [psychose, munten, ontbijt],
};

const uitje = {
  naam: 'Kleine ui', kort: 'UITJE', vel: 'uitje', letter: 'U', kleuren: ['#e8361c', '#fff9bd', '#9e1b23'],
  levens: 3.5, straal: 10, rust: tijd(0.45),
  patroon: [{ soort: 'springen', beeld: 'hurken', duur: tijd(0.36),
    afstand: tegel * 2.8, vlucht: tijd(0.38), hoogte: 32, herstel: tijd(0.65) }],
};

export const snarlsjel = {
  naam: 'Snarlsjel de Ui', kort: 'SNARLSJEL', letter: 'S', roep: 'HUILEN ZUL JE!',
  vel: 'snarlsjel-koper', portret: 'snarlsjel-profiel',
  kleuren: ['#dd72cd', '#ffdf98', '#762654'], verdieping: 2, levens: 160, straal: 24,
  rust: tijd(0.72), versnelling: 1.22,
  patroon: [
    { soort: 'uitbarsten', beeld: 'zakken', titel: 'HUILEN ZUL JE!', naam: 'Uitbarsting van Snarlsjel',
      duur: tijd(0.78), zakken: tijd(0.24), tussen: tijd(0.2), omhoog: tijd(0.26),
      straal: 35, spreiding: 2.6 * tegel, herstel: tijd(1.05) },
    { soort: 'puisten', beeld: 'persen', duur: tijd(0.92), tussen: tijd(0.24), herstel: tijd(1.15),
      straal: 16, aantal: 2, maximum: 3, uitje },
  ],
  schillen: {
    soort: 'schilring', beeld: 'pellen', naam: 'Schil van Snarlsjel', lagen: 3,
    duur: tijd(0.66), herstel: tijd(1.28), straal: 8, aantal: 14, opening: 3,
    tempo: 158, draai: 0.46, start: 34,
    vellen: ['snarlsjel-vent', 'snarlsjel-wit', 'snarlsjel-geel', 'snarlsjel-koper'],
    vlucht: { tempo: 150, afstand: 4.5 * tegel, rust: tijd(0.32), schrik: tijd(0.72) },
  },
};

export const bazen = [eierbrij, snarlsjel, bernard];
