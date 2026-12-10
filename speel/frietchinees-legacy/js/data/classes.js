// Frietchinees Legacy — data/classes.js
// De 10 klassen (basis + geüpgradede variant). Stat-multipliers worden al in oplevering 1
// door FL.Stats gebruikt; de talenten worden in oplevering 3 actief.
(function (FL) {
  'use strict';

  FL.ClassDefs = {
    frituurridder: {
      id: 'frituurridder', mech: 'Knight → Paladin',
      name: 'Frituurridder', upgradedName: 'Sauspaladijn',
      hp: 1.0, mp: 1.0, str: 1.0, int: 1.0, crit: 0, critDmg: 0,
      talent: 'dekselschild', talentName: 'Pannendeksel-Schild',
      desc: 'Gebalanceerde vechter. Houdt een pannendeksel omhoog dat schade en projectielen blokkeert voor MP.',
      palette: { shirt: '#d8572a', shirtDark: '#a63d1c' }
    },
    sausmagier: {
      id: 'sausmagier', mech: 'Mage → Archmage',
      name: 'Sausmagiër', upgradedName: 'Aartssausmagiër',
      hp: 0.65, mp: 1.5, str: 0.65, int: 1.25, crit: 0, critDmg: 0, mpOnKill: 6,
      talent: 'spreukwissel', talentName: 'Sausrek-Wissel',
      desc: 'Leerling van Sausophie, de Zachte Zwelm van Zuringdorp. Wisselt tussen spreuken en krijgt saus (MP) terug bij elke kill.',
      palette: { shirt: '#5a3fb0', shirtDark: '#3b2880' }
    },
    kroketkrijger: {
      id: 'kroketkrijger', mech: 'Barbarian → Barbarian King/Queen',
      name: 'Kroketkrijger', upgradedName: { m: 'Kroketkoning', f: 'Kroketkoningin' },
      hp: 1.5, mp: 0.5, str: 0.75, int: 1.0, crit: 0, critDmg: 0,
      talent: 'lekkelkreet', talentName: 'LEKKEL!!-Kreet',
      desc: 'Een brede snackbar-brul die vijanden wegblaast en projectielen uit de lucht wist.',
      palette: { shirt: '#8a5a2b', shirtDark: '#5e3c1b' }
    },
    mayoschurk: {
      id: 'mayoschurk', mech: 'Knave → Assassin',
      name: 'Mayoschurk', upgradedName: 'Mayo-Sluipmoordenaar',
      hp: 0.75, mp: 0.65, str: 0.75, int: 1.0, crit: 0.15, critDmg: 1.25,
      talent: 'mayomist', talentName: 'Mayomist',
      desc: 'Verdwijnt in een wolk van speciale mayo en wordt tijdelijk onzichtbaar (kost MP per seconde).',
      palette: { shirt: '#2f2f3a', shirtDark: '#1d1d25' }
    },
    wokshinobi: {
      id: 'wokshinobi', mech: 'Shinobi → Hokage-equivalent',
      name: 'Wok-Shinobi', upgradedName: 'Grootmeester van de Wok',
      hp: 0.6, mp: 0.75, str: 1.75, int: 1.0, crit: 0, critDmg: 0, forceNoCrit: true,
      talent: 'wokflits', talentName: 'Wokflits',
      desc: 'Enorme kracht maar nooit knisperend. Teleporteert in een flits van wok-hitte.',
      palette: { shirt: '#2b6f4a', shirtDark: '#1b4a30' }
    },
    bamibrokdelver: {
      id: 'bamibrokdelver', mech: 'Miner → Spelunker',
      name: 'Bamibrok-Delver', upgradedName: 'Bamibrok-Speleoloog',
      hp: 0.5, mp: 0.5, str: 0.75, int: 1.0, crit: 0, critDmg: 0, gold: 0.3,
      talent: 'frituurlamp', talentName: 'Frituurlamp',
      desc: 'Leerling van Bamibrokbram. +30% goud; de frituurlamp verlicht donkere zones en toont kisten op de kaart.',
      palette: { shirt: '#c79a2e', shirtDark: '#8f6c1c' }
    },
    saussteler: {
      id: 'saussteler', mech: 'Spellthief → Spellsword',
      name: 'Saussteler', upgradedName: 'Sauszwaard',
      hp: 0.75, mp: 0.75, str: 0.75, int: 1.0, crit: 0, critDmg: 0, manaLeech: 0.3,
      talent: 'dubbeledosis', talentName: 'Dubbele Dosis',
      desc: 'Steelt saus uit elke klap (fysieke schade → MP). Dubbele Dosis vergroot de spreuk tegen dubbele kosten.',
      palette: { shirt: '#1f6fa8', shirtDark: '#144a72' }
    },
    vlekgeest: {
      id: 'vlekgeest', mech: 'Lich → Lich King/Queen',
      name: 'Vlekgeest', upgradedName: { m: 'Vlekkoning', f: 'Vlekkoningin' },
      hp: 0.35, mp: 1.0, str: 1.0, int: 1.0, crit: 0, critDmg: 0, hpPerKill: 4, hpCap: 2.0,
      talent: 'afwasmiddelruil', talentName: 'Afwasmiddel-Ruil',
      desc: 'Erfgoed van Opa Joop (Vlek 37). Begint zwak maar groeit permanent per kill; zet Max HP om in Max MP.',
      palette: { shirt: '#4f7f8a', shirtDark: '#33555c', skin: '#cfe0c9', skinDark: '#a7bba1' }
    },
    sambaldraak: {
      id: 'sambaldraak', mech: 'Dragon',
      name: 'Sambaldraak', upgradedName: null,
      // v1.2: uit het spel gehaald. De definitie blijft staan voor oude graven in de stamboom.
      retired: true,
      hp: 0.4, mp: 1.0, str: 1.0, int: 1.0, crit: 0, critDmg: 0, flies: true, mpRegen: 8,
      talent: 'sambalvuur', talentName: 'Peking Deluxe Vuur',
      desc: 'Gezegend door Mevrouw Peking Deluxe. Vliegt permanent en spuwt loeihete sambal met snelle MP-regeneratie.',
      palette: { shirt: '#b0201a', shirtDark: '#7a1410' }
    },
    corgiverrader: {
      id: 'corgiverrader', mech: 'Traitor (geheime klasse)',
      name: 'Corgi-Verrader', upgradedName: null, secret: true,
      hp: 0.7, mp: 0.7, str: 0.75, int: 1.0, crit: 0, critDmg: 0,
      talent: 'cheddargolf', talentName: 'Cheddar-Golf',
      desc: 'Het verboden erfgoed van Cheddar de Corgi: razendsnelle meervoudige slagen en golven van gesmolten cheddar.',
      palette: { shirt: '#e3a72f', shirtDark: '#a9781a' }
    }
  };

  FL.ClassOrder = ['frituurridder', 'sausmagier', 'kroketkrijger', 'mayoschurk', 'wokshinobi',
    'bamibrokdelver', 'saussteler', 'vlekgeest', 'corgiverrader'];
})(window.FL = window.FL || {});
