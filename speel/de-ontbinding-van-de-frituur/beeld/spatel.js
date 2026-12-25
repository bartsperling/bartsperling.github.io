import ontwerp from '../data/pixelart.json' with { type: 'json' };
import { tuning } from '../data/itemregels.js';
import { sprite, plaatje, flitsbeeld } from './plaatjes.js';

// Greep en uitsparing van de fles op de eerste richtpose, vanaf vooraanzicht
// met de klok mee via rechts. De benen blijven hun eigen loopstrook volgen.
const handen = [
  [15, 29, [[15, 22, 6, 13], [22, 25, 4, 10]]],
  [30, 29, [[28, 23, 6, 11], [33, 25, 7, 11]]],
  [34, 26, [[31, 21, 10, 4], [34, 19, 13, 8]]],
  [38, 23, [[35, 12, 12, 10]]],
  [40, 23, [[35, 13, 8, 11]]],
  [13, 17, [[8, 9, 6, 8]]],
  [15, 25, [[4, 20, 12, 7]]],
  [11, 28, [[5, 23, 10, 12], [10, 21, 7, 6]]],
];
const zonderFles = new WeakMap();

function bovenlijf(strook, hoek) {
  if (zonderFles.has(strook)) return zonderFles.get(strook);
  const leeg = document.createElement('canvas');
  leeg.width = leeg.height = 48;
  const ctx = leeg.getContext('2d');
  ctx.drawImage(strook, 0, 0);
  const [gat, stof] = handen[hoek][2];
  ctx.clearRect(...gat);
  // Voor het schort ligt de fles bovenop stof. Neem een strookje
  // van hetzelfde schort om de ruimte achter de vingers te vullen.
  if (!hoek) {
    ctx.drawImage(strook, ...stof, 15, 24, 4, 10);
    ctx.drawImage(strook, 19, 35, 6, 6, 15, 35, 6, 6);
  } else if (stof) ctx.clearRect(...stof);
  zonderFles.set(strook, leeg);
  return leeg;
}

export function tekenMetSpatel(ctx, pose, speler, deel) {
  const hoek = pose.hoek ?? 0;
  const naam = ontwerp.richtingen[hoek][1];
  const strook = plaatje('frietchinees-' + naam);
  const vuist = plaatje('frietchinees-knijp-omlaag');
  if (!strook || !vuist) return false;
  const lijf = bovenlijf(strook, hoek);
  const benen = pose.benen ?? (ontwerp.richtingen.some(([loop]) => loop === pose.naam) ? pose : null);
  const stap = benen && plaatje('frietchinees-' + benen.naam);
  const [x, y] = handen[hoek];
  const kant = hoek > 4 || hoek === 0 ? -1 : 1;
  const richting = (2 - hoek) * Math.PI / 4;
  const zwaai = speler.zwaai;
  const tijd = zwaai?.tijd ?? 0;
  const t = tijd / (tuning.spatel.duur - 1);
  const strek = Math.sin(Math.PI * Math.min(1, t * 1.65));
  const dein = stap ? Math.round(Math.sin(benen.beeld * 4 * Math.PI / 10)) : -(pose.adem ?? 0);
  const rust = hoek === 0 ? -0.46 : kant * 0.55;
  const extra = speler.vlaggen?.has('sambal') ? tuning.spatel.sambalExtra : 0;
  const { draai, lengte } = zwaai ? slagStand(tijd, richting, kant, rust, extra) : { draai: rust, lengte: 35 };
  const bron = vel => pose.flits ? flitsbeeld(vel) : vel;
  if (stap) deel(ctx, bron(stap), benen.beeld, ontwerp.stroken[benen.naam].spiegel, 36, 48);
  else deel(ctx, bron(lijf), 0, false, 36, 48);
  ctx.save();
  ctx.translate(Math.round(2 * strek * Math.cos(richting)), dein);
  if (zwaai) ctx.rotate(0.06 * kant * strek);
  deel(ctx, bron(lijf), 0, false, 0, 37);
  ctx.translate(x - 24, y - 48);
  ctx.save();
  if (zwaai) vuurspoor(ctx, tijd, richting, kant, rust, extra, zwaai.breed, pose.rustig);
  ctx.rotate(draai);
  sprite(ctx, 'sauslaagjes', 12, 0, 6, lengte);
  sprite(ctx, 'spatelvuur', 8 + Math.floor((pose.hitte ?? 0) / 4) % 4, 0,
    13 - lengte, zwaai ? 23 : 15);
  ctx.restore();
  // Gebruik de vingers van de hand waarmee hij normaal het flesje vasthoudt.
  if (kant > 0) ctx.scale(-1, 1);
  ctx.drawImage(bron(vuist), 11, 24, 7, 9, -4, -4, 7, 9);
  ctx.restore();
  return true;
}

// De baan wordt in de hand getekend, met hetzelfde draaipunt en dezelfde
// klok als het blad. Alleen posities vóór de huidige stand geven een spoor.
export function slagStand(tijd, richting, kant, rust, extra = 0) {
  const haal = Math.min(1, tijd / tuning.spatel.actiefTot);
  const einde = tuning.spatel.duur - 1;
  const terug = Math.max(0, (tijd - 10) / (einde - 10));
  const druk = (1 - Math.cos(Math.PI * haal)) * 0.5;
  const hoek = richting + Math.PI / 2 + kant * (druk * 2.64 - 1.32);
  const verschil = Math.atan2(Math.sin(rust - hoek), Math.cos(rust - hoek));
  const draai = hoek + verschil * terug ** 2 * (3 - 2 * terug);
  const uit = Math.min(1, (tijd + 1) / 4) * (1 - terug ** 2);
  return { draai, lengte: 35 + Math.round((23 + extra) * uit) };
}

function vuurspoor(ctx, tijd, richting, kant, rust, extra, breed, rustig) {
  if (tijd <= 0 || tijd >= 12) return;
  const einde = Math.min(tijd, 9);
  const begin = Math.max(0, tijd - (rustig ? 3 : 7));
  const sterkte = Math.min(1, tijd / 3, (12 - tijd) / 4);
  const rand = [];
  for (let i = 0; i <= 24; i++) {
    const t = begin + i / 24 * (einde - begin);
    const { draai, lengte } = slagStand(t, richting, kant, rust, extra);
    rand.push([Math.sin(draai), -Math.cos(draai), lengte * 0.67 - 6]);
  }
  function veeg(kleur, dikte, afstand, van, tot) {
    ctx.beginPath();
    for (const kant of [1, -1]) {
      for (let i = van; i <= tot; i++) {
        const j = kant === 1 ? i : tot + van - i;
        const f = (j - van) / (tot - van);
        const [x, y, straal] = rand[j];
        const punt = Math.sin(f * 2.08) * (1 - 0.64 * f ** 9);
        const r = straal + afstand + kant * dikte * punt * sterkte;
        ctx.lineTo(x * r, y * r);
      }
    }
    ctx.fillStyle = kleur;
    ctx.fill();
  }
  ctx.save();
  ctx.globalAlpha *= sterkte;
  veeg('#57191e', 6.7, 0, 0, 24);
  veeg('#e8361c', 5.2, 0.5, 1, 24);
  veeg('#ff981d', 3.9, 1.3, 3, 24);
  veeg('#fff0ad', 1.8, 2.7, 6, 24);
  veeg('#ffc43a', 1, -7, 4, 20);
  veeg('#ffefb0', 0.8, 8, 7, 21);
  if (breed) {
    veeg('#ff7031', 1.7, -11, 6, 19);
    veeg('#ffd23f', 1.3, 11, 2, 19);
  }
  ctx.restore();
}
