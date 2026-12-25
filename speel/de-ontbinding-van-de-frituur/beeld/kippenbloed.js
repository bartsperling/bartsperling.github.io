import { olie } from '../data/instellingen.js';
import { landing } from './spatten.js';

// Alleen verf. De plas ligt onder de voeten en de gevaarlijke slijmlaag.
const rand = '#490f24', kern = '#801227', vers = '#c3162c', glans = '#ff6553';
const aantal = 21, uitlopen = 28;

export function maakKippenbloed(v, gebied) {
  const x = Math.round(v.x), y = Math.round(v.y);
  const druppels = [];
  for (let i = 0; i < aantal; i++) {
    const hoek = i * 2.4 + (x + y) * 0.1;
    const r = 11 + i * 17 % 31;
    const dx = (Math.cos(hoek) + (v.duwX ?? 0) * 0.36) * r;
    const dy = (Math.sin(hoek) + (v.duwY ?? 0) * 0.36) * r * 0.7;
    const eind = landing(x, y, dx, dy, 5 + i % 8, gebied);
    druppels.push({ ...eind, duur: Math.max(3, Math.round((9 + i % 12) * eind.deel)),
      boog: 6 + (i * 13 % 20), maat: 1 + i % 3 });
  }
  return { x, y, druppels };
}

function spat(ctx, x, y, b, h, kleur) {
  ctx.fillStyle = kleur;
  const smal = Math.ceil(0.7 * b), laag = Math.ceil(0.62 * h);
  ctx.fillRect(x - smal, y - h, 2 * smal, 2 * h);
  ctx.fillRect(x - b, y - laag, 2 * b, 2 * laag);
}

export function bloedplas(ctx, bloed, tijd, muur = null) {
  const nat = tijd < olie.dofNa;
  const kleur = nat ? vers : kern;
  const { x, y, druppels } = bloed;
  if (!muur) {
    const t = 1 - (1 - Math.min(1, (tijd + 1) / uitlopen)) ** 3;
    for (const lijn of [1, 0]) {
      for (const [dx, dy, r] of [[0, 0, 13], [-10, 4, 8], [11, -3, 7], [5, 6, 6], [-8, -6, 5]]) {
        const b = Math.ceil(r * t);
        spat(ctx, x + Math.round(dx * t), y + Math.round(dy * t), b + lijn, Math.ceil(b * 0.67) + lijn, lijn ? rand : kleur);
      }
    }
    spat(ctx, x + 1, y + 1, Math.ceil(10 * t), Math.ceil(6 * t), nat ? kern : '#681025');
    if (nat && tijd > 5) {
      ctx.fillStyle = glans;
      ctx.fillRect(x - 9, y - 4, 5, 1);
      ctx.fillRect(x - 12, y - 3, 2, 1);
    }
  }
  for (const d of druppels) {
    if (tijd < d.duur || d.muur !== muur) continue;
    spat(ctx, d.x, d.y, d.maat, Math.ceil(d.maat * 0.65), kleur);
    if (nat && d.maat > 1) {
      ctx.fillStyle = glans;
      ctx.fillRect(d.x - 1, d.y - 1, 1, 1);
    }
  }
}

export function bloedwolk(ctx, bloed, tijd) {
  for (const d of bloed.druppels) {
    const t = tijd / d.duur;
    if (t >= 1) continue;
    const x = Math.round(bloed.x + (d.x - bloed.x) * t);
    const y = Math.round(bloed.y + (d.y - bloed.y) * t - (1 - t) * (9 + 4 * d.boog * t));
    spat(ctx, x, y, d.maat, d.maat + 1, kern);
    spat(ctx, x, y - 1, d.maat, d.maat, vers);
    ctx.fillStyle = glans;
    ctx.fillRect(x - 1, y - d.maat, d.maat, 1);
  }
}
