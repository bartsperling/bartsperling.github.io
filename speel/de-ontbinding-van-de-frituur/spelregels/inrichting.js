import { basismeubels, hoofdkamers, kapotteZolder, stijlen } from '../data/voorraadkast.js';
import { verdiepingen } from '../data/verdiepingen.js';
import { proefrand, tegel } from '../data/instellingen.js';
import { rng } from '../referentie/verdieping.js';

function pak(lijst, kies) {
  return lijst.splice(Math.floor(kies() * lijst.length), 1)[0];
}

// De zak met vier indelingen reist mee naar de volgende verdieping.
// Eerst alle vier zien, ook als je een keer de spiegelversie krijgt.
export function verdeelInrichting(v, kies, roulatie) {
  const plan = new Map();
  function plaats(cel, soort) {
    const stijl = stijlen[soort];
    if (!roulatie.has(soort)) roulatie.set(soort, { over: [] });
    const zak = roulatie.get(soort);
    if (!zak.over.length) zak.over = [...stijl.indelingen.keys()];
    let index = Math.floor(kies() * zak.over.length);
    if (zak.over[index] === zak.vorige) index = (index + 1) % zak.over.length;
    const [nummer] = zak.over.splice(index, 1);
    zak.vorige = nummer;
    plan.set(cel, { soort, nummer, spiegel: kies() < 0.5, seed: Math.floor(kies() * 2 ** 32) });
  }
  for (const [soort, stijl] of Object.entries(stijlen)) {
    if (!stijl.speciaal) continue;
    for (const k of v.kamers.values()) if (k.soort === stijl.speciaal) plaats(k.cel, soort);
  }
  if (!verdiepingen[v.diepte - 1].voorraadkast) return plan;

  const gewoon = [...v.kamers.values()].filter(k => k.soort === 'gewoon' && v.eigenaar.get(k.cel) === k.cel);
  // Een doolhof op een doorgaande route. Liever een eigen kamer dan
  // vier schermen lang slalommen, nooit op de overloop van de trap.
  const klein = gewoon.filter(k => !v.groepen.has(k.cel) && k.cel !== v.trap?.kamer);
  const door = klein.filter(k => [-1, 1, -10, 10].filter(d =>
    ['gewoon', 'start', 'baas'].includes(v.kamers.get(k.cel + d)?.soort)).length > 1);
  const doolhof = hoofdkamers.find(t => stijlen[t].doolhof);
  if (klein.length && doolhof) plaats(pak(door.length ? door : klein, kies).cel, doolhof);

  const hoek = !klein.length && gewoon.find(k => k.cel !== v.trap?.kamer && v.groepen.has(k.cel));
  const eind = hoek && v.groepen.get(hoek.cel).at(-1);
  const alle = Object.keys(stijlen).filter(t => !stijlen[t].speciaal && !stijlen[t].doolhof);
  let over = hoofdkamers.filter(t => alle.includes(t));
  let vorige;
  for (const { cel } of gewoon) {
    if (plan.has(cel)) continue;
    if (!over.length) over = alle.filter(t => t !== vorige);
    const hoofd = pak(over, kies);
    vorige = hoofd;
    plaats(cel, hoofd);
    // De hoofdruimte bepaalt wat er om de hoek en op zolder past.
    const delen = v.groepen.get(cel)?.slice(1) ?? [];
    if (v.trap?.kamer === cel) delen.push(...v.trap.boven.delen.map(d => d.cel));
    const buren = stijlen[hoofd].buren ?? [];
    let keus = [...buren], vorigeDeel = hoofd;
    for (const deel of delen) {
      if (!keus.length) keus = [hoofd, ...buren].filter(t => t !== vorigeDeel);
      const zolder = v.trap?.boven.delen;
      const gebroken = zolder?.length >= 3 && zolder.at(-1).cel === deel && plan.get(cel).seed / 2 ** 32 >= 1 - kapotteZolder;
      vorigeDeel = (gebroken || deel === eind) && doolhof ? doolhof : pak(keus, kies);
      plaats(deel, vorigeDeel);
    }
  }
  return plan;
}

