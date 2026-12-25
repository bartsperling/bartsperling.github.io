import { animatie, groenteBeeld as ritme, licht as belichting, treffer } from '../data/instellingen.js';
import { richtingVan } from './frietchinees.js';
import { plaatje, flitsbeeld, baasVak } from './plaatjes.js';
import { baasPose } from './baasposes.js';

const rond = 2 * Math.PI;

function draai(p, doel) {
  if (p.wacht) p.wacht--;
  if (p.hoek === doel || p.wacht) return;
  const kant = (doel - p.hoek + 8) % 8 <= 4 ? 1 : -1;
  p.hoek = (p.hoek + kant + 8) % 8;
  p.wacht = animatie.draaiStap;
}

function lopen(v, p, stap, wortel) {
  const lengte = v.roosje ? ritme.roosjePas : wortel ? ritme.wortelPas : ritme.pasPaar;
  p.afstand = (p.afstand + stap) % lengte;
  const fase = p.afstand / lengte;
  const pas = Math.floor(fase * 8);
  const til = Math.abs(Math.sin(rond * fase));
  if (v.roosje) {
    p.naam = 'roosje';
    p.lift = Math.round(3 * til);
    p.kantel = Math.sin(rond * fase) * 0.22;
    return;
  }
  p.naam = wortel ? 'wortel-draai' : 'broccoli-draai';
  p.beeld = p.hoek;
  if (p.druk > 0 && v.pose?.naam && !wortel) {
    // Tijdens de terugduw blijft het aanzicht van de geraakte pas behouden.
    const { naam, beeld, benen, pas, omgekeerd } = v.pose;
    Object.assign(p, { naam, beeld, benen, pas, omgekeerd });
    return;
  }
  if (!stap || p.druk > 0) return;
  p.adem = 0;
  p.lift = Math.round(til);
  p.kantel = Math.sin(rond * fase) * 0.055;
  const mars = ['broccoli-pas', null, 'broccoli-rechts', null, null, null, 'broccoli-opzij'];
  if (!wortel && mars[p.hoek]) {
    p.naam = mars[p.hoek];
    p.beeld = pas;
    return;
  }
  // Achteraanzicht en driekwart houden hun eigen gezicht, rug en uitrusting.
  // De voeten wisselen in dezelfde pas als bij het recht vooruit lopen.
  p.benen = wortel ? 'wortel-actie' : 'broccoli-pas';
  p.pas = wortel ? [0, 0, 1, 1, 2, 2, 1, 1][pas] : pas;
  p.omgekeerd = p.hoek > 4;
}

function wortelActie(v, p, knipper) {
  if (p.hoek !== 0) return;
  if (p.druk > 0 || knipper && v.fase === 'rust') p.beeld = 1;
  else if (v.fase === 'aankondiging') {
    p.beeld = v.tijd < ritme.roep ? 4 : 3;
    if (p.beeld === 4) p.lift = Math.round(2 * Math.sin(Math.PI * v.tijd / ritme.roep));
  } else if (v.fase === 'aanval' && v.tijd < ritme.roep) {
    p.beeld = v.tijd < ritme.roep / 2 ? 5 : 3;
  } else return;
  p.naam = 'wortel-actie';
  p.benen = null;
}

function prei(v, p, knipper) {
  const duikt = v.fase === 'aanval';
  const rem = v.fase === 'herstel' ? Math.max(0, 1 - v.tijd / ritme.duikRem) : 0;
  const slag = p.slag / v.spel.slag;
  p.naam = 'prei-slag';
  p.beeld = Math.floor(slag * 8);
  p.adem = 0;
  p.lift = ritme.zweven + Math.round(2 * Math.sin(rond * slag) + 2 * Math.sin(rond * p.t / ritme.adem));
  p.dicht = knipper || p.druk > 0 || rem > 0.3;
  if (duikt || rem) {
    p.lift -= Math.round(ritme.zweven * (duikt ? 1 : rem));
    p.duik = duikt ? ritme.duikRek : -ritme.duikRek * rem;
    p.kantel = v.richting.x * p.duik * 2;
  }
}

