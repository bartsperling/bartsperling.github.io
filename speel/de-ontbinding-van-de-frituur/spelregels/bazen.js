import { baasgevecht } from '../data/bazen.js';
import { gevecht, stappenPerSeconde, vloer } from '../data/instellingen.js';
import { binnenVloer } from './obstakels.js';
import { raakSpeler, raken } from './groente.js';
import { maakPlas } from './plassen.js';
import { tikBom } from './kaatsen.js';
import { beginSchuiver, schuiverStap } from './psychose.js';
import { naUiTreffers, springStap, uiStap } from './snarlsjel.js';

const afstand = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const midden = { x: vloer.x + vloer.breedte / 2, y: vloer.y + vloer.hoogte / 2 };

function deelnemer(type, plek, levens, baas = false) {
  return {
    x: plek.x, y: plek.y, spel: type, naam: type.naam, baas, levens, straal: type.straal,
    fase: 'rust', tijd: 0, rust: type.rust, flits: 0, volgende: 0,
  };
}

export function zetBaasKlaar(spel, type, diepte) {
  const maximum = type.verdieping ? type.levens : type.levens[diepte];
  spel.baas = { type, maximum, levens: maximum, gesplitst: false, woest: false, eieren: [], worpen: [] };
  const v = deelnemer(type, midden, maximum, true);
  if (type.schillen) {
    v.lagen = type.schillen.lagen;
    spel.baas.ringen = [];
  }
  spel.vijanden.push(v);
}

// Leg de eindplek vast bij de waarschuwing. De lijn stopt precies waar
// de voetcirkel tegen de muur komt, ook bij een schuine glijbeweging.
function richt(v, speler, aanval) {
  // De speler past dichter tegen de muur. Mik in dat geval langs de
  // plint, zodat een sprint op dezelfde wand niet onmiddellijk stopt.
  const plek = binnenVloer(speler.x, speler.y, v.straal);
  const doel = afstand(v, plek) > 1e-8 ? plek : midden;
  const lengteTotDoel = afstand(v, doel) || 1;
  const dx = (doel.x - v.x) / lengteTotDoel, dy = (doel.y - v.y) / lengteTotDoel;
  const grens = binnenVloer(v.x + dx * aanval.afstand, v.y + dy * aanval.afstand, v.straal);
  const lengte = Math.min(aanval.afstand, Math.abs(dx) > 1e-8 ? (grens.x - v.x) / dx : Infinity,
    Math.abs(dy) > 1e-8 ? (grens.y - v.y) / dy : Infinity);
  v.doel = { x: v.x + dx * lengte, y: v.y + dy * lengte };
}

function mikEieren(v, spel, aanval) {
  const { speler, baas, vijanden } = spel;
  const bezet = baas.eieren.length + vijanden.reduce((n, d) => n + (d.baas ? d.doelen?.length ?? 0 : 1), 0);
  const aantal = Math.min(baas.gesplitst ? aanval.perHelft : aanval.aantal, aanval.maximum - bezet);
  const hoek = Math.atan2(speler.y - v.y, speler.x - v.x);
  v.doelen = [];
  for (let i = 0; i < aantal; i++) {
    const opzij = (i - (aantal - 1) / 2) * aanval.spreiding;
    const doel = binnenVloer(speler.x - Math.sin(hoek) * opzij, speler.y + Math.cos(hoek) * opzij, aanval.kip.straal);
    if (v.doelen.every(p => afstand(p, doel) >= 2 * aanval.straal)) v.doelen.push(doel);
  }
}

function kondigAan(v, spel, acties) {
  const patroon = v.spel.patroon;
  let aanval = patroon[v.volgende];
  if (aanval.soort === 'eieren') {
    mikEieren(v, spel, aanval);
    if (!v.doelen.length) {
      v.doelen = null;
      v.volgende = (v.volgende + 1) % patroon.length;
      aanval = patroon[v.volgende];
    }
  }
  v.volgende = (v.volgende + 1) % patroon.length;
  v.signaal = aanval;
  v.fase = 'aankondiging';
  v.tijd = 0;
  if (aanval.soort === 'ontbijt') {
    const hoek = Math.atan2(spel.speler.y - v.y, spel.speler.x - v.x);
    v.doelen = [];
    for (let i = 0; i < aanval.aantal; i++) {
      const d = (i - (aanval.aantal - 1) / 2) * aanval.spreiding;
      const p = binnenVloer(spel.speler.x - d * Math.sin(hoek), spel.speler.y + d * Math.cos(hoek), aanval.straal);
      if (v.doelen.every(q => afstand(q, p) >= aanval.straal * 2)) v.doelen.push(p);
    }
  } else if (aanval.soort === 'munten') {
    const hoek = Math.atan2(spel.speler.y - v.y, spel.speler.x - v.x);
    v.waaier = Array.from({ length: aanval.aantal }, (_, i) =>
      hoek + (i - (aanval.aantal - 1) / 2) * aanval.hoek);
  } else if (aanval.soort === 'schuiven') {
    v.rit = 0;
    beginSchuiver(v, spel);
  } else if (aanval.afstand) {
    richt(v, spel.speler, aanval);
  }
  if (aanval.geluid) acties.push({ soort: aanval.geluid });
}

