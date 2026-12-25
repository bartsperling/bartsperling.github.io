import { scherm } from '../data/instellingen.js';
import { perNummer } from '../data/itemregels.js';
import { waren, winkel } from '../data/economie.js';
import { presentatie as klok } from '../spelregels/presentatie.js';
import { bijBuit, bezwaar } from '../spelregels/economie.js';
import { ruilblad } from '../spelregels/items.js';
import { itemBeeld } from './items.js';
import { icoon, glinstering, schaduw } from './vondsten.js';
import { sprite } from './plaatjes.js';
import { schrijf } from './letters.js';

const inkt = '#191420', room = '#fff0cd', goud = '#ffcb47', groen = '#91f5b2', roze = '#ff94a0';
const midden = scherm.breedte / 2;
const effect = { geluk: '+1 GELUK', vol: 'ALLE HARTEN VOL', broccoli: 'BROCCOLI!  -0,5 HART' };
const grens = t => Math.max(0, Math.min(1, t));
function vak(ctx, x, y, b, h, kleur) {
  ctx.fillStyle = kleur;
  ctx.fillRect(x, y, b, h);
}

export function kaartje(p, vondst) {
  const { nr, soort, lading } = vondst;
  if (nr) {
    const i = perNummer.get(nr);
    const oud = i.gebruik && p.actief;
    const kort = nr === 3 && p.wapen === 'spatel' ? 'GEEFT DE SPATEL EXTRA BEREIK' : i.kort;
    return { naam: i.naam.toUpperCase(), kort, oud, lading: i.lading ? (lading ?? i.lading) + '/' + i.lading : '',
      teken: (ctx, x, y, b) => itemBeeld(ctx, nr, x, y, b) };
  }
  const i = waren[soort];
  const oud = p[i.vak] && (i.vak !== 'sieraad' || p.sieraad !== soort) && { soort: p[i.vak] };
  const doos = p.meals?.[i.meal];
  const kort = doos ? (doos.bekend ? effect[doos.effect] : 'Q / RT  PROBEER HET MAAR')
    : i.onbeperkt ? 'ONBEPERKT OP DEZE VERDIEPING' : i.uitleg ?? winkel.uitleg[soort];
  return { naam: i.naam, kort, oud, teken: (ctx, x, y, b) => icoon(ctx, soort, x, y, b) };
}

function strook(ctx, x, y, b, h, rand) {
  vak(ctx, x - b / 2 + 3, y + 3, b - 6, h, '#100b1a');
  vak(ctx, x - b / 2 + 3, y, b - 6, h, rand);
  vak(ctx, x - b / 2, y + 3, b, h - 6, rand);
  vak(ctx, x - b / 2 + 2, y + 3, b - 4, h - 6, inkt);
}

const ruilStand = new WeakMap();

// Beide kaarten veren naar elkaar toe. Na de landing blijft de tekst stil.
function ruilkaart(ctx, item, kant, compact, t, open) {
  const nieuw = kant > 0;
  const kleur = nieuw ? goud : groen;
  const h = compact ? 56 : 74;
  const boven = compact ? 36 : 51;
  const veer = (1 - open) ** 2 * (1 - 2.8 * open);
  const x = kant * (123 + Math.round(veer * (compact ? 8 : 38)));
  ctx.save();
  ctx.translate(x, Math.round(veer * (compact ? 5 : 12)));
  strook(ctx, 0, 0, 228, h, kleur);
  vak(ctx, -111, 3, 222, boven - 4, nieuw ? '#40212b' : '#1a3135');
  vak(ctx, -106, boven, 212, 1, kleur + '66');
  const label = (nieuw ? 'NIEUW' : 'NU') + (item.lading ? '  ' + item.lading : '');
  const breedte = label.length * 6 + 14;
  vak(ctx, 22 - breedte / 2, 3, breedte, 12, kleur);
  schrijf(ctx, label, 22, 5, 1, inkt);
  const maat = item.naam.length <= 13 ? 2 : 1;
  schrijf(ctx, item.naam, 22, (compact ? 18 : 25) + (2 - maat) * 3, maat, room);
  schrijf(ctx, item.kort, 0, boven + (compact ? 6 : 7), 1, room);

  const golf = Math.sin(t / 12) * kant;
  const b = Math.round((compact ? 30 : 43) * (1 - 0.6 * veer));
  ctx.save();
  ctx.translate(-82, Math.round(boven / 2 + golf * 2));
  ctx.rotate(golf * 0.08 - kant * veer * 0.4);
  item.teken(ctx, 0, Math.round(b / 2), b);
  ctx.restore();
  glinstering(ctx, -63, 13, (t + (nieuw ? 0 : 32)) % 64 / 64, compact ? 10 : 15);
  const glans = (t + (nieuw ? 0 : 22)) % 96;
  if (glans < 40) vak(ctx, kant * (99 - 5 * glans) - 8, 0, 16, 2, room);
  ctx.restore();
}

