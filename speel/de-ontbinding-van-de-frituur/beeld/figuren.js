import { saustinten } from '../data/itemregels.js';
import { animatie, fles, groenteBeeld, grondsteek, held, koelkast, olie, tegel, treffer, vloer } from '../data/instellingen.js';
import { tekenAuto } from './auto.js';
import { eiLaag, eiSchaduw, tekenBaan, tekenEi, tekenLanding, tekenScherven } from './bazen.js';
import { tekenBocht, tekenGolf, tekenKreet, tekenVliegen, tekenWorp } from './bernard.js';
import { tekenSchilring, tekenUiVloer, tekenUiStof } from './snarlsjel.js';
import { zichtOpVijand } from './trap.js';
import { tekst } from '../data/teksten.js';
import { schrijf } from './letters.js';
import { tekenBommen, tekenBuit, tekenGepakt, patatty } from './economie.js';
import { bitterbal } from '../data/economie.js';
import { vloerPad } from './kamer.js';
import { tekenSlagschaduw } from './licht.js';
import { tegelsVoor } from './aansluiten.js';
import { tekenKoelkast } from './voorraad.js';
import { tekenGroente, vijandPlaatje } from './groente.js';
import { plaatje } from './plaatjes.js';
import { tekenSpeler } from './frietchinees.js';
import { tekenBladen, tekenKetchup, tekenItemAanvallen } from './items.js';
import { tekenTako } from './tako.js';
import { tekenKennel } from './kennel.js';
import { schaduwKlodder, tekenKlodder, tekenPlassen } from './smoothie.js';

const rand = '#17101e';

function rechthoek(ctx, x, y, b, h, kleur) {
  ctx.fillStyle = kleur;
  ctx.fillRect(x, y, b, h);
}

function blok(ctx, x, y, b, h, kleur, licht, donker) {
  rechthoek(ctx, x, y, b, h, rand);
  rechthoek(ctx, x + 2, y + 2, b - 4, h - 4, donker);
  rechthoek(ctx, x + 2, y + 2, b - 4, h - 7, kleur);
  rechthoek(ctx, x + 2, y + 2, b - 4, 2, licht);
}

function knijpfles(ctx, speler) {
  const { x, y } = speler.blik;
  const druk = Math.sin(Math.PI * (speler.knijp / (fles.knijpStappen + 1)));
  const smal = Math.round(druk * 3);
  ctx.save();
  ctx.translate(0, -fles.hoogte);
  ctx.rotate(Math.atan2(y, x));
  // De losse blokjes van de fles draaien om de hand.
  const basis = y < 0 ? 11 : y > 0 ? 1 : 8;
  const breedte = 12 - 2 * smal;
  rechthoek(ctx, basis, -breedte / 2, 13, breedte, rand);
  rechthoek(ctx, basis + 1, 1 - breedte / 2, 11, breedte - 2, '#fff3ce');
  rechthoek(ctx, basis + 3, 1 - breedte / 2, 5, breedte - 2, '#f7af34');
  rechthoek(ctx, basis + 12, -4, 5, 8, rand);
  rechthoek(ctx, basis + 13, -3, 3, 6, '#f75740');
  rechthoek(ctx, basis + 16, -1, 3, 2, '#ffdc69');
  ctx.restore();
}

