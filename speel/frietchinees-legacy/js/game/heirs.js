// Frietchinees Legacy — game/heirs.js
// Erfgenamen-generator voor LINEAGE_SELECTION: drie kinderen van de gevallen held, elk met een
// lore-naam (Heer/Vrouwe + voornaam + rangtelwoord), bijnaam, eigen uiterlijk, klasse (met
// landhuis-upgrade), spreuk(en), 0–2 traits en een korte familiegeschiedenis.
(function (FL) {
  'use strict';
  const U = FL.U;
  const Heirs = FL.Heirs;

  // Alleen voor ontwikkeling: alle reguliere klassen in de pool. In het spel bepaalt save.unlockedClasses
  // (vrijgespeeld via het landgoed) welke klassen je kinderen kunnen hebben.
  Heirs.TEST_ALL_CLASSES = false;
  // Alleen voor ontwikkeling: toon de geüpgradede klassen alsof het landgoed ze al heeft.
  Heirs.testUpgrades = false;

  const SKINS = [
    ['#f1c08e', '#c98e5e'], ['#e8b088', '#b87a50'], ['#c98e5e', '#9a6238'], ['#8a5a3a', '#643c22'], ['#f6d6b0', '#d0a878']
  ];
  const HAIRS = [
    ['#1b1a22', '#4a4658'], ['#5a3418', '#8a5a30'], ['#e0b040', '#fff0a0'], ['#a83a1a', '#e06a3a'],
    ['#b8b8c4', '#ffffff'], ['#3a2a6a', '#6a5aa0']
  ];
  const BOWS = ['#e8487a', '#ffd23f', '#5ac8e8', '#f3efe2', '#c0302a'];
  const STYLES = { m: ['short', 'spiky', 'bald', 'short', 'spiky'], f: ['long', 'bun', 'long', 'bun'] };

  // Waar de kinderen van de Frietchinees opgroeiden (canonieke personages en plekken).
  const UPBRINGING = [
    'Opgegroeid tussen de frituurpannen, met de geest van Oma Rina als oppas.',
    'Leerde lopen in de achterbak van de Asperge 101, met Tako de Worsthond aan het stuur.',
    'Kreeg saushygiëne bijgebracht door Sausophie, de Zachte Zwelm van Zuringdorp.',
    'Hielp Bamibrokbram jarenlang met het stapelen van bamiblokken.',
    'Zag Opa Joop ooit breakdancen in de kroketten-sluis, en is nooit meer dezelfde geweest.',
    'Overleefde als peuter een hapje Joops Deluxe (met afwasmiddel). Proeft sindsdien niks meer.',
    'Spaarde flesdoppen voor Bernard Eikenhout tot de Snackgoden ervan schrokken.',
    'Draagt nog een litteken van de Peking Deluxe Kick van Mevrouw Peking Deluxe.',
    'Zwoer op het schort met LEKKEL!! de Mega-Mosterdkroket terug te halen.',
    'Zag Patat Jap één keer, in de schaduw achter de frietkraam. HEELLEKK!!, fluisterde hij.',
    'Is grootgebracht met de verhalen over Nationale Vetdag en de 4 liter frituurvet.',
    'Viel als baby in een bak koud frituurvet en kwam er knapperig weer uit.'
  ];

  Heirs.available = function (save) {
    const all = FL.ClassOrder.filter((id) => !FL.ClassDefs[id].secret && !FL.ClassDefs[id].retired);
    if (Heirs.TEST_ALL_CLASSES) return all;
    const list = (save && save.unlockedClasses) || all.slice(0, 3);
    const ok = list.filter((id) => FL.ClassDefs[id] && !FL.ClassDefs[id].secret && !FL.ClassDefs[id].retired);
    return ok.length ? ok : all.slice(0, 3);
  };

  Heirs.isUpgraded = function (save, classId) {
    const c = FL.ClassDefs[classId];
    if (!c || !c.upgradedName) return false;
    if (Heirs.testUpgrades) return true;
    const up = save && save.manor && save.manor.upgrades;
    return !!(up && up['upgrade_' + classId]);
  };

  // Voornaam + rangtelwoord: de vijfde "Rina" in de stamboom heet Vrouwe Rina V.
  Heirs.fullName = function (h) {
    return h.title + ' ' + h.firstName + (h.ordinal > 1 ? ' ' + U.roman(h.ordinal) : '');
  };

  function nameCount(save, first) {
    let n = 0;
    for (const g of (save && save.graveyard) || []) if (g.firstName === first) n++;
    return n;
  }

  function parentInfo(save) {
    const g = save && save.graveyard && save.graveyard.length ? save.graveyard[save.graveyard.length - 1] : null;
    if (!g) return null;
    return {
      name: g.name, gender: g.gender || 'm', classId: g.classId, upgraded: !!g.upgraded, generation: g.generation,
      causeText: g.causeText, place: g.place, traits: g.traits || [], victory: !!g.victory
    };
  }

  function history(h, parent, rng) {
    const kind = h.gender === 'f' ? 'Dochter' : 'Zoon';
    const lines = [];
    if (parent) {
      const pc = FL.Heirs.className({ classId: parent.classId, upgraded: parent.upgraded, gender: parent.gender });
      if (parent.victory) lines.push(kind + ' van ' + parent.name + ' (' + pc + '), die de Mega-Mosterdkroket terugbracht naar Frietopolis.');
      else lines.push(kind + ' van ' + parent.name + ' (' + pc + '), gevallen in ' + (parent.place || 'het Mayonaiseslot') + '.');
    } else {
      lines.push(kind + ' van de Frietchinees zelf, de stamvader van de bloedlijn.');
    }
    lines.push(rng.pick(UPBRINGING));
    // een geërfde afwijking die ook bij de ouder zat
    const shared = parent ? h.traits.find((t) => parent.traits.includes(t)) : null;
    if (shared) lines.push('Erfde de ' + FL.TraitDefs[shared].name + ' van ' + (parent.gender === 'f' ? 'moeder' : 'vader') + '.');
    return lines;
  }

  // Eén erfgenaam. `used` voorkomt dubbele voornamen/klassen tussen broers en zussen.
  Heirs.generate = function (save, rng, used) {
    used = used || { names: new Set(), classes: new Set() };
    const gen = Math.max(1, (save && save.generation) || 1);
    const gender = rng.chance(0.5) ? 'm' : 'f';
    let first = rng.pick(FL.Lore.heirNames[gender]);
    for (let i = 0; i < 12 && used.names.has(first); i++) first = rng.pick(FL.Lore.heirNames[gender]);
    used.names.add(first);

    // klasse: bij voorkeur verschillend van de broers en zussen; heel zelden het verboden Corgi-erfgoed
    let classId;
    const secretUnlocked = save && save.unlockedClasses && save.unlockedClasses.includes('corgiverrader');
    if (!used.secret && (secretUnlocked ? rng.chance(0.12) : rng.chance(1 / 30))) {
      classId = 'corgiverrader';
      used.secret = true;
    } else {
      const pool = Heirs.available(save);
      const fresh = pool.filter((id) => !used.classes.has(id));
      classId = rng.pick(fresh.length ? fresh : pool);
    }
    used.classes.add(classId);
    const cls = FL.ClassDefs[classId];

    const spells = (FL.ClassSpells[classId] || ['frietwerpmes']).slice();
    rng.shuffle(spells);
    const upgraded = Heirs.isUpgraded(save, classId);
    // het sausrek van de magiër: 3 spreuken (de Aartssausmagiër 4)
    const spellPool = classId === 'sausmagier' ? spells.slice(0, upgraded ? 4 : 3) : [spells[0]];

    const skin = rng.pick(SKINS), hair = rng.pick(HAIRS);
    const palette = { hair: hair[0], hairHi: hair[1], hairStyle: rng.pick(STYLES[gender]) };
    if (!cls.palette.skin) { palette.skin = skin[0]; palette.skinDark = skin[1]; }
    if (gender === 'm' && rng.chance(0.25)) palette.beard = true;
    if (gender === 'f') palette.bow = rng.pick(BOWS);

    const h = {
      firstName: first,
      ordinal: nameCount(save, first) + 1,
      title: FL.Lore.heirTitles[gender],
      epithet: rng.pick(FL.Lore.heirEpithets),
      gender,
      generation: gen,
      classId,
      upgraded,
      spellId: spellPool[0],
      spellPool,
      traits: FL.TraitSystem.roll(rng, classId),
      palette,
      airJumps: 1,
      dashes: 1
    };
    h.name = Heirs.fullName(h);
    h.parent = parentInfo(save);
    h.history = history(h, h.parent, rng);
    return h;
  };

  // Drie kandidaten (RL1: drie kinderen). Deterministisch per save + generatie, zodat herladen
  // geen nieuwe worp geeft.
  // Vast per generatie (herladen geeft dezelfde kinderen); de Kraamkamer-herkansing geeft een andere worp.
  Heirs.candidates = function (save, reroll) {
    const seed = (U.hashString('erfgenamen:' + save.created + ':' + save.generation + ':' + (save.graveyard || []).length + (reroll ? ':herkansing' : '')) ^ 0x9e3779b9) >>> 0;
    const rng = new U.RNG(seed || 1);
    const used = { names: new Set(), classes: new Set(), secret: false };
    const out = [];
    for (let i = 0; i < 3; i++) out.push(Heirs.generate(save, rng, used));
    return out;
  };

})(window.FL = window.FL || {});
