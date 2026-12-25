import { uiPose, uitjePose } from './uiposes.js';

// De getekende tussenstanden volgen de bestaande aanvalsduur. Tussen
// twee houdingen veert het gewicht van het lijf nog een paar pixels na.
const rust = [0, 1, 2, 3, 5, 4, 5, 0];
const glijStart = [5, 0, 1, 0, 6, 24, 7, 7, 8];
const glijStop = [11, 7, 23, 20, 5, 4, 5, 0, 1, 0];
const spuugStart = [12, 13, 14, 15, 16, 17, 18];
const spuugStop = [19, 20, 21];
const uitpuffen = [22, 21, 23, 21, 22, 21, 23, 21, 22, 21, 23, 20, 5];
const splitsen = [24, 24, 25, 26, 27, 28, 29, 29];
const remmen = [30, 31, 32, 33, 34, 35, 13, 14, 15, 16, 17, 12];

function reeks(beelden, tijd, duur) {
  return beelden[Math.min(beelden.length - 1, Math.floor(beelden.length * tijd / duur))];
}

// Hoogte van de getekende romp per houding (zonder het uitschietende
// oog). Overbrug de hoogteverschillen vanaf het midden van elke pose.
// Zo zakt hij in één beweging door en blijven de voeten op de vloer.
const romp = [61, 65, 60, 62, 60, 60, 58, 46, 52, 48, 49, 56, 63, 61, 63,
  63, 64, 66, 63, 62, 54, 44, 39, 48, 55, 53, 51, 51, 48, 49];
function veer(p, beelden, tijd, duur) {
  const stap = beelden.length * tijd / duur;
  const i = Math.min(beelden.length - 1, Math.floor(stap));
  const beeld = beelden[i];
  const verschil = stap - i - 0.5;
  const buur = beelden[i + Math.sign(verschil)] ?? beeld;
  const t = Math.abs(verschil);
  p.hoogteFactor = 1 + (romp[buur] / romp[beeld] - 1) * (3 - 2 * t) * t * t;
  return beeld;
}

export function eiBeeld(ei) {
  const t = ei.tijd - ei.vlucht;
  if (t <= 0) return 0;
  // De eierschaal veert bij de landing in. Een bezet uitkomstpunt
  // houdt het kipje in de schaal, alleen de ogen kijken door de kier.
  if (t < 5) return 1;
  return reeks([0, 0, 2, 2, 3, 3, 4, 4, 5], t, ei.aanval.broeden);
}

export const inzakken = { duur: 24, beelden: [30, 31, 32, 33, 34, 35] };

export function doodBeeld(tijd) {
  return reeks(inzakken.beelden, tijd, inzakken.duur);
}

function eierbrij(v, p) {
  const t = v.tijd;
  if (v.fase === 'splitsen') {
    p.rek = Math.round(3 * Math.sin(t * 0.62));
    return veer(p, splitsen, t, v.spel.splits.duur);
  }
  const spuugt = v.signaal?.soort === 'eieren';
  if (v.fase === 'aankondiging') {
    const deel = t / v.signaal.duur;
    p.rek = Math.round((spuugt ? 4 : -5) * Math.sin(Math.PI * deel));
    return veer(p, spuugt ? spuugStart : glijStart, t, v.signaal.duur);
  }
  if (v.fase === 'aanval') {
    p.rek = Math.round(2 * Math.sin(t * 0.52));
    return t < 3 ? 8 : 9 + Math.floor((t - 3) / 4) % 2;
  }
  if (v.fase === 'herstel') {
    if (spuugt) {
      if (t < 12) return veer(p, spuugStop, t, 12);
      p.rek = Math.round(2 * Math.sin((t - 12) * 0.27));
      return veer(p, uitpuffen, t - 12, v.rust - 12);
    }
    p.rek = Math.round(-5 * Math.sin(t * 0.4) * Math.max(0, 1 - t / 16));
    return veer(p, glijStop, t, v.rust);
  }
  return veer(p, rust, t, v.rust);
}

function psychokip(v, p) {
  const t = v.tijd;
  if (v.fase === 'rust') return 6 + Math.min(5, Math.floor(6 * t / v.rust));
  if (v.fase === 'aankondiging') {
    p.rek = Math.round(2 * Math.sin(2 * Math.PI * t / v.signaal.duur));
    return 18 + Math.min(5, Math.floor(6 * t / v.signaal.duur));
  }
  if (v.fase === 'aanval') {
    p.lift = Math.round(3 * Math.sin(t * Math.PI / 6) ** 2);
    return 24 + Math.floor(t / 2) % 6;
  }
  if (t < 16) {
    p.lift = Math.round(2 * Math.sin(t / 16 * Math.PI));
    p.kantel = -p.kant * 0.16 * Math.sin(t / 8 * Math.PI) * (1 - t / 16);
  }
  return reeks(remmen, t, v.rust);
}

const grijns = [0, 1, 2, 1, 0, 3, 4, 5, 6, 7, 6, 2, 1, 0];
const lezen = [8, 9, 10, 11, 11, 12, 11, 12, 11, 10, 13, 14, 15];
const zetten = [0, 1, 1, 2, 3, 3, 4];
const afremmen = [12, 13, 13, 14, 15];
export const valBernard = { duur: 55, beelden: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 15, 15] };

export function valBeeld(tijd) {
  return reeks(valBernard.beelden, tijd, valBernard.duur);
}

