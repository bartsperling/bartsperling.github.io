import { itemBeeld } from './items.js';
import { aanzicht } from './asperge.js';
import { autorit } from '../data/verdiepingen.js';
import { scherm } from '../data/instellingen.js';
import { bernard, eierbrij, snarlsjel } from '../data/bazen.js';
import { baasIcoon } from './bazen.js';
import { schrijf } from './letters.js';
import { beginRit } from '../spelregels/rit.js';
import { plaatje, sprite } from './plaatjes.js';
import { wisselItem } from '../spelregels/items.js';
import { stapRun } from '../spelregels/run.js';
import { uitgangen } from '../spelregels/verdieping.js';
import { kennel } from '../data/kennel.js';
import { maakProef } from './testkamer.js';

// Deze snelkoppelingen veranderen alleen de startpositie en de uitrusting
// van het aparte proeftabblad. Elke keuze opent een verse spelronde.
const sauzen = { ketchup: 2, sambal: 3, curry: 4, mosterd: 7, speciaal: 8 };
const proeven = [
  ['snarlsjel', 'Snarlsjel', 'kort=1&seed=544', 'snarlsjel', 0,
    'D door de rechterdeur · WASD om te lopen · Schiet met de pijltjes · Shift om te rollen · Ontwijk door het groene gat'],
  ['schillen', 'Schillen', 'kort=1&seed=544', 'snarlsjel-vent', 5,
    'Spatie pauzeert · ↑ en ↓ stappen beeld voor beeld · → toont het VS-scherm · Esc en dan D om tegen Snarlsjel te vechten'],
  ['bernard', 'Bernard', 'kort=1&seed=544', 'bernard', 0,
    'D door de rechterdeur · WASD om te lopen · Schiet met de pijltjes · Shift om te rollen · Pak hem als hij zijn flesdop leest'],
  ['psychose', 'Praxis Psychose', 'kort=1&seed=544', 'bernard-schuiven', 7,
    'Spatie pauzeert · ↑ en ↓ stappen beeld voor beeld · → toont het VS-scherm · Esc en dan D om tegen Bernard te vechten'],
  ['bommen', 'Bommen', 'kort=1&seed=544', 'vondsten', 6,
    'B legt een bom · Tik hem weg met de pijltjes · Spatie geeft een trap · T wisselt je wapens · Je hebt onbeperkt bommen'],
  ['eierbrij', 'Eierbrij', 'kort=1&seed=544', 'eierbrij', 0,
    'Loop met D door de rechterdeur · WASD om te ontwijken · Pijltjes om te schieten · Shift om te rollen · Na het spugen ligt hij stil'],
  ['kipjes', 'Baasanimaties', 'kort=1&seed=544', 'psychokip', 12,
    '→ voor het VS-scherm · ← terug naar de animaties · Spatie pauzeert · ↑ en ↓ gaan beeld voor beeld · Esc en dan D om te vechten'],
  ['versus', 'VS-intro', 'kort=1&seed=544', 'eierbrij', 17,
    'Spatie pauzeert en hervat · ↑ en ↓ gaan beeld voor beeld · ← naar de baasanimaties · Esc en dan D om te vechten'],
  ['auto', 'Asperge 101', 'kort=1&seed=544', 'asperge', 0,
    'Spatie om de magnetron te starten · Na de knal komt de auto · Loop ernaartoe en stap met E in · Stuur met W en S'],
  ['rit', 'Gang', 'kort=1', 'tomaat', 0,
    'W en S of ↑ en ↓ · Pak de gele schansen en sloop ' + autorit.doel / autorit.punten + ' doelen in 10 seconden · Bij ' + autorit.botsingen + ' muurklappen vervalt je prijs · Opnieuw geeft een andere rit'],
  ['deur', 'Winkeldeur', 'seed=3&kort=1', 'vondsten', 4,
    'Loop met W tegen de roze deur · De sleutel draait vanzelf · Je krijgt 30 munten voor de winkel'],
  ['items', 'Items', 'proef=items&kort=1', 'vondsten', 14,
    'Links sieraden · E ruilt · Rechts maaltijden · Q eet · Boven actieve items en drie munten · Onder upgrades'],
  ['winkel', 'Winkel', 'seed=3&kort=1', 'patatty-dichtbij', 0,
    'Schiet met de pijltjes · Loop met W naar de balie · E kiest of koopt · Esc sluit de kaart · S naar buiten'],
  ['kennel', 'Kennel', 'kort=1', 'lizaklein', 10,
    'W naar Liza · E voor adoptie · ← → kiezen en E adopteren · S via de uitgang naar de startkamer'],
  ['training', 'Training', 'kort=1', 'tako-draf', 9,
    'W naar Liza · E voor training · Ga terug door de onderste deur en dan rechts naar de baas · Spatie gebruikt de magnetron'],
  ['meals', 'Mystery Meals', 'kort=1', 'vondsten', 13,
    'Loop naar een doosje · Q om te eten · E om te ruilen · Opnieuw schudt de effecten van alle tien kleuren'],
  ['magnetron', 'Magnetron', 'kamer=5&seed=3', 'items-a', 13,
    'Druk op Spatie · Ontwijk de vijanden met WASD · Na 3 seconden krijgt elke vijand 60 schade · Opnieuw om te herhalen'],
  ['tomaten', 'Tomaten', 'kamer=2&seed=3', 'tomaat', 0,
    'Loop met D naar de wortel en lok de tomaten mee · Schiet met de pijltjes · Shift rolt weg'],
  ['tako', 'Tako', 'kamer=5&seed=3', 'tako-rust', 0,
    'Beweeg met WASD om te beginnen · Tako bijt voor 2,5 schade · Bekijk zijn animaties met P, ← en Spatie'],
  ['combi', '13 items', 'kamer=5&proef=combi&seed=1604502370', 'items-a', 8,
    'Houd een pijltje vast om met de spatel te slaan · T toont je dertien items en alle eigenschappen'],
  ['spatel', 'Spatel', 'kamer=1&seed=3', 'sauslaagjes', 12,
    'WASD lopen · Pijltjes zwaaien · B legt een bom die je weg kunt slaan · Opnieuw zet de tegenstanders terug'],
  ...['ketchup', 'curry', 'mosterd', 'speciaal'].map(naam => [
    naam, naam[0].toUpperCase() + naam.slice(1), 'kamer=1&seed=3', 'items-a', [1, 2, 3, 4, 7, 8].indexOf(sauzen[naam]),
    'Loop met WASD en schiet met de pijltjes · B legt een bom · Kies hierboven een andere fles om te vergelijken',
  ]),
  ['sambal', 'Sambal', 'kamer=1&seed=3', 'items-a', 2,
    'WASD lopen · B legt een bom · Houd een pijltje één seconde vast · Laat los en loop door terwijl de straal uit de fles komt'],
  ['waaier', 'Sambal + Speciaal', 'kamer=1&seed=3', 'items-a', 5,
    'Houd → één seconde vast · Beweeg met W en S om met de buitenste stralen te raken · Opnieuw voor een verse kamer'],
  ['maatjes', 'Maatjes', 'kamer=2&seed=3', 'babyjoop', 0,
    'Spatie pauzeert en hervat · ↑ en ↓ gaan beeld voor beeld · Esc om met Baby Joop te spelen · → toont de spatel'],
  ['poses', 'Beeld voor beeld', 'kamer=2&seed=3', 'spatelvuur', 10,
    'Spatie pauzeert en hervat · ↑ en ↓ gaan beeld voor beeld · → toont de kennel met Liza'],
  ['animaties', 'Animaties', 'kamer=2&seed=3', 'maaltijd', 10,
    'Spatie pauzeert en hervat · ↑ en ↓ gaan beeld voor beeld · → toont de items · Nogmaals → toont Tako'],
];

