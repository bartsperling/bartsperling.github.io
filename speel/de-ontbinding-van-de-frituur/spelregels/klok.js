import { maxVerstrekenMs, stappenPerSeconde } from '../data/instellingen.js';

// Bewaar het deel van een stap dat nog niet in dit beeld past.
export function maakKlok() {
  let vorigeTijd;
  let rest = 0;
  return function telStappen(tijdMs) {
    const verstreken = tijdMs - (vorigeTijd ?? tijdMs);
    vorigeTijd = tijdMs;
    rest += Math.min(verstreken, maxVerstrekenMs) * stappenPerSeconde / 1000;
    const aantal = Math.floor(rest + 1e-9); // Voorkom verlies van een stap door afronding.
    rest -= aantal;
    return aantal;
  };
}
