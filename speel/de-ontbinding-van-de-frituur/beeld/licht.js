import { licht, tegel, vloer } from '../data/instellingen.js';
import { doorgang } from '../data/verdiepingen.js';
import { plaatje } from './plaatjes.js';
import { buitenlijst, vloerPad } from './kamer.js';
import { buitenTrap } from './trap.js';
import { lampstand, tekenLamp, vlamstand } from './lantaarns.js';

const rand = tegel - buitenlijst;
const links = vloer.x - rand, boven = vloer.y - rand;
const breedte = vloer.breedte + 2 * rand, hoogte = vloer.hoogte + 2 * rand;
const normaal = { links, boven, breedte, hoogte };
const kamers = new WeakMap();

// Projecteer de kast op verschillende hoogtes vanaf de lamp. Dicht bij
// de voet is de schaduw smal en scherp. Verder weg waaieren de stralen
// uit en neemt de dekking af. Overlap maakt één schaduw, ook in een bocht.
function projecties(lamp, kasten) {
  const lagen = [];
  for (const kast of kasten) {
    if (Math.hypot(kast.x - lamp.x, kast.y - lamp.y) > lamp.bereik + tegel) continue;
    for (let n = 0; n < licht.schaduwLagen; n++) {
      const t = n / licht.schaduwLagen;
      const schaal = 1 + t * licht.kastHoogte / (lamp.h - licht.kastHoogte);
      const zacht = 1.5 + t * licht.halfschaduw;
      lagen.push({
        x: lamp.x + (kast.x - lamp.x) * schaal,
        y: lamp.y + (kast.y - lamp.y + 1) * schaal,
        half: (tegel / 2 - 2) * schaal, zacht, sterkte: 0.94 * (1 - t * t),
      });
    }
  }
  return lagen;
}

function val(x, y, lamp) {
  const dx = lamp.x - x, dy = lamp.y - y;
  return Math.max(0, 1 - (dx * dx + dy * dy) / lamp.bereik ** 2) ** 2;
}

export function schaduwveld(lamp, kasten, { links, boven, breedte, hoogte } = normaal) {
  const veld = new Float32Array(breedte * hoogte);
  for (const p of projecties(lamp, kasten)) {
    const straal = p.half + p.zacht;
    const x0 = Math.max(links, Math.floor(p.x - straal)), x1 = Math.min(links + breedte, p.x + straal);
    const y0 = Math.max(boven, Math.floor(p.y - straal)), y1 = Math.min(boven + hoogte, p.y + straal);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const dx = Math.abs(x - p.x), dy = Math.abs(y - p.y);
      const d = Math.max(dx, dy, (dx + dy) * 0.56);
      const f = Math.max(0, Math.min(1, (straal - d) / (2 * p.zacht)));
      const i = (y - boven) * breedte + x - links;
      veld[i] = Math.max(veld[i], p.sterkte * f * f * (3 - 2 * f));
    }
  }
  return veld;
}

function laag(b = breedte, h = hoogte) {
  const vel = document.createElement('canvas');
  vel.width = b;
  vel.height = h;
  const ctx = vel.getContext('2d');
  return { vel, ctx, pixels: ctx.createImageData(b, h) };
}

