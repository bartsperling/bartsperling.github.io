import { economie as e, waren, winkel } from '../data/economie.js';
import { doorgang } from '../data/verdiepingen.js';
import { baasgevecht } from '../data/bazen.js';
import { rng } from '../referentie/verdieping.js';
import { held, kamer, tegel, vloer } from '../data/instellingen.js';
import { herbereken, laadBij, ontvangItem, ruilblad } from './items.js';
import { toonVondst } from './presentatie.js';
import { perNummer } from '../data/itemregels.js';
import { assortiment, kamerBuit, schatkamer, verdeelMeals, uniekeSieraden } from './beloningen.js';
import { raakSpeler } from './groente.js';
import { tegelMidden } from './obstakels.js';
import { deelOp, verschoven } from './vormen.js';
import { uitgangen } from './verdieping.js';
import { begroet, praatStap, verder } from './praatje.js';

const afstand = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const midden = { x: vloer.x + vloer.breedte / 2, y: vloer.y + vloer.hoogte / 2 };

export function beginVoorraad(speler, seed) {
  Object.assign(speler, e.start, { muntNummer: 0, meals: verdeelMeals(seed), gegeten: [] });
}

export function betaal(speler, teller) {
  if (speler.gratis[teller]) return true;
  if (!speler[teller]) return false;
  speler[teller]--;
  return true;
}

export function meld(spel, tekst) {
  spel.melding = tekst;
  spel.meldtijd = e.melding;
}

// Zoek in het deel waar je staat, ook in een grote kamer. Vermijd de
// randen, bezette vakken en de voeten van de speler bij het neerleggen.
export function legNeer(spel, inhoud, doel, deel = { dx: 0, dy: 0 }) {
  const vrij = [];
  for (let rij = 0; rij < kamer.rijen; rij++) for (let kolom = 0; kolom < kamer.kolommen; kolom++) {
    const plek = verschoven(tegelMidden({ kolom, rij }), deel);
    if (spel.obstakels.some(o => o.x === plek.x && o.y === plek.y)) continue;
    if (spel.auto && afstand(spel.auto, plek) < doorgang.auto.bereik + tegel / 2) continue;
    if (spel.buit.some(b => afstand(b, plek) < tegel)) continue;
    if (spel.bladen?.some(b => afstand(b, plek) < tegel)) continue;
    const rand = !rij || !kolom || rij === kamer.rijen - 1 || kolom === kamer.kolommen - 1;
    const dichtbij = afstand(spel.speler, plek) <= e.pakken;
    vrij.push({ plek, score: afstand(doel, plek) + (rand ? tegel : 0) + (dichtbij ? vloer.breedte : 0) });
  }
  vrij.sort((a, b) => a.score - b.score);
  for (const [i, vondst] of inhoud.entries()) spel.buit.push({ ...vondst, ...vrij[i].plek });
}

export function vulKamer(spel, verdieping) {
  spel.sieraden = verdieping.sieraden ??= new Set();
  spel.buit = [];
  spel.bommen = [];
  spel.buitSeed = verdieping.kamers.get(spel.cel).buitSeed;
  if (spel.soort === 'winkel') {
    spel.winkel = assortiment(verdieping.winkelSeed);
    spel.obstakels.gebied = winkel.vloer;
    // Houd de gewone deur aan de bovenkant bereikbaar.
    const deuren = uitgangen(verdieping, spel.cel, undefined, true);
    const boven = deuren.some(d => d.y < 0);
    const kant = boven ? (deuren.some(d => d.x < 0) ? 1 : -1) : 0;
    spel.balie = kant
      ? { x: midden.x + kant * (winkel.vloer.breedte / 2 - winkel.zijruimte), y: midden.y, kant }
      : { x: midden.x, y: winkel.vloer.y + winkel.achterruimte, kant };
    // Reserveer ook het strookje achter de toonbank voor Patatty-Chan.
    for (const i of [-0.5, 0.5]) {
      for (const af of [0, tegel]) {
        const x = kant ? spel.balie.x + kant * af : midden.x + i * tegel;
        const y = kant ? midden.y + i * tegel : spel.balie.y - af;
        spel.obstakels.push({ x, y, naam: 'Kast', teken: '#', balie: true, blokkeertSchot: true });
      }
    }
  }
  if (spel.soort === 'geheim' || spel.soort === 'supergeheim') {
    const inhoud = schatkamer(spel.soort, spel.buitSeed);
    uniekeSieraden(spel.sieraden, inhoud);
    legNeer(spel, inhoud, midden);
  }
}

