import { beginRit, rijStap } from './rit.js';
import { bijAuto, motorStap, zetAutoKlaar } from './auto.js';
import { autorit, doorgang, trap } from '../data/verdiepingen.js';
import { tegel } from '../data/instellingen.js';
import { baasgevecht, intro, introKlank } from '../data/bazen.js';
import { economie, winkel } from '../data/economie.js';
import { beginVoorraad, beloon, legNeer, betaal, economieStap, handel, kaartStap, vulKamer } from './economie.js';
import { speelStap } from './gevecht.js';
import { plaatsItems, pakBlad, laadBij, plaatsBlad } from './items.js';
import { richtIn } from './kamer.js';
import { kijkInKoelkast, koelkastStap, voorKoelkast } from './koelkast.js';
import { droogOp, verouderPlas } from './plassen.js';
import { uitgangen, maakRoute } from './verdieping.js';
import { doelCamera, trapPlek, volgCamera } from './vormen.js';
import { uniekeSieraden } from './beloningen.js';
import { bezoekKennel, haalMaatjeOp, hondenkaartStap, praatKennel, terugkomstStap, waarschuwBijDeur } from './kennel.js';

function bezoek(run, cel, deur) {
  const { verdieping, bezocht, tijd } = run;
  let spel = bezocht.get(cel);
  if (!spel) {
    spel = richtIn(verdieping, cel);
    vulKamer(spel, verdieping);
    plaatsItems(spel, verdieping, run.gezien);
    if (spel.winkel) uniekeSieraden(spel.sieraden, spel.winkel);
    bezocht.set(cel, spel);
  } else {
    const verstreken = tijd - spel.wegSinds;
    if (spel.auto?.aankomst) {
      spel.auto.tijd = doorgang.aankomen + doorgang.terugrijden;
      spel.auto.vertrokken = true;
    }
    spel.plassen = spel.plassen.filter(p => droogOp(p, verstreken));
  }
  spel.deuren = uitgangen(verdieping, cel, bezocht);
  if (spel.winkel) {
    spel.praatjes = run.praatjes ??= { seed: run.seed, over: [] };
    spel.groet = winkel.groetDuur;
    spel.gekocht = false;
    spel.juich = 0;
    spel.afscheid = 0;
    spel.balieVerlaten = false;
    spel.geluiden.push('welkom');
  }
  spel.gepakt.length = 0;
  spel.slotGehoord = false;
  spel.meldtijd = 0;
  spel.openen = 0;
  if (run.spel) {
    // Hartjes, uitrusting en wachttijden reizen mee. De oude kamer houdt
    // haar eigen positie voor het laatste beeld van de overgang.
    const plek = deur?.aankomst ?? spel.speler;
    spel.speler = {
      ...run.spel.speler, x: plek.x, y: plek.y,
      vx: 0, vy: 0, pas: 0, rol: null, knijp: 0, zwaai: null, spuit: null,
      looprichting: deur ? { x: deur.x, y: deur.y } : { x: 0, y: 1 },
    };
  }
  spel.camera = doelCamera(spel);
  spel.speler.papierGebruikt = false;
  run.spel = spel;
  if (spel.soort === 'kennel') bezoekKennel(run);
}

function beginVerdieping(run, index) {
  run.verdieping = run.route[index];
  run.bezocht = new Map();
  run.bord = doorgang.bord;
  bezoek(run, run.verdieping.start);
  run.spel.speler.gratis = {};
  haalMaatjeOp(run);
}

export function maakRun(seed, opties) {
  const run = { seed, route: maakRoute(seed, opties), tijd: 0, overgang: null, gezien: new Set() };
  beginVerdieping(run, 0);
  beginVoorraad(run.spel.speler, run.route[0].mealSeed);
  return run;
}

