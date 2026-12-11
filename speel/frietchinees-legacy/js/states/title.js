// Frietchinees Legacy — states/title.js
// TITLE_SCREEN: geanimeerd Mayonaiseslot boven Frietopolis met regen, onweer, rokende
// frituurschoorstenen en de Frietchinees op de heuvel. Menu: Nieuwe Legacy / Legacy
// Voortzetten / Opties, plus de proloog bij een nieuwe bloedlijn.
(function (FL) {
  'use strict';
  const U = FL.U;
  const D = FL.Draw;
  const I = FL.Input;
  const S = FL.Sprites;

  class TitleState {
    enter(params) {
      this.bd = FL.Backdrops.title();
      this.t = 0;
      this.phase = params && params.menu && FL.Audio.ready ? 'menu' : 'press';
      this.options = null;
      this.prologueIdx = 0;
      this.prologueChars = 0;
      this.flash = 0;
      this.lightningT = U.rand(2.5, 5);
      this.bolt = null;
      this.particles = new FL.Particles();
      this.rain = [];
      for (let i = 0; i < 150; i++) this.rain.push(this.newDrop(true));
      this.clouds = [];
      for (let i = 0; i < 6; i++) {
        const w = U.randInt(70, 130), h = U.randInt(18, 30);
        this.clouds.push({ x: U.rand(-140, 480), y: U.rand(10, 110), v: U.rand(3, 9), img: FL.Backdrops.cloud(w, h, 900 + i), w });
      }
      this.buildMenu();
      FL.Audio.playMusic('title');
    }

    buildMenu() {
      const save = FL.Save.load();
      this.save = save;
      this.menu = new FL.UI.Menu([
        { label: 'Nieuwe Legacy', hint: 'Begin een nieuwe bloedlijn van de Frietchinees.',
          action: () => { if (FL.Save.has()) this.phase = 'confirmNew'; else this.startNew(); } },
        { label: 'Legacy Voortzetten', disabled: () => !this.save,
          hint: () => (this.save ? (this.save.currentHeir ? `${this.save.currentHeir.name} wacht in het kasteel` : `Generatie ${this.save.generation}${this.save.ngPlus ? " · Nieuw Spel+ " + this.save.ngPlus : ""} · ${this.save.graveyard.length} gevallen · ${this.save.gold} goud`) : 'Nog geen bloedlijn gevonden.'),
          action: () => this.continueLegacy() },
        { label: 'Samen spelen', hint: () => (FL.Coop && FL.Coop.count() > 1 ? FL.Coop.count() + ' spelers klaar. Start je spel hierboven.' : 'Met twee of drie: maak een code of pak er een controller bij.'),
          action: () => { this.lobby = new FL.Coop.Lobby(() => { this.lobby = null; }); } },
        { label: 'Meedoen met een code', hint: 'Speel mee in het spel van een vriend.',
          action: () => { FL.Coop.openEntry(); this.phase = 'join'; } },
        { label: 'Opties', action: () => { this.options = new FL.UI.OptionsMenu(() => { this.options = null; this.buildMenu(); this.menu.i = 4; }); } }
      ]);
      this.confirm = new FL.UI.Menu([
        { label: 'Ja, begin opnieuw', action: () => this.startNew() },
        { label: 'Nee', action: () => { this.phase = 'menu'; } }
      ], { onBack: () => { this.phase = 'menu'; } });
      this.confirm.i = 1;
    }

    startNew() {
      const s = FL.Save.fresh();
      s.currentHeir = FL.Heirs.founder(1);
      FL.Save.write(s);
      this.save = s;
      this.phase = 'prologue';
      this.prologueIdx = 0;
      this.prologueChars = 0;
    }

    // Een erfgenaam die nog leeft (run afgebroken via het titelscherm) staat weer op het voorhof;
    // anders kies je in de stamboom een van de drie kinderen.
    continueLegacy() {
      const s = FL.Save.load();
      if (!s) return;
      if (s.currentHeir) FL.Game.change('MANOR_HUB', { heir: s.currentHeir });
      else FL.Game.change('LINEAGE_SELECTION', {});
    }

    onChessButton(p) { return p.x >= 454 && p.x < 476 && p.y >= 244 && p.y < 268; }
    // v1.2: twee testknopjes ernaast, voor het louche mannetje (kaart) en het hongerige mannetje (ei)
    testButton(p) {
      if (p.y < 244 || p.y >= 268) return null;
      if (p.x >= 454 && p.x < 476) return 'schaak';
      if (p.x >= 430 && p.x < 452) return 'kaart';
      if (p.x >= 406 && p.x < 428) return 'ei';
      return null;
    }

    newDrop(anyY) {
      return { x: U.rand(-60, 520), y: anyY ? U.rand(-270, 270) : U.rand(-40, -5), v: U.rand(340, 480), l: U.randInt(4, 7) };
    }

    update(dt) {
      this.t += dt;
      this.flash = Math.max(0, this.flash - dt * 2.5);

      // weer (pixelcoördinaten)
      for (const d of this.rain) {
        d.y += d.v * dt;
        d.x -= d.v * 0.25 * dt;
        if (d.y > 270) Object.assign(d, this.newDrop(false));
      }
      for (const c of this.clouds) {
        c.x += c.v * dt;
        if (c.x > 490) c.x = -c.w - 20;
      }
      this.lightningT -= dt;
      if (this.lightningT <= 0) {
        this.lightningT = U.rand(5, 10);
        this.flash = 1;
        const pts = [[U.randInt(300, 440), 0]];
        let x = pts[0][0], y = 0;
        while (y < 86) { y += U.randInt(7, 15); x += U.randInt(-11, 11); pts.push([x, y]); }
        this.bolt = { pts, t: 0.22 };
        setTimeout(() => FL.Audio.sfx('thunder'), 180);
      }
      if (this.bolt) {
        this.bolt.t -= dt;
        if (this.bolt.t <= 0) this.bolt = null;
      }
      // rook uit frituurschoorstenen (deeltjes werken in wereldeenheden = 2x pixels)
      for (const [cx, cy] of this.bd.city.chimneys) {
        if (Math.random() < dt * 2.2) {
          this.particles.add({ x: cx + U.rand(-3, 3), y: cy, vx: U.rand(6, 18), vy: U.rand(-30, -18), life: U.rand(2, 3.5),
            size: U.rand(4, 6), size2: U.rand(10, 16), color: '#4a3a58', alpha: 0.75, drag: 0.2 });
        }
      }
      // vet-vuurvliegjes boven de heuvel
      if (Math.random() < dt * 3) {
        this.particles.add({ x: U.rand(0, 420), y: U.rand(400, 520), vx: U.rand(-10, 10), vy: U.rand(-18, -6), life: U.rand(2, 4),
          size: 2, size2: 2, color: '#ffd86a', glow: true });
      }
      this.particles.update(dt, null);

      if (this.options) {
        this.options.update(dt);
        return;
      }
      if (this.lobby) {
        this.lobby.update(dt);
        return;
      }
      // v1.3: de code intypen om bij een vriend mee te spelen
      if (this.phase === 'join') {
        FL.Coop.padEntry();
        const en = FL.Coop.entry;
        if (!en || en.result === 'terug') { FL.Coop.entry = null; this.phase = 'menu'; FL.Audio.sfx('menuBack'); }
        else if (en.result === 'ok') {
          FL.Coop.entry = null;
          this.phase = 'starting';
          FL.Audio.sfx('menuSelect');
          FL.Game.change('COOP_GUEST', { code: en.code });
        }
        return;
      }
      // het kleine schaakknopje rechtsonder: test het paasei van vlak voor de eindbaas
      if ((this.phase === 'press' || this.phase === 'menu') && FL.Game.clickAt && this.testButton(FL.Game.clickAt)) {
        const spel = this.testButton(FL.Game.clickAt);
        FL.Game.consumeClickAt();
        FL.Audio.init();
        FL.Audio.sfx('menuSelect');
        FL.Game.change('SCHAAK_TEST', { spel });
        return;
      }
      switch (this.phase) {
        case 'press':
          if ((I.anyPressed() || FL.Game.consumeClick()) && this.t > 0.3) {
            FL.Audio.init();
            FL.Audio.sfx('menuSelect');
            this.phase = 'menu';
          }
          break;
        case 'menu':
          this.menu.update(dt);
          break;
        case 'confirmNew':
          this.confirm.update(dt);
          break;
        case 'prologue': {
          const line = FL.Lore.prologue[this.prologueIdx];
          this.prologueChars = Math.min(line.length, this.prologueChars + dt * 50);
          if (I.pressed('back')) {
            this.finishPrologue();
          } else if (I.pressed('confirm') || I.pressed('attack')) {
            if (this.prologueChars < line.length) this.prologueChars = line.length;
            else if (this.prologueIdx < FL.Lore.prologue.length - 1) {
              this.prologueIdx++;
              this.prologueChars = 0;
              FL.Audio.sfx('menuMove');
            } else this.finishPrologue();
          }
          break;
        }
      }
    }

    finishPrologue() {
      this.phase = 'starting';
      FL.Audio.sfx('menuSelect');
      FL.Game.change('CASTLE_RUN', { heir: this.save.currentHeir || FL.Heirs.founder(1) });
    }

    render(g, ui) {
      const bd = this.bd;
      const P = FL.Pix;
      g.drawImage(bd.sky, 0, 0);
      for (const c of this.clouds) g.drawImage(c.img, Math.round(c.x), Math.round(c.y));
      // bliksemschicht: 1px kern met een 1px gloed eromheen
      if (this.bolt) {
        const pt = new P.Painter(g.canvas);
        for (let i = 1; i < this.bolt.pts.length; i++) {
          const [x0, y0] = this.bolt.pts[i - 1], [x1, y1] = this.bolt.pts[i];
          pt.line(x0, y0, x1, y1, '#8ab8ff', 3);
        }
        for (let i = 1; i < this.bolt.pts.length; i++) {
          const [x0, y0] = this.bolt.pts[i - 1], [x1, y1] = this.bolt.pts[i];
          pt.line(x0, y0, x1, y1, '#fffbe0', 1);
        }
      }
      g.drawImage(bd.city.img, 0, 0);
      g.drawImage(bd.castleNight, 0, 0);
      if (this.flash > 0) {
        g.save();
        g.globalAlpha = Math.round(this.flash * 0.85 * 4) / 4;
        g.drawImage(bd.castleDay, 0, 0);
        g.restore();
      }
      // flikkerende kasteelramen (gebande lichtjes)
      g.save();
      g.globalCompositeOperation = 'lighter';
      bd.windows.forEach(([x, y], i) => {
        const f = 0.5 + 0.5 * Math.sin(this.t * (2 + i * 0.37) + i);
        g.globalAlpha = 0.25 + Math.round(f * 3) * 0.12;
        P.drawP(g, P.light(9, '#ff9a3a'), x, y);
      });
      g.restore();
      this.particles.draw(g);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      g.drawImage(bd.fore, 0, 0);

      // de Frietchinees op de heuvel + de Asperge 101
      P.drawP(g, S.get('takoCar'), 56, 222);
      const frames = S.hero(null).idle;
      const fr = frames[Math.floor(this.t * 4) % frames.length];
      P.drawP(g, S.get('spatula'), 124 + fr.hand.x, 214 + fr.hand.y, { rot: -Math.PI / 4 });
      P.drawP(g, fr, 124, 214);

      // regen: korte schuine pixelstreepjes
      g.fillStyle = '#7a88b8';
      g.globalAlpha = 0.55;
      for (const d of this.rain) {
        const x = Math.round(d.x), y = Math.round(d.y);
        for (let k = 0; k < d.l; k++) g.fillRect(x - (k >> 2), y + k, 1, 1);
      }
      g.globalAlpha = 1;
      if (this.flash > 0) D.dim(g, Math.round(this.flash * 0.35 * 4) / 4, '#e6f0ff');

      this.renderUI(ui);
    }

    renderUI(ui) {
      if (this.phase === 'prologue' || this.phase === 'starting') {
        D.dim(ui, 0.85);
        D.text(ui, 'PROLOOG', 240, 40, { color: '#c9b98a', align: 'center', scale: 2, shadow: '#5a1a1a' });
        D.rule(ui, 170, 310, 62);
        const line = FL.Lore.prologue[this.prologueIdx];
        const shown = line.slice(0, Math.floor(this.prologueChars));
        const lines = D.wrap(line, 360);
        let used = 0;
        const y0 = 135 - Math.floor((lines.length * 14) / 2);
        lines.forEach((ln, i) => {
          const part = shown.slice(used, used + ln.length);
          used += ln.length + 1;
          D.text(ui, part, 240, y0 + i * 14, { color: '#f3efe2', align: 'center' });
        });
        D.text(ui, (this.prologueIdx + 1) + ' / ' + FL.Lore.prologue.length + '  ·  Enter: verder  ·  Esc: overslaan',
          240, 248, { color: '#8a8090', align: 'center' });
        return;
      }

      // logo
      const wob = Math.floor(this.t * 1.6) % 2;
      D.text(ui, FL.Lore.title, 240, 18 + wob, { color: '#ffd23f', align: 'center', scale: 4, shadow: '#a8181a' });
      D.text(ui, FL.Lore.titleSub, 240, 56 + wob, { color: '#f3efe2', align: 'center', scale: 3, shadow: '#a8181a' });
      D.text(ui, FL.Lore.tagline, 240, 86, { color: '#f6c945', align: 'center' });

      if (this.options) {
        this.options.draw(ui);
        return;
      }
      if (this.lobby) {
        this.lobby.draw(ui);
        return;
      }
      if (this.phase === 'join') {
        FL.Coop.drawEntry(ui, this.t);
        return;
      }
      if (this.phase === 'press') {
        if (Math.floor(this.t * 2) % 2 === 0) {
          D.text(ui, 'Druk op een toets', 240, 150, { color: '#f3efe2', align: 'center', scale: 2 });
        }
      } else if (this.phase === 'menu') {
        D.panel(ui, 156, 114, 168, 82, { style: 'stone' });
        this.menu.draw(ui, 240, 122, { lh: 14, hintGap: 16 });
        if (FL.Coop && FL.Coop.count() > 1) D.text(ui, 'SAMEN: ' + FL.Coop.count() + ' SPELERS', 240, 104, { color: '#5ac8e8', align: 'center' });
      } else if (this.phase === 'confirmNew') {
        D.panel(ui, 120, 120, 240, 80, { style: 'stone' });
        D.text(ui, 'Er bestaat al een bloedlijn.', 240, 130, { align: 'center' });
        D.text(ui, 'Overschrijven? Dit kan niet ongedaan.', 240, 144, { color: '#ff8a6a', align: 'center' });
        this.confirm.draw(ui, 240, 166, { lh: 14 });
      }
      D.text(ui, 'Versie 1.3 · Nu ook samen te spelen', 4, 260, { color: '#6a6070' });
      // kleine testknopjes rechtsonder: de drie mannetjes (schaken, eenentwintigen, boter-kaas-en-eieren)
      const ms = FL.Game.mouse;
      const hover = ms ? this.testButton(ms) : null;
      const knop = (x, id) => D.panel(ui, x, 244, 22, 24, hover === id ? { border: '#ffd23f', hi: '#fff6c0' } : { style: 'stone', alpha: 0.8 });
      knop(454, 'schaak');
      FL.Pix.drawP(ui, S.get('schaak_wn'), 465, 265);
      knop(430, 'kaart');
      ui.fillStyle = '#111118'; ui.fillRect(435, 248, 12, 16);
      ui.fillStyle = '#f6f0dc'; ui.fillRect(436, 249, 10, 14);
      ui.fillStyle = '#c0302a'; ui.fillRect(438, 251, 2, 2); ui.fillRect(441, 251, 2, 2); ui.fillRect(438, 253, 5, 2); ui.fillRect(439, 255, 3, 1); ui.fillRect(440, 256, 1, 1);
      ui.fillRect(441, 259, 3, 2);
      knop(406, 'ei');
      ui.fillStyle = '#111118'; ui.fillRect(411, 250, 12, 12); ui.fillRect(413, 248, 8, 16);
      ui.fillStyle = '#7a4a2a'; ui.fillRect(412, 251, 10, 10); ui.fillRect(414, 249, 6, 14);
      ui.fillStyle = '#ffffff'; ui.fillRect(414, 252, 6, 8);
      ui.fillStyle = '#f6c431'; ui.fillRect(416, 254, 2, 3);
      const tip = { schaak: 'Test: schaak-paasei', kaart: 'Test: het louche mannetje (eenentwintigen)', ei: 'Test: het hongerige mannetje (boter, kaas en eieren)' }[hover];
      if (tip) D.text(ui, tip, 400, 253, { color: '#ffd23f', align: 'right' });
    }

    getFX() {
      return { vignette: 1.1 };
    }
  }

  FL.States = FL.States || {};
  FL.States.Title = TitleState;
})(window.FL = window.FL || {});
