import { kamer, proefrand, scherm, tegel, vloer } from '../data/instellingen.js';
import { routes } from '../data/speelproef.js';
import { richtIn } from '../spelregels/kamer.js';
import { uitgangen } from '../spelregels/verdieping.js';
import { deelOp } from '../spelregels/vormen.js';
import { schrijf } from './letters.js';
import { kamerLampen } from './lantaarns.js';
import { animeerVijanden } from './groente.js';
import { maakAnimatie } from './frietchinees.js';
import { maakEffecten } from './raakgevoel.js';

const inkt = '#100e19', room = '#fff0cd', goud = '#ffcb47', blauw = '#87dcff';
const staal = '#203849', rand = '#44677b', grijs = '#b4a7b5';
const { breedte: b, hoogte: h } = scherm;
const maat = kamer.kolommen + ' X ' + kamer.rijen;
const nieuwNummer = () => crypto.getRandomValues(new Uint32Array(1))[0];

// Bouw de eerste kamer apart op. Kijken kost geen spelstappen en
// verandert niets aan de bezochte kamers, vijanden of lampen in de run.
function voorproef(canvas, teken, run, route) {
  const deur = run.spel.deuren.find(d => d.stap === route.stap) ??
    run.spel.deuren.find(d => d.soort === 'gewoon' && !d.slot);
  const spel = richtIn(run.verdieping, deur.doel);
  spel.deuren = uitgangen(run.verdieping, deur.doel);
  const deel = spel.gebied && deelOp(spel.gebied, deur.aankomst);
  spel.camera = { x: deel?.dx ?? 0, y: deel?.dy ?? 0 };
  spel.speler.x = deur.aankomst.x + deur.x * tegel;
  spel.speler.y = deur.aankomst.y + deur.y * tegel;
  spel.pose = maakAnimatie(spel.speler)(null, false);
  Object.assign(spel, { nummer: 1, openen: 0, lamplicht: true, lampen: kamerLampen(spel), minderBeweging: true });
  animeerVijanden(spel, false);
  teken(spel, maakEffecten(undefined, spel.gebied), false);
  const vel = document.createElement('canvas');
  vel.width = vloer.breedte + 2 * tegel;
  vel.height = vloer.hoogte + 2 * tegel;
  vel.getContext('2d').drawImage(canvas, tegel - vloer.x, tegel - vloer.y);
  return { vel, pijl: deur.pijl, naam: (deel?.ruimte ?? spel.ruimte).thema };
}

