import { ketchup, olie } from '../data/instellingen.js';
import { muurkanten } from './kamer.js';
import { landing } from './spatten.js';
import { inResten } from './uiteen.js';
import { inVeeg } from './vlekken.js';

export function maakKnal({ x, y, straal, gebied, ragout }, toeval = Math.random) {
  const deeltjes = [];
  function verspreid(soort, aantal, klein, groot, vlucht) {
    const draai = toeval() * Math.PI * 2;
    for (let i = 0; i < aantal; i++) {
      const hoek = draai + (i + toeval()) * Math.PI * 2 / aantal;
      const afstand = straal * (0.45 + toeval() * (ketchup.worp - 0.45));
      const eind = landing(x, y, Math.cos(hoek) * afstand, Math.sin(hoek) * afstand, 8 + toeval() * 6, gebied);
      const duur = Math.ceil(ketchup.vlucht * vlucht * (0.6 + 0.4 * toeval()));
      deeltjes.push({
        ...eind, soort, hoek, maat: klein + Math.floor(toeval() * (groot - klein + 1)),
        duur: Math.max(3, Math.round(duur * eind.deel)),
        boog: (duur / 5) ** 2 * eind.deel ** 2,
        draai: (toeval() < 0.5 ? -1 : 1) * (4 + toeval() * 6),
      });
    }
  }
  verspreid('sap', ketchup.druppels, 1, 4, 0.55);
  verspreid('stuk', ketchup.stukken, 4, 7, 1);
  verspreid('pit', ketchup.pitjes, 1, 2, 0.85);
  return { x: Math.round(x), y: Math.round(y), straal, deeltjes, ragout };
}

// Getrapte randen blijven scherp bij het vergroten van het speelveld.
function klodder(ctx, x, y, b, h, kleur) {
  ctx.fillStyle = kleur;
  ctx.fillRect(x - b, y - Math.ceil(h / 2), 2 * b, h + 1);
  ctx.fillRect(x - Math.ceil(b * 0.7), y - h, 2 * Math.ceil(b * 0.7), 2 * h);
}

// In de tweede seconde verliest de ketchup geleidelijk zijn glans.
function kleuren(tijd) {
  const t = Math.max(0, 2 * tijd / olie.dofNa - 1);
  const deel = t * t * (3 - 2 * t);
  function meng(vers, dof) {
    const kanaal = bits => Math.round(((vers >> bits) & 255) * (1 - deel) + ((dof >> bits) & 255) * deel);
    return `rgb(${kanaal(16)},${kanaal(8)},${kanaal(0)})`;
  }
  return {
    vloer: meng(0xd42039, 0x801b34), muur: meng(0xd42039, 0x94182f),
    glans: meng(0xff6352, 0xab2c3b), vrucht: meng(0xb20f31, 0x6a122b),
    sap: meng(0xb20f31, 0x74132f), pit: meng(0xffe4ad, 0xbf8062),
    vlees: meng(0xffbd88, 0xb25d56), kern: meng(0xffcf96, 0xb25d56),
  };
}
const tinten = Array.from({ length: olie.dofNa + 1 }, (_, tijd) => kleuren(tijd));

