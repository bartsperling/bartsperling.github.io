import { opening, proefrand, scherm, tegel } from '../data/instellingen.js';

export function knopOp(x, y) {
  y -= proefrand * tegel;
  if (Math.abs(x - scherm.breedte / 2) > opening.knopBreedte / 2) return -1;
  return opening.knoppen.findIndex(k => y >= k.y && y < k.y + opening.knopHoogte);
}

export function maakOpening() {
  return { stand: 'titel', keuze: 0, tijd: 0, muziek: true };
}

export function bedienOpening(staat, toets) {
  const kies = toets === 'ENTER' || toets === ' ';
  if (staat.stand === 'uit') {
    if (kies || toets === 'ESCAPE') {
      staat.stand = 'titel';
      staat.keuze = 0;
    }
  } else if (staat.stand === 'titel') {
    const aantal = opening.knoppen.length;
    if (toets === 'W' || toets === 'ARROWUP') staat.keuze = (staat.keuze + aantal - 1) % aantal;
    if (toets === 'S' || toets === 'ARROWDOWN') staat.keuze = (staat.keuze + 1) % aantal;
    if (kies) {
      staat.stand = opening.knoppen[staat.keuze].stand;
      staat.tijd = 0;
    }
  }
}

// Alleen tijd en oliespetters. De kamer, speler en seed staan stil tot
// de Frietchinees stevig op de vloer staat.
export function stapOpening(staat, speler, minderBeweging) {
  if (staat.stand === 'uit' || staat.stand === 'spel') return [];
  staat.tijd++;
  if (staat.stand !== 'val') return [];
  if (minderBeweging || staat.tijd >= opening.duur) staat.stand = 'spel';
  if (!minderBeweging && staat.tijd === opening.inslag) {
    return [-15, 0, 15].map(dx => ({ soort: 'spat', x: speler.x + dx, y: speler.y + 7, dx: Math.sign(dx) }));
  }
  return [];
}
