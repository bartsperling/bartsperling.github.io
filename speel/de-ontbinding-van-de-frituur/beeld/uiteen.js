import { brokstukken, olie, treffer } from '../data/instellingen.js';
import { tekenVijand, vormVijand } from './figuren.js';
import { knipOnderdelen, laatsteBeeld } from './onderdelen.js';
import { landing } from './spatten.js';
import { tuning } from '../data/itemregels.js';

// Eén kleurmonster per gevuld vakje van het laatste spelbeeld. Kies een
// echte pixel uit het vak. Zo komt groen uit het loof en oranje uit de punt.
// Sla de donkere buitenlijn over, anders overheerst die bij smalle figuren.
export function kleurmonsters({ pixels, breedte, marge }, { b, h }, toeval) {
  const vakken = new Map();
  const stap = treffer.popVak;
  const kolommen = Math.ceil(breedte / stap);
  for (let i = 0; i < pixels.length; i += 4) {
    if (!pixels[i + 3] || Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) < 45) continue;
    const x = i / 4 % breedte, y = Math.floor(i / 4 / breedte);
    const vak = Math.floor(x / stap) + kolommen * Math.floor(y / stap);
    const aantal = (vakken.get(vak)?.aantal ?? 0) + 1;
    if (aantal === 1 || toeval() * aantal < 1) {
      vakken.set(vak, {
        x: x - marge - b / 2, y: y - marge - h / 2,
        kleur: 'rgb(' + pixels[i] + ',' + pixels[i + 1] + ',' + pixels[i + 2] + ')', aantal,
      });
    } else vakken.get(vak).aantal = aantal;
  }
  return [...vakken.values()];
}

export function maakPop(v, toeval = Math.random) {
  const vorm = vormVijand(v);
  const { b, h, boven } = vorm;
  const x = Math.round(v.x), y = Math.round(v.y) + boven + h / 2;
  const afdruk = laatsteBeeld(v, vorm);
  const monsters = afdruk ? kleurmonsters(afdruk, vorm, toeval) : [];
  const aantal = monsters.length || treffer.popSpatten;
  const stippen = [];
  for (let i = 0; i < aantal; i++) {
    const m = monsters[i];
    const hoek = m ? Math.atan2(m.y, m.x) + (toeval() - 0.5) * 1.5 : (i + toeval()) * Math.PI * 2 / aantal;
    const r = (m ? treffer.popWorp : treffer.popStraal) * (0.55 + toeval() * 0.65) * (v.roosje ? 0.6 : 1);
    stippen.push({
      x: x + (m?.x ?? 0), y: y + (m?.y ?? 0),
      dx: r * (Math.cos(hoek) + v.duwX * 0.23), dy: r * (Math.sin(hoek) + v.duwY * 0.23),
      maat: m ? Math.min(4, 1 + Math.ceil(Math.sqrt(m.aantal) / 2)) : 3 + i % 3,
      kleur: m?.kleur ?? v.spel.kleuren[i % 2],
      boog: toeval() * treffer.popBoog, duur: treffer.popDuur - Math.floor(toeval() * 6),
    });
  }
  return { x, y, stippen, blok: !monsters.length };
}

export function tekenPop(ctx, pop, tijd) {
  for (const stip of pop.stippen) {
    if (tijd >= stip.duur) continue;
    const t = tijd / stip.duur;
    const weg = 1 - (1 - t) ** 2;
    const maat = Math.ceil(stip.maat * (1 - t));
    const x = stip.x + weg * stip.dx;
    const y = stip.y + weg * stip.dy - 4 * stip.boog * t * (1 - t) + 6 * t * t;
    ctx.fillStyle = pop.blok && tijd < treffer.wit ? '#fff' : stip.kleur;
    ctx.fillRect(Math.round(x - maat / 2), Math.round(y - maat / 2), maat, maat);
  }
}

