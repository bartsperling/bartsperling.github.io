import { bijAuto } from '../spelregels/auto.js';
import { bitterbal, waren, winkel } from '../data/economie.js';
import { scherm, tegel } from '../data/instellingen.js';
import { doorgang } from '../data/verdiepingen.js';
import { bijBuit, bijBalie, bezwaar } from '../spelregels/economie.js';
import { bijKennel, kanVoeren, trainingDicht } from '../spelregels/kennel.js';
import { glinstering, icoon, schaduw, tekenVondst } from './vondsten.js';
import { sprite } from './plaatjes.js';
import { schrijf } from './letters.js';

const inkt = '#191420', room = '#fff0cd', goud = '#ffcb47', roze = '#ffa4d2';
const midden = scherm.breedte / 2;

function vak(ctx, x, y, b, h, kleur) {
  ctx.fillStyle = kleur;
  ctx.fillRect(x, y, b, h);
}

function bord(ctx, x, y, tekst, kleur = room, breedte = tekst.length * 6 + 8) {
  vak(ctx, x - breedte / 2, y - 3, breedte, 14, inkt);
  schrijf(ctx, tekst, x, y, 1, kleur);
}

export function tekenVoorraad(ctx, speler) {
  const x = scherm.breedte - 40;
  let y = 41;
  for (const naam of ['frikandel', 'bitterbal', 'sleutel']) {
    const { teller, kleur } = waren[naam];
    const waarde = speler.gratis[teller] ? '∞' : String(speler[teller]);
    icoon(ctx, naam, x - 21, y + 16, 21);
    schrijf(ctx, waarde, x + 7, y + 1, 2, kleur);
    schrijf(ctx, teller.toUpperCase(), x, y + 20, 1, room);
    y += 34;
  }
}

export function aanwijzing(spel) {
  if (spel.snackkaart?.praatje) return 'PATATTY-CHAN';
  const buit = bijBuit(spel);
  if (buit) {
    const { naam, slot, vak } = waren[buit.soort];
    const reden = bezwaar(spel.speler, buit);
    if (reden) return naam + ' - ' + reden;
    if (slot) return naam + ' - E / RB OPEN - 1 SLEUTEL';
    if (vak) return;
  }
  if (spel.meldtijd) return spel.melding;
  const plek = bijKennel(spel);
  if (plek) {
    if (plek.soort === 'training') return trainingDicht(spel) ?? 'E / RB  HONDENTRAINING';
    return spel.speler.maatje ? 'JE HEBT AL EEN MAATJE' : 'E / RB  ADOPTIE';
  }
  if (spel.kennel) return 'LOOP NAAR LIZA';
  if (bijAuto(spel)) return 'E / RB  INSTAPPEN';
  if (kanVoeren(spel) && !spel.trap && !spel.kast) return 'E / RB  MAATJE VOEREN';
  if (spel.winkel) return bijBalie(spel) ? 'E / RB  SNACKKAART' : 'LOOP NAAR PATATTY-CHAN';
}

export function tekenZak(ctx, speler) {
  const x = scherm.breedte - 40, y = scherm.hoogte - 15;
  if (speler.bon) {
    icoon(ctx, speler.bon, x - 16, y, 24);
    schrijf(ctx, 'Q/RT', x - 16, y + 2, 1, room);
  }
  if (speler.sieraad) icoon(ctx, speler.sieraad, x + 16, y, 24);
}

