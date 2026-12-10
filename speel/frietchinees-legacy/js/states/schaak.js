// Frietchinees Legacy — states/schaak.js
// SCHAAK_TEST: los testscherm voor het paasei (via het kleine schaakknopje rechtsonder op het titelscherm).
// Dezelfde scène als vlak voor de eindbaas: de erfgenaam staat voor de Bunkerpoort, het rare mannetje
// verschijnt en vraagt of je Nick bent. Na afloop terug naar het titelscherm.
(function (FL) {
  'use strict';
  const D = FL.Draw;
  const Pix = FL.Pix;
  const S = FL.Sprites;

  let bgCache = null;
  function backdrop() {
    if (bgCache) return bgCache;
    const c = Pix.canvas(480, 270);
    const p = new Pix.Painter(c);
    const P = FL.Palettes.bunker || FL.Palettes.gevangenis;
    p.rect(0, 0, 480, 270, '#140e1c');
    for (let y = 0, row = 0; y < 224; y += 8, row++) {
      for (let x = -(row % 2) * 8; x < 480; x += 16) {
        const h = FL.hash2(x, y, 21);
        p.rect(x + 1, y + 1, 14, 6, P.wall[h % P.wall.length]);
      }
    }
    p.rect(0, 224, 480, 46, '#2a2232');
    p.rect(0, 224, 480, 1, '#111118');
    p.rect(0, 225, 480, 2, P.crust || '#b06cff');
    for (let x = 0; x < 480; x += 16) p.rect(x + 1, 230, 14, 7, P.stone[FL.hash2(x, 3, 5) % P.stone.length]);
    return (bgCache = c);
  }

  class SchaakTest {
    // params.spel: 'kaart' (eenentwintigen) of 'ei' (boter, kaas en eieren); anders het schaak-paasei
    enter(params) {
      this.t = 0;
      this.shakeT = 0;
      this.shakeI = 0;
      this.gold = 1000;      // testgoud voor het louche mannetje
      this.spel = (params && params.spel) || 'schaak';
      const o = { test: true, onDone: () => FL.Game.change('TITLE_SCREEN', { menu: true }) };
      const SP = FL.Spelletjes;
      this.panel = this.spel === 'kaart' ? new SP.Blackjack(this, o) : this.spel === 'ei' ? new SP.Bke(this, o) : new FL.Schaak.Encounter(this, o);
      FL.Audio.playMusic('gevangenis');
    }
    closePanel() { this.panel = null; }
    shake(i, d) { this.shakeI = i; this.shakeT = d; }
    update(dt) {
      this.t += dt;
      this.shakeT = Math.max(0, this.shakeT - dt);
      if (this.panel) this.panel.update(dt);
    }
    render(g, ui) {
      const sx = this.shakeT > 0 ? Math.round((Math.random() - 0.5) * this.shakeI) : 0;
      g.drawImage(backdrop(), sx, 0);
      Pix.drawP(g, S.get('bunkerGate'), 330 + sx, 225);
      const frames = S.hero(null).idle;
      const fr = frames[Math.floor(this.t * 4) % frames.length];
      Pix.drawP(g, fr, 250 + sx, 224);
      if (this.panel) this.panel.draw(ui);
      D.text(ui, 'TEST: ' + (this.spel === 'kaart' ? 'het louche mannetje' : this.spel === 'ei' ? 'het hongerige mannetje' : 'schaak-paasei'), 476, 4, { color: '#6a6070', align: 'right' });
    }
    getFX() { return { vignette: 1.2 }; }
  }

  FL.States = FL.States || {};
  FL.States.SchaakTest = SchaakTest;
})(window.FL = window.FL || {});