// Leg de spat bij de knal vast ten opzichte van het geraakte oppervlak.
// Een kast houdt zijn eigen druppels, een lopende vijand neemt ze mee.
export function raakMetSaus(knal, spel, voegToe) {
  if (knal.ragout) return;
  const bereik = knal.straal * ketchup.worp;
  function raak(doel, breedte, hoogte) {
    const dx = knal.x - doel.x, dy = knal.y - doel.y;
    const afstand = Math.hypot(dx, dy);
    if (afstand > bereik + breedte) return;
    const n = Math.max(2, Math.ceil(8 * (1 - afstand / bereik)));
    const start = Math.atan2(dy, dx);
    const index = Math.round(afstand + Math.abs(start + Math.PI) * 11);
    const sterkte = 1 - Math.min(1, afstand / bereik);
    const spatten = [];
    for (let i = 0; i < n; i++) {
      const d = knal.deeltjes[(i * 13 + index) % knal.deeltjes.length];
      const hoek = start + i * 2.4 + Math.sin(d.draai) * 1.4;
      const r = i ? 0.5 + d.maat * 0.12 : 0.17 + 0.45 * Math.abs(Math.sin(d.hoek));
      spatten.push({
        x: Math.round(Math.cos(hoek) * r * breedte),
        y: Math.round(hoogte + Math.sin(hoek) * r * breedte),
        maat: i ? Math.min(d.maat, 3) : Math.ceil(breedte * (0.12 + 0.16 * sterkte) + d.maat / 4),
        aankomst: Math.round(2 + 12 * afstand / bereik) + i,
      });
    }
    voegToe(doel, spatten);
  }
  for (const o of spel.inrichting ?? spel.obstakels) raak(o, 15, -6);
  for (const v of spel.vijanden) raak(v, 10, -8);
  for (const b of spel.buit ?? []) raak(b, 7, -6);
  for (const b of spel.bommen ?? []) raak(b, 7, -6);
}

export function tekenSaus(ctx, spatten, tijd) {
  const tint = tinten[Math.min(tijd, olie.dofNa)];
  for (const { x, y, maat: r, aankomst } of spatten) {
    if (tijd < aankomst) continue;
    const lengte = Math.round(r * 2.5 * Math.min(1, (tijd - aankomst) / ketchup.druipen));
    klodder(ctx, x, y + 1, r + 1, r, tint.sap);
    klodder(ctx, x, y, r, r, tint.muur);
    if (r >= 3) {
      ctx.fillRect(x - 1, y, 2, lengte);
      klodder(ctx, x, y + lengte, 2, 2, tint.muur);
    }
    ctx.fillStyle = tint.glans;
    ctx.fillRect(x - r + 1, y - r, r, 1);
    if (r >= 3) ctx.fillRect(x, y + lengte - 1, 1, 2);
  }
}
const ragoutTint = {
  vloer: '#c87b2c', muur: '#b97427', glans: '#ffe493', vrucht: '#a25526',
  sap: '#b57427', pit: '#ffefbd', vlees: '#ffe6ad', kern: '#ffce67',
};

// Gebruik dezelfde uitlopers voor de vlek en voor de ketchup onder de schoenen.
function uitlopers(knal, groei, bezoek) {
  for (const d of knal.deeltjes) {
    if (d.soort !== 'stuk') continue;
    const lengte = knal.straal * groei * d.maat / 7;
    for (let i = 0; i < 6; i++) {
      const r = lengte * i / 5;
      const x = knal.x + Math.round(Math.cos(d.hoek) * r);
      const y = knal.y + Math.round(Math.sin(d.hoek) * r);
      if (bezoek(x, y, Math.round((12 - i * 2) * groei))) return true;
    }
  }
  return false;
}

function groeiVan(tijd) {
  return Math.min(1, (tijd + 1) / ketchup.flits);
}

function inKetchup(knal, leeftijd, voet) {
  const raakt = (x, y, b) => Math.abs(voet.x - x) <= b + 1 && Math.abs(voet.y - y) <= b * 0.8 + 1;
  if (uitlopers(knal, groeiVan(leeftijd), raakt)) return true;
  return knal.deeltjes.some(d => !d.muur && d.soort !== 'pit' && leeftijd >= d.duur && raakt(d.x, d.y, d.maat));
}

const tomatenrood = ['#d42039', '#ff6352', '#a11b31'];

function kleurOnderVoet(vlek, leeftijd, voet) {
  if (vlek.deeltjes) return inKetchup(vlek, leeftijd, voet) &&
    (vlek.ragout ? [ragoutTint.vloer, ragoutTint.glans, ragoutTint.sap] : tomatenrood);
  if (!vlek.kleuren) return;
  if (vlek.brokken) return inResten(vlek, leeftijd, voet) && vlek.kleuren;
  if (inVeeg(vlek, voet)) return vlek.kleuren;
}

