import { fles, groenteBeeld, smoothie, vloer } from '../data/instellingen.js';
import { plaatje } from './plaatjes.js';
import { nattigheid, plasOnderVoeten } from '../spelregels/plassen.js';
import { muurcontacten } from './spatten.js';

const stap = 2;
// Van diepe voetafdruk tot glimmende bovenrand. Dezelfde berekende
// buitenrand bepaalt waar de speler in de smurrie staat.
const tinten = [
  ['#497e32', '#549234', '#25402d', '#b3f669', '#92cc4d', '#7abe43', '#468631', '#65aa38', '#55db3c', '#e3ffc0'],
  ['#743220', '#934123', '#37181c', '#ffc973', '#ffa448', '#d97527', '#7a2c12', '#b65b23', '#d4782c', '#fff2b7'],
  ['#bf5c13', '#d9891d', '#7a2c12', '#fffaf0', '#fff09b', '#ffd23f', '#de8915', '#ffc332', '#ffcc3e', '#fffaf0'],
];
const soortPlas = { diarree: 1, ontbijt: 2 };
const links = vloer.x - stap / 2, boven = vloer.y - stap / 2;
function rasterVoor(gebied) {
  const kolommen = gebied.breedte / stap + 2, rijen = gebied.hoogte / stap + 2;
  const nat = new Float32Array(kolommen * rijen);
  return { kolommen, rijen, nat, vervaging: new Float32Array(nat.length), kleur: new Uint8Array(nat.length) };
}
const standaard = rasterVoor(vloer);

export function maakMuurspatten(gebied) {
  const geraakt = new WeakMap();
  return function muurspatten(plassen, voegToe) {
    for (const p of plassen) {
      if (!p.breedte || p.leeftijd > smoothie.uitvloeien || p.vloeistof) continue;
      const plekken = muurcontacten(p, p.breedte * smoothie.samenloop, stap, (x, y) =>
        nattigheid(p, x, y) && plasOnderVoeten({ speler: { x, y }, plassen }), gebied);
      for (const plek of plekken) {
        if (!geraakt.has(p)) geraakt.set(p, new Set());
        const muren = geraakt.get(p);
        if (muren.has(plek.muur)) continue;
        muren.add(plek.muur);
        voegToe({ ...plek, soort: 'blop', hoogte: smoothie.muurHoogte, duur: p.duur });
      }
    }
  };
}

function voegToe(p, { kolommen, rijen, nat, vervaging, kleur }) {
  const marge = p.breedte * smoothie.samenloop;
  const droog = 1 - Math.min(1, p.duur / smoothie.opdrogen);
  const x1 = Math.max(1, Math.ceil((p.x - marge - links) / stap));
  const x2 = Math.min(kolommen - 2, Math.floor((p.x + marge - links) / stap));
  const y1 = Math.max(1, Math.ceil((p.y - marge - boven) / stap));
  const y2 = Math.min(rijen - 2, Math.floor((p.y + marge - boven) / stap));
  for (let y = y1; y <= y2; y++) {
    for (let x = x1; x <= x2; x++) {
      const i = y * kolommen + x;
      const dikte = nattigheid(p, links + x * stap, boven + y * stap);
      if (dikte > 0 && (dikte >= 0.5 || !nat[i])) kleur[i] = soortPlas[p.vloeistof] ?? 0;
      nat[i] += dikte;
      vervaging[i] += droog * dikte;
    }
  }
}

function spat(ctx, p) {
  const palet = tinten[soortPlas[p.vloeistof] ?? 0];
  const t = p.leeftijd / smoothie.spatten;
  if (t >= 1) return;
  const x = Math.round(p.x), y = Math.round(p.y);
  const r = Math.round(p.breedte * (1 - t));
  ctx.fillStyle = palet[3];
  ctx.fillRect(x - r, y - 2, 2 * r, 4);
  for (let i = 0; i < 7; i++) {
    const hoek = i * Math.PI * 2 / 7 + p.cos;
    const worp = p.straal * (0.25 + t) * (i % 2 ? 0.8 : 1.15);
    const boog = (8 + 4 * (i % 3)) * 4 * t * (1 - t);
    const px = x + Math.round(Math.cos(hoek) * worp);
    const py = y + Math.round(Math.sin(hoek) * worp - boog);
    const b = Math.ceil(3 * (1 - t));
    ctx.fillStyle = palet[8];
    ctx.fillRect(px - b, py - b, b * 2, b * 2);
    ctx.fillStyle = palet[9];
    ctx.fillRect(px - b, py - b, b, b);
  }
}

