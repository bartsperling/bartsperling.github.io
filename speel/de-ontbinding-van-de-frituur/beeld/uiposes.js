// Een stap door een getekende reeks. De waarschuwing en de uitbarsting
// blijven synchroon met de spelregels, ook als het tempo omhoog gaat.
function reeks(beelden, t, duur) {
  return beelden[Math.min(beelden.length - 1, Math.floor(beelden.length * t / duur))];
}

const adem = [0, 0, 1, 0, 2, 3, 3, 2, 0];
const zak = [0, 4, 5, 6, 7];
const schietOp = [7, 6, 5, 4, 8, 9, 10, 11, 10, 9, 8, 3, 2, 0];
const pers = [0, 2, 3, 4, 5, 6, 7, 6, 5, 4, 8, 9, 10, 11];
const scheur = [0, 2, 3, 8, 9, 10, 11, 12, 13, 14, 15, 15];
const naschok = [11, 10, 9, 8, 4, 5, 4, 3, 2, 0];
const bibber = [7, 6, 5, 4, 5, 6, 7, 6, 5];
const landing = [14, 15, 4, 5, 6, 4];
const knap = [3, 4, 5, 6, 5, 4, 4];
const sprong = [9, 10, 11, 12, 13];
const hurk = [4, 6, 7, 8];
export const uiValDuur = 56;
export const stofDuur = 23;

export function uiValBeeld(t) {
  return Math.min(15, Math.floor(16 * t / (uiValDuur - 10)));
}

export function uitjePose(v, p) {
  const { tijd: t, signaal: a } = v;
  if (v.fase === 'aankondiging') p.beeld = reeks(hurk, t, a.duur);
  else if (v.fase === 'aanval') p.beeld = reeks(sprong, t, a.vlucht);
  else p.beeld = reeks(v.fase === 'rust' ? knap : landing, t, v.rust);
  if (v.fase === 'rust' && t < 16) p.lift = Math.round(14 * Math.sin(Math.PI * t / 16));
  p.kantel = v.hoogte ? (v.doel.x - v.afzet.x) * v.hoogte * 0.00006 : 0;
  p.rek = Math.round(2 * Math.sin(Math.PI * t / 8));
  return p;
}

function man(v, p) {
  const oud = v.pose;
  p.bloot = (oud?.bloot ?? -1) + 1;
  p.stof = (oud?.stof ?? []).filter(w => p.bloot - w.begin < stofDuur);
  p.omgekeerd = oud?.omgekeerd ?? false;
  p.adem = 0;
  if (v.fase !== 'vlucht') {
    // De eerste keer wordt hij steeds kleiner van schaamte. De hele
    // schrikreactie mag maar één keer spelen, nooit bij een korte stop.
    p.beeld = p.bloot < 36 ? Math.floor(p.bloot * 8 / 36) : reeks(bibber, v.tijd % 24, 24);
    p.kantel = 0.03 * Math.sin(p.bloot * 0.8);
    p.rek = Math.round(2 * Math.cos(p.bloot * Math.PI / 10));
    return p;
  }
  const dx = v.x - (oud?.x ?? v.x), dy = v.y - (oud?.y ?? v.y);
  const zijwaarts = Math.abs(dx) > Math.abs(dy);
  if (zijwaarts) p.omgekeerd = dx > 0;
  else {
    p.vel = 'snarlsjel-ren';
    p.omgekeerd = false;
  }
  const pas = Math.floor(v.tijd / 2) % 8;
  p.beeld = (zijwaarts || dy < 0 ? 8 : 0) + pas;
  const til = Math.sin(Math.PI * (v.tijd % 8) / 8);
  p.lift = Math.round(4 * til);
  p.rek = Math.round(2 * til - 1);
  p.kantel = (zijwaarts ? Math.sign(dx) * 0.07 : 0) + Math.sin(v.tijd * Math.PI / 8) * 0.05;
  // De wolk blijft op de plek van de afzet terwijl hij al doorrent.
  if (v.tijd % 8 === 0) {
    p.stof.push({ x: v.x, y: v.y, dx: Math.sign(dx), dy: Math.sign(dy), begin: p.bloot });
  }
  return p;
}

export function uiPose(v, p) {
  const { tijd: t, signaal: a } = v;
  const lagen = v.lagen ?? v.spel.schillen.lagen;
  p.vel = v.spel.schillen.vellen[lagen];
  if (!lagen) return man(v, p);
  p.beeld = reeks(adem, t % 48, 48);
  p.rek = Math.round(2 * Math.sin(Math.PI * t / 24));
  if (v.fase === 'aankondiging') {
    if (v.gaten) {
      p.beeld = reeks(zak, t, a.zakken);
      p.hoogteFactor = Math.max(0.1, 1 - (t / a.zakken) ** 2);
    } else if (v.ring) {
      p.beeld = reeks(scheur, t, a.duur);
      p.kantel = v.ring.kant * 0.065 * Math.sin(Math.PI * 6 * t / a.duur);
      p.rek = Math.round(5 * Math.sin(Math.PI * t / a.duur));
    } else {
      p.beeld = t < a.duur ? reeks(pers, t, a.duur) : 11 - Math.floor((t - a.duur) % a.tussen * 4 / a.tussen);
      p.rek = Math.round(3 * Math.cos(t * 0.47));
    }
  } else if (v.fase === 'herstel') {
    if (a.soort === 'uitbarsten' && t < 2 * a.omhoog) {
      const boog = Math.min(1, t / a.omhoog);
      p.beeld = reeks(schietOp, t, 2 * a.omhoog);
      p.lift = Math.round(23 * 4 * boog * (1 - boog));
      p.rek = Math.round(5 * Math.sin(2 * Math.PI * boog));
    } else if (a.soort !== 'uitbarsten' && t < 26) {
      p.beeld = reeks(naschok, t, 26);
      p.kantel = Math.sin(t * 0.7) * (1 - t / 26) * 0.1;
    }
  }
  return p;
}
