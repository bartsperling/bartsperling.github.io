import { houding } from '../data/instellingen.js';

// Eén pas per halve golf. Positieve druk maakt de figuur breder en platter.
export function vorm(b, h, pas, druk) {
  const stap = Math.sin(pas * Math.PI);
  const verschil = druk * (druk > 0 ? houding.plat : houding.rek);
  return {
    opzij: Math.round(stap * houding.waggel),
    breedte: b + 2 * Math.round(b * verschil / 3),
    hoogte: h - Math.round(h * verschil) + Math.round(Math.abs(stap) * houding.dein),
  };
}

export function tekenHouding(ctx, beeld, pas = 0, druk = 0) {
  const { width: b, height: h } = beeld;
  const { opzij, breedte, hoogte } = vorm(b, h, pas, druk);
  const links = -Math.floor(breedte / 2);
  if (!opzij) {
    ctx.drawImage(beeld, links, -hoogte, breedte, hoogte);
    return;
  }
  // Houd het gezicht heel. De schouders volgen de kop, de schoenen blijven op de vloer.
  const kin = Math.round(h / 2), riem = Math.round(h * 3 / 4);
  const k = Math.round(hoogte / 2), r = Math.round(hoogte * 3 / 4);
  ctx.drawImage(beeld, 0, 0, b, kin, links + opzij, -hoogte, breedte, k);
  ctx.drawImage(beeld, 0, kin, b, riem - kin, links + Math.round(opzij / 2), k - hoogte, breedte, r - k);
  ctx.drawImage(beeld, 0, riem, b, h - riem, links, r - hoogte, breedte, hoogte - r);
}

export function proefHouding(tijd) {
  const { proefPas, proefRust, proefVeer } = houding;
  const wandelen = 4 * proefPas;
  const t = tijd % (wandelen + proefVeer + proefRust);
  if (t < wandelen) return { pas: t / proefPas, druk: 0 };
  if (t < wandelen + proefVeer) return { pas: 0, druk: Math.sin(2 * Math.PI * (t - wandelen) / proefVeer) };
  return { pas: 0, druk: 0 };
}
