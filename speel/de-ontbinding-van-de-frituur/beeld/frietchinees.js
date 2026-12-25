import { flesVan } from '../data/itemregels.js';
import { animatie, fles, held, rol, treffer } from '../data/instellingen.js';
import ontwerp from '../data/pixelart.json' with { type: 'json' };
import { flitsbeeld, metFles, plaatje } from './plaatjes.js';
import { rustPose, tekenRust } from './rust.js';
import { tekenLaagjes } from './laagjes.js';
import { tekenMetSpatel } from './spatel.js';
import { richtingVan, tuitVan } from '../spelregels/knijpfles.js';
export { richtingVan, tuitVan };

const [b, h] = ontwerp.plaatjes.frietchinees.maat;
const { richtingen, stroken } = ontwerp;
const zoolmaten = new WeakMap();

// Meet de buitenste pixels van beide schoenen één keer per strook.
function meetVoeten(strook) {
  const { width } = strook;
  const pixels = strook.getContext('2d').getImageData(0, h - 8, width, 8).data;
  const maten = [];
  for (let begin = 0; begin < width; begin += b) {
    let links = b, rechts = 0;
    for (let y = 0; y < 8; y++) for (let x = 0; x < b; x++) {
      if (!pixels[(y * width + begin + x) * 4 + 3]) continue;
      links = Math.min(links, x);
      rechts = Math.max(rechts, x + 1);
    }
    // Bij een geheven voet blijft er ook schaduw onder het lijf.
    const breedte = Math.max(8, (rechts - links) / 2 + 1);
    const midden = Math.min(3, Math.max(-3, (links + rechts - b) / 2));
    maten.push({ breedte, midden });
  }
  zoolmaten.set(strook, maten);
  return maten;
}

export function voetSchaduw(pose) {
  const voeten = pose?.benen ?? pose;
  const strook = voeten && plaatje('frietchinees-' + voeten.naam);
  if (!strook || !plaatje('frietchinees')) return { breedte: 12, midden: 0 };
  const maten = zoolmaten.get(strook) ?? meetVoeten(strook);
  const { breedte, midden } = maten[voeten.beeld];
  if (pose.rol) {
    const hoog = Math.sin(Math.PI * Math.min(1, pose.rol / rol.duur / 0.8));
    return { breedte: breedte * (1 - 0.23 * hoog), midden: 0 };
  }
  return { breedte, midden: voeten.links || stroken[voeten.naam].spiegel ? -midden : midden };
}

function loopbeeld(hoek, afstand) {
  const [naam] = richtingen[hoek];
  return { naam, beeld: Math.floor(afstand / animatie.pasPaar * stroken[naam].aantal) };
}

export function rolbeeld(naam, tijd) {
  const beeld = Math.floor(tijd * stroken[naam].aantal / rol.duur);
  return naam === 'rol-omhoog' && !beeld ? 6 : beeld;
}

export function trefferPose(actie, hoek, sindsRaak) {
  const druk = treffer.indrukken[sindsRaak] ?? 0;
  // Knijpen en rollen houden hun eigen silhouet. Zo blijft de olie bij de tuit.
  const schrik = druk > 0 && !actie.rol && !ontwerp.tuit[actie.naam];
  return { ...actie, hoek, druk, schrik, flits: sindsRaak < treffer.wit };
}

