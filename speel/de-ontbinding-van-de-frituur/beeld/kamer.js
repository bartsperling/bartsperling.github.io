import { kamer, scherm, tegel, vloer } from '../data/instellingen.js';
import { plaatje } from './plaatjes.js';
import { deelOp, rechteWanden } from '../spelregels/vormen.js';

export const buitenlijst = 7;
export const plint = 3;
export const muurkanten = ['boven', 'rechts', 'onder', 'links'];

// Het eenvoudige kader blijft beschikbaar als de muurplaatjes ontbreken.
function kader(ctx, lengte, afstand, begin, eind) {
  const banden = [
    [2, '#1a1014'], [4, '#b98a58'], [8, '#8a5a3a'], [10, '#5e3a2c'],
    [12, '#3b2327'], [14, '#e0bd86'], [24, '#9e1b23'], [26, '#7a2c12'],
    [tegel - plint, '#3b2327'], [tegel, '#1a1014'],
  ];
  for (let d = 0; d < tegel; d++) {
    const links = -lengte / 2 - begin * (tegel - d);
    const rechts = lengte / 2 + eind * (tegel - d);
    const y = -afstand / 2 - tegel + d;
    ctx.fillStyle = banden.find(([eind]) => d < eind)[1];
    ctx.fillRect(links, y, rechts - links, 1);
    if (d >= buitenlijst && d < 24) {
      ctx.fillStyle = '#e0bd86';
      for (let x = links; x + tegel <= rechts; x += tegel) {
        ctx.fillRect(x + (d < 19 ? 0 : 8), y, 8, 1);
        ctx.fillRect(x + (d < 19 ? 16 : 24), y, 8, 1);
      }
    }
    ctx.fillStyle = '#3b2327';
    ctx.fillRect(links, y, 2, 1);
    ctx.fillRect(rechts - 2, y, 2, 1);
  }
}

// Projecteer de wand per beeldlijn. Bovenaan ligt de rand dichter bij
// de kijker. Naar de plint toe lopen alle voegen naar binnen, inclusief
// de twee hoeknaden. De vloer en de botsingen blijven precies even groot.
function voorraadkast(ctx, lengte, afstand, kant, start = 1, eind = 1, stijl) {
  const tegels = stijl?.tegels ?? plaatje('tegelwand');
  if (!tegels) return kader(ctx, lengte, afstand, start, eind);
  const diepte = stijl?.diepte ?? tegel;
  const links = -lengte / 2, boven = -afstand / 2 - diepte;
  const aantal = Math.round(lengte / tegel * 2);
  const schaduw = [0.06, 0.18, 0.42, 0.32][kant];
  const dek = stijl?.dek ?? ['#1a1014', '#1f3a4d', '#3b7a8c', '#1f3a4d', '#1f3a4d', '#1a1014', '#1a1014'];
  const voet = stijl?.voet ?? ['#3b7a8c', '#1f3a4d', '#1a1014'];
  const rijen = diepte - dek.length - voet.length;
  for (let d = 0; d < diepte; d++) {
    // Projecteer beide uiteinden afzonderlijk. Bij een inspringende hoek
    // moeten de voegen naar de andere kant hellen, tot aan de hoekstrip.
    const x = links - start * (diepte - d), y = boven + d;
    const rechts = -links + eind * (diepte - d);
    const breedte = rechts - x;
    const rij = d - dek.length;
    if (rij < 0 || rij >= rijen) {
      ctx.fillStyle = rij < 0 ? dek[d] : voet[rij - rijen];
      ctx.fillRect(x, y, breedte, 1);
    } else {
      const bronY = Math.floor(rij * tegels.height / rijen);
      for (let i = 0; i < aantal; i++) {
        const begin = Math.round(i * breedte / aantal);
        const einde = Math.round((i + 1) * breedte / aantal);
        const kolom = (i + kant * 3) % (tegels.width / 16);
        ctx.drawImage(tegels, kolom * 16, bronY, 16, 1, x + begin, y, einde - begin, 1);
        // Eén licht randje boven de glazuurlaag maakt de richting zichtbaar.
        if (rij === 1 || rij === rijen / 2 + 1) {
          ctx.fillStyle = '#f6e6c03b';
          ctx.fillRect(x + begin + 1, y, einde - begin - 3, 1);
        }
      }
      // Papier op de muur volgt precies dezelfde voegen, hoeken en schaduw.
      const papier = stijl?.posters?.[kant];
      if (papier) {
        const bronRij = Math.floor(rij * papier.height / rijen);
        ctx.drawImage(papier, 0, bronRij, papier.width, 1, x, y, breedte, 1);
      }
      const donker = schaduw + Math.max(0, 3 - rij) * 0.11 + Math.max(0, rij - rijen + 7) * 0.048;
      ctx.fillStyle = 'rgba(26,16,20,' + donker + ')';
      ctx.fillRect(x, y, breedte, 1);
      // In de hoek valt ook de aangrenzende wand in het licht.
      ctx.fillStyle = '#1a101436';
      for (const w of [5, 12, 21]) {
        if (start > 0) ctx.fillRect(x, y, w, 1);
        if (eind > 0) ctx.fillRect(rechts - w, y, w, 1);
      }
    }
    ctx.fillStyle = '#1a1014';
    if (start) ctx.fillRect(x, y, 1, 1);
    if (eind) ctx.fillRect(rechts - 1, y, 1, 1);
    // De twee helften van de hoekstrip delen één ononderbroken naad.
    if (start < 0) hoekstrip(ctx, x, y, 1, d, kant);
    if (eind < 0) hoekstrip(ctx, rechts - 1, y, -1, d, kant);
  }
}

