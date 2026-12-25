import { DIRS } from '../referentie/verdieping.js';
import { groteKamers, trap } from '../data/verdiepingen.js';
import { tussenstukken } from '../data/kamers.js';
import { tegel, vloer } from '../data/instellingen.js';

const varianten = groteKamers.vormen.map(vakken => {
  const lijst = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const draai of [false, true]) {
    const pad = vakken.map(v => {
      const breed = v % 10, hoog = Math.floor(v / 10);
      return draai ? hoog * x + breed * y * 10 : breed * x + hoog * y * 10;
    });
    lijst.push(pad);
  }
  return lijst;
});

// Bewaar de boom van de referentie. Voeg aangrenzende gewone kamers samen
// en gebruik alleen vrije rastervakken die geen nieuwe buren introduceren.
// Een geheime kamer of een route langs een slot mag nooit veranderen.
export function groepeer({ kamers, diepte, start }, kies, maat, route, speling) {
  const eigenaar = new Map([...kamers.keys()].map(c => [c, c]));
  const groepen = new Map(), extra = new Map();
  const voorraad = tussenstukken.filter(k => k.verdieping <= diepte);
  const vrij = c => kamers.get(c)?.soort === 'gewoon' && !groepen.has(eigenaar.get(c));
  function past(pad) {
    let verlengd = false;
    let opRoute = 0;
    for (const c of pad) {
      if (c <= 0 || c >= maat.grens || c % 10 === 0) return false;
      // In een samengevoegde kamer verdwijnen alle binnendeuren.
      if (route.has(c) && ++opRoute > speling + 1) return false;
      if (eigenaar.has(c)) {
        if (verlengd || !vrij(c)) return false;
      } else {
        if (DIRS.some(d => eigenaar.has(c + d) && !pad.includes(c + d))) return false;
        verlengd = true;
      }
    }
    return true;
  }
  const eerste = Math.floor(kies() * varianten.length);
  const maximum = groteKamers.perVerdieping[diepte - 1];
  const rondes = varianten.length * maat.factor;
  for (let i = 0; i < rondes && groepen.size < maximum; i++) {
    const vormen = varianten[(eerste + i) % varianten.length];
    let beste, score = 0;
    for (const c of kamers.keys()) {
      if (!vrij(c)) continue;
      for (const vorm of vormen) {
        const pad = vorm.map(d => c + d);
        if (!past(pad)) continue;
        // Alleen de korte oefenroutes zetten de grote vormen vooraan.
        const nabij = maat.factor === 1 && pad.some(n => kamers.has(n) && DIRS.includes(n - start));
        const punten = (nabij ? 4 : 0) + pad.filter(n => kamers.has(n)).length + kies();
        if (punten > score) { beste = pad; score = punten; }
      }
    }
    if (!beste) continue;
    const hoofd = beste[0];
    groepen.set(hoofd, beste);
    speling -= Math.max(0, beste.filter(c => route.has(c)).length - 1);
    const stukken = [...voorraad];
    for (const c of beste) {
      eigenaar.set(c, hoofd);
      if (!kamers.has(c)) {
        const [ruimte] = stukken.splice(Math.floor(kies() * stukken.length), 1);
        extra.set(c, ruimte);
      }
    }
    // Meestal verdwijnt een gekozen vorm uit de voorraad op deze verdieping.
    if (groepen.size < maximum && kies() < groteKamers.kansOpHerhaling) i--;
  }
  return { eigenaar, groepen, extra };
}

export function deelOp(gebied, plek) {
  return gebied.delen.find(d => plek.x >= d.x && plek.x < d.x + vloer.breedte &&
    plek.y >= d.y && plek.y < d.y + vloer.hoogte);
}

export function plaatsDelen(cellen) {
  const links = Math.min(...cellen.map(c => c % 10));
  const boven = Math.min(...cellen.map(c => Math.floor(c / 10)));
  return cellen.map(cel => {
    const dx = (cel % 10 - links) * vloer.breedte;
    const dy = (Math.floor(cel / 10) - boven) * vloer.hoogte;
    return { cel, dx, dy, x: vloer.x + dx, y: vloer.y + dy };
  });
}

// Lampen en botsingen houden de wanden per vak. Voor de tegelvoegen
// telt alleen de volle, rechte muur tussen twee echte hoeken.
export function rechteWanden(wanden) {
  const resultaat = [];
  for (let kant = 0; kant < 4; kant++) {
    const langs = kant % 2 ? 'y' : 'x', dwars = kant % 2 ? 'x' : 'y';
    const rij = wanden.filter(w => w.kant === kant)
      .sort((a, b) => a[dwars] - b[dwars] || a[langs] - b[langs]);
    let vorige;
    for (const w of rij) {
      if (vorige && vorige[dwars] === w[dwars] &&
          vorige[langs] + vorige.lengte / 2 === w[langs] - w.lengte / 2) {
        vorige[langs] += w.lengte / 2;
        vorige.lengte += w.lengte;
      } else {
        vorige = { ...w };
        resultaat.push(vorige);
      }
    }
  }
  return resultaat;
}

