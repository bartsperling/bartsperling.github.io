import ontwerp from '../data/pixelart.json' with { type: 'json' };

const kleuren = new Set(ontwerp.palet.map(hex => parseInt(hex, 16)));
const geladen = new Map();
const vellen = { ...ontwerp.economie, ...ontwerp.snackkaart, ...ontwerp.itemvellen, ...ontwerp.baasvellen };
const wit = new WeakMap();

export function geldigePixels(rgba) {
  let zichtbaar = false;
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3] === 0) continue;
    if (rgba[i + 3] !== 255 || !kleuren.has(rgba[i] * 65536 + rgba[i + 1] * 256 + rgba[i + 2])) return false;
    zichtbaar = true;
  }
  return zichtbaar;
}

export async function leesPlaatje(pad, [b, h]) {
  try {
    const beeld = new Image();
    beeld.src = pad;
    await beeld.decode();
    if (beeld.naturalWidth !== b || beeld.naturalHeight !== h) return null;
    const vel = document.createElement('canvas');
    vel.width = b;
    vel.height = h;
    const ctx = vel.getContext('2d');
    ctx.drawImage(beeld, 0, 0);
    return geldigePixels(ctx.getImageData(0, 0, b, h).data) ? vel : null;
  } catch {
    return null; // Ook bij een beschadigde of intussen verwijderde png.
  }
}

export async function laadPlaatjes() {
  let bestanden;
  try {
    bestanden = await (await fetch('./art/schoon.json')).json();
  } catch {
    return;
  }
  // Vraag alleen bestaande bestanden op. Eén ontbrekend plaatje houdt de rest niet tegen.
  await Promise.all(bestanden.map(async bestand => {
    const naam = bestand.slice(0, -4);
    const speler = naam.startsWith('frietchinees-');
    const reeks = speler ? ontwerp.stroken[naam.slice('frietchinees-'.length)] : ontwerp.kamerstroken[naam];
    const gegevens = ontwerp.plaatjes[naam] ?? ontwerp.decor[naam] ?? vellen[naam];
    const [b, h] = speler ? ontwerp.plaatjes.frietchinees.maat : ontwerp.vijandmaat;
    const maat = reeks ? [b * reeks.aantal, h] : gegevens?.vijand ? ontwerp.vijandmaat : gegevens?.maat ?? ontwerp.standaardmaat;
    const beeld = await leesPlaatje('./art/schoon/' + bestand, maat);
    if (beeld && gegevens?.broekvlek) kleurBroek(beeld, gegevens);
    if (beeld) geladen.set(naam, beeld);
  }));
}

export function plaatje(naam) {
  return geladen.get(naam.toLowerCase().replaceAll(' ', '-'));
}

export function alleNamen() {
  const stroken = new Set(Object.keys(ontwerp.stroken).map(naam => 'frietchinees-' + naam));
  const extra = [...geladen.keys()].filter(naam => !stroken.has(naam) &&
    !ontwerp.kamerstroken[naam] && !ontwerp.decor[naam] && !vellen[naam]).sort();
  return [...new Set([...Object.keys(ontwerp.plaatjes), ...extra])];
}

// Bij kantelen en uitvergroten kan de rand van het aangrenzende vak
// meekomen. Snijd bewegende icoontjes één keer op hele pixels uit.
const losseVakken = new WeakMap();
const bewegendeIconen = new Set(['vondsten', 'winkel', 'items-a', 'items-b']);
const palet = ontwerp.palet.map(hex => parseInt(hex, 16));
const rgb = palet.map(k => [k >> 16, (k >> 8) & 255, k & 255]);
const flessen = new WeakMap();

// Bewaar een gekleurde strook per fles. Goudgeel en oranje horen bij de
// fles. Het shirt is ook rood, dus kleur de dop alleen bij de tuit.
export function metFles(strook, tinten, naam) {
  if (!strook || !tinten) return strook;
  if (!flessen.has(strook)) flessen.set(strook, new Map());
  const varianten = flessen.get(strook);
  if (varianten.has(tinten)) return varianten.get(tinten);
  const vel = strook.cloneNode();
  const ctx = vel.getContext('2d');
  ctx.drawImage(strook, 0, 0);
  const beeld = ctx.getImageData(0, 0, vel.width, vel.height);
  const p = beeld.data;
  for (let begin = 0; begin < vel.width; begin += 48) {
    let tuit = ontwerp.tuit[naam]?.[begin / 48];
    const fles = [];
    let boven = 48, links = 48, onder = 0, rechts = 0;
    for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) {
      const i = 4 * (y * vel.width + begin + x);
      if (!p[i + 3]) continue;
      const k = (p[i] << 16) | (p[i + 1] << 8) | p[i + 2];
      if (k !== palet[8] && k !== palet[9]) continue;
      fles.push({ i, x, y, donker: Number(k === palet[9]) });
      if (!ontwerp.tuit[naam] && y < boven) tuit = [x, y - 2];
      boven = Math.min(boven, y);
      onder = Math.max(onder, y);
      links = Math.min(links, x);
      rechts = Math.max(rechts, x);
    }
    if (!tuit) continue;
    const [tx, ty] = tuit;
    for (let y = Math.max(0, ty - 2); y <= Math.min(47, ty + 2); y++) {
      for (let x = Math.max(0, tx - 2); x <= Math.min(47, tx + 2); x++) {
        const i = 4 * (y * vel.width + begin + x);
        const k = (p[i] << 16) | (p[i + 1] << 8) | p[i + 2];
        if ((ontwerp.tuit[naam] || y < boven) && (k === palet[12] || k === palet[13])) p.set(rgb[tinten[k === palet[12] ? 2 : 3]], i);
      }
    }
    // Kleur de dop vóór de fles, anders worden rode strepen ook dop.
    const dwars = rechts - links > onder - boven;
    for (const { i, x, y, donker } of fles) {
      const fractie = dwars ? (x - links) / (rechts - links + 1) : (y - boven) / (onder - boven + 1);
      const band = tinten.length > 4 ? [0, 4, 6][Math.floor(fractie * 3)] : 0;
      p.set(rgb[tinten[band + donker]], i);
    }
  }
  ctx.putImageData(beeld, 0, 0);
  varianten.set(tinten, vel);
  return vel;
}