export function maakAnimatie(speler, vorigePas) {
  let { x, y } = speler;
  let afstand = vorigePas?.afstand ?? 0, stil = 0, ademtijd = 0, rust = 0, pauze = 0, sindsSchot = Infinity;
  let hoek = vorigePas?.hoek ?? 0, doel = hoek, draaiWacht = 0, uitloop = 0;
  let vorige, veeg, schaduw, hitte = 0;

  function kiesPose(stap, richten, kijkNaar) {
    const geraakt = speler.bescherming === held.bescherming;
    if (stap || richten || geraakt || speler.rol || speler.knijp === fles.knijpStappen) {
      pauze = 0;
      if (vorige?.tijd !== undefined) rust++;
    }
    if (speler.rol) {
      const r = speler.rol;
      const naam = r.x ? 'rol-opzij' : r.y < 0 ? 'rol-omhoog' : 'rol-omlaag';
      hoek = doel = richtingVan(r);
      stil = draaiWacht = uitloop = afstand = 0;
      sindsSchot = Infinity;
      return { naam, beeld: rolbeeld(naam, r.tijd - 1), links: r.x < 0, rol: r.tijd, richting: r };
    }

    // De pas volgt de echte afstand, ook in een plas en bij het afremmen.
    const lopen = richtingVan(speler.looprichting);
    const knijp = speler.knijp === fles.knijpStappen;
    sindsSchot = knijp ? 0 : sindsSchot + 1;
    const mikken = speler.spuit || speler.zwaai || richten || sindsSchot < animatie.schot.length;
    stil = stap || mikken || geraakt ? 0 : stil + 1;
    if (stap) {
      afstand = (afstand + stap) % animatie.pasPaar;
      uitloop = animatie.uitlopen;
    } else if (uitloop) {
      // Maak de laatste pas af tot de dichtstbijzijnde steunvoet.
      const fase = afstand / animatie.pasPaar;
      const steun = Math.round((fase - animatie.steunvoet) * 2) / 2 + animatie.steunvoet;
      afstand = (afstand + (steun - fase) * animatie.pasPaar / uitloop + animatie.pasPaar) % animatie.pasPaar;
      uitloop--;
    }
    const benen = stap || uitloop ? loopbeeld(lopen, afstand) : null;

    // Tot de olie loskomt kijkt hij naar dit schot, ook bij snel tikken.
    if (speler.spuit) {
      hoek = doel = speler.spuit.hoek;
      draaiWacht = 0;
      return { naam: speler.spuit.naam, beeld: speler.spuit.beeld, benen, sindsSchot };
    }
    if (knijp || speler.zwaai) {
      hoek = doel = richtingVan(speler.zwaai ?? speler.blik);
      draaiWacht = 0;
    } else if (kijkNaar) doel = richtingVan({ x: kijkNaar.x - speler.x, y: kijkNaar.y - speler.y });
    else if (mikken && sindsSchot >= animatie.schot.length) doel = richtingVan(speler.blik);
    else if (!mikken && stap) doel = lopen;
    else if (stil > animatie.kijkenNaPas) doel = 0;

    // Alleen het beeld draait na. Een nieuw stuurcommando vervangt meteen
    // het doel; we spelen geen wachtrij van oude richtingen af.
    if (draaiWacht) draaiWacht--;
    if (hoek !== doel && !draaiWacht) {
      const kant = (doel - hoek + 8) % 8 <= 4 ? 1 : -1;
      hoek = (hoek + kant + 8) % 8;
      draaiWacht = stil > animatie.kijkenNaPas ? animatie.draaiRust : animatie.draaiStap;
    }

    if (mikken) {
      return { naam: richtingen[hoek][1], beeld: animatie.schot[sindsSchot] ?? 0, benen, sindsSchot };
    }
    if (benen) return loopbeeld(hoek, afstand);
    if (hoek || doel || draaiWacht) return { naam: 'draai', beeld: hoek };

    if (!vorige || vorige.adem === undefined) ademtijd = 0;
    const houding = rustPose(stil, ademtijd++, rust, pauze);
    if (houding.klaar) {
      stil = 0;
      rust++;
      pauze++;
    }
    return houding;
  }

  return function stap(richten, effecten = true, druppels = [], kijkNaar) {
    const dx = speler.x - x, dy = speler.y - y;
    x = speler.x;
    y = speler.y;
    const tempo = Math.hypot(dx, dy);
    const voor = afstand;
    const actie = kiesPose(tempo, richten, kijkNaar);
    const sindsRaak = held.bescherming - speler.bescherming;
    const pose = trefferPose(actie, hoek, sindsRaak);
    if (speler.wapen === 'spatel') {
      pose.hitte = hitte++;
      pose.rustig = !effecten;
    }
    pose.afstand = afstand;
    // Geluid en stof volgen hetzelfde contact met de vloer als de benen,
    // ook bij schuin lopen, knijpen en opnieuw aanzetten na een stop.
    if (tempo && !pose.rol && speler.harten) {
      for (const kant of [-1, 1]) {
        const punt = (animatie.steunvoet + (kant === 1 ? 0.5 : 0)) * animatie.pasPaar;
        if (voor < punt && voor + tempo >= punt) {
          pose.voetstap = { kant, tempo, vx: dx / tempo, vy: dy / tempo };
        }
      }
    }
    if (pose.rol && effecten) pose.rek = true;
    const maat = voetSchaduw(pose);
    schaduw ??= maat;
    pose.schaduw = schaduw = {
      breedte: (schaduw.breedte + maat.breedte) / 2,
      midden: (schaduw.midden + maat.midden) / 2,
    };
    if (pose.sindsSchot <= animatie.losVanTuit && plaatje('frietchinees') && plaatje('frietchinees-' + pose.naam)) {
      // Houd de uitlaat bij zolang de fles naar voren komt. Een losgelaten
      // druppel mag nooit meer meedraaien met de speler.
      for (const d of druppels) {
        if (d.leeftijd === pose.sindsSchot + 1) d.tuit = tuitVan(pose, speler, d.richting);
      }
    }
    if (vorige && effecten && (vorige.hoek !== hoek || (pose.rol && (dx || dy)))) {
      veeg = { pose: vorige, dx, dy, tijd: 0 };
    }
    vorige = pose;
    if (!effecten || !veeg || veeg.tijd >= animatie.veegDuur) return pose;
    return { ...pose, veeg: { ...veeg, tijd: veeg.tijd++ } };
  };
}

function deel(ctx, strook, beeld, links, van, tot) {
  ctx.save();
  if (links) ctx.scale(-1, 1);
  ctx.drawImage(strook, beeld * b, van, b, tot - van, -b / 2, van - h, b, tot - van);
  ctx.restore();
}

