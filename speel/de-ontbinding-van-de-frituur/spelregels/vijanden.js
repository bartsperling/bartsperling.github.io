import { stappenPerSeconde, tegel, treffer, vloer } from '../data/instellingen.js';
import { groteKamers, trap } from '../data/verdiepingen.js';
import { tuning } from '../data/itemregels.js';
import { rng } from '../referentie/verdieping.js';
import { veilig } from './kamer.js';
import { eersteBlok, verplaats, volgdoel } from './obstakels.js';
import { raakSpeler, raken, spuug } from './groente.js';
import { trapPlek } from './vormen.js';
import { patroonStap } from './bazen.js';

function fase(v, naam) {
  v.fase = naam;
  v.tijd = 0;
}

function aankondigen(v, gebeurtenissen) {
  fase(v, 'aankondiging');
  if (v.signaal.geluid) gebeurtenissen.push({ soort: v.signaal.geluid });
}

function afstandTot(v, doel) {
  return Math.hypot(doel.x - v.x, doel.y - v.y);
}

function richting(v, doel) {
  const x = doel.x - v.x, y = doel.y - v.y;
  const afstand = afstandTot(v, doel) || 1;
  return { x: x / afstand, y: y / afstand };
}

function achtervolg(v, { speler, obstakels, vijanden }, tempo) {
  const doel = volgdoel(v, speler, obstakels);
  const ruimte = doel === speler ? v.straal + speler.straal : 0;
  const afstand = afstandTot(v, doel) - ruimte;
  if (afstand <= 0) return;
  const stap = Math.min(afstand, tempo / stappenPerSeconde);
  const { x, y } = richting(v, doel);
  verplaats(v, x * stap, y * stap, obstakels);
  // Houd een rij achtervolgers uit elkaar, ook als ze dezelfde omweg kiezen.
  for (const ander of vijanden) {
    if (ander === v || ander.spel.actie !== v.spel.actie || ander.levens <= 0) continue;
    const overlap = v.straal + ander.straal - afstandTot(v, ander);
    if (overlap <= 0) continue;
    const weg = richting(ander, v);
    verplaats(v, weg.x * overlap, weg.y * overlap, obstakels);
  }
}

function buitenBeeld(v, spel, marge = 0) {
  const x = v.x - (spel.camera?.x ?? 0) - vloer.x;
  const y = v.y - (spel.camera?.y ?? 0) - vloer.y;
  return Math.hypot(Math.max(0, marge - x, x + marge - vloer.breedte),
    Math.max(0, marge - y, y + marge - vloer.hoogte));
}

function fladder(v, spel) {
  const { speler, obstakels } = spel;
  const doel = volgdoel(v, speler, obstakels);
  const afstand = afstandTot(v, speler);
  // Eerst om een wand heen en in beeld komen. Pas dan mag de prei
  // zijn koers vastzetten en de volledige waarschuwing laten zien.
  const nogBoven = spel.trap && !spel.boven && trapPlek(spel.trap, v).langs >= trap.lengte;
  const naderen = doel !== speler || nogBoven || buitenBeeld(v, spel, v.straal) > 0;
  if (naderen || afstand > v.spel.naderTot) {
    const koers = richting(v, doel);
    const stap = Math.min(afstandTot(v, doel), v.spel.naderTempo / stappenPerSeconde);
    verplaats(v, koers.x * stap, koers.y * stap, obstakels);
    return !naderen && afstand <= v.spel.aanvalBereik;
  }
  const hoek = v.koers * Math.PI / 2 + v.tijd / v.spel.slag;
  const stap = v.spel.tempo / stappenPerSeconde;
  const { botsX, botsY } = verplaats(v, Math.cos(hoek) * stap, Math.sin(hoek) * stap, obstakels);
  if (botsX || botsY) v.koers += 1;
  return true;
}

function zoekZicht(v, spel, gebeurtenissen) {
  const { speler, obstakels } = spel;
  // Een steen neemt het zicht weg. Over een kuil kan hij je wel zien.
  const zicht = eersteBlok(v, speler, 0, obstakels, true) === Infinity;
  if (zicht && !v.rust) {
    v.omweg = null;
    v.steek = { x: speler.x, y: speler.y, straal: v.spel.steekStraal };
    aankondigen(v, gebeurtenissen);
    return;
  }
  const stap = v.spel.tempo / stappenPerSeconde;
  // Blijf bij de gekozen omweg als het zicht bij een hoek even terugkomt.
  // Loop pas na de aanval weer richting de startplek.
  if (!zicht || v.omweg) {
    if (!v.omweg || afstandTot(v, v.omweg) < 1e-6 ||
        eersteBlok(v, v.omweg, v.straal, obstakels) !== Infinity) {
      if (zicht) return;
      const doel = volgdoel(v, speler, obstakels);
      if (doel === v) return;
      v.omweg = doel;
    }
    const doel = v.omweg;
    const koers = richting(v, doel);
    const lengte = Math.min(stap, afstandTot(v, doel));
    verplaats(v, koers.x * lengte, koers.y * lengte, obstakels);
    return;
  }
  if (afstandTot(v, v.thuis) >= v.spel.dwaalStraal) {
    const terug = richting(v, volgdoel(v, v.thuis, obstakels));
    v.koers = Math.abs(terug.x) > Math.abs(terug.y) ? (terug.x > 0 ? 0 : 2) : (terug.y > 0 ? 1 : 3);
    verplaats(v, terug.x * stap, terug.y * stap, obstakels);
    return;
  }
  const dx = [1, 0, -1, 0][v.koers];
  const dy = [0, 1, 0, -1][v.koers];
  const { botsX, botsY } = verplaats(v, dx * stap, dy * stap, obstakels);
  if (botsX || botsY || v.tijd % v.spel.dwaalDuur === 0) {
    const linksom = rng(v.dwaalSeed++)() < 0.5;
    v.koers = (v.koers + (linksom ? 3 : 1)) % 4;
  }
}

