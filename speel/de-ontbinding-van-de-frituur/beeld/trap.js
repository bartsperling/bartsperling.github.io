import { scherm, tegel, vloer } from '../data/instellingen.js';
import { trap } from '../data/verdiepingen.js';
import { trapPlek } from '../spelregels/vormen.js';

const rand = '#1a1014', staal = '#1f3a4d', glans = '#3b7a8c';
const messing = '#b98a58', licht = '#e0bd86';

function balk(ctx, x, y, b, h, kleur) {
  ctx.fillStyle = kleur;
  ctx.fillRect(x, y, b, h);
}

export function klimhoogte(spel, figuur = spel.speler) {
  const { langs } = trapPlek(spel.trap, figuur);
  const t = Math.max(0, Math.min(1, langs / trap.lengte));
  return t * t * (3 - 2 * t);
}

// De hoogte van de voeten bepaalt de zichtbaarheid van de hele figuur.
// Zo kan het hoofd van een prei niet eerder door het trapgat steken.
export function zichtOpVijand(spel, v) {
  if (!spel.trap) return 1;
  return 1 - Math.max(0, klimhoogte(spel, v) - klimhoogte(spel));
}

// Dezelfde omtrek voor de treden, de lichtval en de verdwijnende etage.
// Zo blijft er naast smalle treden nooit een stukje van de verre muur staan.
function treden(mix) {
  const aantal = 9;
  const randVan = i => {
    const t = i / aantal;
    return Math.round(trap.lengte * (t + (1 - 2 * mix) * 0.53 * t * (1 - t)));
  };
  return Array.from({ length: aantal }, (_, i) => {
    const d = randVan(i), hoogte = randVan(i + 1) - d;
    const ver = Math.abs((d + hoogte / 2) / trap.lengte - mix);
    return { i, hoogte, ver, top: -d - hoogte, w: trap.breedte / 2 - Math.round(13 * ver) };
  });
}

// Twee tegenoverliggende deuropeningen met een open trap ertussen.
// Dezelfde trap blijft vanuit beide kamers zichtbaar, ook bij omkeren.
export function tekenTrap(ctx, spel) {
  if (!spel.trap) return;
  const { voet, x, y } = spel.trap;
  const b = trap.breedte / 2, h = trap.lengte;
  const mix = klimhoogte(spel);
  ctx.save();
  ctx.translate(voet.x, voet.y);
  ctx.rotate(Math.atan2(x, -y));
  // Van onder zie je de donkere stootborden. Vanaf de overloop kijk
  // je juist op de brede treden die steeds kleiner worden in het gat.
  const omtrek = new Path2D();
  for (const { i, hoogte, ver, top, w } of treden(mix)) {
    // Laat de tegelwand tot tegen het staal doorlopen. Alleen de ruimte
    // tussen de stijlen is een opening, ook waar het perspectief versmalt.
    omtrek.rect(-w - 9, top, 2 * w + 18, hoogte);
    balk(ctx, -w, top, 2 * w, hoogte, rand);
    const vlak = Math.max(2, Math.round(hoogte * (0.44 + 0.35 * mix)));
    balk(ctx, -w, top, 2 * w, hoogte - 1, '#3b2327');
    balk(ctx, -w, top, 2 * w, vlak, '#8a5a3a');
    balk(ctx, -w, top + 1, 2 * w, vlak - 1, messing);
    balk(ctx, -w, top + vlak, 2 * w, 1, licht);
    balk(ctx, -w + (i * 13 % 25), top + 1, 8, 1, '#8a5a3a');
    for (const kant of [-1, 1]) {
      balk(ctx, kant * (w - 4) - 3, top, 6, hoogte, '#1a101480');
      balk(ctx, kant * (w + 4) - 5, top, 10, hoogte, rand);
      balk(ctx, kant * (w + 4) - 4, top, 8, hoogte, staal);
      balk(ctx, kant * (w + 1) - 1, top, 2, hoogte, glans);
      balk(ctx, kant * (w + 5), top, 1, hoogte, messing);
      balk(ctx, kant * (w + 8) - 1, top, 2, hoogte, glans);
      if (i % 3 === 1) balk(ctx, kant * (w + 4) - 1, top + 1, 2, 2, licht);
    }
    ctx.globalAlpha = Math.min(1, ver ** 1.4 * 1.65);
    balk(ctx, -w - 9, top, 2 * w + 18, hoogte, '#100b1a');
    ctx.globalAlpha = 1;
  }
  // De dorpel eindigt binnen de stijlen, ook bij een zijtrap.
  ctx.globalAlpha = mix;
  balk(ctx, -b, -h - 3, b * 2, 6, rand);
  balk(ctx, -b, -h - 3, b * 2, 3, messing);
  balk(ctx, -b, -h - 3, b * 2, 1, licht);
  for (const kant of [-1, 1]) for (const zijde of [0, -h]) {
    ctx.globalAlpha = zijde ? mix : 1 - mix;
    const cx = kant * (b + (zijde ? 1 : 5));
    balk(ctx, cx - 7, zijde - 5, 14, 11, rand);
    balk(ctx, cx - 6, zijde - 4, 12, 8, staal);
    balk(ctx, cx - 6, zijde - 4, 12, 2, glans);
    balk(ctx, cx - 3, zijde - 2, 6, 5, rand);
    balk(ctx, cx - 2, zijde - 1, 4, 3, '#ffd23f');
    balk(ctx, cx - 1, zijde - 1, 2, 2, '#fffaf0');
  }
  ctx.globalAlpha = 1;
  for (const kant of [-1, 1]) for (let i = 0; i < 4; i++) {
    const py = spel.boven ? -h + 15 - i : -16 + i;
    balk(ctx, kant * 2 * i - 2, py - 1, 5, 4, rand);
    balk(ctx, kant * 2 * i - 1, py, 3, 2, '#ffd23f');
  }
  // Laat de laatste treden naar de lege ruimte verlopen. Ook de randen
  // verdwijnen, anders blijft er een harde rechthoek boven de muur staan.
  ctx.clip(omtrek);
  for (const kant of [0, 1]) {
    const dekking = 1 - Math.min(1, Math.abs(kant - mix) * 2);
    if (!dekking) continue;
    const waas = ctx.createLinearGradient(0, -h * kant, 0, -h * (1 - kant));
    waas.addColorStop(0.1, '#100b1a00');
    waas.addColorStop(0.43, '#100b1abb');
    waas.addColorStop(0.65, '#191420f5');
    waas.addColorStop(0.82, '#191420');
    ctx.globalAlpha = dekking;
    balk(ctx, -b - 9, -h, 2 * b + 18, h, waas);
  }
  ctx.restore();
}