export function trapPlek(t, p) {
  const x = p.x - t.voet.x, y = p.y - t.voet.y;
  return { langs: x * t.x + y * t.y, dwars: x * t.y - y * t.x };
}

export function maakGebied(cellen, opgang) {
  const delen = plaatsDelen(cellen);
  if (opgang) {
    for (const d of delen) {
      d.dx += opgang.onder.dx;
      d.dy += opgang.onder.dy;
      d.x += opgang.onder.dx;
      d.y += opgang.onder.dy;
    }
    for (const stuk of opgang.boven.delen) {
      delen.push({ ...stuk, boven: true, x: vloer.x + stuk.dx, y: vloer.y + stuk.dy });
    }
  }
  const breedte = Math.max(...delen.map(d => d.dx)) + vloer.breedte;
  const hoogte = Math.max(...delen.map(d => d.dy)) + vloer.hoogte;
  const gebied = { ...vloer, breedte, hoogte, delen, kolommen: breedte / tegel, rijen: hoogte / tegel };
  const wanden = [];
  for (const deel of delen) {
    for (const [kant, stap] of [-10, 1, 10, -1].entries()) {
      if (delen.some(d => d.cel === deel.cel + stap)) continue;
      const lengte = kant % 2 ? vloer.hoogte : vloer.breedte;
      const x = deel.x + [0.5, 1, 0.5, 0][kant] * vloer.breedte;
      const y = deel.y + [0, 0.5, 1, 0.5][kant] * vloer.hoogte;
      wanden.push({ kant, lengte, x, y, deel });
    }
  }
  // Eén rij onzichtbare muurvakken langs ieder uitgespaard deel. Ook
  // schoten en vliegende vijanden stoppen op de inspringende hoeken.
  const muur = [];
  const bezet = new Set();
  for (const { kant, lengte, x, y } of wanden) {
    for (let t = (tegel - lengte) / 2; t < lengte / 2; t += tegel) {
      const px = x + (kant % 2 ? kant === 1 ? tegel / 2 : -tegel / 2 : t);
      const py = y + (kant % 2 ? t : kant === 2 ? tegel / 2 : -tegel / 2);
      if (px < vloer.x || py < vloer.y || px >= vloer.x + breedte || py >= vloer.y + hoogte) continue;
      if (opgang) {
        const { langs, dwars } = trapPlek(opgang, { x: px, y: py });
        if (langs > 0 && langs < trap.lengte && Math.abs(dwars) < trap.breedte / 2) continue;
      }
      const sleutel = py * breedte + px;
      if (bezet.has(sleutel)) continue;
      bezet.add(sleutel);
      muur.push({ x: px, y: py, muur: true, blokkeertVlucht: true, blokkeertSchot: true });
    }
  }
  return { ...gebied, wanden, muur };
}

export function verschoven(plek, { dx, dy }) {
  return { x: plek.x + dx, y: plek.y + dy };
}

export function doelCamera({ speler, gebied, trap: t }) {
  if (!gebied) return { x: 0, y: 0 };
  const begrens = (x, laag, hoog) => Math.max(laag, Math.min(hoog, x));
  const x = speler.x - vloer.x - vloer.breedte / 2;
  const y = speler.y - vloer.y - vloer.hoogte / 2;
  const maxX = gebied.breedte - vloer.breedte, maxY = gebied.hoogte - vloer.hoogte;
  if (!t) return { x: begrens(x, 0, maxX), y: begrens(y, 0, maxY) };
  // Kijk alvast over de treden als je recht op de opening af loopt.
  const { langs, dwars } = trapPlek(t, speler);
  const nabij = begrens((trap.zicht - Math.abs(dwars)) / trap.nadering, 0, 1);
  const stap = begrens((langs + trap.nadering) / (trap.lengte + 2 * trap.nadering), 0, 1);
  const mix = langs > 0 ? stap : nabij * stap;
  const bx = begrens(x, t.onder.dx, t.onder.dx + t.onder.maxX);
  const by = begrens(y, t.onder.dy, t.onder.dy + t.onder.maxY);
  const volgBoven = (waarde, as) => {
    const grenzen = t.boven.delen.map(d => d[as]);
    return begrens(waarde, Math.min(...grenzen), Math.max(...grenzen));
  };
  return { x: bx + (volgBoven(x, 'dx') - bx) * mix, y: by + (volgBoven(y, 'dy') - by) * mix };
}

export function volgCamera(spel) {
  if (!spel.gebied) return;
  const doel = doelCamera(spel);
  for (const as of ['x', 'y']) {
    const afstand = doel[as] - spel.camera[as];
    spel.camera[as] += Math.abs(afstand) < 0.5 ? afstand : afstand * groteKamers.volgen;
  }
}