function frietchinees(ctx, speler, pose) {
  const sindsRaak = held.bescherming - speler.bescherming;
  if (sindsRaak >= treffer.indrukken.length && Math.floor(speler.bescherming / 5) % 2) ctx.globalAlpha = 0.45;
  if (tekenSpeler(ctx, speler, pose)) return;
  const fase = speler.pas * Math.PI;
  const wiebel = Math.round(Math.sin(fase) * 2);
  const dein = Math.round(Math.abs(Math.sin(fase)) * 2);
  const { x, y } = speler.looprichting;
  const onder = held.straal;
  if (pose?.druk) ctx.translate(0, pose.druk);
  for (const kant of [-1, 1]) {
    const pas = kant * wiebel;
    rechthoek(ctx, kant * 7 - 5 + x * pas, onder - 6 + y * pas, 10, 6, rand);
  }
  blok(ctx, -13 - wiebel, -11 + dein, 26, 16, '#eb5941', '#fff0cd', '#992e37');
  const hoofdY = onder - held.hoogte - dein;
  blok(ctx, wiebel - held.breedte / 2, hoofdY, held.breedte, 26,
    '#ffcb47', '#fff3a8', '#df7628');
  schrijf(ctx, tekst.speler, wiebel + speler.blik.x * 3, hoofdY + 5 + speler.blik.y, 2, rand);
  knijpfles(ctx, speler);
}

// Laat de rand snel naar de schadegrens uitlopen, zonder eroverheen
// te schieten. Daarna wordt alleen de vulling nog sterker.
export function gevarenring(ctx, v, minderBeweging = false) {
  const tomaat = v.spel.actie === 'ontploffen';
  const { x, y } = tomaat ? v : v.steek;
  const grens = tomaat ? v.spel.knalStraal : v.steek.straal;
  const begin = Math.min(1, (v.tijd + 1) / Math.min(groenteBeeld.ringGroei, v.signaal.duur));
  const groei = minderBeweging ? 1 : 1 - (1 - begin) ** 3;
  const r = grens * (groenteBeeld.ringBegin + (1 - groenteBeeld.ringBegin) * groei);
  const t = Math.min(1, v.tijd / v.signaal.duur);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r - 1, 0, Math.PI * 2);
  ctx.fillStyle = tomaat ? '#e8361c' : '#f59b1c';
  ctx.globalAlpha = (0.13 + 0.21 * t) * groei;
  ctx.fill();
  ctx.globalAlpha = groei;
  ctx.strokeStyle = '#1a1014aa';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = t > 0.8 ? '#fffaf0' : tomaat ? '#ff9fa4' : '#ffda89';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function grondaanval(ctx, v) {
  const x = Math.round(v.steek.x), y = Math.round(v.steek.y);
  const { hoogte, omhoog, zakkenNa, gruis } = grondsteek;
  const t = v.tijd + 1;
  const zak = Math.max(0, (t - zakkenNa) / (v.spel.aanvalDuur - zakkenNa));
  const sprong = Math.min(1, t / omhoog);
  const veer = Math.max(0, 1 - Math.abs(t - omhoog) / omhoog);
  const h = Math.round(hoogte * sprong * (1 - zak ** 1.4) + 6 * veer);
  if (!h) return;
  const gat = Math.min(14, h + 2);
  rechthoek(ctx, x - gat, y - 2, 2 * gat, 6, '#2b1721');
  rechthoek(ctx, x - gat + 3, y - 4, 2 * gat - 6, 10, rand);
  if (t < gruis) {
    const deel = t / gruis;
    for (let i = 0; i < 12; i++) {
      const hoek = i * Math.PI / 6;
      const afstand = (v.steek.straal + i % 4 * 3) * Math.sqrt(deel);
      const boog = (12 + i % 3 * 7) * 4 * deel * (1 - deel);
      const maat = Math.ceil((1 - deel) * (3 + i % 3));
      rechthoek(ctx, x + Math.round(Math.cos(hoek) * afstand), y + Math.round(Math.sin(hoek) * afstand / 2 - boog),
        maat, maat, t <= omhoog ? '#ffebba' : i % 2 ? '#f7974a' : '#a95537');
    }
  }
  // Alleen de omgekeerde punt steekt boven de vloer uit.
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 10, y + 2 - h, 20, h);
  ctx.clip();
  const beeld = plaatje(v.naam) && plaatje('wortel-actie');
  if (beeld) ctx.drawImage(beeld, 7 * beeld.height + 12, 8, 20, 26, x - 10, y + 2 - h, 20, hoogte + 10);
  else {
    blok(ctx, x - 9, y + 2 - h, 18, hoogte + 10, ...v.spel.kleuren);
    schrijf(ctx, v.spel.letter, x, y + 10 - h, 1, rand);
  }
  ctx.restore();
}