export function vergelijk(ctx, spel, nieuw, x, y, open, toonKnop = false) {
  const compact = Boolean(spel.snackkaart);
  const t = spel.minderBeweging ? 0 : spel.lichtTijd;
  if (spel.minderBeweging) open = 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha *= grens(open * 2);
  ruilkaart(ctx, kaartje(spel.speler, nieuw.oud), -1, compact, t, open);
  ruilkaart(ctx, nieuw, 1, compact, t, open);
  const cy = compact ? 21 : 29;
  const pas = Math.round(Math.sin(t / 7) * 2);
  strook(ctx, 0, cy - 15, 34, 30, room);
  schrijf(ctx, '→', pas, cy - 12, 2, goud);
  schrijf(ctx, '←', -pas, cy - 2, 2, groen);
  if (toonKnop) {
    strook(ctx, 0, 78, 114, 19, goud);
    vak(ctx, -50, 81, 42, 13, room);
    schrijf(ctx, 'E / RB', -29, 84, 1, inkt);
    schrijf(ctx, 'RUILEN', 23, 84, 1, goud);
  }
  ctx.restore();
}

export function tekenRuil(ctx, spel) {
  const p = spel.speler;
  const buit = bijBuit(spel);
  const vondst = buit && !bezwaar(p, buit) ? buit : ruilblad(spel);
  const nieuw = vondst && kaartje(p, vondst);
  const t = spel.lichtTijd;
  let stand = ruilStand.get(spel);
  if (nieuw?.oud && stand?.vondst !== vondst) {
    // Zet de plek vast, ook wanneer de speler over de middellijn stapt.
    const onder = p.y - (spel.camera?.y ?? 0) > scherm.hoogte / 2;
    stand = { vondst, nieuw, y: onder ? 42 : scherm.hoogte - 135, open: 0, tijd: t - 1 };
    ruilStand.set(spel, stand);
  }
  if (!stand) return;
  const dt = t - stand.tijd;
  stand.tijd = t;
  if (nieuw?.oud) {
    stand.nieuw = nieuw;
    stand.open = grens(stand.open + dt / klok.ruilIn);
  } else {
    stand.open = grens(stand.open - dt / klok.ruilUit);
    if (!stand.open || spel.minderBeweging) return ruilStand.delete(spel);
  }
  vergelijk(ctx, spel, stand.nieuw, midden, stand.y, stand.open, Boolean(nieuw?.oud));
}

function stralen(ctx, t, kleur) {
  ctx.save();
  ctx.rotate(t * 0.006);
  for (let i = 0; i < 16; i++) {
    ctx.rotate(Math.PI / 8);
    const l = i % 2 ? 62 : 83;
    vak(ctx, -3, -l, 6, l - 26, kleur + '28');
    vak(ctx, -1, -l - 4, 2, 9, kleur + 'a0');
  }
  ctx.restore();
}

