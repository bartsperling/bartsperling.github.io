import { doorgang } from '../data/verdiepingen.js';
import { brokstukken, grondsteek, kamerVrij, ketchup, olie, scherm, smoothie, treffer } from '../data/instellingen.js';
import { muurkanten } from './kamer.js';
import { maakKnal, maakVoetstappen, raakMetSaus, tekenKetchup, tekenKnal, tekenSaus } from './ketchup.js';
import { maakSpat } from './spatten.js';
import { saustinten, tuning } from '../data/itemregels.js';
import { sprite } from './plaatjes.js';
import { maakBrokken, maakPop, tekenBrokken, tekenPop, tekenResten } from './uiteen.js';
import { tekenRestEi } from './bazen.js';
import { tekenVal } from './bernard.js';
import { tekenUiVal } from './snarlsjel.js';
import { pus } from './puist.js';
import { bloedplas, bloedwolk, maakKippenbloed } from './kippenbloed.js';
import { maakMuurspatten, maakSpoor } from './smoothie.js';
import { begrensSpetters, begrensVlekken, veeg, tekenBijspatten, tekenOpSteen } from './vlekken.js';

const schokken = {
  muurbreuk: { patroon: doorgang.auto.trilling, sterkte: 1 },
  metaalslag: { patroon: doorgang.auto.trilling, sterkte: 0.65 },
  splinters: { patroon: doorgang.auto.trilling, sterkte: 0.52 },
  raak: { patroon: treffer.trilling, sterkte: 1 },
  vrij: { patroon: kamerVrij.trilling, sterkte: 1 },
  pijn: { patroon: treffer.trilling, sterkte: 1.5 },
  knal: { patroon: ketchup.trilling, sterkte: 1 },
  steek: { patroon: grondsteek.trilling, sterkte: 1, omhoog: true },
};

const uitbarstingen = {
  puist: pus,
  knal: { maak: maakKnal, vlieg: tekenKnal, resten: tekenKetchup, vlucht: ketchup.vlucht },
  uiteen: { maak: maakBrokken, vlieg: tekenBrokken, resten: tekenResten, vlucht: brokstukken.vlucht + Math.max(tuning.spatel.terugslag, tuning.straal.terugslag) },
};

export function dekking(leeftijd) {
  return Math.min(1, Math.max(0, 1 - (leeftijd - olie.vervagenNa) / olie.vervaagDuur));
}