// Houd de korte route voor de auto en de training met de oude eindgroep.
// In de baasproef begint de speler zonder extra uitrusting voor de deur.
export function proefdeuren(run, baasproef) {
  const { verdieping: v, spel } = run;
  const baas = v.start + 1;
  const noord = v.start - 10;
  const kennelKamer = v.kamers.get(noord);
  v.kamers = new Map([[v.start, v.kamers.get(v.start)],
    [baas, { ...v.kamers.get(v.baas), cel: baas, bewoner: baasproef }]]);
  if (!baasproef) v.kamers.set(noord, kennelKamer);
  v.baas = baas;
  v.eigenaar = new Map([...v.kamers.keys()].map(c => [c, c]));
  v.groepen.clear();
  v.extra.clear();
  v.inrichting.clear();
  v.trap = null;
  spel.deuren = uitgangen(v, v.start, run.bezocht);
  run.bord = 0;
}

export function beginKennelproef(run, trainen, autorit = false) {
  const { spel } = run;
  proefdeuren(run);
  const deur = spel.deuren.find(d => d.soort === (autorit ? 'baas' : 'kennel'));
  if (trainen) wisselItem(spel, 109);
  wisselItem(spel, 30);
  const p = spel.speler;
  Object.assign(p, deur.ingang, { munten: 15, oefenen: true });
  p.x += deur.x * p.straal;
  p.y += deur.y * p.straal;
  stapRun(run, deur);
}

