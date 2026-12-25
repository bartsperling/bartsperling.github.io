import { tekenRit } from './rit.js';
import { tekenGaten } from './auto.js';
import { baasIcoon } from './bazen.js';
import { tekenVersus } from './versus.js';
import { intro } from '../data/bazen.js';
import { held, proefmenu, proefrand, rol, scherm, tegel, vloer } from '../data/instellingen.js';
import { tekst } from '../data/teksten.js';
import { kamers } from '../data/kamers.js';
import { plaatje } from './plaatjes.js';
import { schrijf } from './letters.js';
import { maakAchtergrond, tekenRestjes } from './kamer.js';
import { tekenLampen, verlicht } from './licht.js';
import { tekenFiguren, tekenLoper } from './figuren.js';
import { doorgang } from '../data/verdiepingen.js';
import { tekenTrap, etagelicht, klimhoogte, perspectief, zichtOpVijand } from './trap.js';
import { binnenvallen, tekenTitel } from './opening.js';
import { maakTestkamer } from './testkamer.js';
import { tekenDeuren, tekenKaart, tekenKop } from './verdieping.js';
import { tekenVoorraad, tekenZak } from './economie.js';
import { tekenSalon } from './winkeldecor.js';
import { tekenSnackkaart } from './snackkaart.js';
import { tekenHuiskamer } from './huiskamer.js';
import { kennel } from '../data/kennel.js';
import { tekenHondenkaart, tekenTerugkomst } from './kennel.js';
import { tekenSlot } from './deur.js';
import { tekenItemMenu, tekenItemStatus, itemBeeld } from './items.js';
import { tekenPresentatie, tekenRuil } from './presentatie.js';
import { winkel } from '../data/economie.js';

const inkt = '#191420';
const room = '#fff0cd';
const goud = '#ffcb47';
const rood = '#ff694e';
const midden = scherm.breedte / 2;
const extra = proefrand * tegel;

export function schaalVoor(breedte, hoogte) {
  const past = Math.min(breedte / scherm.breedte, hoogte / scherm.hoogte);
  // Houd de normale pixelschaal als die past. Voorkom dat de proef op
  // een 720p-scherm ineens de helft van de gewone grootte wordt.
  const normaal = Math.min(breedte / (scherm.breedte - 2 * extra), hoogte / (scherm.hoogte - 2 * extra));
  return Math.min(past, Math.max(1, Math.floor(normaal)));
}