function rust(v, spel, gebeurtenissen) {
  const actie = v.spel.actie;
  if (v.rust > 0) v.rust--;
  if (actie === 'duiken' && !fladder(v, spel)) return;
  if (actie === 'steken') return zoekZicht(v, spel, gebeurtenissen);
  if (actie === 'ontploffen') {
    if (!v.rust) {
      const { x, y } = v;
      achtervolg(v, spel, v.spel.tempo);
      v.rol = (v.rol ?? 0) + Math.hypot(v.x - x, v.y - y) / v.straal;
    }
    if (raken(v, spel.speler)) aankondigen(v, gebeurtenissen);
    return;
  }
  if (v.rust) return;
  if (actie === 'duiken') v.richting = richting(v, spel.speler);
  aankondigen(v, gebeurtenissen);
}

function duik(v, { obstakels }) {
  const { aanvalTempo, aanvalBereik, aanvalDuur } = v.spel;
  const tempo = aanvalTempo / stappenPerSeconde;
  const stap = Math.min(tempo, aanvalBereik - v.tijd * tempo);
  const { x, y } = v;
  const { botsX, botsY } = verplaats(v, v.richting.x * stap, v.richting.y * stap, obstakels);
  // Ook bij een schuine duik eindigt de baan precies op de rand.
  if (botsX || botsY) {
    const totRand = Math.min(botsX ? (v.x - x) / v.richting.x : stap,
                             botsY ? (v.y - y) / v.richting.y : stap);
    v.x = x + v.richting.x * totRand;
    v.y = y + v.richting.y * totRand;
  }
  if (botsX || botsY || (v.tijd + 1) * tempo >= aanvalBereik) {
    // De snellere duik wint tijd. Geef die terug aan het herstel, ook bij een muur.
    const afstand = v.tijd * tempo + Math.hypot(v.x - x, v.y - y);
    const duur = Math.min(aanvalDuur, Math.ceil(aanvalDuur * afstand / aanvalBereik));
    v.extraHerstel = Math.max(0, duur - (v.tijd + 1));
    fase(v, 'herstel');
  }
}

export function raakbaar(v) {
  return v.levens > 0 && !v.onder && (v.spel.actie !== 'ontploffen' || v.fase === 'rust');
}

export function raakVijand(v, schade, dx, dy) {
  const over = v.lagen ? v.spel.levens / (v.spel.schillen.lagen + 1) : 0;
  v.levens = Math.max(over, v.levens - schade);
  v.flits = treffer.flitsStappen;
  const lengte = Math.hypot(dx, dy) || 1;
  v.duwX = dx / lengte;
  v.duwY = dy / lengte;
}

function ontplof(v, { speler, vijanden }, gebeurtenissen) {
  const knal = { soort: 'knal', x: v.x, y: v.y, straal: v.spel.knalStraal };
  explosie(knal, speler, vijanden, gebeurtenissen, v.naam, v.spel.schade, v.spel.vijandSchade);
}

export function explosie(knal, speler, vijanden, gebeurtenissen, naam, eigenSchade, schade) {
  gebeurtenissen.push(knal);
  if (raken(knal, speler)) raakSpeler(speler, naam, gebeurtenissen, eigenSchade);
  for (const ander of vijanden) {
    if (!raakbaar(ander) || !raken(knal, ander)) continue;
    const treffer = ander.spel.sterftBijKnal && !knal.ragout ? ander.levens : schade;
    raakVijand(ander, treffer, ander.x - knal.x, ander.y - knal.y);
    // Een tweede tomaat barst pas na haar eigen waarschuwing. Bewaar het
    // lichaam vóór afronden de soldaat eventueel in een los roosje verandert.
    if (!ander.levens && ander.spel.actie !== 'ontploffen') {
      gebeurtenissen.push({ soort: 'uiteen', versnipperd: !knal.ragout, vijand: { ...ander } });
    }
  }
}