function vloerschaduwen(ctx, spel, figuren) {
  const { speler, druppels, klodders } = spel;
  for (const k of klodders) schaduwKlodder(ctx, k);
  for (const figuur of [...figuren, ...druppels]) {
    if (figuur.onder) continue;
    if (figuur.ei) {
      eiSchaduw(ctx, figuur);
      continue;
    }
    if (figuur.tuit && figuur.leeftijd < animatie.opVlieglijn) continue;
    if (figuur === speler || (figuur.spel && (figuur.spel.patroon || vijandPlaatje(figuur)))) {
      // De schaduw blijft op de vloer bij de zolen, ook tijdens een sprong.
      const { breedte, midden } = figuur === speler
        ? spel.pose?.schaduw ?? { breedte: 12, midden: 0 }
        : { breedte: breedteSchaduw(figuur), midden: 0 };
      const x = Math.round(figuur.x + midden), y = Math.round(figuur.y) + (figuur === speler ? held.straal : 6);
      const hoogte = figuur.baas ? 6 : breedte < 11 ? 2 : 3;
      ctx.save();
      if (figuur !== speler) ctx.globalAlpha *= zichtOpVijand(spel, figuur);
      for (let rij = -hoogte; rij <= hoogte; rij++) {
        const helft = Math.round(breedte * Math.sqrt(1 - (rij / (hoogte + 0.4)) ** 2));
        rechthoek(ctx, x - helft, y + rij, 2 * helft, 1, '#1a101499');
      }
      ctx.restore();
      continue;
    }
    ctx.beginPath();
    ctx.ellipse(figuur.x, figuur.y, 6, 2, Math.atan2(figuur.vy, figuur.vx), 0, 2 * Math.PI);
    ctx.fillStyle = '#1a101477';
    ctx.fill();
  }
}

function ondergrond(ctx, spel, effecten, figuren) {
  const { plassen } = spel;
  const obstakels = spel.inrichting ?? spel.obstakels;
  ctx.save();
  vloerPad(ctx, spel.gebied);
  tekenPlassen(ctx, plassen, effecten.spoor);
  tekenSlagschaduw(ctx, spel);
  vloerschaduwen(ctx, spel, figuren);
  spel.stof?.teken(ctx);
  // Eerst de vloer, dan de obstakels. Zo verdwijnen ook de ringen en
  // de schaduwen van de schoenen achter de omtrek van het aanrecht.
  for (const v of figuren) {
    if (v.spel?.schillen || v.signaal?.soort === 'springen') {
      tekenUiVloer(ctx, v, spel.minderBeweging);
      if (v.ring) tekenSchilring(ctx, v.ring, spel.minderBeweging);
    }
    else if (v.baan) tekenBocht(ctx, v);
    else if (v.spel?.patroon) tekenBaan(ctx, v);
    if (v.fase === 'aanval' && v.signaal?.soort === 'schuiven' && !spel.minderBeweging) tekenGolf(ctx, v);
    if (v.fase === 'aankondiging' && (v.steek || v.spel.actie === 'ontploffen')) gevarenring(ctx, v, spel.minderBeweging);
  }
  for (const w of spel.baas?.worpen ?? []) tekenLanding(ctx, w);
  for (const bom of spel.bommen ?? []) gevarenring(ctx, {
    tijd: bom.tijd, steek: { ...bom, straal: bitterbal.straal }, signaal: bitterbal, spel: {},
  }, spel.minderBeweging);
  const beelden = tegelsVoor(obstakels);
  const hoog = [];
  for (const [i, o] of obstakels.entries()) {
    if (o.balie) continue;
    const x = o.x - tegel / 2, y = o.y - tegel / 2;
    const beeld = beelden[i];
    if (beeld && beeld.height > tegel) hoog.push({ meubel: o, beeld, y: o.y });
    else if (beeld) effecten.metSaus(ctx, o, laag => laag.drawImage(beeld, x, y + tegel - beeld.height));
    else if (o.blokkeertSchot) {
      blok(ctx, x, y, tegel, tegel, '#3b7a8c', '#f6e6c0', '#1f3a4d');
      schrijf(ctx, o.teken, o.x, o.y - 8, 2, '#393148');
    } else {
      rechthoek(ctx, x, y, tegel, tegel, '#171220');
      rechthoek(ctx, x + 1, y + 1, tegel - 2, tegel - 2, '#0f0b18');
      schrijf(ctx, o.teken.toUpperCase(), o.x, o.y - 4, 1, '#584463');
    }
  }
  ctx.restore();
  effecten.tekenOmgeving(ctx);
  return hoog;
}

