import { scherm, vloer } from '../data/instellingen.js';
import { schrijf } from './letters.js';
import { baasVak } from './plaatjes.js';
import { doodBeeld, eiBeeld, inzakken } from './baasposes.js';

const inkt = '#191420', room = '#fff0cd', goud = '#ffcb47', rood = '#ff694e';
const midden = scherm.breedte / 2;

function vak(ctx, x, y, b, h, kleur) {
  ctx.fillStyle = kleur;
  ctx.fillRect(Math.round(x), Math.round(y), b, h);
}

export function baasIcoon(ctx, vel, x, voet, maat, beeld = vel === 'psychokip' ? 12 : vel === 'uitje' ? 4 : 0) {
  const vak = vel && baasVak(vel, beeld);
  if (!vak) return false;
  ctx.drawImage(vak, Math.round(x - maat / 2), Math.round(voet - maat), maat, maat);
  return true;
}

export function tekenBalk(ctx, baas) {
  const x = midden - 130, breedte = 260;
  const kleur = baas.woest ? rood : baas.type.kleuren[0];
  const levens = Math.ceil(baas.levens);
  schrijf(ctx, baas.type.naam.toUpperCase(), x + 53, 5, 1, room);
  schrijf(ctx, levens + ' / ' + baas.maximum, x + breedte - 27, 5, 1, kleur);
  vak(ctx, x - 2, 15, breedte + 4, 14, '#6d4651');
  vak(ctx, x - 1, 16, breedte + 2, 12, '#351e35');
  const vol = Math.ceil(breedte * baas.levens / baas.maximum);
  vak(ctx, x, 17, vol, 10, kleur);
  vak(ctx, x, 17, vol, 2, baas.woest ? '#ffc482' : baas.type.kleuren[1]);
  const lagen = baas.type.schillen?.lagen ?? 0;
  for (let i = 1; i <= lagen; i++) vak(ctx, x + Math.round(breedte * i / (lagen + 1)) - 1, 16, 2, 12, inkt);
  if (!baas.gesplitst && baas.type.splits) {
    vak(ctx, x + breedte * baas.type.splits.bij - 1, 16, 2, 12, inkt);
  }
}

function ring(ctx, punt, straal, kleur) {
  ctx.beginPath();
  ctx.arc(punt.x, punt.y, straal, 0, Math.PI * 2);
  ctx.lineWidth = 4;
  ctx.strokeStyle = inkt;
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = kleur;
  ctx.stroke();
}

export function tekenBaan(ctx, v) {
  if (!v.doel && !v.doelen && !v.tweede && !v.waaier) return;
  ctx.save();
  if (v.tweede) {
    ring(ctx, v.tweede, v.spel.splits.straal, v.spel.kleuren[1]);
    if (!baasIcoon(ctx, v.spel.vel, v.tweede.x, v.tweede.y + 10, 24, 4)) {
      schrijf(ctx, v.spel.letter, v.tweede.x, Math.round(v.tweede.y) - 7, 2, room);
    }
  }
  if (v.fase === 'aankondiging') {
    const duur = v.rit ? v.signaal.keren : v.signaal.duur;
    const kleur = v.tijd / duur > 0.8 ? room : v.spel.kleuren[1];
    if (v.waaier) {
      ctx.beginPath();
      ctx.rect(vloer.x, vloer.y, vloer.breedte, vloer.hoogte);
      ctx.clip();
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      for (const hoek of v.waaier) {
        ctx.moveTo(v.x, v.y);
        ctx.lineTo(v.x + 145 * Math.cos(hoek), v.y + 145 * Math.sin(hoek));
      }
      ctx.lineWidth = 2;
      ctx.strokeStyle = kleur;
      ctx.stroke();
    }
    if (v.doel) {
      ctx.beginPath();
      ctx.moveTo(v.x, v.y);
      ctx.lineTo(v.doel.x, v.doel.y);
      ctx.lineWidth = v.straal * 2;
      ctx.strokeStyle = v.spel.kleuren[0] + '40';
      ctx.stroke();
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = kleur;
      ctx.stroke();
      ctx.setLineDash([]);
      ring(ctx, v.doel, v.straal, kleur);
    }
    for (const p of v.doelen ?? []) ring(ctx, p, v.signaal.straal, goud);
  }
  ctx.restore();
}

export function tekenLanding(ctx, worp) {
  const { doel, aanval, tijd, vlucht } = worp;
  const t = tijd / vlucht;
  if (doel) {
    ring(ctx, doel, aanval.straal, t > 0.8 ? room : goud);
    ring(ctx, doel, aanval.straal * t, '#e8361c');
  }
  const b = doel ? 5 + Math.round(6 * t) : 5;
  vak(ctx, worp.x - b, worp.y + 2, b * 2, 3, '#191420ad');
}