export function vierWanden(ctx, vloeroppervlak, stijl) {
  const { x, y, breedte, hoogte } = vloeroppervlak;
  ctx.save();
  ctx.translate(x + breedte / 2, y + hoogte / 2);
  for (let kant = 0; kant < 4; kant++) {
    const lengte = kant % 2 ? hoogte : breedte;
    const afstand = kant % 2 ? breedte : hoogte;
    voorraadkast(ctx, lengte, afstand, kant, 1, 1, stijl);
    slagschaduw(ctx, lengte, afstand, kant);
    ctx.rotate(Math.PI / 2);
  }
  ctx.restore();
}

function hoekstrip(ctx, x, y, richting, d, kant) {
  ctx.fillStyle = '#1a1014';
  ctx.fillRect(x - richting, y, 1, 1);
  const licht = kant < 2;
  const metalen = ['#1a1014', licht ? '#3b7a8c' : '#1f3a4d', '#1f3a4d', '#1f3a4d', '#1a1014'];
  for (const [i, kleur] of metalen.entries()) {
    ctx.fillStyle = i === 2 && (d === 9 || d === 24) ? '#e0bd86' : kleur;
    ctx.fillRect(x + i * richting, y, 1, 1);
  }
}

// Kleine restjes liggen op vaste plekken. Zo krijgt iedere proefkamer
// haar eigen vloer zonder een getal uit de spelwillekeur te gebruiken.
export function tekenRestjes(ctx, restjes = []) {
  ctx.save();
  ctx.globalAlpha = 0.48;
  for (const [naam, x, y] of restjes) {
    const beeld = plaatje(naam);
    if (beeld) ctx.drawImage(beeld, vloer.x + x, vloer.y + y);
  }
  ctx.restore();
}

// Getrapte schaduwen aan de plint, iets langer aan de achterwand.
// De hele achtergrond wordt één keer opgebouwd, met een rustig midden.
function slagschaduw(ctx, lengte, afstand, kant) {
  const diepte = [20, 9, 8, 15][kant];
  for (let d = 0; d < diepte; d++) {
    const donker = Math.ceil(10 * (1 - d / diepte) ** 2);
    ctx.fillStyle = 'rgba(26,16,20,' + donker * 0.05 + ')';
    ctx.fillRect(-lengte / 2, -afstand / 2 + d, lengte, 1);
  }
}