export function tekenPose(ctx, pose, tinten) {
  if (pose.schrik && plaatje('frietchinees-schrik')) {
    pose = { naam: 'schrik', beeld: pose.hoek, flits: pose.flits };
  }
  if (pose.adem !== undefined) return tekenRust(ctx, pose, tinten);
  let strook = metFles(plaatje('frietchinees-' + pose.naam), tinten, pose.naam);
  if (!strook) return false;
  if (pose.flits) strook = flitsbeeld(strook);
  ctx.save();
  if (pose.rek) rolVorm(ctx, pose);
  const benen = pose.benen && metFles(plaatje('frietchinees-' + pose.benen.naam), tinten, pose.benen.naam);
  if (benen) {
    // Laat de onderkant van de rode tuit vóór de benen uitsteken.
    const grens = Math.max(animatie.benenVanaf, ontwerp.tuit[pose.naam][pose.beeld][1] + 2);
    deel(ctx, pose.flits ? flitsbeeld(benen) : benen, pose.benen.beeld, stroken[pose.benen.naam].spiegel, grens, h);
    deel(ctx, strook, pose.beeld, false, 0, grens);
  } else {
    deel(ctx, strook, pose.beeld, pose.links || stroken[pose.naam].spiegel, 0, h);
  }
  ctx.restore();
  return true;
}

// Rek langs de bewegingsrichting, ook diagonaal. Tijdens de landing
// drukken de voeten tegen de grond en veert het lijf weer rechtop.
function rolVorm(ctx, pose) {
  const { x, y, gestopt } = pose.richting;
  const t = (pose.rol - 1) / (rol.duur - 1);
  const sprong = Math.sin(Math.PI * Math.min(1, t / 0.8));
  const rek = gestopt ? 0 : animatie.rolRek * Math.sin(Math.PI * Math.min(1, t / 0.55));
  const druk = animatie.rolLanding * Math.sin(Math.PI * Math.max(0, (t - 0.68) / 0.32));
  ctx.scale(1 + druk * 0.75, 1 - druk);
  ctx.translate(0, -Math.round(sprong * animatie.rolHoogte) - 18);
  const dwars = 1 / (1 + rek * 0.8);
  const verschil = 1 + rek - dwars;
  ctx.transform(dwars + x*x*verschil, x*y*verschil, x*y*verschil, dwars + y*y*verschil, 0, 0);
  ctx.translate(0, 18);
}

function tekenVeeg(ctx, { pose, dx, dy, tijd }, tinten) {
  ctx.save();
  const kracht = 1 - tijd / animatie.veegDuur;
  // Een korte veeg van dicht op elkaar liggende silhouetten. De huidige
  // houding komt daar scherp overheen zodat de ogen leesbaar blijven.
  ctx.globalAlpha *= kracht * (pose.rol ? 0.095 : 0.2);
  const aantal = pose.rol ? 4 : 1;
  for (let i = 0; i < aantal; i++) {
    ctx.translate(-Math.round(dx * 1.6 / aantal), -Math.round(dy * 1.6 / aantal));
    tekenPose(ctx, pose, tinten);
  }
  const lengte = Math.hypot(dx, dy);
  if (lengte > 0) {
    ctx.globalAlpha *= pose.rol ? 6 : 3;
    ctx.fillStyle = '#f6e6c0';
    for (const kant of [-1, 1]) {
      for (let i = 0; i < lengte * (kant < 0 ? 2 : 1.3); i++) {
        const x = (-dx * (i + 9) - kant * dy * 11) / lengte;
        const y = (-dy * (i + 9) + kant * dx * 11) / lengte;
        ctx.fillRect(Math.round(x), Math.round(y) - 17, 1, 1);
      }
    }
  }
  ctx.restore();
}

export function tekenSpeler(ctx, speler, pose) {
  const basis = plaatje('frietchinees');
  if (!basis) return false;
  ctx.translate(0, held.straal);
  const spatel = !pose?.rol && (speler.wapen === 'spatel' || (!speler.wapen && speler.items?.some(i => i.nr === 17)));
  const tinten = flesVan(speler.items)?.fles;
  if (pose?.veeg && !spatel) tekenVeeg(ctx, pose.veeg, tinten);
  if (pose?.druk && !speler.spuit && !pose.rol && !(pose.sindsSchot <= animatie.losVanTuit)) {
    ctx.scale(1 + Math.round(pose.druk * 0.4) * 2 / b, 1 - pose.druk / h);
  }
  if (spatel && tekenMetSpatel(ctx, pose ?? {}, speler, deel)) {
    tekenLaagjes(ctx, speler, pose ?? {});
    return true;
  }
  if (!pose) ctx.drawImage(metFles(basis, tinten, 'rust'), -b / 2, -h);
  else if (!tekenPose(ctx, pose, tinten)) {
    ctx.translate(0, -held.straal);
    return false;
  }
  tekenLaagjes(ctx, speler, pose ?? {});
  return true;
}
