import { held, koelkast, scherm } from '../data/instellingen.js';
import { doorgang, soortenKamer } from '../data/verdiepingen.js';
import { tekst } from '../data/teksten.js';
import { bewaakt, bijSlot, bijTrap, deurStand } from '../spelregels/run.js';
import { aanwijzing } from './economie.js';
import { pictogram, tekenDeur } from './deur.js';
import { voorKoelkast } from '../spelregels/koelkast.js';
import { deelOp } from '../spelregels/vormen.js';
import { minimap, verbinding } from '../spelregels/verdieping.js';
import { schrijf } from './letters.js';
import { tekenBalk } from './bazen.js';

const inkt = '#191420', diep = '#100e19', room = '#fff0cd', goud = '#ffcb47';
const licht = '#d4c3b9', donker = '#56485f', rood = '#ff694e';
const midden = scherm.breedte / 2;

function vak(ctx, x, y, b, h, kleur) {
  ctx.fillStyle = kleur;
  ctx.fillRect(x, y, b, h);
}

// Hetzelfde teken en kleur bij een bijzondere deur en op de kaart.
export function tekenDeuren(ctx, spel, wissel) {
  for (const deur of spel.deuren) {
    const loopt = wissel?.soort === 'doorlopen' && wissel.tijd < doorgang.lopen &&
      deur.id === wissel.deur.id;
    const tijd = spel.ontsluiten?.id === deur.id ? spel.ontsluiten.tijd : null;
    const stand = tijd !== null ? Math.min(1, (doorgang.sleutel + doorgang.optrekken - tijd) / doorgang.optrekken) ** 2 :
      deur.geforceerd ? 0 : deur.slot ? 1 : deurStand(spel, wissel);
    tekenDeur(ctx, deur, stand, loopt);
  }
}

export function tekenKaart(ctx, run) {
  const kaart = minimap(run);
  const perCel = new Map(kaart.map(k => [k.cel, k]));
  schrijf(ctx, run.spel.boven ? tekst.boven : tekst.beneden, 40, 76, 1, room);
  // Laat hoge kaarten meegroeien tot zestien rijen. Zeven pixels per
  // kamer blijven vrij voor de pictogrammen, ook op de diepste vloer.
  const rijen = kaart.map(k => Math.floor(k.cel / 10));
  const hoogte = Math.min(128, Math.max(88, 8 * (Math.max(...rijen) - Math.min(...rijen) + 1)));
  vak(ctx, 3, 89, 74, hoogte + 2, diep);
  // Gebruik de ruimte rond de start. Schuif de kaart pas opzij als een
  // nieuwe tak anders buiten de rand zou vallen.
  function as(waarden, start, grootte) {
    const laag = Math.min(...waarden), hoog = Math.max(...waarden);
    const stap = Math.min(16, Math.floor(grootte / (hoog - laag + 1)));
    const begin = Math.max(-laag * stap, Math.min(grootte - (hoog + 1) * stap,
      Math.round(grootte / 2 - (start + 0.5) * stap)));
    return { stap, begin };
  }
  const start = run.spel.boven ? run.spel.trap.boven.delen[0].cel : run.verdieping.start;
  const xs = as(kaart.map(k => k.cel % 10), start % 10, 72);
  const ys = as(rijen, Math.floor(start / 10), hoogte);
  const b = xs.stap - (xs.stap > 10 ? 3 : 1), h = ys.stap - (ys.stap > 11 ? 3 : 1);
  for (const { cel, groep, soort, actief, bezocht, vijand } of kaart) {
    const x = 4 + xs.begin + cel % 10 * xs.stap + Math.floor((xs.stap - b) / 2);
    const y = 90 + ys.begin + Math.floor(cel / 10) * ys.stap + Math.floor((ys.stap - h) / 2);
    const cx = x + Math.floor(b / 2), cy = y + Math.floor(h / 2);
    const { icoon, kleur } = soortenKamer[soort];
    const rechts = perCel.get(cel + 1), onder = perCel.get(cel + 10);
    const verbonden = buur => buur && (!(soortenKamer[buur.soort].verborgen || soortenKamer[soort].verborgen)
      || run.verdieping.open.has(verbinding(cel, buur.cel)));
    const tint = bezocht ? licht : donker;
    if (rechts?.groep === groep) vak(ctx, x + b, y, xs.stap - b, h, tint);
    else if (verbonden(rechts)) vak(ctx, x + b, cy - 1, xs.stap - b, 3, donker);
    if (onder?.groep === groep) vak(ctx, x, y + h, b, ys.stap - h, tint);
    else if (verbonden(onder)) vak(ctx, cx - 1, y + h, 3, ys.stap - h, donker);
    vak(ctx, x, y, b, h, actief ? goud : bezocht ? licht : donker);
    if (vijand) {
      vak(ctx, cx - 2, cy - 2, 5, 5, '#3b2327');
      vak(ctx, cx - 1, cy - 1, 3, 3, rood);
    }
    if (icoon) {
      if (!actief) vak(ctx, x, y + h - 1, b, 1, kleur);
      pictogram(ctx, icoon, cx, cy, bezocht ? inkt : kleur);
    }
  }
  let y = 94 + hoogte;
  const regel = Math.min(11, Math.floor((310 - y - 2) / 10));
  for (const [kleur, naam] of [[goud, tekst.hier], [licht, tekst.bezocht], [donker, tekst.nieuw]]) {
    vak(ctx, 8, y, 7, 7, kleur);
    schrijf(ctx, naam, 21 + naam.length * 3, y, 1, room);
    y += regel;
  }
  y += 2;
  const speciaal = ['start', 'winkel', 'kennel', 'schat', 'baas', 'auto', 'geheim', 'supergeheim'];
  for (const soort of speciaal) {
    if (!kaart.some(k => k.soort === soort)) continue;
    const { kleur, naam, icoon } = soortenKamer[soort];
    pictogram(ctx, icoon, 6, y + 3, kleur);
    const kort = soort === 'geheim' ? 'GEHEIM' : naam;
    schrijf(ctx, kort, 12 + kort.length * 3, y, 1, kleur);
    y += regel;
  }
}