export function maakEffecten(laag = document.createElement('canvas'), gebied) {
  // Tussen het opdrogen en het vervagen kan dezelfde laag blijven staan.
  laag.width = gebied ? gebied.breedte + 2 * gebied.x : scherm.breedte;
  laag.height = gebied ? gebied.hoogte + 2 * gebied.y : scherm.hoogte;
  const verf = laag.getContext('2d');
  const vlekken = [];
  const bespat = new WeakMap();
  let masker;
  let spoor = maakSpoor(gebied);
  let voeten = maakVoetstappen();
  const muurspatten = maakMuurspatten(gebied);
  let gewijzigd = false;
  let tijd = 0;
  let vrijSinds = -Infinity;
  let kanaal;
  let trilling;
  let schok = 0;

  function voegVlekToe(plek, leeftijd = 0) {
    if (gebied) plek = { ...plek, gebied };
    const effect = uitbarstingen[plek.soort];
    const vlek = effect ? effect.maak(plek) : maakSpat(plek);
    vlek.effect = effect;
    if (plek.val) vlek.val = plek.val;
    if (plek.uiVal) vlek.uiVal = plek.uiVal;
    if (plek.saus) vlek.kleuren = saustinten[plek.saus];
    if (plek.soort === 'raak' && plek.spatel) {
      vlek.vonken = { x: plek.x - plek.dx * 6, y: plek.y - plek.hoogte - plek.dy * 6 };
    }
    if (plek.uitgeschakeld) {
      if (!plek.vijand.spel.schillen) vlek.pop = maakPop(plek.vijand);
      vlek.kleuren = plek.vijand.spel.kleuren;
    }
    if (plek.uitgeschakeld || plek.soort === 'uiteen') {
      const { x, y, straal, pose, spel } = plek.vijand;
      if (spel.vel === 'eierbrij') vlek.restEi = { x, y, straal, links: pose?.omgekeerd };
      if (spel.vel === 'psychokip') {
        vlek.bloed = maakKippenbloed(plek.vijand, gebied);
        vlek.kleuren = ['#b01127', '#ff6553', '#681025'];
      }
    }
    vlek.begin = tijd - leeftijd;
    vlekken.push(vlek);
    gewijzigd = true;
    return vlek;
  }

  // Eén herbruikbaar vlak per kamer met ketchup. Alleen de ondoorzichtige
  // pixels van het huidige animatiebeeld krijgen saus, nooit de ruimte erom.
  function metSaus(ctx, doel, teken, lokaal = false) {
    const vlekken = bespat.get(doel);
    if (!vlekken) return teken(ctx);
    while (vlekken.length && !dekking(tijd - vlekken[0].begin)) vlekken.shift();
    if (!vlekken.length) {
      bespat.delete(doel);
      return teken(ctx);
    }
    if (!masker) {
      const vel = document.createElement('canvas');
      vel.width = 96;
      vel.height = 112;
      masker = vel.getContext('2d');
      masker.imageSmoothingEnabled = false;
    }
    const x = lokaal ? 0 : Math.round(doel.x), y = lokaal ? 0 : Math.round(doel.y);
    // Ook de scheut boven op de springende ui moet in het masker passen.
    const voet = doel.baas ? 92 : 48;
    masker.clearRect(0, 0, masker.canvas.width, masker.canvas.height);
    masker.save();
    masker.translate(48 - x, voet - y);
    const uitkomst = teken(masker);
    masker.restore();
    masker.save();
    masker.translate(48, voet);
    masker.globalCompositeOperation = 'source-atop';
    for (const { begin, spatten } of vlekken) {
      masker.globalAlpha = dekking(tijd - begin);
      tekenSaus(masker, spatten, tijd - begin);
    }
    masker.restore();
    ctx.drawImage(masker.canvas, x - 48, y - voet);
    return uitkomst;
  }

  function stap(gebeurtenissen, spel) {
    tijd++;
    if (spel) {
      spoor.stap(spel);
      muurspatten(spel.plassen, voegVlekToe);
    }
    if (vlekken.length) {
      const oudste = tijd - vlekken[0].begin;
      const jongste = tijd - vlekken.at(-1).begin;
      if (jongste <= olie.dofNa || oudste >= olie.vervagenNa) gewijzigd = true;
      while (vlekken.length && dekking(tijd - vlekken[0].begin) === 0) vlekken.shift();
      for (let i = vlekken.length - 1; i >= 0; i--) {
        const vlek = vlekken[i];
        if (vlek.pop && tijd - vlek.begin >= treffer.popDuur) vlek.pop = null;
        if (!vlek.groen) continue;
        const over = vlek.duur - (tijd - vlek.begin);
        if (over <= smoothie.opdrogen) gewijzigd = true;
        if (over <= 0) vlekken.splice(i, 1);
      }
    }
    if (schok) schok--;
    let kracht = 0;
    for (const actie of gebeurtenissen) {
      if (actie.soort === 'vrij') vrijSinds = tijd;
      if (actie.puist) voegVlekToe({ soort: 'puist', x: actie.puist.x, y: actie.puist.y });
      if ((actie.uitgeschakeld || actie.soort === 'uiteen') && actie.vijand.spel.vel === 'uitje') {
        voegVlekToe({ soort: 'puist', x: actie.vijand.x, y: actie.vijand.y, dood: true });
      }
      if (actie.steen || actie.soort === 'raak' || actie.soort === 'spat' || uitbarstingen[actie.soort]) {
        const vlek = voegVlekToe(actie);
        if (actie.soort === 'knal' && spel) raakMetSaus(vlek, spel, (doel, spatten) => {
          if (!bespat.has(doel)) bespat.set(doel, []);
          bespat.get(doel).push({ begin: tijd, spatten });
        });
      }
      // Alleen kamerwinst mag de even sterke trilling van het laatste schot vervangen.
      const soort = schokken[actie.soort];
      if (!soort) continue;
      const sterkte = soort.patroon[0] * soort.sterkte;
      if (sterkte < kracht || (sterkte === kracht && actie.soort !== 'vrij')) continue;
      kracht = sterkte;
      trilling = soort;
      schok = soort.patroon.length;
    }
    if (spel) voeten.stap(spel.speler, vlekken, tijd, dekking);
  }

  function tekenVrij(ctx) {
    const flits = kamerVrij.flits[tijd - vrijSinds];
    if (!flits) return;
    const [afstand, sterkte] = flits;
    kanaal ??= laag.cloneNode().getContext('2d', { alpha: false });
    // Isoleer één kleur, haal die uit het beeld en tel haar verschoven terug.
    // Groen blijft op zijn plek. Hele pixels houden de randen scherp.
    function verschuifKleur(kleur, rest, dx) {
      kanaal.globalCompositeOperation = 'copy';
      kanaal.drawImage(ctx.canvas, 0, 0);
      kanaal.globalCompositeOperation = 'multiply';
      kanaal.fillStyle = kleur;
      kanaal.fillRect(0, 0, scherm.breedte, scherm.hoogte);
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = rest;
      // Aan de buitenrand is geen vervangende pixel. Bewaar daar de eigen kleur.
      ctx.fillRect(Math.max(0, dx), 0, scherm.breedte - Math.abs(dx), scherm.hoogte);
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(kanaal.canvas, dx, 0);
    }
    ctx.save();
    ctx.globalAlpha = sterkte;
    verschuifKleur('#ff0000', '#00ffff', -afstand);
    verschuifKleur('#0000ff', '#ffff00', afstand);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = kamerVrij.helderheid * sterkte;
    ctx.drawImage(ctx.canvas, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.filter = 'blur(' + kamerVrij.waas + 'px)';
    ctx.globalAlpha = kamerVrij.zachtheid * sterkte;
    ctx.drawImage(ctx.canvas, 0, 0);
    ctx.restore();
  }

  function verschuif(ctx) {
    if (!schok) return;
    const { patroon, sterkte, omhoog } = trilling;
    const i = patroon.length - schok;
    const x = Math.round(sterkte * patroon[i]);
    if (omhoog) ctx.translate(0, -x);
    else ctx.translate(x, i % 2 ? 0 : Math.sign(x) * Math.ceil(Math.abs(patroon[i]) / 2));
  }

  // Laat de ingedroogde spatten als één geheel vervagen. Anders blijven
  // overlappende stukjes veel langer dekkend dan de rand van de vlek.
  function afdruk(vlek) {
    const vel = laag.cloneNode();
    const ctx = vel.getContext('2d');
    for (const muur of [null, ...muurkanten]) {
      ctx.save();
      begrensVlekken(ctx, muur, gebied);
      vlek.effect.resten(ctx, vlek, muur, olie.dofNa);
      ctx.restore();
    }
    return vel;
  }

  function werkLaagBij() {
    verf.clearRect(0, 0, laag.width, laag.height);
    for (const muur of [null, ...muurkanten]) {
      verf.save();
      begrensVlekken(verf, muur, gebied);
      for (const vlek of vlekken) {
        const leeftijd = tijd - vlek.begin;
        if (vlek.bloed) {
          verf.globalAlpha = dekking(leeftijd);
          bloedplas(verf, vlek.bloed, leeftijd, muur);
        }
        if (vlek.effect) {
          verf.globalAlpha = dekking(leeftijd);
          if (leeftijd < olie.dofNa) vlek.effect.resten(verf, vlek, muur, leeftijd);
          else {
            vlek.afdruk ??= afdruk(vlek);
            verf.drawImage(vlek.afdruk, 0, 0);
          }
          continue;
        }
        if (vlek.steenHoek !== null) continue;
        if (vlek.groen) {
          if (vlek.muur === muur) {
            verf.globalAlpha = Math.min(1, (vlek.duur - leeftijd) / smoothie.opdrogen);
            veeg(verf, vlek, leeftijd, true);
          }
          continue;
        }
        const opVloer = !muur && vlek.bijspatten.length > 0;
        if (vlek.muur !== muur && !opVloer) continue;
        const teken = opVloer ? tekenBijspatten : veeg;
        verf.globalAlpha = dekking(leeftijd);
        teken(verf, vlek, leeftijd, false);
        if (leeftijd < olie.dofNa) {
          verf.globalAlpha = (1 - leeftijd / olie.dofNa) ** 2;
          teken(verf, vlek, leeftijd, true);
        }
      }
      verf.restore();
    }
    gewijzigd = false;
  }

  function tekenVloer(ctx) {
    if (gewijzigd) werkLaagBij();
    if (vlekken.length) ctx.drawImage(laag, 0, 0);
    voeten.teken(ctx, tijd);
  }

  // Onder de figuren, boven de vloer.
  function tekenOmgeving(ctx) {
    ctx.save();
    begrensSpetters(ctx, gebied);
    for (const vlek of vlekken) {
      const duur = tijd - vlek.begin;
      if (vlek.restEi) tekenRestEi(ctx, vlek.restEi, duur);
      if (vlek.val) tekenVal(ctx, vlek.val, duur);
      if (vlek.uiVal) tekenUiVal(ctx, vlek.uiVal, duur);
      if (vlek.pop) tekenPop(ctx, vlek.pop, duur);
      if (vlek.effect) {
        if (!vlek.deeltjes && !vlek.sambal && duur < vlek.effect.vlucht) vlek.effect.vlieg(ctx, vlek, duur);
      } else if (vlek.steenHoek !== null && (!vlek.groen || duur < vlek.duur)) {
        ctx.globalAlpha = dekking(duur);
        tekenOpSteen(ctx, vlek, duur);
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }

  function tekenSpetters(ctx) {
    ctx.save();
    begrensSpetters(ctx, gebied);
    for (let n = vlekken.length - 1; n >= 0; n--) {
      const vlek = vlekken[n];
      const duur = tijd - vlek.begin;
      if (duur >= Math.max(olie.spetterStappen, ketchup.vlucht, uitbarstingen.uiteen.vlucht)) break;
      // De straal ligt vóór de vijanden. Laat de stukken er bovenuit vliegen.
      if (vlek.sambal && duur < vlek.effect.vlucht) tekenBrokken(ctx, vlek, duur);
      if (vlek.vonken && duur < tuning.spatel.vonken) {
        const vak = Math.floor(4 * duur / tuning.spatel.vonken);
        sprite(ctx, 'spatelvuur', 12 + vak, vlek.vonken.x, vlek.vonken.y + 21, 42);
      }
      if (vlek.deeltjes && duur < ketchup.vlucht) tekenKnal(ctx, vlek, duur);
      if (vlek.bloed) bloedwolk(ctx, vlek.bloed, duur);
      if (duur >= olie.spetterStappen) continue;
      if (vlek.effect) continue;
      const { start, spetters } = vlek;
      for (let i = 0; i < spetters.length; i++) {
        const drup = spetters[i];
        const t = (duur + 1) / drup.duur;
        if (t >= 1) continue;
        const maat = Math.ceil((1 - t) * drup.maat);
        const x = Math.round(start.x + (drup.x - start.x) * t - maat / 2);
        const boog = 4 * drup.boog * t * (1 - t);
        const y = Math.round(start.y + (drup.y - start.y) * t - boog - maat / 2);
        ctx.fillStyle = vlek.kleuren?.[i % 3] ?? (vlek.groen ? ['#d4ff98', '#76f436', '#53b635'] : ['#fff3ac', '#ffbc2b', '#f68421'])[i % 3];
        ctx.fillRect(x, y, maat, maat);
      }
    }
    ctx.restore();
  }

  // Sla de tijd buiten deze kamer in één keer over. Bewaar de vlekken,
  // maar verbind de schoenen niet met de vorige uitgang.
  function hervat(stappen) {
    tijd += stappen - 1;
    schok = 0;
    spoor = maakSpoor(gebied);
    voeten = maakVoetstappen();
    stap([]);
    gewijzigd = true;
  }

  return { stap, hervat, verschuif, tekenVloer, tekenOmgeving, tekenSpetters, tekenVrij, metSaus,
    get spoor() { return spoor; }, voegVlekToe };
}
