import { maakKlok } from './spelregels/klok.js';
import { maakSpel, speelStap } from './spelregels/gevecht.js';
import { interactie, maakRun, stapRun } from './spelregels/run.js';
import { presentatieStap } from './spelregels/presentatie.js';
import { spatgebied } from './beeld/spatten.js';
import { legBitterbal } from './spelregels/bitterbal.js';
import { items } from './data/itemregels.js';
import { combinatie } from './data/speelproef.js';
import { gebruikItem, wisselItem, pakBlad } from './spelregels/items.js';
import { bedienKaart, gebruikBon } from './spelregels/economie.js';
import { bedienKennel } from './spelregels/kennel.js';
import { koppelToetsen, leesRichting, leesSchietrichting } from './invoer/besturing.js';
import { maakBeeld } from './beeld/scherm.js';
import { laadPlaatjes } from './beeld/plaatjes.js';
import { maakProef } from './beeld/testkamer.js';
import { animeerVijanden } from './beeld/groente.js';
import { animeerTako } from './beeld/tako.js';
import { maakAnimatie } from './beeld/frietchinees.js';
import { maakEffecten } from './beeld/raakgevoel.js';
import { kamerLampen, raakLampen } from './beeld/lantaarns.js';
import { maakStof } from './beeld/stof.js';
import { maakMuziek } from './geluid/muziek.js';
import { bedienOpening, knopOp, maakOpening, stapOpening } from './spelregels/opening.js';
import { maakGeluid } from './geluid/speler.js';
import { herstartStappen, proefmenu, scherm } from './data/instellingen.js';
import { tekst } from './data/teksten.js';
import { kamers } from './data/kamers.js';

let schuin = true;
let lamplicht = true;
const adres = new URLSearchParams(location.search);
const updates = adres.has('updates') ? (await import('./beeld/updateproef.js')).kiesUpdate(adres.get('updates'), adres.get('bonus')) : null;
const opties = updates?.opties ?? adres;
const vast = opties.get('seed');
const proefnummer = proefmenu ? 0 : Number(opties.get('kamer'));
let run;
let spel;

function toonKamer(kamer) {
  spel = kamer;
  spel.schuin = schuin;
  spel.lamplicht = lamplicht;
  const vorigePas = run?.overgang?.van?.pose;
  spel.animeer = maakAnimatie(spel.speler, vorigePas);
  spel.pose = vorigePas ?? spel.animeer();
  animeerVijanden(spel, false);
  spel.lampen ??= spel.winkel || spel.kennel ? [] : kamerLampen(spel);
  spel.lichtTijd = run?.tijd ?? 0;
  spel.stof = maakStof();
  if (spel.effecten) spel.effecten.hervat(run.tijd - spel.wegSinds);
  else spel.effecten = maakEffecten(undefined, spel.winkel || spel.kennel ? spatgebied(spel.obstakels.gebied) : spel.gebied);
}

await laadPlaatjes();
const geluid = maakGeluid();
const muziek = maakMuziek();
const opening = maakOpening();
if (proefmenu && opties.get('stil') === '1') opening.muziek = false;
const canvas = document.querySelector('canvas');
const teken = maakBeeld(canvas);
const routes = proefmenu ? (await import('./beeld/speelproef.js')).maakSpeelproef(canvas, teken, opties) : null;
let telStappen = maakKlok();
let menu = null;
let proef = null;
let proefGewijzigd = true;
let actief = true;
let begonnen = false;
let herstart = 0;
let kortSchot = null;
let rolGevraagd = false;
const minderBeweging = matchMedia('(prefers-reduced-motion: reduce)');
let trillen = !minderBeweging.matches;
try {
  const bewaard = localStorage.getItem('frituur.trillen');
  if (bewaard !== null) trillen = bewaard === 'aan';
} catch { /* Ook speelbaar zonder browseropslag. */ }

function wisselTrilling() {
  trillen = !trillen;
  try {
    localStorage.setItem('frituur.trillen', trillen ? 'aan' : 'uit');
  } catch { /* De schakelaar werkt ook alleen voor deze sessie. */ }
}