export function maakVoetstappen() {
  const afdrukken = [];
  let vorige, kant = 1, afstand = 0, lading = 0, kleuren;

  function stap(speler, vlekken, tijd, dekking) {
    while (afdrukken.length && tijd - afdrukken[0].begin >= ketchup.spoorDuur) afdrukken.shift();
    const { x, y } = speler;
    const dx = x - (vorige?.x ?? x), dy = y - (vorige?.y ?? y);
    vorige = { x, y };
    const lengte = Math.hypot(dx, dy);
    if (!lengte || speler.rol) {
      lading = Math.max(0, lading - ketchup.voetstappen / ketchup.spoorDuur);
      return;
    }
    // De bovenste natte vlek bepaalt de volgende afdruk. Eerdere
    // voetstappen houden de kleur die ze bij het neerzetten hadden.
    for (let i = vlekken.length - 1; i >= 0; i--) {
      const vlek = vlekken[i];
      const leeftijd = tijd - vlek.begin;
      const sap = kleurOnderVoet(vlek, leeftijd, speler);
      if (!sap || !dekking(leeftijd)) continue;
      kleuren = sap;
      lading = ketchup.voetstappen * dekking(leeftijd);
      break;
    }
    afstand += lengte;
    if (afstand < ketchup.pasLengte) return;
    afstand %= ketchup.pasLengte;
    kant *= -1;
    if (lading <= 0) return;
    const opzij = kant * ketchup.voetAfstand / lengte;
    afdrukken.push({
      x: Math.round(x - dy * opzij), y: Math.round(y + dx * opzij),
      hoek: Math.atan2(dy, dx), begin: tijd, sterkte: lading / ketchup.voetstappen, kleuren,
    });
    lading = Math.max(0, lading - 1);
  }

  function teken(ctx, tijd) {
    for (const voet of afdrukken) {
      ctx.save();
      ctx.translate(voet.x, voet.y);
      ctx.rotate(voet.hoek);
      const oud = (tijd - voet.begin) / ketchup.spoorDuur;
      ctx.globalAlpha = voet.sterkte * (1 - oud * oud);
      // Bal van de voet en een losse, kleinere hak.
      ctx.fillStyle = voet.kleuren[0];
      ctx.fillRect(0, -2, 3, 4);
      ctx.fillRect(3, -1, 1, 2);
      ctx.fillStyle = voet.kleuren[2];
      ctx.fillRect(-3, -1, 2, 3);
      ctx.restore();
    }
  }
  return { stap, teken };
}

