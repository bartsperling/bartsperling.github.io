import ontwerp from '../data/pixelart.json' with { type: 'json' };
import soorten from '../data/vijanden.json' with { type: 'json' };
import { animatie, held, rol, scherm, signalen, tegel, treffer } from '../data/instellingen.js';
import { tegelsVoor } from './aansluiten.js';
import { tekst } from '../data/teksten.js';
import { schrijf } from './letters.js';
import { alleNamen, leesPlaatje, plaatje, sprite } from './plaatjes.js';
import { economie, waren, winkel } from '../data/economie.js';
import { doorgang } from '../data/verdiepingen.js';
import { patatty } from './economie.js';
import { tekenHuiskamer } from './huiskamer.js';
import { tekenKennel, lizaPose } from './kennel.js';
import { tekenVondst, vondsten } from './vondsten.js';
import { tekenItem, tekenBladen } from './items.js';
import { tekenPresentatie } from './presentatie.js';
import { presentatie } from '../spelregels/presentatie.js';
import { hapTako, maatjesPose, pasTako, raapTako, remTako, rustTako, schrikTako, tekenTako } from './tako.js';
import { honden, kennel } from '../data/kennel.js';
import { items, tuning } from '../data/itemregels.js';
import { proefHouding, tekenHouding } from './houding.js';
import { rolbeeld, tekenPose, tekenSpeler, trefferPose } from './frietchinees.js';
import { vijandPose } from './groente.js';
import { eiLaag, eiSchaduw, tekenEi, tekenRestEi, tekenScherven } from './bazen.js';
import { tekenVersus } from './versus.js';
import { inzakken, valBernard } from './baasposes.js';
import { tekenGolf, tekenVal, tekenVliegen } from './bernard.js';
import { tekenUiStof, tekenUiVal } from './snarlsjel.js';
import { uiValDuur } from './uiposes.js';
import { pus, tekenLek, tekenPuist } from './puist.js';
import { intro, introKlank, bernard, eierbrij, snarlsjel } from '../data/bazen.js';
import { bloedplas, bloedwolk, maakKippenbloed } from './kippenbloed.js';
import { maakPop, tekenPop } from './uiteen.js';
import { tekenVijand } from './figuren.js';
import { gebaarDuur } from './rust.js';

const { proef } = tekst;
const herhaling = intro.start + intro.go + 24;
const midden = scherm.breedte / 2;
const room = '#f6e6c0', goud = '#ffd23f', inkt = '#1a1014';
const schetsen = new Map();
const perBlad = 12;
const stroken = Object.keys(ontwerp.stroken).filter(s => s !== 'schrik');
const lopen = ontwerp.richtingen.map(([naam]) => naam);
const knijpen = ontwerp.richtingen.map(([, naam]) => naam);
const kamerreeksen = Object.keys(ontwerp.kamerstroken);
const treffers = ['frietchinees', ...Object.keys(ontwerp.plaatjes).filter(s => ontwerp.plaatjes[s].vijand)];
const laatsteSchot = treffers.filter(s => s !== 'frietchinees' && s !== 'tomaat');
const bladen = [
  ['LOPEN', lopen.filter((_, i) => i % 2 === 0)],
  ['SCHUIN LOPEN', lopen.filter((_, i) => i % 2)],
  ['KNIJPEN', knijpen.filter((_, i) => i % 2 === 0)],
  ['SCHUIN KNIJPEN', knijpen.filter((_, i) => i % 2)],
  ['IN RUST', ['rust', ...animatie.gebaren]],
  ['DRAAIEN EN ROLLEN', ['draai', 'schrik', ...stroken.filter(s => s.startsWith('rol-'))]],
  ['SOLDAAT EN PREI', kamerreeksen.filter(s => /^(broccoli|prei)-/.test(s))],
  ['WORTEL, TOMAAT EN SMOOTHIE', kamerreeksen.filter(s => !/^(broccoli|prei)-/.test(s))],
  ['VOORRAADKAST', Object.keys(ontwerp.decor)],
  ['LAATSTE SCHOT', laatsteSchot],
  ['GERAAKT', treffers],
  ['PATATTY-CHAN'],
  ['EIERBRIJ'],
  ['VERSUS', eierbrij],
  ['BERNARD'],
  ['VERSUS BERNARD', bernard],
  ['SNARLSJEL'],
  ['VERSUS SNARLSJEL', snarlsjel],
  ['MAATJES'],
  ['LOEIHETE SPATEL'],
  ['KENNEL'],
  ['VONDSTEN'],
  ['OPPAKKEN EN ETEN'],
  ['ITEMS EN LAAGJES'],
  ['TAKO'],
];
const titels = {
  opzij: 'LINKS', 'knijp-opzij': 'RECHTS', 'schuin-omlaag': 'RECHTSONDER',
  'schuin-omhoog': 'RECHTSBOVEN', 'knijp-schuin-omhoog': 'RECHTSBOVEN',
};

// De voorstellen blijven apart van de plaatjes waarmee je speelt.
function laadSchetsen() {
  for (const titel of proef.reeksen.flat()) {
    const naam = titel[0].toLowerCase();
    if (schetsen.has(naam)) continue;
    schetsen.set(naam, null);
    leesPlaatje('./art/bron/proef/' + naam + '.png', ontwerp.plaatjes.frietchinees.maat)
      .then(beeld => schetsen.set(naam, beeld));
  }
}

