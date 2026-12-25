// Stats uit de volledige itemlijst, en schoten volgens de vijf lagen uit hoofdstuk 12.
function berekenStats(held, items) {
  let U = 0, F = 0, M = 1, T = 0, S = 0, P = 1;
  const stat = { snelheid: held.snelheid, bereik: 6.5, schotsnelheid: 1, geluk: 0 };
  for (const { mod = {} } of items) {
    U += mod.schade ?? 0;        F += mod.vasteSchade ?? 0;   M *= mod.schadeMaal ?? 1;
    T += mod.tempo ?? 0;         S += mod.vuurPlus ?? 0;      P *= mod.vuurMaal ?? 1;
    for (const k in stat) stat[k] += mod[k] ?? 0;
  }
  const w = Math.sqrt(Math.max(0, 1.3 * T + 1));
  const vertraging = T > 1.816 ? 5 : T >= 0 ? 16 - 6 * w
                   : T > -0.77 ? 16 - 6 * w - 6 * T : 16 - 6 * T;
  stat.schade = (3.5 * held.schadeFactor * Math.sqrt(U * 1.2 + 1) + F) * M;
  stat.vuur = Math.min(120, (30 / (vertraging + 1) + S) * P);
  stat.snelheid = Math.min(2, Math.max(0.1, stat.snelheid));
  stat.schotsnelheid = Math.max(0.6, stat.schotsnelheid);
  return stat;
}

const VOORRANG = ['ragoutlaser', 'spatel', 'straal', 'laser', 'schot']; // hoog naar laag
const PATROON = { 1: [0], 2: [0, 0], 3: [-12, 0, 12], 4: [-18, -6, 6, 18] }; // graden

function maakSchoten(items, stats, richting) {
  const wapen = VOORRANG.find(w => w === 'schot' || items.some(i => i.wapen === w));
  const vlaggen = new Set(items.flatMap(i => i.vlaggen ?? []));
  const aantal = Math.min(4, Math.max(1, ...items.map(i => i.aantal ?? 1)));
  return PATROON[aantal].map((hoek, i) => ({
    wapen, vlaggen, hoek: richting + hoek,
    zijwaarts: aantal === 2 ? (i ? 5 : -5) : 0,
    schade: stats.schade, snelheid: stats.schotsnelheid, bereik: stats.bereik,
  }));
}
export {berekenStats,maakSchoten};