function spuugEieren(v, spel, acties) {
  const a = v.signaal;
  for (const doel of v.doelen) {
    const vlucht = Math.max(a.vlucht, Math.ceil(afstand(v, doel) * stappenPerSeconde / a.tempo));
    spel.baas.eieren.push({
      x: v.x, y: v.y, doel, aanval: a, straal: a.straal, vlucht, tijd: 0,
      vx: (doel.x - v.x) / vlucht, vy: (doel.y - v.y) / vlucht,
    });
  }
  if (v.doelen.length) acties.push({ soort: 'blop' });
  v.doelen = null;
}

function eierenStap(spel, acties) {
  const { speler, baas, vijanden } = spel;
  baas.eieren = baas.eieren.filter(ei => {
    const { vlucht, aanval, doel } = ei;
    if (++ei.tijd <= vlucht) {
      ei.x += ei.vx;
      ei.y += ei.vy;
      for (const bom of spel.bommen ?? []) {
        if (raken(ei, bom)) tikBom(bom, ei, ei.vx, ei.vy, 'klodder');
      }
      if (raken(ei, speler)) raakSpeler(speler, aanval.naam, acties);
      if (ei.tijd === vlucht) acties.push({ soort: 'spat', ...doel, hoogte: 0, dx: 0, dy: 1 });
    }
    // Een ei onder je voeten wacht tot je ver genoeg weg bent.
    if (ei.tijd < vlucht + aanval.broeden || afstand(doel, speler) < gevecht.veiligeAfstand) return true;
    if (vijanden.some(v => v.levens && afstand(v, doel) < v.straal + aanval.kip.straal)) return true;
    vijanden.push(deelnemer(aanval.kip, doel, aanval.kip.levens));
    acties.push({ soort: 'blop' });
    return false;
  });
}

function werp(v, spel, tempo, acties) {
  const a = v.signaal;
  const worpen = spel.baas.worpen;
  if (v.waaier) {
    const stap = a.tempo * tempo / stappenPerSeconde;
    for (const hoek of v.waaier) {
      worpen.push({ x: v.x, y: v.y, vx: stap * Math.cos(hoek), vy: stap * Math.sin(hoek),
        aanval: a, straal: a.straal, tijd: 0, vlucht: a.vlucht, kaatsen: a.kaatsen });
    }
    v.waaier = null;
  } else {
    for (const [i, doel] of v.doelen.entries()) {
      const vlucht = Math.ceil((a.vlucht + i * a.tussen) / tempo);
      worpen.push({ x: v.x, y: v.y, doel, aanval: a, tijd: 0, vlucht,
        vx: (doel.x - v.x) / vlucht, vy: (doel.y - v.y) / vlucht });
    }
    v.doelen = null;
  }
  acties.push({ soort: 'zwaai' });
  if (v.spel.stem) acties.push({ soort: v.spel.stem });
}

function worpenStap(spel, acties) {
  spel.baas.worpen = spel.baas.worpen.filter(w => {
    const a = w.aanval;
    w.tijd++;
    w.x += w.vx;
    w.y += w.vy;
    if (w.doel) {
      // Het ontbijt vliegt over hoofden heen. Alleen de landing is gevaarlijk.
      if (w.tijd < w.vlucht) return true;
      spel.plassen.push(maakPlas({ ...w.doel, naam: a.naam, spel: a, vorm: w.vlucht }));
      if (raken({ ...w.doel, straal: a.straal }, spel.speler)) raakSpeler(spel.speler, a.naam, acties, a.plasSchade);
      acties.push({ soort: 'blop' });
      return false;
    }
    const rand = binnenVloer(w.x, w.y, w.straal);
    // Een hoek kost één kaats. Spiegel ook het stukje voorbij de wand.
    if (rand.x !== w.x || rand.y !== w.y) {
      if (!w.kaatsen--) return false;
      if (rand.x !== w.x) { w.x = 2 * rand.x - w.x; w.vx *= -1; }
      if (rand.y !== w.y) { w.y = 2 * rand.y - w.y; w.vy *= -1; }
      w.kaats = w.tijd;
      acties.push({ soort: 'plong' });
    }
    if (raken(w, spel.speler)) {
      raakSpeler(spel.speler, a.naam, acties);
      return false;
    }
    return w.tijd < w.vlucht;
  });
}

function schuif(v, spel, tempo) {
  const a = v.signaal;
  const over = afstand(v.doel, v);
  const stap = a.tempo * tempo / stappenPerSeconde;
  const deel = over <= stap ? 1 : stap / over;
  v.x += (v.doel.x - v.x) * deel;
  v.y += (v.doel.y - v.y) * deel;
  if (a.spoor && (!v.spoor || afstand(v, v.spoor) >= a.spoor)) {
    v.spoor = maakPlas({ x: v.x, y: v.y, naam: a.naam, spel: a, vorm: v.tijd });
    spel.plassen.push(v.spoor);
  }
  return deel === 1;
}