function opnieuw(nummer = spel?.nummer, wacht = false) {
  // De proef bepaalt ook de wapens, de voorraad en de beginpositie.
  // R moet dezelfde proef terugzetten als de knop boven het speelveld.
  if (updates && !wacht) return location.reload();
  const seed = routes?.seed ?? (/^\d+$/.test(vast) ? Number(vast) >>> 0 : crypto.getRandomValues(new Uint32Array(1))[0]);
  if (nummer) {
    const ruimte = kamers[nummer - 1];
    toonKamer({ ...maakSpel(ruimte, seed), nummer, ruimte });
    if (updates) {
      spel.speler.gratis = { bitterballen: true };
      spel.bommen = [];
    }
  } else {
    run = maakRun(seed, { kort: routes ? routes.route.kort : opties.has('kort') });
    if (routes) {
      run.proef = routes.route.stap;
      run.spel.speler.oefenen = routes.oefenen;
    }
    muziek.volg(run);
    toonKamer(run.spel);
  }
  geluid.reset();
  menu = null;
  begonnen = !wacht;
  herstart = 0;
  kortSchot = null;
  rolGevraagd = false;
  toetsen.delete('R');
  muziekBijwerken();
  telStappen = maakKlok();
}

function muziekBijwerken() {
  const speelt = opening.stand !== 'uit' && actief && !document.hidden;
  muziek.speel(Boolean(speelt && run && opening.muziek && !menu && !proef));
}

function kies(toets) {
  const vorige = opening.stand;
  if (routes && vorige === 'titel') {
    if (toets !== 'ENTER' && toets !== ' ') {
      if (routes.kies(toets, opening.muziek)) opnieuw(undefined, true);
      muziek.probeer();
      return;
    }
    // In het proefmenu kun je rechtstreeks opnieuw vergelijken.
    spel.speler.oefenen = routes.oefenen;
    opening.stand = 'spel';
    begonnen = true;
    canvas.style.cursor = '';
    canvas.setAttribute('aria-label', tekst.uitleg + tekst.economie);
    geluid.activeer();
    muziekBijwerken();
    telStappen = maakKlok();
    return;
  }
  bedienOpening(opening, toets);
  if (vorige === opening.stand) {
    muziek.probeer();
    return;
  }
  if (opening.stand === 'proeven') {
    muziek.stop();
    location.assign('?updates=bommen');
    return;
  }
  if (opening.stand === 'uit') muziek.stop();
  canvas.style.cursor = '';
  canvas.setAttribute('aria-label', opening.stand === 'uit' ? tekst.afgesloten
    : opening.stand === 'titel' ? tekst.startmenu : tekst.uitleg + tekst.economie);
  toetsen.clear();
  telStappen = maakKlok();
  if (opening.stand === 'val') {
    geluid.activeer();
    begonnen = true;
    rolGevraagd = false;
  }
  muziekBijwerken();
}

function aanwijzen(event) {
  const vak = canvas.getBoundingClientRect();
  const x = (event.clientX - vak.left) * scherm.breedte / vak.width;
  const y = (event.clientY - vak.top) * scherm.hoogte / vak.height;
  if (routes) {
    const toets = routes.knopOp(x, y);
    canvas.style.cursor = toets ? 'pointer' : '';
    return toets;
  }
  const i = knopOp(x, y);
  if (i >= 0) opening.keuze = i;
  canvas.style.cursor = i >= 0 ? 'pointer' : '';
  return i;
}

canvas.addEventListener('pointermove', e => {
  if (opening.stand === 'titel') aanwijzen(e);
});
canvas.addEventListener('click', e => {
  geluid.activeer();
  if (opening.stand === 'titel' && routes) kies(aanwijzen(e));
  else if (opening.stand === 'titel' && aanwijzen(e) >= 0) kies('ENTER');
  else if (opening.stand === 'uit') kies('ENTER');
  else muziek.probeer();
});