export function tekenKetchup(ctx, knal, muur, tijd) {
  const tint = knal.ragout ? ragoutTint : tinten[Math.min(tijd, olie.dofNa)];
  const donker = muur ? '#651333' : '#52132c';
  const rood = muur ? tint.muur : tint.vloer;
  const glans = tint.glans;
  if (!muur) {
    const { x, y } = knal;
    const groei = groeiVan(tijd);
    // Een volle kern met dunne uitlopers in de richting van de brokken.
    for (const rand of [2, 0]) {
      uitlopers(knal, groei, (px, py, breedte) => {
        const b = breedte + rand;
        klodder(ctx, px, py, b, Math.ceil(b * 0.8), rand ? donker : rood);
      });
    }
    // Los vruchtvlees en pitjes in de dikke klont op de grond.
    for (const d of knal.deeltjes) {
      if (d.soort !== 'stuk') continue;
      const r = groei * d.maat * 2;
      const px = x + Math.round(Math.cos(d.hoek) * r), py = y + Math.round(Math.sin(d.hoek) * r);
      klodder(ctx, px, py, d.maat, 3, tint.vrucht);
      ctx.fillStyle = glans;
      ctx.fillRect(px - 2, py - 2, d.maat, 2);
      if (d.draai > 0) {
        ctx.fillStyle = tint.vlees;
        ctx.fillRect(px, py, 2, 2);
      }
    }
  }
  for (const d of knal.deeltjes) {
    if (d.muur !== muur || tijd < d.duur) continue;
    const { x, y, maat: r } = d;
    if (d.soort === 'pit') {
      ctx.fillStyle = tint.pit;
      ctx.fillRect(x, y, 3, 2);
      continue;
    }
    const h = Math.ceil(r * (0.45 + 0.42 * Math.abs(Math.sin(d.hoek))));
    klodder(ctx, x, y + 1, r + 1, h, donker);
    klodder(ctx, x, y, r, h, d.draai > 0 ? rood : tint.sap);
    ctx.fillStyle = glans;
    ctx.fillRect(x - r + 1, y - h, r, 1);
    if (d.soort === 'stuk') {
      klodder(ctx, x + Math.sign(d.draai) * r, y - 1, r - 2, h - 1, rood);
      ctx.fillStyle = tint.kern;
      ctx.fillRect(x, y, 2, 1);
    }
    if (muur && r >= 3) {
      const lengte = Math.round((r + 3) * Math.min(1, (tijd - d.duur) / ketchup.druipen));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(muurkanten.indexOf(muur) * Math.PI / 2);
      ctx.fillStyle = rood;
      ctx.fillRect(-1, 0, 3, lengte);
      klodder(ctx, 0, lengte, 2, 2, rood);
      ctx.fillStyle = glans;
      ctx.fillRect(-1, lengte - 1, 1, 2);
      ctx.restore();
    }
  }
}

export function tekenKnal(ctx, knal, tijd) {
  const { x, y, straal, deeltjes } = knal;
  const flits = tijd / ketchup.flits;
  if (flits < 1) {
    const r = Math.round(straal * (1 - (1 - flits) ** 3));
    ctx.globalAlpha = 1 - flits;
    for (let i = 0; i < 48; i++) {
      const hoek = i * Math.PI / 24;
      klodder(ctx, x + Math.round(Math.cos(hoek) * r), y + Math.round(Math.sin(hoek) * r),
        5, 5, '#ffb28a');
    }
    ctx.globalAlpha = 1;
    const kern = Math.round(straal * (1 - flits) * 0.58);
    klodder(ctx, x, y - 8, kern, kern, '#fff2cd');
  }
  for (const d of deeltjes) {
    const t = (tijd + 1) / (d.duur + 1);
    if (t >= 1) continue;
    // De eerste stoot is het hardst. De brokken draaien door en vallen in een boog.
    const weg = t * (2 - t);
    const px = Math.round(x + weg * (d.x - x));
    const py = Math.round(y + weg * (d.y - y) - (1 - t) * (12 + 4 * d.boog * t));
    const r = d.maat;
    if (d.soort === 'stuk') {
      const hoek = d.hoek + t * d.draai;
      const dx = Math.round(Math.cos(hoek) * r * 0.7);
      const dy = Math.round(Math.sin(hoek) * r * 0.7);
      klodder(ctx, px, py + 1, r + 1, r + 1, '#691032');
      klodder(ctx, px, py, r, r, knal.ragout ? ragoutTint.vloer : '#e6223f');
      klodder(ctx, px + dx, py + dy, r - 1, r - 2, knal.ragout ? ragoutTint.glans : '#ff6850');
      ctx.fillStyle = '#ffdfab';
      ctx.fillRect(px + dx - 2, py + dy - 1, 3, 2);
    } else if (d.soort === 'pit') {
      klodder(ctx, px, py, r, 1, '#ffe4aa');
    } else {
      for (let i = r; i >= 0; i--) {
        const b = Math.max(1, r - i);
        const lengte = i * (1 - t) * r;
        klodder(ctx, px - Math.round(Math.cos(d.hoek) * lengte), py - Math.round(Math.sin(d.hoek) * lengte),
          b, b, knal.ragout ? ragoutTint.kern : i ? '#c61436' : '#ff4445');
      }
    }
  }
}
