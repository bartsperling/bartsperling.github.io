// Frietchinees Legacy — game/meta.js
// Meta-progressie (Rogue Legacy): landgoed-upgrades, uitrusting, runen, de Architect en de tol van de
// poortwachter. Alles wordt uit de save gelezen en in één "totaal" samengevat dat de speler, de stamboom
// en de HUD gebruiken. Kopen gaat altijd via deze functies (die meteen opslaan).
(function (FL) {
  'use strict';

  const RUNE_BASE = {
    huppel: 600, vetglij: 600, bloedworst: 750, vliegfriet: 500, sausslurp: 750, stekelsate: 650,
    fooienpot: 500, snelfrituur: 550, vetvloek: 300, pindagenade: 650, balans: 800
  };
  const BASE_WEIGHT = 40;
  const ARCHITECT_GOLD = 0.6;

  const Meta = {
    BASE_WEIGHT, ARCHITECT_GOLD,

    load() { return FL.Save.load() || FL.Save.fresh(); },

    // ---------- landgoed ----------
    level(save, id) { return (save.manor.upgrades && save.manor.upgrades[id]) || 0; },
    totalBought(save) {
      let n = 0;
      for (const k in save.manor.upgrades) n += save.manor.upgrades[k] || 0;
      return n;
    },
    visible(save, id) {
      const n = FL.Manor.byId[id];
      if (!n) return false;
      if (n.root) return true;
      return n.parents.some((pid) => FL.Manor.byId[pid].root || Meta.level(save, pid) > 0);
    },
    nodeCost(save, id) {
      const n = FL.Manor.byId[id];
      const l = Meta.level(save, id);
      // elke aankoop maakt alles iets duurder (oplevering 8: 10 -> 4 per aankoop, anders ±150 runs voor het hele landgoed)
      return n.base + n.inc * l + 4 * Meta.totalBought(save);
    },
    // Kasteelniveau (zoals in Rogue Legacy): het kasteel groeit mee met je landgoed. 0 = niets gekocht, 1 = alles.
    maxBought() {
      if (!Meta._max) Meta._max = FL.Manor.NODES.reduce((a, n) => a + (n.root ? 0 : n.max), 0);
      return Meta._max;
    },
    castleLevel(save) { return Math.min(1, Meta.totalBought(save) / Meta.maxBought()); },
    // vijand-HP x(1 + 1,5 niveau), schade x(1 + 2,5 niveau), goud x(1 + 1,5 niveau); Nieuw Spel+ geeft +25% goud per ronde
    castleScale(save) {
      const f = Meta.castleLevel(save), ng = save.ngPlus || 0;
      return { level: f, levelNr: 1 + Meta.totalBought(save), hp: 1 + 1.5 * f, dmg: 1 + 2.5 * f, gold: (1 + 1.5 * f) * (1 + 0.25 * ng) };
    },
    canBuyNode(save, id) {
      const n = FL.Manor.byId[id];
      if (!n || n.root || !Meta.visible(save, id)) return false;
      if (Meta.level(save, id) >= n.max) return false;
      return save.gold >= Meta.nodeCost(save, id);
    },
    buyNode(id) {
      let ok = false;
      const s = FL.Save.update((save) => {
        if (!Meta.canBuyNode(save, id)) return;
        const n = FL.Manor.byId[id];
        save.gold -= Meta.nodeCost(save, id);
        save.manor.upgrades[id] = Meta.level(save, id) + 1;
        if (n.unlock && !save.unlockedClasses.includes(n.unlock)) save.unlockedClasses.push(n.unlock);
        ok = true;
      });
      return ok ? s : null;
    },
    stationOpen(save, id) { return Meta.level(save, id) > 0; },

    // ---------- prijzen met korting ----------
    discount(save) { return 1 - Meta.level(save, 'haggle') * FL.Manor.byId.haggle.haggle; },
    itemCost(save, it) { return Math.round(it.cost * Meta.discount(save) / 5) * 5; },
    runeCost(save, runeId) {
      const type = runeId.split(':')[0];
      const owned = (save.runes.owned || []).length;
      return Math.round((RUNE_BASE[type] + 100 * owned) * Meta.discount(save) / 5) * 5;
    },

    // ---------- uitrusting ----------
    weightCap(save) { return BASE_WEIGHT + Meta.level(save, 'weight') * FL.Manor.byId.weight.weight; },
    weightUsed(save, equipped) {
      const eq = equipped || save.equipment.equipped;
      let w = 0;
      for (const k in eq) if (eq[k] && FL.Equipment.byId[eq[k]]) w += FL.Equipment.byId[eq[k]].weight;
      return w;
    },
    itemState(save, it) {
      const E = save.equipment;
      if (E.equipped[it.slot] === it.id) return 'equipped';
      if (E.owned.includes(it.id)) return 'owned';
      if (E.blueprints.includes(it.id)) return 'blueprint';
      return 'unknown';
    },
    // Past het stuk binnen het draaggewicht als het het huidige stuk in dat slot vervangt?
    fits(save, it) {
      const eq = Object.assign({}, save.equipment.equipped);
      eq[it.slot] = it.id;
      return Meta.weightUsed(save, eq) <= Meta.weightCap(save);
    },
    // Kopen, aanleggen of afleggen; geeft een bericht terug.
    useItem(id) {
      const it = FL.Equipment.byId[id];
      let msg = null;
      FL.Save.update((save) => {
        const st = Meta.itemState(save, it);
        if (st === 'unknown') { msg = { ok: false, text: 'Daar heeft Bernard nog geen blauwdruk van.' }; return; }
        if (st === 'blueprint') {
          const c = Meta.itemCost(save, it);
          if (save.gold < c) { msg = { ok: false, text: 'Te weinig goud (' + c + ').' }; return; }
          save.gold -= c;
          save.equipment.owned.push(it.id);
          msg = { ok: true, text: it.name + ' gesmeed!', buy: true };
          if (Meta.fits(save, it)) save.equipment.equipped[it.slot] = it.id;
          else msg.text += ' (te zwaar om aan te leggen)';
          return;
        }
        if (st === 'equipped') {
          save.equipment.equipped[it.slot] = null;
          msg = { ok: true, text: it.name + ' afgelegd.' };
          return;
        }
        if (!Meta.fits(save, it)) { msg = { ok: false, text: 'Te zwaar: je draaggewicht is ' + Meta.weightCap(save) + '.' }; return; }
        save.equipment.equipped[it.slot] = it.id;
        msg = { ok: true, text: it.name + ' aangelegd.' };
      });
      return msg;
    },

    // ---------- runen ----------
    runeState(save, runeId) {
      const R = save.runes;
      const slot = runeId.split(':')[1];
      if (R.equipped[slot] === runeId) return 'equipped';
      if (R.owned.includes(runeId)) return 'owned';
      if (R.found.includes(runeId)) return 'found';
      return 'unknown';
    },
    useRune(runeId) {
      const info = FL.Runes.describe(runeId);
      let msg = null;
      FL.Save.update((save) => {
        const st = Meta.runeState(save, runeId);
        const R = save.runes;
        if (st === 'unknown') { msg = { ok: false, text: 'Die rune heb je nog niet gevonden (uitdagingskisten).' }; return; }
        if (st === 'found') {
          const c = Meta.runeCost(save, runeId);
          if (save.gold < c) { msg = { ok: false, text: 'Te weinig goud (' + c + ').' }; return; }
          save.gold -= c;
          R.owned.push(runeId);
          R.equipped[info.slot.id] = runeId;
          msg = { ok: true, text: info.def.name + ' gebonden aan ' + info.slot.name + '!', buy: true };
          return;
        }
        if (st === 'equipped') {
          R.equipped[info.slot.id] = null;
          msg = { ok: true, text: info.def.name + ' losgemaakt.' };
          return;
        }
        R.equipped[info.slot.id] = runeId;
        msg = { ok: true, text: info.def.name + ' gebonden aan ' + info.slot.name + '.' };
      });
      return msg;
    },

    // ---------- de Architect ----------
    canLock(save) { return Meta.stationOpen(save, 'architect') && !!save.architect.lastSeed; },
    toggleLock() {
      return FL.Save.update((save) => {
        const A = save.architect;
        if (A.locked) {
          A.locked = false;
          A.seed = null;
          A.opened = [];
        } else if (Meta.canLock(save)) {
          A.locked = true;
          A.seed = A.lastSeed;
          A.opened = (A.lastOpened || []).slice();
        }
      });
    },

    // ---------- tol van poortwachter Joris ----------
    keepFrac(save) { return Meta.level(save, 'keepGold') * FL.Manor.byId.keepGold.keepGold; },
    toll(save) {
      const keep = Math.floor(save.gold * Meta.keepFrac(save));
      return { keep, take: save.gold - keep };
    },

    // ---------- alles bij elkaar ----------
    totals(save) {
      save = save || Meta.load();
      const bonus = { hp: 0, mp: 0, str: 0, int: 0, armor: 0, crit: 0, critDmg: 0, gold: 0, move: 0, iframes: 0 };
      const fx = {};
      for (const r of FL.Runes.ORDER) fx[r] = 0;
      // landgoed
      for (const n of FL.Manor.NODES) {
        const l = Meta.level(save, n.id);
        if (!l) continue;
        for (const k of ['hp', 'mp', 'str', 'int', 'armor', 'crit', 'critDmg', 'gold', 'iframes']) if (n[k]) bonus[k] += n[k] * l;
      }
      // uitrusting
      for (const slot in save.equipment.equipped) {
        const it = FL.Equipment.byId[save.equipment.equipped[slot]];
        if (!it) continue;
        for (const k in it.stats) bonus[k] = (bonus[k] || 0) + it.stats[k];
        if (it.fx) for (const k in it.fx) fx[k] += it.fx[k];
      }
      // runen
      for (const slot in save.runes.equipped) {
        const id = save.runes.equipped[slot];
        if (!id) continue;
        fx[id.split(':')[0]] += 1;
      }
      // rune-effecten die gewone stats zijn
      bonus.gold += fx.fooienpot * 0.1 + fx.vetvloek * 0.08;
      bonus.move += fx.snelfrituur * 0.1;
      bonus.iframes += fx.pindagenade * 0.2;
      return {
        bonus,
        fx,
        weightCap: Meta.weightCap(save),
        weightUsed: Meta.weightUsed(save),
        potion: Meta.level(save, 'potion') * FL.Manor.byId.potion.potion,
        roomGuard: Meta.level(save, 'drempel') * FL.Manor.byId.drempel.roomGuard,
        deathDefy: Meta.level(save, 'deathDefy') * FL.Manor.byId.deathDefy.deathDefy,
        manaCostMult: 1 - Meta.level(save, 'manaCost') * FL.Manor.byId.manaCost.manaCost,
        curse: 1 + fx.vetvloek * 0.08,
        architect: !!save.architect.locked,
        reroll: Meta.level(save, 'reroll') > 0
      };
    }
  };

  FL.Meta = Meta;
})(window.FL = window.FL || {});