export function beloon(spel, boven) {
  const sleutel = boven ? 'bovenBeloond' : 'beloond';
  if (spel[sleutel] || !spel.speler.harten) return;
  spel[sleutel] = true;
  if (spel.baas) {
    const aantal = rng(spel.buitSeed)() < baasgevecht.kansTweedeHart ? 2 : 1;
    const harten = Array.from({ length: aantal }, () => ({ soort: 'hart', baashart: true }));
    legNeer(spel, harten, { x: midden.x - 3 * tegel, y: midden.y });
    return;
  }
  const buit = kamerBuit(boven ? ~spel.buitSeed : spel.buitSeed, spel.speler);
  if (!buit) return;
  uniekeSieraden(spel.sieraden, [buit]);
  const delen = spel.gebied?.delen.filter(d => !!d.boven === boven);
  const hier = spel.gebied && deelOp(spel.gebied, spel.speler);
  const deel = delen?.includes(hier) ? hier : delen?.[0];
  const doel = deel ? verschoven(midden, deel) : midden;
  legNeer(spel, [buit], doel, deel);
  meld(spel, 'BELONING - ' + waren[buit.soort].naam);
}

export function bijBalie(spel) {
  if (!spel.balie) return false;
  const dx = spel.speler.x - spel.balie.x;
  const dy = spel.speler.y - spel.balie.y;
  const naar = spel.balie.kant ? -spel.balie.kant * dx : dy;
  const langs = Math.abs(spel.balie.kant ? dy : dx);
  // De middenlijn tussen twee tegenoverliggende deuren blijft vrij.
  const ruimte = spel.balie.kant ? winkel.zijruimte : winkel.achterruimte;
  const bereik = Math.min(winkel.afstand, winkel.vloer.breedte / 2 - ruimte - winkel.vrijPad);
  return naar >= 0 && naar <= bereik && langs <= winkel.breedte / 2;
}

function openKaart(spel) {
  const eerste = spel.winkel.findIndex(w => !w.verkocht);
  spel.groet = spel.meldtijd = 0;
  spel.snackkaart = {
    praatje: begroet(spel.praatjes), keuze: Math.max(0, eerste),
    tijd: 0, terug: false, wissel: 0, fout: 0, kijk: 0,
  };
  spel.speler.vx = spel.speler.vy = spel.speler.pas = spel.speler.knijp = 0;
  spel.afscheid = 0;
}

export function kaartStap(spel) {
  const kaart = spel.snackkaart;
  if (kaart.terug) {
    if (--kaart.tijd <= 0) {
      spel.snackkaart = null;
      spel.balieVerlaten = true;
    }
  } else if (kaart.praatje) {
    praatStap(kaart, spel.geluiden);
  } else {
    kaart.tijd = Math.min(winkel.overgang, kaart.tijd + 1);
    if (kaart.wissel) kaart.wissel--;
    if (kaart.fout) kaart.fout--;
    if (spel.juich) spel.juich--;
    const doel = kaart.keuze - (spel.winkel.length - 1) / 2;
    kaart.kijk += (doel - kaart.kijk) * 0.18;
  }
  return spel.geluiden.splice(0).map(soort => ({ soort }));
}

