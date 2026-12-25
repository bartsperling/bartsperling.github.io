import ontwerp from '../data/pixelart.json' with { type: 'json' };
import { held, animatie } from '../data/instellingen.js';

const [breed, hoog] = ontwerp.plaatjes.frietchinees.maat;

// Eén richting voor de hand en het schot. Vanaf vooraanzicht via rechts naar de rug.
export function richtingVan({ x, y }) {
  return (Math.round(Math.atan2(x, y) / (Math.PI / 4)) + 8) % 8;
}

// De tuit is per beeld gemeten. Twee pixels verder komt de saus vrij.
export function tuitVan(pose, speler, richting = speler.blik) {
  const [tx, ty] = ontwerp.tuit[pose.naam][pose.beeld];
  return {
    x: Math.round(speler.x) + tx - breed / 2 + Math.round(2 * richting.x),
    y: Math.round(speler.y) + held.straal + ty - hoog + Math.round(2 * richting.y),
  };
}

export function spuitstand(richting, tijd) {
  const hoek = richtingVan(richting);
  return { hoek, naam: ontwerp.richtingen[hoek][1], beeld: animatie.schot[tijd] ?? 0, richting };
}
