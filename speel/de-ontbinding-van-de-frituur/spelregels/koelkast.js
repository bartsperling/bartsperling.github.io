import { held, koelkast, tegel } from '../data/instellingen.js';

export function voorKoelkast(spel) {
  const speler = spel.speler;
  if (speler.rol || !speler.harten) return;
  return (spel.inrichting ?? spel.obstakels).find(o => o.naam === 'Koelkast'
    && Math.abs(speler.x - o.x) <= tegel / 2 && speler.y - o.y >= tegel / 2
    && speler.y - o.y <= koelkast.bereik);
}

export function kijkInKoelkast(spel) {
  const kast = voorKoelkast(spel);
  if (!kast || kast.stand) return;
  if (spel.kast) {
    spel.kast.stand = 0;
    spel.kast.gepakt = 0;
  }
  spel.kast = kast;
  spel.kijkt = koelkast.kijken;
  spel.speler.looprichting = { x: 0, y: -1 };
}

export function koelkastStap(spel, bewegen) {
  const kast = spel.kast;
  if (!kast) return;
  if (voorKoelkast(spel) !== kast) {
    spel.kijkt = 0;
    kast.stand = Math.max(0, Math.min(koelkast.opendraaien, kast.stand) - 1);
    if (!kast.stand) {
      kast.gepakt = 0;
      spel.kast = null;
    }
    return;
  }
  if (bewegen) spel.kijkt = 0;
  else if (spel.kijkt) spel.kijkt--;
  kast.stand++;
  if (kast.gepakt && kast.stand - kast.gepakt >= koelkast.tonen) kast.gepakt = 0;
  if (kast.stand >= koelkast.kijken && kast.hart && spel.speler.harten < (spel.speler.maxHarten ?? held.harten)) {
    spel.speler.harten = Math.min(spel.speler.maxHarten ?? held.harten, spel.speler.harten + koelkast.herstel);
    kast.hart = false;
    kast.gepakt = kast.stand;
  }
}