function aanval(v, spel, gebeurtenissen) {
  switch (v.spel.actie) {
    case 'volgen':
      achtervolg(v, spel, v.spel.tempo);
      if (raken(v, spel.speler)) fase(v, 'herstel');
      break;
    case 'duiken':
      duik(v, spel);
      break;
    case 'steken':
      if (v.tijd === 0) {
        gebeurtenissen.push({ soort: 'steek', ...v.steek });
        if (raken(v.steek, spel.speler)) raakSpeler(spel.speler, v.naam, gebeurtenissen);
      }
      if (v.tijd >= v.spel.aanvalDuur) {
        v.steek = null;
        fase(v, 'herstel');
      }
      break;
    case 'spugen':
      if (v.tijd % v.spel.tussen === 0) spuug(v, spel);
      if (v.tijd >= (v.spel.aantal - 1) * v.spel.tussen) fase(v, 'herstel');
      break;
    case 'ontploffen':
      if (v.tijd > 0) fase(v, 'herstel');
      break;
  }
}

function beweegVijand(v, spel, gebeurtenissen) {
  if (v.levens <= 0 && v.spel.actie !== 'ontploffen') return;
  if (v.spel.patroon) return patroonStap(v, spel, gebeurtenissen);
  if (v.slaapt) {
    const bereik = (v.spel.zichtVooruit ? v.spel.zichtVooruit * tegel : groteKamers.wakker) +
      (spel.speler.vlaggen?.has('opvallen') ? tuning.eerderWakker : 0);
    // Een kettingreactie loopt ook buiten beeld door tot de laatste knal.
    if (!v.flits && v.fase === 'rust' && v.levens > 0 && buitenBeeld(v, spel) > bereik) return;
    v.slaapt = false;
  }
  if (v.flits) {
    const n = treffer.flitsStappen;
    const afstand = treffer.terugduw * 2 * v.flits / (n * (n + 1));
    v.flits--;
    // Een schutter blijft op zijn eiland. Een ingezet signaal loopt altijd door.
    if (v.spel.actie !== 'spugen' && !(v.fase === 'aankondiging' && v.signaal.beeld)) {
      verplaats(v, v.duwX * afstand, v.duwY * afstand, spel.obstakels);
      if (v.spel.actie !== 'steken' || v.fase !== 'aanval') return;
    }
  }
  if (v.roosje) {
    achtervolg(v, spel, v.spel.roosje.tempo);
    if (++v.tijd >= v.spel.roosje.duur) v.levens = 0;
    return;
  }
  if (v.spel.vliegt) v.slag = (v.slag + (v.fase === 'aankondiging' ? 2 : 1)) % v.spel.slag;
  if (!v.tijd && v.fase === 'rust' && spel.speler.vlaggen?.has('opvallen')) {
    v.rust = Math.max(0, v.rust - tuning.eerderStart);
  }
  v.tijd++;
  if (v.fase === 'rust') return rust(v, spel, gebeurtenissen);
  if (v.fase === 'herstel') {
    if (v.tijd >= v.spel.herstel + (v.extraHerstel ?? 0)) {
      if (v.spel.actie === 'ontploffen') v.voorbij = true;
      else {
        v.rust = v.spel.rust;
        fase(v, 'rust');
      }
    }
    return;
  }
  if (v.fase === 'aankondiging') {
    if (v.tijd < v.signaal.duur) return;
    fase(v, 'aanval');
  }
  aanval(v, spel, gebeurtenissen);
}

export function beweegVijanden(spel, gebeurtenissen) {
  for (const v of spel.vijanden) beweegVijand(v, spel, gebeurtenissen);
  // Meet alle afstanden na het lopen. Een getroffen tomaat krijgt in
  // afronden haar eigen volledige waarschuwing, ongeacht de volgorde.
  for (const v of spel.vijanden) {
    if (v.spel.actie === 'ontploffen' && v.fase === 'aanval' && v.tijd === 0) {
      ontplof(v, spel, gebeurtenissen);
    }
  }
}

export function afronden(v, { speler, vijanden, deuren }, gebeurtenissen) {
  if (v.spel.actie === 'ontploffen') {
    const contact = vijanden.some(ander => ander.spel.sterftBijKnal && ander.levens > 0 && raken(v, ander));
    if (v.fase === 'rust' && (v.levens <= 0 || contact)) aankondigen(v, gebeurtenissen);
    return !v.voorbij;
  }
  if (v.levens <= 0) {
    if (!v.verliestRoosje || v.roosje || !veilig(v, speler, deuren?.map(d => d.ingang))) return false;
    // Het roosje loopt door vanaf de plek waar de soldaat viel.
    Object.assign(v, { roosje: true, levens: 1, straal: v.spel.roosje.straal, flits: 0 });
    fase(v, 'aanval');
  }
  if (!v.onder && !v.hoogte && raken(v, speler)) raakSpeler(speler, v.naam, gebeurtenissen);
  return true;
}