// Het midden van de broek verschuift per pas. Van achteren steekt er
// onder het shirt soms maar één gele rij uit. Trek de taille daar op.
function kleurBroek(vel, { broekvlek, vak: [b, h] }) {
  const ctx = vel.getContext('2d');
  const beeld = ctx.getImageData(0, 0, vel.width, vel.height);
  const p = beeld.data;
  for (const [index, [x, y]] of Object.entries(broekvlek)) {
    const begin = (Math.floor(index * b / vel.width) * h + y) * vel.width + index * b % vel.width + x;
    if (Number(index) >= 8) {
      for (let dx = -3; dx <= 3; dx++) {
        const taille = 4 * (begin + dx - 2 * vel.width);
        p.set(rgb[11], taille);
        p.set(rgb[dx === -3 ? 9 : 8], taille + 4 * vel.width);
      }
    }
    for (const [dx, dy, tint] of [
      [0, -2, 3], [-1, -1, 3], [0, -1, 2], [1, -1, 3], [-2, 0, 3], [-1, 0, 1], [0, 0, 2], [1, 0, 1], [2, 0, 3],
      [-1, 1, 2], [0, 1, 1], [1, 1, 2], [2, 1, 3], [0, 2, 2],
    ]) {
      const i = 4 * (begin + dy * vel.width + dx);
      const k = palet.indexOf(p[i] * 65536 + p[i + 1] * 256 + p[i + 2]);
      if (k >= 8 && k <= 11) p.set(rgb[tint], i);
    }
  }
  ctx.putImageData(beeld, 0, 0);
}

function losVak(vel, index, sx, sy, b, h, doosje, tinten) {
  if (!losseVakken.has(vel)) losseVakken.set(vel, new Map());
  const vakken = losseVakken.get(vel);
  const sleutel = tinten ? index + ':' + tinten : index;
  if (vakken.has(sleutel)) return vakken.get(sleutel);
  const vak = document.createElement('canvas');
  vak.width = b;
  vak.height = h;
  const ctx = vak.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(vel, sx, sy, b, h, 0, 0, b, h);
  if (tinten) {
    // Alleen het doosje krijgt een nieuwe kleur. In de eetanimatie
    // hebben het hemd en de mond dezelfde roodtinten als het karton.
    const [x, y, w, hoogte] = doosje.uitsneden[index];
    const [donker, licht] = doosje.tinten.map(i => palet[i]);
    const beeld = ctx.getImageData(x, y, w, hoogte), p = beeld.data;
    for (let i = 0; i < p.length; i += 4) {
      const oud = (p[i] << 16) | (p[i + 1] << 8) | p[i + 2];
      if (oud !== donker && oud !== licht) continue;
      const kleur = palet[tinten[oud === donker ? 0 : 1]];
      p[i] = kleur >> 16;
      p[i + 1] = (kleur >> 8) & 255;
      p[i + 2] = kleur & 255;
    }
    ctx.putImageData(beeld, x, y);
  }
  vakken.set(sleutel, vak);
  return vak;
}

// Een vierkant aanzicht voor dezelfde trefferflits, saus en brokstukken
// als bij de groente. Laat de lege rand van het grote baassjabloon weg.
export function baasVak(naam, index) {
  const vel = plaatje(naam);
  if (!vel) return null;
  const { vak: [b, h], lijf = b } = ontwerp.baasvellen[naam];
  const x = index * b % vel.width + (b - lijf) / 2;
  const y = Math.floor(index * b / vel.width) * h + h - lijf;
  return losVak(vel, index, x, y, lijf, lijf);
}

export function sprite(ctx, naam, index, x, voet, breedte, tinten) {
  const vel = plaatje(naam);
  if (!vel) return false;
  const [b, h] = vellen[naam].vak;
  const w = Math.round(breedte ?? b), hoogte = Math.round(w * h / b);
  const sx = index * b % vel.width, sy = Math.floor(index * b / vel.width) * h;
  const links = Math.round(x - w / 2), boven = Math.round(voet - hoogte);
  const doosje = vellen[naam].doosje;
  const verf = doosje?.uitsneden[index] && tinten;
  if (bewegendeIconen.has(naam) || verf) {
    ctx.drawImage(losVak(vel, index, sx, sy, b, h, doosje, verf), links, boven, w, hoogte);
  } else ctx.drawImage(vel, sx, sy, b, h, links, boven, w, hoogte);
  return true;
}

// Maak de witte trefferflits één keer, met precies dezelfde omtrek.
export function flitsbeeld(beeld) {
  if (!wit.has(beeld)) {
    const vel = beeld.cloneNode();
    const ctx = vel.getContext('2d');
    ctx.drawImage(beeld, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(0, 0, vel.width, vel.height);
    wit.set(beeld, vel);
  }
  return wit.get(beeld);
}