export function patroonStap(v, spel, acties) {
  if (v.flits) v.flits--;
  if (v.fase === 'splitsen') return;
  const tempo = v.baas && spel.baas.woest ? v.spel.versnelling : 1;
  v.tijd++;
  if (v.spel.schillen) return uiStap(v, spel, acties, tempo, deelnemer);
  if (v.fase === 'rust' || v.fase === 'herstel') {
    if (v.tijd >= v.rust) kondigAan(v, spel, acties);
    return;
  }
  const a = v.signaal;
  if (v.fase === 'aankondiging') {
    if (v.tijd < (v.rit ? a.keren : a.duur)) return;
    v.tijd = 0;
    v.fase = 'aanval';
    if (a.ritten) acties.push({ soort: 'blop' });
  }
  if (a.soort === 'eieren') spuugEieren(v, spel, acties);
  else if (v.waaier || v.doelen) werp(v, spel, tempo, acties);
  else if (a.soort === 'springen') {
    if (!springStap(v)) return;
  } else if (v.baan) {
    if (!schuiverStap(v, spel, tempo)) return;
    if (++v.rit < a.ritten) {
      v.fase = 'aankondiging';
      v.tijd = 0;
      beginSchuiver(v, spel);
      return;
    }
    v.rit = 0;
    v.baan = null;
    v.koers = null;
  } else if (!schuif(v, spel, tempo)) return;
  v.fase = 'herstel';
  v.tijd = 0;
  v.rust = Math.ceil(a.herstel / tempo);
  v.spoor = v.doel = null;
}

// De eerste helft blijft op zijn plek. Zoek voor de tweede de kant
// met de meeste ruimte, buiten de veilige cirkel rond de speler.
function splitsplek(v, spel) {
  const { straal, afstand: sprong } = v.spel.splits;
  const plekken = [];
  for (let i = 0; i < 8; i++) {
    const hoek = i * Math.PI / 4;
    const p = binnenVloer(v.x + sprong * Math.cos(hoek), v.y + sprong * Math.sin(hoek), straal);
    if (afstand(p, spel.speler) >= gevecht.veiligeAfstand && afstand(v, p) >= 2 * straal) plekken.push(p);
  }
  if (!plekken.length) {
    // Als de speler en de baas samen een hoek blokkeren, is de
    // tegenoverliggende korte wand altijd ver genoeg weg.
    return { x: midden.x + (spel.speler.x < midden.x ? sprong : -sprong), y: midden.y };
  }
  return plekken.sort((a, b) => afstand(b, spel.speler) - afstand(a, spel.speler))[0];
}

function splits(v, spel, acties) {
  const { splits: s } = v.spel;
  if (v.fase !== 'splitsen') {
    v.fase = 'splitsen';
    v.tijd = 0;
    v.spoor = v.doel = v.doelen = null;
    v.tweede = splitsplek(v, spel);
    acties.push({ soort: 'slurp' });
    return;
  }
  if (afstand(v.tweede, spel.speler) < gevecht.veiligeAfstand) {
    v.tweede = splitsplek(v, spel);
  }
  if (++v.tijd < s.duur) return;
  spel.baas.gesplitst = true;
  v.levens /= 2;
  const ander = deelnemer(v.spel, v.tweede, v.levens, true);
  Object.assign(v, { straal: s.straal, fase: 'rust', tijd: 0, rust: s.rust, volgende: 0, tweede: null });
  Object.assign(ander, { straal: s.straal, rust: s.rust + s.verschil, volgende: 1 });
  spel.vijanden.push(ander);
  acties.push({ soort: 'blop' });
}

// Na alle schadebronnen, vóór contact en de controle op een vrije kamer.
// Alleen de baasdelen tellen voor de balk. Ook een zware treffer telt volledig.
export function naBaasTreffers(spel, acties) {
  const { baas, vijanden } = spel;
  const delen = vijanden.filter(v => v.baas);
  baas.levens = delen.reduce((som, v) => som + v.levens, 0);
  if (!baas.levens) {
    for (const { x, y, straal, pose, spel: type } of delen) {
      const knal = { soort: 'knal', x, y, straal: baasgevecht.saus };
      if (type.vel === 'bernard') knal.val = { x, y, straal, links: pose?.omgekeerd };
      if (type.schillen) knal.uiVal = { x, y, straal, rechts: pose?.omgekeerd };
      acties.push(knal);
    }
    for (const v of vijanden) {
      // Ook de nog levende kipjes krijgen hun laatste beeld bij kamerwinst.
      if (!v.baas && v.levens) acties.push({ soort: 'uiteen', vijand: { ...v, duwX: 0, duwY: 0 } });
      v.levens = 0;
    }
    baas.eieren = [];
    baas.worpen = [];
    if (baas.ringen) baas.ringen = [];
    return;
  }
  baas.woest = baas.levens < baas.maximum * baasgevecht.woestOnder;
  if (baas.type.schillen) naUiTreffers(delen[0], spel, acties);
  if (!baas.gesplitst && baas.type.splits && baas.levens <= baas.maximum * baas.type.splits.bij) {
    splits(delen[0], spel, acties);
  }
  eierenStap(spel, acties);
  if (baas.worpen.length) worpenStap(spel, acties);
}