export function bijDeur(speler, deur) {
  const dx = speler.x - deur.ingang.x;
  const dy = speler.y - deur.ingang.y;
  return dx * deur.x + dy * deur.y >= tegel / 2 - speler.straal
    && dx * deur.x + dy * deur.y <= tegel / 2
    && Math.abs(dx * deur.y - dy * deur.x) <= doorgang.breedte / 2 - speler.straal;
}

// Alleen de oorspronkelijke bewoners beneden houden de uitgangen dicht.
export function bewaakt(spel) {
  return spel.vijanden.some(v => !v.vanBoven);
}

export function bijTrap(spel) {
  if (!spel.trap) return false;
  const { langs, dwars } = trapPlek(spel.trap, spel.speler);
  return Math.abs(dwars) <= trap.breedte / 2 && langs >= -tegel && langs <= trap.lengte + tegel;
}

export function bijSlot(spel) {
  return spel.deuren.find(d => d.slot && Math.hypot(d.ingang.x - spel.speler.x, d.ingang.y - spel.speler.y) <= economie.bedienen);
}

function openDeur(run, deur, forceer) {
  const { verdieping, bezocht, spel } = run;
  verdieping.open.add(deur.id);
  if (forceer) verdieping.geforceerd.add(deur.id);
  for (const kamer of [spel, bezocht.get(deur.doel)]) {
    if (kamer) kamer.deuren = uitgangen(verdieping, kamer.cel, bezocht);
  }
}

function forceerDeuren(run, knal) {
  const { verdieping, spel, bezocht } = run;
  for (const deur of uitgangen(verdieping, spel.cel, bezocht, true)) {
    const dx = deur.ingang.x + deur.x * tegel / 2 - knal.x;
    const dy = deur.ingang.y + deur.y * tegel / 2 - knal.y;
    if (Math.hypot(dx, dy) <= knal.straal) {
      if (!verdieping.open.has(deur.id) && (deur.soort === 'geheim' || deur.soort === 'supergeheim')) {
        spel.geluiden.push('ontdekt');
      }
      openDeur(run, deur, true);
    }
  }
}

export function interactie(run) {
  const { spel } = run;
  if (run.overgang || spel.ontsluiten || !spel.speler.harten || spel.speler.rol) return;
  if (spel.hondenkaart || handel(spel)) return;
  if (bijAuto(spel) && !spel.presentatie) {
    run.overgang = { soort: 'uitrijden', tijd: 0, duur: doorgang.uitrijden,
      passagier: spel.speler.maatje?.training ? null : spel.speler.maatje?.soort };
    return;
  }
  if (voorKoelkast(spel)) kijkInKoelkast(spel);
  else praatKennel(spel);
}

function etage(spel) {
  const { langs } = trapPlek(spel.trap, spel.speler);
  spel.boven = langs >= trap.lengte / 2;
  if (langs >= trap.lengte && spel.wacht.length) {
    // Dezelfde vloer en botsingen: een achtervolger moet zelf de trap af.
    spel.vijanden.push(...spel.wacht);
    spel.wacht = [];
  }
}

function doorlopen(run, deur) {
  const van = run.spel;
  const nieuw = !run.bezocht.has(deur.doel);
  van.wegSinds = run.tijd;
  const presentaties = { presentatie: van.presentatie, wachtrij: van.wachtrij };
  van.presentatie = van.wachtrij = undefined;
  van.druppels = [];
  van.slagen = [];
  van.tako = null;
  van.speler.laden = 0;
  bezoek(run, deur.doel, deur);
  Object.assign(run.spel, presentaties);
  const { speler } = run.spel;
  const versus = nieuw && run.spel.baas ? baasgevecht.versus : 0;
  if (versus) run.spel.baas.startOnder = deur.y > 0;
  // Leg de vloeren tijdelijk in één assenstelsel, met de twee muurdiktes
  // ertussen. Ook schuin aanlopen eindigt zo midden in de doorgang.
    const breedte = tegel + deur.muur + deur.overkant;
    const dx = deur.ingang.x + deur.x * breedte - deur.aankomst.x;
    const dy = deur.ingang.y + deur.y * breedte - deur.aankomst.y;
  speler.x = van.speler.x - dx;
  speler.y = van.speler.y - dy;
  run.overgang = {
    soort: 'doorlopen', van, deur, nieuw, dx, dy, tijd: 0,
    begin: { x: speler.x, y: speler.y },
    versus, duur: doorgang.lopen + (bewaakt(run.spel) ? doorgang.vallen : 0) + versus,
  };
}