function brokken(ctx, p, x, y) {
  const bruin = p.vloeistof === 'diarree';
  const t = (p.leeftijd + Math.round(25 * (p.cos + 1))) % 44;
  const r = 2 + Math.floor(3 * t / 44);
  const pit = p.sin > 0;
  ctx.fillStyle = bruin ? '#622719' : '#e97716';
  ctx.fillRect(x - r, y - 1, r * 2, r + 2);
  ctx.fillStyle = bruin ? (pit ? '#ffd23f' : '#cd6723') : '#fff1be';
  ctx.fillRect(x - r + 1, y - 2, r * 2 - 2, r + 1);
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(x - r + 1, y - 2, 2, 1);
  if (!bruin || t < 29 || p.sin > -0.5) return;
  const z = y - Math.round((t - 29) * 1.4);
  ctx.globalAlpha *= (44 - t) / 17;
  ctx.fillStyle = '#bfce51';
  for (let i = 0; i < 9; i++) ctx.fillRect(x + Math.round(2 * Math.sin((i + t) * 0.6)), z - i, 2, 1);
}

export function tekenPlassen(ctx, plassen, spoor) {
  if (!plassen.length && !spoor?.actief) return;
  const raster = spoor?.raster ?? standaard;
  const { nat, vervaging, kolommen, rijen, kleur } = raster;
  nat.fill(0);
  kleur.fill(0);
  vervaging.fill(0);
  for (const p of plassen) voegToe(p, raster);
  spoor?.verplaats();
  // Langs Bernards hele spoor liggen duizenden vakjes. Teken aaneengesloten
  // vakjes met dezelfde tint en dekking in één keer, ook bij opdrogende randen.
  for (let y = 1; y < rijen - 1; y++) {
    let begin = 1, verf = null, dekking;
    for (let x = 1; x < kolommen; x++) {
      const i = y * kolommen + x;
      let tint = null, alpha;
      if (nat[i] >= 1) {
        alpha = 1 - vervaging[i] / nat[i];
        const verschil = spoor?.verschil[i] ?? 0;
        const palet = tinten[kleur[i]];
        if (verschil < -0.55) tint = palet[0];
        else if (verschil < -0.23) tint = palet[1];
        else if (nat[i + kolommen] < 1 || nat[i + 1] < 1) tint = palet[2];
        else if (nat[i - kolommen] < 1 || nat[i - 1] < 1) tint = palet[3];
        else if (verschil > 0.33) tint = palet[4];
        else if (verschil > 0.13) tint = palet[5];
        else if (nat[i + kolommen] < 1.65) tint = palet[6];
        else tint = palet[7];
      }
      if (tint === verf && alpha === dekking) continue;
      // De lege laatste kolom sluit ook een strook tegen de muur af.
      if (verf) {
        ctx.globalAlpha = dekking;
        ctx.fillStyle = verf;
        ctx.fillRect(vloer.x + (begin - 1) * stap, vloer.y + (y - 1) * stap, (x - begin) * stap, stap);
      }
      begin = x;
      verf = tint;
      dekking = alpha;
    }
  }
  for (const p of plassen) {
    ctx.globalAlpha = Math.min(1, p.duur / smoothie.opdrogen);
    if (p.breedte > 10) {
      const x = Math.round(p.x - 6 + p.cos * 5), y = Math.round(p.y - 5 + p.sin * 5);
      ctx.fillStyle = p.vloeistof ? '#ffe4a0' : '#b8ee6a';
      ctx.fillRect(x, y, 4, 2);
      ctx.fillRect(x + 6, y - 2, 2, 2);
      if (p.vloeistof) brokken(ctx, p, x + 7, y + 6);
    }
    spat(ctx, p);
  }
  ctx.globalAlpha = 1;
}