export function kiesUpdate(naam, bonus) {
  const keuze = proeven.find(p => p[0] === naam) ?? proeven.find(p => p[0] === 'items');
  const opties = new URLSearchParams(keuze[2]);
  if (naam === 'kennel' || naam === 'training') {
    const toeval = crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
    const ufo = bonus === 'ufo' || (bonus !== 'dubbel' && toeval < 0.5);
    const seed = naam === 'kennel' ? (toeval < kennel.kansTako ? 3667 : 544) : (ufo ? 544 : 3532);
    opties.set('seed', seed);
  }
  let kop;
  return { opties, toonBediening(proef) {
    kop.hidden = Boolean(proef?.versus && proef.bewegen);
  }, open(spel, run) {
    kop = toonBalk(keuze);
    if (naam === 'snarlsjel' || naam === 'schillen') proefdeuren(run, snarlsjel);
    if (naam === 'schillen') return maakProef('SNARLSJEL');
    if (naam === 'bernard' || naam === 'psychose') proefdeuren(run, bernard);
    if (naam === 'psychose') return maakProef('BERNARD');
    if (naam === 'eierbrij' || naam === 'kipjes' || naam === 'versus') proefdeuren(run, eierbrij);
    if (naam === 'versus') return maakProef('VERSUS');
    if (naam === 'kipjes') return maakProef('EIERBRIJ');
    if (naam === 'rit') {
      wisselItem(spel, 109);
      run.overgang = beginRit(run, 'tako');
      run.overgang.wacht = true;
    }
    if (naam === 'auto') beginKennelproef(run, true, true);
    if (naam === 'kennel' || naam === 'training') beginKennelproef(run, naam === 'training');
    const p = spel.speler;
    if (naam === 'bommen') {
      run.bord = 0;
      p.gratis.bitterballen = true;
      p.oefenen = true;
      wisselItem(spel, 29);
    }
    if (naam === 'deur') {
      run.bord = 0;
      Object.assign(p, { sleutels: 1, munten: 30 });
    }
    if (keuze[0] === 'items') {
      for (const dx of [-38, 0, 38]) spel.buit.push({ soort: 'frikandel', x: p.x + dx, y: p.y - 61 });
      for (const [nr, dx] of [[29, -120], [30, 120]]) {
        spel.bladen.push({ nr, x: p.x + dx, y: p.y - 61, plek: 'vies_hoekje' });
        run.gezien.add(nr);
      }
    }
    if (keuze[0] === 'meals') {
      run.bord = 0;
      p.harten -= 0.5;
      for (const i of p.meals.keys()) {
        spel.buit.push({ soort: 'meal' + i, x: p.x + (i % 5 - 2) * 70, y: p.y + (i < 5 ? -58 : 58) });
      }
    }
    if (keuze[0] === 'magnetron') wisselItem(spel, 30);
    if (keuze[0] === 'winkel') {
      // Begin aan het slot. Zo zie je de echte overgang bij binnenkomst.
      // Deze winkel toont de oorbel, twee bitterballen, sleutel en coupon.
      run.verdieping.winkelSeed = 1715;
      const deur = spel.deuren.find(d => d.soort === 'winkel');
      run.bord = 0;
      Object.assign(p, deur.ingang, { sieraad: 'tand', sleutels: 1, munten: 30 });
      spel.sieraden.add('tand');
      p.x += deur.x * p.straal;
      p.y += deur.y * p.straal;
      stapRun(run, deur);
    }
    if (keuze[0] === 'tako') wisselItem(spel, 109);
    if (naam === 'maatjes') {
      p.maatje = { soort: 'bijter' };
      p.oefenen = true;
    }
    if (naam === 'waaier') {
      wisselItem(spel, 3);
      wisselItem(spel, 8);
      p.oefenen = true;
    }
    if (naam === 'spatel' || Object.hasOwn(sauzen, naam)) {
      wisselItem(spel, sauzen[naam] ?? 17);
      p.oefenen = true;
    }
    const terug = { animaties: 3, poses: 6, maatjes: 7 }[keuze[0]];
    if (terug) {
      const proef = maakProef();
      for (let i = 0; i < terug; i++) proef.druk('ARROWLEFT');
      proef.bewegen = true;
      return proef;
    }
  } };
}

