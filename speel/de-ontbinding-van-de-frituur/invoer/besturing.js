import { lopen } from '../data/instellingen.js';
import { tekst } from '../data/teksten.js';

const pijlen = new Map([
  ['ARROWDOWN', { x: 0, y: 1 }],
  ['ARROWRIGHT', { x: 1, y: 0 }],
  ['ARROWLEFT', { x: -1, y: 0 }],
  ['ARROWUP', { x: 0, y: -1 }],
]);
const knoppen = [...pijlen.values()]; // A, B, X, Y

export function koppelToetsen(actie) {
  const ingedrukt = new Set();
  window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const toets = event.key.toUpperCase();
    if (pijlen.has(toets)) event.preventDefault();
    if (event.repeat) return;
    if (tekst.toetsen.includes(toets) || pijlen.has(toets) || toets === 'R') ingedrukt.add(toets);
    actie(toets, pijlen.get(toets), ingedrukt);
  });
  window.addEventListener('keyup', event => ingedrukt.delete(event.key.toUpperCase()));
  window.addEventListener('blur', () => ingedrukt.clear());
  return ingedrukt;
}

function achtRichtingen(x, y) {
  const sector = Math.PI / 4;
  const hoek = Math.round(Math.atan2(y, x) / sector) * sector;
  return { x: Math.round(Math.cos(hoek)) || 0, y: Math.round(Math.sin(hoek)) || 0 };
}

function combineer(richtingen, schuin) {
  if (!schuin || richtingen.length < 2) return richtingen.at(-1) ?? null;
  const x = richtingen.reduce((som, r) => som + r.x, 0);
  const y = richtingen.reduce((som, r) => som + r.y, 0);
  const lengte = Math.hypot(x, y);
  return lengte ? { x: x / lengte, y: y / lengte } : richtingen.at(-1);
}

export function leesSchietrichting(toetsen, controllers, wachtOpA = false, schuin = false) {
  const pijltjes = [];
  for (const toets of toetsen) {
    if (pijlen.has(toets)) pijltjes.push(pijlen.get(toets));
  }
  if (pijltjes.length) return combineer(pijltjes, schuin);
  for (const pad of controllers) {
    if (!pad?.connected) continue;
    const vast = knoppen.filter((_, i) => (i || !wachtOpA) && pad.buttons[i]?.pressed);
    if (vast.length) return combineer(vast.reverse(), schuin);
    const [, , x = 0, y = 0] = pad.axes;
    if (Math.hypot(x, y) < lopen.dodeZone) continue;
    if (schuin) {
      const richting = achtRichtingen(x, y);
      const lengte = Math.hypot(richting.x, richting.y);
      return { x: richting.x / lengte, y: richting.y / lengte };
    }
    return Math.abs(x) >= Math.abs(y) ? { x: Math.sign(x), y: 0 } : { x: 0, y: Math.sign(y) };
  }
  return null;
}

export function leesRichting(toetsen, controllers) {
  const x = Number(toetsen.has('D')) - Number(toetsen.has('A'));
  const y = Number(toetsen.has('S')) - Number(toetsen.has('W'));
  if (x || y) return { x, y };

  for (const pad of controllers) {
    if (!pad || !pad.connected) continue;
    const knop = i => pad.buttons[i]?.pressed ? 1 : 0;
    const dx = knop(15) - knop(14);
    const dy = knop(13) - knop(12);
    if (dx || dy) return { x: dx, y: dy };

    const [linksRechts = 0, bovenOnder = 0] = pad.axes;
    if (Math.hypot(linksRechts, bovenOnder) < lopen.dodeZone) continue;
    return achtRichtingen(linksRechts, bovenOnder);
  }
  return { x: 0, y: 0 };
}
