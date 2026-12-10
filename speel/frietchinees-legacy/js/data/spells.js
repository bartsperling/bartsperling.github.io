// Frietchinees Legacy — data/spells.js
// De 8 spreuken. "mech" verwijst naar het mechanische archetype; gedrag staat in game/spells.js.
(function (FL) {
  'use strict';

  FL.SpellDefs = {
    frietwerpmes: {
      id: 'frietwerpmes', mech: 'Dagger', name: 'Frietje Werpmes', mp: 10, power: 1.0, color: '#f6c945',
      desc: 'Een kogelharde, dubbelgebakken friet die razendsnel recht vooruit vliegt.'
    },
    bamischijf: {
      id: 'bamischijf', mech: 'Axe', name: 'Bamibrokbrams Bamischijf', mp: 20, power: 2.2, color: '#e08a2c',
      desc: 'Een gloeiende bamischijf in een hoge boog omhoog — dwars door muren heen.'
    },
    sambalcirkel: {
      id: 'sambalcirkel', mech: 'Flame Barrier', name: 'Peking Deluxe Sambalcirkel', mp: 15, power: 0.6, color: '#e0331f',
      desc: 'Vier druppels loeihete sambal tollen 5 seconden om je heen en blokkeren vijandelijke projectielen.'
    },
    bitterbalboemerang: {
      id: 'bitterbalboemerang', mech: 'Chakram', name: 'Bitterbal-Boemerang', mp: 15, power: 1.2, color: '#8a5a2b',
      desc: 'Een bitterbal die altijd terugkeert naar de bakker. Raakt heen én terug.'
    },
    breakdancezaag: {
      id: 'breakdancezaag', mech: 'Scythe', name: 'Opa Joops Breakdance-Zaag', mp: 15, power: 0.7, color: '#8b3a2a',
      desc: 'Een tollende frikandellen-cirkel op vaste afstand voor je, zoals Opa Joop draaide in de kroketten-sluis.'
    },
    flesdoppenstorm: {
      id: 'flesdoppenstorm', mech: 'Crow Storm', name: 'Bernards Flesdoppen-Storm', mp: 30, power: 1.1, color: '#c9302c',
      desc: 'Bernard Eikenhout roept de Snackgoden aan: flesdoppen treffen élke vijand in beeld.'
    },
    koudfrituurvet: {
      id: 'koudfrituurvet', mech: 'Time Stop', name: 'Koud Frituurvet', mp: 40, power: 0, color: '#8fd3ff',
      desc: 'Het vet stolt. Alle vijanden en projectielen bevriezen 4 seconden.'
    },
    mayowaaier: {
      id: 'mayowaaier', mech: 'Conflux', name: 'Patatty-Chans Mayo-Waaier', mp: 25, power: 0.8, color: '#fbf3d0',
      desc: 'Een waaier van vijf klodders speciale mayo — de saus waar Patatty-Chan niet zonder kan.'
    },
    // Klasse-spreuk van de Sambaldraak (Dragon Fire): goedkoop, snel, alleen voor draken.
    sambalvuur: {
      id: 'sambalvuur', mech: 'Dragon Fire', name: 'Sambalspuug', mp: 5, power: 0.8, color: '#ff5a2a', classOnly: true,
      desc: 'Een loeihete bal sambal van Mevrouw Peking Deluxe. Kost bijna niks; de draak laadt snel bij.'
    }
  };

  // Welke spreuken een klasse kan erven (zoals in het origineel: elke klasse heeft een eigen pool).
  FL.ClassSpells = {
    frituurridder: ['frietwerpmes', 'bamischijf', 'bitterbalboemerang', 'breakdancezaag', 'sambalcirkel'],
    sausmagier: ['frietwerpmes', 'bamischijf', 'sambalcirkel', 'bitterbalboemerang', 'breakdancezaag', 'flesdoppenstorm', 'koudfrituurvet', 'mayowaaier'],
    kroketkrijger: ['bamischijf', 'frietwerpmes', 'breakdancezaag', 'sambalcirkel'],
    mayoschurk: ['frietwerpmes', 'bitterbalboemerang', 'mayowaaier', 'koudfrituurvet'],
    wokshinobi: ['frietwerpmes', 'bitterbalboemerang', 'breakdancezaag', 'mayowaaier'],
    bamibrokdelver: ['bamischijf', 'frietwerpmes', 'koudfrituurvet', 'flesdoppenstorm'],
    saussteler: ['frietwerpmes', 'bamischijf', 'sambalcirkel', 'bitterbalboemerang', 'breakdancezaag', 'flesdoppenstorm', 'mayowaaier'],
    vlekgeest: ['sambalcirkel', 'flesdoppenstorm', 'breakdancezaag', 'mayowaaier', 'koudfrituurvet'],
    sambaldraak: ['sambalvuur'],
    corgiverrader: ['frietwerpmes', 'mayowaaier', 'bamischijf']
  };

  FL.SpellOrder = ['frietwerpmes', 'bamischijf', 'sambalcirkel', 'bitterbalboemerang',
    'breakdancezaag', 'flesdoppenstorm', 'koudfrituurvet', 'mayowaaier'];
})(window.FL = window.FL || {});