// Het trapgat krijgt eigen schaduw, ook als er vlakbij een lamp hangt.
export function buitenTrap(ctx, spel) {
  const { trap: t, gebied } = spel;
  ctx.beginPath();
  ctx.rect(vloer.x - tegel, vloer.y - tegel, gebied.breedte + 2 * tegel, gebied.hoogte + 2 * tegel);
  ctx.save();
  ctx.translate(t.voet.x, t.voet.y);
  ctx.rotate(Math.atan2(t.x, -t.y));
  for (const { w, top, hoogte } of treden(klimhoogte(spel))) ctx.rect(-w - 9, top, 2 * w + 18, hoogte);
  ctx.restore();
  ctx.clip('evenodd');
}

export function etagelicht(ctx, spel) {
  const mix = klimhoogte(spel);
  ctx.save();
  buitenTrap(ctx, spel);
  ctx.fillStyle = '#191420';
  // Eén pad per etage voorkomt dubbele schaduw tussen aangrenzende vakken.
  for (const boven of [false, true]) {
    ctx.globalAlpha = boven ? 1 - mix : trap.dimmen * mix;
    if (!ctx.globalAlpha) continue;
    ctx.beginPath();
    for (const deel of spel.gebied.delen) {
      if (!!deel.boven !== boven) continue;
      ctx.rect(deel.x - tegel, deel.y - tegel, vloer.breedte + 2 * tegel, vloer.hoogte + 2 * tegel);
    }
    ctx.fill();
  }
  ctx.restore();
}

// Schaal de volle benedenkamer tot aan de buitenlijst, met de opening
// als anker. De onderste treden en iedereen erop liggen in ditzelfde vlak.
export function perspectief(ctx, beeld, spel, mix) {
  const { voet, x, y } = spel.trap;
  const px = voet.x - Math.round(spel.camera.x), py = voet.y - Math.round(spel.camera.y);
  const ax = px + x * tegel, ay = py + y * tegel;
  const b = scherm.breedte, h = scherm.hoogte;
  ctx.save();
  ctx.beginPath();
  if (x) ctx.rect(x < 0 ? ax : 0, 0, x < 0 ? b - ax : ax, h);
  else ctx.rect(0, y < 0 ? ay : 0, b, y < 0 ? h - ay : ay);
  ctx.clip();
  ctx.fillStyle = '#191420';
  ctx.fillRect(0, 0, b, h);
  ctx.translate(ax, ay);
  const schaal = 1 - trap.diepte * mix;
  ctx.scale(schaal, schaal);
  if (!spel.minderBeweging && mix > 0.1) ctx.filter = 'blur(' + (trap.onscherp * mix).toFixed(2) + 'px)';
  ctx.drawImage(beeld, -ax, -ay);
  ctx.restore();
}
