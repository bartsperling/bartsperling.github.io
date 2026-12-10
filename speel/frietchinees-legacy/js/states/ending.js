// Frietchinees Legacy — states/ending.js
// ENDING_CREDITS: na Krudebulk. De Mega-Mosterdkroket gloeit in de bunker, een epiloog in lore-stijl,
// daarna de aftiteling (met alle gevallen erfgenamen van jouw bloedlijn) en de keuze:
//   Nieuw Spel+  — ronde N+1: de Vettige Vier staan weer op, het kasteel is 50% zwaarder per ronde
//   Verder in deze wereld — terug naar de bloedlijn; de verslagen bazen blijven verslagen
// De overwinning wordt meteen in de save geschreven (goud, generatie, stamboom, overwinningen).
(function (FL) {
  'use strict';
  const U = FL.U;
  const D = FL.Draw;
  const I = FL.Input;
  const Pix = FL.Pix;
  const S = FL.Sprites;

  // De Mega-Mosterdkroket (38x20): een reuzenkroket met mosterdglazuur en een gouden gloed.
  S.BUILDERS.megaMosterdkroket = () => Pix.sprite(40, 22, 20, 21, (p) => {
    p.ell(20, 12, 18, 8, '#c8822e');
    p.ell(20, 10, 16, 5, '#e8ac52', (x, y) => y < 11);
    for (let x = 6; x < 36; x += 3) p.px(x, 14 + ((x >> 1) % 2), '#8a5218');
    // mosterd-zigzag
    for (let x = 6; x < 35; x++) p.px(x, 8 + Math.round(Math.sin(x * 0.9) * 1.5), '#ffd23f');
    for (let x = 7; x < 34; x += 2) p.px(x, 7 + Math.round(Math.sin(x * 0.9) * 1.5), '#fff27a');
    p.rect(9, 9, 3, 1, '#ffffff');
  });

  function epilogue(heirName) {
    return [
      'Krudebulk smolt weg tot een plas lauw frituurvet. Daaruit kroop Patat Jap, kleiner dan ooit, met gaten in zijn zwarte schort. "HEELLEKK..." fluisterde hij nog.',
      'En daar lag hij, gloeiend in het donker van de bunker: de Mega-Mosterdkroket. Vrede, smaak en kracht, nog warm.',
      'Cheddar de Corgi kwispelde schuldbewust in een hoek. Hij kreeg toch een frikandel. Ook verraders moeten eten.',
      heirName + ' droeg de kroket terug naar Snackbar Lekkel. Op elke straathoek van Frietopolis begon de frituur weer te sissen.',
      'De Frietchinees knoopte zijn schort om. LEKKEL!! staat erop, in verse vetvlekken. Want in Frietopolis is er altijd weer een nieuwe bestelling.'
    ];
  }

  class EndingState {
    enter(sum) {
      this.sum = sum || { heir: FL.Heirs.founder(1), time: 0, gold: 0, kills: 0 };
      this.t = 0;
      this.phase = 'kroket';
      this.phaseT = 0;
      this.line = 0;
      this.chars = 0;
      this.scroll = 0;
      this.menu = null;
      this.stars = [];
      for (let i = 0; i < 90; i++) this.stars.push({ x: U.rand(0, 480), y: U.rand(0, 270), s: U.rand(0.2, 1), tw: U.rand(0, 6) });
      this.fries = [];
      this.heroFrames = null;
      this.particles = new FL.Particles();
      const h = this.sum.heir;
      this.lines = epilogue(h.firstName || h.name);
      this.commit();
      this.credits = this.buildCredits();
      FL.Audio.playMusic('credits');
    }

    // De overwinning vastleggen: als een dood, maar dan met een lauwerkrans in de stamboom.
    commit() {
      const sum = this.sum, h = sum.heir;
      const causeText = FL.Lore.causesOfDeath.overwinning;
      this.save = FL.Save.update((s) => {
        s.graveyard.push({
          name: h.name, firstName: h.firstName || h.name, title: h.title, gender: h.gender || 'm',
          generation: h.generation, classId: h.classId, upgraded: !!h.upgraded, spellId: h.spellId,
          traits: (h.traits || []).slice(), palette: h.palette || null,
          cause: 'overwinning', causeText, time: Math.round(sum.time || 0), gold: sum.gold || 0,
          kills: sum.kills || 0, place: 'De Bunker van Patat Jap', date: Date.now(), victory: true
        });
        s.gold += sum.gold || 0;
        s.lifetimeGold += sum.gold || 0;
        s.stats.kills += sum.kills || 0;
        s.stats.playTime += Math.round(sum.time || 0);
        s.stats.bestGold = Math.max(s.stats.bestGold, sum.gold || 0);
        s.victories.push({ name: h.name, generation: h.generation, ngPlus: s.ngPlus || 0, date: Date.now() });
        s.generation = h.generation + 1;
        s.currentHeir = null;
        s.candidates = null;
        if (sum.seed) {
          s.architect.lastSeed = sum.seed;
          s.architect.lastOpened = (sum.opened || []).slice();
        }
      });
    }

    buildCredits() {
      const L = FL.Lore, s = this.save;
      const out = [];
      const add = (text, o) => out.push(Object.assign({ text, color: '#f3efe2' }, o || {}));
      const gap = (n) => { for (let i = 0; i < (n || 1); i++) add(''); };
      add('FRIETCHINEES LEGACY', { color: '#ffd23f', scale: 2 });
      add(L.tagline || 'De Queeste naar de Mega-Mosterdkroket', { color: '#c9b98a' });
      gap(2);
      add('EEN ROGUE-LITE IN DE GEEST VAN ROGUE LEGACY', { color: '#8ad0ff' });
      add('Gebaseerd op de Frietchinees-saga', { color: '#c8c4d0' });
      gap(2);
      add('DE BLOEDLIJN', { color: '#ffd23f' });
      for (const k of Object.keys(L.characters)) {
        const c = L.characters[k];
        add(c.name, { color: '#f3efe2' });
        add(c.role, { color: '#8a8090' });
      }
      gap(2);
      add('DE VETTIGE VIER EN DE ULTIEME VETENTITEIT', { color: '#ff6ad8' });
      for (const k of ['smeltor', 'zoutwond', 'snarlsjel', 'eierbrij', 'patatjap']) {
        const b = L.bosses[k];
        add(b.name, { color: '#f3efe2' });
        if (b.phase2) add('& ' + b.phase2.name, { color: '#c8902a' });
      }
      add('Cheddar de Corgi en zijn welpen', { color: '#f3efe2' });
      gap(2);
      add('BONDGENOTEN', { color: '#9fe07a' });
      for (const k of Object.keys(L.allies)) add(L.allies[k].name);
      gap(2);
      add('EN', { color: '#8a8090' });
      add('Het rare mannetje', { color: '#f3efe2' });
      add('(hij zoekt nog steeds naar Nick)', { color: '#8a8090' });
      gap(2);
      add('IN DIERBARE HERINNERING', { color: '#ffd23f' });
      add('de gevallen erfgenamen van jouw bloedlijn', { color: '#8a8090' });
      const fallen = (s.graveyard || []).filter((g) => !g.victory);
      if (!fallen.length) add('(niemand! wat een held)', { color: '#8a8090' });
      for (const g of fallen.slice(-40)) add(g.name + '  ·  gen. ' + g.generation, { color: '#c8c4d0' });
      if (fallen.length > 40) add('... en nog ' + (fallen.length - 40) + ' anderen', { color: '#8a8090' });
      gap(2);
      add('DE HELD', { color: '#ffd23f' });
      const h = this.sum.heir;
      add(h.name + ' - ' + FL.Heirs.className(h), { color: '#f3efe2' });
      add('generatie ' + h.generation + (s.ngPlus ? '  ·  Nieuw Spel+ ' + s.ngPlus : ''), { color: '#8a8090' });
      gap(1);
      add('Speeltijd van deze erfgenaam: ' + U.formatTime(this.sum.time || 0), { color: '#c8c4d0' });
      add('Goud in totaal: ' + s.lifetimeGold, { color: '#ffd23f' });
      add('Vijanden verslagen in totaal: ' + s.stats.kills, { color: '#c8c4d0' });
      gap(3);
      add('Procedurele pixel-art, muziek en code', { color: '#8a8090' });
      add('gegenereerd in de browser, zonder plaatjes of geluidsbestanden', { color: '#8a8090' });
      gap(3);
      add('BEDANKT VOOR HET SPELEN!', { color: '#ffd23f', scale: 2 });
      add('LEKKEL!!', { color: '#d8572a' });
      return out;
    }

    setPhase(ph) {
      this.phase = ph;
      this.phaseT = 0;
      if (ph === 'menu') {
        const s = this.save;
        this.menu = new FL.UI.Menu([
          { label: 'Nieuw Spel+ (ronde ' + ((s.ngPlus || 0) + 1) + ')', hint: 'Vijanden +50%, Gefrituurde elites, feller bazen, +25% goud.', action: () => this.ngPlus() },
          { label: 'Verder in deze wereld', hint: 'Zelfde zwaarte; je bloedlijn bakt verder. De bazen staan elke run weer op.', action: () => FL.Game.change('LINEAGE_SELECTION', {}) },
          { label: 'Naar het titelscherm', action: () => FL.Game.change('TITLE_SCREEN', { menu: true }) }
        ]);
      }
    }
    ngPlus() {
      FL.Save.update((s) => {
        s.ngPlus = (s.ngPlus || 0) + 1;
        s.bossesDefeated = [];
      });
      FL.Audio.sfx('banner');
      FL.Game.change('LINEAGE_SELECTION', {});
    }

    update(dt) {
      this.t += dt;
      this.phaseT += dt;
      const go = I.pressed('confirm') || I.pressed('attack') || FL.Game.consumeClick();
      if (Math.random() < dt * 6) {
        this.particles.add({ x: U.rand(380, 580), y: U.rand(300, 330), vx: U.rand(-10, 10), vy: U.rand(-40, -20), life: U.rand(1.5, 2.5),
          size: 2, size2: 1, color: U.choose(['#ffd23f', '#fff27a', '#f6c945']), glow: true });
      }
      this.particles.update(dt, null);
      switch (this.phase) {
        case 'kroket':
          if (this.phaseT > 2.2 || (go && this.phaseT > 0.5)) this.setPhase('epiloog');
          break;
        case 'epiloog': {
          const txt = this.lines[this.line];
          if (this.chars < txt.length) {
            const b = Math.floor(this.chars);
            this.chars = Math.min(txt.length, this.chars + dt * 40);
            if (Math.floor(this.chars) > b && b % 3 === 0) FL.Audio.sfx('talk');
            if (go) this.chars = txt.length;
          } else if (go) {
            this.line++;
            this.chars = 0;
            FL.Audio.sfx('pageTurn');
            if (this.line >= this.lines.length) this.setPhase('credits');
          }
          break;
        }
        case 'credits': {
          const fast = I.held('confirm') || I.held('attack') || I.held('down');
          this.scroll += dt * (fast ? 120 : 24);
          if (Math.random() < dt * 3) this.fries.push({ x: U.rand(0, 480), y: -8, vy: U.rand(20, 40), r: U.rand(0, 6), vr: U.rand(-2, 2) });
          for (const f of this.fries) { f.y += f.vy * dt; f.r += f.vr * dt; }
          this.fries = this.fries.filter((f) => f.y < 280);
          if (this.scroll > this.credits.length * 14 + 300 || I.pressed('back')) this.setPhase('menu');
          break;
        }
        case 'menu':
          this.menu.update(dt);
          break;
      }
    }

    drawSky(g) {
      g.fillStyle = '#0c0a16';
      g.fillRect(0, 0, 480, 270);
      g.fillStyle = '#141024';
      g.fillRect(0, 150, 480, 120);
      for (const s of this.stars) {
        if (Math.sin(this.t * 2 + s.tw) > 0.6) continue;
        g.fillStyle = s.s > 0.7 ? '#fff6c0' : '#6a6090';
        g.fillRect(Math.round(s.x), Math.round(s.y * 0.55), 1, 1);
      }
    }

    render(g, ui) {
      this.drawSky(g);
      if (this.phase === 'kroket' || this.phase === 'epiloog') {
        // de kroket op een sokkel, de held ernaast
        const glow = Pix.light(70 + Math.round(Math.sin(this.t * 3) * 3), '#ffd23f');
        g.globalCompositeOperation = 'lighter';
        Pix.drawP(g, glow, 240, 110);
        g.globalCompositeOperation = 'source-over';
        g.fillStyle = '#2a2232'; g.fillRect(0, 170, 480, 100);
        g.fillStyle = '#111118'; g.fillRect(0, 170, 480, 1);
        g.fillStyle = '#4a4a56'; g.fillRect(220, 140, 40, 30);
        g.fillStyle = '#6a6a78'; g.fillRect(216, 138, 48, 4);
        g.fillStyle = '#111118'; g.fillRect(220, 142, 40, 1);
        const k = Math.min(1, this.t / 1.5);
        Pix.drawP(g, S.get('megaMosterdkroket'), 240, Math.round(136 - k * 8 + Math.sin(this.t * 2) * 2));
        const frames = this.heroFrames || (this.heroFrames = S.hero(FL.Heirs.palette(this.sum.heir)).idle);
        Pix.drawP(g, frames[Math.floor(this.t * 4) % frames.length], 186, 170);
        this.particles.draw(g);
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'source-over';
        if (this.phase === 'kroket') {
          D.dim(ui, Math.max(0, 1 - this.phaseT / 1.2));
          D.text(ui, 'DE MEGA-MOSTERDKROKET', 240, 30, { color: '#ffd23f', align: 'center', scale: 2, alpha: Math.min(1, this.phaseT / 0.8) });
        } else {
          D.text(ui, 'DE MEGA-MOSTERDKROKET', 240, 30, { color: '#ffd23f', align: 'center', scale: 2 });
          D.panel(ui, 40, 186, 400, 62, { style: 'paper' });
          const txt = this.lines[this.line] || '';
          const shown = txt.slice(0, Math.floor(this.chars));
          const wrapped = D.wrap(txt, 384);
          let used = 0;
          wrapped.forEach((ln, i) => {
            const part = shown.slice(used, used + ln.length);
            used += ln.length + 1;
            D.text(ui, part, 48, 193 + i * 11, { color: '#2a2433', outline: false });
          });
          if (this.chars >= txt.length && Math.floor(this.t * 2) % 2) D.text(ui, 'Enter', 432, 238, { color: '#8a5a30', align: 'right', outline: false });
          D.text(ui, (this.line + 1) + '/' + this.lines.length, 48, 238, { color: '#a08a6a', outline: false });
        }
        return;
      }
      // aftiteling
      for (const f of this.fries) Pix.drawP(g, S.proj('fry'), f.x, f.y, { rot: f.r });
      let y = 270 - this.scroll;
      if (this.phase === 'credits') for (const c of this.credits) {
        const sc = c.scale || 1;
        if (y > -30 && y < 250 && c.text) D.text(ui, c.text, 240, Math.round(y), { color: c.color, align: 'center', scale: sc });
        y += sc === 2 ? 24 : 12;
      }
      if (this.phase === 'credits') D.text(ui, 'Enter ingedrukt houden: sneller   Esc: overslaan', 476, 260, { color: '#4a4060', align: 'right' });
      if (this.phase === 'menu') {
        D.dim(ui, Math.min(0.6, this.phaseT));
        D.text(ui, 'FRIETOPOLIS IS GERED', 240, 70, { color: '#ffd23f', align: 'center', scale: 2 });
        const s = this.save;
        D.text(ui, 'Overwinningen: ' + s.victories.length + (s.ngPlus ? '   ·   ronde ' + s.ngPlus : ''), 240, 96, { color: '#c8c4d0', align: 'center' });
        D.panel(ui, 140, 122, 200, 58, { style: 'stone' });
        this.menu.draw(ui, 240, 132, { lh: 14 });
        D.text(ui, 'Nieuw Spel+: de Vettige Vier staan weer op en het kasteel is 50% sterker.', 240, 196, { color: '#8a8090', align: 'center' });
      }
    }
    getFX() { return { vignette: 1.1 }; }
  }

  FL.States = FL.States || {};
  FL.States.Ending = EndingState;
})(window.FL = window.FL || {});
