// Frietchinees Legacy — engine/save.js
// JSON save/load via localStorage, met versie-migratie, validatie en export/import als bestand.
(function (FL) {
  'use strict';
  const U = FL.U;

  const KEY = 'frietlegacy.save.v1';
  const SETTINGS_KEY = 'frietlegacy.settings.v1';
  const VERSION = 1;

  const DEFAULT_SETTINGS = {
    music: 6,
    sfx: 8,
    amb: 6,
    recorded: true,
    shake: true,
    damageNumbers: true,
    showHints: true
  };

  function freshSave() {
    const now = Date.now();
    return {
      version: VERSION,
      created: now,
      updated: now,
      generation: 1,
      gold: 0,
      lifetimeGold: 0,
      currentHeir: null,
      // de drie kinderen waaruit je na een dood kiest (blijven bewaard tot je er één kiest)
      candidates: null,
      graveyard: [],
      manor: { upgrades: {} },
      equipment: { blueprints: [], owned: [], equipped: { weapon: null, helm: null, chest: null, limbs: null, cape: null } },
      runes: { found: [], owned: [], equipped: { weapon: null, helm: null, chest: null, limbs: null, cape: null } },
      architect: { locked: false, seed: null, lastSeed: null, opened: [], lastOpened: [] },
      // generatie waarin de Herkansing (nieuwe kinderen) al gebruikt is
      rerollGen: 0,
      bossesDefeated: [],
      unlockedClasses: ['frituurridder', 'sausmagier', 'kroketkrijger'],
      ngPlus: 0,
      // het paasei bij de Bunkerpoort: het rare mannetje een keer met schaken verslagen
      nickVerslagen: false,
      // doorgespeelde rondes (Patat Jap en Krudebulk verslagen)
      victories: [],
      stats: { deaths: 0, kills: 0, playTime: 0, bestGold: 0 }
    };
  }

  function validate(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('Geen geldig save-object.');
    if (typeof obj.version !== 'number') throw new Error('Save mist een versienummer.');
    if (obj.version > VERSION) throw new Error('Deze save komt uit een nieuwere versie van het spel.');
    return obj;
  }

  // Migraties per versie: voeg nieuwe velden toe zonder oude voortgang te verliezen.
  function migrate(obj) {
    let s = U.deepMerge(freshSave(), obj);
    if (!Array.isArray(s.graveyard)) s.graveyard = [];
    if (!Array.isArray(s.bossesDefeated)) s.bossesDefeated = [];
    if (!Array.isArray(s.victories)) s.victories = [];
    // v1.2: de Sambaldraak (de vliegende klasse) is uit het spel. Wie er nog een had, wordt Frituurridder.
    if (Array.isArray(s.unlockedClasses)) s.unlockedClasses = s.unlockedClasses.filter((id) => id !== 'sambaldraak');
    const ontdraak = (h) => {
      if (!h || h.classId !== 'sambaldraak') return;
      h.classId = 'frituurridder';
      h.upgraded = !!(s.manor && s.manor.upgrades && s.manor.upgrades.upgrade_frituurridder);
      h.spellId = 'frietwerpmes';
      h.spellPool = ['frietwerpmes'];
    };
    ontdraak(s.currentHeir);
    if (Array.isArray(s.candidates)) s.candidates.forEach(ontdraak);
    s.generation = Math.max(1, Math.floor(Number(s.generation) || 1));
    s.gold = Math.max(0, Math.floor(Number(s.gold) || 0));
    s.version = VERSION;
    return s;
  }

  const Save = {
    KEY,
    VERSION,
    fresh: freshSave,

    has() {
      try {
        return !!localStorage.getItem(KEY);
      } catch (e) {
        return false;
      }
    },

    load() {
      try {
        const raw = localStorage.getItem(KEY);
        if (!raw) return null;
        return migrate(validate(JSON.parse(raw)));
      } catch (e) {
        console.warn('[Save] Laden mislukt:', e);
        return null;
      }
    },

    write(data) {
      data.updated = Date.now();
      try {
        localStorage.setItem(KEY, JSON.stringify(data));
        return true;
      } catch (e) {
        console.warn('[Save] Schrijven mislukt:', e);
        return false;
      }
    },

    wipe() {
      try {
        localStorage.removeItem(KEY);
      } catch (e) {
        console.warn('[Save] Wissen mislukt:', e);
      }
    },

    // Wijzig de save via een callback en schrijf direct terug.
    update(fn) {
      const s = Save.load() || freshSave();
      fn(s);
      Save.write(s);
      return s;
    },

    exportFile() {
      const s = Save.load();
      if (!s) return false;
      const blob = new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `frietchinees-legacy-gen${s.generation}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      return true;
    },

    importText(text) {
      const obj = migrate(validate(JSON.parse(text)));
      Save.write(obj);
      return obj;
    },

    // Opent de bestandskiezer; cb(err, save)
    importDialog(cb) {
      const input = document.getElementById('importFile');
      input.value = '';
      input.onchange = () => {
        const f = input.files && input.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            cb(null, Save.importText(String(reader.result)));
          } catch (e) {
            cb(e);
          }
        };
        reader.onerror = () => cb(new Error('Bestand kon niet gelezen worden.'));
        reader.readAsText(f);
      };
      input.click();
    },

    loadSettings() {
      try {
        const raw = localStorage.getItem(SETTINGS_KEY);
        return U.deepMerge(DEFAULT_SETTINGS, raw ? JSON.parse(raw) : {});
      } catch (e) {
        return Object.assign({}, DEFAULT_SETTINGS);
      }
    },

    saveSettings(s) {
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
      } catch (e) {
        console.warn('[Save] Instellingen opslaan mislukt:', e);
      }
    }
  };

  FL.Save = Save;
})(window.FL = window.FL || {});
