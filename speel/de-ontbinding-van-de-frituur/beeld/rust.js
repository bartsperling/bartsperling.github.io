import { animatie } from '../data/instellingen.js';
import { metFles, plaatje } from './plaatjes.js';

// Tijd in spelstappen, polshoek in graden en verplaatsing van de elleboog.
// Dezelfde arm gaat langs de tussenstanden, ook bij het terugzetten.
const bewegingen = {
  flesje: [
    [0, 0, 0, 0], [9, 8, 0, 1], [21, -6, 0, -4], [28, -10, 0, -4],
    [39, -74, -1, -3], [52, -165, -1, -4], [57, -153, -1, -1],
    [61, -159, -1, -4], [66, -154, -1, -1], [73, -80, -1, -3],
    [83, 7, 0, -1], [90, 0, 0, 0],
  ],
  krabben: [
    [0, 0, 0, 0], [6, 9, 0, 1], [15, -65, 2, -2],
    [23, -137, 3, -6], [30, -168, 2, -8], [35, -158, 3, -7],
    [40, -177, 2, -8], [45, -158, 3, -7], [50, -177, 2, -8],
    [55, -158, 3, -7], [63, -118, 3, -5], [72, -43, 2, -1],
    [79, 6, 0, 1], [85, 0, 0, 0],
  ],
  proeven: [
    [0, 0, 0, 0], [11, 25, 0, 1], [18, 88, -1, 0], [28, 109, -2, 1],
    [36, 105, -3, 1], [40, 107, -2, 1], [53, 166, -2, 0],
    [62, 170, -2, 0], [68, 153, -1, 0], [78, 124, 0, 0],
    [85, 88, 0, 0], [98, -6, 0, 1], [104, 0, 0, 0],
  ],
};

export function gebaarDuur(naam) {
  return bewegingen[naam].at(-1)[0];
}

function stand(naam, tijd) {
  const reeks = bewegingen[naam];
  const i = reeks.findIndex(([t]) => t >= tijd);
  if (i <= 0) return reeks[0];
  const van = reeks[i - 1], tot = reeks[i];
  const t = (tijd - van[0]) / (tot[0] - van[0]);
  const deel = t * t * (3 - 2 * t);
  return van.map((v, j) => v + (tot[j] - v) * deel);
}

export function rustPose(stil, ademTijd, beurt, pauze) {
  const naam = animatie.gebaren[beurt % animatie.gebaren.length];
  const wachten = animatie.rust[pauze % animatie.rust.length];
  const tijd = stil - wachten;
  const adem = Math.round(0.5 - 0.5 * Math.cos(ademTijd * 2 * Math.PI / animatie.adem));
  if (tijd >= 0 && tijd < gebaarDuur(naam)) {
    return { naam, beeld: 0, tijd, adem };
  }
  const start = animatie.knipperNa.find(t => stil >= t && stil < t + animatie.knipper.length);
  const sinds = start === undefined ? 0 : stil - start;
  return { naam: 'rust', beeld: animatie.knipper[sinds] ?? 0, adem, klaar: tijd >= 0 };
}

// Neem uitsluitend pixels van de schoongemaakte houdingen. De rijen hieronder
// begrenzen de bewegende delen, zodat er geen tweede hand achterblijft.
const delen = {
  fles: ['rust', 0, 19, [[10,12],[10,13],[10,14],[10,15],[9,15],[9,15],[8,16],[8,16],[8,16],[8,16],[8,16],[9,16],[9,15],[10,13]]],
  hand: ['rust', 0, 27, [[34,37],[33,38],[33,38],[33,39],[34,40],[34,40],[33,40],[33,40],[33,40],[35,40]]],
  vinger: ['proeven', 2, 28, [[28,32],[26,33],[23,34],[22,34],[21,33],[20,29],[20,29],[23,28]]],
  krab: ['krabben', 2, 11, [[33,36],[31,37],[31,38],[31,38],[31,38],[31,38],[31,38],[32,39],[33,40],[33,40],[33,40],[35,39]]],
};
const lagen = new Map();

function laag(naam, tinten) {
  const sleutel = tinten ?? naam;
  if (lagen.has(sleutel)) return lagen.get(sleutel);
  const [bron, beeld, boven, rijen] = delen[naam];
  const strook = metFles(plaatje('frietchinees-' + bron), tinten, bron);
  if (!strook) return null;
  const vel = document.createElement('canvas');
  vel.width = vel.height = 48;
  const ctx = vel.getContext('2d');
  rijen.forEach(([x, einde], i) => {
    ctx.drawImage(strook, beeld * 48 + x, boven + i, einde - x, 1, x, boven + i, einde - x, 1);
  });
  lagen.set(sleutel, vel);
  return vel;
}