// Een laagje smurrie in hetzelfde raster als de plassen. De voeten
// verplaatsen het naar de zijkanten en nemen een beetje mee naar buiten.
// De spelregels blijven de oorspronkelijke vorm gebruiken.
export function maakSpoor(gebied) {
  const raster = gebied ? rasterVoor(gebied) : standaard;
  const { nat, vervaging, kolommen, rijen } = raster;
  const verschil = new Float32Array(nat.length);
  const bewogen = new Set();
  let vorige, rest = 0, meegenomen = 0;

  function schuif(x, y, hoeveelheid) {
    if (x < 1 || y < 1 || x >= kolommen - 1 || y >= rijen - 1) return;
    const i = y * kolommen + x;
    verschil[i] = Math.min(1.25, verschil[i] + hoeveelheid);
    bewogen.add(i);
  }

  function volg(spel) {
    // De geul loopt langzaam weer vol. De rand zakt iets trager terug.
    for (const i of bewogen) {
      const verlies = (0.32 + Math.abs(verschil[i]) * 1.7) / smoothie.spoorDuur;
      verschil[i] = Math.sign(verschil[i]) * Math.max(0, Math.abs(verschil[i]) - verlies);
      if (!verschil[i]) bewogen.delete(i);
    }
    const { x, y, pas } = spel.speler;
    const dx = x - (vorige?.x ?? x), dy = y - (vorige?.y ?? y);
    vorige = { x, y };
    const afstand = Math.hypot(dx, dy);
    meegenomen *= 0.985;
    if (!afstand) return;
    const vx = dx / afstand, vy = dy / afstand;
    const wiebel = 2 * Math.sin(pas * Math.PI);
    const cx = Math.round((x - vy * wiebel - links) / stap);
    const cy = Math.round((y + vx * wiebel - boven) / stap);
    if (!plasOnderVoeten(spel)) {
      if (rest <= 0 || !meegenomen) return;
      const deel = rest / smoothie.spoorLengte;
      const r = Math.ceil(2 * deel);
      const volume = Math.min(meegenomen, 1.65 * deel * afstand);
      // Een dunner wordend uiteinde dat de werkelijke bocht van de voet volgt.
      for (let j = -r; j <= r; j++) {
        const opzij = j * (1 - 0.3 * (1 - deel));
        const hoogte = volume * (r + 1 - Math.abs(j)) / (r + 1) ** 2;
        schuif(cx - Math.round(vy * opzij), cy + Math.round(vx * opzij), hoogte * 0.6);
        schuif(cx - Math.round(vy * opzij + vx), cy + Math.round(vx * opzij - vy), hoogte * 0.4);
      }
      meegenomen -= volume;
      rest -= afstand;
      return;
    }
    rest = smoothie.spoorLengte;
    // Haal alleen vloeistof weg op plekken waar de voet echt doorheen loopt.
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
      const druk = 1 - (i * i + j * j) / 10;
      if (druk <= 0) continue;
      const px = cx + i, py = cy + j;
      const k = py * kolommen + px;
      let dikte = 0;
      for (const p of spel.plassen) dikte += nattigheid(p, links + px * stap, boven + py * stap);
      if (dikte < 1) continue;
      const volume = Math.min(0.75 + verschil[k], druk * afstand * 0.15);
      if (volume <= 0) continue;
      schuif(px, py, -volume);
      const kant = j * vx - i * vy > 0 ? 1 : -1;
      const zijdelings = kant * (2 + druk * 1.5);
      const mee = Math.min(volume * 0.45, Math.max(0, smoothie.spoorLengte - meegenomen));
      meegenomen += mee;
      schuif(px + Math.round(2 * vx - zijdelings * vy),
        py + Math.round(2 * vy + zijdelings * vx), volume - mee);
    }
  }

  function verplaats() {
    for (const i of bewogen) {
      const delta = verschil[i];
      if (nat[i] >= 1 || delta <= 0) continue;
      // Trek de contour zelf mee. Dunne smurrie laat de vloer doorschemeren.
      const dekking = Math.min(1, delta * (1.55 + nat[i] * 2));
      nat[i] = 1 + delta;
      vervaging[i] = (1 - dekking) * nat[i];
    }
  }
  return { stap: volg, verplaats, verschil, raster, get actief() { return bewogen.size > 0; } };
}

export function hoogteKlodder(k) {
  const t = 1 - k.stappen / k.vlucht;
  return (1 - t) * (fles.hoogte + 4 * k.boog * t);
}

export function schaduwKlodder(ctx, k) {
  const x = Math.round(k.x), y = Math.round(k.y);
  const b = k.straal + 3 - Math.round(hoogteKlodder(k) / 10);
  ctx.fillStyle = '#00000099';
  ctx.fillRect(x - b + 2, y - 3, b * 2 - 4, 1);
  ctx.fillRect(x - b, y - 2, b * 2, 4);
  ctx.fillRect(x - b + 2, y + 2, b * 2 - 4, 1);
}

// De mond zit net boven de voet van de beker. Laat de klodder vanaf
// daar in de bestaande boog opstijgen. De plek op de vloer blijft gelijk.
export function spuugHoogte(k) {
  const duur = Math.min(groenteBeeld.mondLos, k.vlucht);
  const t = Math.min(1, Math.max(0, k.vlucht - k.stappen - 1) / Math.max(1, duur - 1));
  return groenteBeeld.mondHoogte + (hoogteKlodder(k) - groenteBeeld.mondHoogte) * t * (2 - t);
}

export function tekenKlodder(ctx, k) {
  const beker = plaatje(k.naam) && plaatje('smoothie-slurp');
  const x = Math.round(k.x), y = Math.round(k.y - (beker ? spuugHoogte(k) : hoogteKlodder(k)));
  for (const [r, kleur] of [[k.straal + 1, '#1a1b29'], [k.straal, '#eaffc7'], [k.straal - 1, '#4cec3b']]) {
    ctx.fillStyle = kleur;
    for (let rij = -r; rij < r; rij++) {
      const breedte = Math.round(Math.sqrt(r * r - (rij + 0.5) ** 2));
      ctx.fillRect(x - breedte, y + rij, 2 * breedte, 1);
    }
  }
  ctx.fillStyle = '#f4ffc8';
  ctx.fillRect(x - 3, y - 3, 2, 2);
}