export function bedienKaart(spel, actie) {
  const kaart = spel.snackkaart;
  if (!kaart || kaart.terug) return;
  if (actie === 'terug') {
    kaart.terug = true;
    spel.geluiden.push('kaart');
    return;
  }
  if (kaart.praatje) {
    if (actie === 'koop') verder(kaart, spel.geluiden);
    return;
  }
  if (kaart.tijd < winkel.overgang) return;
  if (actie === 'koop') {
    const waar = spel.winkel[kaart.keuze];
    if (waar.verkocht || bezwaar(spel.speler, waar)) {
      kaart.fout = winkel.afwijzing;
      spel.geluiden.push('dicht');
      return;
    }
    spel.speler.munten -= waar.prijs;
    waar.verkocht = true;
    spel.gekocht = true;
    spel.juich = winkel.juichen;
    kaart.fout = 0;
    // Bij ruilen valt de oude bon of het oude sieraad bij je voeten.
    if (waar.nr) ontvangItem(spel, waar);
    else ontvang(spel, { ...waar, x: spel.speler.x, y: spel.speler.y });
  } else if (actie === 'links' || actie === 'rechts') {
    const n = spel.winkel.length;
    kaart.keuze = (kaart.keuze + n + (actie === 'links' ? -1 : 1)) % n;
    kaart.wissel = winkel.keuzeDuur;
    kaart.fout = 0;
    spel.geluiden.push('kiezen');
  }
}

export function bijBuit(spel) {
  if (!spel.buit?.length) return;
  return spel.buit?.filter(b => afstand(b, spel.speler) <= e.pakken)
    .sort((a, b) => afstand(a, spel.speler) - afstand(b, spel.speler))[0];
}

export function bezwaar(speler, vondst) {
  if (vondst.nr === 109 && speler.maatje) return 'JE HEBT AL EEN MAATJE';
  if (vondst.nr) return vondst.prijs > speler.munten ? 'NOG ' + (vondst.prijs - speler.munten) + ' M NODIG' : undefined;
  const { teller, waarde, onbeperkt, lading, slot, vak } = waren[vondst.soort];
  if (lading && !speler.actief) return 'ACTIEF ITEM NODIG';
  if (lading && speler.actief.lading >= perNummer.get(speler.actief.nr).lading) return 'AL OPGELADEN';
  if (slot && !speler.sleutels && !speler.gratis.sleutels) return 'SLEUTEL NODIG';
  if (vondst.soort === 'hart' && speler.harten >= (speler.maxHarten ?? held.harten)) return 'HARTEN VOL';
  if (teller && (onbeperkt ? speler.gratis[teller] : speler[teller] >= e.maximum)) return 'VOORRAAD VOL';
  if (vondst.prijs && teller && speler[teller] + waarde > e.maximum) return 'TE WEINIG PLEK';
  if (vak === 'sieraad' && speler.sieraad === vondst.soort) return 'DRAAG JE AL';
  if (vondst.prijs > speler.munten) return 'NOG ' + (vondst.prijs - speler.munten) + ' M NODIG';
}

function ontvang(spel, vondst) {
  const { speler } = spel;
  const { soort } = vondst;
  const { naam, teller, waarde, onbeperkt, vak, uitleg } = waren[soort];
  if (vak) {
    if (speler[vak]) spel.buit.push({ soort: speler[vak], x: vondst.x, y: vondst.y });
    speler[vak] = soort;
  } else if (teller) {
    let extra = vondst.dubbeleBuit ? 2 * waarde : waarde;
    if (teller === 'munten' && speler.sieraad === 'tand') {
      speler.muntNummer++;
      if (speler.muntNummer % e.tandNa === 0) extra *= 2;
    }
    if (onbeperkt) speler.gratis[teller] = true;
    else speler[teller] = Math.min(e.maximum, speler[teller] + extra);
  } else if (soort === 'hart') speler.harten = Math.min(speler.maxHarten ?? held.harten, speler.harten + (vondst.herstel ?? waarde));
  else if (waren[soort].lading) laadBij(speler, Math.ceil(waren[soort].lading * perNummer.get(speler.actief.nr).lading));
  else if (vondst.inhoud) {
    if (waren[soort].slot) betaal(speler, 'sleutels');
    legNeer(spel, vondst.inhoud, vondst, spel.gebied && deelOp(spel.gebied, vondst));
  }
  if (vak || onbeperkt) {
    if (vondst.prijs) spel.geluiden.push('kassa');
    return toonVondst(spel, vondst);
  }
  const geluid = teller === 'munten' ? soort : teller ?? soort;
  spel.geluiden.push(vondst.prijs ? 'kassa' : geluid);
  if (!vondst.prijs) spel.gepakt.push({ ...vondst, tijd: 0, duur: vondst.inhoud ? e.uitpakken : e.oppakken });
  meld(spel, naam + (uitleg ? ' - ' + uitleg : ''));
}