const toetsen = koppelToetsen((toets, pijl, ingedrukt) => {
  if (toets === 'M') return;
  if (opening.stand !== 'spel') {
    ingedrukt.clear();
    kies(toets);
    return;
  }
  geluid.activeer();
  muziek.probeer();
  if (spel.presentatie && !menu && (spel.presentatie.maaltijd || spel.snackkaart ||
      ['E', 'Q', 'B', ' ', 'SHIFT', 'ENTER'].includes(toets))) return;
  if (updates && menu === tekst.pauze && toets === 'Q') return location.assign('./');
  if (run && !proef && (menu === tekst.pauze || (routes && !spel.speler.harten)) && toets === 'Q') {
    muziek.stop();
    opening.stand = 'titel';
    opening.keuze = opening.tijd = 0;
    canvas.setAttribute('aria-label', tekst.startmenu);
    toetsen.clear();
    return opnieuw(undefined, true);
  }
  if (toets === tekst.plaatjesToets || (proef && toets === 'ESCAPE')) {
    proef = proef ? null : maakProef();
    updates?.toonBediening(proef);
    proefGewijzigd = true;
    muziekBijwerken();
    kortSchot = null;
    rolGevraagd = false;
    herstart = 0;
    toetsen.clear();
    telStappen = maakKlok();
    return;
  }
  if (proef) {
    proefGewijzigd = true;
    proef.druk(toets);
    updates?.toonBediening(proef);
    return;
  }
  if (menu === tekst.menu) {
    const stap = { ARROWLEFT: -1, ARROWRIGHT: 1, ARROWUP: -6, ARROWDOWN: 6 }[toets];
    if (stap) spel.itemKeuze = ((spel.itemKeuze ?? 0) + stap + items.length) % items.length;
    if (toets === 'ENTER' || toets === ' ') wisselItem(spel, items[spel.itemKeuze ?? 0].nr);
    ingedrukt.clear();
    if (![tekst.menuToets, 'ESCAPE', 'V'].includes(toets)) return;
  }
  if (toets === ' ' && !menu && !run?.overgang && actief && gebruikItem(spel)) begonnen = true;
  if ((spel.hondenkaart || spel.snackkaart && toets !== tekst.menuToets) && !menu) {
    const actie = {
      A: 'links', ARROWLEFT: 'links', D: 'rechts', ARROWRIGHT: 'rechts',
      E: 'koop', ENTER: 'koop', ESCAPE: 'terug', BACKSPACE: 'terug', B: 'terug',
    }[toets];
    if (actie) (spel.hondenkaart ? bedienKennel : bedienKaart)(spel, actie);
    ingedrukt.clear();
    kortSchot = null;
    rolGevraagd = false;
    return;
  }
  if (toets === 'L') spel.lamplicht = lamplicht = !lamplicht;
  if (toets === 'O') {
    spel.schuin = schuin = !schuin;
    kortSchot = null;
    rolGevraagd = false;
  }
  if (!run && Number(toets) >= 1 && Number(toets) <= kamers.length) return opnieuw(Number(toets), true);
  if (toets === 'V') wisselTrilling();
  if (toets === 'R' && (menu === tekst.pauze || !spel.speler.harten || spel.einde || (!run && !spel.vijanden.length))) return opnieuw();
  if (toets === 'ENTER' && !spel.speler.harten) return opnieuw();
  if (!run && toets === 'ENTER' && !menu && !spel.vijanden.length) return opnieuw(spel.nummer % kamers.length + 1, true);
  if (!spel.speler.harten) return;
  if (toets === tekst.menuToets || toets === 'ESCAPE') {
    menu = menu ? null : toets === tekst.menuToets ? tekst.menu : tekst.pauze;
    muziekBijwerken();
    kortSchot = null;
    rolGevraagd = false;
    telStappen = maakKlok();
  }
  if (toets === 'SHIFT' && !menu && actief) rolGevraagd = true;
  if (toets === 'B' && !run && updates && !menu && actief) {
    legBitterbal({ spel });
    begonnen = true;
  }
  if (run && !run.overgang && !menu && actief) {
    if (toets === 'E') interactie(run);
    if (toets === 'B') legBitterbal(run);
    if (toets === 'Q') gebruikBon(run);
  }
  if (pijl && !menu) kortSchot = leesSchietrichting(ingedrukt, [], false, schuin);
});

