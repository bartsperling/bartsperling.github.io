import { bitterbal } from '../data/economie.js';
import { tegel } from '../data/instellingen.js';
import { betaal, meld } from './economie.js';
import { verwijderMeubels } from './obstakels.js';
import { explosie } from './vijanden.js';
import { rolBom, schokgolf } from './kaatsen.js';

export function legBitterbal(run) {
  const { spel } = run;
  const { speler } = spel;
  if (run.overgang || spel.ontsluiten || spel.snackkaart || spel.hondenkaart || !speler.harten || speler.rol) return;
  if (!betaal(speler, 'bitterballen')) {
    spel.geluiden.push('dicht');
    return meld(spel, 'GEEN BITTERBALLEN');
  }
  spel.geluiden.push('leggen');
  spel.bommen.push({ x: speler.x, y: speler.y, tijd: 0, straal: bitterbal.bal, vx: 0, vy: 0 });
  run.bord = 0;
}

function breekStenen(spel, knal) {
  const weg = new Set();
  const blokken = spel.inrichting ?? spel.obstakels;
  for (const steen of blokken) {
    if (!steen.breekbaar || Math.hypot(steen.x - knal.x, steen.y - knal.y) > knal.straal) continue;
    weg.add(steen);
    const dx = steen.x - knal.x, dy = steen.y - knal.y;
    const zijwaarts = Math.abs(dx) >= Math.abs(dy);
    const x = steen.x + (zijwaarts ? Math.sign(dx) * tegel : 0);
    const y = steen.y + (zijwaarts ? 0 : Math.sign(dy) * tegel);
    const kuil = blokken.find(o => o.naam === 'Kuil' && o.x === x && o.y === y);
    if (kuil) weg.add(kuil);
  }
  verwijderMeubels(spel, weg);
}

export function bommenStap(spel, acties) {
  spel.bommen = spel.bommen.filter(b => {
    rolBom(b, spel.obstakels);
    if (b.tijd++ % bitterbal.sisTussen === 0) acties.push({ soort: 'sissen' });
    if (b.tijd < bitterbal.duur) return true;
    const knal = { soort: 'knal', x: b.x, y: b.y, straal: bitterbal.straal, ragout: true };
    explosie(knal, spel.speler, spel.vijanden, acties, 'Loeihete bitterbal', bitterbal.eigenSchade, bitterbal.schade);
    breekStenen(spel, knal);
    return false;
  });
  for (const actie of acties) {
    if (actie.soort === 'knal' || actie.soort === 'steek') schokgolf(spel, actie, 'knal');
  }
}
