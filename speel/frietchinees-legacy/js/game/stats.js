// Frietchinees Legacy — game/stats.js
// Stat-berekening (basis × klasse) en schaderollen; plus de stamvader-erfgenaam.
(function (FL) {
  'use strict';
  const U = FL.U;

  const Stats = {
    BASE: { maxHP: 100, maxMP: 100, str: 22, int: 22, armor: 0, crit: 0.03, critDmg: 1.5 },

    compute(heir, bonus) {
      bonus = bonus || {};
      const c = FL.ClassDefs[heir.classId] || FL.ClassDefs.frituurridder;
      const B = Stats.BASE;
      const up = heir.upgraded ? 1.1 : 1;
      return {
        maxHP: Math.max(1, Math.round((B.maxHP + (bonus.hp || 0)) * c.hp * up)),
        maxMP: Math.max(0, Math.round((B.maxMP + (bonus.mp || 0)) * c.mp * up)),
        str: Math.max(1, Math.round((B.str + (bonus.str || 0)) * c.str * up)),
        int: Math.max(1, Math.round((B.int + (bonus.int || 0)) * c.int * up)),
        armor: B.armor + (bonus.armor || 0),
        crit: c.forceNoCrit ? 0 : B.crit + (c.crit || 0) + (bonus.crit || 0),
        critDmg: B.critDmg + (c.critDmg || 0) + (bonus.critDmg || 0),
        goldMult: 1 + (c.gold || 0) + (bonus.gold || 0),
        manaLeech: c.manaLeech || 0,
        mpOnKill: c.mpOnKill || 0,
        hpPerKill: c.hpPerKill || 0,
        mpRegen: c.mpRegen || 0,
        moveMult: 1 + (bonus.move || 0),
        reachMult: 1,
        iframeBonus: bonus.iframes || 0
      };
    },

    rollMelee(stats) {
      let dmg = stats.str * U.rand(0.92, 1.08);
      const crit = Math.random() < stats.crit;
      if (crit) dmg *= stats.critDmg;
      return { dmg: Math.max(1, Math.round(dmg)), crit };
    },

    armorReduce(dmg, armor) {
      const red = Math.min(0.75, armor / (armor + 150));
      return Math.max(1, Math.round(dmg * (1 - red)));
    }
  };

  const Heirs = {
    founder(generation) {
      const gen = Math.max(1, generation || 1);
      return {
        name: gen <= 1 ? 'De Frietchinees' : 'De Frietchinees ' + U.roman(gen),
        firstName: 'Frietchinees',
        ordinal: gen,
        title: 'Heer',
        epithet: 'de Stamvader',
        history: ['De stamvader van de bloedlijn, met LEKKEL!! op zijn schort.'],
        parent: null,
        gender: 'm',
        generation: gen,
        classId: 'frituurridder',
        upgraded: false,
        spellId: 'frietwerpmes',
        spellPool: ['frietwerpmes'],
        traits: [],
        palette: null,
        airJumps: 1,
        dashes: 1
      };
    },
    className(heir) {
      const c = FL.ClassDefs[heir.classId];
      if (!c) return '???';
      if (!heir.upgraded || !c.upgradedName) return c.name;
      return typeof c.upgradedName === 'string' ? c.upgradedName : c.upgradedName[heir.gender || 'm'];
    },
    palette(heir) {
      const c = FL.ClassDefs[heir.classId];
      return Object.assign({}, c ? c.palette : {}, heir.palette || {});
    }
  };

  FL.Stats = Stats;
  FL.Heirs = Heirs;
})(window.FL = window.FL || {});
