// Frietchinees Legacy — states/death.js
// DEATH_SCREEN: grafsteen met naam, generatie, tijd in leven, doodsoorzaak in lore-stijl,
// vergaard goud en verslagen vijanden. Schrijft de bloedlijn-voortgang naar de save en gaat
// daarna door naar LINEAGE_SELECTION, waar je een van drie kinderen kiest (en dan naar het voorhof).
(function (FL) {
  'use strict';
  const U = FL.U;
  const D = FL.Draw;
  const I = FL.Input;

  class DeathState {
    enter(sum) {
      this.sum = sum;
      this.t = 0;
      this.bg = FL.Backdrops.graveyard();
      this.stone = FL.Backdrops.tombstone();
      this.epitaph = U.choose(FL.Lore.epitaphs);
      this.causeText = FL.Lore.causesOfDeath[sum.cause] || FL.Lore.causesOfDeath.generic;
      this.rain = [];
      for (let i = 0; i < 110; i++) this.rain.push({ x: U.rand(-25, 500), y: U.rand(-270, 270), v: U.rand(300, 450) });
      this.particles = new FL.Particles();

      this.save = FL.Save.update((s) => {
        const h = sum.heir;
        s.graveyard.push({
          name: h.name, firstName: h.firstName || h.name, title: h.title, gender: h.gender || 'm',
          generation: h.generation, classId: h.classId, upgraded: !!h.upgraded, spellId: h.spellId,
          traits: (h.traits || []).slice(), palette: h.palette || null,
          cause: sum.cause, causeText: this.causeText, time: Math.round(sum.time), gold: sum.gold,
          kills: sum.kills, place: sum.place, date: Date.now()
        });
        s.gold += sum.gold;
        s.lifetimeGold += sum.gold;
        s.stats.deaths++;
        s.stats.kills += sum.kills;
        s.stats.playTime += Math.round(sum.time);
        s.stats.bestGold = Math.max(s.stats.bestGold, sum.gold);
        s.generation = sum.heir.generation + 1;
        s.currentHeir = null;
        s.candidates = null;
        // de Architect onthoudt dit kasteel (en welke kisten er open gingen) voor een volgende run
        const A = s.architect;
        if (sum.seed) {
          A.lastSeed = sum.seed;
          A.lastOpened = (sum.opened || []).slice();
          if (A.locked && A.seed === sum.seed) A.opened = Array.from(new Set((A.opened || []).concat(sum.opened || [])));
        }
      });
      FL.Audio.playMusic('death');
    }

    update(dt) {
      this.t += dt;
      for (const d of this.rain) {
        d.y += d.v * dt;
        d.x -= d.v * 0.2 * dt;
        if (d.y > 270) { d.y = U.rand(-40, -5); d.x = U.rand(-25, 500); }
      }
      if (Math.random() < dt * 4) {
        this.particles.add({ x: U.rand(300, 660), y: U.rand(420, 470), vx: U.rand(-6, 6), vy: U.rand(-16, -6), life: U.rand(2, 4),
          size: 2, size2: 2, color: '#bfe0ff', glow: true });
      }
      this.particles.update(dt, null);
      if (this.t > 1.2 && (I.pressed('confirm') || I.pressed('attack'))) {
        FL.Audio.sfx('menuSelect');
        FL.Game.change('LINEAGE_SELECTION', {});
      }
    }

    render(g, ui) {
      const P = FL.Pix;
      g.drawImage(this.bg, 0, 0);
      this.particles.draw(g);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      // de grafsteen (een staande kroket van steen) rijst op uit de grond
      const rise = U.easeOutBack(Math.min(1, this.t / 0.9));
      const sy = Math.round(240 - 172 * rise);
      g.save();
      g.beginPath();
      g.rect(0, 0, 480, 240);
      g.clip();
      g.drawImage(this.stone, 240 - (this.stone.width >> 1), sy);
      g.restore();
      // aarde voor de steen
      const pt = new P.Painter(g.canvas);
      pt.ell(240, 240, 84, 5, '#2a2018');
      pt.ell(240, 240, 84, 5, '#3a2e22', (x, y) => y < 239);
      // frikandel-bloemetje
      const fx = 310, fy = 232;
      pt.vl(fx, fy, fy + 8, '#3a6a2a');
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * U.TAU - Math.PI / 2;
        const px = fx + Math.round(Math.cos(a) * 4), py = fy + Math.round(Math.sin(a) * 4);
        pt.disc(px, py, 2, D.OUT);
        pt.px(px, py, '#8b3a2a');
        pt.px(px + 1, py, '#a8503a');
        pt.px(px, py + 1, '#6a2a1a');
      }
      pt.disc(fx, fy, 2, D.OUT);
      pt.rect(fx - 1, fy - 1, 2, 2, '#f2c230');
      // regen
      g.fillStyle = '#7a88b8';
      g.globalAlpha = 0.5;
      for (const d of this.rain) {
        const x = Math.round(d.x), y = Math.round(d.y);
        for (let k = 0; k < 6; k++) g.fillRect(x - (k >> 2), y + k, 1, 1);
      }
      g.globalAlpha = 1;

      if (this.t < 0.7) return;
      const a = Math.min(1, (this.t - 0.7) / 0.5);
      const s = this.sum;
      const x = 240;
      D.text(ui, 'HIER RUST', x, 84, { color: '#2a2433', align: 'center', alpha: a, outline: false });
      const nameScale = D.measure(s.heir.name, 2) <= 112 ? 2 : 1;
      D.text(ui, s.heir.name, x, nameScale === 2 ? 96 : 100, { color: '#f3efe2', align: 'center', alpha: a, scale: nameScale });
      D.text(ui, 'Generatie ' + s.heir.generation, x, 114, { color: '#2a2433', align: 'center', alpha: a, outline: false });
      D.text(ui, FL.Heirs.className(s.heir), x, 123, { color: '#2a2433', align: 'center', alpha: a, outline: false });
      const causeLines = D.wrap(this.causeText, 104);
      causeLines.forEach((ln, i) => D.text(ui, ln, x, 136 + i * 10, { color: '#ffd23f', align: 'center', alpha: a }));
      const y0 = 138 + causeLines.length * 10 + 4;
      D.wrap('Leefde ' + U.formatTime(s.time) + ' in ' + s.place, 104).forEach((ln, i) =>
        D.text(ui, ln, x, y0 + i * 10, { color: '#f3efe2', align: 'center', alpha: a }));
      const y1 = y0 + D.wrap('Leefde ' + U.formatTime(s.time) + ' in ' + s.place, 104).length * 10 + 2;
      D.text(ui, 'Goud: ' + s.gold, x, y1, { color: '#ffd23f', align: 'center', alpha: a });
      const nb = (s.blueprints || []).length, nr = (s.runes || []).length;
      if (nb || nr) {
        const found = [nb ? nb + (nb === 1 ? ' blauwdruk' : ' blauwdrukken') : '', nr ? nr + (nr === 1 ? ' rune' : ' runen') : ''].filter(Boolean).join(', ');
        D.text(ui, '+ ' + found, x, y1 + 10, { color: '#8ad0ff', align: 'center', alpha: a });
      }
      const kl = Object.keys(s.killLog);
      const killStr = kl.length ? kl.map((k) => s.killLog[k] + '× ' + k).join(', ') : 'niemand';
      // de verslagen-lijst en het grafschrift staan naast de steen, op perkament
      const killLines = D.wrap(killStr, 116).slice(0, 8);
      const epiLines = D.wrap('"' + this.epitaph + '"', 116).slice(0, 8);
      const ph = 22 + Math.max(killLines.length, epiLines.length) * 10;
      D.panel(ui, 8, 100, 128, ph, { style: 'paper', alpha: a });
      D.text(ui, 'Verslagen', 72, 106, { color: '#5a3a1a', align: 'center', alpha: a, outline: false });
      killLines.forEach((ln, i) => D.text(ui, ln, 72, 118 + i * 10, { color: '#2a2433', align: 'center', alpha: a, outline: false }));
      D.panel(ui, 344, 100, 128, ph, { style: 'paper', alpha: a });
      D.text(ui, 'Grafschrift', 408, 106, { color: '#5a3a1a', align: 'center', alpha: a, outline: false });
      epiLines.forEach((ln, i) => D.text(ui, ln, 408, 118 + i * 10, { color: '#2a2433', align: 'center', alpha: a, outline: false }));

      if (this.t > 1.2) {
        D.panel(ui, 120, 246, 240, 22, { style: 'dark' });
        D.text(ui, 'Generatie ' + this.save.generation + ' wacht · Goud: ' + this.save.gold, 240, 249, { color: '#c9b98a', align: 'center' });
        if (Math.floor(this.t * 2) % 2 === 0) D.text(ui, 'Enter: kies een erfgenaam', 240, 258, { color: '#f3efe2', align: 'center' });
      }
    }

    getFX() { return { vignette: 1.3, gray: 0.25 }; }
  }

  FL.States = FL.States || {};
  FL.States.Death = DeathState;
})(window.FL = window.FL || {});
