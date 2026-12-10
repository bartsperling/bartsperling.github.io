// Frietchinees Legacy — states/lineage.js
// LINEAGE_SELECTION: na elke dood kies je één van drie kinderen als nieuwe erfgenaam. Links de
// stamboom (de laatste voorouders met klasse en doodsoorzaak), rechts drie portretten op een
// sokkel en daaronder alles over de gekozen erfgenaam: generatie, familiegeschiedenis, klasse +
// talent, spreuk, stats (HP, MP, Kracht, Int, Pantser, Crit) en de genetische afwijkingen met uitleg.
(function (FL) {
  'use strict';
  const U = FL.U;
  const D = FL.Draw;
  const I = FL.Input;
  const Pix = FL.Pix;

  const FRAME = { x0: 152, y: 34, w: 102, h: 96, gap: 6 };
  const DETAIL = { x: 148, y: 134, w: 328, h: 124 };

  // Tekst afkappen op een maximale breedte (met '..').
  function fit(text, maxW, scale) {
    let s = String(text);
    if (D.measure(s, scale) <= maxW) return s;
    while (s.length > 1 && D.measure(s + '..', scale) > maxW) s = s.slice(0, -1);
    return s.trim() + '..';
  }

  class LineageState {
    enter(params) {
      this.t = 0;
      this.sel = 1;
      this.chosen = -1;
      this.chosenT = 0;
      // de state wordt hergebruikt: zonder reset bleef de stamboom vanaf generatie 3 hangen na het kiezen
      this.leaving = false;
      this.save = FL.Save.load() || FL.Save.fresh();
      if (!Array.isArray(this.save.candidates) || this.save.candidates.length !== 3 ||
          this.save.candidates[0].generation !== this.save.generation) {
        this.save.candidates = FL.Heirs.candidates(this.save);
        FL.Save.write(this.save);
      }
      this.syncUpgrades();
      this.bg = this.buildBackdrop();
      this.particles = new FL.Particles();
      this.scroll = 0;
      this.maxScroll = 0;
      FL.Audio.playMusic((params && params.music) || 'death');
    }

    get heirs() { return this.save.candidates; }

    // Landhuis-upgrades (of de test-schakelaar T) bijwerken op de kandidaten.
    syncUpgrades() {
      for (const h of this.save.candidates) {
        const up = FL.Heirs.isUpgraded(this.save, h.classId);
        if (up === h.upgraded) continue;
        h.upgraded = up;
        if (h.classId === 'sausmagier') {
          const all = FL.ClassSpells.sausmagier;
          if (up && h.spellPool.length < 4) h.spellPool.push(all.find((id) => !h.spellPool.includes(id)));
          if (!up && h.spellPool.length > 3) h.spellPool.length = 3;
        }
      }
    }

    // Statische achtergrond: donkere voorouderzaal met bakstenen, portretlijsten en kaarslicht.
    buildBackdrop() {
      const c = Pix.canvas(480, 270);
      const p = new Pix.Painter(c);
      for (let y = 0; y < 270; y++) {
        const k = y / 270;
        p.rect(0, y, 480, 1, k < 0.5 ? '#160f1e' : '#120c18');
      }
      // bakstenen
      for (let y = 0; y < 270; y += 8) {
        const off = (y / 8) % 2 ? 0 : 8;
        for (let x = -16; x < 480; x += 16) {
          const sh = FL.hash2(x, y, 7) % 3;
          p.rect(x + off + 1, y + 1, 14, 6, ['#1d1526', '#1a1322', '#20172a'][sh]);
        }
      }
      // gordijnen links en rechts van de kinderen
      for (const x0 of [146, 474]) {
        for (let i = 0; i < 6; i++) p.vl(x0 + (i % 3), 0, 30 + (i % 2) * 6, i % 2 ? '#6a1418' : '#8a1a20');
      }
      // vloer
      p.rect(0, 256, 480, 14, '#0c0810');
      p.hl(0, 479, 256, '#2a1f30');
      return c;
    }

    update(dt) {
      this.t += dt;
      if (Math.random() < dt * 5) {
        this.particles.add({ x: U.rand(300, 950), y: U.rand(60, 260), vx: U.rand(-8, 8), vy: U.rand(-20, -8), life: U.rand(2, 4),
          size: 2, size2: 2, color: '#ffd86a', glow: true });
      }
      this.particles.update(dt, null);

      if (this.chosen >= 0) {
        this.chosenT += dt;
        if (this.chosenT > 1.1 && !this.leaving) {
          this.leaving = true;
          FL.Game.change('MANOR_HUB', { heir: this.heirs[this.chosen] });
        }
        return;
      }
      if (I.pressed('left')) { this.sel = (this.sel + 2) % 3; FL.Audio.sfx('menuMove'); }
      if (I.pressed('right')) { this.sel = (this.sel + 1) % 3; FL.Audio.sfx('menuMove'); }
      // omhoog = verder terug in de stamboom (oudere voorouders staan bovenaan), omlaag = terug naar nu
      if (I.pressed('up') && this.scroll < this.maxScroll) { this.scroll++; FL.Audio.sfx('pageTurn'); }
      if (I.pressed('down') && this.scroll > 0) { this.scroll--; FL.Audio.sfx('pageTurn'); }
      // Herkansing (landgoed-upgrade): één keer per generatie drie nieuwe kinderen
      if (I.pressed('reroll') && this.canReroll()) {
        FL.Save.update((s) => {
          s.rerollGen = s.generation;
          s.candidates = FL.Heirs.candidates(s, true);
        });
        this.save = FL.Save.load();
        this.syncUpgrades();
        FL.Save.write(this.save);
        FL.Audio.sfx('pageTurn');
        this.particles.burst(480, 160, { n: 40, speed: [60, 220], life: [0.4, 0.9], size: [2, 4], size2: 1, color: ['#9fe07a', '#fff6c0'], glow: true, gravity: 120 });
      }
      if (I.pressed('back')) {
        FL.Audio.sfx('menuBack');
        FL.Game.change('TITLE_SCREEN', { menu: true });
        return;
      }
      if (this.t > 0.4 && (I.pressed('confirm') || I.pressed('attack'))) this.choose(this.sel);
    }

    canReroll() {
      return this.chosen < 0 && FL.Meta.totals(this.save).reroll && this.save.rerollGen !== this.save.generation;
    }

    choose(i) {
      const h = this.heirs[i];
      this.chosen = i;
      this.chosenT = 0;
      FL.Audio.sfx('heirPick');
      FL.Save.update((s) => {
        s.currentHeir = h;
        s.candidates = null;
      });
      const fx = FRAME.x0 + i * (FRAME.w + FRAME.gap) + FRAME.w / 2;
      this.particles.burst(fx * 2, (FRAME.y + 70) * 2, { n: 30, speed: [80, 260], life: [0.4, 0.9], size: [2, 4], size2: 1, color: ['#ffd23f', '#fff6c0', '#ffffff'], glow: true, gravity: 200 });
    }

    // ---------- tekenen ----------
    render(g, ui) {
      g.drawImage(this.bg, 0, 0);
      // kaarslicht achter de portretten
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        const x = FRAME.x0 + i * (FRAME.w + FRAME.gap) + FRAME.w / 2;
        const f = 0.5 + 0.5 * Math.sin(this.t * 3 + i * 2);
        g.globalAlpha = (i === this.sel ? 0.55 : 0.25) + Math.round(f * 2) * 0.05;
        Pix.drawP(g, Pix.light(46, '#ff9a3a'), x, FRAME.y + 60);
      }
      g.restore();
      this.particles.draw(g);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      this.renderUI(ui);
    }

    renderUI(g) {
      const s = this.save;
      D.text(g, 'DE STAMBOOM', 240, 4, { color: '#ffd23f', align: 'center', scale: 2, shadow: '#5a1010' });
      D.text(g, 'Generatie ' + s.generation + (s.ngPlus ? ' (NG+' + s.ngPlus + ')' : '') + ' kiest een erfgenaam   -   ' + s.graveyard.filter((a) => !a.victory).length + ' voorouders gevallen   -   ' + s.gold + ' goud',
        240, 22, { color: '#c9b98a', align: 'center' });
      this.drawTree(g);
      for (let i = 0; i < 3; i++) this.drawCandidate(g, i);
      this.drawDetail(g, this.heirs[this.sel]);
      const hint = 'Pijltjes: kiezen   Enter: deze erfgenaam   Esc: titelscherm' + (this.canReroll() ? '   R: Herkansing (nieuwe kinderen)' : '');
      D.text(g, hint, 240, 261, { color: '#6a6070', align: 'center' });
    }

    // Stamboom: de laatste voorouders, van oud naar nieuw, verbonden door een stam.
    drawTree(g) {
      const x = 4, y = 34, w = 140, h = 224;
      D.panel(g, x, y, w, h, { style: 'paper' });
      const all = this.save.graveyard;
      const tx = x + 16, tx2 = tx + 14, maxW = w - (tx2 - x) - 6;
      const top = y + 18, bottom = y + h - 22;
      // rijhoogte per voorouder hangt af van de doodsoorzaak (1-3 regels)
      // een winnaar krijgt een kroontje in plaats van een kruisje
      const causeOf = (a) => D.wrap(a.victory ? '* Redde Frietopolis: bracht de Mega-Mosterdkroket terug' : '+ ' + (a.causeText || 'Onbekend'), maxW).slice(0, 3);
      const rowHOf = (a) => Math.max(32, 20 + causeOf(a).length * 9) + 3;
      // van nieuw naar oud vullen tot het paneel vol is; omhoog scrollt verder terug
      this.scroll = Math.min(this.scroll, Math.max(0, all.length - 1));
      const end = all.length - this.scroll;
      const list = [];
      let used = 0;
      for (let i = end - 1; i >= 0; i--) {
        const rh = rowHOf(all[i]);
        if (list.length && used + rh > bottom - top) break;
        list.unshift(all[i]);
        used += rh;
      }
      const older = end - list.length;
      this.maxScroll = older > 0 ? this.scroll + 1 : this.scroll;
      D.text(g, 'VOOROUDERS', older > 0 ? x + 8 : x + w / 2, y + 6, { color: '#5a3a1a', align: older > 0 ? 'left' : 'center', outline: false });
      if (older > 0) D.text(g, '▲ ' + older + ' ouder', x + w - 8, y + 6, { color: '#8a6a3a', align: 'right', outline: false, raw: true });
      if (this.scroll > 0) D.text(g, '▼ ' + this.scroll + ' nieuwer', x + w - 8, bottom + 4, { color: '#8a6a3a', align: 'right', outline: false, raw: true });
      // de stam
      g.fillStyle = '#6a4a28';
      g.fillRect(tx - 1, top + 4, 3, Math.max(0, used - 4));
      g.fillStyle = '#8a6a3a';
      g.fillRect(tx - 1, top + 4, 1, Math.max(0, used - 4));
      let ry = top;
      list.forEach((a) => {
        const rh = rowHOf(a);
        // mini-portret op de stam
        const pal = FL.Heirs.palette({ classId: a.classId, palette: a.palette });
        const fr = FL.Sprites.hero(pal).idle[0];
        g.fillStyle = '#c8b88a';
        g.fillRect(tx - 11, ry + 2, 22, 26);
        g.fillStyle = '#8a6a3a';
        g.fillRect(tx - 11, ry + 2, 22, 1);
        g.save();
        g.beginPath();
        g.rect(tx - 10, ry + 3, 20, 24);
        g.clip();
        g.globalAlpha = 0.85;
        Pix.drawP(g, fr, tx, ry + 32);
        g.restore();
        D.text(g, fit(a.generation + '. ' + a.name, maxW), tx2, ry + 2, { color: '#2a2433', outline: false });
        const cname = FL.Heirs.className({ classId: a.classId, upgraded: a.upgraded, gender: a.gender || 'm' });
        D.text(g, fit(cname, maxW), tx2, ry + 11, { color: '#5a3a1a', outline: false });
        causeOf(a).forEach((ln, k) => D.text(g, ln, tx2, ry + 20 + k * 9, { color: '#8a2a1a', outline: false }));
        ry += rh;
      });
      // takken naar de drie kinderen (alleen als de nieuwste voorouder in beeld is)
      if (this.scroll === 0) {
        const by = top + used;
        g.fillStyle = '#6a4a28';
        g.fillRect(tx - 1, by - 2, 3, 8);
        g.fillRect(tx - 1, by + 5, x + w - tx - 4, 3);
        D.text(g, 'jouw kinderen ▶', x + w - 8, by + 12, { color: '#5a3a1a', align: 'right', outline: false, raw: true });
      }
    }

    drawCandidate(g, i) {
      const h = this.heirs[i];
      const x = FRAME.x0 + i * (FRAME.w + FRAME.gap), y = FRAME.y, w = FRAME.w, fh = FRAME.h;
      const sel = i === this.sel;
      const chosen = i === this.chosen;
      D.panel(g, x, y, w, fh, { style: sel ? 'dark' : 'stone', alpha: this.chosen >= 0 && !chosen ? 0.5 : 1 });
      if (sel && this.chosen < 0 && Math.floor(this.t * 3) % 2 === 0) {
        g.fillStyle = '#ffd23f';
        g.fillRect(x + 2, y - 1, w - 4, 1);
        g.fillRect(x + 2, y + fh, w - 4, 1);
      }
      // sokkel
      const cx = x + w / 2, feet = y + 70;
      g.fillStyle = D.OUT;
      g.fillRect(cx - 22, feet, 44, 6);
      g.fillStyle = '#6a5e80';
      g.fillRect(cx - 21, feet + 1, 42, 4);
      g.fillStyle = '#948aa8';
      g.fillRect(cx - 21, feet + 1, 42, 1);
      // portret (schaal volgt DWARFISM / GIGANTISM)
      const flags = FL.TraitSystem.flags(h);
      const sc = Math.min(2.3, 2 * flags.scale);
      const pal = FL.Heirs.palette(h);
      const frames = FL.Sprites.hero(pal);
      const jump = chosen ? Math.max(0, Math.sin(Math.min(1, this.chosenT * 2.2) * Math.PI)) * 14 : 0;
      const set = frames[chosen ? 'cast' : 'idle'];
      const fr = set[sel ? Math.floor(this.t * 5) % set.length : 0];
      g.save();
      g.beginPath();
      g.rect(x + 3, y + 3, w - 6, fh - 6);
      g.clip();
      if (FL.ClassDefs[h.classId].flies) {
        const wk = FL.Sprites.get('wing' + (Math.floor(this.t * 6) % 3));
        g.save();
        g.translate(Math.round(cx), Math.round(feet - jump));
        g.scale(sc, sc);
        g.drawImage(wk.img, -6 - wk.ox, -22 - wk.oy);
        g.scale(-1, 1);
        g.drawImage(wk.img, -2 - wk.ox, -23 - wk.oy);
        g.restore();
      }
      g.save();
      g.translate(Math.round(cx), Math.round(feet - jump));
      g.scale(sc, sc);
      g.drawImage(fr.img, -fr.ox, -fr.oy);
      this.drawHeadgear(g, h);
      g.restore();
      g.restore();
      // naam + klasse onder de sokkel
      const cname = FL.Heirs.className(h);
      D.text(g, fit(h.name, w - 8), cx, y + 77, { color: sel ? '#ffd23f' : '#f3efe2', align: 'center' });
      D.text(g, fit(cname, w - 8), cx, y + 86, { color: '#c9b98a', align: 'center' });
      // trait-icoontjes rechtsboven in de lijst
      h.traits.forEach((id, k) => Pix.drawP(g, FL.Sprites.traitIcon(id), x + w - 11 - k * 13, y + 10));
      // spreuk-icoon linksboven
      FL.Spells.drawIcon(g, h.spellId, x + 13, y + 13);
    }

    drawHeadgear(g, h) {
      let name = null, lift = 5;
      if (h.classId === 'kroketkrijger' && h.upgraded) name = 'kingCrown';
      else if (h.classId === 'vlekgeest' && h.upgraded) name = 'lichCrown';
      else if (h.classId === 'wokshinobi') { name = 'headband'; lift = 2; }
      else if (h.classId === 'corgiverrader') { name = 'corgiEars'; lift = 4; }
      if (!name) return;
      const a = FL.Sprites.get(name);
      g.drawImage(a.img, 1 - a.ox, -24 - a.oy - lift);
    }

    drawDetail(g, h) {
      const { x, y, w, h: ph } = DETAIL;
      D.panel(g, x, y, w, ph);
      const cls = FL.ClassDefs[h.classId];
      const stats = FL.Stats.compute(h, FL.Meta.totals(this.save).bonus);
      // ---- linker kolom: wie is het ----
      const lx = x + 8, lw = 158;
      let ly = y + 6;
      D.text(g, fit(h.name + ' ' + h.epithet, lw), lx, ly, { color: '#ffd23f' });
      ly += 10;
      D.text(g, 'Generatie ' + h.generation + ' - ' + (h.gender === 'f' ? 'dochter' : 'zoon'), lx, ly, { color: '#8a8090' });
      ly += 11;
      // eerst uitrekenen hoeveel plek de traits nodig hebben; de geschiedenis krijgt de rest
      let traitH = 9;
      if (h.traits.length) {
        traitH = 0;
        for (const id of h.traits) traitH += 10 + Math.min(2, D.wrap(FL.TraitDefs[id].desc, lw - 6).length) * 9;
      }
      const histEnd = y + ph - 6 - traitH - 5;
      const hist = [];
      for (const line of h.history) for (const ln of D.wrap(line, lw)) hist.push(ln);
      for (let i = 0; i < hist.length && ly + 9 <= histEnd; i++) {
        const last = i < hist.length - 1 && ly + 18 > histEnd;
        D.text(g, last ? fit(hist[i] + '..', lw) : hist[i], lx, ly, { color: '#c9b98a', outline: false, shadow: '#111118' });
        ly += 9;
      }
      // genetische afwijkingen
      ly = histEnd + 5;
      D.rule(g, lx, lx + lw, ly - 3, '#5a4a60');
      if (!h.traits.length) {
        D.text(g, 'Geen genetische afwijkingen.', lx, ly, { color: '#8a8090' });
      } else {
        for (const id of h.traits) {
          const t = FL.TraitDefs[id];
          Pix.drawP(g, FL.Sprites.traitIcon(id), lx + 5, ly + 3);
          D.text(g, t.name, lx + 13, ly, { color: '#ff9a6a' });
          ly += 9;
          const lines = D.wrap(t.desc, lw - 6).slice(0, 2);
          for (const ln of lines) {
            D.text(g, ln, lx + 6, ly, { color: '#f3efe2', outline: false, shadow: '#111118' });
            ly += 9;
          }
          ly += 1;
        }
      }
      // ---- rechter kolom: klasse, talent, spreuk, stats ----
      const rx = x + 174, rw = w - 182;
      let ry = y + 5;
      g.fillStyle = '#5a4a60';
      g.fillRect(rx - 6, y + 6, 1, ph - 12);
      const cname = FL.Heirs.className(h);
      D.text(g, cname, rx, ry, { color: '#ffd23f' });
      if (h.upgraded) D.text(g, 'landhuis-upgrade', rx + D.measure(cname) + 6, ry, { color: '#9fe07a' });
      if (cls.secret) D.text(g, 'GEHEIM', rx + rw, ry, { color: '#e3a72f', align: 'right' });
      ry += 10;
      Pix.drawP(g, FL.Sprites.talentIcon(cls.talent), rx + 8, ry + 7);
      D.text(g, fit(cls.talentName, rw - 22), rx + 19, ry + 4, { color: '#9fe07a' });
      ry += 16;
      const info = D.wrap(FL.Talents.INFO[cls.talent], rw).slice(0, 3);
      for (const ln of info) {
        D.text(g, ln, rx, ry, { color: '#f3efe2', outline: false, shadow: '#111118' });
        ry += 9;
      }
      ry = y + 5 + 10 + 16 + 27 + 1;
      // spreuk(en)
      const pool = h.spellPool && h.spellPool.length > 1 ? h.spellPool : [h.spellId];
      pool.forEach((id, k) => FL.Spells.drawIcon(g, id, rx + 8 + k * 19, ry + 8));
      const sd = FL.SpellDefs[h.spellId];
      const labelW = rw - pool.length * 19 - 4;
      let spellLabel = pool.length > 1 ? 'sausrek (' + pool.length + ')' : sd.name + ' (' + sd.mp + ' MP)';
      if (pool.length === 1 && D.measure(spellLabel) > labelW) spellLabel = sd.name;
      D.text(g, fit(spellLabel, rw - pool.length * 19 - 4), rx + pool.length * 19 + 2, ry + 5, { color: '#9fd0ff' });
      ry += 18;
      // stats
      const cells = [
        ['HP', stats.maxHP, '#ff6a6a'], ['MP', stats.maxMP, '#7fb4ff'],
        ['Kracht', stats.str, '#ffb06a'], ['Int', stats.int, '#c9a0ff'],
        ['Pantser', stats.armor, '#cfd3e0'], ['Crit', Math.round(stats.crit * 100) + '% x' + stats.critDmg.toFixed(2).replace(/0$/, ''), '#ffd23f']
      ];
      cells.forEach(([k, v, col], n) => {
        const cx = rx + (n % 2) * Math.floor(rw / 2), cy = ry + Math.floor(n / 2) * 9;
        D.text(g, k, cx, cy, { color: '#8a8090' });
        D.text(g, String(v), cx + Math.floor(rw / 2) - 8, cy, { color: col, align: 'right' });
      });
      const extra = [];
      if (stats.goldMult > 1) extra.push('+' + Math.round((stats.goldMult - 1) * 100) + '% goud');
      if (stats.manaLeech > 0) extra.push(Math.round(stats.manaLeech * 100) + '% schade > MP');
      if (stats.mpOnKill > 0) extra.push('+' + stats.mpOnKill + ' MP per kill');
      if (stats.hpPerKill > 0) extra.push('+' + stats.hpPerKill + ' HP per kill');
      if (stats.mpRegen > 0) extra.push('+' + stats.mpRegen + ' MP/s');
      if (cls.forceNoCrit) extra.push('nooit knisperend');
      if (extra.length) D.text(g, fit(extra.join(', '), rw), rx, ry + 27, { color: '#9fe07a' });
    }

    getFX() { return { vignette: 1.2 }; }
  }

  FL.States = FL.States || {};
  FL.States.Lineage = LineageState;
})(window.FL = window.FL || {});
