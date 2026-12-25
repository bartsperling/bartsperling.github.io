import { economie as e, winkel } from '../data/economie.js';
import { rng } from '../referentie/verdieping.js';

function kies(lijst, toeval) {
  return lijst[Math.floor(toeval() * lijst.length)];
}

function zoek(tabel, getal) {
  return tabel.find(([grens]) => getal < grens)[1];
}

// De kolommen in hoofdstuk 6 gelden vóór de aparte powerbankworp.
export function trekBeloning(toeval, geluk) {
  const getal = toeval() + toeval() * Math.min(e.gelukMax, Math.max(0, geluk)) * e.gelukFactor;
  const basis = zoek(e.tabel, getal);
  return { basis, soort: toeval() < e.powerbank ? 'powerbank' : basis };
}

export function maakVondst(soort, toeval) {
  while (e.varianten[soort]) {
    const variant = zoek(e.varianten[soort], toeval());
    if (variant === soort) break;
    soort = variant;
  }
  if (soort === 'coupon' || soort === 'sieraad') soort = kies(e[soort], toeval);
  if (soort === 'meal') soort += Math.floor(toeval() * e.doosjes.length);
  const vondst = { soort };
  // Ook de inhoud staat al vast, zelfs als je de krat veel later opent.
  if (e.kratten[soort]) vondst.inhoud = e.kratten[soort].map(rij => maakVondst(kies(rij, toeval), toeval));
  return vondst;
}

export function kamerBuit(seed, speler) {
  const toeval = rng(seed);
  let { soort } = trekBeloning(toeval, speler.stats.geluk);
  if (speler.sieraad === 'oorbel' && toeval() < e.oorbelKans) soort = 'bitterbal';
  return soort === 'niets' ? null : maakVondst(soort, toeval);
}

export function schatkamer(soort, seed) {
  const toeval = rng(seed);
  const inhoud = soort === 'geheim' ? kies(e.geheim, toeval) : Array(e.aantal).fill(kies(e.overvloed, toeval));
  return inhoud.map(naam => maakVondst(naam, toeval));
}

export function assortiment(seed) {
  const toeval = rng(seed);
  const keuze = Object.keys(winkel.prijzen);
  const { aantal } = winkel;
  toeval(); // De oude worp voor het aantal overslaan om bestaande winkelroutes te behouden.
  const korting = toeval() < winkel.aanbieding ? Math.floor(toeval() * aantal) : -1;
  return Array.from({ length: aantal }, (_, i) => {
    const [naam] = keuze.splice(Math.floor(toeval() * keuze.length), 1);
    const normaal = winkel.prijzen[naam];
    const prijs = i === korting ? Math.ceil(normaal / 2) : normaal;
    // De prijs hoort bij de uitgestalde variant, zonder nieuwe worp voor dubbel of goud.
    const vondst = e[naam] ? maakVondst(naam, toeval) : { soort: naam };
    return { ...vondst, prijs, normaal };
  });
}

export function verdeelMeals(seed) {
  const toeval = rng(seed);
  // Verdeel de uitkomsten zo gelijk mogelijk. Loot ook de extra uitkomst
  // voordat alle doosjes worden geschud, zodat geen kleur iets verraadt.
  const over = [];
  while (over.length + e.maaltijden.length <= e.doosjes.length) over.push(...e.maaltijden);
  const rest = [...e.maaltijden];
  while (over.length < e.doosjes.length) over.push(...rest.splice(Math.floor(toeval() * rest.length), 1));
  return e.doosjes.map(() => {
    const [effect] = over.splice(Math.floor(toeval() * over.length), 1);
    return { effect, bekend: false };
  });
}

// Reserveer bij het neerleggen, ook voor een dichte krat. Het terugleggen
// van gedragen sieraden tijdens een ruil is geen nieuwe worp.
export function uniekeSieraden(gezien, vondsten) {
  for (const v of vondsten) {
    if (v.inhoud) uniekeSieraden(gezien, v.inhoud);
    if (!e.sieraad.includes(v.soort)) continue;
    if (gezien.has(v.soort)) v.soort = e.sieraad.find(s => !gezien.has(s));
    if (v.soort) gezien.add(v.soort);
    else if (v.prijs) {
      v.soort = 'alles';
      v.prijs = v.prijs === v.normaal ? winkel.prijzen.coupon : Math.ceil(winkel.prijzen.coupon / 2);
      v.normaal = winkel.prijzen.coupon;
    } else v.soort = 'patatje';
  }
}