function vondst(ctx, spel, p, t) {
  const item = kaartje(spel.speler, p);
  const inveer = grens(t / klok.overgang);
  const op = spel.minderBeweging ? 1 : 1 + (inveer - 1) ** 2 * (3.4 * (inveer - 1) + 2.4);
  const tijd = spel.minderBeweging ? 0 : t;
  ctx.translate(0, -37);
  stralen(ctx, tijd, goud);
  ctx.save();
  ctx.translate(0, Math.round(3 * Math.sin(tijd / 10)));
  ctx.rotate(spel.minderBeweging ? 0 : (inveer - 1) * 0.45 + Math.sin(t / 12) * 0.055);
  item.teken(ctx, 0, 40 * op, Math.max(1, 80 * op));
  ctx.restore();
  for (let i = 0; i < 5; i++) {
    const hoek = i * 2.51;
    glinstering(ctx, Math.round(58 * Math.cos(hoek)), Math.round(43 * Math.sin(hoek)), (tijd + i * 19) % 46 / 46, 22);
  }
  const b = Math.max(238, item.naam.length * 12 + 34, item.kort.length * 6 + 34);
  strook(ctx, 0, 54, b, 57, goud);
  schrijf(ctx, item.naam, 0, 65, 2, goud);
  schrijf(ctx, item.kort, 0, 91, 1, room);
}

function maaltijd(ctx, p, t, rustig) {
  const goed = p.maaltijd !== 'broccoli';
  const kleur = goed ? groen : roze;
  const reactie = t - klok.oordeel;
  const vakje = reactie < 0 ? [0,1,2,3,4,5,6,4,5,6,4,5,6,7][Math.floor(t * 14 / klok.oordeel)]
    : (goed ? 8 : 12) + Math.min(3, Math.floor(reactie / 8));
  if (reactie >= 0) stralen(ctx, rustig ? 0 : t, kleur);
  schaduw(ctx, 0, 62, 43);
  const hap = klok.hap.find(h => t >= h && t < h + 8);
  const op = rustig ? 0 : hap ? 3 * Math.sin((t - hap) * Math.PI / 8)
    : reactie >= 0 && goed ? 9 * Math.sin(grens(reactie / 15) * Math.PI) : 0;
  if (!sprite(ctx, 'maaltijd', vakje, 0, 62 - op, 128, waren[p.soort]?.tinten)) {
    vak(ctx, -22, -9, 44, 64, kleur);
    schrijf(ctx, 'F', 0, 11, 3, inkt);
  }
  if (reactie < 0) return;
  const zin = goed ? 'LEKKEL!' : 'NIET ZO LEKKER!';
  const b = zin.length * 12 + 34;
  const y = -113 + (rustig ? 0 : Math.round(7 * (1 - grens(reactie / 6)) ** 2));
  vak(ctx, -b / 2 - 3, y + 3, b + 6, 32, inkt);
  vak(ctx, -b / 2, y, b, 38, inkt);
  vak(ctx, -b / 2, y + 5, b, 28, room);
  vak(ctx, -b / 2 + 3, y + 3, b - 6, 32, room);
  for (let k = 0; k < 4; k++) vak(ctx, 9 + k * 2, y + 35 + k * 2, 14 - 3 * k, 2, room);
  schrijf(ctx, zin, 0, y + 12, 2, inkt);
  strook(ctx, 0, 77, 284, 37, kleur);
  schrijf(ctx, p.beschermd ? 'SCHADE GEBLOKKEERD' : effect[p.maaltijd], 0, 88, 2, kleur);
}

export function tekenPresentatie(ctx, spel) {
  ruilStand.delete(spel);
  const p = spel.presentatie, t = p.tijd;
  const uit = grens((t - klok.duur + klok.overgang) / klok.overgang);
  ctx.save();
  ctx.globalAlpha = Math.min(1, (t + 1) / 6) * (1 - uit * uit);
  vak(ctx, 0, 0, scherm.breedte, scherm.hoogte, p.maaltijd ? '#100b1ac4' : '#100b1a86');
  const weg = spel.minderBeweging ? 0 : uit ** 3;
  ctx.translate(midden + Math.round(weg * midden), scherm.hoogte / 2 + Math.round(weg * 65));
  if (p.maaltijd) maaltijd(ctx, p, t, spel.minderBeweging);
  else vondst(ctx, spel, p, t);
  ctx.restore();
}
