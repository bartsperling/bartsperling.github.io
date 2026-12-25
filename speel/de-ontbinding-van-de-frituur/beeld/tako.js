import { animatie, held } from '../data/instellingen.js';
import { tuning } from '../data/itemregels.js';
import { honden, kennel } from '../data/kennel.js';
import { schrijf } from './letters.js';
import { richtingVan } from './frietchinees.js';
import { sprite } from './plaatjes.js';
import { glinstering, icoon, schaduw } from './vondsten.js';

// De vijf aanzichten worden voor de drie linker richtingen gespiegeld.
// Een pas volgt afgelegde afstand. De beweging van de oren zit in het vel.
const pas = 60;
const draf = [['recht', 0], ['draf', 8], ['draf', 0], ['schuin', 0], ['recht', 8]];
const sprong = [4, 2, 0, 0, 0, 0, 1, 3];
const draai = [0, 2, 3, 5, 7];
const rij = [8, 4, 0, 0, 12];
const bek = [[0, 0], [10, -1], [14, -4], [10, -9], [0, -13]];
const hap = [0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 3];
const tillen = [8, 9, 10, 11, 12, 13, 14, 15];
const gebaren = [
  // Begin, einde, aantal tellen per beeld en de houdingen op het vel.
  [100, 157, 5, [4, 5, 5, 6, 6, 6, 5, 7, 7, 5, 4]],
  [248, 296, 4, [4, 5, 8, 9, 10, 9, 10, 9, 11, 5, 5, 4]],
  [396, 570, 6, [4, 5, 12, 13, 13, 14, 14, ...Array(16).fill(15), 14, 13, 12, 5, 4]],
];

export function rustTako(tijd, links = false) {
  const t = tijd % 620;
  if (t >= 305 && t < 385) return { vel: 'tako-spelen', vak: Math.floor((t - 305) / 5), links };
  if (t >= 169 && t < 233) {
    const vak = 8 + Math.floor((t - 169) / 4) % 8;
    return { vel: 'tako-schuin', vak, links };
  }
  let vak = [0, 1, 3, 1, 0, 1, 3, 1, 0, 2, 3, 1][Math.floor(t / 7) % 12];
  for (const [van, tot, duur, reeks] of gebaren) {
    if (t >= van && t < tot) vak = reeks[Math.floor((t - van) / duur)] ?? 0;
  }
  return { vel: 'tako-rust', vak, links };
}

export function pasTako(hoek, afstand, dragen = false) {
  const kant = Math.min(hoek, 8 - hoek);
  const links = hoek > 4;
  const stap = Math.floor(afstand / pas * 8) % 8;
  const [vel, begin] = draf[kant];
  if (dragen) {
    const vak = (kant === 3 ? 8 : rij[kant]) + Math.floor(stap / 2);
    return { vel: kant === 3 ? 'tako-rug' : 'tako-haal', vak, links, op: sprong[stap],
      bek: bek[kant], achter: kant >= 3 };
  }
  return { vel: 'tako-' + vel, vak: begin + stap, links, op: sprong[stap] };
}

export function hapTako(hoek, t) {
  const kant = Math.min(hoek, 8 - hoek);
  const k = hap[t];
  const stoot = [-1, 3, 5, 0][k];
  return { vel: kant === 3 ? 'tako-rug' : 'tako-hap', vak: rij[kant] + k, links: hoek > 4,
    dx: Math.round(Math.sin(hoek * Math.PI / 4) * stoot),
    dy: Math.round(Math.cos(hoek * Math.PI / 4) * stoot), op: [0, 3, 1, 0][k] };
}

export function remTako(hoek, tijd) {
  const kant = Math.min(hoek, 8 - hoek);
  const vak = (kant === 3 ? 4 : rij[kant]) + Math.floor(tijd / 3);
  return { vel: kant === 3 ? 'tako-rug' : 'tako-rem', vak, links: hoek > 4 };
}

export function schrikTako(tijd, links) {
  const vak = Math.floor(tijd / 3);
  return { vel: 'tako-schrik', vak, links, op: [0, 0, 0, 4, 3, 0][vak] ?? 0 };
}