export function maakProef(titel) {
  const namen = alleNamen();
  const stand = {
    namen, blad: 0, vergelijken: false, bewegen: false, tijd: 0,
    get overzichten() { return Math.ceil(namen.length / perBlad); },
    get duel() {
      const blad = bladen[this.blad - this.overzichten];
      return !this.vergelijken && blad?.[0].startsWith('VERSUS') ? blad[1] : null;
    },
    get versus() { return Boolean(this.duel); },
    stap(aantal, speel) {
      for (let i = 0; i < aantal; i++) {
        this.tijd++;
        const soort = this.versus && introKlank(this.tijd % herhaling, this.duel);
        if (soort) speel([{ soort }]);
      }
    },
    get aantal() { return this.vergelijken ? proef.reeksen.length : this.overzichten + bladen.length; },
    druk(toets) {
      if (toets === 'C') {
        this.vergelijken = !this.vergelijken;
        if (this.vergelijken) laadSchetsen();
        this.blad = 0;
      }
      if (toets === ' ') this.bewegen = !this.bewegen;
      if (toets === 'ARROWUP' || toets === 'ARROWDOWN') {
        this.bewegen = false;
        this.tijd = Math.max(0, this.tijd + (toets === 'ARROWUP' ? 1 : -1));
      }
      if (toets === 'ARROWLEFT') this.blad = (this.blad + this.aantal - 1) % this.aantal;
      if (toets === 'ARROWRIGHT') this.blad = (this.blad + 1) % this.aantal;
      if (['C', 'ARROWLEFT', 'ARROWRIGHT'].includes(toets)) this.tijd = 0;
    },
  };
  const blad = bladen.findIndex(([kop]) => kop === titel);
  if (blad >= 0) {
    stand.blad = stand.overzichten + blad;
    stand.bewegen = true;
  }
  return stand;
}

function soortVan(naam) {
  return soorten.find(s => s.naam.toLowerCase().replaceAll(' ', '-') === naam);
}

function proefvijand(naam, tel = Infinity) {
  const soort = soortVan(naam);
  const v = { naam, x: 0, y: 15, fase: 'rust', tijd: 0, slag: 0, spel: soort.spel,
    signaal: signalen[soort.aankondiging], duwX: 0.65, duwY: 0,
    flits: tel < 0 ? 0 : Math.max(0, treffer.flitsStappen - tel),
    pose: { t: 50, raak: tel < 0 ? Infinity : tel - 1, slag: 1 } };
  v.pose = vijandPose(v, { x: 0, y: 0 }, false);
  return v;
}

function reserve(naam, gegevens) {
  const vel = document.createElement('canvas');
  vel.width = vel.height = 32;
  const ctx = vel.getContext('2d');
  const soort = soortVan(naam);
  const kleur = soort?.spel?.kleuren[0] ?? '#' + (gegevens.kleur ?? 'ffd23f');
  ctx.fillStyle = inkt;
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = kleur;
  ctx.fillRect(2, 2, 28, 28);
  schrijf(ctx, gegevens.letter ?? naam[0].toUpperCase(), 16, 9, 2, inkt);
  return vel;
}

function toon(ctx, beeld, x, voet, houding, schaal = 1) {
  ctx.save();
  ctx.translate(x, voet);
  ctx.scale(schaal, schaal);
  tekenHouding(ctx, beeld, houding.pas, houding.druk);
  ctx.restore();
}