function lichtbron(lamp, kasten, b, h) {
  // Een lamp bewaart alleen de pixels binnen bereik, ook in een zigzag.
  const r = lamp.bereik;
  const x = Math.max(0, lamp.x - r - links), y = Math.max(0, lamp.y - r - boven);
  const breedte = Math.min(b, lamp.x + r - links) - x;
  const hoogte = Math.min(h, lamp.y + r - boven) - y;
  const schaduw = schaduwveld(lamp, kasten, { links: links + x, boven: boven + y, breedte, hoogte });
  const lichtval = new Float32Array(breedte * hoogte);
  const gloed = laag(breedte, hoogte);
  const kleur = lamp.gloed ?? licht.gloed;
  const slag = schaduw.some(s => s > 0) ? laag(breedte, hoogte) : null;
  for (let i = 0; i < lichtval.length; i++) {
    const px = x + i % breedte, py = y + Math.floor(i / breedte);
    const f = val(links + px, boven + py, lamp);
    lichtval[i] = f;
    if (slag && schaduw[i]) {
      for (let k = 0; k < 3; k++) slag.pixels.data[4 * i + k] = licht.slagschaduw[k];
      slag.pixels.data[4 * i + 3] = 255 * f * schaduw[i];
    }
    for (let k = 0; k < 3; k++) gloed.pixels.data[4 * i + k] = f * kleur[k];
    gloed.pixels.data[4 * i + 3] = 255;
  }
  gloed.ctx.putImageData(gloed.pixels, 0, 0);
  if (slag) slag.ctx.putImageData(slag.pixels, 0, 0);
  return { lamp, lichtval, gloed: gloed.vel, slag: slag?.vel, x, y };
}

function vlamlicht() {
  const r = licht.vlam;
  const kern = laag(2 * r, 2 * r);
  let i = 0;
  for (let y = -r; y < r; y++) for (let x = -r; x < r; x++) {
    const f = Math.max(0, 1 - (x * x + y * y) / (r * r)) ** 3;
    for (let k = 0; k < 3; k++) kern.pixels.data[i++] = f * licht.kern[k];
    kern.pixels.data[i++] = 255;
  }
  kern.ctx.putImageData(kern.pixels, 0, 0);
  return kern.vel;
}

function maakLicht(lampen, obstakels, gebied = vloer) {
  const b = gebied.breedte + 2 * rand, h = gebied.hoogte + 2 * rand;
  const kasten = obstakels.filter(o => o.blokkeertSchot);
  const bronnen = lampen.map(lamp => lichtbron(lamp, kasten, b, h));
  const zijde = Math.ceil(licht.vlam * (1 + licht.gloedRondGlas)) * 2;
  return { lampen, bronnen, nacht: laag(b, h), kern: vlamlicht(), schijn: laag(zijde, zijde) };
}

// Herbereken de koele schaduwlaag alleen bij binnenkomst en na het
// doven van een lamp. De overgebleven lichtbronnen vullen elkaar aan.
function schemer(kamer, auto, buit = []) {
  const { nacht, bronnen } = kamer;
  const aan = bronnen.filter(b => !b.lamp.uit);
  const plekken = buit.map(b => b.x + ',' + b.y).join('|');
  if (kamer.aantal === aan.length && kamer.plekken === plekken && kamer.auto === auto) return;
  kamer.aantal = aan.length;
  kamer.plekken = plekken;
  kamer.auto = auto;
  const som = new Float32Array(nacht.vel.width * nacht.vel.height);
  for (const { x, y, gloed, lichtval } of aan) {
    for (let rij = 0; rij < gloed.height; rij++) {
      const start = (y + rij) * nacht.vel.width + x;
      for (let j = 0; j < gloed.width; j++) som[start + j] += lichtval[rij * gloed.width + j];
    }
  }
  // Licht de vondst plaatselijk uit, ook midden tussen gedoofde lampen.
  for (const b of buit) {
    const cx = Math.round(b.x - links), cy = Math.round(b.y - boven) - 7;
    for (let y = -tegel; y <= tegel; y++) for (let x = -tegel; x <= tegel; x++) {
      const r = (x*x + y*y) / (tegel * tegel);
      if (r < 1) som[(cy + y) * nacht.vel.width + cx + x] += 0.94 * (1 - r) ** 2;
    }
  }
  // Houd de geparkeerde auto herkenbaar, ook met gedoofde lampen.
  if (auto) {
    const { x, y } = auto;
    const r = doorgang.auto.lengte;
    for (let i = 0; i < som.length; i++) {
      const dx = i % nacht.vel.width + links - x;
      const dy = Math.floor(i / nacht.vel.width) + boven - y;
      som[i] += 0.91 * Math.max(0, 1 - (dx * dx + dy * dy) / (r * r));
    }
  }
  for (let i = 0; i < som.length; i++) {
    for (let k = 0; k < 3; k++) {
      const basis = licht.schemer[k];
      nacht.pixels.data[4 * i + k] = basis + (255 - basis) * Math.min(1, som[i]);
    }
    nacht.pixels.data[4 * i + 3] = 255;
  }
  nacht.ctx.putImageData(nacht.pixels, 0, 0);
}