function stilTako(a) {
  const kant = Math.min(a.hoek, 8 - a.hoek);
  const links = a.hoek > 4;
  if (kant === 3 && !a.draai) return { vel: 'tako-rug', vak: 12 + Math.floor(a.stil / 4) % 4, links };
  const vorige = a.draai ? Math.min(a.van, 8 - a.van) : kant;
  const vak = a.draai > 1 ? Math.round((draai[vorige] + draai[kant]) / 2) : draai[kant];
  return { vel: 'tako-draai', vak, links: a.draai > 1 && !kant ? a.van > 4 : links };
}

export function raapTako(t, links) {
  const vak = tillen[Math.floor(t / 2)];
  return { vel: 'tako-draai', vak, links, bek: [13, [1, 3, 5, 7, 4, 1, -3, -4][vak - 8]] };
}

// In de schotel blijft het lijf op de zitting. De blik volgt de
// vliegrichting, ook als het maatje iets in zijn bek heeft.
export function zitPose(soort, tijd, links) {
  const vel = honden[soort]?.vel;
  const knipper = tijd % 163 >= 156;
  return { vel: vel ?? 'tako-rust', vak: vel ? Number(knipper) : knipper ? 2 : 0,
    links, bek: [10, -5] };
}

// Dezelfde poses worden in de kennel, bij de balie en tijdens het spelen gebruikt.
export function maatjesPose(type, a, sinds = Infinity, gevoerd = 0, schrik = Infinity) {
  const { vel } = type;
  const { hoek, stil, tillen } = a;
  const kant = Math.min(hoek, 8 - hoek);
  const links = hoek > 4;
  const spelen = vel + '-spelen';
  const stap = Math.floor((a.afstand ?? 0) * 8 / pas) % 8;
  const stoot = (afstand, op) => ({
    dx: Math.round(Math.sin(hoek * Math.PI / 4) * afstand),
    dy: Math.round(Math.cos(hoek * Math.PI / 4) * afstand), op,
  });
  if (type.voeren && gevoerd) {
    const k = Math.min(7, Math.floor(8 * (1 - gevoerd / kennel.voeren)));
    return { vel: k < 2 || k === 7 ? spelen : vel, vak: [8, 9, 12, 13, 14, 14, 15, 15][k], links,
      op: [0, 1, 0, 0, 3, 5, 2, 0][k] };
  }
  if (type.schade && sinds < 18) {
    const k = Math.floor(sinds / 3);
    return { vel: k === 1 || k === 3 ? vel : spelen, vak: [4, 13, 10, 14, 12, 13][k], links,
      ...stoot([1, 6, 9, 6, 2, 0][k], [0, 4, 6, 3, 0, 0][k]) };
  }
  if (type.haalt && tillen < 16) {
    const k = Math.floor(tillen / 2);
    return { vel: spelen, vak: k + 8, links, op: [0, 0, 0, 1, 4, 6, 3, 0][k],
      bek: [9, [2, 3, 4, 4, 1, -2, -4, -4][k]] };
  }
  if (!stil || tillen != null) {
    // In de kennel en bij kleine stapjes zit er minder vaart in de pas.
    if (a.wandelt && (kant === 2 || kant === 4)) {
      return { vel, vak: (kant === 2 ? 4 : 8) + (stap >> 1), links,
        op: stap % 4 === 3 ? 1 : 0, bek: bek[kant], achter: kant === 4 };
    }
    const recht = kant === 0 || kant === 2;
    const baan = recht ? (kant ? 0 : 8) + stap : (kant === 1 ? 0 : kant === 3 ? 4 : 8) + (stap >> 1);
    const op = recht ? [1, 0, 2, 5, 1, 0, 2, 5][stap] : [0, 1, 3, 1, 0, 1, 4, 3][stap];
    return { vel: vel + (recht ? '-stappen' : '-schuin'), vak: baan, links, op,
      bek: bek[kant], achter: kant >= 3 };
  }
  if (schrik < 20 && stil > schrik) {
    const vak = Math.floor(schrik / 5);
    return { vel: spelen, vak, links, ...stoot([0, -3, -4, 0][vak], [0, 5, 3, 0][vak]) };
  }
  if (a.gerend && stil <= 12) {
    const k = Math.floor((stil - 1) / 3);
    return { vel: vel + '-schuin', vak: 12 + k, links, ...stoot([2, 3, 1, 0][k], 0) };
  }
  const t = (stil - (a.gerend ? 13 : 1)) % 264;
  if (type.dans && t >= 50 && t < 178) {
    // Omdraaien, drie keer door de knieën en terug naar voren.
    const k = Math.floor((t - 50) / 4);
    return { vel: type.dans, vak: k < 4 ? k : k < 28 ? 4 + (k - 4) % 8 : k - 16, links };
  }
  const spring = t - (type.dans ? 182 : 50);
  if (spring >= 0 && spring < 40) {
    const k = Math.floor(spring / 5);
    return { vel: spelen, vak: [4, 4, 5, 6, 7, 7, 7, 0][k], links, op: [0, 0, 5, 8, 3, 0, 0, 0][k] };
  }
  if (!type.dans && t >= 139 && t < 203) {
    const k = Math.floor((t - 139) / 8);
    if (type.haalt) return { vel, vak: 12 + (k >> 1), links, op: [0, 1, 2, 4, 5, 2, 0, 0][k] };
    return { vel: spelen, vak: k + 8, links, op: [0, 3, 5, 2, 0, 0, 4, 0][k] };
  }
  const vak = t < 18 ? 2 : t < 24 || t >= 229 && t < 235 ? 1 : t >= 205 && t < 217 ? 3 : 0;
  return { vel, vak, links, op: vak === 3 ? Math.round(6 * Math.sin(Math.PI * (t - 205) / 12)) : 0 };
}