function tomaat(v, p, knipper, kijkt) {
  const bol = v.fase === 'aankondiging';
  p.naam = 'tomaat-bol';
  p.beeld = bol ? 4 + Math.floor(4 * v.tijd / v.signaal.duur) : knipper ? 3 : kijkt ? 1 : 0;
  if (!bol && !knipper && p.t % ritme.knipperNa < ritme.knipperDuur + 3) p.beeld = 2;
  if (p.druk > 0) p.beeld = 7;
  // De laatste fractie van de omwenteling loopt uit terwijl de wangen opzwellen.
  const verschil = (v.rol ?? 0) - (v.pose?.rol ?? 0);
  p.rol = v.rol;
  const hoek = (v.pose?.kantel ?? 0) + verschil * p.kant;
  p.kantel = bol ? Math.atan2(Math.sin(hoek), Math.cos(hoek)) * Math.max(0, 1 - v.tijd / 10) : hoek;
  if (bol) p.adem = 0;
}

function smoothie(v, p, knipper, kijkt) {
  p.naam = 'smoothie-slurp';
  p.beeld = knipper ? 2 : kijkt ? 1 : 0;
  if (v.fase === 'aankondiging') p.beeld = ritme.slurp[Math.floor(ritme.slurp.length * v.tijd / v.signaal.duur)];
  if (v.fase === 'aanval') p.beeld = ritme.spuug[v.tijd % v.spel.tussen];
  // Het laatste spuugje valt precies op de overgang naar herstel.
  if (v.fase === 'herstel') p.beeld = v.tijd < 3 ? 6 : v.tijd < v.spel.herstel / 2 ? 7 : p.beeld;
  if (p.druk > 0 && p.beeld !== 6) p.beeld = 4;
  if (p.beeld === 6) p.kantel = -p.kant * 0.12;
  if (p.beeld === 5) p.adem = 2;
}

// Eén beeld per spelstap. De eigen klok loopt ook voor de eerste beweging
// in een kamer. Alleen de spelregels beslissen wanneer een aanval begint.
export function vijandPose(v, speler, begonnen = true) {
  const oud = v.pose;
  const dx = v.x - (oud?.x ?? v.x), dy = v.y - (oud?.y ?? v.y);
  const stap = v.flits || oud?.flits ? 0 : Math.hypot(dx, dy);
  const t = (oud?.t ?? (v.x + 3 * v.y) % ritme.adem) + 1;
  const raak = v.flits === treffer.flitsStappen ? 0 : (oud?.raak ?? Infinity) + 1;
  const p = {
    x: v.x, y: v.y, t, hoek: oud?.hoek ?? 0, wacht: oud?.wacht ?? 0,
    afstand: oud?.afstand ?? 0, kant: Math.sign(speler.x - v.x) || oud?.kant || 1,
    flits: v.flits, raak, druk: treffer.indrukken[raak] ?? 0,
    lift: 0, kantel: 0, beeld: 0, adem: Math.round(Math.sin(rond * t / ritme.adem)),
  };
  if (v.spel.vel) return baasPose(v, p);
  const knipper = t % ritme.knipperNa < ritme.knipperDuur;
  const kijkt = t % ritme.kijkNa < ritme.kijkNa / 5;
  const blik = stap ? richtingVan({ x: dx, y: dy }) : oud?.hoek ?? 0;
  switch (v.spel.actie) {
    case 'volgen':
      draai(p, stap ? blik : begonnen ? richtingVan({ x: speler.x - v.x, y: speler.y - v.y }) : kijkt ? 1 : 0);
      lopen(v, p, stap, false);
      break;
    case 'steken':
      draai(p, v.fase === 'rust' && stap ? blik : 0);
      lopen(v, p, stap, true);
      wortelActie(v, p, knipper);
      break;
    case 'duiken': {
      const mikken = v.fase === 'aankondiging' || v.fase === 'aanval';
      draai(p, mikken ? richtingVan(v.richting) : v.fase === 'rust' && stap ? blik : 0);
      p.slag = ((oud?.slag ?? 0) + (begonnen ? (v.slag - (oud?.vorigeSlag ?? 0) + v.spel.slag) : 1)) % v.spel.slag;
      p.vorigeSlag = v.slag;
      prei(v, p, knipper);
      break;
    }
    case 'ontploffen': tomaat(v, p, knipper, kijkt); break;
    case 'spugen': smoothie(v, p, knipper, kijkt); break;
  }
  return p;
}

export function animeerVijanden(spel, begonnen) {
  for (const v of spel.vijanden) v.pose = vijandPose(v, spel.speler, begonnen);
}

