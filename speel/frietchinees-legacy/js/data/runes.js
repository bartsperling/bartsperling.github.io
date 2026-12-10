// Frietchinees Legacy — data/runes.js
// Runen (Rogue Legacy: 11 soorten x 5 uitrustingsplekken = 55 runen). Je vindt ze in uitdagingskisten;
// gevonden runen worden meteen in de save bewaard en blijven over generaties heen. De Saustovenares in het
// landhuis laat je ze aanleggen; daar worden ook de effecten actief.
(function (FL) {
  'use strict';

  const SLOTS = [
    { id: 'weapon', name: 'Spatel' },
    { id: 'helm', name: 'Koksmuts' },
    { id: 'chest', name: 'Schort' },
    { id: 'limbs', name: 'Klompen' },
    { id: 'cape', name: 'Cape' }
  ];

  // rl = het mechanische Rogue Legacy-equivalent
  const DEFS = {
    huppel: { name: 'Huppel-rune', rl: 'vault', color: '#9fe07a', desc: '+1 extra sprong in de lucht.' },
    vetglij: { name: 'Vetglij-rune', rl: 'sprint', color: '#8ad0ff', desc: '+1 extra dash.' },
    bloedworst: { name: 'Bloedworst-rune', rl: 'vampire', color: '#d92b1c', desc: 'Herstel 2 HP per verslagen vijand.' },
    vliegfriet: { name: 'Vliegfriet-rune', rl: 'sky', color: '#dff0ff', desc: 'Zweef 0,6 s langer door de lucht.' },
    sausslurp: { name: 'Sausslurp-rune', rl: 'siphon', color: '#3a7fe0', desc: 'Herstel 3 MP per verslagen vijand.' },
    stekelsate: { name: 'Stekelsaté-rune', rl: 'retaliation', color: '#ff9a2a', desc: 'Vijanden die je raken krijgen 50% terug.' },
    fooienpot: { name: 'Fooienpot-rune', rl: 'bounty', color: '#ffd23f', desc: '+10% goud uit alles.' },
    snelfrituur: { name: 'Snelfrituur-rune', rl: 'haste', color: '#ff6ad8', desc: '+10% loopsnelheid.' },
    vetvloek: { name: 'Vetvloek-rune', rl: 'curse', color: '#a050c8', desc: 'Sterkere vijanden, maar +8% goud.' },
    pindagenade: { name: 'Pindagenade-rune', rl: 'grace', color: '#c88a48', desc: '+0,2 s onkwetsbaar na een treffer.' },
    balans: { name: 'Balans-rune', rl: 'balance', color: '#f8efc8', desc: 'Herstel 1 HP en 1 MP per kill.' }
  };
  const ORDER = Object.keys(DEFS);

  const Runes = {
    SLOTS,
    DEFS,
    ORDER,
    // alle 55 rune-id's: 'soort:plek'
    allIds() {
      const out = [];
      for (const s of SLOTS) for (const r of ORDER) out.push(r + ':' + s.id);
      return out;
    },
    describe(id) {
      const [type, slot] = id.split(':');
      return { id, type, def: DEFS[type], slot: SLOTS.find((s) => s.id === slot) };
    },
    // Een nog niet gevonden rune toekennen en meteen opslaan. Geeft null als ze allemaal al gevonden zijn.
    award(rng) {
      const save = FL.Save.load() || FL.Save.fresh();
      const found = new Set((save.runes && save.runes.found) || []);
      const left = Runes.allIds().filter((id) => !found.has(id));
      if (!left.length) return null;
      const id = left[Math.floor((rng ? rng() : Math.random()) * left.length)];
      FL.Save.update((s) => {
        s.runes = s.runes || { found: [], owned: [], equipped: {} };
        if (!s.runes.found.includes(id)) s.runes.found.push(id);
      });
      return Runes.describe(id);
    }
  };

  FL.Runes = Runes;
})(window.FL = window.FL || {});
