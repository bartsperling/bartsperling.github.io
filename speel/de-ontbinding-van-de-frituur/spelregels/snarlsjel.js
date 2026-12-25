import { gevecht, stappenPerSeconde, vloer } from '../data/instellingen.js';
import { binnenVloer } from './obstakels.js';
import { raakSpeler, raken } from './groente.js';

const afstand = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const richting = (p, q) => Math.atan2(q.y - p.y, q.x - p.x);
const midden = { x: vloer.x + vloer.breedte / 2, y: vloer.y + vloer.hoogte / 2 };
const rond = 2 * Math.PI;

function herstel(v, tempo) {
  v.tijd = 0;
  v.fase = 'herstel';
  v.rust = Math.ceil(v.signaal.herstel / tempo);
}

function kondig(v, aanval) {
  v.fase = 'aankondiging';
  v.signaal = aanval;
  v.tijd = 0;
}

// De eerste barst ligt onder je voeten. Langs de lange kant van de vloer
// bollen nog twee plekken op. Het laatste gat is waar de ui omhoog schiet.
function graaf(v, speler, tempo) {
  const a = v.signaal;
  const kant = speler.x < midden.x ? 1 : -1;
  const op = speler.y > midden.y ? -1 : 1;
  v.gaten = [0, 1, 2].map(i => ({
    ...binnenVloer(speler.x + i * kant * a.spreiding,
      speler.y + (i % 2) * op * a.spreiding / 2, v.straal),
    straal: a.straal, los: a.duur + Math.round(i * a.tussen / tempo),
  }));
}

function uitbarsten(v, spel, acties, tempo) {
  const a = v.signaal;
  v.onder = v.tijd >= a.zakken && v.tijd < v.gaten.at(-1).los;
  for (const gat of v.gaten) {
    if (v.tijd !== gat.los) continue;
    if (raken(gat, spel.speler)) raakSpeler(spel.speler, a.naam, acties);
    acties.push({ soort: 'steek', x: gat.x, y: gat.y, straal: gat.straal });
    if (gat === v.gaten.at(-1)) {
      v.x = gat.x;
      v.y = gat.y;
      v.gaten = null;
      herstel(v, tempo);
      return;
    }
  }
}

function puisten(v, spel, tempo) {
  const a = v.signaal;
  const vrij = a.maximum - spel.vijanden.filter(u => !u.baas && u.levens).length;
  const aantal = spel.baas.woest ? a.maximum : a.aantal;
  v.puisten = [];
  const hoek = richting(midden, spel.speler) + Math.PI;
  for (let i = 0; i < 8 && v.puisten.length < Math.min(aantal, vrij); i++) {
    const t = hoek + [1, -1, 2, -2, 0, 3, -3, 4][i] * Math.PI / 4;
    const p = binnenVloer(midden.x + Math.cos(t) * vloer.breedte * 0.4,
      midden.y + Math.sin(t) * vloer.hoogte * 0.36, a.straal);
    if (afstand(p, spel.speler) < gevecht.veiligeAfstand ||
        spel.vijanden.some(u => afstand(p, u) < u.straal + 2 * a.straal)) continue;
    v.puisten.push({ ...p, straal: a.straal, los: a.duur + Math.round(v.puisten.length * a.tussen / tempo) });
  }
}

function knap(v, spel, acties, tempo, deelnemer) {
  const { uitje } = v.signaal;
  const p = v.puisten[0];
  if (p && v.tijd < p.los) return;
  if (p) {
    v.puisten.shift();
    // Een puist waar je inmiddels bij staat knapt leeg. Laat geen
    // uitgesteld uitje naast je verschijnen als je weer wegloopt.
    if (afstand(p, spel.speler) >= gevecht.veiligeAfstand &&
        !spel.vijanden.some(u => afstand(p, u) < u.straal + uitje.straal)) {
      spel.vijanden.push(deelnemer(uitje, p, uitje.levens));
    }
    acties.push({ soort: 'blop', puist: p });
  }
  if (!v.puisten.length) {
    v.puisten = null;
    herstel(v, tempo);
  }
}

// De uiteinden van het gat draaien met de rest van de ring mee.
// Waarschuwing en schade gebruiken precies dezelfde posities.
export function schilPunt(ring, i, r = ring.r) {
  const a = ring.aanval;
  const hoek = ring.hoek + i * rond / a.aantal + ring.kant * a.draai * (1 - a.start / r);
  return { x: ring.x + Math.cos(hoek) * r, y: ring.y + Math.sin(hoek) * r, straal: a.straal, hoek };
}