export function maakBeeld(canvas) {
  canvas.width = scherm.breedte;
  canvas.height = scherm.hoogte;
  canvas.setAttribute('aria-label', tekst.uitleg);
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = false;

  function pasAan() {
    const ratio = window.devicePixelRatio;
    const schaal = schaalVoor(innerWidth * ratio, innerHeight * ratio) / ratio;
    canvas.style.width = scherm.breedte * schaal + 'px';
    canvas.style.height = scherm.hoogte * schaal + 'px';
  }
  window.addEventListener('resize', pasAan);
  pasAan();

  function vlak(x, y, breedte, hoogte, kleur) {
    ctx.fillStyle = kleur;
    ctx.fillRect(x, y, breedte, hoogte);
  }

  function toets(letters, x, y, maat = 2) {
    const breedte = (letters.length * 6 - 1) * maat + 10;
    const hoogte = 7 * maat + 6;
    vlak(x, y, breedte, hoogte + 2, '#a5847b');
    vlak(x, y, breedte, hoogte, room);
    schrijf(ctx, letters, x + breedte / 2, y + 3, maat, inkt);
  }

  function hart(x, y, vulling) {
    // De linkerhelft blijft rood als er nog een half hart over is.
    const rijen = ['0110110', '1111111', '1111111', '1111111', '0111110', '0011100', '0001000'];
    rijen.forEach((rij, i) => {
      for (let j = 0; j < rij.length; j++) {
        if (rij[j] === '0') continue;
        const kleur = i > 3 ? '#cd3847' : '#ff5261';
        vlak(x + j * 2, y + i * 2, 2, 2, j < 7 * vulling ? kleur : '#594458');
      }
    });
    if (vulling > 0) vlak(x + 2, y + 2, 3, 2, '#ffdebd');
  }

  function boven(spel, run) {
    for (let i = 0; i < (spel.speler.maxHarten ?? held.harten); i++) hart(58 + i * 20, 11, spel.speler.harten - i);
    if (spel.speler.oefenen) {
      const bezet = spel.speler.actief;
      schrijf(ctx, 'OEFENEN', bezet ? 79 : 28, bezet ? 28 : 14, 1, goud);
    }
    toets(tekst.plaatjesToets, scherm.breedte - 155, 10, 1);
    schrijf(ctx, tekst.plaatjes, scherm.breedte - 109, 13, 1, room);
    toets(tekst.menuToets, scherm.breedte - 77, 10, 1);
    schrijf(ctx, tekst.menu, scherm.breedte - 31, 13, 1, room);
    if (run) return tekenKop(ctx, run);
    const vrij = spel.speler.harten && spel.vijanden.length === 0;
    const titel = vrij ? tekst.vrij : tekst.titel;
    const x = vrij ? midden - 62 : midden - 20;
    schrijf(ctx, titel, x, 12, 2, '#923544');
    schrijf(ctx, titel, x, 10, 2, vrij ? goud : room);
    if (vrij) {
      toets(tekst.volgende, midden + 16, 10, 1);
      schrijf(ctx, tekst.verder, midden + 106, 13, 1, room);
    }
  }

  function proefkamers(spel) {
    schrijf(ctx, tekst.kamer, 40, 76, 1, room);
    for (let i = 0; i < kamers.length; i++) {
      const y = 98 + 36 * i;
      const hier = i + 1 === spel.nummer;
      vlak(26, y + 2, 28, 24, hier ? '#c46333' : '#352738');
      vlak(26, y, 28, 24, hier ? goud : '#4a3b50');
      schrijf(ctx, String(i + 1), 40, y + 5, 2, hier ? inkt : room);
    }
    schrijf(ctx, tekst.wisselen, 40, 278, 1, '#c3aebb');
  }

  function zijkanten(spel, run) {
    toets('SHIFT', 8, 41, 1);
    schrijf(ctx, 'ROL', 61, 44, 1, room);
    vlak(9, 60, 62, 3, '#4a3b50');
    vlak(9, 60, Math.round(62 * (1 - spel.speler.rolWacht / rol.wachten)), 3, goud);
    if (run) {
      tekenKaart(ctx, run);
      tekenVoorraad(ctx, spel.speler);
      tekenZak(ctx, spel.speler);
    }
    else proefkamers(spel);
    toets('O', 15, scherm.hoogte - 45, 1);
    schrijf(ctx, spel.schuin ? '8X' : '4X', 49, scherm.hoogte - 42, 1, goud);
    toets('L', 15, scherm.hoogte - 26, 1);
    schrijf(ctx, tekst.licht, 49, scherm.hoogte - 23, 1, spel.lamplicht === false ? '#a5847b' : goud);
    const traint = spel.speler.maatje?.training;
    const bezit = spel.speler.items.filter(i => !i.gebruik && !(traint && i.nr === 109));
    if (traint) schrijf(ctx, 'TRAINING', scherm.breedte - 40, scherm.hoogte - 36, 1, goud);
    const rijen = Math.ceil(bezit.length / 4);
    const onderkant = scherm.hoogte - (run ? 45 : 5);
    for (const [k, item] of bezit.entries()) {
      itemBeeld(ctx, item.nr, scherm.breedte - 67 + (k % 4) * 18,
        onderkant - (rijen - 1 - Math.floor(k / 4)) * 17, 17);
    }
    const zichtbaar = spel.vijanden.filter(v => zichtOpVijand(spel, v) > 0);
    if (!zichtbaar.length || run?.overgang?.van) return;
    const rechts = scherm.breedte - 40;
    schrijf(ctx, tekst.vijanden, rechts, run ? 148 : 48, 1, room);
    const soorten = new Map();
    for (const v of zichtbaar) {
      const alpha = zichtOpVijand(spel, v);
      if ((soorten.get(v.spel)?.alpha ?? 0) < alpha) {
        const vel = v.spel.schillen?.vellen[v.lagen] ?? v.spel.vel;
        soorten.set(v.spel, { naam: v.naam, vel, alpha });
      }
    }
    let y = run ? 160 : 60;
    const stap = Math.min(55, Math.floor((onderkant - rijen * 17 - y) / soorten.size));
    const maat = Math.min(44, stap - 11);
    for (const [{ letter, kleuren, kort }, { naam, vel, alpha }] of soorten) {
      ctx.save();
      ctx.globalAlpha = alpha;
      const beeld = plaatje(naam);
      if (beeld) ctx.drawImage(beeld, rechts - Math.floor(maat / 2), y, maat, maat);
      else if (!baasIcoon(ctx, vel, rechts, y + maat, maat)) {
        const top = y + Math.floor((maat - 22) / 2);
        vlak(rechts - 11, top + 2, 22, 20, kleuren[2]);
        vlak(rechts - 11, top, 22, 20, kleuren[0]);
        schrijf(ctx, letter, rechts, top + 3, 2, inkt);
      }
      schrijf(ctx, kort ?? tekst.namen[letter] ?? letter, rechts, y + maat + 1, 1, kleuren[1]);
      ctx.restore();
      y += stap;
    }
  }

  function onder(herstart, bezig, run) {
    ctx.save();
    ctx.translate(extra, extra * 2);
    if (run) {
      const y = 335;
      for (const [x, knop, actie] of [[81, 'WASD', 'LOPEN'], [171, '←↑↓→', 'SCHIETEN'],
        [282, 'B / LB', 'BOM'], [373, 'E / RB', 'ACTIE'], [477, 'R VAST', 'OPNIEUW']]) {
        toets(knop, x, y, 1);
        schrijf(ctx, actie, x + knop.length * 6 + 17 + actie.length * 3, y + 3, 1, room);
      }
      if (herstart) vlak(477, y + 17, Math.round(100 * herstart), 2, goud);
      ctx.restore();
      return;
    }
    toets(tekst.toetsen.join(''), 80, 331);
    schrijf(ctx, tekst.lopen, 173, 334, 2, room);
    toets('←↑↓→', 232, 331);
    schrijf(ctx, tekst.schieten, 343, 334, 2, room);
    if (bezig) toets(tekst.vasthouden, 426, 334, 1);
    else toets('R', 450, 331);
    schrijf(ctx, tekst.opnieuw, 519, 334, 2, room);
    if (herstart) vlak(426, 355, Math.round(134 * herstart), 2, goud);
    ctx.restore();
  }

  function schakelaar(trillen, y) {
    toets(tekst.schakelaar, midden - 118, y);
    schrijf(ctx, tekst.trilling, midden + 9, y + 3, 2, room);
    schrijf(ctx, trillen ? tekst.aan : tekst.uit, midden + 94, y + 3, 2, trillen ? goud : rood);
  }

  function venster(spel, menu, trillen, run) {
    const dood = !spel.speler.harten;
    if (!dood && menu === tekst.menu) return tekenItemMenu(ctx, spel, trillen, run);
    vlak(0, 0, scherm.breedte, scherm.hoogte, '#100b1ac9');
    ctx.translate(0, extra);
    vlak(midden - 168, 82, 336, 196, rood);
    vlak(midden - 165, 85, 330, 190, inkt);
    schrijf(ctx, dood ? tekst.dood : menu, midden, 104, 3, goud);
    if (run) schrijf(ctx, tekst.seed + ' ' + run.seed, midden, 262, 1, room);
    if (dood) {
      schrijf(ctx, spel.speler.geraaktDoor.toUpperCase(), midden, 165, 2, room);
      if (proefmenu) schrijf(ctx, 'Q  ROUTES', midden, 190, 1, goud);
    } else {
      schrijf(ctx, tekst.pauzeVerder, midden, 143, 2, room);
      schakelaar(trillen, 175);
      if (run) schrijf(ctx, proefmenu ? 'Q  ROUTES' : 'Q  STARTMENU', midden, 201, 1, goud);
    }
    toets('R', midden - 58, 215);
    schrijf(ctx, tekst.opnieuw, midden + 16, 218, 2, room);
    schrijf(ctx, tekst.controllerOpnieuw, midden, 247, 1, room);
  }

  const achtergrond = maakAchtergrond();
  const achtergronden = new WeakMap();
  const testkamer = maakTestkamer(ctx, achtergrond, vlak, toets);
  function kamerbeeld(ctx, spel, effecten, schudden, wissel) {
    ctx.save();
    if (schudden) effecten.verschuif(ctx);
    if (spel.winkel) tekenSalon(ctx, spel);
    else if (spel.kennel) tekenHuiskamer(ctx, spel);
    else if (spel.gebied) {
      if (!achtergronden.has(spel)) achtergronden.set(spel, maakAchtergrond(spel.gebied));
      ctx.drawImage(achtergronden.get(spel), 0, 0);
    } else {
      ctx.drawImage(achtergrond, 0, 0);
      tekenRestjes(ctx, spel.ruimte?.restjes ?? kamers[spel.nummer - 1]?.restjes);
    }
    if (spel.deuren) tekenDeuren(ctx, spel, wissel);
    if (!spel.kennel) tekenLampen(ctx, spel, !spel.minderBeweging);
    tekenTrap(ctx, spel);
    if (spel.auto) tekenGaten(ctx, spel, wissel);
    if (spel.winkel || spel.kennel) {
      const { vloer: f, muur: m } = spel.kennel ? kennel : winkel;
      ctx.beginPath();
      ctx.rect(f.x - m, f.y - m, f.breedte + 2 * m, f.hoogte + 2 * m);
      ctx.clip();
    }
    effecten.tekenVloer(ctx);
    tekenFiguren(ctx, spel, effecten, wissel);
    tekenSlot(ctx, spel);
    effecten.tekenSpetters(ctx);
    if (!spel.kennel) verlicht(ctx, spel, !spel.minderBeweging);
    if (spel.trap) etagelicht(ctx, spel);
    ctx.restore();
  }

  const tussenbeeld = canvas.cloneNode().getContext('2d');
  tussenbeeld.imageSmoothingEnabled = false;
  function doorloop(spel, wissel) {
    const { van, deur, tijd, dx, dy } = wissel;
    const t = tijd / doorgang.lopen;
    if (van.winkel || spel.winkel || van.kennel || spel.kennel) {
      // De kleine vloer sluit niet over de volle breedte aan. Wissel
      // pas van camera wanneer het vorige beeld volledig donker is.
      const oud = t < 0.5;
      const kamer = oud ? van : spel;
      const deel = Math.min(1, Math.max(0, (Math.abs(t - 0.5) - 0.025) / 0.475));
      ctx.translate(-Math.round(kamer.camera.x), -Math.round(kamer.camera.y));
      kamerbeeld(ctx, kamer, kamer.effecten, false, wissel);
      ctx.save();
      if (oud) ctx.translate(dx, dy);
      tekenLoper(ctx, spel);
      ctx.restore();
      ctx.globalAlpha = 1 - deel * deel * (3 - 2 * deel);
      vlak(Math.round(kamer.camera.x), Math.round(kamer.camera.y), scherm.breedte, scherm.hoogte, inkt);
      return;
    }
    const deel = spel.minderBeweging ? Number(t >= 0.5) : t * t * (3 - 2 * t);
    const cameraX = Math.round(van.camera.x + (spel.camera.x + dx - van.camera.x) * deel);
    const cameraY = Math.round(van.camera.y + (spel.camera.y + dy - van.camera.y) * deel);
    const grensX = deur.ingang.x + deur.x * (tegel / 2 + deur.muur) - cameraX;
    const grensY = deur.ingang.y + deur.y * (tegel / 2 + deur.muur) - cameraY;
    for (const kamer of [van, spel]) {
      const oud = kamer === van;
      const kant = oud ? -1 : 1;
      const links = deur.x * kant > 0 ? grensX : 0;
      const boven = deur.y * kant > 0 ? grensY : 0;
      const rechts = deur.x * kant < 0 ? grensX : scherm.breedte;
      const onder = deur.y * kant < 0 ? grensY : scherm.hoogte;
      tussenbeeld.clearRect(0, 0, scherm.breedte, scherm.hoogte);
      tussenbeeld.save();
      tussenbeeld.translate((oud ? 0 : dx) - cameraX, (oud ? 0 : dy) - cameraY);
      kamerbeeld(tussenbeeld, kamer, kamer.effecten, false, wissel);
      tussenbeeld.restore();
      const waas = spel.minderBeweging ? 0 : oud ? deel : 1 - deel;
      ctx.save();
      ctx.beginPath();
      ctx.rect(links, boven, rechts - links, onder - boven);
      ctx.clip();
      ctx.globalAlpha = 1 - 0.83 * waas;
      if (waas > 0.05) ctx.filter = 'blur(' + (waas * doorgang.onscherp).toFixed(1) + 'px)';
      ctx.drawImage(tussenbeeld.canvas, 0, 0);
      ctx.restore();
    }
    // Eén loper boven beide kamers. Zijn voeten blijven scherp terwijl
    // de focus van de verlaten kamer naar de volgende verschuift.
    ctx.translate(dx - cameraX, dy - cameraY);
    tekenLoper(ctx, spel);
  }

  return (spel, effecten, trillen, menu = null, herstart = 0, proef = null, run = null, opening = null) => {
    if (opening?.stand === 'titel' || opening?.stand === 'uit') return tekenTitel(ctx, opening, spel, achtergrond);
    if (opening?.stand === 'val') {
      return binnenvallen(ctx, spel, opening.tijd,
        klaar => kamerbeeld(ctx, spel, effecten, false, klaar ? null : { soort: 'binnenvallen' }));
    }
    if (proef) return testkamer(proef, spel.minderBeweging);
    const wissel = run?.overgang;
    // De vloer is pas zichtbaar als de twee panelen uit elkaar schuiven.
    const tel = wissel?.versus ? wissel.tijd - wissel.duur + wissel.versus : -1;
    if (!menu && !spel.presentatie && tel >= 0 && tel < intro.duel - intro.open) {
      return tekenVersus(ctx, spel, tel);
    }
    if (wissel?.soort === 'gang') {
      ctx.save();
      ctx.scale(scherm.breedte / 640, scherm.hoogte / 360);
      tekenRit(ctx, spel, wissel, trillen);
      ctx.restore();
      if (menu) {
        ctx.save();
        venster(spel, menu, trillen, run);
        ctx.restore();
      }
      return;
    }
    vlak(0, 0, scherm.breedte, scherm.hoogte, inkt);
    ctx.save();
    if (run) {
      ctx.beginPath();
      ctx.rect(vloer.x - tegel, vloer.y - tegel, vloer.breedte + 2 * tegel, vloer.hoogte + 2 * tegel);
      ctx.clip();
    }
    if (wissel?.soort === 'doorlopen' && wissel.tijd < doorgang.lopen) doorloop(spel, wissel);
    else if (!wissel && spel.trap && klimhoogte(spel) > 0) {
      const mix = klimhoogte(spel);
      const x = Math.round(spel.camera.x), y = Math.round(spel.camera.y);
      tussenbeeld.clearRect(0, 0, scherm.breedte, scherm.hoogte);
      tussenbeeld.save();
      tussenbeeld.translate(-x, -y);
      kamerbeeld(tussenbeeld, spel, effecten, mix === 1 && trillen && !menu && spel.speler.harten,
        mix < 1 ? { soort: 'trap' } : wissel);
      tussenbeeld.restore();
      ctx.drawImage(tussenbeeld.canvas, 0, 0);
      perspectief(ctx, tussenbeeld.canvas, spel, mix);
      ctx.translate(-x, -y);
      if (mix < 1) tekenLoper(ctx, spel);
    } else {
      if (spel.camera) ctx.translate(-Math.round(spel.camera.x), -Math.round(spel.camera.y));
      kamerbeeld(ctx, spel, effecten, (!wissel || spel.auto && !wissel.van) && trillen && !spel.minderBeweging && !menu && spel.speler.harten, wissel);
      if (wissel?.soort === 'doorlopen') tekenLoper(ctx, spel);
    }
    ctx.restore();
    if (wissel?.soort === 'uitrijden' || wissel?.soort === 'aankomen') {
      const tijd = wissel.soort === 'aankomen' ? wissel.tijd : wissel.duur - wissel.tijd;
      ctx.globalAlpha = Math.max(0, 1 - tijd / 9);
      vlak(0, 0, scherm.breedte, scherm.hoogte, inkt);
      ctx.globalAlpha = 1;
    }
    boven(spel, run);
    if (!wissel && !spel.snackkaart && !spel.presentatie) tekenItemStatus(ctx, spel);
    if (!spel.snackkaart?.praatje) {
      zijkanten(spel, run);
      onder(herstart, spel.speler.harten && (run ? !spel.einde : spel.vijanden.length), run);
    }
    if (!menu && !wissel && !spel.presentatie) effecten.tekenVrij(ctx);
    if (spel.terugkomst && !wissel && !menu && !spel.presentatie) tekenTerugkomst(ctx, spel);
    if (spel.hondenkaart && !menu) tekenHondenkaart(ctx, spel);
    else if (spel.snackkaart) tekenSnackkaart(ctx, spel);
    else if (!menu && !wissel && !spel.presentatie) tekenRuil(ctx, spel);
    if (spel.presentatie && !menu) tekenPresentatie(ctx, spel);
    else if (!menu && tel >= 0) {
      tekenVersus(ctx, spel, tel);
    } else if (!menu && !wissel && spel.baas?.startsein && spel.speler.harten) {
      tekenVersus(ctx, spel, intro.start + intro.go - spel.baas.startsein);
    } else if (menu || !spel.speler.harten) {
      ctx.save();
      venster(spel, menu, trillen, run);
      ctx.restore();
    }
  };
}