export function vormVijand(v) {
  const waarschuwing = v.fase === 'aankondiging' && v.signaal.beeld;
  const beeld = vijandPlaatje(v);
  const p = beeld && v.pose;
  let b = beeld?.height ?? (v.spel.patroon ? 2 * v.straal + 4 : v.roosje ? 18 : 30);
  let h = b + (p?.adem ?? 0);
  let licht = p ? p.raak < treffer.wit : v.flits > 0;
  let zweef = (p?.lift ?? 0) + (v.hoogte ?? 0);
  if (beeld && v.spel.vel) {
    const maat = 2 * Math.round(beeld.height / 2 * v.straal / v.spel.straal);
    const druk = (p?.druk ?? 0) - (p?.rek ?? 0);
    const hoogte = Math.round(maat * (p?.hoogteFactor ?? 1)) + (p?.adem ?? 0) - druk;
    const voet = v.baas ? Math.round(v.straal / 2) : 7;
    return { b: maat + 2 * Math.round(druk / 3), h: hoogte, boven: voet - hoogte - zweef, licht, waarschuwing };
  }
  if (v.spel.vliegt && !p) {
    const slag = Math.sin(v.slag * 2 * Math.PI / v.spel.slag);
    b += 2 * Math.round(3 * slag);
    zweef = 6 + Math.round(3 * slag);
  }
  if (waarschuwing === 'zwellen') {
    b = h = b + 2 * Math.round(8 * v.tijd / v.signaal.duur);
    licht ||= v.tijd % 8 < (p ? 2 : 4);
  } else if (waarschuwing === 'slurpen') {
    b -= 2 * Math.round((p ? 1 : 3) * Math.abs(Math.sin(v.tijd / 4)));
    h += p ? Math.round(3 * Math.sin(Math.PI * v.tijd / v.signaal.duur)) : 5;
  }
  if (v.fase === 'splitsen') b += 2 * Math.round(5 * v.tijd / v.spel.splits.duur);
  if (v.fase === 'herstel') h -= v.baas && v.signaal.soort === 'eieren' ? 10 :
    p ? Math.round(4 * Math.max(0, 1 - v.tijd / (v.rust || v.spel.herstel))) : 5;
  if (p?.druk) {
    b += 2 * Math.round(p.druk / 3);
    h -= p.druk;
  }
  return { b, h, boven: 7 - h - zweef, licht, waarschuwing };
}