export function tekenKop(ctx, run) {
  const { spel, verdieping } = run;
  if (!run.overgang && spel.baas?.levens) return tekenBalk(ctx, spel.baas);
  const { naam, diepte } = verdieping;
  const slot = bijSlot(spel);
  const kast = voorKoelkast(spel);
  const hint = aanwijzing(spel);
  let melding;
  if (spel.ontsluiten) melding = 'DEUR OPEN';
  else if (slot && !bewaakt(spel)) {
    const open = spel.speler.sleutels || spel.speler.gratis.sleutels;
    const prijs = spel.speler.gratis.sleutels ? 'HOOFDSLEUTEL' : '1 SLEUTEL';
    melding = soortenKamer[slot.soort].naam + ' - ' + (open ? 'LOOP DOOR - ' + prijs : tekst.slot);
  } else if (hint) melding = hint;
  else if (kast && !kast.stand) melding = tekst.kijk;
  else if (kast && kast.stand >= koelkast.opendraaien) {
    if (kast.hart && spel.speler.harten >= (spel.speler.maxHarten ?? held.harten)) melding = tekst.vol;
    else melding = kast.hart || kast.gepakt ? tekst.hart : tekst.leeg;
  } else if (bijTrap(spel)) melding = spel.boven ? '↓  ' + tekst.beneden : '↑  ' + tekst.boven;
  else if (spel.boven) melding = tekst.omlaag;
  else if (bewaakt(spel)) melding = spel.deuren.some(d => d.geforceerd) ? 'DOORGANG OPEN' :
    spel.soort === 'baas' ? tekst.baaskamer : tekst.dicht;
  else if (spel.trap && spel.vijanden.length) melding = tekst.open;
  else if (spel.auto && !spel.auto.aankomst) melding = tekst.instappen;
  else if (spel.einde) melding = tekst.einde;
  else if (spel.soort === 'start') {
    const eerste = verdieping.diepte === 1 && run.bezocht.size === 1 && spel.deuren.find(d => d.stap === run.proef);
    melding = eerste ? 'PROBEER DEZE DEUR  ' + eerste.pijl : tekst.vertrek;
  }
  else melding = soortenKamer[spel.soort].naam ?? tekst.vrij;
  schrijf(ctx, diepte + ' - ' + naam, midden - 20, 5, 2, room);
  if (!run.overgang && !spel.openen && !spel.presentatie) {
    const ruimte = spel.gebied ? deelOp(spel.gebied, spel.speler)?.ruimte : spel.ruimte;
    const thema = spel.soort === 'gewoon' && !hint && !kast && !slot && !bijTrap(spel) && ruimte?.thema;
    const regel = thema ? thema + ' - ' + melding : melding;
    schrijf(ctx, regel, midden - 20, 24, 1, bewaakt(spel) && !kast && !bijTrap(spel) ? rood : goud);
  }
  // Houd de terugweg naar het gat in de bovenmuur vrij in beeld.
  if (run.bord && !run.overgang && !spel.presentatie && (!spel.auto?.aankomst || spel.auto.vertrokken)) {
    const b = Math.max(220, naam.length * 18 + 24);
    vak(ctx, midden - b / 2, 88, b, 54, '#8a5a3a');
    vak(ctx, midden - b / 2 + 3, 91, b - 6, 48, '#192534');
    schrijf(ctx, tekst.verdieping + ' ' + diepte, midden, 97, 1, goud);
    schrijf(ctx, naam, midden, 111, 3, room);
  }
}