// Van recht naar ons toe via links naar de rug. Iedere hoek heeft acht
// eigen handstanden. Bij spiegelen houden we dezelfde arm aan de grond.
const aanzichten = [
  ['bernard-voor', 0], ['bernard-voor', 8], ['bernard-zij', 0],
  ['bernard-schuiven', 4], ['bernard-zij', 8],
  ['bernard-rugzijde', 0], ['bernard-rugzijde', 8],
  ['bernard-rug', 0], ['bernard-rug', 8],
];
const hoekstap = Math.PI / 8;

function meedraaien(v, p, pas, doel = v.koers ?? Math.PI) {
  const zijwaarts = p.kant > 0 ? 0 : Math.PI;
  const oud = v.pose?.draaihoek ?? (v.fase === 'aankondiging' ? zijwaarts : doel);
  const bocht = Math.atan2(Math.sin(doel - oud), Math.cos(doel - oud));
  // Bij een haarspeld draait het lijf over de kortste boog mee met de
  // snelheid. De kruisende sporen kunnen hem niet de andere kant op sturen.
  p.draaihoek = oud + Math.max(-hoekstap, Math.min(hoekstap, bocht));
  p.kantel = Math.max(-0.15, Math.min(0.15, bocht * 0.43));
  const stap = Math.round((p.draaihoek - Math.PI / 2) / hoekstap);
  const richting = ((stap % 16) + 16) % 16;
  const [vel, begin] = aanzichten[Math.min(richting, 16 - richting)];
  p.vel = vel;
  p.omgekeerd = richting > 8;
  p.kant = Math.abs(Math.cos(doel)) > 0.15 ? Math.sign(Math.cos(doel)) : v.pose?.kant ?? -1;
  return begin + (Math.floor(8 * pas) + (p.omgekeerd ? 4 : 0)) % 8;
}

function bernard(v, p) {
  const { tijd: t, signaal: a } = v;
  const richting = v.baan ? Math.cos(v.koers) : v.waaier ? Math.cos(v.waaier[Math.floor(v.waaier.length / 2)]) :
    v.doelen ? v.doelen[Math.floor(v.doelen.length / 2)].x - v.x : v.doel?.x - v.x;
  // De tekeningen kijken naar links. Ook tijdens het uitzwaaien blijft
  // hij naar zijn worp kijken als de speler achter hem langs loopt.
  p.kant = Math.sign(richting) || v.pose?.kant || p.kant;
  p.omgekeerd = p.kant > 0;
  if (v.fase === 'rust') return reeks(grijns, t % v.rust, v.rust);
  if (v.fase === 'dood') {
    p.vel = 'bernard-val';
    return valBeeld(t);
  }
  if (a.soort === 'schuiven') {
    p.vel = 'bernard-schuiven';
    if (v.fase === 'aankondiging') {
      const duur = v.rit ? a.keren : a.duur;
      const zak = t / duur;
      p.rek = Math.round(-5 * Math.sin(zak * Math.PI) + 2 * Math.sin(zak * 3 * Math.PI));
      if (v.rit) return meedraaien(v, p, zak);
      if (zak > 0.72) return meedraaien(v, p, 0);
      return reeks(zetten, t, duur);
    }
    if (v.fase === 'aanval') {
      const pas = (t % a.slag) / a.slag;
      p.rek = Math.round(2 * Math.sin(pas * 4 * Math.PI));
      return meedraaien(v, p, pas);
    }
    const rem = Math.floor(v.rust / 4);
    if (t < rem) {
      p.rek = Math.round(-4 * Math.sin(Math.PI * 2 * t / rem));
      // Uit de laatste bocht terug naar het zijaanzicht waarin hij opstaat.
      const uitrol = Math.ceil(rem / 4);
      if (t < uitrol) return meedraaien(v, p, t / a.slag, p.kant > 0 ? 0 : Math.PI);
      return reeks(afremmen, t - uitrol, rem - uitrol);
    }
    p.vel = v.spel.vel;
    return reeks(lezen, t - rem, v.rust - rem);
  }
  const begin = a.soort === 'munten' ? 0 : 8;
  p.vel = 'bernard-gooien';
  if (v.fase === 'aankondiging') {
    p.rek = Math.round(-3 * Math.sin(t / a.duur * 2 * Math.PI));
    return begin + reeks([0, 1, 2, 3, 3, 4], t, a.duur);
  }
  const worp = 13;
  if (t < worp) {
    p.rek = Math.round(-3 * Math.sin(t * Math.PI / worp));
    return begin + reeks([5, 6, 7], t, worp);
  }
  p.vel = v.spel.vel;
  return reeks(grijns, t - worp, v.rust - worp);
}

export function baasPose(v, p) {
  p.rek = 0;
  if (v.spel.schillen) return uiPose(v, p);
  if (v.spel.vel === 'uitje') return uitjePose(v, p);
  if (v.spel.vel === 'bernard') {
    p.beeld = bernard(v, p);
    return p;
  }
  // Bij langslopen blijft de neus naar het vastgelegde eindpunt wijzen.
  p.kant = (v.doel && Math.sign(v.doel.x - v.x)) || v.pose?.kant || p.kant;
  p.omgekeerd = p.kant < 0;
  p.beeld = v.spel.vel === 'psychokip' ? psychokip(v, p) : eierbrij(v, p);
  return p;
}