export function deurStand(spel, wissel) {
  if (!bewaakt(spel)) return (spel.openen / doorgang.optrekken) ** 2;
  if (wissel?.soort !== 'doorlopen' || wissel.van === spel) return 1;
  const val = Math.max(0, (wissel.tijd - doorgang.lopen) / doorgang.vallen);
  if (val >= 1) return 1;
  // Versnellen, aanslaan en één korte terugslag tegen de aanslag.
  return val < 0.8 ? (val / 0.8) ** 2 : 1 - 0.08 * Math.sin((val - 0.8) * 5 * Math.PI);
}

function overgangStap(run, stuur, acties) {
  const wissel = run.overgang;
  if (wissel.soort === 'gang') rijStap(wissel, stuur, acties);
  else wissel.tijd++;
  if (wissel.soort === 'doorlopen') {
    const { speler } = run.spel;
    const { begin, deur } = wissel;
    const t = Math.min(1, wissel.tijd / doorgang.lopen);
    for (const as of ['x', 'y']) {
      const stap = deur[as] ? t : Math.min(1, t * 2);
      speler[as] = begin[as] + (deur.aankomst[as] - begin[as]) * stap;
    }
    run.spel.plassen = run.spel.plassen.filter(verouderPlas);
    if (wissel.versus) {
      const soort = introKlank(wissel.tijd - wissel.duur + wissel.versus, run.spel.baas.type);
      if (soort) acties.push({ soort });
      if (wissel.tijd === wissel.duur) run.spel.baas.startsein = intro.go;
    }
  }
  if (wissel.tijd < wissel.duur) return;
  if (wissel.soort === 'uitrijden') {
    run.overgang = beginRit(run, wissel.passagier);
  } else if (wissel.soort === 'gang') {
    beginVerdieping(run, run.verdieping.diepte);
    if (wissel.pech) {
      run.overgang = null;
      return;
    }
    zetAutoKlaar(run, true);
    run.spel.auto.schade = wissel.schade;
    if (wissel.score >= autorit.doel) {
      const p = run.spel.speler;
      legNeer(run.spel, [{ soort: wissel.beloning, ritprijs: true }], { x: p.x + 2 * tegel, y: p.y + tegel });
    }
    run.overgang = { soort: 'aankomen', tijd: 0, duur: doorgang.aankomen, passagier: wissel.passagier };
  } else run.overgang = null;
}