// De grotere knal slingert herkenbare onderdelen verder weg.
// De brokken vertrekken vanuit hun eigen stukje van het blok. De druk
// van de knal geeft de hele wolk een extra zet van de bron af.
export function maakBrokken({ vijand, gebied, versnipperd, spatel, sambal }, toeval = Math.random) {
  const { x, y, duwX, duwY, spel, roosje } = vijand;
  const wacht = spatel ? tuning.spatel.terugslag : sambal ? tuning.straal.terugslag : 0;
  const terug = wacht ? treffer.terugduw : 0;
  const vorm = vormVijand(vijand);
  const { b, h, boven } = vorm;
  const brokken = [];
  const schaal = roosje ? 0.6 : 1;
  function werp(hoek, stuk) {
    const afstand = brokstukken.worp * schaal * (0.35 + toeval() * 0.65);
    const dx = (Math.cos(hoek) + duwX * brokstukken.duw) * afstand;
    const dy = (Math.sin(hoek) + duwY * brokstukken.duw) * afstand;
    const eind = landing(x, y, dx + terug * duwX, dy + terug * duwY, 7 + toeval() * 6, gebied);
    const stuiter = stuk && !eind.muur ? brokstukken.stuiter : 0;
    const vlucht = (brokstukken.vlucht - stuiter) * (stuk ? 1 : 0.6);
    const val = Math.max(3, Math.round(vlucht * (0.60 + 0.40 * toeval()) * eind.deel));
    brokken.push({
      ...eind, stuk, val, stuiter, duur: val + stuiter, boog: (val / 5) ** 2,
      draai: (toeval() < 0.5 ? -1 : 1) * (1 + Math.floor(toeval() * 4)),
      startX: Math.round(x + terug * duwX) + (stuk ? stuk.x - Math.floor(b / 2) : 0),
      startY: Math.round(y + terug * duwY) + boven + (stuk ? stuk.y : Math.floor(h / 2)),
      maat: stuk ? Math.ceil(stuk.b * 0.55) : 1 + Math.floor(toeval() * 3),
    });
  }
  for (let i = 0; i < Math.round(brokstukken.spetters * schaal); i++) {
    werp(toeval() * 2 * Math.PI, null);
  }
  const delen = knipOnderdelen(vijand, vorm);
  for (const stuk of delen) {
    const hoek = Math.atan2(stuk.y + stuk.h / 2 - h / 2, stuk.x + stuk.b / 2 - b / 2);
    werp(hoek + (toeval() - 0.5) * 0.5, stuk);
  }
  // Zonder plaatje valt het blok inclusief de letter uiteen.
  const n = delen.length ? 0 : Math.round(brokstukken.delenPerKant * schaal);
  for (let rij = 0; rij < n; rij++) {
    const y = Math.round(h * rij / n);
    let links = 0;
    for (let kolom = 0; kolom < n; kolom++) {
      const rechts = kolom === n - 1 ? b : Math.round(b * (kolom + 0.8 + toeval() * 0.4) / n);
      const hoek = Math.atan2(rij + 0.5 - n / 2, kolom + 0.5 - n / 2);
      werp(hoek + (toeval() - 0.5) * 0.65, {
        x: links, y, b: rechts - links, h: Math.round(h * (rij + 1) / n) - y,
      });
      links = rechts;
    }
  }
  return { brokken, vorm, vijand, kleuren: spel.kleuren, versnipperd, wacht, sambal };
}

function knipvel(vlek) {
  const vel = document.createElement('canvas');
  const { b, h, boven } = vlek.vorm;
  vel.width = b;
  vel.height = h;
  const ctx = vel.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.translate(b / 2, -boven);
  tekenVijand(ctx, { ...vlek.vijand, flits: 0 });
  return vel;
}

export function tekenBrokken(ctx, vlek, tijd) {
  // De vijand is al verslagen. Toon nog één korte, ongevaarlijke
  // raakreactie, zonder hem langer te laten botsen of aanvallen.
  if (tijd < vlek.wacht) {
    const v = vlek.vijand;
    const t = tijd / vlek.wacht;
    const zet = treffer.terugduw * (1 - (1 - t) ** 2);
    ctx.save();
    ctx.translate(Math.round(v.x + v.duwX * zet), Math.round(v.y + v.duwY * zet - 5 * Math.sin(t * Math.PI)));
    ctx.rotate(v.duwX * 0.26 * Math.sin(t * Math.PI));
    const pose = v.pose && { ...v.pose, raak: tijd, druk: treffer.indrukken[tijd] };
    tekenVijand(ctx, { ...v, pose, flits: tijd < treffer.wit ? 1 : 0 });
    ctx.restore();
    return;
  }
  tijd -= vlek.wacht ?? 0;
  const [kleur, licht, donker] = vlek.kleuren;
  for (const d of vlek.brokken) {
    if (tijd >= d.duur) continue;
    const t = tijd / d.duur;
    const weg = t * (2 - t);
    const val = tijd / d.val;
    const sprong = tijd <= d.val ? d.boog * 4 * val * (1 - val)
      : Math.sin(Math.PI * (tijd - d.val) / d.stuiter) * d.stuiter;
    const stuk = d.stuk;
    const x = Math.round(d.startX + weg * (d.x - d.startX - (stuk ? stuk.b / 2 : 0)));
    const y = Math.round(d.startY + weg * (d.y - d.startY - (stuk ? stuk.h / 2 : 0)) - sprong);
    if (!stuk) {
      const r = d.maat;
      ctx.fillStyle = kleur;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.fillStyle = licht;
      ctx.fillRect(x - r, y - r, r, r);
      continue;
    }
    if (stuk.beeld) {
      const schaal = 1 - (vlek.versnipperd ? 0.28 : 0.54) * t;
      const breedte = Math.round(stuk.b * schaal), hoogte = Math.round(stuk.h * schaal);
      ctx.save();
      ctx.translate(x + stuk.b / 2, y + stuk.h / 2);
      ctx.rotate(t * d.draai * Math.PI / 2);
      ctx.drawImage(stuk.beeld, -breedte / 2, -hoogte / 2, breedte, hoogte);
      ctx.restore();
      continue;
    }
    vlek.vel ??= knipvel(vlek);
    // Kwartslagen houden de randen scherp. De platte kant flitst bij het tuimelen.
    ctx.save();
    const w = Math.ceil(stuk.b * (1 - 0.35 * t));
    const h = Math.ceil(stuk.h * (1 - 0.4 * Math.abs(Math.sin(t * d.draai * Math.PI))));
    ctx.translate(x + Math.floor(stuk.b / 2), y + Math.floor(stuk.h / 2));
    ctx.rotate(Math.round(t * d.draai) * Math.PI / 2);
    const links = -Math.floor(w / 2), boven = -Math.floor(h / 2);
    if (tijd) {
      ctx.fillStyle = donker;
      ctx.fillRect(links - 1, boven - 1, w + 2, h + 2);
    }
    ctx.drawImage(vlek.vel, stuk.x, stuk.y, stuk.b, stuk.h, links, boven, w, h);
    if (tijd) {
      ctx.fillStyle = licht;
      ctx.fillRect(links, boven, Math.ceil(w / 2), 1);
    }
    ctx.restore();
  }
}

