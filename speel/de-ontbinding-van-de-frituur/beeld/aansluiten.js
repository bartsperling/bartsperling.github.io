import { tegel } from '../data/instellingen.js';
import { plaatje } from './plaatjes.js';
import { meubel, bereidingsplek } from './voorraad.js';

// In elke hoek beslissen twee buren aan de zijkant en één schuin
// ernaast welk stuk van de rand doorloopt. Een diagonale buur op
// zichzelf maakt dus nooit een brug tussen twee losse gaten.
export function aansluitingen(obstakels) {
  const vakken = new Map(obstakels.map(o => [[o.x, o.y].join(), o.naam]));
  return obstakels.map(o => {
    const zelfde = (dx, dy) => vakken.get([o.x + dx * tegel, o.y + dy * tegel].join()) === o.naam;
    const hoeken = [];
    for (const dy of [-1, 1]) for (const dx of [-1, 1]) {
      const langs = zelfde(dx, 0), dwars = zelfde(0, dy);
      if (langs && dwars) hoeken.push(zelfde(dx, dy) ? 'midden' : 'binnen');
      else hoeken.push(langs ? 'horizontaal' : dwars ? 'verticaal' : 'buiten');
    }
    return hoeken;
  });
}

// Voor de gracht blijft bij een binnenbocht een klein stuk van de
// gebroken plank staan. In een volledig omsloten hoek zie je de diepte.
function gatPixel(hoek, x, y, dx, dy) {
  if (hoek === 'buiten') return y * tegel + x;
  if (hoek === 'horizontaal') return y * tegel + 8 + dx;
  if (hoek === 'verticaal') return (10 + dy) * tegel + x;
  if (hoek === 'binnen' && dx + dy < 9) {
    const rij = y < tegel / 2 ? dx + dy : tegel - 1 - dx - dy;
    return rij * tegel + 16;
  }
  return 20 * tegel + 16;
}

// De bovenste helft is het aanrecht, de onderste het kastfront.
// Bij een kast eronder loopt het blad door tot het laatste front.
// Alleen de buitenste uiteinden hebben afgeronde hoeken en voetjes.
function kastPixel(hoek, x, y, dx, dy, looptDoor) {
  const zijkant = hoek === 'buiten' || hoek === 'verticaal';
  const aanrecht = 7 * tegel;
  // De lip begint al vier pixels boven het midden. Vervang die ook
  // bij de eerste kast van een verticale rij.
  if (looptDoor && y >= 10) {
    if (hoek === 'binnen' && y >= 16) return aanrecht + (dx === 0 ? 1 : 16);
    return aanrecht + (zijkant ? x : 16);
  }
  if (y < 10 && hoek === 'binnen' && dx + dy < 3) return 16;
  if (y < 10 && hoek !== 'buiten' && hoek !== 'horizontaal') {
    return aanrecht + (zijkant ? x : 16);
  }
  if (zijkant) return y * tegel + x;
  if (y < 16 || (y >= 30 && dx < 9)) return y * tegel + 16;
  if (dx >= 4) return y * tegel + x;
  if (y === 29) return y * tegel + 16;
  // Eén donkere voeg tussen de kastfronten.
  return dx === 0 && x === 0 ? 18 * tegel + 4 : 16 * tegel + 3;
}

function snijTegel(bron, hoeken, kiesPixel) {
  const vel = document.createElement('canvas');
  vel.width = vel.height = tegel;
  const ctx = vel.getContext('2d');
  const uit = ctx.createImageData(tegel, tegel);
  const kleuren = new Uint32Array(uit.data.buffer);
  const invoer = bron.getContext('2d').getImageData(0, 0, tegel, tegel);
  const pixels = new Uint32Array(invoer.data.buffer);
  const helft = tegel / 2;
  const looptDoor = !['buiten', 'horizontaal'].includes(hoeken[2]);
  for (let y = 0; y < tegel; y++) for (let x = 0; x < tegel; x++) {
    const rechts = x >= helft, onder = y >= helft;
    const hoek = hoeken[Number(rechts) + 2 * Number(onder)];
    const dx = rechts ? tegel - 1 - x : x;
    const dy = onder ? tegel - 1 - y : y;
    const plek = y * tegel + x;
    kleuren[plek] = pixels[kiesPixel(hoek, x, y, dx, dy, looptDoor)];
  }
  ctx.putImageData(uit, 0, 0);
  return vel;
}

const tegels = new Map();
const kamers = new WeakMap();
const fronten = ['kast', 'kast-laden', 'kast', 'kast-borden', 'kast-laden'];

// Eén keer samenstellen bij het openen van de kamer. Houd de echte
// obstakels apart voor botsingen, ook als je maar één groot aanrecht ziet.
export function tegelsVoor(obstakels) {
  const eerder = kamers.get(obstakels);
  if (eerder) return eerder;
  const vormen = aansluitingen(obstakels);
  const beelden = obstakels.map(({ naam = '', x, y, decorSeed = 0, bereiden }, i) => {
    const soort = naam.toLowerCase();
    // Tussenstukken kunnen een negatieve seed hebben, net als de
    // positie van een zolder links van de kamer.
    const vak = (Math.floor(x / tegel) + 3 * Math.floor(y / tegel) + decorSeed) >>> 0;
    const basis = plaatje(naam) ?? meubel(naam, vormen[i], vak % 12);
    if (!basis || (soort !== 'kast' && soort !== 'kuil')) return basis;
    const variant = soort === 'kast' ? fronten.at(vak % fronten.length) : soort;
    const bron = plaatje(variant) ?? basis;
    const los = vormen[i].every(h => h === 'buiten');
    const extra = bereiden ? [1, 0, 2, 0, 0][vak % 5] : 0;
    if (los && !extra) return bron;
    const sleutel = variant + vormen[i].join() + extra;
    if (!tegels.has(sleutel)) {
      const vel = los ? bron : snijTegel(bron, vormen[i], soort === 'kast' ? kastPixel : gatPixel);
      tegels.set(sleutel, extra ? bereidingsplek(vel, extra) : vel);
    }
    return tegels.get(sleutel);
  });
  if (beelden.every(Boolean)) kamers.set(obstakels, beelden);
  return beelden;
}