function pak(spel, vondst) {
  spel.buit.splice(spel.buit.indexOf(vondst), 1);
  ontvang(spel, vondst);
}

export function handel(spel) {
  const { speler } = spel;
  if (!speler.harten || speler.rol) return false;
  if (spel.snackkaart) {
    bedienKaart(spel, 'koop');
    return true;
  }
  const buit = bijBuit(spel);
  if (buit && !bezwaar(speler, buit)) {
    pak(spel, buit);
    return true;
  }
  const blad = ruilblad(spel);
  if (blad) {
    ontvangItem(spel, blad);
    return true;
  }
  if (bijBalie(spel) && !spel.bommen.length) {
    openKaart(spel);
    return true;
  }
  if (buit) spel.geluiden.push('dicht');
  return false;
}

export function economieStap(spel) {
  if (spel.meldtijd) spel.meldtijd--;
  if (spel.groet) spel.groet--;
  if (spel.juich) spel.juich--;
  if (spel.gepakt.length) spel.gepakt = spel.gepakt.filter(b => ++b.tijd < b.duur);
  if (!spel.speler.harten) return;
  if (spel.winkel) {
    if (!bijBalie(spel)) spel.balieVerlaten = false;
    else if (!spel.balieVerlaten && !spel.speler.rol && !spel.bommen.length) {
      openKaart(spel);
      return;
    }
  }
  const buit = bijBuit(spel);
  if (!buit || bezwaar(spel.speler, buit)) return;
  // Een koelbox openen of iets omruilen vraagt een bewuste druk op E.
  const { slot, vak } = waren[buit.soort];
  if (!slot && !(vak && spel.speler[vak])) pak(spel, buit);
}

const effecten = { vol: 'ALLE HARTEN VOL', geluk: 'GELUK OMHOOG', broccoli: 'VERBORGEN BROCCOLI' };
export function bonTekst(speler) {
  const bon = waren[speler.bon];
  const meal = speler.meals[bon.meal];
  return meal?.bekend ? effecten[meal.effect] : bon.uitleg ?? bon.naam;
}

export function gebruikBon(run) {
  const { spel } = run;
  const { speler } = spel;
  if (!speler.bon || run.overgang || spel.ontsluiten || spel.snackkaart || spel.hondenkaart || !speler.harten) return;
  const { verdubbel, meal, naam } = waren[speler.bon];
  const doos = speler.meals[meal];
  const harten = speler.harten;
  if (verdubbel) speler[verdubbel] = Math.min(e.maximum, 2 * speler[verdubbel]);
  else if (!doos || doos.effect === 'vol') speler.harten = speler.maxHarten ?? held.harten;
  else if (doos.effect === 'geluk') {
    speler.gegeten.push({ mod: { geluk: e.gelukPerMeal } });
    herbereken(speler);
  } else if (doos.effect === 'broccoli') raakSpeler(speler, 'Verborgen broccoli', [], e.broccoliSchade);
  if (doos) {
    doos.bekend = true;
    toonVondst(spel, { soort: speler.bon, beschermd: doos.effect === 'broccoli' && speler.harten === harten }, doos.effect);
  } else {
    meld(spel, naam);
    spel.geluiden.push('gebruiken');
  }
  speler.bon = null;
}