function werpSchillen(v, spel, acties, tempo) {
  const a = v.signaal;
  const ring = v.ring;
  ring.stap = a.tempo * tempo / stappenPerSeconde;
  spel.baas.ringen.push(ring);
  v.ring = null;
  v.lagen = Math.max(0, Math.ceil(v.levens * (a.lagen + 1) / v.spel.levens) - 1);
  acties.push({ soort: 'zwaai' });
  herstel(v, tempo);
  if (!v.lagen) v.rust = a.vlucht.schrik;
}

export function naUiTreffers(v, spel, acties) {
  const a = v.spel.schillen;
  // Bij zware treffers komen meerdere lagen met dezelfde ring los.
  // De laatste kwartbalk hoort bij het mannetje, ook na een bom.
  if (v.lagen && !v.ring && v.levens <= v.spel.levens * v.lagen / (a.lagen + 1)) {
    v.puisten = v.gaten = null;
    v.onder = false;
    kondig(v, a);
    const kant = v.lagen % 2 ? 1 : -1;
    v.ring = { x: v.x, y: v.y, r: a.start, aanval: a, kant,
      hoek: richting(v, spel.speler) + kant * (a.opening + 1) * Math.PI / a.aantal };
  }
  spel.baas.ringen = spel.baas.ringen.filter(ring => {
    ring.r += ring.stap;
    let binnen = false;
    for (let i = Math.ceil(a.opening / 2); i <= a.aantal - Math.ceil(a.opening / 2); i++) {
      const p = schilPunt(ring, i);
      if (afstand(p, binnenVloer(p.x, p.y, 0)) > p.straal) continue;
      binnen = true;
      if (raken(p, spel.speler)) raakSpeler(spel.speler, a.naam, acties);
    }
    return binnen;
  });
}

// Kies een uitweg over één as zodat je hem met de startfles kunt inhalen.
// Bij een muur wijkt hij uit naar de andere as. Tussendoor bevriest hij even.
function vlucht(v, speler, tempo) {
  const a = v.spel.schillen.vlucht;
  if (!v.uitweg) {
    const wegen = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) =>
      binnenVloer(v.x + x * a.afstand, v.y + y * a.afstand, v.straal))
      .filter(p => afstand(p, v) > v.straal);
    const score = p => afstand(p, speler) + afstand(p, v) * 0.65;
    v.uitweg = wegen.sort((p, q) => score(q) - score(p))[0];
    v.fase = 'vlucht';
    v.tijd = 0;
  }
  const d = afstand(v, v.uitweg), stap = a.tempo * tempo / stappenPerSeconde;
  const deel = d <= stap ? 1 : stap / d;
  v.x += (v.uitweg.x - v.x) * deel;
  v.y += (v.uitweg.y - v.y) * deel;
  if (deel === 1) {
    v.uitweg = null;
    v.fase = 'herstel';
    v.tijd = 0;
    v.rust = a.rust;
  }
}

export function uiStap(v, spel, acties, tempo, deelnemer) {
  if (v.fase === 'rust' || v.fase === 'herstel') {
    if (v.tijd < v.rust) return;
    if (!v.lagen) return vlucht(v, spel.speler, tempo);
    const a = v.spel.patroon[v.volgende];
    v.volgende = (v.volgende + 1) % v.spel.patroon.length;
    kondig(v, a);
    if (a.soort === 'uitbarsten') graaf(v, spel.speler, tempo);
    else puisten(v, spel, tempo);
    return;
  }
  if (!v.lagen) return vlucht(v, spel.speler, tempo);
  if (v.ring) {
    if (v.tijd >= v.signaal.duur) werpSchillen(v, spel, acties, tempo);
  } else if (v.gaten) uitbarsten(v, spel, acties, tempo);
  else if (v.puisten) knap(v, spel, acties, tempo, deelnemer);
}

export function springStap(v) {
  const a = v.signaal;
  if (v.tijd === 0) v.afzet = { x: v.x, y: v.y };
  const t = Math.min(1, (v.tijd + 1) / a.vlucht);
  v.hoogte = Math.round(4 * t * (1 - t) * a.hoogte);
  v.x = v.afzet.x + (v.doel.x - v.afzet.x) * t;
  v.y = v.afzet.y + (v.doel.y - v.afzet.y) * t;
  return t === 1;
}
