import { meubels } from './voorraadkast.js';
import { kamer } from './instellingen.js';

// F = start. De vijandletters staan bij de soorten in vijanden.json.
export const obstakels = {
  '#': { naam: 'Kast', blokkeertSchot: true, blokkeertVlucht: false },
  o: { naam: 'Kuil', blokkeertSchot: false, blokkeertVlucht: false },
};

// Vorm en botsing van een meubel blijven per vak bestaan, ook als het
// beeld doorloopt in de buren.
export const voorraad = Object.entries(meubels).map(([teken, naam]) => ({ teken, naam }));
for (const { teken, naam } of voorraad) obstakels[teken] = { ...obstakels['#'], naam };
// In de bestaande kamers zijn # de steenblokken uit de gevechtskaarten.
// Vaste werkbladen, koelkasten en stalen meubels blijven staan.
for (const teken of ['#', 'g', 'p', 'v', 'd', 'z']) obstakels[teken].breekbaar = true;

// Alleen decor. Posities in pixels vanaf de linkerbovenhoek van de vloer.
// Lantaarns krijgen een muur en een afstand langs die muur.
export const kamers = [
  {
    verdieping: 1,
    lampen: [['boven', 115], ['rechts', 138], ['links', 105]],
    restjes: [['papiertje', 54, 18], ['kruimels', 65, 24], ['dopje', 386, 174]],
    kaart: [
      '.............',
      '..#......P#..',
      '.....o.......',
      '.F.......B...',
      '.....o.......',
      '..#.......#..',
      '.............',
    ],
  },
  {
    verdieping: 2,
    lampen: [['boven', 52], ['boven', 316], ['links', 166], ['rechts', 190]],
    restjes: [['schil', 26, 180], ['kruimels', 344, 12]],
    kaart: [
      '.............',
      '.........T...',
      '...##..##....',
      '.F.......W...',
      '...##..##....',
      '.........T...',
      '.............',
    ],
  },
  {
    verdieping: 3,
    lampen: [['links', 76], ['boven', 263], ['rechts', 165]],
    restjes: [['dopje', 80, 14]],
    kaart: [
      '.............',
      '...ooooooo...',
      '...o.....o...',
      '.F.o.S.S.o...',
      '...o.....o...',
      '...ooooooo...',
      '.............',
    ],
  },
  {
    verdieping: 3,
    lampen: [['boven', 208], ['links', 160], ['rechts', 118]],
    restjes: [['papiertje', 378, 163], ['kruimels', 390, 161]],
    kaart: [
      '.............',
      '.....#.#.....',
      '...B.....S...',
      '...#.....#...',
      '...B.....S...',
      '.....#.#.....',
      '......F......',
    ],
  },
  {
    verdieping: 3,
    lampen: [['boven', 140], ['boven', 349], ['links', 161]],
    restjes: [['kruimels', 38, 17], ['schil', 328, 200]],
    kaart: [
      '.............',
      '...B.....S...',
      '....o...#....',
      'F........W...',
      '....#...o....',
      '...P.....T...',
      '.............',
    ],
  },
];

// De vijf losse proefkamers hierboven blijven ongewijzigd. Op de verdieping
// hangen de lampen vrij van de deuren. De gracht heeft een loopbrug.
const lichtA = [['boven', 115], ['rechts', 168], ['links', 58]];
const lichtB = [['boven', 60], ['boven', 316], ['links', 166], ['rechts', 190]];
const lichtC = [['links', 49], ['boven', 287], ['rechts', 165]];
const lichtD = [['boven', 132], ['boven', 349], ['links', 161]];

export const legeKamer = {
  start: { kolom: Math.floor(kamer.kolommen / 2), rij: Math.floor(kamer.rijen / 2) }, vijanden: [], lampen: lichtB,
  restjes: [['papiertje', 54, 18], ['kruimels', 65, 24], ['dopje', 386, 174]],
};

// Ook een losse proef zonder inkomende deur start buiten het bereik van de baas.
export const arena = { ...legeKamer, start: { kolom: 0, rij: legeKamer.start.rij } };

// De extra kamer kan langs elk van de vier muren op een trap aansluiten.
export const bovenstukken = [
  {
    verdieping: 1, lampen: lichtB,
    kaart: [
      '.............',
      '..oo.....oo..',
      '...B.....#...',
      'F............',
      '....##..o....',
      '.............',
      '.............',
    ],
  },
  {
    verdieping: 1, lampen: lichtA,
    kaart: [
      '.............',
      '....##..##...',
      '.........B...',
      'F.oo...oo....',
      '..oo.........',
      '.............',
      '.............',
    ],
  },
  {
    verdieping: 1, lampen: lichtD,
    kaart: [
      '.............',
      '...o.....o...',
      '...B.....#...',
      'F.....P......',
      '...oo...oo...',
      '.............',
      '.............',
    ],
  },
];