// Neem per plank een andere uitsnede van de tegel. Naden verspringen
// per rij, altijd op dezelfde plaats, onafhankelijk van het spelverloop.
function hout(ctx, plank, vloeroppervlak = vloer) {
  const stroken = [[0, 10], [11, 10], [22, 9]];
  ctx.save();
  ctx.beginPath();
  ctx.rect(vloer.x, vloer.y, vloeroppervlak.breedte, vloeroppervlak.hoogte);
  ctx.clip();
  ctx.fillStyle = '#3b2327';
  ctx.fillRect(vloer.x, vloer.y, vloeroppervlak.breedte, vloeroppervlak.hoogte);
  ctx.fillStyle = '#5e3a2c';
  let y = vloer.y;
  for (let rij = 0; y < vloer.y + vloeroppervlak.hoogte; rij++) {
    const hoogte = stroken[rij % 3][1];
    let x = vloer.x - (rij * 53 % 89);
    for (let i = 0; x < vloer.x + vloeroppervlak.breedte; i++) {
      const variant = (rij * 7 + i * 5 + Math.floor(rij * i / 3)) % 6;
      const [bron, h] = stroken[variant % 3];
      const lengte = 76 + variant * 9;
      ctx.save();
      ctx.fillRect(x, y, lengte, hoogte);
      ctx.fillStyle = '#b98a581a';
      ctx.fillRect(x + 1, y, lengte - 2, 1);
      ctx.fillStyle = '#1a10141c';
      ctx.fillRect(x, y + hoogte - 1, lengte, 1);
      ctx.fillStyle = '#1a1014';
      ctx.globalAlpha = (variant % 3) * 0.036;
      ctx.fillRect(x, y, lengte, hoogte);
      ctx.translate(x + (variant < 3 ? 0 : lengte), y);
      if (variant >= 3) ctx.scale(-1, 1);
      ctx.globalAlpha = 0.48;
      ctx.drawImage(plank, 0, bron, tegel, h, 0, 0, lengte, hoogte);
      ctx.restore();
      x += lengte + 1;
    }
    y += hoogte + 1;
  }
  ctx.restore();
}

// De zolder heeft lichtere, dwars gelegde planken met stalen bevestigingen.
// Eén doorlopend patroon voor alle vakken, ook rond de hoek van een L.
function zolder(ctx, plank, gebied) {
  const boven = gebied.delen.filter(d => d.boven);
  if (!boven.length) return;
  ctx.save();
  vloerPad(ctx, { delen: boven });
  if (plank) {
    ctx.save();
    ctx.translate(vloer.x + gebied.breedte + vloer.y, vloer.y - vloer.x);
    ctx.rotate(Math.PI / 2);
    hout(ctx, plank, { breedte: gebied.hoogte, hoogte: gebied.breedte });
    ctx.restore();
  }
  ctx.fillStyle = '#e0bd8636';
  ctx.fillRect(vloer.x, vloer.y, gebied.breedte, gebied.hoogte);
  for (let y = vloer.y + 32; y < vloer.y + gebied.hoogte; y += 84) {
    for (let x = vloer.x + 5; x < vloer.x + gebied.breedte; x += 32) {
      ctx.fillStyle = '#3b23278f';
      ctx.fillRect(x, y, 2, 3);
      ctx.fillStyle = '#f6e6c07a';
      ctx.fillRect(x, y, 1, 1);
    }
  }
  ctx.restore();
}

export function vloerPad(ctx, gebied, rand = 0) {
  ctx.beginPath();
  for (const { x, y, breedte = vloer.breedte, hoogte = vloer.hoogte } of gebied?.delen ?? [vloer]) {
    ctx.rect(x - rand, y - rand, breedte + 2 * rand, hoogte + 2 * rand);
  }
  ctx.clip();
}

