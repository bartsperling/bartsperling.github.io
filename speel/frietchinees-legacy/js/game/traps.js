// Frietchinees Legacy — game/traps.js
// Omgevingsvallen en het uitdagingskisten-systeem (Rogue Legacy: Fairy Chests).
//  Vallen (onkwetsbaar, schalen met het bioom):
//   - Frietvork-val:   ijzeren rooster in de vloer; ratelt als waarschuwing en schiet dan frietvorken omhoog
//                      (pogo-baar zolang ze omhoog staan).
//   - Stekelbitterbal: stuitert diagonaal door de kamer en kaatst tegen muren (pogo-baar).
//   - Vetspuwer:       mondstuk in de muur dat na geborrel een straal kokend frituurvet spuit.
//  (De vaste frietvork-spijkers in de vloer zitten al in de kamersjablonen.)
//  Uitdagingskist: bij binnenkomst geldt een conditie (NO_HIT, NO_JUMP, KILL_ALL, TIME_LIMIT, DONT_LOOK).
//  Haal je de kist zonder de conditie te breken, dan krijg je een rune (of, als je ze allemaal hebt, een
//  grote stat-bonus). Breek je de conditie, dan sluit de kist zich voorgoed.
(function (FL) {
  'use strict';
  const U = FL.U;
  const Pix = FL.Pix;
  const S = FL.Sprites;
  const K = S.EC;
  const TILE = FL.TILE;
  const Ent = FL.Ent;
  const Entity = Ent.Entity;
  const T = 32;

  function envOf(run) {
    const sc = (run.room && run.room.enemyScale) || 1;
    return { scale: sc, tier: Math.max(1, Math.min(4, Math.round((sc - 1) / 0.4) + 1)) };
  }
  // vallen schalen mee met bioom, vetvloek/Nieuw Spel+ en kasteelniveau (oplevering 8)
  const scaled = (e, base) => Math.round(base * (1 + (e.scale - 1) * 0.75) * ((e.run && e.run.curse) || 1) * ((e.run && e.run.lvl && e.run.lvl.dmg) || 1));
  // Alleen geluid maken als de val in beeld is.
  function audible(run, x, y) {
    const cam = run.camera;
    if (!cam) return true;
    return cam.contains({ x, y, w: 1, h: 1 }, 120);
  }
  function touch(e, box, dmg, cause, o) {
    const pl = e.run.player;
    if (pl.hidden || pl.dead || pl.pogoGrace > 0) return;
    if (U.aabb(box, pl.hurtBox())) pl.hurt(dmg, box.x + box.w / 2, cause, o);
  }

  // ================= Frietvork-val =================
  class Vorkval extends Entity {
    constructor(run, sp) {
      super(run, sp.x - 32, sp.y - 8, 64, 8);
      const env = envOf(run);
      this.scale = env.scale;
      this.tier = env.tier;
      this.name = 'Frietvork-val';
      this.floorY = sp.y;
      this.z = -1;
      this.dmg = scaled(this, 14);
      this.phases = [1.8 - this.tier * 0.12, 0.45, 0.8];
      this.cycle = this.phases[0] + this.phases[1] + this.phases[2];
      this.t = (sp.tx * 0.61 + sp.ty * 0.27) % this.cycle;
      this.stage = -1;
      this.freezable = true;
    }
    get spikeBox() { return { x: this.x + 4, y: this.floorY - 36, w: this.w - 8, h: 36 }; }
    hitbox() { return this.stage === 2 ? this.spikeBox : { x: this.x, y: this.floorY - 6, w: this.w, h: 6 }; }
    update(dt) {
      this.t += dt;
      const ph = this.t % this.cycle;
      const st = ph < this.phases[0] ? 0 : ph < this.phases[0] + this.phases[1] ? 1 : 2;
      if (st !== this.stage) {
        if (audible(this.run, this.cx, this.floorY)) {
          if (st === 1) FL.Audio.sfx('vorkWarn');
          if (st === 2) FL.Audio.sfx('vorkUp');
        }
        if (st === 2) this.run.particles.dust(this.cx, this.floorY, 4);
        this.stage = st;
      }
      this.pogoable = st === 2;
      if (st === 2) touch(this, this.spikeBox, this.dmg, 'vorkval', { up: true });
    }
    draw(g) {
      const name = ['vorkvalDown', 'vorkvalWarn', 'vorkvalUp'][Math.max(0, this.stage)];
      const sh = this.stage === 1 && Math.floor(this.t * 30) % 2 ? 2 : 0;
      Pix.draw(g, S.get(name), this.cx + sh, this.floorY + 2);
    }
  }

  // ================= Stekelbitterbal =================
  class Stekelbal extends Entity {
    constructor(run, sp) {
      super(run, sp.x - 13, sp.y - 30, 26, 26);
      const env = envOf(run);
      this.scale = env.scale;
      this.tier = env.tier;
      this.name = 'Stekelbitterbal';
      this.dmg = scaled(this, 12);
      const v = 140 + 22 * (this.tier - 1);
      this.vx = (U.chance(0.5) ? 1 : -1) * v;
      this.vy = (U.chance(0.5) ? 1 : -1) * v * 0.78;
      this.pogoable = true;
      this.freezable = true;
      this.t = 0;
    }
    solid(px, py) {
      const t = this.run.room.get(Math.floor(px / T), Math.floor(py / T));
      return t === TILE.SOLID || t === TILE.SPIKE;
    }
    update(dt) {
      this.t += dt;
      const room = this.run.room;
      let bounced = false;
      const nx = this.x + this.vx * dt;
      const lead = this.vx > 0 ? nx + this.w : nx;
      if (this.solid(lead, this.y + 2) || this.solid(lead, this.y + this.h - 2) || nx < 40 || nx + this.w > room.pw - 40) {
        this.vx = -this.vx;
        bounced = true;
      } else this.x = nx;
      const ny = this.y + this.vy * dt;
      const leadY = this.vy > 0 ? ny + this.h : ny;
      if (this.solid(this.x + 2, leadY) || this.solid(this.x + this.w - 2, leadY) || ny < 40 || ny + this.h > room.ph - 40) {
        this.vy = -this.vy;
        bounced = true;
      } else this.y = ny;
      if (bounced && audible(this.run, this.cx, this.cy)) {
        FL.Audio.sfx('clink');
        this.run.particles.sparks(this.cx, this.cy, 3, ['#cfd3e0', '#ffffff']);
      }
      touch(this, { x: this.x + 3, y: this.y + 3, w: this.w - 6, h: this.h - 6 }, this.dmg, 'stekelbal');
    }
    draw(g) {
      Pix.draw(g, S.get(Math.floor(this.t * 10) % 2 ? 'spikeball1' : 'spikeball0'), this.cx, this.cy, { rot: this.t * 5 * U.sign(this.vx) });
    }
  }

  // ================= Vetspuwer =================
  class Vetspuwer extends Entity {
    constructor(run, sp) {
      const f = (sp.props && sp.props.facing) || 1;
      const mountX = f > 0 ? sp.tx * T : (sp.tx + 1) * T;
      const my = sp.ty * T + T / 2;
      super(run, f > 0 ? mountX : mountX - 28, my - 20, 28, 40);
      const env = envOf(run);
      this.scale = env.scale;
      this.tier = env.tier;
      this.name = 'Vetspuwer';
      this.facing = f;
      this.mountX = mountX;
      this.mountY = my;
      this.z = -1;
      this.dmg = scaled(this, 13);
      this.phases = [2.0 - this.tier * 0.1, 0.55, 0.95];
      this.cycle = this.phases[0] + this.phases[1] + this.phases[2];
      this.t = (sp.tx * 0.43 + sp.ty * 0.71) % this.cycle;
      this.stage = -1;
      this.freezable = true;
      // straallengte: tot de eerste muur, maximaal 5-6 tegels
      const maxL = [150, 165, 185, 200][this.tier - 1];
      let L = 0;
      while (L < maxL && !run.room.solidAtPixel(mountX + f * (26 + L + 6), my)) L += 6;
      this.len = L;
    }
    get jetBox() {
      const f = this.facing, x0 = this.mountX + f * 26;
      return { x: f > 0 ? x0 : x0 - this.len, y: this.mountY - 13, w: this.len, h: 26 };
    }
    update(dt) {
      this.t += dt;
      const ph = this.t % this.cycle;
      const st = ph < this.phases[0] ? 0 : ph < this.phases[0] + this.phases[1] ? 1 : 2;
      if (st !== this.stage) {
        if (audible(this.run, this.mountX, this.mountY)) {
          if (st === 1) FL.Audio.sfx('bubble');
          if (st === 2) FL.Audio.sfx('vetSpray');
        }
        this.stage = st;
      }
      const run = this.run;
      if (st === 1 && Math.random() < dt * 14) {
        run.particles.add({ x: this.mountX + this.facing * 26, y: this.mountY + U.rand(-4, 4), vx: this.facing * U.rand(10, 40), vy: U.rand(-20, 40), life: 0.35, size: 2, size2: 1, color: K.fat, gravity: 500 });
      }
      if (st === 2) {
        if (Math.random() < dt * 30) {
          const d = U.rand(0, this.len);
          run.particles.add({ x: this.mountX + this.facing * (26 + d), y: this.mountY + U.rand(-10, 10), vx: this.facing * U.rand(60, 160), vy: U.rand(-60, 40), life: U.rand(0.2, 0.4), size: U.rand(2, 3), size2: 1, color: U.choose([K.fat, K.fatHi, '#ff9a2a']), gravity: 700, glow: true });
        }
        touch(this, this.jetBox, this.dmg, 'vetspuwer');
      }
    }
    light() { return this.stage === 2 ? { x: this.mountX + this.facing * (26 + this.len / 2), y: this.mountY, r: 34, color: '#ff9a2a' } : null; }
    draw(g) {
      const f = this.facing;
      Pix.draw(g, S.get('vetspuwer'), this.mountX, this.mountY, { flip: f < 0 });
      if (this.stage !== 2) return;
      const ph = (this.t % this.cycle) - this.phases[0] - this.phases[1];
      const grow = Math.min(1, ph / 0.12), fade = ph > this.phases[2] - 0.15 ? (this.phases[2] - ph) / 0.15 : 1;
      const L = Math.round(Pix.w(this.len) * grow);
      const X0 = Pix.w(this.mountX) + f * 13, Y = Pix.w(this.mountY);
      g.save();
      g.globalAlpha = Math.max(0.25, Math.round(fade * 8) / 8);
      for (let i = 0; i < L; i++) {
        const X = f > 0 ? X0 + i : X0 - i;
        const k = i / Math.max(1, L);
        const half = Math.round(2 + k * 4 + Math.sin(this.t * 40 + i * 0.7) * 1.2);
        g.fillStyle = Pix.OUT;
        g.fillRect(X, Y - half - 1, 1, half * 2 + 2);
        g.fillStyle = '#d8481a';
        g.fillRect(X, Y - half, 1, half * 2);
        g.fillStyle = K.fat;
        g.fillRect(X, Y - half + 1, 1, Math.max(1, half * 2 - 2));
        if (half > 2) { g.fillStyle = K.fatHi; g.fillRect(X, Y - 1, 1, 2); }
      }
      g.restore();
    }
  }

  // ================= Uitdagingskist =================
  // `uitleg`: de regels zoals de uitlegkaart ze toont bij binnenkomst (in slowmotion, zie Run.updateChallengeIntro)
  const CONDS = {
    NO_HIT: { name: 'Raak geen schade op', hud: 'Raak geen schade op',
      uitleg: ['Eén tik van een vijand of een val en de kist', 'gaat voorgoed op slot.'] },
    NO_JUMP: { name: 'Niet springen', hud: 'Niet springen',
      uitleg: ['Lopen, dashen en naar beneden vallen mag.', 'Eén sprong en de kist gaat voorgoed op slot.'] },
    KILL_ALL: { name: 'Versla alle vijanden in deze kamer', hud: 'Versla alle vijanden',
      uitleg: ['De kist blijft dicht tot de laatste vijand', 'in deze kamer verslagen is.'] },
    TIME_LIMIT: { name: 'Bereik de kist binnen 6 seconden', hud: 'Bereik de kist',
      uitleg: ['Je hebt 6 seconden om de kist aan te raken.', 'De klok start pas als je beweegt.'] },
    DONT_LOOK: { name: 'Kijk de kist niet aan', hud: 'Kijk de kist niet aan',
      uitleg: ['Kijk dichtbij niet naar de kist (een halve tel mag).', 'Dash er met je rug naartoe, of laat je erop vallen.'] }
  };
  const TIME_LIMIT = 6;
  // Niet kijken: alleen binnen ~8 tegels telt kijken mee, en je mag in totaal een halve tel kijken.
  // Lopend kom je net te kort, maar met een dash, een sprong erover of door erop te vallen lukt het.
  const LOOK_BUDGET = 0.55;
  const LOOK_RANGE_X = 256, LOOK_RANGE_Y = 170;
  // De klok van de tijdslimiet loopt pas zodra je beweegt (of na anderhalve tel stilstaan),
  // zodat de bannertekst en de deurovergang je geen tijd kosten.
  const IDLE_START = 1.5;

  class FairyChest extends Entity {
    constructor(run, sp) {
      super(run, sp.x - 24, sp.y - 44, 48, 44);
      this.name = 'Uitdagingskist';
      this.cond = (sp.props && sp.props.cond) || 'NO_HIT';
      this.state = 'active';
      this.z = -1;
      this.t = 0;
      this.glowT = 0;
      this.unlocked = false;
      this.lookLeft = LOOK_BUDGET;
      this.started = false;
      this.idleT = 0;
      this.warnT = 0;
      this.rewardT = 0;
      this.reward = null;
      this.key = sp.key;
    }
    get info() { return CONDS[this.cond]; }
    // Architect: deze kist is in een eerdere run met hetzelfde kasteel al geopend (of gesloten).
    markEmpty() { this.state = 'open'; }
    get timeLeft() { return Math.max(0, TIME_LIMIT - this.t); }
    // Bij elke binnenkomst begint de conditie opnieuw te tellen.
    onRoomEnter(run) {
      if (this.state !== 'active') return;
      const pl = run.player;
      this.t = 0;
      this.hurt0 = pl ? pl.hurtCount || 0 : 0;
      this.jump0 = pl ? pl.jumpCount || 0 : 0;
      this.lookLeft = LOOK_BUDGET;
      this.started = false;
      this.idleT = 0;
      this.unlocked = false;
      run.challenge = this;
      // Uitlegkaart met de wereld in slowmotion (start pas als de deurovergang klaar is).
      // De eerste keer rustig de tijd; kom je terug in deze kamer, dan korter.
      run.challengeIntro = { chest: this, t: 0, go: false, goT: 0 };
      FL.Audio.sfx('fairyHum');
    }
    enemiesLeft() {
      return this.run.entities.filter((e) => e.countsAsKill && !e.dead && !e.remove).length;
    }
    looking() {
      const pl = this.run.player;
      const dx = this.cx - pl.cx;
      return Math.abs(dx) > 18 && Math.abs(dx) < LOOK_RANGE_X && Math.abs(this.cy - pl.cy) < LOOK_RANGE_Y && U.sign(dx) === pl.facing;
    }
    get lookFrac() { return Math.max(0, this.lookLeft / LOOK_BUDGET); }
    update(dt) {
      this.glowT += dt;
      this.rewardT = Math.max(0, this.rewardT - dt);
      this.warnT = Math.max(0, this.warnT - dt);
      if (this.state !== 'active') return;
      const run = this.run, pl = run.player;
      if (pl.dead) return;
      run.challenge = this;
      if (!this.started) {
        this.idleT += dt;
        if (Math.abs(pl.vx) > 30 || Math.abs(pl.vy) > 60 || this.idleT > IDLE_START) this.started = true;
      }
      if (this.started) this.t += dt;
      // condities bewaken
      switch (this.cond) {
        case 'NO_HIT':
          if ((pl.hurtCount || 0) > this.hurt0) return this.fail();
          break;
        case 'NO_JUMP':
          if ((pl.jumpCount || 0) > this.jump0 || (pl.flying && pl.vy < -80)) return this.fail();
          break;
        case 'TIME_LIMIT':
          if (this.t > TIME_LIMIT) return this.fail();
          break;
        case 'DONT_LOOK':
          if (this.looking()) {
            this.lookLeft -= dt;
            if (this.lookLeft <= 0) return this.fail();
          }
          break;
        case 'KILL_ALL': {
          const was = this.unlocked;
          this.unlocked = this.enemiesLeft() === 0;
          if (this.unlocked && !was) {
            FL.Audio.sfx('fairyUnlock');
            run.particles.burst(this.cx, this.cy, { n: 16, speed: [60, 200], life: [0.4, 0.9], size: [2, 3], color: ['#c88aff', '#ffffff', '#ff6ad8'], glow: true, gravity: -80 });
          }
          break;
        }
      }
      // aanraken = openen (als het mag)
      const box = { x: this.x - 6, y: this.y - 6, w: this.w + 12, h: this.h + 6 };
      if (U.aabb(box, pl.hurtBox())) {
        if (this.cond === 'KILL_ALL' && !this.unlocked) {
          if (this.warnT <= 0) {
            run.floatText(this.cx, this.y - 16, 'Nog ' + this.enemiesLeft() + ' vijand(en)', '#c88aff');
            FL.Audio.sfx('nomana');
            this.warnT = 1.4;
          }
        } else this.open();
      }
    }
    open() {
      const run = this.run, pl = run.player;
      this.state = 'open';
      run.challenge = null;
      FL.Audio.sfx('fairyOpen');
      run.shake(4, 0.2);
      run.particles.burst(this.cx, this.y + 8, { n: 26, angle: [Math.PI * 1.1, Math.PI * 1.9], speed: [120, 320], life: [0.5, 1], size: [2, 4], size2: 1, color: ['#c88aff', '#ff6ad8', '#ffffff', '#ffd23f'], glow: true, gravity: 260 });
      run.onChestOpened(this);
      const r = FL.Runes.award(() => U.rand(0, 1));
      if (r) {
        this.reward = r;
        this.rewardT = 2.2;
        (run.runesFound = run.runesFound || []).push(r.id);
        run.showBanner('RUNE GEVONDEN: ' + r.def.name.toUpperCase(), r.slot.name + ' - ' + r.def.desc + ' Leg hem aan bij de Saustovenares.', r.def.color, 4.2);
        FL.Audio.sfx('rune');
      } else {
        // alle 55 runen al gevonden: een grote stat-bonus voor deze erfgenaam
        pl.stats.maxHP += 30;
        pl.stats.maxMP += 30;
        pl.heal(30, 30);
        run.showBanner('GROTE STAT-BONUS', '+30 Max HP en +30 Max MP voor deze erfgenaam.', '#9fe07a', 3.6);
        FL.Audio.sfx('rune');
      }
      run.spawnCoins(this.cx, this.y + 6, 6, 10, 1.2);
    }
    fail() {
      const run = this.run;
      // Tweede-Kans-Sleutel uit de snackkar: één keer opnieuw proberen
      if (run.inv && run.inv.second > 0) {
        const pl = run.player;
        run.inv.second--;
        this.t = 0;
        this.hurt0 = pl.hurtCount || 0;
        this.jump0 = pl.jumpCount || 0;
        this.lookLeft = LOOK_BUDGET;
        this.started = false;
        this.idleT = 0;
        FL.Audio.sfx('fairyUnlock');
        run.shake(3, 0.2);
        run.showBanner('TWEEDE KANS', 'De sleutel breekt, de kist blijft van het slot. Probeer het nog één keer.', '#c9a23a', 2.8);
        return;
      }
      this.state = 'failed';
      run.challenge = null;
      FL.Audio.sfx('fairyFail');
      run.shake(5, 0.25);
      run.particles.burst(this.cx, this.cy, { n: 14, speed: [60, 180], life: [0.4, 0.8], size: [2, 4], color: ['#5a5866', '#8a8ea0', '#3a3846'], gravity: 500 });
      run.particles.smoke(this.cx, this.cy, 5, '#4a4858');
      run.showBanner('UITDAGING MISLUKT', 'De kist sluit zich voorgoed.', '#8a8ea0', 2.2);
      run.onChestOpened(this);
    }
    light() {
      if (this.state === 'failed') return null;
      return { x: this.cx, y: this.cy, r: this.state === 'open' ? 22 : 30, color: '#c88aff' };
    }
    draw(g) {
      const name = this.state === 'open' ? 'fairyChestOpen' : this.state === 'failed' ? 'fairyChestLocked' : 'fairyChest';
      Pix.draw(g, S.get(name), this.cx, this.y + this.h + 2);
      const X = Pix.w(this.cx), Y = Pix.w(this.y);
      if (this.state === 'active') {
        // zwevend conditie-icoon met fonkels
        const bob = Math.round(Math.sin(this.glowT * 3) * 1.5);
        Pix.drawP(g, S.condIcon(this.cond), X, Y - 9 + bob);
        if (this.cond === 'TIME_LIMIT') {
          FL.Draw.text(g, this.timeLeft.toFixed(1), X, Y - 22 + bob, { color: this.timeLeft < 2 ? '#ff6a4a' : '#f3efe2', align: 'center', raw: true });
        }
        if (this.cond === 'KILL_ALL' && this.unlocked && Math.floor(this.glowT * 4) % 2) {
          g.fillStyle = '#ffffff';
          g.fillRect(X - 9, Y + 4, 1, 1);
          g.fillRect(X + 9, Y + 8, 1, 1);
        }
        const k = Math.floor(this.glowT * 5) % 4;
        g.fillStyle = '#f0d0ff';
        g.fillRect(X - 12 + k * 6, Y + 2 - (k % 2) * 3, 1, 1);
      }
      if (this.reward && this.rewardT > 0) {
        const k = 1 - this.rewardT / 2.2;
        Pix.drawP(g, S.runeIcon(this.reward.def.color), X, Y - 6 - Math.round(k * 22), { alpha: this.rewardT < 0.5 ? this.rewardT / 0.5 : 1 });
      }
    }
  }

  Object.assign(Ent, { Vorkval, Stekelbal, Vetspuwer, FairyChest, CHALLENGES: CONDS, CHALLENGE_TIME: TIME_LIMIT });
  Object.assign(Ent.extra, {
    vorkval: (run, sp) => new Vorkval(run, sp),
    stekelbal: (run, sp) => new Stekelbal(run, sp),
    vetspuwer: (run, sp) => new Vetspuwer(run, sp),
    fairy: (run, sp) => new FairyChest(run, sp)
  });
})(window.FL = window.FL || {});