function toonBalk(keuze) {
  const stijl = document.createElement('style');
  stijl.textContent = `
    body { display:flex; flex-direction:column; align-items:center; background:#100e19; color:#fff0cd; }
    header { width:100%; text-align:center; background:#201827; border-bottom:2px solid #553544; padding:8px 0; }
    nav { display:flex; justify-content:center; flex-wrap:wrap; gap:5px; }
    nav a { display:flex; align-items:center; gap:4px; padding:2px 6px; height:30px; text-decoration:none;
      color:#ffefcd; background:#36283d; border:2px solid #5b445a; box-shadow:0 2px #100e19;
      font:700 14px/1 'Consolas',monospace; }
    nav a:hover, nav a:focus-visible { border-color:#ffcb47; color:white; }
    nav a[aria-current] { color:#261621; background:#ffcb47; border-color:#ffe8a0; box-shadow:0 2px #b06825; }
    @media (max-width:1390px) {
      nav a { height:26px; font-size:13px; padding:1px 5px; }
      nav canvas { width:22px; height:22px; }
    }
    nav a:last-child, nav a:nth-last-child(2) { color:#98e9c2; }
    header p { font:14px/1.35 'Segoe UI',sans-serif; margin:8px 8px 0; }
    main { display:grid; place-items:center; width:100%; flex:1; min-height:0; container-type:size; }
    main canvas { width:min(100cqw, ${100 * scherm.breedte / scherm.hoogte}cqh) !important; height:auto !important; }
    @media (max-width:780px) {
      nav a { padding:1px 5px; font-size:12px; height:25px; }
      nav canvas { display:none; }
      header p { font-size:12px; }
    }`;
  document.head.append(stijl);
  const hoofd = document.createElement('header');
  const balk = document.createElement('nav');
  balk.setAttribute('aria-label', 'Test bench modus');
  for (const rij of proeven) {
    const [naam, tekst, , vel, vak] = rij;
    const link = document.createElement('a');
    link.href = '?updates=' + naam;
    if (rij === keuze) link.setAttribute('aria-current', 'page');
    const icoon = document.createElement('canvas');
    icoon.width = icoon.height = 28;
    icoon.setAttribute('aria-hidden', 'true');
    const ctx = icoon.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    if (vel === 'eierbrij' || vel === 'bernard' || vel === 'snarlsjel') {
      const type = vel === 'snarlsjel' ? snarlsjel : vel === 'bernard' ? bernard : eierbrij;
      if (!baasIcoon(ctx, type.vel, 14, 27, 28)) {
        ctx.fillStyle = type.kleuren[0];
        ctx.fillRect(4, 4, 20, 20);
        schrijf(ctx, type.letter, 14, 7, 2, '#191420');
      }
    } else if (naam === 'schillen') baasIcoon(ctx, vel, 14, 27, 28, vak);
    else if (Object.hasOwn(sauzen, naam)) itemBeeld(ctx, sauzen[naam], 14, 28, 28);
    else if (vel === 'asperge') ctx.drawImage(aanzicht(-Math.PI / 8, 1), 8, 24, 112, 80, 0, 4, 28, 20);
    else if (vel === 'tomaat') {
      const beeld = plaatje(vel);
      if (beeld) ctx.drawImage(beeld, 0, 0, 28, 28);
    } else sprite(ctx, vel, vak, 14, 28, 28);
    link.append(icoon, tekst);
    balk.append(link);
  }
  const reset = document.createElement('a');
  reset.href = '?updates=' + keuze[0];
  reset.textContent = '↻ Opnieuw';
  const terug = document.createElement('a');
  terug.href = './';
  terug.textContent = 'Hoofdmenu';
  balk.append(reset, terug);
  const tip = document.createElement('p');
  tip.textContent = keuze[5];
  hoofd.append(balk, tip);
  const vlak = document.createElement('main');
  vlak.append(document.querySelector('canvas'));
  document.body.prepend(hoofd, vlak);
  document.title = keuze[1] + ' · De Ontbinding van de Frituur';
  return hoofd;
}