export function maakTestkamer(ctx, achtergrond, vlak, toets) {
  const blokken = new Map();
  function blok(naam) {
    if (!blokken.has(naam)) blokken.set(naam, reserve(naam, ontwerp.plaatjes[naam] ?? {}));
    return blokken.get(naam);
  }

  // De wachthoudingen op het overzicht komen uit dezelfde klok als het gevecht.
  const rust = new Map();
  function wacht(naam, tijd, x, y) {
    if (!rust.has(naam)) rust.set(naam, proefvijand(naam));
    const v = rust.get(naam);
    v.pose = { t: tijd, slag: tijd % (v.spel.slag ?? 1) };
    v.pose = vijandPose(v, { x, y }, false);
    ctx.save();
    ctx.translate(x, y - 7);
    tekenVijand(ctx, v);
    ctx.restore();
  }

  function overzicht(stand, houding) {
    ctx.drawImage(achtergrond, 0, 0);
    schrijf(ctx, proef.titel, midden, 10, 2, room);
    schrijf(ctx, '1X', 40, 154, 2, goud);
    schrijf(ctx, 'SPELMAAT', 40, 177, 1, room);
    schrijf(ctx, '24', 600, 154, 2, goud);
    schrijf(ctx, 'KLEUREN', 600, 177, 1, room);
    const begin = stand.blad * perBlad;
    const namen = stand.namen.slice(begin, begin + perBlad);
    namen.forEach((naam, i) => {
      const gegevens = ontwerp.plaatjes[naam] ?? {};
      const beeld = plaatje(naam);
      const rij = Math.floor(i / 6);
      const aantal = Math.min(6, namen.length - rij * 6);
      const x = midden + (i % 6 - (aantal - 1) / 2) * 68;
      const y = 135 + 98 * rij;
      if (naam === 'vloer') vlak(x - 17, y - 33, 34, 34, inkt);
      if (gegevens.vijand && beeld && stand.bewegen) wacht(naam, stand.tijd, x, y);
      else if (naam === 'frietchinees' && beeld && stand.bewegen) {
        const actie = stroken[Math.floor(stand.tijd / animatie.proef.reeks) % stroken.length];
        voorbeeld(actie, stand.tijd % animatie.proef.reeks, x, y);
      } else toon(ctx, beeld ?? blok(naam), x, y, gegevens.vast ? {} : houding);
      const titel = gegevens.titel ?? naam.toUpperCase().slice(0, 11);
      const breedte = Math.max(62, 6 * titel.length + 2);
      vlak(x - breedte / 2, y + 5, breedte, 24, '#1a1014cc');
      schrijf(ctx, titel, x, y + 8, 1, room);
      schrijf(ctx, beeld ? beeld.width + 'X' + beeld.height : proef.blok, x, y + 19, 1, beeld ? '#9fd14b' : goud);
    });
    ontwerp.palet.forEach((kleur, i) => vlak(midden - 192 + i * 16, 273, 15, 10, '#' + kleur));
  }

  function voorbeeld(naam, tijd, x, voet) {
    let beeld;
    if (naam.startsWith('knijp-')) beeld = animatie.schot[tijd % animatie.proef.schot] ?? 0;
    else if (naam === 'rust') beeld = animatie.knipper[tijd % animatie.proef.reeks] ?? 0;
    else if (animatie.gebaren.includes(naam)) beeld = 0;
    else if (naam.startsWith('rol-')) beeld = rolbeeld(naam, Math.min(rol.duur - 1, tijd % rol.wachten));
    else if (naam === 'draai') beeld = Math.floor(tijd / animatie.draaiRust) % ontwerp.stroken.draai.aantal;
    else beeld = Math.floor(tijd / animatie.proef.pas) % ontwerp.stroken[naam].aantal;
    ctx.save();
    ctx.translate(x, voet);

    const pose = { naam, beeld };
    if (animatie.gebaren.includes(naam)) {
      pose.adem = 0;
      pose.tijd = tijd % (gebaarDuur(naam) + 32);
      if (pose.tijd >= gebaarDuur(naam)) pose.tijd = 0;
    }
    if (naam.startsWith('rol-') && tijd % rol.wachten < rol.duur) {
      pose.richting = naam === 'rol-opzij' ? { x: 1, y: 0 } : { x: 0, y: 1 };
      pose.rol = tijd % rol.wachten + 1;
      pose.rek = true;
    }
    if (!tekenPose(ctx, pose)) ctx.drawImage(blok('frietchinees'), -16, -32);
    ctx.restore();
  }

  function kamerRij(naam, tijd, y) {
    const strook = plaatje(naam);
    const titel = naam.replace('broccoli-', 'B-').replace('smoothie-', 'S-').toUpperCase();
    schrijf(ctx, titel, 54, y - 4, 1, room);
    if (!strook) return toon(ctx, blok(naam), midden, y + 16, {});
    const { aantal } = ontwerp.kamerstroken[naam];
    const maat = strook.height;
    const stap = naam.endsWith('-draai') ? animatie.draaiRust : animatie.proef.pas;
    for (let i = 0; i <= aantal; i++) {
      const los = i === aantal;
      const beeld = los ? Math.floor(tijd / stap) % aantal : i;
      const x = los ? 601 : 130 + i * 58;
      ctx.drawImage(strook, beeld * maat, 0, maat, maat, x - maat / 2, y - maat / 2, maat, maat);
    }
  }

  const voorbeelden = new Map();
  function uitElkaar(naam, tijd, y) {
    schrijf(ctx, ontwerp.plaatjes[naam].titel, 42, y - 4, 1, room);
    if (!voorbeelden.has(naam)) {
      const v = proefvijand(naam);
      voorbeelden.set(naam, { v, pop: maakPop(v) });
    }
    const { v, pop } = voorbeelden.get(naam);
    const nu = Math.floor(tijd / 2) % (treffer.popDuur + 25) - 13;
    [-1, 0, 3, 7, 12, nu].forEach((tel, i) => {
      ctx.save();
      ctx.translate(105 + i * 94, y + 6);
      if (tel < 0) {
        ctx.translate(0, v.y);
        tekenVijand(ctx, v);
      } else tekenPop(ctx, pop, tel);
      ctx.restore();
    });
  }

  function trefferRij(naam, tijd, y) {
    const gegevens = ontwerp.plaatjes[naam];
    schrijf(ctx, gegevens.titel, 54, y - 4, 1, room);
    // Links acht momenten. Rechts speelt dezelfde reactie vertraagd af.
    const nu = Math.floor(tijd / 3) % 35 - 8;
    [Infinity, 0, 2, 4, 6, 8, 10, 11, nu].forEach((tel, i) => {
      const x = i === 8 ? 601 : 130 + i * 58;
      ctx.save();
      ctx.translate(x, y + 21);
      if (gegevens.vijand) {
        const v = proefvijand(naam, tel);
        ctx.translate(0, v.spel.vliegt ? 1 : -7);
        tekenVijand(ctx, v);
      } else {
        const pose = trefferPose({ naam: 'draai', beeld: 0 }, 0, tel < 0 ? Infinity : tel);
        ctx.translate(0, -held.straal);
        if (!tekenSpeler(ctx, {}, pose)) ctx.drawImage(blok(naam), -16, -24);
      }
      ctx.restore();
    });
  }

  const voorwerpen = [];
  for (const [rij, regel] of ['#..###.ooo', '#......o.o', '##.....ooo'].entries()) {
    [...regel].forEach((vak, kolom) => {
      if (vak !== '.') voorwerpen.push({
        naam: vak === '#' ? 'kast' : 'kuil', x: midden + (kolom - 5) * tegel, y: 145 + rij * tegel,
      });
    });
  }

  function kast(onderdelen) {
    ctx.drawImage(achtergrond, 0, 0);
    schrijf(ctx, 'VOORRAADKAST', midden, 10, 2, room);
    const maten = onderdelen.map(naam => ontwerp.decor[naam].maat[0] + 12);
    let links = midden - Math.floor(maten.reduce((a, b) => a + b) / 2);
    onderdelen.forEach((naam, i) => {
      const beeld = plaatje(naam) ?? blok(naam);
      ctx.drawImage(beeld, links + 6, 118 - beeld.height);
      links += maten[i];
    });
    const tegelbeelden = tegelsVoor(voorwerpen);
    voorwerpen.forEach(({ naam, x, y }, i) => ctx.drawImage(tegelbeelden[i] ?? blok(naam), x, y));
    schrijf(ctx, 'KASTJES', 240, 256, 1, room);
    schrijf(ctx, 'GATEN', 432, 256, 1, room);
  }

  function buit(tijd) {
    const kort = { twee: '2 VOOR 1', alles: 'ALLES EROP', halveBank: 'HALVE BANK' };
    for (const [i, soort] of Object.keys(vondsten).entries()) {
      const rij = Math.floor(i / 6);
      const x = midden + (i % 6 - 2.5) * 104, y = 73 + rij * 57;
      vlak(x - 51, y - 40, 102, 55, rij % 2 ? '#42384c' : '#3c3346');
      tekenVondst(ctx, soort, x, y, tijd);
      schrijf(ctx, kort[soort] ?? waren[soort].naam, x, y + 5, 1, room);
    }
  }

  function zaak(tijd) {
    const posen = ['GROET', 'IN RUST', 'GEKOCHT', 'NIETS GEKOCHT'];
    vlak(midden - 310, 35, 620, 130, '#3b2327');
    posen.forEach((naam, i) => {
      const x = midden + (i - 1.5) * 150;
      const spel = { balie: { x, y: 120 }, lichtTijd: tijd, gekocht: i !== 3,
        groet: i === 0 ? winkel.groetDuur - tijd % winkel.groetDuur : 0,
        juich: i === 2 ? winkel.juichen - tijd % winkel.juichen : 0 };
      patatty(ctx, spel, i === 3 ? { van: spel, tijd: tijd % 100 * doorgang.lopen / 100 } : null);
      schrijf(ctx, naam, x, 152, 1, goud);
    });
    ['BITTERBAL', 'SLOT', 'FRIETKRAT', 'KOELBOX'].forEach((titel, rij) => {
      const y = 197 + rij * 40;
      vlak(midden - 310, y - 29, 620, 39, rij % 2 ? '#42384c' : '#3c3346');
      schrijf(ctx, titel, midden - 234, y - 12, 1, room);
      for (let i = 0; i <= 4; i++) {
        const stap = i === 4 ? Math.floor(tijd / 12) % 4 : i;
        sprite(ctx, 'uitpakken', rij * 4 + stap, midden - 124 + i * 92, y + 5);
      }
    });
  }

  function voorbeeldSpeler(x, y, schaal, tijd, metItems) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(schaal, schaal);
    const hoek = Math.floor(tijd / 75) % 8;
    const pose = tijd ? { naam: lopen[hoek], beeld: Math.floor(tijd / 4) % 10, hoek } : undefined;
    tekenSpeler(ctx, { items: metItems ? items : [] }, pose);
    ctx.restore();
  }

  function itemProef(tijd) {
    ctx.drawImage(achtergrond, 0, 0);
    schrijf(ctx, 'ITEMS EN LAAGJES', midden, 10, 2, room);
    const links = midden - 215;
    voorbeeldSpeler(links + 40, 154, 1, tijd, false);
    voorbeeldSpeler(links + 112, 146, 2, tijd, true);
    voorbeeldSpeler(links + 44, 235, 1, tijd, true);
    tekenBladen(ctx, { soort: 'schat', lichtTijd: tijd,
      bladen: [{ x: links + 115, y: 233, nr: items[Math.floor(tijd / 80) % items.length].nr }] });
    schrijf(ctx, 'SPELMAAT', links + 44, 260, 1, room);
    schrijf(ctx, 'VIES HOEKJE', links + 115, 260, 1, room);
    for (const [i, item] of items.entries()) {
      const x = links + 192 + i % 6 * 42;
      const y = 101 + 45 * Math.floor(i / 6);
      tekenItem(ctx, item.nr, x, y, tijd, !tijd, 32);
    }
  }

  function spatelProef(tijd) {
    ctx.drawImage(achtergrond, 0, 0);
    schrijf(ctx, 'LOEIHETE SPATEL', midden, 10, 2, room);
    for (let hoek = 0; hoek < 8; hoek++) {
      const t = (tijd + hoek * 4) % 38;
      const zwaai = t < tuning.spatel.duur ? { tijd: t } : null;
      const naam = lopen[hoek];
      const pose = { naam, beeld: Math.floor(tijd / 4) % 10, hoek, hitte: tijd };
      ctx.save();
      ctx.translate(midden - 159 + hoek % 4 * 106, 133 + Math.floor(hoek / 4) * 112);
      tekenSpeler(ctx, { wapen: 'spatel', zwaai }, pose);
      ctx.restore();
    }
  }

  function kennelProef(tijd) {
    const spel = { speler: { x: midden, y: 180 }, lichtTijd: tijd,
      kennel: { aanbod: ['bijter', 'haler', 'zoeker'] } };
    tekenHuiskamer(ctx, spel);
    tekenKennel(ctx, spel);
    schrijf(ctx, 'LIZA EN DE KENNEL', midden, 10, 2, room);
    voorbeeldSpeler(midden - 22, 227, 1, tijd, false);
    tekenTako(ctx, { x: midden + 27, y: 228, spel: { vliegt: true }, tijd, pose: rustTako(tijd) },
      false, { tijd: tijd % 240 });
  }

  function maatjesProef(tijd) {
    schrijf(ctx, 'MAATJES', midden, 10, 2, room);
    const kolommen = ['RUST', 'LOPEN', 'REMMEN', 'SCHRIK', 'ACTIE', 'UFO'];
    const x = i => midden - 160 + i * 78;
    for (const [i, kop] of kolommen.entries()) schrijf(ctx, kop, x(i), 40, 1, goud);
    const hoek = (4 + Math.floor(tijd / 48)) % 8;
    for (const [rij, soort] of ['bijter', 'haler', 'zoeker'].entries()) {
      const type = honden[soort], y = 115 + rij * 88;
      const tel = tijd % 64;
      const a = { hoek, stil: 0, afstand: tijd * 2.2 };
      const actie = maatjesPose(type, { ...a, hoek: 2, stil: 1, tillen: type.haalt ? tel : undefined },
        tel, Math.max(0, kennel.voeren - tel));
      const poses = [maatjesPose(type, { ...a, stil: tijd + 1, hoek: 1 }), maatjesPose(type, a),
        maatjesPose(type, { ...a, stil: tijd % 32 + 1, gerend: true, hoek: 2 }),
        maatjesPose(type, { ...a, stil: 33 }, Infinity, 0, tijd % 38), actie, null];
      schrijf(ctx, type.naam, midden - 250, y - 18, 1, room);
      for (const [i, pose] of poses.entries()) {
        ctx.save();
        ctx.translate(x(i), y);
        const schaal = pose ? 2 : 1;
        ctx.scale(schaal, schaal);
        tekenTako(ctx, { soort, tijd, pose, x: 0, y: 0, spel: { vliegt: !pose },
          draagt: i === 4 && type.haalt && tel < 40 && { soort: 'sleutel' } });
        ctx.restore();
      }
    }
  }

  function takoProef(tijd) {
    ctx.drawImage(achtergrond, 0, 0);
    schrijf(ctx, 'TAKO', midden, 10, 2, room);
    function hond(x, y, schaal, pose, draagt) {
      ctx.save();
      ctx.translate(midden + x, y);
      ctx.scale(schaal, schaal);
      tekenTako(ctx, { x: 0, y: 0, pose, draagt: draagt && { soort: 'sleutel' } });
      ctx.restore();
    }
    const hoek = Math.floor(tijd / 75) % 8;
    const afstand = tijd * 3;
    voorbeeldSpeler(midden - 167, 146, 2, tijd, false);
    hond(-96, 149, 2, tijd ? pasTako(hoek, afstand) : rustTako(0, true));
    voorbeeldSpeler(midden - 159, 235, 1, tijd, false);
    hond(-117, 237, 1, rustTako(tijd, true));
    schrijf(ctx, 'SPELMAAT', midden - 140, 265, 1, goud);
    for (let i = 0; i < 8; i++) {
      const x = -26 + i % 4 * 72, y = 95 + Math.floor(i / 4) * 55;
      hond(x, y, 1, pasTako(i, afstand));
    }
    const tel = tijd % 80;
    const schrik = tijd % 240 >= 160;
    hond(-24, 232, 2, schrik && tel < 48 ? schrikTako(tel, false) : !schrik && tel < 15 ? hapTako(1, tel) : rustTako(tel));
    hond(74, 232, 2, rustTako(tijd + 98));
    hond(174, 232, 2, tel < 16 ? raapTako(tel, true) : tel < 68 ? pasTako(7, afstand, true) :
      remTako(7, tel - 68), tel < 68);
    for (const [i, titel] of [schrik ? 'SCHRIK' : 'HAP', 'RUST', 'HALEN'].entries()) {
      schrijf(ctx, titel, midden - 24 + i * 99, 265, 1, room);
    }
  }

  // Dezelfde houdingen en klokken als in het gevecht. Hier blijven de
  // grote figuren op hun plek, beneden zie je de worp en de sprint.
  const [glijden, spugen] = eierbrij.patroon;
  const kip = spugen.kip, sprint = kip.patroon[0];
  const bloed = maakKippenbloed({ x: midden + 154, y: 269, duwX: 1 });
  const baasReeks = [
    ['rust', eierbrij.rust], ['aankondiging', glijden.duur, glijden], ['aanval', 36, glijden],
    ['herstel', glijden.herstel, glijden], ['aankondiging', spugen.duur, spugen],
    ['herstel', spugen.herstel, spugen], ['splitsen', eierbrij.splits.duur], ['dood', inzakken.duur],
  ];
  const kipReeks = [
    ['rust', kip.rust], ['aankondiging', sprint.duur, sprint], ['aanval', 24, sprint],
    ['herstel', sprint.herstel, sprint], ['ei', spugen.broeden],
  ];
  const werpReeks = [['aankondiging', spugen.duur, spugen], ['herstel', spugen.herstel, spugen],
    ['rust', eierbrij.rust], ['rust', eierbrij.rust], ['rust', eierbrij.rust]];
  const rondetijd = reeks => reeks.reduce((n, stap) => n + stap[1], 0);
  const [schuiven, munt, ontbijt] = bernard.patroon;
  const bernardReeks = [
    ['rust', bernard.rust],
    ['aankondiging', schuiven.duur, schuiven], ['aanval', schuiven.slag * 8, schuiven],
    ['herstel', schuiven.herstel, schuiven],
    ['aankondiging', munt.duur, munt], ['herstel', munt.herstel, munt],
    ['aankondiging', ontbijt.duur, ontbijt], ['herstel', ontbijt.herstel, ontbijt],
    ['dood', valBernard.duur],
  ];
  function proefFiguur(reeks, tijd, x, voet, schaal, type) {
    let tel = tijd % rondetijd(reeks);
    for (const [fase, rust, signaal] of reeks) {
      if (tel >= rust) { tel -= rust; continue; }
      const baas = type === eierbrij || type === bernard || type === snarlsjel;
      const v = { x: 0, y: baas ? -12 : -7, baas, fase, spel: type, straal: type.straal,
        tijd: tel, rust, signaal, flits: 0, pose: { t: tijd } };
      ctx.save();
      ctx.translate(Math.round(x), voet);
      ctx.scale(schaal, schaal);
      const b = baas ? 30 : 11;
      vlak(-b, -2, 2 * b, 4, '#1a101499');
      if (fase === 'dood' && type === bernard) tekenVal(ctx, v, tel);
      else if (fase === 'dood') tekenRestEi(ctx, v, tel);
      else if (fase === 'ei') {
        tekenEi(ctx, eiLaag({ x: 0, y: -6, tijd: spugen.vlucht + tel,
          vlucht: spugen.vlucht, aanval: spugen, straal: spugen.straal }), false);
      } else {
        ctx.translate(0, v.y);
        if (type === bernard && fase === 'aanval') v.koers = Math.PI + tel * 2 * Math.PI / rust;
        v.pose = vijandPose(v, { x: type === bernard ? -1 : 1, y: 0 });
        if (type === bernard) {
          // In het proefvak moet de golf boven het naamplaatje blijven.
          if (fase === 'aanval') {
            ctx.save();
            ctx.scale(1, 1 / (1 + 3 * Math.max(0, -Math.sin(v.koers))));
            tekenGolf(ctx, { ...v, y: 0 });
            ctx.restore();
          }
          if (reeks.length > 1 && schaal > 1) tekenVliegen(ctx, v);
        }
        if (!baas && fase === 'rust') tekenScherven(ctx, v);
        tekenVijand(ctx, v);
      }
      ctx.restore();
      return { fase, signaal, tel };
    }
  }

  function bernardProef(tijd) {
    ctx.drawImage(achtergrond, 0, 0);
    schrijf(ctx, bernard.naam.toUpperCase(), midden, 10, 2, room);
    const { fase, signaal, tel } = proefFiguur(bernardReeks, tijd, midden + 52, 189, 2, bernard);
    const houding = fase === 'dood' ? 'ONDERUIT' : fase === 'rust' ? 'IN RUST' :
      signaal === schuiven ? (fase === 'herstel' ? 'FLESDOP LEZEN' : schuiven.titel) :
      fase === 'herstel' && tel > 14 ? bernard.roep : signaal === munt ? 'STUITERMUNTEN' : 'ONTBIJT';
    for (const [schaal, voet] of [[2, 189], [1, 295]]) {
      const x = midden - 113;
      schrijf(ctx, schaal + 'X', midden - 230, voet - 30, 2, goud);
      vlak(x - 13 * schaal, voet - 2, 26 * schaal, 4, '#1a101499');
      ctx.save();
      ctx.translate(x, voet - schaal * held.straal);
      ctx.scale(schaal, schaal);
      tekenSpeler(ctx, {}, { naam: 'rust', beeld: tijd % 128 >= 120 ? 3 : 0 });
      ctx.restore();
    }
    proefFiguur(bernardReeks, tijd, midden + 52, 295, 1, bernard);
    for (const [x, naam] of [[midden - 113, 'FRIETCHINEES'], [midden + 52, houding]]) {
      vlak(x - 60, 196, 120, 16, inkt);
      schrijf(ctx, naam, x, 200, 1, goud);
    }
  }

  function baasProef(tijd) {
    ctx.drawImage(achtergrond, 0, 0);
    schrijf(ctx, 'EIERBRIJ DE SLIJMER', midden, 10, 2, room);
    for (const [schaal, voet] of [[2, 187], [1, 278]]) {
      const links = midden - 139;
      schrijf(ctx, schaal + 'X', midden - 266, voet - 31, 2, goud);
      vlak(links - 13 * schaal, voet - 2, 26 * schaal, 4, '#1a101499');
      ctx.save();
      ctx.translate(links, voet - schaal * held.straal);
      ctx.scale(schaal, schaal);
      tekenSpeler(ctx, {}, { naam: 'rust', beeld: tijd % 128 >= 120 ? 3 : 0 });
      ctx.restore();
    }
    proefFiguur(baasReeks, tijd, midden, 187, 2, eierbrij);
    proefFiguur(kipReeks, tijd + 11, midden + 139, 187, 2, kip);
    const tel = tijd % rondetijd(werpReeks);
    const sindsSpuug = tel - spugen.duur;
    const kuiken = sindsSpuug - spugen.vlucht - spugen.broeden;
    const pas = kuiken - kip.rust - sprint.duur;
    const spat = pas - 23;
    const van = midden - 20, naar = midden + 62;
    if (sindsSpuug >= 0 && kuiken < 0) {
      const vx = (naar - van) / spugen.vlucht;
      const laag = eiLaag({ x: van + Math.min(spugen.vlucht, sindsSpuug) * vx, y: 271,
        vx, vy: 0, tijd: sindsSpuug, vlucht: spugen.vlucht, aanval: spugen, straal: spugen.straal });
      eiSchaduw(ctx, laag);
      tekenEi(ctx, laag, false);
    } else if (kuiken >= 0 && spat < 0) {
      proefFiguur(kipReeks, kuiken, naar + Math.max(0, pas) * 4, 278, 1, kip);
    } else if (spat >= 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (rondetijd(werpReeks) - tel) / 20);
      bloedplas(ctx, bloed, spat);
      bloedwolk(ctx, bloed, spat);
      ctx.restore();
    }
    proefFiguur(werpReeks, tijd, van, 285, 1, eierbrij);
    for (const [i, titel] of ['FRIETCHINEES', 'EIERBRIJ', 'DIK PSYCHOKIPJE'].entries()) {
      const x = midden + (i - 1) * 139;
      vlak(x - 51, 193, 102, 14, inkt);
      schrijf(ctx, titel, x, 197, 1, room);
    }
  }

  // Vooruit én achteruit bladeren moet dezelfde voetstappen en stofwolken
  // opleveren. Bouw de reeks daarom één keer op met de poses van het spel.
  let uiReeks;
  function maakUiReeks() {
    const reeks = [];
    const [barst, pers] = snarlsjel.patroon;
    const schil = snarlsjel.schillen;
    let x = 0, y = 0;
    function speel(naam, lagen, fase, duur, signaal, extra, dx = 0, dy = 0) {
      for (let t = 0; t < duur; t++) {
        x += dx;
        y += dy;
        const v = { x, y, baas: true, spel: snarlsjel, straal: snarlsjel.straal, flits: 0,
          lagen, fase, tijd: t, rust: duur, signaal, ...extra, pose: reeks.at(-1)?.v.pose };
        v.pose = vijandPose(v, { x: -1, y: 0 });
        reeks.push({ naam, v });
      }
    }
    speel('DRIE SCHILLEN', 3, 'rust', snarlsjel.rust);
    speel('ONDER DE GROND', 3, 'aankondiging', barst.zakken, barst, { gaten: [] });
    speel('UITBARSTING', 3, 'herstel', barst.omhoog * 2, barst);
    speel('PUISTEN', 3, 'aankondiging', pers.duur, pers);
    speel('PUISTEN', 3, 'herstel', 26, pers);
    for (let n = schil.lagen; n > 0; n--) {
      speel('SCHILRING', n, 'aankondiging', schil.duur, schil, { ring: { kant: n % 2 ? 1 : -1 } });
      if (n > 1) speel(n === 3 ? 'TWEE SCHILLEN' : 'LAATSTE SCHIL', n - 1, 'herstel', 42, schil);
    }
    speel('GEPELD', 0, 'herstel', schil.vlucht.schrik, schil);
    for (const [dx, dy] of [[-2, 0], [0, -2], [2, 0], [0, 2]]) {
      speel('OP DE VLUCHT', 0, 'vlucht', 32, schil, null, dx, dy);
      speel('GEPELD', 0, 'herstel', schil.vlucht.rust, schil);
    }
    speel('ONDERUIT', 0, 'dood', uiValDuur, schil);
    return reeks;
  }

  const bult = snarlsjel.patroon.find(a => a.uitje);
  const kleineUi = bult.uitje, sprong = kleineUi.patroon[0];
  const gesprongen = kleineUi.rust + sprong.duur;
  const geland = gesprongen + sprong.vlucht;
  const stuk = geland + sprong.herstel;
  const knap = pus.maak({ x: midden, y: 180 });
  const einde = pus.maak({ x: midden, y: 180, dood: true });
  function uitjeProef(t) {
    if (t < 0) return tekenPuist(ctx, -t, 1 + t / bult.duur);
    ctx.save();
    ctx.translate(-knap.x, -knap.y);
    for (const [vlek, tel] of [[knap, t], [einde, t - stuk]]) {
      if (tel < 0) continue;
      pus.resten(ctx, vlek, null, tel);
      if (tel < pus.vlucht) pus.vlieg(ctx, vlek, tel);
    }
    ctx.restore();
    if (t >= stuk) return;
    const u = { x: 0, y: 0, spel: kleineUi, straal: kleineUi.straal, flits: 0,
      fase: 'rust', signaal: sprong, tijd: t, rust: kleineUi.rust };
    if (t >= geland) {
      Object.assign(u, { fase: 'herstel', tijd: t - geland, rust: sprong.herstel });
      tekenLek(ctx, u.tijd, 0);
    } else if (t >= gesprongen) {
      const duur = t - gesprongen;
      const deel = (duur + 1) / sprong.vlucht;
      Object.assign(u, { fase: 'aanval', tijd: duur, afzet: { x: 0 }, doel: { x: 0 },
        hoogte: Math.round(4 * deel * (1 - deel) * sprong.hoogte) });
      tekenLek(ctx, duur, u.hoogte, 0, 0);
    } else if (t >= kleineUi.rust) {
      Object.assign(u, { fase: 'aankondiging', tijd: t - kleineUi.rust });
    }
    u.pose = vijandPose(u, { x: -1, y: 0 });
    tekenVijand(ctx, u);
  }

  function schilProef(tijd) {
    uiReeks ??= maakUiReeks();
    const { naam, v } = uiReeks[tijd % uiReeks.length];
    const pas = tijd % (bult.duur + stuk + pus.vlucht + 10) - bult.duur;
    ctx.drawImage(achtergrond, 0, 0);
    schrijf(ctx, snarlsjel.naam.toUpperCase(), midden, 10, 2, room);
    for (const [maat, voet] of [[2, 196], [1, 299]]) {
      schrijf(ctx, maat + 'X', midden - 236, voet - 31, 2, goud);
      for (const [x, breedte] of [[-139, 13], [0, v.lagen ? 23 : 12], [139, 10]]) {
        vlak(midden + x - breedte * maat, voet - 2, 2 * breedte * maat, 4, '#1a101499');
      }
      ctx.save();
      ctx.translate(midden - 139, voet - maat * held.straal);
      ctx.scale(maat, maat);
      tekenSpeler(ctx, {}, { naam: 'rust', beeld: tijd % 128 >= 120 ? 3 : 0 });
      ctx.restore();
      ctx.save();
      ctx.translate(midden, voet - maat * v.straal / 2);
      ctx.scale(maat, maat);
      if (v.fase === 'dood') tekenUiVal(ctx, v, v.tijd);
      else {
        if (!v.lagen) tekenUiStof(ctx, v, false);
        tekenVijand(ctx, v);
        if (!v.lagen) tekenUiStof(ctx, v, true);
      }
      ctx.restore();
      ctx.save();
      ctx.translate(midden + 139, voet - 7 * maat);
      ctx.scale(maat, maat);
      ctx.beginPath();
      ctx.rect(-36, -80, 72, 89);
      ctx.clip();
      uitjeProef(pas);
      ctx.restore();
    }
    for (const [i, titel] of ['FRIETCHINEES', naam, pas < 0 ? 'PUIST' : 'KLEINE UI'].entries()) {
      const x = midden + (i - 1) * 139;
      vlak(x - 53, 202, 106, 16, inkt);
      schrijf(ctx, titel, x, 206, 1, goud);
    }
  }

  function animaties(stand) {
    const blad = stand.blad - stand.overzichten;
    vlak(0, 0, scherm.breedte, scherm.hoogte, '#191420');
    const [kop, namen] = bladen[blad];
    if (kop === 'EIERBRIJ') return baasProef(stand.tijd);
    if (kop === 'BERNARD') return bernardProef(stand.tijd);
    if (kop === 'SNARLSJEL') return schilProef(stand.tijd);
    if (kop === 'OPPAKKEN EN ETEN') {
      ctx.drawImage(achtergrond, 0, 0);
      const delen = [{ soort: 'tand' }, { maaltijd: 'geluk' }, { maaltijd: 'broccoli' }, { nr: 116 }];
      const tijd = stand.tijd + 30;
      const stap = Math.floor(tijd / presentatie.duur);
      const deel = delen[stap % delen.length];
      if (deel.maaltijd) deel.soort = 'meal' + stap % economie.doosjes.length;
      tekenPresentatie(ctx, { speler: {}, presentatie: { ...deel, tijd: tijd % presentatie.duur } });
      schrijf(ctx, kop, midden, 10, 2, room);
      return;
    }
    if (kop === 'ITEMS EN LAAGJES') return itemProef(stand.tijd);
    if (kop === 'TAKO') return takoProef(stand.tijd);
    if (kop === 'MAATJES') return maatjesProef(stand.tijd);
    if (kop === 'KENNEL') return kennelProef(stand.tijd);
    if (kop === 'LOEIHETE SPATEL') return spatelProef(stand.tijd);
    if (kop === 'VOORRAADKAST') return kast(namen);
    schrijf(ctx, kop, midden, 10, 2, room);
    if (kop === 'VONDSTEN') return buit(stand.tijd);
    if (kop === 'PATATTY-CHAN') return zaak(stand.tijd);
    namen.forEach((naam, rij) => {
      if (namen === laatsteSchot) {
        const y = 70 + rij * 73;
        vlak(4, y - 36, 632, 72, rij % 2 ? '#5e3a2c' : '#3b2327');
        vlak(528, y - 36, 2, 72, inkt);
        uitElkaar(naam, stand.tijd, y);
        return;
      }
      const stap = namen.length > 5 ? 46 : 49;
      const y = Math.round(181 + (rij - (namen.length - 1) / 2) * stap);
      if (namen === treffers || ontwerp.kamerstroken[naam]) {
        vlak(4, y - 23, 632, 45, rij % 2 ? '#5e3a2c' : '#3b2327');
        vlak(566, y - 23, 2, 45, inkt);
        if (namen === treffers) trefferRij(naam, stand.tijd, y);
        else kamerRij(naam, stand.tijd, y);
        return;
      }
      const titel = titels[naam] ?? naam.replace('knijp-', '').replace('schuin-', 'S-').toUpperCase();
      const strook = plaatje('frietchinees-' + naam);
      vlak(4, y - 24, 632, 48, rij % 2 ? '#42384c' : '#3c3346');
      schrijf(ctx, titel, 39, y - 4, 1, room);
      if (strook && animatie.gebaren.includes(naam)) {
        for (let i = 0; i < 10; i++) voorbeeld(naam, Math.round(i * gebaarDuur(naam) / 10), 100 + i * 48, y + 24);
      } else if (strook) {
        const aantal = ontwerp.stroken[naam].aantal;
        const breedte = strook.width / aantal;
        for (let beeld = 0; beeld < aantal; beeld++) {
          ctx.save();
          ctx.translate(316 - strook.width / 2 + (beeld + 0.5) * breedte, y + strook.height / 2);
          tekenPose(ctx, { naam, beeld });
          ctx.restore();
        }
      }
      else toon(ctx, blok('frietchinees'), 316, y + 16, {});
      vlak(566, y - 24, 2, 48, inkt);
      voorbeeld(naam, stand.tijd, 601, y + 24);
    });
  }

  function vergelijk(stand, houding) {
    vlak(0, 0, scherm.breedte, scherm.hoogte, '#191420');
    schrijf(ctx, proef.held, midden, 12, 2, room);
    vlak(56, 38, 528, 184, '#3c3346');
    vlak(56, 226, 528, 88, '#42384c');
    schrijf(ctx, '3X', 28, 125, 1, goud);
    schrijf(ctx, '1X', 28, 266, 1, goud);
    proef.reeksen[stand.blad].forEach((titel, i) => {
      const x = midden + (i - 1) * 176;
      const beeld = schetsen.get(titel[0].toLowerCase()) ?? blok('frietchinees');
      toon(ctx, beeld, x, 213, houding, 3);
      toon(ctx, beeld, x, 286, houding);
      schrijf(ctx, titel, x, 297, 1, room);
    });
  }

  return (stand, minderBeweging) => {
    if (stand.versus) {
      const tel = stand.tijd % herhaling;
      ctx.drawImage(achtergrond, 0, 0);
      ctx.save();
      ctx.translate(midden - 159, scherm.hoogte / 2);
      tekenSpeler(ctx, {}, { naam: 'rust', beeld: 0 });
      ctx.restore();
      const type = stand.duel;
      proefFiguur([['rust', type.rust]], minderBeweging ? 0 : tel, midden, scherm.hoogte / 2 + 12, 1, type);
      return tekenVersus(ctx, { baas: { type }, minderBeweging }, tel);
    }
    const houding = proefHouding(stand.tijd);
    if (stand.vergelijken) vergelijk(stand, houding);
    else if (stand.blad >= stand.overzichten) animaties(stand);
    else overzicht(stand, houding);
    if (stand.aantal > 1) schrijf(ctx, '← ' + (stand.blad + 1) + '/' + stand.aantal + ' →', 532, 15, 1, goud);
    if (!stand.vergelijken && stand.blad >= stand.overzichten + bladen.findIndex(([naam]) => naam === 'EIERBRIJ')) {
      schrijf(ctx, '↑ ↓  STAP ' + stand.tijd, 104, 15, 1, goud);
    }
    toets('SPATIE', 100, 333, 1);
    schrijf(ctx, stand.bewegen ? proef.stil : proef.bewegen, 186, 336, 1, room);
    toets('C', 282, 333, 1);
    schrijf(ctx, stand.vergelijken ? proef.titel : proef.schetsen, 336, 336, 1, room);
    toets('ESC', 455, 333, 1);
    schrijf(ctx, proef.terug, 512, 336, 1, room);
  };
}