// Eén stap per speltik, los van de beeldsnelheid en stil tijdens pauze.
export function animeerTako(hond, speler) {
  if (!hond) return;
  const a = hond.pas ??= { x: hond.x, y: hond.y, hoek: 1, afstand: 0, stil: 0, draai: 0 };
  const x = hond.x - a.x, y = hond.y - a.y;
  a.x = hond.x;
  a.y = hond.y;
  const stap = Math.hypot(x, y);
  a.stil = stap > 0.05 ? 0 : a.stil + 1;
  if (!a.stil) {
    a.afstand = (a.afstand + stap) % pas;
    a.gerend = true;
  }
  a.tillen = hond.draagt ? (a.tillen ?? -1) + 1 : undefined;
  const sinds = tuning.tako.pauze - hond.wacht;
  if (hond.spel?.vliegt) {
    if (Math.abs(x) > 0.1) a.links = x < 0;
    else if (a.stil > animatie.kijkenNaPas) a.links = speler.x < hond.x;
    hond.pose = zitPose(hond.soort, hond.tijd, !!a.links);
    return;
  }
  if (sinds === 0) {
    if (hond.hapX || hond.hapY) a.hoek = richtingVan({ x: hond.hapX, y: hond.hapY });
    a.draai = 0;
    a.gerend = false;
  }
  const type = honden[hond.soort];
  if (type?.vel) {
    a.wandelt = stap < 1.5;
    if (!type.schade || sinds >= 18) {
      if (!a.stil) a.hoek = richtingVan({ x, y });
      else if (a.stil > animatie.kijkenNaPas) a.hoek = speler.x < hond.x ? 7 : 1;
    }
    hond.pose = maatjesPose(type, a, sinds, hond.gevoerd, held.bescherming - speler.bescherming);
    return;
  }
  if (sinds < hap.length) {
    hond.pose = hapTako(a.hoek, sinds);
    return;
  }
  const doel = !a.stil ? richtingVan({ x, y }) : a.stil < animatie.kijkenNaPas ? a.hoek :
    speler.x < hond.x ? 7 : 1;
  if (a.draai) a.draai--;
  if (a.hoek !== doel && !a.draai) {
    a.van = a.hoek;
    a.hoek = (a.hoek + ((doel - a.hoek + 8) % 8 <= 4 ? 1 : 7)) % 8;
    a.draai = animatie.draaiStap;
  }
  if (a.tillen < tillen.length * 2) {
    if (!a.tillen) a.naarLinks = a.hoek > 4;
    hond.pose = raapTako(a.tillen, a.naarLinks);
  } else if (!a.stil || hond.draagt) {
    hond.pose = pasTako(a.hoek, a.afstand, !!hond.draagt);
  } else if (speler.bescherming > held.bescherming - 48 && a.stil > held.bescherming - speler.bescherming) {
    hond.pose = schrikTako(held.bescherming - speler.bescherming, speler.x < hond.x);
  } else if (a.gerend && a.stil <= 12) {
    hond.pose = remTako(a.hoek, a.stil - 1);
  } else if (a.stil < animatie.kijkenNaPas || a.hoek !== doel || a.draai) {
    hond.pose = stilTako(a);
  } else hond.pose = rustTako(a.stil - animatie.kijkenNaPas, a.hoek > 4);
}