export function tekenVijand(ctx, v, oplichten = false, camera) {
  const { b, h, boven, licht, waarschuwing } = vormVijand(v);
  const beeld = vijandPlaatje(v);
  if (beeld) {
    tekenGroente(ctx, v, beeld, { b, h, boven, licht, oplichten });
  } else {
    if (licht) rechthoek(ctx, -b / 2, boven, b, h, '#fff');
    else blok(ctx, -b / 2, boven, b, h, ...v.spel.kleuren);
    const maat = v.roosje ? 1 : v.baas && h > 32 ? 3 : 2;
    const rol = !waarschuwing && v.rol;
    const x = rol ? Math.round(Math.sin(rol) * 5) : 0;
    const y = rol ? Math.round(Math.cos(rol) * 3) : 0;
    schrijf(ctx, v.spel.letter, x, boven + Math.floor((h - 7 * maat) / 2) - 1 + y, maat, rand);
  }
  if (waarschuwing) {
    const hoogte = boven - (v.spel.vliegt ? 9 : 0) + (beeld && v.baas ? Math.floor(b / 5) : 0);
    const x = Math.round(v.x), y = Math.round(v.y) + hoogte - 17;
    // Aan de achterwand past het teken naast de kruin. Laat de titel vrij.
    const bovenrand = vloer.y + Math.round(camera?.y ?? 0);
    if (y < bovenrand - 23) {
      const kant = x < vloer.x + (camera?.x ?? 0) + vloer.breedte / 2 ? 1 : -1;
      return { x: x + kant * (Math.ceil(b / 2) + 7), y: bovenrand - 18 };
    }
    return { x, y };
  }
}

// De eerste twee beelden vormen een druppel. Daarna sluit die geleidelijk
// aan op de gewone baan. Bereik en botsingen blijven voor alle richtingen gelijk.
export function oliePunt(d) {
  const hoogte = fles.hoogte * Math.min(1, (1 - d.afstand / d.bereik) / (1 - fles.dalenVanaf));
  const baan = { x: d.x, y: d.y - hoogte, r: d.straal };
  if (!d.tuit || d.leeftijd >= animatie.opVlieglijn) return baan;
  const los = Math.max(0, d.leeftijd - animatie.losVanTuit - 1);
  const t = los / (animatie.opVlieglijn - animatie.losVanTuit - 1);
  const overgang = t * t * (3 - 2 * t);
  const x = d.tuit.x + d.vx * los, y = d.tuit.y + d.vy * los;
  return {
    x: x + (baan.x - x) * overgang,
    y: y + (baan.y - y) * overgang,
    r: Math.min(d.straal, d.leeftijd),
  };
}

// Het voorste punt volgt de bestaande vliegbaan. Alleen het dunne
// uiteinde beweegt opzij. De golf loopt van de tuit naar achteren.
export function oliesliert(d) {
  const { x, y, r } = oliePunt(d);
  const lanceert = d.tuit && d.leeftijd < animatie.opVlieglijn;
  const dx = lanceert ? x - d.tuit.x : d.vx;
  const dy = lanceert ? y - d.tuit.y : d.vy;
  const hoek = Math.atan2(dy, dx);
  const fase = d.leeftijd * 2 * Math.PI / olie.golfTijd;
  const landing = Math.min(1, Math.max(0, (d.bereik - d.afstand) / olie.lengteSliert));
  const uitstroom = lanceert ? Math.hypot(dx, dy) : d.afstand;
  const lengte = Math.min(uitstroom, olie.lengteSliert * (0.94 + 0.1 * Math.sin(fase))) * landing;
  const golf = Math.min(1, lengte / olie.lengteSliert) * olie.golfHoogte;
  const zwaai = t => Math.sin(fase - t * 5.4) * golf * t;
  return { x, y, hoek, r: Math.max(1.3, r * olie.straalSliert), lengte,
    bocht: zwaai(0.52), eind: zwaai(1) };
}