export function patatty(ctx, spel, wissel) {
  const { x, y } = spel.balie;
  const tijd = spel.lichtTijd;
  const weg = wissel?.van === spel && !spel.gekocht;
  let pose = [0, 0, 1, 0, 0, 3, 0, 2][Math.floor(tijd / 16) % 8];
  if (spel.groet) pose = [4, 5, 5, 7, 7, 3][Math.floor(6 * (1 - spel.groet / winkel.groetDuur))];
  if (spel.snackkaart?.praatje) pose = [4, 5, 7, 5][Math.floor(tijd / 12) % 4];
  if (spel.juich) pose = [4, 6, 5, 6, 7][Math.floor(5 * (1 - spel.juich / winkel.juichen))];
  if (spel.afscheid || weg) pose = 8 + Math.min(3, Math.floor(((spel.afscheid ?? 0) +
    (weg ? wissel.tijd : 0)) * 6 / doorgang.lopen));
  const golf = spel.minderBeweging ? 0 : Math.round(Math.sin(tijd / 12));
  if (spel.balie.kant) zijbalie(ctx, spel.balie, pose, golf);
  else voorbalie(ctx, spel, pose, golf);
  const hartX = x + (spel.balie.kant || 0) * winkel.achterBalie;
  if (!weg && (spel.groet || spel.juich)) {
    for (const kant of [-1, 1]) {
      const af = spel.minderBeweging ? 0.6 : (tijd + 38 + kant * 5) % 38 / 38;
      ctx.save();
      ctx.globalAlpha *= Math.min(1, (1 - af) * 4);
      sprite(ctx, 'winkel', 7, hartX + kant * (5 + 22 * af), y - 27 - 25 * af, 10 + 7 * af);
      ctx.restore();
    }
  }
  if (!spel.winkel) bord(ctx, x, y + 17, 'PATATTY-CHAN', roze);
}

function zijbalie(ctx, { x, y, kant }, pose, golf) {
  const vak = [0, 1, 2, 1, 3, 4, 5, 5, 6, 6, 7, 7][pose];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(-kant, 1);
  const achter = -winkel.achterBalie;
  schaduw(ctx, achter, 14, 10);
  for (let dy = -28; dy <= 32; dy += 4) schaduw(ctx, 0, dy, 16);
  if (!sprite(ctx, 'patatty-zij', 8, 0, 37, 70)) bord(ctx, 0, 0, 'B');
  sprite(ctx, 'winkel', 0, 0, -11, 21);
  sprite(ctx, 'winkel', 1, 0, 16, 20);
  // Haar handen mogen vóór de rand komen als ze zwaait of op de balie leunt.
  if (!sprite(ctx, 'patatty-zij', vak, vak === 7 ? -16 : achter, (vak === 7 ? 14 : 17) + golf, 52)) {
    bord(ctx, achter, 0, 'P', roze);
  }
  ctx.restore();
}

function voorbalie(ctx, spel, pose, golf) {
  const { x, y } = spel.balie;
  const schaal = spel.winkel ? winkel.breedte / 96 : 1;
  schaduw(ctx, x, y + 15, 47 * schaal);
  if (!spel.winkel) sprite(ctx, 'toonbank', 1, x, y - 48 + golf, 100);
  if (pose < 11 && !sprite(ctx, 'patatty', pose, x, y + 4 + golf, 56)) {
    bord(ctx, x, y - 24, 'P', roze);
  }
  ctx.save();
  ctx.translate(x, y + 16);
  ctx.scale(schaal, 0.72);
  sprite(ctx, 'toonbank', 0, 0, 0);
  ctx.restore();
  sprite(ctx, 'winkel', 0, x - 34 * schaal, y - 6, 21);
  sprite(ctx, 'winkel', 1, x + 34 * schaal, y - 6, 21);
  if (pose === 11) sprite(ctx, 'patatty', pose, x, y - 1, 54);
}

function plateau(ctx, x, y) {
  schaduw(ctx, x, y + 9, 20);
  vak(ctx, x - 15, y - 2, 30, 14, inkt);
  vak(ctx, x - 18, y, 36, 10, inkt);
  vak(ctx, x - 16, y + 1, 32, 7, '#7a2c12');
  vak(ctx, x - 13, y + 7, 26, 3, '#c95a14');
  vak(ctx, x - 16, y + 1, 32, 4, '#f59b1c');
  vak(ctx, x - 14, y - 1, 28, 8, goud);
  vak(ctx, x - 12, y, 24, 5, '#fff0cd');
  vak(ctx, x - 2, y + 7, 4, 3, '#fffaf0');
}