export function vijandPlaatje(v) {
  if (v.spel.vel) return baasVak(v.pose?.vel ?? v.spel.vel, v.pose?.beeld ?? 0);
  if (v.roosje) return plaatje('roosje');
  const basis = plaatje(v.naam);
  if (!basis || !v.pose?.naam) return basis;
  return plaatje(v.pose.naam) ?? basis;
}

// Een beetje extra helderheid binnen de omtrek. Rond de vijand
// blijft het licht van de kamer onveranderd.
const helder = new WeakMap();
function oplichtenVan(bron) {
  if (!helder.has(bron)) {
    const vel = bron.cloneNode();
    const ctx = vel.getContext('2d');
    ctx.filter = 'brightness(' + (1 + belichting.vijandLicht) + ')';
    ctx.drawImage(bron, 0, 0);
    helder.set(bron, vel);
  }
  return helder.get(bron);
}

export function tekenGroente(ctx, v, beeld, { b, h, boven, licht, oplichten }) {
  const p = v.pose;
  const vel = bron => licht ? flitsbeeld(bron) : oplichten ? oplichtenVan(bron) : bron;
  const maat = beeld.height;
  const index = beeld.width === maat ? 0 : p.beeld;
  ctx.save();
  ctx.translate(0, boven + h / 2);
  if (p?.kantel) {
    // Het middelpunt van het vruchtvlees ligt onder het steeltje.
    const as = p.naam === 'tomaat-bol' ? ritme.tomaatAs : 0;
    ctx.translate(0, as);
    ctx.rotate(p.kantel);
    ctx.translate(0, -as);
  }
  if (v.spel.vel && p?.omgekeerd) ctx.scale(-1, 1);
  if (p?.druk && v.duwX) {
    // De voeten blijven staan terwijl de klap het hoofd opzij slaat.
    const buig = -v.duwX * p.druk / maat;
    ctx.transform(1, 0, buig, 1, -buig * h / 2, 0);
  }
  if (p?.duik) {
    const { x, y } = v.richting;
    const rek = p.duik;
    ctx.transform(1 + rek * (x*x - y*y), 2*rek*x*y, 2*rek*x*y, 1 + rek * (y*y - x*x), 0, 0);
  }
  ctx.scale(b / maat, h / maat);
  ctx.translate(-maat / 2, -maat / 2);
  function deel(bron, nr, x, y, breedte, hoogte) {
    ctx.drawImage(vel(bron), nr * maat + x, y, breedte, hoogte, x, y, breedte, hoogte);
  }
  const benen = p?.benen && plaatje(p.benen);
  if (benen) {
    const grens = ritme.benenVanaf;
    deel(beeld, index, 0, 0, maat, grens);
    if (p.omgekeerd) { ctx.translate(maat, 0); ctx.scale(-1, 1); }
    deel(benen, p.pas, 0, grens, maat, maat - grens);
  } else if (p?.naam === 'prei-slag' && plaatje('prei-draai')) {
    // De bladeren klapperen onafhankelijk van de blik. De ogen blijven
    // open op de neergaande slag, behalve bij knipperen of schrikken.
    const rand = ritme.vleugelRand;
    const tot = ritme.preiKruin;
    const slag = p.druk > 0 ? 4 : index;
    deel(beeld, slag, 0, 0, maat, tot);
    deel(beeld, slag, 0, tot, rand, maat - tot);
    deel(beeld, slag, maat - rand, tot, rand, maat - tot);
    if (p.hoek) deel(plaatje('prei-draai'), p.hoek, rand, tot, maat - 2 * rand, maat - tot);
    else deel(beeld, p.dicht ? 4 : 0, rand, tot, maat - 2 * rand, maat - tot);
  } else if (p?.kant < 0 && index === 1 && (p.naam === 'tomaat-bol' || p.naam === 'smoothie-slurp')) {
    // De blik volgt de speler zonder het steeltje of het rietje te spiegelen.
    const [van, tot] = p.naam === 'tomaat-bol' ? ritme.tomaatOgen : ritme.smoothieOgen;
    deel(beeld, index, 0, 0, maat, van);
    deel(beeld, index, 0, tot, maat, maat - tot);
    ctx.translate(maat, 0);
    ctx.scale(-1, 1);
    deel(beeld, index, 0, van, maat, tot - van);
  } else deel(beeld, index, 0, 0, maat, maat);
  ctx.restore();
}