export function maakSpeelproef(canvas, teken, opties) {
  const ctx = canvas.getContext('2d');
  let keuze = routes[Number(opties.get('route')) - 1] ? Number(opties.get('route')) - 1 : 0;
  let nummer = /^\d+$/.test(opties.get('kaart')) ? Number(opties.get('kaart')) >>> 0 : nieuwNummer();
  let oefenen = opties.get('oefen') === '1';
  let vorig, voorbeeld, laatst;
  const knoppen = [];
  const links = 18, breed = 211, x = links + breed + 18, breedte = b - x - links;
  const stap = Math.floor((h - 114) / routes.length);
  const knop = (actie, x, y, w, h) => knoppen.push({ actie, x, y, w, h });
  routes.forEach((_, i) => knop(String(i + 1), links, 62 + i * stap, breed, stap - 3));
  knop('ARROWLEFT', b - 194, 14, 84, 26);
  knop('ARROWRIGHT', b - 102, 14, 84, 26);
  knop('H', links, h - 43, breed, 26);
  knop('ENTER', b - 162, h - 43, 144, 26);

  function wisselMaat(ruim, muziek) {
    if (Number(ruim) === proefrand) return;
    const zoek = new URLSearchParams({ proef: 1, ruim: Number(ruim), route: keuze + 1 });
    if (oefenen) zoek.set('oefen', '1');
    if (!muziek) zoek.set('stil', '1');
    if (!routes[keuze].seed) zoek.set('kaart', nummer);
    location.replace('?' + zoek);
  }

  function kies(toets, muziek) {
    const oud = keuze;
    if (toets === 'ARROWLEFT' || toets === 'A') wisselMaat(false, muziek);
    if (toets === 'ARROWRIGHT' || toets === 'D') wisselMaat(true, muziek);
    if (toets === 'ARROWUP' || toets === 'W') keuze = (keuze + routes.length - 1) % routes.length;
    if (toets === 'ARROWDOWN' || toets === 'S') keuze = (keuze + 1) % routes.length;
    if (routes[Number(toets) - 1]) keuze = Number(toets) - 1;
    if (toets === 'H') oefenen = !oefenen;
    if (toets === 'N') {
      keuze = routes.length - 1;
      nummer = nieuwNummer();
      return true;
    }
    return keuze !== oud;
  }

  function vlak(x, y, w, h, kleur) {
    ctx.fillStyle = kleur;
    ctx.fillRect(x, y, w, h);
  }
  function regel(tekst, x, y, maat, kleur) {
    schrijf(ctx, tekst, x + (tekst.length * 6 - 1) * maat / 2, y, maat, kleur);
  }
  function toets({ x, y, w, h }, tekst, aan, grootte = 1) {
    vlak(x, y + 2, w, h, aan ? '#bc571e' : '#121322');
    vlak(x, y, w, h, aan ? goud : staal);
    vlak(x, y, w, 1, aan ? room : rand);
    schrijf(ctx, tekst, x + w / 2, y + Math.floor((h - 7 * grootte) / 2), grootte, aan ? inkt : room);
  }
  function toon(run, melding) {
    const route = routes[keuze];
    const sleutel = [keuze, run.seed, oefenen, melding].join();
    if (vorig === run && laatst === sleutel) return;
    if (vorig !== run) voorbeeld = voorproef(canvas, teken, run, route);
    vorig = run;
    laatst = sleutel;
    canvas.setAttribute('aria-label', 'Speelproef ' + maat + '. ' + route.naam + '. ' +
      route.tip.join(' ') + ' Omhoog en omlaag kiezen een route. Links en rechts kiezen de maat. Enter speelt. H om te oefenen zonder dood te gaan.');
    vlak(0, 0, b, h, inkt);
    regel('DE VOORRAADKAST', links, 12, 1, goud);
    regel('SPEELPROEF', links, 25, 2, room);
    regel('← →  KAMERMAAT', b - 290, 24, 1, grijs);
    const [klein, groot, oefen, start] = knoppen.slice(routes.length);
    toets(klein, '13 X 7', !proefrand, 2);
    toets(groot, '15 X 9', proefrand, 2);
    vlak(links, 49, b - 2 * links, 1, rand);
    routes.forEach(({ naam }, i) => {
      const { x, y, w, h } = knoppen[i];
      const hier = keuze === i;
      vlak(x, y, w, h, hier ? '#243f51' : '#1c1826');
      if (hier) vlak(x, y, 3, h, goud);
      regel(String(i + 1), x + 12, y + Math.floor((h - 7) / 2), 1, hier ? goud : grijs);
      regel(naam, x + 30, y + Math.floor((h - 14) / 2), 2, hier ? goud : room);
    });
    const { vel, naam, pijl } = voorbeeld;
    const midden = x + breedte / 2, hoogte = h - 178;
    const schaal = Math.min(breedte / vel.width, hoogte / vel.height);
    const w = Math.round(schaal * vel.width), hoog = Math.round(schaal * vel.height);
    regel(pijl + '  ' + naam, x, 63, 1, blauw);
    const seed = 'SEED ' + run.seed;
    regel(seed, b - links - seed.length * 6, 63, 1, grijs);
    ctx.drawImage(vel, Math.round(midden - w / 2), 79 + Math.floor((hoogte - hoog) / 2), w, hoog);
    route.tip.forEach((tekst, i) => schrijf(ctx, tekst.toUpperCase(), midden, h - 90 + 13 * i, 1, room));
    vlak(links, h - 55, b - 2 * links, 1, rand);
    toets(oefen, 'H   OEFENEN ZONDER DOODGAAN   ' + (oefenen ? 'AAN' : 'UIT'), oefenen);
    regel('↑ ↓  ROUTE   /   ESC DAN Q  TERUG', x, h - 41, 1, grijs);
    regel(melding || 'SPEELPROEF', x, h - 26, 1, blauw);
    toets(start, 'ENTER SPEEL', true, 2);
  }
  return {
    get route() { return routes[keuze]; },
    get seed() { return routes[keuze].seed ?? nummer; },
    get oefenen() { return oefenen; },
    kies, toon,
    knopOp(x, y) {
      return knoppen.find(k => x >= k.x && x < k.x + k.w && y >= k.y && y < k.y + k.h)?.actie;
    },
  };
}
