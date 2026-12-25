import { bitterbal as bal } from '../data/economie.js';
import { verplaats } from './obstakels.js';

// Eén druppel, zwaai of straal geeft dezelfde bom maar één zet. Zo kan
// een doorborend schot erdoorheen en kan de bom weer terugkaatsen.
export function tikBom(bom, bron, dx, dy, aanval) {
  const lengte = Math.hypot(dx, dy);
  if (!lengte || bron.bommenGeraakt?.has(bom)) return;
  (bron.bommenGeraakt ??= new Set()).add(bom);
  const zet = bal.zet[aanval] / lengte;
  const vx = bom.vx + zet * dx, vy = bom.vy + zet * dy;
  const rem = Math.max(1, Math.hypot(vx, vy) / bal.maximum);
  bom.vx = vx / rem;
  bom.vy = vy / rem;
  bom.tik = bom.tijd;
}

export function schokgolf(spel, bron, aanval) {
  for (const b of spel.bommen ?? []) {
    let dx = b.x - bron.x, dy = b.y - bron.y;
    if (Math.hypot(dx, dy) > bron.straal + b.straal) continue;
    if (!dx && !dy) {
      dx = spel.speler.blik.x;
      dy = spel.speler.blik.y;
    }
    tikBom(b, bron, dx, dy, aanval);
  }
}

export function rolBom(b, obstakels) {
  if (!b.vx && !b.vy) return;
  const { botsX, botsY } = verplaats(b, b.vx, b.vy, obstakels);
  if (botsX || botsY) b.tik = b.tijd;
  b.vx *= botsX ? -bal.kaats : bal.rem;
  b.vy *= botsY ? -bal.kaats : bal.rem;
  if (Math.hypot(b.vx, b.vy) < bal.stil) b.vx = b.vy = 0;
}