export function tekenBuit(ctx, spel, effecten) {
  if (spel.soort === 'geheim' || spel.soort === 'supergeheim') {
    for (const kant of [-1, 1]) {
      const x = midden + kant * 5 * tegel, y = scherm.hoogte / 2 - 2 * tegel;
      schaduw(ctx, x, y, 15);
      sprite(ctx, 'winkel', 3, x, y, 32);
      schaduw(ctx, x - kant * 20, y + 7, 11);
      sprite(ctx, 'winkel', 2, x - kant * 20, y + 7, 24);
    }
  }
  for (const b of spel.buit ?? []) {
    if (b === spel.tako?.draagt && spel.tako.pose?.bek) continue;
    if (b.ritprijs || b.baashart) {
      const tijd = spel.minderBeweging ? 0 : spel.lichtTijd;
      plateau(ctx, b.x, b.y);
      glinstering(ctx, b.x - 15, b.y - 16, (tijd % 48) / 48, 12);
      glinstering(ctx, b.x + 15, b.y - 10, ((tijd + 24) % 48) / 48, 12);
    }
    // De beloning verschijnt pas ná de knal die de baas versloeg.
    if (b.baashart) tekenVondst(ctx, b.soort, b.x, b.y + 2, spel.lichtTijd, spel.minderBeweging);
    else effecten.metSaus(ctx, b, laag => tekenVondst(laag, b.soort, b.x, b.y + (b.ritprijs ? 2 : 7), spel.lichtTijd, spel.minderBeweging));
  }
}

// Boven de speler, zodat je het openvliegen van een krat ook ziet
// als je er precies op staat.
export function tekenGepakt(ctx, spel) {
  for (const b of spel.gepakt ?? []) {
    const t = b.tijd / b.duur;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, 3 * (1 - t));
    const op = spel.minderBeweging ? 0 : Math.round(Math.sin(Math.PI * t) * 7);
    if (b.inhoud) {
      const stap = Math.min(3, Math.floor(t * 5));
      const vak = (b.soort === 'koelbox' ? 12 : 8) + stap;
      sprite(ctx, 'uitpakken', vak, b.x, b.y + 9 - op, 38);
    } else {
      icoon(ctx, b.soort, b.x, b.y - 26 - op, 18);
    }
    if (!spel.minderBeweging) glinstering(ctx, b.x + 10, b.y - 27 - op, t);
    ctx.restore();
  }
}

export function tekenBommen(ctx, spel, effecten) {
  for (const b of spel.bommen ?? []) {
    const t = b.tijd / bitterbal.duur;
    const x = Math.round(b.x), y = Math.round(b.y);
    const tik = b.tijd - b.tik;
    const sprong = tik < 10 ? Math.sin(tik * Math.PI / 10) * 5 : 0;
    const op = spel.minderBeweging ? 0 : Math.round(sprong + (1 + 3 * t) * Math.abs(Math.sin(t * t * 32)));
    const maat = 25 + Math.round(20 * t * t);
    schaduw(ctx, x, y + 5, maat / 3, op);
    if (!spel.minderBeweging && tik < 6) {
      glinstering(ctx, x - Math.sign(b.vx) * 10, y - 6 - op - Math.sign(b.vy) * 9, tik / 6, 15);
    }
    effecten.metSaus(ctx, b, laag => {
      if (!sprite(laag, 'uitpakken', Math.floor(t * 4), x, y + 5 - op, maat)) icoon(laag, 'bitterbal', x, y + 5);
    });
    if (t > 0.7 && !spel.minderBeweging) glinstering(ctx, x, y - 6 - op, b.tijd % 12 / 12, 21);
  }
}
