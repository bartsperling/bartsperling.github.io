import { economie, waren } from '../data/economie.js';
import { sprite } from './plaatjes.js';
import { schrijf } from './letters.js';

// Vak op het vel, breedte, ritme in stappen, spronghoogte en kanteling.
export const vondsten = {
  frikandel: [0, 24, 84, 3, 0.16], patatje: [1, 25, 78, 4, 0.1],
  kroket: [2, 27, 98, 4, 0.19], hart: [3, 22, 56, 2, 0],
  sleutel: [4, 23, 86, 3, 0.22], dubbelSleutel: [4, 20, 72, 4, 0.18],
  hoofdsleutel: [5, 28, 102, 5, 0.25], bitterbal: [6, 23, 55, 6, 0.15],
  dubbelBal: [6, 21, 64, 5, 0.18], schaal: [7, 28, 91, 4, 0.07],
  frietkrat: [8, 29, 104, 2, 0.08], koelbox: [9, 30, 112, 2, 0.045],
  halveBank: [18, 22, 75, 2, 0.12], heleBank: [10, 24, 68, 3, 0.16],
  twee: [12, 27, 88, 3, 0.19], sleutelactie: [12, 27, 86, 3, 0.14],
  ballenfeest: [12, 27, 80, 4, 0.17], alles: [19, 27, 94, 4, 0.2],
  tand: [14, 22, 61, 4, 0.13], oorbel: [15, 25, 90, 2, 0.23],
  ...Object.fromEntries(economie.doosjes.map((_, i) => ['meal' + i, [13, 23, 73 + i * 2, 4, 0.1]])),
};
const stempel = { twee: 0, sleutelactie: 4, ballenfeest: 6, alles: 3 };

export function schaduw(ctx, x, y, straal, hoogte = 0) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.globalAlpha *= 0.57 - Math.min(0.33, hoogte * 0.042);
  ctx.fillStyle = '#160e1b';
  const w = Math.max(2, Math.round(straal - hoogte * 0.45));
  ctx.fillRect(-w, -1, 2 * w, 3);
  ctx.fillRect(2 - w, -2, 2 * w - 4, 5);
  ctx.restore();
}

export function glinstering(ctx, x, y, stand, maat = 14) {
  const b = Math.round(Math.sin(Math.PI * stand) * maat);
  if (b >= 3) sprite(ctx, 'winkel', 6, x, y + b / 2, b);
}

export function icoon(ctx, soort, x, voet, maat) {
  const [vak, b] = vondsten[soort];
  const w = maat ?? b;
  if (!sprite(ctx, 'vondsten', vak, x, voet, w, waren[soort].tinten)) {
    const { letter, kleur } = waren[soort];
    ctx.fillStyle = kleur;
    ctx.fillRect(x - 9, voet - 16, 18, 16);
    schrijf(ctx, letter, x, voet - 11, 1, '#1a1014');
    return;
  }
  if (soort in stempel) sprite(ctx, 'vondsten', stempel[soort], x, voet - w * 0.16, w * 0.48);
}

export function tekenVondst(ctx, soort, x, y, tijd, rustig = false) {
  const [vak, b, duur, sprong, hoek] = vondsten[soort];
  const dubbel = waren[soort].waarde === 2;
  const zwaar = vak === 8 || vak === 9;
  for (let i = 0; i <= Number(dubbel); i++) {
    const fase = (tijd + x * 3 + y + i * 18) % duur / duur;
    const golf = Math.sin(fase * 2 * Math.PI);
    const stuiter = Math.max(0, -golf);
    const op = rustig ? 0 : Math.round(sprong * (zwaar || vak === 6 ? stuiter : (1 + golf) / 2));
    const links = x + (dubbel ? (i ? 7 : -7) : 0), voet = y + (dubbel && !i ? (vak === 4 ? 3 : -4) : 0);
    schaduw(ctx, links, voet, b * (vak === 6 ? 0.34 : 0.43), op);
    ctx.save();
    ctx.translate(Math.round(links), Math.round(voet) - op - (zwaar ? 0 : 2));
    if (!rustig) ctx.rotate(hoek * (zwaar ? stuiter : golf));
    let maat = b;
    if (vak === 3 && !rustig) maat += Math.round(3 * Math.max(0, Math.sin(fase * Math.PI * 4)) ** 4);
    icoon(ctx, soort, 0, 0, maat);
    if (!rustig && fase < 0.28) glinstering(ctx, b * 0.24, -b * (vak === 6 ? 0.6 : 0.78), fase / 0.28, 15);
    ctx.restore();
  }
}