export function tekenSchot(ctx, d) {
  const { x, y, hoek, r, lengte, bocht, eind } = oliesliert(d);
  const [basis, glans, rand] = saustinten[d.saus] ?? ['#f59b1c', '#ffd23f', '#7a2c12'];
  ctx.save();
  ctx.translate(x + 0.5, y + 0.5);
  ctx.rotate(hoek);
  if (lengte < 2) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = glans;
    ctx.fill();
  } else {
    // De bolle kant, het slingerende lint en de punt vormen één omtrek.
    const l = lengte, b = bocht * 2 - eind / 2;
    ctx.beginPath();
    ctx.moveTo(-l, eind);
    ctx.bezierCurveTo(-l * .69, b - 1, -l * .52, b - 1.6, -r, -r * .84);
    ctx.bezierCurveTo(r * 1.52, -r * 1.47, r * 1.52, r * 1.24, 0, r);
    ctx.bezierCurveTo(-l * .42, b + 1.6, -l * .7, b + 1, -l, eind);
    ctx.closePath();
    ctx.strokeStyle = rand;
    ctx.lineWidth = 1.45;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.fillStyle = basis;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-l, eind);
    ctx.bezierCurveTo(-l * .69, b - .55, -l * .48, b - 1, -r, -r * .72);
    ctx.quadraticCurveTo(r, -r * 1.24, r * .8, 0);
    ctx.quadraticCurveTo(0, 1, -r, .6);
    ctx.bezierCurveTo(-l * .48, b + .2, -l * .7, b + .25, -l, eind);
    ctx.fillStyle = glans;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-.25, -r * .42, r * .5, r * .25, 0, 0, 2 * Math.PI);
    ctx.fillStyle = '#fffaf0';
    ctx.fill();
  }
  ctx.restore();
}

function breedteSchaduw(v) {
  if (v.lagen !== undefined) return 14 + v.lagen * 5;
  if (v.spel.patroon) return v.baas ? v.straal + 6 : v.straal;
  if (v.roosje) return 7;
  if (v.spel.vliegt) return 10 - Math.round((v.pose?.lift ?? 0) / 4);
  if (v.spel.actie === 'ontploffen') return Math.round(vormVijand(v).b * 0.39);
  const profiel = v.pose?.hoek % 4 === 2;
  return (profiel ? 8 : 11) + Math.round((v.pose?.druk ?? 0) / 3);
}

export function tekenLoper(ctx, spel) {
  const { speler, pose } = spel;
  ctx.save();
  ctx.translate(Math.round(speler.x), Math.round(speler.y));
  rechthoek(ctx, -10, 5, 20, 5, '#1a101488');
  rechthoek(ctx, -13, 6, 26, 3, '#1a101477');
  frietchinees(ctx, speler, pose);
  ctx.restore();
}