const sporen = {
  p: ['schil', 'dopje', 'papiertje', 'kruimels', 'schil', 'dopje', 'kruimels', 'papiertje'],
  v: ['schil', 'dopje', 'papiertje', 'kruimels'], l: ['papiertje'], b: ['papiertje'],
  g: ['schil', 'kruimels'], z: ['schil'], f: ['dopje'], k: ['kruimels'], w: ['dopje'], d: ['papiertje'],
};

// Proef met twee extra gangen per richting. Kies links en rechts van
// het midden dezelfde naad en snijd zo min mogelijk door meubels.
// Doorlopende planken en kuilen lopen ook over de nieuwe strook door.
function verbreed(kaart) {
  const midden = Math.floor(kaart[0].length / 2);
  let beste, minimum = Infinity;
  for (let d = 1; d <= midden; d++) {
    const naden = [midden - d, midden + d - 1];
    let kosten = 0;
    for (const rij of kaart) for (const x of naden) {
      if (rij[x] !== '.' && rij[x + 1] !== '.') kosten++;
    }
    if (kosten < minimum) { beste = naden; minimum = kosten; }
  }
  return kaart.map(rij => {
    let nieuw = '';
    for (const [x, vak] of [...rij].entries()) {
      nieuw += vak;
      if (beste.includes(x)) nieuw += vak === rij[x + 1] && !'fpv'.includes(vak) ? vak : '.';
    }
    return nieuw;
  });
}

function ruimer(kaart) {
  const draai = rijen => [...rijen[0]].map((_, x) => rijen.map(r => r[x]).join(''));
  return draai(verbreed(draai(verbreed(kaart))));
}

export function inrichten(plan, basis, groepSeed) {
  if (!plan) {
    if (!basis.kaart) return basis;
    const { vak, koelkast } = basismeubels[groepSeed % basismeubels.length];
    let geplaatst = false;
    const kaart = basis.kaart.map((regel, y) => regel.replace(/#/g, (_, x) => {
      if (!koelkast || geplaatst || basis.kaart[y + 1]?.[x] !== '.') return vak;
      geplaatst = true;
      return 'f';
    }));
    return { ...basis, kaart };
  }
  const { soort, nummer, spiegel, seed } = plan;
  const stijl = stijlen[soort];
  const patroon = stijl.indelingen[nummer];
  const kaart = (proefrand ? ruimer(patroon) : patroon).map(r => spiegel ? [...r].reverse().join('') : r);
  const kies = rng(seed);
  const restjes = [];
  for (const [y, rij] of kaart.entries()) for (const [x, teken] of [...rij].entries()) {
    for (const naam of sporen[teken] ?? []) {
      const px = Math.floor((x - 1 + kies() * 3) * tegel);
      const py = Math.floor((y + kies() * 2) * tegel);
      if (kaart[Math.floor(py / tegel)]?.[Math.floor(px / tegel)] === '.') restjes.push([naam, px, py]);
    }
  }
  if (stijl.speciaal === 'schat') {
    // De rommel waaiert vanuit de afvalhoek uit richting de vrije vloer.
    const afval = sporen.p;
    for (let i = 0; i < afval.length * 3; i++) {
      const px = Math.floor((2 + kies() * (kaart[0].length - 4)) * tegel);
      const py = Math.floor((1 + kies() * (kaart.length - 2)) * tegel);
      if (kaart[Math.floor(py / tegel)][Math.floor(px / tegel)] === '.') restjes.push([afval[i % afval.length], px, py]);
    }
  }
  return { ...basis, thema: stijl.naam, opstelling: kaart, lampen: stijl.lampen,
    bereiden: stijl.bereiden, restjes, decorSeed: seed };
}