// De eerste tellen hangt het ei nog aan een draadje. De staart breekt
// in druppels, ver voor de landing. De baan van het ei blijft dezelfde.
function kwijldraad(ctx, ei, x, y) {
  const t = ei.tijd / 12;
  if (t >= 1) return;
  const mondX = ei.x - ei.vx * ei.tijd, mondY = ei.y - ei.vy * ei.tijd - 9;
  const n = Math.ceil(Math.hypot(x - mondX, y - mondY));
  for (let i = 0; i < n; i++) {
    const deel = i / n;
    if (t > 0.53 && (i % 7 > 2 || deel < t - 0.5)) continue;
    const px = mondX + (x - mondX) * deel;
    const py = mondY + (y - mondY) * deel + 45 * deel * (1 - deel) * t;
    const dik = t < 0.3 ? 3 : 2;
    vak(ctx, px - 1, py, dik, dik + 1, '#56973a');
    vak(ctx, px - 1, py, dik - 1, 1, '#e3ff92');
  }
}

export function tekenScherven(ctx, v) {
  const t = 2 * v.tijd / v.rust - 1;
  if (t < 0 || t >= 1) return;
  const schaal = baasVak(v.spel.vel, 0);
  if (!schaal) return;
  // Gebruik de gebogen rand van het eigen ei. Elk stukje komt los op
  // het moment dat de kop uit de schaal schiet en draait over de vleugel.
  for (let i = 0; i < 6; i++) {
    const kant = i % 2 ? 1 : -1;
    const x = kant * (7 + (10 + i * 2) * t);
    const y = 6 - 16 * (1 - t) - (12 + i % 3 * 6) * 4 * t * (1 - t);
    const maat = Math.ceil(5 * (1 - t * t));
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(kant * (i + t * 5));
    ctx.drawImage(schaal, kant < 0 ? 7 : 20, 15 + i % 3 * 4, 5, 5, -2, -2, maat, maat);
    ctx.restore();
  }
}

// Beide helften hebben hun eigen laatste stuip, zonder botsvorm.
export function tekenRestEi(ctx, rest, tijd) {
  const t = tijd / inzakken.duur;
  if (t >= 1) return;
  ctx.save();
  ctx.translate(Math.round(rest.x), Math.round(rest.y + rest.straal / 2));
  if (rest.links) ctx.scale(-1, 1);
  ctx.globalAlpha *= Math.min(1, (1 - t) * 5);
  baasIcoon(ctx, 'eierbrij', 0, -Math.round(4 * Math.sin(Math.PI * t)), rest.straal * 3.75, doodBeeld(tijd));
  ctx.restore();
}

// Laat de onderkant van de schaal eerst voorbij de mond komen.
// Zo kan een hoge boog niet voor zijn ogen langs schieten. Na de
// landing telt alleen de plek op de vloer, ook onder de baas.
export function eiLaag(ei) {
  const t = Math.min(1, ei.tijd / ei.vlucht);
  const hoogte = Math.round(4 * ei.aanval.hoogte * t * (1 - t));
  return { ei, hoogte, y: ei.y - ei.straal - hoogte };
}

export function eiSchaduw(ctx, { ei, hoogte }) {
  const b = ei.straal - Math.round(hoogte / 8);
  vak(ctx, ei.x - b, ei.y + 3, 2 * b, 3, '#191420ad');
  vak(ctx, ei.x - b + 2, ei.y + 6, 2 * b - 4, 1, '#19142077');
}

export function tekenEi(ctx, { ei, hoogte }, stil) {
  const { vlucht, tijd, aanval } = ei;
  const t = Math.min(1, tijd / vlucht);
  const beeld = eiBeeld(ei);
  const x = Math.round(ei.x), y = Math.round(ei.y) - hoogte;
  const eiVak = aanval.kip.vel && baasVak(aanval.kip.vel, beeld);
  if (!eiVak) {
    vak(ctx, x - 10, y - 12, 20, 18, inkt);
    vak(ctx, x - 8, y - 10, 16, 14, beeld ? goud : room);
    schrijf(ctx, 'EI', x, y - 7, 1, inkt);
    return;
  }
  const stuiter = Math.min(1, Math.max(0, (tijd - vlucht) / 10));
  const kantel = t < 1 ? Math.sign(ei.vx) * Math.PI * 2 * t : Math.min(2, beeld * 0.4) * Math.sin(tijd * 0.56) * 0.085;
  if (!stil) kwijldraad(ctx, ei, x, y - 5);
  ctx.save();
  ctx.translate(x, y - 5 - (stil ? 0 : Math.round(4 * Math.sin(stuiter * Math.PI))));
  if (!stil) ctx.rotate(kantel);
  ctx.drawImage(eiVak, -16, -21);
  ctx.restore();
}
