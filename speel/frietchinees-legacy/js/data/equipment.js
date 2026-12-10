// Frietchinees Legacy — data/equipment.js
// Uitrusting (Rogue Legacy: de Blacksmith). 5 slots x 10 tiers = 50 stukken. Je vindt blauwdrukken in
// kisten (hoe dieper het bioom, hoe hoger de tier); Bernard Eikenhout smeedt ze tegen goud. Alles weegt
// iets: je draaggewicht (landgoed: Wapenkamer) bepaalt wat je tegelijk kunt dragen.
// Hogere sets hebben, net als in het origineel, ingebouwde rune-effecten (fx), die optellen bij runen.
(function (FL) {
  'use strict';

  const SLOTS = [
    { id: 'weapon', name: 'Wapen', w: 6 },
    { id: 'helm', name: 'Hoofd', w: 4 },
    { id: 'chest', name: 'Borst', w: 9 },
    { id: 'limbs', name: 'Benen', w: 6 },
    { id: 'cape', name: 'Cape', w: 3 }
  ];

  // De tien sets, elk verbonden aan een personage of plek uit de lore.
  const SETS = [
    { id: 'proefkeuken', name: 'Proefkeuken', color: '#a8a8b4', lore: 'Oefenspullen uit de trainingskeuken achter Snackbar Lekkel.' },
    { id: 'snackbar', name: 'Snackbar', color: '#d8572a', lore: 'Het werkgoed van Snackbar Lekkel, met vetvlekken.' },
    { id: 'bamiblok', name: 'Bamiblok', color: '#c79a2e', lore: 'Blokvormig en loodzwaar, gebouwd door Bamibrokbram.' },
    { id: 'flesdop', name: 'Flesdop', color: '#c0302a', lore: 'Bernards flesdoppen-collectie; de Snackgoden fluisteren erin.' },
    { id: 'zuringdorp', name: 'Zuringdorp', color: '#5a3fb0', lore: 'Geweven door Sausophie, de Zachte Zwelm van Zuringdorp.' },
    { id: 'asperge', name: 'Asperge', color: '#7ab04a', lore: 'Onderdelen van de Asperge 101 van Tako de Worsthond.' },
    { id: 'knarsfestival', name: 'Knarsfestival', color: '#ff6ad8', lore: 'Podiumkleding van Suzan & Freek uit de Sambalballade.' },
    { id: 'golden', name: 'Golden Delight', color: '#ffd23f', lore: 'Gedoopt in Bram Teunissens goddelijke saus.' },
    { id: 'peking', name: 'Peking Deluxe', color: '#b0201a', lore: 'Uit de kast van Mevrouw Peking Deluxe. Loeiheet.' },
    { id: 'megamosterd', name: 'Mega-Mosterd', color: '#e3b22b', lore: 'Gesmeed in de gloed van de Mega-Mosterdkroket zelf.' }
  ];

  const NAMES = {
    weapon: ['Proefkeuken-spatel', 'Snackbar-schepper', 'Bamiblok-hakmes', 'Flesdop-zaag', 'Zuringdorp-sauslepel',
      'Asperge-steker', 'Knarsfestival-gitaarspatel', 'Golden Delight-garde', 'Peking Deluxe-wok', 'Mega-Mosterd-spatel'],
    helm: ['Proefkeuken-haarnetje', 'Snackbar-koksmuts', 'Bamiblok-bouwhelm', 'Flesdop-kroonkurk', 'Zuringdorp-zwelmkap',
      'Asperge-helmpje', 'Knarsfestival-oorwarmers', 'Golden Delight-kroontje', 'Peking Deluxe-diadeem', 'Mega-Mosterd-kroon'],
    chest: ['Proefkeuken-schort', 'LEKKEL!!-schort', 'Bamiblok-harnas', 'Flesdop-vest', 'Zuringdorp-gewaad',
      'Asperge-pantser', 'Knarsfestival-podiumjas', 'Golden Delight-borstplaat', 'Peking Deluxe-kimono', 'Mega-Mosterd-harnas'],
    limbs: ['Proefkeuken-klompen', 'Snackbar-slippers', 'Bamiblok-werkschoenen', 'Flesdop-scheenplaten', 'Zuringdorp-zwelmsloffen',
      'Asperge-laarzen', 'Knarsfestival-dansschoenen', 'Golden Delight-klompen', 'Peking Deluxe-trapschoenen', 'Mega-Mosterd-klompen'],
    cape: ['Proefkeuken-theedoek', 'Frietzak-cape', 'Bamiblok-dekzeil', 'Flesdop-cape', 'Zuringdorp-sluier',
      'Asperge-wimpel', 'Knarsfestival-vlag', 'Golden Delight-mantel', 'Peking Deluxe-cape', 'Mega-Mosterd-cape']
  };

  // Ingebouwde effecten per set en slot (zelfde namen als de runen; ze stapelen).
  const FX = {
    flesdop: { helm: { fooienpot: 1 }, cape: { fooienpot: 1 } },
    zuringdorp: { helm: { sausslurp: 1 }, chest: { sausslurp: 1 } },
    asperge: { limbs: { huppel: 1 }, cape: { snelfrituur: 1 } },
    knarsfestival: { limbs: { vetglij: 1 }, weapon: { snelfrituur: 1 } },
    golden: { chest: { balans: 1 }, helm: { balans: 1 }, cape: { fooienpot: 1 } },
    peking: { weapon: { bloedworst: 1 }, chest: { bloedworst: 1 }, cape: { stekelsate: 1 } },
    megamosterd: { weapon: { bloedworst: 1 }, helm: { pindagenade: 1 }, limbs: { huppel: 1 }, cape: { vliegfriet: 1 } }
  };

  function statsFor(slot, t) {
    switch (slot) {
      case 'weapon': return { str: 2 + 2 * t, crit: 0.01 * Math.floor(t / 3), critDmg: 0.05 * Math.floor(t / 4) };
      case 'helm': return { int: 1 + 2 * t, mp: 5 * t };
      case 'chest': return { hp: 4 + 8 * t, armor: 2 + 2 * t };
      case 'limbs': return { armor: 1 + 2 * t, hp: 3 * t };
      case 'cape': return { hp: 4 * t, mp: 4 * t, crit: 0.005 * Math.floor(t / 2) };
      default: return {};
    }
  }
  const SLOT_COST = { weapon: 1.15, helm: 0.9, chest: 1.1, limbs: 0.95, cape: 0.85 };

  const ITEMS = [];
  const byId = {};
  SETS.forEach((set, i) => {
    const t = i + 1;
    for (const s of SLOTS) {
      const it = {
        id: s.id + ':' + t,
        slot: s.id,
        tier: t,
        set: set.id,
        setName: set.name,
        color: set.color,
        name: NAMES[s.id][i],
        lore: set.lore,
        stats: statsFor(s.id, t),
        fx: (FX[set.id] && FX[set.id][s.id]) || null,
        weight: Math.round(s.w * (1 + 0.32 * (t - 1))),
        cost: Math.round(180 * Math.pow(t, 1.6) * SLOT_COST[s.id] / 5) * 5
      };
      ITEMS.push(it);
      byId[it.id] = it;
    }
  });

  const STAT_LABEL = { hp: 'HP', mp: 'MP', str: 'Kracht', int: 'Int', armor: 'Pantser', crit: 'Knisper', critDmg: 'Knisperschade' };
  function statText(stats) {
    const out = [];
    for (const k of ['hp', 'mp', 'str', 'int', 'armor', 'crit', 'critDmg']) {
      const v = stats[k];
      if (!v) continue;
      out.push('+' + (k === 'crit' || k === 'critDmg' ? Math.round(v * 100) + '%' : v) + ' ' + STAT_LABEL[k]);
    }
    return out;
  }

  // Blauwdrukbereik per bioom (hoe dieper, hoe beter).
  const BIOME_TIERS = { C: [1, 3], J: [2, 5], M: [4, 7], G: [6, 10] };

  const Equipment = {
    SLOTS, SETS, ITEMS, byId, STAT_LABEL, statText, BIOME_TIERS,
    // Een nog niet gevonden blauwdruk uit het bereik geven (en meteen opslaan); null als er niets meer is.
    award(range, rng) {
      const save = FL.Save.load() || FL.Save.fresh();
      const found = new Set(save.equipment.blueprints || []);
      const r = rng || Math.random;
      let pool = ITEMS.filter((it) => !found.has(it.id) && it.tier >= range[0] && it.tier <= range[1]);
      if (!pool.length) pool = ITEMS.filter((it) => !found.has(it.id) && it.tier <= range[1]);
      if (!pool.length) return null;
      // lagere tiers iets vaker
      const weights = pool.map((it) => 1 / (1 + (it.tier - range[0]) * 0.6));
      let total = 0;
      for (const w of weights) total += w;
      let x = r() * total, pick = pool[0];
      for (let i = 0; i < pool.length; i++) { x -= weights[i]; if (x <= 0) { pick = pool[i]; break; } }
      FL.Save.update((s) => {
        if (!s.equipment.blueprints.includes(pick.id)) s.equipment.blueprints.push(pick.id);
      });
      return pick;
    }
  };

  FL.Equipment = Equipment;
})(window.FL = window.FL || {});
