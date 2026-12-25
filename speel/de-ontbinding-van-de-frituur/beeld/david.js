import ontwerp from '../data/pixelart.json' with { type: 'json' };

// Dezelfde schaal en hetzelfde palet als de Frietchinees. De ogen kijken
// naar de takel. David houdt de ketting vast terwijl zijn andere arm zwaait.
const kleuren = ontwerp.palet.map(k => '#' + k);
const kop = [
  '.......00...000..00.......',
  '.....0011000111001100.....',
  '...0011221112211121110....',
  '...01121322111122321110...',
  '..0112211111101111111100..',
  '..01211110000G0001111110..',
  '.01111000GFFFF6FF0001110..',
  '.01110GFFF6666666FFF0110..',
  '.0110GFF1111FFFFF111F010..',
  '.0110G1110011FFF10001F00..',
  '..010G0017700FF0777770G0..',
  '..010F07777770077777770G0.',
  '.000GF07777070777707770F0.',
  '0FG00F07777770777777770G0.',
  '0FF0GFG077770GF0077770GF0.',
  '0GFF0FGG0000FF6FF0000FFF0.',
  '.0GG0FFF0001GFFF1000FFG0..',
  '..000GF011110GG011110GF0..',
  '....0G011111100111111000..',
  '....00110000777000011110..',
  '.....000FG07777770G0000...',
  '......0FGF00077D0FFG0.....',
  '.......0GFFF0000FFG0......',
  '........00GGFFFFGG0.......',
  '..........00000000........',
];
const pak = [
  '..00000.....00000...',
  '.07708900000998070..',
  '0776098GFFFG0890670.',
  '0666088777708890660.',
  '.00009888888899000..',
  '...0A70889988790....',
  '...0988888888890....',
  '...09800AA003890....',
  '...098A999AA2890....',
  '...0A99233888890....',
  '..0998A2388889AA0...',
  '..09888899A998990...',
  '..0A9900000099AA0...',
  '...000......0000....',
];
function patroon(c, rijen, x, y) {
  for (const [j, rij] of rijen.entries()) for (let i = 0; i < rij.length; i++) {
    if (rij[i] === '.') continue;
    c.fillStyle = kleuren[parseInt(rij[i], 18)];
    c.fillRect(x + i, y + j, 1, 1);
  }
}

export function david(c, x, y, tijd, loopt, links) {
  const pas = loopt ? Math.sin(tijd * 0.36) : 0;
  const tred = Math.round(pas * 4);
  const op = Math.round(loopt ? 2 * Math.abs(pas) : Math.sin(tijd * 0.15) * 0.7);
  c.save();
  c.translate(Math.round(x), Math.round(y));
  if (links) c.scale(-1, 1);
  function vak(x, y, b, h, k) {
    c.fillStyle = kleuren[k];
    c.fillRect(x, y, b, h);
  }
  c.fillStyle = '#100d1873';
  c.fillRect(-13, 4, 27, 4);
  for (const kant of [-1, 1]) {
    const been = kant * (4 + tred) - 3;
    const stap = Math.max(0, -kant * tred);
    vak(been, -9 - op, 7, 13 + op - stap, 0);
    vak(been + 1, -8 - op, 5, 9 + op - stap, 10);
    vak(been + 1, -7 - op, 4, 6 + op - stap, 9);
    vak(been + 1, -2 - stap, 9, 7, 0);
    vak(been + 2, -1 - stap, 7, 4, 2);
    vak(been + 6, -1 - stap, 3, 1, 4);
  }
  c.translate(0, -op);
  patroon(c, pak, -10, -20);
  for (const kant of [-1, 1]) {
    const hand = kant * 10 - (kant < 0 ? 2 + tred : -1);
    vak(Math.min(hand, kant * 8) - 2, -16, Math.abs(hand - kant * 8) + 5, 6, 0);
    vak(Math.min(hand, kant * 8) - 1, -15, Math.abs(hand - kant * 8) + 3, 3, 15);
    vak(hand - 3, -15, 7, 10, 0);
    vak(hand - 2, -14, 5, 8, 16);
    vak(hand - 2, -13, 3, 6, 15);
    vak(hand - 3, -9, 7, 5, 0);
    vak(hand - 2, -9, 5, 4, 15);
  }
  patroon(c, kop, -13, -42);
  // Een zware lus met afwisselend platte en gedraaide schakels.
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2;
    const x = 11 + Math.round(4 * Math.cos(a) + pas);
    const y = -9 + Math.round(7 * Math.sin(a));
    const b = i % 2 ? 3 : 5;
    vak(x - 1, y - 2, b, 5, 0);
    vak(x, y - 1, b - 2, 3, 21);
    vak(x, y - 1, 1, 2, 6);
    if (b === 5) vak(x + 1, y, 1, 1, 20);
  }
  c.restore();
}