export function tekenLampen(ctx, spel, bewegen) {
  const { lampen, lichtTijd = 0 } = spel;
  if (spel.lamplicht === false || !lampen?.length || !plaatje('lantaarn')) return;
  for (const lamp of lampen) {
    tekenLamp(ctx, lamp, lampstand(lamp, lichtTijd, bewegen), vlamstand(lamp, lichtTijd, bewegen));
  }
}

// Laat de kleine lichtkring op de tegels vallen. Het metalen frame
// ontvangt nog het kamerlicht, maar houdt zijn donkere omtrek.
function lichtkring(ctx, kamer, lamp, stand, vlam) {
  const { vel, ctx: masker } = kamer.schijn;
  const r = licht.vlam * (1 + vlam.kern - licht.sterkte);
  const x = Math.round(stand.x) - vel.width / 2, y = Math.round(stand.y) - vel.height / 2;
  masker.save();
  masker.clearRect(0, 0, vel.width, vel.height);
  masker.translate(-x, -y);
  masker.drawImage(kamer.kern, stand.x - r, stand.y - r, 2 * r, 2 * r);
  masker.globalCompositeOperation = 'destination-out';
  masker.imageSmoothingEnabled = false;
  masker.globalAlpha = 0.85;
  tekenLamp(masker, lamp, stand, null);
  masker.restore();
  ctx.globalAlpha = vlam.kern;
  ctx.drawImage(vel, x, y);
}

function kamerlicht(spel) {
  const { lampen } = spel;
  if (spel.lamplicht === false || !lampen?.length || !plaatje('lantaarn')) return;
  const obstakels = spel.inrichting ?? spel.obstakels;
  if (kamers.get(obstakels)?.lampen !== lampen) kamers.set(obstakels, maakLicht(lampen, obstakels, spel.gebied));
  return kamers.get(obstakels);
}

// De projectie hoort op de vloer. De voorwerpen en lopers komen erna,
// zodat ook een bewegende vijand alleen achter het meubel zelf verdwijnt.
export function tekenSlagschaduw(ctx, spel) {
  const kamer = kamerlicht(spel);
  if (!kamer) return;
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  for (const { lamp, slag, x, y } of kamer.bronnen) {
    if (slag && !lamp.uit) ctx.drawImage(slag, links + x, boven + y);
  }
  ctx.restore();
}

// Het zachte kamerlicht valt wel over alle figuren en meubels.
export function verlicht(ctx, spel, bewegen) {
  const kamer = kamerlicht(spel);
  if (!kamer) return;
  const { lichtTijd = 0 } = spel;
  schemer(kamer, spel.auto, spel.buit);
  ctx.save();
  vloerPad(ctx, spel.gebied, rand);
  if (spel.trap) buitenTrap(ctx, spel);
  ctx.imageSmoothingEnabled = false;
  ctx.globalCompositeOperation = 'multiply';
  if (spel.soort === 'geheim' || spel.soort === 'supergeheim') ctx.globalAlpha = 0.65;
  ctx.drawImage(kamer.nacht.vel, links, boven);
  for (const { lamp, gloed, x, y } of kamer.bronnen) {
    if (lamp.uit) continue;
    const stand = lampstand(lamp, lichtTijd, bewegen);
    const vlam = vlamstand(lamp, lichtTijd, bewegen);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = vlam.licht;
    ctx.drawImage(gloed, links + x, boven + y);
    lichtkring(ctx, kamer, lamp, stand, vlam);
  }
  ctx.restore();
}
