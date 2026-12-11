// Frietchinees Legacy — game/ui.js
// Menu-component, opties-scherm, pauzemenu, dialoogvenster en banners.
(function (FL) {
  'use strict';
  const U = FL.U;
  const D = FL.Draw;
  const I = FL.Input;
  const UI = {};

  const isDis = (it) => (typeof it.disabled === 'function' ? it.disabled() : !!it.disabled);
  const val = (v) => (typeof v === 'function' ? v() : v);

  // ---------- Menu ----------
  class Menu {
    constructor(items, o) {
      this.items = items;
      this.o = o || {};
      this.i = 0;
      this.t = 0;
      this.ensureEnabled(1);
    }
    ensureEnabled(dir) {
      let n = 0;
      while (isDis(this.items[this.i]) && n++ < this.items.length) {
        this.i = (this.i + dir + this.items.length) % this.items.length;
      }
    }
    move(dir) {
      this.i = (this.i + dir + this.items.length) % this.items.length;
      this.ensureEnabled(dir);
      FL.Audio.sfx('menuMove');
    }
    update(dt) {
      this.t += dt;
      if (I.pressed('up')) this.move(-1);
      if (I.pressed('down')) this.move(1);
      const it = this.items[this.i];
      if (it.adjust && !isDis(it)) {
        if (I.pressed('left')) { it.adjust(-1); FL.Audio.sfx('menuMove'); }
        if (I.pressed('right')) { it.adjust(1); FL.Audio.sfx('menuMove'); }
      }
      if (I.pressed('confirm') && !isDis(it) && it.action) {
        FL.Audio.sfx('menuSelect');
        it.action();
        return 'confirm';
      }
      if (I.pressed('back') && this.o.onBack) {
        FL.Audio.sfx('menuBack');
        this.o.onBack();
        return 'back';
      }
      return null;
    }
    draw(g, x, y, o) {
      o = o || {};
      const lh = o.lh || 13;
      const sc = o.scale || 1;
      const align = o.align || 'center';
      const w = o.w || 200;
      this.items.forEach((it, idx) => {
        const sel = idx === this.i;
        const dis = isDis(it);
        const yy = y + idx * lh;
        const label = val(it.label);
        const color = dis ? '#5a5260' : sel ? '#ffd23f' : '#f3efe2';
        const bob = sel && Math.floor(this.t * 4) % 2 ? 1 : 0;
        if (it.value) {
          D.text(g, label, x - w / 2, yy, { color, scale: sc });
          D.text(g, (it.adjust ? '◀ ' : '') + val(it.value) + (it.adjust ? ' ▶' : ''), x + w / 2, yy, { color, align: 'right', scale: sc });
          if (sel) D.text(g, '▶', x - w / 2 - 9 + bob, yy, { color: '#ffd23f', raw: true, scale: sc });
        } else {
          const tx = align === 'center' ? x : x - w / 2;
          D.text(g, label, tx, yy, { color, align, scale: sc });
          if (sel) {
            const tw = align === 'center' ? Math.floor(D.measure(label, sc) / 2) : 0;
            D.text(g, '▶', (align === 'center' ? x - tw : x - w / 2) - 10 + bob, yy, { color: '#ffd23f', raw: true, scale: sc });
          }
        }
        if (sel && it.hint) {
          D.text(g, val(it.hint), x, y + this.items.length * lh + (o.hintGap || 6), { color: '#c9b98a', align: 'center' });
        }
      });
    }
  }
  UI.Menu = Menu;

  // ---------- Instellingen toepassen ----------
  UI.applySettings = function () {
    const s = FL.Settings;
    FL.Audio.setVolumes(s.music / 10, s.sfx / 10, s.amb / 10);
    FL.Audio.setRecorded(s.recorded !== false);
    FL.Save.saveSettings(s);
  };

  UI.toggleFullscreen = function () {
    const stage = document.getElementById('stage');
    // met de webkit-namen erbij voor oudere Safari (Macs van voor 2020)
    const quiet = (p) => { if (p && p.catch) p.catch(() => {}); };
    try {
      if (!UI.isFullscreen()) {
        if (stage.requestFullscreen) quiet(stage.requestFullscreen());
        else if (stage.webkitRequestFullscreen) stage.webkitRequestFullscreen();
      } else if (document.exitFullscreen) {
        quiet(document.exitFullscreen());
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    } catch (e) { /* volledig scherm lukt hier niet: gewoon in het venster verder */ }
  };
  UI.isFullscreen = function () { return !!(document.fullscreenElement || document.webkitFullscreenElement); };

  // ---------- Opties ----------
  const CREDIT_ROWS = 13;
  // Bronvermelding van de echte opnames: CC BY eerst (die moeten genoemd worden), dan muziek, sfeer en effecten.
  UI.soundCredits = function () {
    const D0 = FL.AudioData;
    if (!D0) return [];
    const ord = { muziek: 0, sfeer: 1, effect: 2 };
    return D0.credits.slice().sort((a, b) => ((b.license.indexOf('BY') >= 0) - (a.license.indexOf('BY') >= 0)) || (ord[a.kind] - ord[b.kind]));
  };
  class OptionsMenu {
    constructor(onClose) {
      this.onClose = onClose;
      this.page = 'main';
      this.msg = null;
      this.msgT = 0;
      const S = () => FL.Settings;
      const onoff = (k) => () => (S()[k] ? 'Aan' : 'Uit');
      const toggle = (k) => () => { S()[k] = !S()[k]; UI.applySettings(); };
      this.main = new Menu([
        { label: 'Muziek', value: () => S().music * 10 + '%', adjust: (d) => { S().music = U.clamp(S().music + d, 0, 10); UI.applySettings(); } },
        { label: 'Geluidseffecten', value: () => S().sfx * 10 + '%', adjust: (d) => { S().sfx = U.clamp(S().sfx + d, 0, 10); UI.applySettings(); FL.Audio.sfx('coin'); } },
        { label: 'Sfeergeluid', value: () => S().amb * 10 + '%', adjust: (d) => { S().amb = U.clamp(S().amb + d, 0, 10); UI.applySettings(); } },
        { label: 'Geluidsstijl', value: () => (S().recorded !== false ? 'Opnames' : 'Chiptune'), adjust: () => { S().recorded = S().recorded === false; UI.applySettings(); FL.Audio.sfx('coin'); }, action: () => { S().recorded = S().recorded === false; UI.applySettings(); FL.Audio.sfx('coin'); } },
        { label: 'Geluidsbronnen', disabled: () => !FL.AudioData, action: () => { this.page = 'credits'; this.scroll = 0; } },
        { label: 'Schermschudden', value: onoff('shake'), adjust: toggle('shake'), action: toggle('shake') },
        { label: 'Controller trillen', value: () => (S().rumble !== false ? 'Aan' : 'Uit'), adjust: () => { S().rumble = S().rumble === false; UI.applySettings(); if (S().rumble) I.rumble(0.6, 0.2); }, action: () => { S().rumble = S().rumble === false; UI.applySettings(); if (S().rumble) I.rumble(0.6, 0.2); } },
        { label: 'Schadegetallen', value: onoff('damageNumbers'), adjust: toggle('damageNumbers'), action: toggle('damageNumbers') },
        { label: 'Minimap', value: () => (S().bigMap ? 'Groot, doorzichtig' : 'Klein'), adjust: toggle('bigMap'), action: toggle('bigMap') },
        { label: 'Hints in beeld', value: onoff('showHints'), adjust: toggle('showHints'), action: toggle('showHints') },
        { label: 'Volledig scherm', value: () => (UI.isFullscreen() ? 'Aan' : 'Uit'), action: () => {
          const was = UI.isFullscreen();
          UI.toggleFullscreen();
          // browsers laten volledig scherm alleen toe na een klik of toets, niet na een controllerknop
          if (!was && I.padMode()) setTimeout(() => { if (!UI.isFullscreen()) this.say('Met een controller mag dat niet van de browser: druk op F11.'); }, 300);
        } },
        { label: 'Meekijken', disabled: () => !!window.FL_PUBLIEK, value: () => (window.FL_PUBLIEK ? 'Niet op de website' : S().meekijken ? 'Aan' + (S().kijkNaam ? ' (' + S().kijkNaam + ')' : '') : 'Uit'), adjust: () => { if (FL.Kijk) FL.Kijk.setEnabled(!S().meekijken); }, action: () => { if (FL.Kijk) FL.Kijk.showIntro(); } },
        { label: 'Besturing bekijken', action: () => { this.page = 'controls'; } },
        { label: 'Save exporteren (.json)', disabled: () => !FL.Save.has(), action: () => this.say(FL.Save.exportFile() ? 'Save gedownload.' : 'Geen save om te exporteren.') },
        { label: 'Save importeren (.json)', action: () => FL.Save.importDialog((err, s) => this.say(err ? 'Import mislukt: ' + err.message : 'Save geladen — generatie ' + s.generation + '.')) },
        { label: 'Save wissen', disabled: () => !FL.Save.has(), action: () => { this.page = 'wipe'; this.wipe.i = 1; } },
        { label: 'Terug', action: () => this.onClose() }
      ], { onBack: () => this.onClose() });
      this.wipe = new Menu([
        { label: 'Ja, wis de hele bloedlijn', action: () => { FL.Save.wipe(); this.page = 'main'; this.say('Bloedlijn gewist. De frituur is koud.'); } },
        { label: 'Nee, terug', action: () => { this.page = 'main'; } }
      ], { onBack: () => { this.page = 'main'; } });
    }
    say(m) {
      this.msg = m;
      this.msgT = 3.5;
    }
    update(dt) {
      this.msgT = Math.max(0, this.msgT - dt);
      if (this.page === 'controls') {
        if (I.pressed('back') || I.pressed('confirm')) {
          FL.Audio.sfx('menuBack');
          this.page = 'main';
        }
        return;
      }
      if (this.page === 'credits') {
        const max = Math.max(0, UI.soundCredits().length - CREDIT_ROWS);
        if (I.pressed('down') && this.scroll < max) { this.scroll = Math.min(max, this.scroll + 1); FL.Audio.sfx('menuMove'); }
        if (I.pressed('up') && this.scroll > 0) { this.scroll--; FL.Audio.sfx('menuMove'); }
        if (I.pressed('right')) this.scroll = Math.min(max, this.scroll + CREDIT_ROWS);
        if (I.pressed('left')) this.scroll = Math.max(0, this.scroll - CREDIT_ROWS);
        if (I.pressed('back') || I.pressed('confirm')) {
          FL.Audio.sfx('menuBack');
          this.page = 'main';
        }
        return;
      }
      (this.page === 'wipe' ? this.wipe : this.main).update(dt);
    }
    draw(g) {
      D.dim(g, 0.72);
      D.panel(g, 100, 14, 280, 242);
      if (this.page === 'controls') {
        D.text(g, 'BESTURING', 240, 22, { color: '#ffd23f', align: 'center', scale: 2 });
        // [wat, toetsenbord, controller]; je ziet de kolom van wat je het laatst gebruikte
        const rows = [
          ['Lopen', 'Pijltjes / A D', 'stick / kruistoetsen'],
          ['Springen', 'Spatie / K / Z', 'A'],
          ['Dubbele sprong', 'springen in de lucht', 'springen in de lucht'],
          ['Wokspatel-slag', 'J / X', 'X'],
          ['Pogo-stuiter', 'lucht: OMLAAG + AANVAL', 'lucht: OMLAAG + AANVAL'],
          ['Door plank zakken', 'OMLAAG + SPRINGEN', 'OMLAAG + SPRINGEN'],
          ['Spreuk / wisselen', 'L / C  -  Q', 'B  -  LB'],
          ['Klasse-talent', 'I / V', 'Y'],
          ['Dash', 'Shift / U', 'RB / RT'],
          ['Praten / gebruiken', 'OMHOOG', 'OMHOOG'],
          ['Kaart', 'M / Tab', 'Select'],
          ['Minimap groot / klein', 'N', 'R3'],
          ['Fles drinken (HP / saus)', '1 / 2', 'LT / L3'],
          ['Pauze', 'Esc / P', 'Start'],
          ['Hulp / hitboxes / shader', 'F1 / F3 / F4', null]
        ];
        const col = I.padMode() ? 2 : 1;
        rows.filter((r) => r[col]).forEach((r, i) => {
          D.text(g, r[0], 112, 44 + i * 13, { color: '#f3efe2' });
          D.text(g, r[col], 368, 44 + i * 13, { color: '#c9b98a', align: 'right', raw: true });
        });
        D.text(g, 'Enter / Esc: terug', 240, 240, { color: '#6a6070', align: 'center' });
        return;
      }
      if (this.page === 'credits') {
        D.text(g, 'GELUIDSBRONNEN', 240, 22, { color: '#ffd23f', align: 'center', scale: 2 });
        D.text(g, 'Echte opnames van Freesound, via Openverse.', 240, 40, { color: '#c9b98a', align: 'center' });
        const list = UI.soundCredits();
        for (let i = 0; i < CREDIT_ROWS && this.scroll + i < list.length; i++) {
          const c = list[this.scroll + i], y = 54 + i * 13;
          const fit = (s, w) => { s = String(s || ''); while (s.length > 3 && D.measure(s) > w) s = s.slice(0, -3) + '..'; return s; };
          D.text(g, c.kind, 108, y, { color: c.kind === 'muziek' ? '#ff9ad5' : c.kind === 'sfeer' ? '#7fc8ff' : '#9fe07a' });
          D.text(g, fit(c.title, 112), 146, y, { color: '#f3efe2' });
          D.text(g, fit(c.creator, 50), 266, y, { color: '#c9b98a' });
          D.text(g, c.license, 372, y, { color: c.license.indexOf('BY') >= 0 ? '#ffd23f' : '#6a6070', align: 'right' });
        }
        D.text(g, (this.scroll + 1) + '-' + Math.min(list.length, this.scroll + CREDIT_ROWS) + ' van ' + list.length + '   OMHOOG/OMLAAG scrollen', 240, 226, { color: '#6a6070', align: 'center' });
        D.text(g, 'Met dank aan de makers.  Esc: terug', 240, 240, { color: '#6a6070', align: 'center' });
        return;
      }
      D.text(g, 'OPTIES', 240, 22, { color: '#ffd23f', align: 'center', scale: 2 });
      if (this.page === 'wipe') {
        D.text(g, 'Weet je het zeker? Alle generaties, goud', 240, 80, { align: 'center' });
        D.text(g, 'en upgrades verdwijnen in het frituurvet.', 240, 92, { align: 'center' });
        this.wipe.draw(g, 240, 124, { lh: 16 });
      } else {
        this.main.draw(g, 240, 40, { lh: 11, w: 220 });
      }
      if (this.msgT > 0) {
        D.text(g, this.msg, 240, 240, { color: '#9fe07a', align: 'center', alpha: Math.min(1, this.msgT) });
      }
    }
  }
  UI.OptionsMenu = OptionsMenu;

  // ---------- Pauzemenu ----------
  class PauseMenu {
    constructor(run) {
      this.run = run;
      this.options = null;
      this.confirmQuit = false;
      this.menu = new Menu([
        { label: 'Verder bakken', action: () => this.close() },
        { label: 'Opties', action: () => { this.options = new OptionsMenu(() => { this.options = null; }); } },
        { label: 'Samen spelen', disabled: () => !FL.Coop || !!run.hub, action: () => { this.lobby = new FL.Coop.Lobby(() => { this.lobby = null; }); } },
        { label: 'Erfgenaam opgeven', hint: 'Je erfgenaam sterft; het goud gaat naar de bloedlijn.', action: () => { this.close(); for (const p of (run.allPlayers ? run.allPlayers() : [run.player])) p.die('surrender'); } },
        { label: 'Terug naar titelscherm', hint: 'Deze run telt niet mee.', action: () => { this.close(); FL.Game.change('TITLE_SCREEN', { menu: true }); } }
      ], { onBack: () => this.close() });
    }
    close() { this.run.pause = null; }
    update(dt) {
      if (this.options) {
        this.options.update(dt);
        return;
      }
      if (this.lobby) {
        this.lobby.update(dt);
        return;
      }
      this.menu.update(dt);
    }
    draw(g) {
      if (this.options) {
        this.options.draw(g);
        return;
      }
      if (this.lobby) {
        this.lobby.draw(g);
        return;
      }
      D.dim(g, 0.65);
      D.panel(g, 150, 60, 180, 160);
      D.text(g, 'PAUZE', 240, 70, { color: '#ffd23f', align: 'center', scale: 2 });
      const run = this.run;
      D.text(g, run.heir.name, 240, 92, { color: '#f3efe2', align: 'center' });
      D.text(g, FL.Heirs.className(run.heir) + ' - ' + U.formatTime(run.time), 240, 102, { color: '#8a8090', align: 'center' });
      const tr = run.heir.traits || [];
      if (tr.length) D.text(g, tr.map((id) => FL.TraitDefs[id].name).join(' + '), 240, 209, { color: '#ff9a6a', align: 'center' });
      this.menu.draw(g, 240, 118, { lh: 14 });
    }
  }
  UI.PauseMenu = PauseMenu;

  // ---------- Dialoog ----------
  class Dialog {
    constructor(speaker, lines, o) {
      o = o || {};
      this.speaker = speaker;
      this.lines = lines;
      this.owner = o.owner || null;
      this.color = o.color || '#ffd23f';
      this.onDone = o.onDone || null;
      this.idx = 0;
      this.chars = 0;
      this.done = false;
      this.t = 0;
      this.talkT = 0;
    }
    get line() { return this.lines[this.idx] || ''; }
    update(dt) {
      this.t += dt;
      const before = Math.floor(this.chars);
      this.chars = Math.min(this.line.length, this.chars + dt * 55);
      if (Math.floor(this.chars) > before) {
        this.talkT -= dt;
        if (this.talkT <= 0) { FL.Audio.sfx('talk'); this.talkT = 0.07; }
      }
      if (this.t > 0.1 && (I.pressed('confirm') || I.pressed('attack') || I.pressed('jump') || I.pressed('up') || I.pressed('back'))) {
        if (this.chars < this.line.length) {
          this.chars = this.line.length;
        } else if (this.idx < this.lines.length - 1) {
          this.idx++;
          this.chars = 0;
          FL.Audio.sfx('menuMove');
        } else {
          this.done = true;
          if (this.onDone) this.onDone();
        }
      }
    }
    draw(g) {
      const x = 24, y = 200, w = 432, h = 62;
      D.panel(g, x, y, w, h);
      const tw = Math.max(70, D.measure(this.speaker) + 16);
      D.panel(g, x + 8, y - 11, tw, 15, { fill: 'rgba(70,44,24,0.97)' });
      D.text(g, this.speaker, x + 16, y - 7, { color: this.color, outline: false });
      // de tekst-transformatie (DYSLEXIA) op de hele regel, zodat letters niet verspringen tijdens het typen
      const full = D.textTransform(this.line);
      const shown = full.slice(0, Math.floor(this.chars));
      const lines = D.wrap(this.line, w - 20);
      let used = 0;
      lines.forEach((ln, i) => {
        const part = shown.slice(used, used + ln.length);
        used += ln.length + 1;
        D.text(g, part, x + 10, y + 10 + i * 11, { color: '#f3efe2', outline: false, shadow: '#111118', raw: true });
      });
      if (this.chars >= this.line.length && Math.floor(this.t * 3) % 2 === 0) {
        D.text(g, this.idx < this.lines.length - 1 ? '▼' : '■', x + w - 12, y + h - 13, { color: '#ffd23f', raw: true });
      }
    }
  }
  UI.Dialog = Dialog;

  // ---------- Banner (kamernaam / spreuknaam) ----------
  UI.drawBanner = function (g, b) {
    if (!b) return;
    const t = b.t;
    const a = t < 0.3 ? t / 0.3 : t > b.dur - 0.5 ? Math.max(0, (b.dur - t) / 0.5) : 1;
    if (a <= 0) return;
    const y = b.y || 52;
    const slide = Math.round((1 - U.easeOutCubic(Math.min(1, t / 0.3))) * 16);
    // donkere band met geditherde randen
    g.save();
    g.globalAlpha = Math.round(a * 4) / 4;
    const h = b.sub ? 34 : 24;
    g.fillStyle = 'rgba(8,5,12,0.8)';
    g.fillRect(90, y - 6, 300, h);
    for (let i = 0; i < 24; i++) {
      for (let j = 0; j < h; j += 2) {
        if (FL.Pix.bayer(i, j) < i / 24) {
          g.fillRect(90 - 24 + i, y - 6 + j + (i & 1), 1, 1);
          g.fillRect(390 + 23 - i, y - 6 + j + (i & 1), 1, 1);
        }
      }
    }
    g.fillStyle = '#9a7440';
    g.fillRect(110, y - 6, 260, 1);
    g.fillRect(110, y - 7 + h, 260, 1);
    g.restore();
    D.text(g, b.title, 240 + slide, y, { color: b.color || '#ffd23f', align: 'center', alpha: a, scale: 2, shadow: '#5a1010' });
    if (b.sub) D.text(g, b.sub, 240 - slide, y + 18, { color: '#f3efe2', align: 'center', alpha: a });
  };

  FL.UI = UI;
})(window.FL = window.FL || {});
