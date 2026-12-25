export const combinatie = [2, 3, 4, 7, 8, 16, 17, 20, 25, 26, 72, 116, 118];

// Gewone runs. De pijl wijst alleen de eerste deur aan.
export const routes = [
  { naam: 'VIER DEUREN', seed: 197, stap: -1,
    tip: ['Links de keuken, rechts Gatenkaas.', 'Boven de groenten, beneden de recepten.'] },
  { naam: 'VLIEGENDE PREI', seed: 14, stap: -10,
    tip: ['Ga omhoog en lok de preien over de boeken.', 'Wacht op het geklapper en stap opzij.'] },
  { naam: 'GATENKAAS', seed: 6, kort: true, stap: -1,
    tip: ['Ga links het doolhof in. Zoek de doorgangen.', 'De preien kunnen boven de gaten blijven.'] },
  { naam: 'ZIGZAG', seed: 3, kort: true, stap: -1,
    tip: ['Ga links en volg de bochten langs de kratten.', 'Let op de camera en de vijanden om de hoek.'] },
  { naam: 'VIER BOVEN', seed: 299, kort: true, stap: -1,
    tip: ['Ga links en loop door naar de trap in de muur.', 'Verken alle vier de vakken en loop terug.'] },
  { naam: 'KOELKAST', seed: 1404, kort: true, stap: 1,
    tip: ['Ga rechts en kijk linksboven in de koelkast.', 'Ga eronder staan en druk op E voor een half hartje.'] },
  { naam: 'ASPERGE 101', seed: 159, kort: true, stap: -1,
    tip: ['Ga links en pak daarna de deur met de schedel.', 'Stap met E bij de Asperge 101 in.'] },
  { naam: 'VRIJE RUN',
    tip: ['Een volledige kaart met alle tien verdiepingen.', 'Druk op N voor een andere kaart.'] },
];
