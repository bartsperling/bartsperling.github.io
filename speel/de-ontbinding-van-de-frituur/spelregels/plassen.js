import { smoothie } from '../data/instellingen.js';

export function maakPlas({ x, y, naam, spel, vorm }) {
  const plas = {
    x, y, naam, straal: spel.plasStraal, duur: spel.plasDuur, leeftijd: 0,
    factor: spel.loopFactor, schade: spel.plasSchade,
    cos: Math.cos(vorm), sin: Math.sin(vorm),
  };
  if (spel.vloeistof) plas.vloeistof = spel.vloeistof;
  vloeibaar(plas);
  return plas;
}

function vloeibaar(p) {
  const t = Math.min(1, p.leeftijd / smoothie.uitvloeien);
  const groei = 1 - 0.69 * (1 - t) ** 3;
  p.breedte = p.straal * groei * Math.min(1, p.duur / smoothie.opdrogen);
}

export function verouderPlas(p) {
  return droogOp(p, 1);
}

export function droogOp(p, stappen) {
  p.duur -= stappen;
  if (p.duur <= 0) return false;
  if (p.leeftijd !== undefined) {
    p.leeftijd += stappen;
    vloeibaar(p);
  }
  return true;
}

// Elke landing draagt bij aan één vloeistofoppervlak. Dicht bij elkaar
// tellen ook de dunne buitenranden op. Vanaf 1 staan je voeten in de plas.
export function nattigheid(p, x, y) {
  const r = p.breedte ?? p.straal;
  const dx = (x - p.x) / r, dy = (y - p.y) / r;
  const afstand2 = dx * dx + dy * dy;
  const grens = smoothie.samenloop ** 2;
  if (afstand2 >= grens) return 0;
  // Een golvende rand met per landing een andere draaiing.
  const u = dx * p.cos + dy * p.sin;
  const v = dy * p.cos - dx * p.sin;
  const golf = p.breedte ? 0.19 * Math.sin(4 * u + v) * Math.sin(3 * v - u) + 0.12 * u : 0;
  const dikte = (grens - afstand2) / (grens - 1) * (1 + golf);
  return dikte * dikte;
}

export function plasOnderVoeten({ speler, plassen }) {
  let som = 0;
  for (const p of plassen) {
    som += nattigheid(p, speler.x, speler.y);
    if (som >= 1) return p;
  }
}