// Handgemaakte tussenstukken voor de brede, gehoekte en lange kamers.
// Langs elke naad blijft de hele buitenste rij vrij.
export const tussenstukken = [
  {
    verdieping: 1, lampen: lichtA, kaart: [
      '.............',
      '....##.......',
      '.........B...',
      'F............',
      '...o.........',
      '.......##....',
      '.............',
    ],
  },
  {
    verdieping: 1, lampen: lichtC, kaart: [
      '.............',
      '...oo...oo...',
      '....o...o....',
      'F.....P......',
      '....o...o....',
      '...oo...oo...',
      '.............',
    ],
  },
  {
    verdieping: 1, lampen: lichtB, kaart: [
      '.............',
      '..#.......#..',
      '......#......',
      'F..B.....B...',
      '......#......',
      '..#.......#..',
      '.............',
    ],
  },
  {
    verdieping: 2, lampen: lichtD, kaart: [
      '.............',
      '...T.....T...',
      '....##.......',
      'F............',
      '.......##....',
      '...o.....o...',
      '.............',
    ],
  },
];

// Verdieping is de eerste waarop de vijanden mogen voorkomen.
// Moeilijkheid 1 = makkelijk, 2 = gemiddeld, 3 = moeilijk.
export const sjablonen = [
  { ...kamers[0], moeilijkheid: 1, lampen: lichtA },
  { ...kamers[1], moeilijkheid: 2 },
  {
    ...kamers[2], moeilijkheid: 2, lampen: lichtC,
    kaart: [
      '.............',
      '...ooo.ooo...',
      '...o.....o...',
      '.F.o.S.S.o...',
      '...o.....o...',
      '...ooooooo...',
      '.............',
    ],
  },
  { ...kamers[3], moeilijkheid: 3, lampen: lichtD },
  { ...kamers[4], moeilijkheid: 3 },
  {
    verdieping: 1, moeilijkheid: 1, lampen: lichtB,
    kaart: [
      '.............',
      '..##.....##..',
      '...B.........',
      'F............',
      '.........B...',
      '..##.....##..',
      '.............',
    ],
  },
  {
    verdieping: 1, moeilijkheid: 2, lampen: lichtC,
    kaart: [
      '.............',
      '....o...o....',
      '...P.....B...',
      'F...#...#....',
      '...B.........',
      '....o...o....',
      '.............',
    ],
  },
  {
    verdieping: 1, moeilijkheid: 2, lampen: lichtD,
    kaart: [
      '......F......',
      '...B.....B...',
      '.....##......',
      '..o.......o..',
      '......##.....',
      '...P.....B...',
      '.............',
    ],
  },
  {
    verdieping: 1, moeilijkheid: 2, lampen: lichtA,
    kaart: [
      '.............',
      '...P.....P...',
      '..ooo...ooo..',
      'F.....B......',
      '.............',
      '.....#.#.....',
      '.............',
    ],
  },
  {
    verdieping: 1, moeilijkheid: 2, lampen: lichtC,
    kaart: [
      '.............',
      '...#.....#...',
      '...B.....B...',
      'F....o.o.....',
      '...B.....B...',
      '...#.....#...',
      '.............',
    ],
  },
  {
    verdieping: 1, moeilijkheid: 2, lampen: lichtB,
    kaart: [
      '.............',
      '..#......P...',
      '..#....o.....',
      'F..B.....B...',
      '.....o....#..',
      '...P......#..',
      '.............',
    ],
  },
  {
    verdieping: 2, moeilijkheid: 2, lampen: lichtA,
    kaart: [
      '.............',
      '....#...#....',
      '...T.....B...',
      'F.....W......',
      '...B.........',
      '....#...#....',
      '.............',
    ],
  },
  {
    verdieping: 2, moeilijkheid: 2, lampen: lichtD,
    kaart: [
      '.............',
      '...T.....T...',
      '.....o.o.....',
      'F..P.....P...',
      '.....o.o.....',
      '...#.....#...',
      '.............',
    ],
  },
  {
    verdieping: 2, moeilijkheid: 2, lampen: lichtB,
    kaart: [
      '.............',
      '...W.....W...',
      '.....#.#.....',
      'F............',
      '...T.....T...',
      '..oo.....oo..',
      '.............',
    ],
  },
  {
    verdieping: 2, moeilijkheid: 2, lampen: lichtC,
    kaart: [
      '.............',
      '...B.....T...',
      '...#..o..#...',
      'F.....P......',
      '...#..o..#...',
      '...T.....B...',
      '.............',
    ],
  },
  {
    verdieping: 2, moeilijkheid: 2, lampen: lichtD,
    kaart: [
      '.............',
      '...P.........',
      '....##...W...',
      'F..T.....#...',
      '...#...oo....',
      '.........B...',
      '.............',
    ],
  },
  {
    verdieping: 2, moeilijkheid: 3, lampen: lichtA,
    kaart: [
      '.............',
      '...T.....W...',
      '..o..#....o..',
      'F..B.....P...',
      '..o....#..o..',
      '...W.....T...',
      '.............',
    ],
  },
  {
    verdieping: 3, moeilijkheid: 2, lampen: lichtC,
    kaart: [
      '.............',
      '...S.....T...',
      '....o...o....',
      'F....#.#.....',
      '....o...o....',
      '...T.....S...',
      '.............',
    ],
  },
  {
    verdieping: 3, moeilijkheid: 2, lampen: lichtB,
    kaart: [
      '.............',
      '..#......S...',
      '...P..o...#..',
      'F............',
      '..#...o..B...',
      '...W......#..',
      '.............',
    ],
  },
  {
    verdieping: 3, moeilijkheid: 3, lampen: lichtD,
    kaart: [
      '.............',
      '...W.....P...',
      '....ooo......',
      'F..S.....S...',
      '......ooo....',
      '...B.....T...',
      '.............',
    ],
  },
];