export function tekenFiguren(ctx, spel, effecten, wissel) {
  const { speler, vijanden, druppels, klodders } = spel;
  const zichtbaar = vijanden.filter(v => zichtOpVijand(spel, v) > 0 &&
    (v.spel.actie !== 'ontploffen' || ['rust', 'aankondiging'].includes(v.fase)));
  const rit = wissel?.soort === 'uitrijden' || wissel?.soort === 'aankomen';
  const verborgen = rit || wissel?.soort === 'doorlopen' || wissel?.soort === 'trap' || wissel?.soort === 'binnenvallen';
  const figuren = verborgen ? [...zichtbaar] : [...zichtbaar, speler];
  tekenKetchup(ctx, spel);
  const eieren = spel.baas?.eieren.map(eiLaag) ?? [];
  figuren.push(...eieren);
  const hoog = ondergrond(ctx, spel, effecten, wissel ? [...zichtbaar, ...eieren] : figuren);
  tekenBladen(ctx, spel);
  if (spel.winkel) patatty(ctx, spel, wissel);
  if (spel.kennel) tekenKennel(ctx, spel);
  tekenBuit(ctx, spel, effecten);
  // Een vlieger blijft ook boven de bovenrand van een hoge kast zichtbaar.
  figuren.push(...hoog);
  if (spel.tako && !rit) figuren.push(spel.tako);
  if (spel.auto && !spel.auto.vertrokken) figuren.push({ auto: true, y: rit ? Infinity : spel.auto.y - 20 });
  figuren.sort((a, b) => Number(!!a.spel?.vliegt) - Number(!!b.spel?.vliegt) || a.y - b.y);
  for (const v of zichtbaar) {
    if (v.steek && v.fase === 'aanval' && v.tijd >= grondsteek.zakkenNa) grondaanval(ctx, v);
  }
  const signalen = [];
  for (const figuur of figuren) {
    if (figuur.onder) continue;
    if (figuur.ei) {
      tekenEi(ctx, figuur, spel.minderBeweging);
      continue;
    }
    if (figuur.auto) {
      tekenAuto(ctx, spel, wissel);
      continue;
    }
    if (figuur === spel.tako) {
      tekenTako(ctx, figuur, spel.minderBeweging, spel.terugkomst);
      continue;
    }
    if (figuur.meubel) {
      const { meubel: o, beeld } = figuur;
      effecten.metSaus(ctx, o, laag => {
        if (o.naam === 'Koelkast') tekenKoelkast(laag, o, beeld);
        else laag.drawImage(beeld, o.x - tegel / 2, o.y + tegel / 2 - beeld.height);
      });
      continue;
    }
    ctx.save();
    ctx.translate(Math.round(figuur.x), Math.round(figuur.y));
    if (figuur === speler && spel.kijkt) {
      const buk = Math.sin(Math.PI * spel.kijkt / koelkast.kijken);
      // Buig langs de deur naar de vrije kant van het open vak.
      ctx.translate(-Math.round(7 * buk), Math.round(buk * 2));
      ctx.rotate(0.13 * buk);
      frietchinees(ctx, speler, { naam: 'draai', beeld: 4, druk: Math.round(buk * 7) });
    } else if (figuur === speler) frietchinees(ctx, speler, spel.pose);
    else {
      const alpha = zichtOpVijand(spel, figuur);
      ctx.globalAlpha *= alpha;
      if (figuur.pose?.bloot !== undefined && !spel.minderBeweging) tekenUiStof(ctx, figuur, false);
      if (figuur.spel.vel === 'bernard' && !spel.minderBeweging) tekenVliegen(ctx, figuur);
      if (figuur.spel.vel === 'psychokip' && figuur.fase === 'rust' && !spel.minderBeweging) tekenScherven(ctx, figuur);
      const signaal = effecten.metSaus(ctx, figuur, laag => tekenVijand(laag, figuur, spel.lamplicht, spel.camera), true);
      if (figuur.pose?.bloot !== undefined && !spel.minderBeweging) tekenUiStof(ctx, figuur, true);
      if (signaal) signalen.push({ ...signaal, alpha });
    }
    ctx.restore();
  }
  for (const v of zichtbaar) {
    if (v.steek && v.fase === 'aanval' && v.tijd < grondsteek.zakkenNa) grondaanval(ctx, v);
  }
  // De waarschuwing mag niet achter een andere vijand verdwijnen.
  for (const { x, y, alpha } of signalen) {
    ctx.save();
    ctx.globalAlpha *= alpha;
    rechthoek(ctx, x - 8, y, 16, 17, rand);
    schrijf(ctx, '!', x, y + 2, 2, '#fff6e3');
    ctx.restore();
  }
  tekenBommen(ctx, spel, effecten);
  tekenGepakt(ctx, spel);
  for (const d of druppels) tekenSchot(ctx, d);
  tekenItemAanvallen(ctx, spel);
  for (const k of klodders) tekenKlodder(ctx, k);
  for (const w of spel.baas?.worpen ?? []) tekenWorp(ctx, w, spel.minderBeweging);
  for (const ring of spel.baas?.ringen ?? []) tekenSchilring(ctx, ring, spel.minderBeweging);
  if ((spel.baas?.type.vel === 'bernard' || spel.baas?.type.schillen) && zichtbaar.length) {
    tekenKreet(ctx, zichtbaar[0], spel.minderBeweging);
  }
}
