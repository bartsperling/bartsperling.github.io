import { held, kamer, lopen, rol, stappenPerSeconde } from '../data/instellingen.js';
import { berekenStats } from '../referentie/stats.js';
import { tuning } from '../data/itemregels.js';
import { binnenVloer, eersteBlok, tegelMidden, verplaats } from './obstakels.js';

// Posities zijn het midden van de voetcirkel, ook tijdens het waggelen.
export function maakSpeler(start = kamer.start) {
  const items = [];
  return {
    ...tegelMidden(start),
    vx: 0, vy: 0, straal: held.straal,
    items, stats: berekenStats(held, items),
    harten: held.harten, maxHarten: held.harten, bescherming: 0,
    looprichting: { x: 1, y: 0 }, blik: { x: 1, y: 0 },
    pas: 0, wachttijd: 0, knijp: 0,
    rol: null, rolWacht: 0,
  };
}

// Houd de gekozen richting vast. De eerste botsing stopt de verplaatsing,
// ook langs de hoek van een steen. De beweging zelf loopt dan ter plekke af.
export function rolStap(speler, richting, gevraagd, obstakels) {
  if (speler.rolWacht) speler.rolWacht--;
  if (speler.rol?.tijd === rol.duur) speler.rol = null;
  if (gevraagd && !speler.rolWacht) {
    const { x, y } = richting.x || richting.y ? richting : speler.looprichting;
    const lengte = Math.hypot(x, y);
    speler.rol = { x: x / lengte, y: y / lengte, tijd: 0 };
    speler.looprichting = { x, y };
    speler.rolWacht = rol.wachten;
    speler.vx = speler.vy = speler.pas = speler.knijp = 0;
  }
  const r = speler.rol;
  if (!r) return false;
  r.tijd++;
  const afstand = rol.afstand / rol.duur;
  if (!r.gestopt) {
    const x = speler.x + r.x * afstand;
    const y = speler.y + r.y * afstand;
    const fractie = Math.min(1, eersteBlok(speler, { x, y }, speler.straal, obstakels));
    const plek = binnenVloer(speler.x + r.x * afstand * fractie, speler.y + r.y * afstand * fractie, speler.straal, obstakels.gebied);
    r.gestopt = fractie < 1 || plek.x !== x || plek.y !== y;
    Object.assign(speler, plek);
  }
  return true;
}

export function stap(speler, richting, obstakels = [], loopFactor = 1, netGeland = false) {
  const snelheid = speler.stats.snelheid * lopen.pixelsPerSeconde / stappenPerSeconde;
  const lengte = Math.hypot(richting.x, richting.y);
  if (lengte) speler.looprichting = richting;
  const doel = lengte ? snelheid / lengte : 0;
  const dx = richting.x * doel - speler.vx;
  const dy = richting.y * doel - speler.vy;
  const uitloop = speler.vlaggen?.has('glijden') ? tuning.uitglijden : lopen.uitloopStappen;
  const versnelling = snelheid / (lengte ? lopen.aanloopStappen : uitloop);
  // De eerste pas na de rol volgt meteen de huidige invoer.
  const deel = netGeland ? 1 : Math.min(1, versnelling / Math.hypot(dx, dy));
  speler.vx += dx * deel;
  speler.vy += dy * deel;

  const { x, y } = speler;
  const { botsX, botsY } = verplaats(speler, speler.vx * loopFactor, speler.vy * loopFactor, obstakels);
  const afstand = Math.hypot(speler.x - x, speler.y - y);
  speler.pas = afstand ? (speler.pas + afstand / lopen.pasLengte) % 2 : 0;
  if (botsX) speler.vx = 0;
  if (botsY) speler.vy = 0;
}