let richtingVast = false;
let startVast = false;
let aVast = false;
let wachtOpA = false;
let yVast = false;
let trekkerVast = false;
let wisselVast = false;
let bonVast = false;
let itemVast = false;
let kaartAs = 0;
let terugVast = false;
let wachtOpTerug = false;
function controllerKnoppen(controllers) {
  const vast = i => controllers.some(pad => pad?.connected && pad.buttons[i]?.pressed);
  const start = vast(9);
  const a = vast(0);
  if (opening.stand !== 'spel') {
    const { x, y } = leesRichting(toetsen, controllers);
    if (y && !richtingVast) kies(y < 0 ? 'ARROWUP' : 'ARROWDOWN');
    else if (routes && x && !richtingVast) kies(x < 0 ? 'ARROWLEFT' : 'ARROWRIGHT');
    if ((start && !startVast) || (a && !aVast)) kies('ENTER');
    richtingVast = Boolean(y || (routes && x));
    wachtOpA = aVast = a;
    startVast = start;
    return;
  }
  const y = vast(3);
  if (spel.presentatie && !menu) {
    aVast = a;
    wisselVast = vast(4) || vast(5);
    bonVast = vast(7);
    itemVast = vast(10);
    return;
  }
  const wissel = Number(vast(5)) - Number(vast(4));
  const as = leesRichting(new Set(), controllers).x;
  if ((spel.snackkaart || spel.hondenkaart) && !menu) {
    const bedien = spel.hondenkaart ? bedienKennel : bedienKaart;
    if (vast(1) && !terugVast) bedien(spel, 'terug');
    else if (as && as !== kaartAs) bedien(spel, as < 0 ? 'links' : 'rechts');
    else if ((a && !aVast) || (wissel > 0 && !wisselVast)) bedien(spel, 'koop');
    wachtOpA = a;
    wachtOpTerug = vast(1);
    rolGevraagd = false;
  } else if (run && !run.overgang && !menu && wissel > 0 && !wisselVast) interactie(run);
  kaartAs = as;
  terugVast = vast(1);
  if (!terugVast) wachtOpTerug = false;
  if (run && !menu && wissel < 0 && !wisselVast) legBitterbal(run);
  if (run && !menu && vast(7) && !bonVast) gebruikBon(run);
  bonVast = vast(7);
  if (!menu && !run?.overgang && vast(10) && !itemVast && gebruikItem(spel)) begonnen = true;
  itemVast = vast(10);
  if (!run && wissel && !wisselVast) opnieuw((spel.nummer - 1 + wissel + kamers.length) % kamers.length + 1, true);
  wisselVast = Boolean(wissel);
  if (menu && y && !yVast) wisselTrilling();
  yVast = y;
  if (start && !startVast && spel.speler.harten) {
    menu = menu ? null : tekst.pauze;
    muziekBijwerken();
    rolGevraagd = false;
    telStappen = maakKlok();
  }
  if (!a) wachtOpA = false;
  if (a && !aVast && (menu === tekst.pauze || !spel.speler.harten || (!run && !menu && !spel.vijanden.length))) {
    if (!menu && spel.speler.harten) opnieuw(spel.nummer % kamers.length + 1, true);
    else opnieuw();
    wachtOpA = true;
  }
  startVast = start;
  aVast = a;
}

window.addEventListener('blur', () => {
  actief = false;
  muziekBijwerken();
  kortSchot = null;
  rolGevraagd = false;
  spel.speler.vx = spel.speler.vy = 0;
});
window.addEventListener('focus', () => {
  actief = true;
  muziekBijwerken();
  telStappen = maakKlok();
});

document.addEventListener('visibilitychange', muziekBijwerken);

