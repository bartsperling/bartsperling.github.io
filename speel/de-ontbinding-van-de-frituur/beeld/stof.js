import { held, stof } from '../data/instellingen.js';
import { plasOnderVoeten } from '../spelregels/plassen.js';

export function maakStof() {
  let wolkjes = [];
  function stap(spel, bewegen) {
    wolkjes = bewegen ? wolkjes.filter(w => ++w.t < stof.duur) : [];
    const pas = spel.pose.voetstap;
    if (!bewegen || !pas || pas.tempo < stof.minTempo || plasOnderVoeten(spel)) return;
    const { x, y } = spel.speler;
    const { vx, vy, kant } = pas;
    wolkjes.push({
      x: x - stof.achter * vx - kant * stof.naast * vy,
      y: y + held.straal - stof.achter * vy + kant * stof.naast * vx,
      vx, vy, kant, t: 0,
    });
  }

  function teken(ctx) {
    ctx.save();
    for (const w of wolkjes) {
      const t = w.t / stof.duur;
      const weg = 8 * (1 - (1 - t) ** 2);
      const x = w.x - weg * w.vx, y = w.y - weg * w.vy - stof.hoogte * t;
      ctx.globalAlpha = stof.dekking * (1 - t) ** 1.25;
      for (let i = -1; i <= 1; i++) {
        const r = Math.round((i ? 1 : 2) + 1.65 * Math.sin(t * Math.PI));
        const px = Math.round(x + w.kant * i * (2 + 6 * t));
        const py = Math.round(y + (i ? 1 : -3 * t) + i * w.kant * t);
        ctx.fillStyle = i === 1 ? '#b98a58' : '#e0bd86';
        for (let rij = -r; rij <= r; rij++) {
          const half = Math.floor(Math.sqrt((r + 0.25) ** 2 - rij * rij));
          ctx.fillRect(px - half, py + rij, 2 * half + 1, 1);
        }
      }
    }
    ctx.restore();
  }
  return { stap, teken };
}
