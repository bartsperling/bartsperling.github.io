// Frietchinees Legacy — game/gamemanager.js
// Globale state machine + vaste 60 Hz-simulatie (fixed timestep met accumulator),
// fade-overgangen, en de renderpijplijn: wereld-canvas → PostFX (WebGL) → scherm,
// met de UI op een aparte canvas erboven (zodat shaders de HUD niet vervormen).
(function (FL) {
  'use strict';

  const Game = {
    // render-resolutie (pixels) en simulatie-viewport (wereldeenheden, 2 per pixel)
    W: 480,
    H: 270,
    VW: 960,
    VH: 540,
    STEP: 1 / 60,
    states: {},
    state: null,
    stateName: '',
    fade: null,
    time: 0,
    fps: 60,
    debug: false,
    clicked: false,

    init() {
      this.world = FL.Pix.canvas(this.W, this.H);
      this.wctx = this.world.getContext('2d', { alpha: false });
      this.wctx.imageSmoothingEnabled = false;
      this.uiCanvas = document.getElementById('ui');
      this.uctx = this.uiCanvas.getContext('2d');
      this.uctx.imageSmoothingEnabled = false;
      FL.PostFX.init(document.getElementById('fx'));

      // Statussen.
      this.register('TITLE_SCREEN', new FL.States.Title());
      this.register('LINEAGE_SELECTION', new FL.States.Lineage());
      this.register('MANOR_HUB', new FL.States.Manor());
      this.register('CASTLE_RUN', new FL.States.Run());
      this.register('SCHAAK_TEST', new FL.States.SchaakTest());
      this.register('ENDING_CREDITS', new FL.States.Ending());
      this.register('DEATH_SCREEN', new FL.States.Death());
      if (FL.States.CoopGuest) this.register('COOP_GUEST', new FL.States.CoopGuest());

      this.change('TITLE_SCREEN', {}, true);
      this.last = performance.now();
      this.acc = 0;
      this.frames = 0;
      this.fpsT = 0;
      requestAnimationFrame((t) => this.frame(t));
    },

    register(name, st) { this.states[name] = st; },

    change(name, params, instant) {
      if (!this.states[name]) throw new Error('Onbekende state: ' + name);
      if (instant) {
        this.switchTo(name, params);
        return;
      }
      if (this.fade && this.fade.phase === 'out') return;
      this.fade = { phase: 'out', t: 0, dur: 0.35, name, params };
    },

    switchTo(name, params) {
      FL.Input.use(null);
      if (this.state && this.state.exit) this.state.exit();
      this.state = this.states[name];
      this.stateName = name;
      this.state.enter(params || {});
    },

    consumeClick() {
      const c = this.clicked;
      this.clicked = false;
      this.clickAt = null;
      return c;
    },
    // Klik met positie (schermpixels), of null.
    consumeClickAt() {
      const c = this.clickAt;
      this.clickAt = null;
      this.clicked = false;
      return c || null;
    },

    frame(ts) {
      const dt = Math.min(0.1, (ts - this.last) / 1000);
      this.last = ts;
      this.acc += dt;
      this.fpsT += dt;
      this.frames++;
      if (this.fpsT >= 0.5) {
        this.fps = this.frames / this.fpsT;
        this.frames = 0;
        this.fpsT = 0;
      }
      requestAnimationFrame((t) => this.frame(t));
      // Een fout halverwege een overgang liet vroeger een eeuwig zwart scherm achter (de fade bleef dicht).
      // Nu stopt het spel netjes en staat de fout in beeld; de save is dan al bewaard.
      if (this.crash) { this.drawCrash(); return; }
      try {
        let steps = 0;
        while (this.acc >= this.STEP && steps < 6) {
          FL.Input.poll();
          this.update(this.STEP);
          FL.Input.endStep();
          this.acc -= this.STEP;
          steps++;
        }
        if (steps >= 6) this.acc = 0;
        this.render();
      } catch (e) {
        console.error(e);
        this.crash = { msg: String((e && e.message) || e), where: String((e && e.stack) || '').split('\n')[1] || '', state: this.stateName };
        this.drawCrash();
      }
    },

    drawCrash() {
      const ui = this.uctx, c = this.crash;
      ui.setTransform(1, 0, 0, 1, 0, 0);
      ui.globalAlpha = 1;
      ui.fillStyle = '#111118';
      ui.fillRect(0, 0, this.W, this.H);
      const D = FL.Draw;
      try {
        D.text(ui, 'De frituur is even omgevallen', 240, 70, { color: '#ffd23f', align: 'center' });
        D.text(ui, 'Druk op F5 (herladen) of Ctrl+F5. Je bloedlijn is bewaard.', 240, 96, { color: '#e8e0d0', align: 'center' });
        D.text(ui, (c.state || '') + ': ' + c.msg.slice(0, 70), 240, 130, { color: '#ff7a6a', align: 'center', raw: true });
        D.text(ui, c.where.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+\//, '').slice(0, 70), 240, 144, { color: '#8a8090', align: 'center', raw: true });
      } catch (e2) {
        ui.fillStyle = '#ffd23f';
        ui.font = '10px monospace';
        ui.fillText('Fout: ' + c.msg + ' - druk op F5', 10, 130);
      }
      try {
        this.wctx.setTransform(1, 0, 0, 1, 0, 0);
        this.wctx.fillStyle = '#111118';
        this.wctx.fillRect(0, 0, this.W, this.H);
        FL.PostFX.render(this.world, {}, this.time);
      } catch (e3) { /* de UI-laag toont de melding toch */ }
    },

    update(dt) {
      this.time += dt;
      if (this.fade) {
        this.fade.t += dt;
        if (this.fade.phase === 'out') {
          if (this.fade.t >= this.fade.dur) {
            this.switchTo(this.fade.name, this.fade.params);
            this.fade.phase = 'in';
            this.fade.t = 0;
          }
          return;
        }
        if (this.fade.t >= this.fade.dur) this.fade = null;
      }
      if (this.state) this.state.update(dt);
    },

    render() {
      const g = this.wctx, ui = this.uctx;
      ui.clearRect(0, 0, this.W, this.H);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      if (this.state) this.state.render(g, ui);
      const fx = this.state && this.state.getFX ? this.state.getFX() : {};
      FL.PostFX.render(this.world, fx, this.time);
      if (this.fade) {
        const k = Math.min(1, this.fade.t / this.fade.dur);
        const a = this.fade.phase === 'out' ? k : 1 - k;
        ui.fillStyle = `rgba(6,4,10,${(Math.round(a * 8) / 8).toFixed(3)})`;
        ui.fillRect(0, 0, this.W, this.H);
      }
      if (FL.Kijk) FL.Kijk.frame(this);
      if (FL.Coop) FL.Coop.frame(this);
    }
  };

  FL.Game = Game;
})(window.FL = window.FL || {});
