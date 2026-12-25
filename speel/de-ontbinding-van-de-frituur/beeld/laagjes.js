import ontwerp from '../data/pixelart.json' with { type: 'json' };
import { plaatje, sprite } from './plaatjes.js';

const maten = new WeakMap();

// Bewaar per houding de kruin en de onderkant van elke zichtbare schoen.
// De onderste helft kan uit een andere looprichting komen dan het gezicht.
function meet(naam, index) {
  const strook = plaatje('frietchinees-' + naam);
  if (!strook) return;
  if (!maten.has(strook)) maten.set(strook, []);
  const poses = maten.get(strook);
  if (poses[index]) return poses[index];
  const pixels = strook.getContext('2d').getImageData(index * 48, 0, 48, 48).data;
  function rij(y, van, tot) {
    const xs = [];
    for (let x = van; x < tot; x++) if (pixels[4 * (y * 48 + x) + 3]) xs.push(x);
    return xs;
  }
  let top = 0;
  while (top < 12 && rij(top, 14, 34).length < 3) top++;
  const hoofd = rij(top + 3, 10, 38);
  const x = hoofd.length ? Math.round((hoofd[0] + hoofd.at(-1) + 1) / 2) - 24 : 0;
  const schoenen = [];
  for (const [van, tot] of [[0, 24], [24, 48]]) {
    for (let y = 47; y >= 40; y--) {
      const xs = rij(y, van, tot);
      if (xs.length < 3) continue;
      schoenen.push([Math.round((xs[0] + xs.at(-1) + 1) / 2) - 24, y - 47]);
      break;
    }
  }
  if (schoenen.length === 2 && schoenen[1][0] - schoenen[0][0] < 8) {
    const [l, r] = schoenen;
    schoenen.splice(0, 2, [Math.round((l[0] + r[0]) / 2), Math.max(l[1], r[1])]);
  }
  return poses[index] = { top: top - 48, x, schoenen };
}

export function tekenLaagjes(ctx, speler, pose = {}) {
  if (!speler?.items?.length || pose.rol || pose.flits) return;
  const aan = nr => speler.items.some(i => i.nr === nr);
  const hoek = pose.hoek ?? (pose.naam === 'draai' ? pose.beeld : 0);
  const kant = hoek > 4 ? -1 : 1;
  const zicht = Math.min(3, hoek, 8 - hoek);
  const naam = pose.schrik ? 'schrik' : pose.adem !== undefined ? 'rust' : pose.naam ?? 'rust';
  const n = pose.schrik ? hoek : pose.adem !== undefined ? 0 : pose.beeld ?? 0;
  const lijf = meet(naam, n);
  if (!lijf) return;
  const top = lijf.top - (pose.adem ?? 0);
  const x = lijf.x * (ontwerp.stroken[naam]?.spiegel ? -1 : 1);

  if (aan(89) || aan(120)) {
    const benen = pose.benen ?? { naam, beeld: n };
    const voeten = meet(benen.naam, benen.beeld);
    const loop = ontwerp.richtingen.findIndex(([s]) => s === benen.naam);
    const richting = loop < 0 ? hoek : loop;
    const zij = Math.min(3, richting, 8 - richting);
    const spiegel = ontwerp.stroken[benen.naam]?.spiegel ? -1 : 1;
    for (const [px, y] of voeten?.schoenen ?? []) {
      ctx.save();
      ctx.translate(px * spiegel, y);
      if (richting > 4 || (!richting && px < 0)) ctx.scale(-1, 1);
      if (aan(89)) sprite(ctx, 'laagjes', 4 + zij, 0, aan(120) ? 0 : 2, 13);
      if (aan(120)) sprite(ctx, 'laagjes', 8 + zij, 0, 3, 14);
      ctx.restore();
    }
  }
  ctx.save();
  ctx.scale(kant, 1);
  const midden = x * kant;
  if (aan(90) && zicht < 3) {
    sprite(ctx, 'laagjes', 12 + zicht, midden + [0, 4, 8][zicht], top + 22, 12);
  }
  if (aan(63)) sprite(ctx, 'laagjes', zicht, midden, top + 14, 25);
  ctx.restore();
}