// Sap en losse stukjes drogen op met de ketchup. Gebruik voor de schoen
// en de tekening dezelfde eindpositie, inclusief het laatste stuitertje.
function vormRest(d, tijd) {
  const r = d.maat;
  const h = Math.ceil(r * (0.36 + 0.1 * Math.abs(d.draai)));
  const kant = Math.sign(d.draai);
  const spreiding = Math.min(1, (tijd - d.duur + 1) / brokstukken.stuiter);
  const dx = Math.round(kant * r * spreiding);
  const dy = Math.round((d.draai % 3 - kant) * spreiding * 2);
  return { h, kant, dx, dy };
}

export function inResten(vlek, tijd, voet) {
  tijd -= vlek.wacht ?? 0;
  return vlek.brokken.some(d => {
    if (d.muur || tijd < d.duur) return false;
    const x = voet.x - d.x, y = voet.y - d.y;
    if (Math.abs(x) > 2 * d.maat + 2) return false;
    const { h, kant, dx, dy } = vormRest(d, tijd);
    return (Math.abs(x) <= d.maat + 1 && Math.abs(y) <= h + 1)
      || (Math.abs(x - kant) <= h + 1 && Math.abs(y - 1) <= h + 1)
      || (d.stuk && Math.abs(x - dx) <= h + 1 && y >= dy - 2 && y <= dy + h + 1)
      || (d.stuk && Math.abs(x - 2 * dx - 1) <= 2 && Math.abs(y - 2 * dy) <= 2);
  });
}

export function tekenResten(ctx, vlek, muur, tijd) {
  tijd -= vlek.wacht ?? 0;
  const [kleur, licht, donker] = vlek.kleuren;
  const glans = Math.min(1, 2 * (1 - tijd / olie.dofNa));
  ctx.save();
  for (const d of vlek.brokken) {
    if (d.muur !== muur || tijd < d.duur) continue;
    const { x, y, maat: r } = d;
    const { h, kant, dx, dy } = vormRest(d, tijd);
    ctx.fillStyle = donker;
    ctx.fillRect(x - r, y - h + 1, 2 * r, h * 2);
    ctx.fillRect(x - h + kant, y - h, 2 * h, h * 2 + 2);
    if (d.stuk) {
      ctx.fillRect(x + dx - h, y + dy, 2 * h, h + 1);
      ctx.fillRect(x + 2 * dx, y + 2 * dy, 2, 2);
    }
    ctx.globalAlpha = 0.36 + glans * 0.64;
    ctx.fillStyle = kleur;
    ctx.fillRect(x - r, y - h, r * 2, h * 2 - 1);
    if (d.stuk) {
      ctx.fillRect(x + dx - h, y + dy - 1, 2 * h, h);
      ctx.fillRect(x - h + kant, y - h - 1, h * 2, h + 1);
      ctx.fillRect(x + 2 * dx, y + 2 * dy - 1, 2, 2);
      ctx.fillStyle = licht;
      ctx.fillRect(x - h + kant, y - h - 1, h, 1);
    }
    ctx.globalAlpha = 1;
  }
  // Laat op het sap de echte snijvlakken en het loof liggen. Gebruik
  // hetzelfde stukje, dezelfde kwartslag en landingsplek als in de vlucht.
  if (!muur && vlek.versnipperd) for (const d of vlek.brokken) {
    if (d.muur || tijd < d.duur || !d.stuk?.beeld) continue;
    const b = Math.round(d.stuk.b * 0.72), h = Math.round(d.stuk.h * 0.72);
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.scale(1, 0.78);
    ctx.rotate(d.draai * Math.PI / 2);
    ctx.globalAlpha = 0.68 + glans * 0.24;
    ctx.drawImage(d.stuk.beeld, -Math.floor(b / 2), -Math.floor(h / 2), b, h);
    ctx.restore();
  }
  ctx.restore();
}