function buitenwand(ctx, binnen, { x, y, lengte, kant }) {
  // Bij een binnenhoek wordt de bovenrand korter, bij een buitenhoek
  // langer. Langs twee opeenvolgende vakken blijft de wand recht.
  const dx = [1, 0, -1, 0][kant], dy = [0, 1, 0, -1][kant];
  function hoek(zijde) {
    const langs = zijde * (lengte / 2 + 1);
    const punt = d => ({ x: x + dx * langs + dy * d, y: y + dy * langs - dx * d });
    if (binnen(punt(1))) return -1;
    return binnen(punt(-1)) ? 0 : 1;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(kant * Math.PI / 2);
  slagschaduw(ctx, lengte, 0, kant);
  voorraadkast(ctx, lengte, 0, kant, hoek(-1), hoek(1));
  ctx.restore();
}

export function maakAchtergrond(gebied) {
  const vel = document.createElement('canvas');
  vel.width = scherm.breedte + (gebied ?? vloer).breedte - vloer.breedte;
  vel.height = scherm.hoogte + (gebied ?? vloer).hoogte - vloer.hoogte;
  const ctx = vel.getContext('2d');
  ctx.fillStyle = '#191420';
  ctx.fillRect(0, 0, vel.width, vel.height);
  const plank = plaatje('vloer');
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  vloerPad(ctx, gebied);
  if (plank) hout(ctx, plank, gebied);
  else for (let i = 0; i < (gebied ?? kamer).kolommen; i++) {
    for (let j = 0; j < (gebied ?? kamer).rijen; j++) {
      const x = vloer.x + i * tegel;
      const y = vloer.y + j * tegel;
      ctx.fillStyle = (i + j) % 2 ? '#42384c' : '#3c3346';
      ctx.fillRect(x + 1, y + 1, tegel - 1, tegel - 1);
      ctx.fillStyle = '#ffffff0d';
      ctx.fillRect(x + 1, y + 1, tegel - 1, 1);
      ctx.fillRect(x + 1, y + 2, 1, tegel - 2);
    }
  }
  ctx.restore();
  if (gebied) {
    zolder(ctx, plank, gebied);
    for (const wand of rechteWanden(gebied.wanden)) buitenwand(ctx, punt => deelOp(gebied, punt), wand);
    for (const deel of gebied.delen) {
      ctx.save();
      ctx.translate(deel.dx, deel.dy);
      tekenRestjes(ctx, deel.ruimte.restjes);
      ctx.restore();
    }
    return vel;
  }
  vierWanden(ctx, vloer);
  return vel;
}

// Eén vlak houten plankendek. Gebruik voor alle binnen- en buitenhoeken
// dezelfde tegelprojectie en metalen hoekstrips als in de gewone kamers.
export function gangstrook(delen) {
  const vel = document.createElement('canvas');
  vel.width = delen.at(-1).eind;
  vel.height = 360;
  const c = vel.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.save();
  c.beginPath();
  for (const d of delen) c.rect(d.x, d.boven, d.eind - d.x, d.onder - d.boven);
  c.clip();
  c.translate(-vloer.x, -vloer.y);
  hout(c, plaatje('vloer'), { breedte: vel.width, hoogte: vel.height });
  c.restore();
  const binnen = p => delen.some(d => p.x >= d.x && p.x < d.eind && p.y >= d.boven && p.y < d.onder);
  for (const [i, d] of delen.entries()) {
    const vorige = delen[i - 1];
    for (const [as, kant] of [['boven', 0], ['onder', 2]]) {
      const x = d.x, y = d[as], lengte = d.eind - x;
      buitenwand(c, binnen, { x: x + lengte / 2, y, lengte, kant });
      if (!vorige || vorige[as] === y) continue;
      const verschil = y - vorige[as];
      buitenwand(c, binnen, { x, y: y - verschil / 2, lengte: Math.abs(verschil),
        kant: (verschil > 0) === (kant === 0) ? 1 : 3 });
    }
  }
  return vel;
}