export function tekenTako(ctx, hond, rustig = false, terug) {
  const type = honden[hond.soort ?? 'tako'];
  const vlucht = hond.spel?.vliegt;
  const tijd = hond.tijd ?? 0;
  let pose = hond.pose ?? (type.vel ? maatjesPose(type, { stil: tijd + 1, hoek: 0 }) : rustTako(0));
  if (vlucht) {
    pose = zitPose(hond.soort, rustig ? 0 : tijd, pose.links);
    if (hond.gevoerd) pose.vak = 12 + Math.floor(4 * (1 - hond.gevoerd / kennel.voeren));
  }
  const { vel, vak, links, bek, achter } = pose;
  const op = rustig ? 0 : pose.op ?? 0;
  ctx.save();
  ctx.translate(Math.round(hond.x), Math.round(hond.y));
  schaduw(ctx, 0, 6, vel === 'tako-recht' ? 9 : 13, op);
  if (terug && !rustig) {
    const t = terug.tijd - kennel.vallen;
    if (t < 0) ctx.translate(0, -Math.round(235 * (1 - (terug.tijd / kennel.vallen) ** 2)));
    else if (t < kennel.plof) ctx.translate(0, -Math.round(10 * Math.sin(Math.PI * t / kennel.plof)));
  }
  const plof = terug ? terug.tijd - kennel.vallen : Infinity;
  if (!rustig && plof >= 0 && plof < kennel.plof) {
    const deel = plof / kennel.plof;
    for (const kant of [-1, 1]) glinstering(ctx, kant * (10 + 20 * deel), 3 - 10 * deel, deel, 18);
  }
  if (vlucht) {
    const landen = !rustig && plof >= 0 && plof < kennel.plof;
    const stand = landen ? Number(plof > kennel.plof / 2) : rustig ? 2 : 2 + Math.floor(tijd / 6) % 2;
    ctx.translate(0, landen ? -5 : -11 + (rustig ? 0 : Math.round(2 * Math.sin(tijd / 9))));
    sprite(ctx, 'kennelufo', stand, 0, 14);
    ctx.translate(0, -5);
  }
  if (!rustig) ctx.translate(pose.dx ?? 0, vlucht ? 0 : (pose.dy ?? 0) - op);
  const draag = () => {
    if (hond.draagt && bek) icoon(ctx, hond.draagt.soort, bek[0] * (links ? -1 : 1), bek[1] + 4, 14);
  };
  if (achter) draag();
  ctx.save();
  if (links) ctx.scale(-1, 1);
  if (vlucht) {
    ctx.beginPath();
    ctx.rect(-22, -40, 44, 41);
    ctx.clip();
  }
  if (!sprite(ctx, vel, vak, 0, 7)) {
    ctx.fillStyle = type.kleur;
    ctx.fillRect(-11, -16, 22, 18);
    schrijf(ctx, type.letter, 0, -11, 1, '#191420');
  }
  ctx.restore();
  if (!achter) draag();
  ctx.restore();
}