// Tijdens de overgang staat het gevecht stil, ook bij ingedrukte toetsen.
export function stapRun(run, lopen, richten, rol) {
  const { spel } = run;
  if (!spel.speler.harten) return [];
  run.tijd++;
  if (run.overgang) {
    const acties = [];
    if (!run.overgang.van && run.overgang.soort !== 'gang') motorStap(spel, run.overgang, acties);
    overgangStap(run, lopen?.y || richten?.y || 0, acties);
    return acties;
  }
  if (spel.snackkaart) return kaartStap(spel);
  if (spel.hondenkaart) return hondenkaartStap(spel);
  if (spel.naarBuiten) {
    doorlopen(run, spel.naarBuiten);
    spel.naarBuiten = null;
    return [];
  }
  if (spel.ontsluiten) {
    const slot = spel.ontsluiten;
    slot.tijd++;
    if (slot.tijd === doorgang.sleutel) return [{ soort: 'schuif' }];
    if (slot.tijd >= doorgang.sleutel + doorgang.optrekken) {
      spel.ontsluiten = null;
      doorlopen(run, spel.deuren.find(d => d.id === slot.id));
    }
    return [];
  }
  if (run.bord) run.bord = lopen.x || lopen.y || richten || rol ? 0 : run.bord - 1;
  const gevecht = bewaakt(spel);
  const bovenGevecht = spel.vijanden.some(v => v.vanBoven);
  if (spel.baas?.startsein) spel.baas.startsein--;
  const acties = speelStap(spel, lopen, richten, rol);
  motorStap(spel, null, acties);
  terugkomstStap(spel, acties);
  for (const actie of acties) if (actie.ragout) forceerDeuren(run, actie);
  economieStap(spel);
  pakBlad(spel);
  for (const soort of spel.geluiden.splice(0)) acties.push({ soort });
  if (spel.snackkaart || !spel.speler.harten) return acties;
  if (bovenGevecht && !spel.vijanden.some(v => v.vanBoven) && !spel.bovenBeloond) {
    laadBij(spel.speler, spel.trap.boven.delen.length > 1 ? 2 : 1);
    beloon(spel, true);
  }
  if (spel.kast) koelkastStap(spel, lopen.x || lopen.y || richten || rol);
  volgCamera(spel);
  if (spel.trap) etage(spel);
  if (gevecht) {
    if (!bewaakt(spel)) spel.openen = doorgang.optrekken;
    if (!spel.vijanden.length && spel.speler.harten && spel.soort === 'baas') {
      if (run.verdieping.diepte < run.route.length) zetAutoKlaar(run);
      else spel.einde = true;
    }
    if (!bewaakt(spel)) {
      if (spel.bladen && !spel.beloond) {
        laadBij(spel.speler, run.verdieping.groepen.has(spel.cel) ? 2 : 1);
        if (spel.soort === 'baas') plaatsBlad(spel, 'baas');
      }
      if (spel.buit) beloon(spel, false);
      return acties;
    }
    if (!spel.deuren.some(d => d.geforceerd)) return acties;
  }
  if (spel.openen && --spel.openen > 0) return acties;
  if (spel.boven || (spel.trap && trapPlek(spel.trap, spel.speler).langs > 0)) return acties;
  if (!spel.gebrul && spel.deuren.some(d => d.soort === 'baas' && run.verdieping.kamers.get(d.doel)?.bewoner &&
      Math.hypot(d.ingang.x - spel.speler.x, d.ingang.y - spel.speler.y) <= baasgevecht.brulAfstand)) {
    spel.gebrul = true;
    acties.push({ soort: 'brul' });
  }
  // Begin de reactie al bij de laatste passen, voordat het beeld wegschuift.
  if (spel.winkel) {
    const vertrekt = !spel.gekocht && spel.deuren.some(d => d.x * lopen.x + d.y * lopen.y > 0 &&
      Math.hypot(d.ingang.x - spel.speler.x, d.ingang.y - spel.speler.y) < 1.5 * tegel);
    spel.afscheid = vertrekt ? spel.afscheid + 1 : 0;
  }
  const deur = spel.deuren.find(d => (!gevecht || d.geforceerd)
    && bijDeur(spel.speler, d) && d.x * lopen.x + d.y * lopen.y > 0);
  if (deur?.slot) {
    if (betaal(spel.speler, 'sleutels')) {
      openDeur(run, deur, false);
      spel.ontsluiten = { id: deur.id, tijd: 0 };
      acties.push({ soort: 'slot' });
    } else if (!spel.slotGehoord) acties.push({ soort: 'dicht' });
  } else if (deur && !spel.wachtBijDeur && !waarschuwBijDeur(spel, deur)) doorlopen(run, deur);
  const wacht = spel.wachtBijDeur;
  if (wacht && wacht.x * lopen.x + wacht.y * lopen.y <= 0) spel.wachtBijDeur = null;
  spel.slotGehoord = !!deur?.slot;
  return acties;
}