function arm(ctx, deel, x, y, hoek, ankerX, ankerY, tinten) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(hoek * Math.PI / 180);
  ctx.drawImage(laag(deel, tinten), -ankerX, -ankerY);
  ctx.restore();
}

function stukje(ctx, naam, beeld, x, y, w, h, tinten) {
  ctx.drawImage(metFles(plaatje('frietchinees-' + naam), tinten, naam), beeld * 48 + x, y, w, h, x, y, w, h);
}

function gezicht(ctx, naam, t) {
  if (naam === 'flesje' && t > 5 && t < 80) {
    if (t < 42) {
      // De blik gaat als eerste naar de fles, de hand volgt.
      ctx.save();
      ctx.translate(48, 0);
      ctx.scale(-1, 1);
      stukje(ctx, 'rust', 5, 17, 11, 14, 7);
      ctx.restore();
    } else stukje(ctx, 'proeven', 3, 17, 11, 14, 7);
    if (t > 48 && t < 72) stukje(ctx, 'krabben', 0, 21, 19, 6, 4);
  } else if (naam === 'proeven' && t > 6 && t < 71) {
    stukje(ctx, 'proeven', t < 40 ? 1 : t < 53 ? 3 : 4, 17, 10, 14, 10);
    if (t >= 53) stukje(ctx, 'proeven', 4, 21, 19, 6, 4);
  } else if (naam === 'krabben' && t > 24 && t < 61) {
    stukje(ctx, 'krabben', 3, 17, 10, 14, 12);
  } else if ((naam === 'proeven' && t >= 71 && t < 95) || (naam === 'flesje' && t >= 80 && t < 88)) {
    stukje(ctx, 'proeven', 5, 17, 11, 14, 12);
  }
}

export function tekenRust(ctx, pose, tinten) {
  const { naam, tijd, adem, beeld } = pose;
  const basis = plaatje('frietchinees-rust');
  if (!basis || !plaatje('frietchinees-' + naam)) return false;
  ctx.save();
  ctx.translate(-24, -48);
  stukje(ctx, 'rust', 0, 0, 37, 48, 11, tinten);
  ctx.translate(0, -adem);
  if (naam === 'rust' || !tijd || !laag('krab') || !laag('vinger') || !plaatje('frietchinees-flesje')) {
    stukje(ctx, 'rust', 0, 0, 0, 48, 38, tinten);
    if (beeld) stukje(ctx, 'rust', beeld, 17, 11, 14, 7);
  } else {
    const [, hoek, dx, dy] = stand(naam, tijd);
    if (naam === 'flesje') {
      // De rechterpols kantelt de fles. De andere arm blijft bij het schort.
      stukje(ctx, 'rust', 0, 0, 0, 48, 19);
      stukje(ctx, 'rust', 0, 14, 19, 34, 3);
      stukje(ctx, 'rust', 0, 16, 22, 32, 10);
      stukje(ctx, 'rust', 0, 14, 32, 34, 6);
      ctx.save();
      ctx.translate(48, 0);
      ctx.scale(-1, 1);
      stukje(ctx, 'rust', 0, 30, 23, 6, 5);
      stukje(ctx, 'proeven', 0, 30, 27, 6, 3);
      ctx.restore();
      arm(ctx, 'fles', 13 + dx, 27 + dy, hoek, 13, 27, tinten);
    } else {
      stukje(ctx, 'rust', 0, 0, 0, 48, 27, tinten);
      stukje(ctx, 'rust', 0, 0, 27, 33, 5, tinten);
      stukje(ctx, 'rust', 0, 0, 32, 30, 6, tinten);
      stukje(ctx, 'krabben', 2, 30, 32, 9, 6);
      if (naam === 'krabben' && dy < -2) {
        stukje(ctx, 'krabben', 2, 31, 22, 9, 8);
      } else {
        stukje(ctx, 'proeven', 0, 31, 27, 6, 3);
      }
    }
    gezicht(ctx, naam, tijd);
    if (naam === 'proeven' && hoek > 70) arm(ctx, 'vinger', 34 + dx, 29 + dy, hoek - 106, 32, 30);
    else if (naam === 'krabben' && hoek < -130) arm(ctx, 'krab', 34 + dx, 29 + dy, hoek + 168, 36, 21);
    else if (naam !== 'flesje') arm(ctx, 'hand', 34 + dx, 29 + dy, hoek, 34, 29);
  }
  ctx.restore();
  return true;
}