function beeld(tijd) {
  spel.minderBeweging = minderBeweging.matches;
  const controllers = navigator.getGamepads?.() ?? [];
  const trekker = controllers.some(pad => pad?.connected && pad.buttons[6]?.pressed);
  if (actief && !proef && !menu && spel.speler.harten && trekker && !trekkerVast) rolGevraagd = true;
  trekkerVast = trekker;
  if (proef) {
    // Houd de klok ook tijdens het stilzetten bij. Anders springt de
    // animatie bij hervatten ineens een kwart seconde vooruit.
    const stappen = actief ? telStappen(tijd) : 0;
    if (proef.bewegen && stappen) {
      proef.stap(stappen, geluid.speel);
      proefGewijzigd = true;
    }
    // Alleen de losse schetsen kunnen na het openen nog binnenkomen.
    if (proefGewijzigd || proef.vergelijken) teken(spel, spel.effecten, trillen, menu, 0, proef);
    proefGewijzigd = false;
    requestAnimationFrame(beeld);
    return;
  }
  if (actief) controllerKnoppen(controllers);
  if (opening.stand !== 'spel') {
    const stappen = actief ? telStappen(tijd) : 0;
    for (let i = 0; i < stappen && opening.stand !== 'spel'; i++) {
      const acties = stapOpening(opening, spel.speler, spel.minderBeweging);
      spel.lichtTijd++;
      if (opening.stand === 'val') {
        spel.effecten.stap(acties);
        if (acties.length) geluid.speel(acties);
      }
    }
    rolGevraagd = false;
    opening.melding = muziek.melding;
    if (routes && opening.stand === 'titel') routes.toon(run, opening.melding);
    else teken(spel, spel.effecten, false, null, 0, null, run, opening);
    requestAnimationFrame(beeld);
    return;
  }
  if (actief && !menu && (spel.speler.harten || spel.presentatie)) {
    const richting = leesRichting(toetsen, controllers);
    const richten = spel.snackkaart || spel.hondenkaart || wachtOpTerug ? null : leesSchietrichting(toetsen, controllers, wachtOpA, schuin);
    // Na kamerkeuze wacht het spel op de eerste beweging of het eerste schot.
    if (!begonnen && (richting.x || richting.y || richten || kortSchot || rolGevraagd)) {
      begonnen = true;
      geluid.activeer();
    }
    const aantal = telStappen(tijd);
    for (let i = 0; i < aantal; i++) {
      if (!presentatieStap(spel, soort => geluid.speel([{ soort }]))) {
        if (spel.presentatie?.maaltijd) {
          kortSchot = null;
          rolGevraagd = false;
        }
        continue;
      }
      herstart = toetsen.has('R') ? herstart + 1 : 0;
      if (herstart >= herstartStappen) {
        opnieuw();
        break;
      }
      const mikken = richten ?? kortSchot;
      const wisselt = run?.overgang;
      const kaart = spel.snackkaart || spel.hondenkaart;
      const gebeurtenissen = run ? stapRun(run, richting, mikken, rolGevraagd)
        : begonnen ? speelStap(spel, richting, mikken, rolGevraagd) : null;
      if (!run && gebeurtenissen) {
        pakBlad(spel);
        for (const soort of spel.geluiden.splice(0)) gebeurtenissen.push({ soort });
      }
      if (!kaart && (spel.snackkaart || spel.hondenkaart)) toetsen.clear();
      kortSchot = null;
      rolGevraagd = false;
      if (wisselt) {
        if (gebeurtenissen.length) geluid.speel(gebeurtenissen);
        muziek.volg(run);
        if (spel !== run.spel) toonKamer(run.spel);
        else {
          spel.lichtTijd++;
          spel.effecten.stap(gebeurtenissen);
          if (wisselt.van) {
            if (wisselt.versus && !spel.minderBeweging) animeerVijanden(spel, begonnen);
            spel.pose = spel.animeer(null, false);
            if (spel.pose.voetstap) geluid.speel([{ soort: 'stap' }]);
          }
        }
        continue;
      }
      spel.lichtTijd++;
      animeerVijanden(spel, begonnen);
      animeerTako(spel.tako, spel.speler);
      spel.pose = spel.animeer(mikken, trillen, spel.druppels, spel.snackkaart && spel.balie);
      if (gebeurtenissen) {
        if (lamplicht && raakLampen(spel.lampen, gebeurtenissen, spel.lichtTijd, spel.gebied)) gebeurtenissen.push({ soort: 'doof' });
        if (spel.pose.voetstap) gebeurtenissen.push({ soort: 'stap' });
        spel.stof.stap(spel, !spel.minderBeweging);
        spel.effecten.stap(gebeurtenissen, spel);
        geluid.speel(gebeurtenissen);
      }
      if (run && spel !== run.spel) toonKamer(run.spel);
    }
  }
  teken(spel, spel.effecten, trillen, menu, herstart / herstartStappen, null, run);
  requestAnimationFrame(beeld);
}

const proefstand = opties.get('proef');
if (updates || kamers[proefnummer - 1] || ['items', 'combi'].includes(proefstand)) opening.stand = 'spel';
else canvas.setAttribute('aria-label', tekst.startmenu);
opnieuw(kamers[proefnummer - 1] ? proefnummer : undefined, true);
if (proefstand === 'combi') {
  for (const nr of combinatie) wisselItem(spel, nr);
  if (run) run.bord = 0;
}
if (run && proefstand === 'items') {
  const { x, y, meals } = spel.speler;
  run.bord = 0;
  Object.assign(spel.speler, { sleutels: 1, munten: 30 });
  spel.sieraden.add('tand').add('oorbel');
  // De vaste proef behoudt haar volgorde. De updateproef varieert ook
  // welke twee kleuren je ziet en aan welke kant de broccoli ligt.
  const doos = effect => {
    const kleuren = meals.map((m, i) => m.effect === effect ? i : -1).filter(i => i >= 0);
    return 'meal' + kleuren[updates ? run.seed % kleuren.length : 0];
  };
  const rechts = [doos('geluk'), doos('broccoli')];
  if (updates && run.seed % 2) rechts.reverse();
  for (const [soort, dx, dy] of [['tand', -62, 0], ['oorbel', -130, 0],
    [rechts[0], 62, 0], [rechts[1], 130, 0]]) {
    spel.buit.push({ soort, x: x + dx, y: y + dy });
  }
  for (const [nr, dx] of [[116, -68], [118, 68]]) {
    spel.bladen.push({ nr, x: x + dx, y: y + 71, plek: 'vies_hoekje' });
    run.gezien.add(nr);
  }
}
if (updates) {
  proef = updates.open(spel, run) ?? null;
  updates.toonBediening(proef);
}
if (run && spel !== run.spel) toonKamer(run.spel);
if (spel.nummer && opties.get('proef') === 'tako') {
  wisselItem(spel, 109);
  proef = maakProef();
  proef.druk('ARROWLEFT');
  proef.bewegen = true;
}
requestAnimationFrame(beeld);
