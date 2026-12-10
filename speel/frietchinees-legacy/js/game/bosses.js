// Frietchinees Legacy — game/bosses.js
// De vijf eindbazen (oplevering 6), elk in een eigen arena achter de baasdeur van zijn bioom:
//   Smeltor de Kaasschicht (Mayonaiseslot)   zweeft; ringen en salvo's van gesmolten kaas, kaasregen, spiraal
//   Kapitein Zoutwond (Frietofjord)          anker-boemerang, roept zoutvaatjes-bemanning op, zoutkristallen uit de vloer
//   Snarlsjel de Ui (Tempel)                 achtervolging; laat tranende uiendampen hangen, pelt zich in drie schillen
//   Eierbrij de Slijmer (Gevangenis, donker) splitst zich bij HP-drempels in steeds kleinere slijmers
//   Patat Jap + Krudebulk (Bunker)           fase 1: spiegelgevecht met de bloedlijn; fase 2 (v1.2): hij eet van de
//                                            Mega-Mosterdkroket, laat een dikke ruft en wordt Mega Patat Jap;
//                                            fase 3: leeggelopen versmelt hij met Krudebulk, de kolossale vetentiteit
// Elke baas heeft een titelkaart, een HP-balk onderin (HUD), fases met nieuwe aanvallen en een sterfscène.
// Na een overwinning brandt er een zegel op de Bunkerpoort (save.bossesDefeated) en verschijnt er een
// Frietportaal terug naar de voorkamer.
(function (FL) {
  'use strict';
  const U = FL.U;
  const Pix = FL.Pix;
  const S = FL.Sprites;
  const Ent = FL.Ent;
  const TILE = FL.TILE;
  const T = 32;
  const OUT = Pix.OUT;
  const FLOOR = 14 * T;           // bovenkant van de arenavloer (wereld-eenheden)
  const INTRO = 2.6;              // duur van de titelkaart

  function pixDisc(g, X, Y, r, col) {
    g.fillStyle = col;
    for (let dy = -r; dy <= r; dy++) {
      const hw = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)));
      g.fillRect(X - hw, Y + dy, hw * 2 + 1, 1);
    }
  }

  // ---------- gedeelde aanvallen ----------
  // Een bol (kaas, vet, traan, eigeel...) met outline en glimlicht.
  function orb(run, boss, x, y, vx, vy, o) {
    o = o || {};
    const col = o.color || '#f6c431', hi = o.hi || '#fff6c0';
    return run.proj.add(Object.assign({
      x, y, vx, vy, r: o.r || 10, team: 'enemy', dmg: Math.round(boss.dmg * (o.k || 0.75)), life: o.life || 4,
      gravity: o.gravity || 0, cause: boss.cause, kind: 'baas', ignoreWalls: !!o.ghost, blockable: true, pogoable: true,
      delay: o.delay || 0,
      draw(g, p) {
        const X = Pix.w(p.x), Y = Pix.w(p.y), R = Math.max(2, Pix.w(p.r));
        pixDisc(g, X, Y, R + 1, OUT);
        pixDisc(g, X, Y, R, col);
        g.fillStyle = hi;
        g.fillRect(X - Math.ceil(R / 2), Y - Math.ceil(R / 2), Math.max(1, R >> 1), Math.max(1, R >> 1));
      },
      dieColor: [col, hi]
    }, o.extra || {}));
  }
  // Waarschuwing (doet geen schade): knipperende rechthoek op de plek waar zo iets gebeurt.
  function warn(run, x, y, w, h, life, color) {
    run.proj.add({
      x, y, r: 1, team: 'fx', life, ignoreWalls: true, silentExpire: true, kind: 'waarschuwing',
      draw(g, p) {
        if (Math.floor(p.age * 12) % 2) return;
        const X = Pix.w(x), Y = Pix.w(y), W = Pix.w(w), H = Pix.w(h);
        g.fillStyle = color || '#ff3a3a';
        g.globalAlpha = 0.5;
        g.fillRect(X, Y, W, H);
        g.globalAlpha = 1;
        g.fillRect(X, Y, W, 1); g.fillRect(X, Y + H - 1, W, 1);
      }
    });
  }
  // Schokgolf over de vloer.
  function wave(run, boss, x, dir, o) {
    o = o || {};
    const col = o.color || '#f3efe2';
    run.proj.add({
      x, y: FLOOR - 16, vx: dir * (o.speed || 340), r: 15, team: 'enemy', dmg: Math.round(boss.dmg * (o.k || 0.8)), life: o.life || 3,
      cause: boss.cause, kind: 'golf', delay: o.delay || 0, pogoable: true,
      draw(g, p) {
        const X = Pix.w(p.x), Y = Pix.w(FLOOR);
        const h = 9 + (Math.floor(p.age * 20) % 2);
        g.fillStyle = OUT; g.fillRect(X - 8, Y - h - 1, 16, h + 1);
        g.fillStyle = col; g.fillRect(X - 7, Y - h, 14, h);
        g.fillStyle = '#ffffff'; g.fillRect(X - 7 + (dir > 0 ? 9 : 0), Y - h, 5, 2);
      },
      dieColor: [col]
    });
  }
  function aimAt(from, to) { return Math.atan2(to.cy - from.y, to.cx - from.x); }

  // ======================= Basis voor alle bazen =======================
  class Boss extends Ent.Enemy {
    constructor(run, x, y, w, h, o) {
      super(run, x, y, w, h, o);
      this.isBoss = true;
      this.bossId = o.id;
      this.title = o.title;
      this.color = o.color;
      this.hurtable = false;
      this.pogoable = false;
      this.state = 'sleep';
      this.st = 0;
      this.prevSt = -1;
      this.phase = 0;
      this.phases = o.phases || [0.66, 0.33];
      this.dyingT = -1;
      this.last = null;
      this.t = 0;
      this.z = 1;
    }
    get hpFrac() { return Math.max(0, this.hp / this.maxHp); }
    bossHp() { return Math.max(0, this.hp); }
    bossMax() { return this.maxHp; }
    setState(s) { this.state = s; this.st = 0; this.prevSt = -1; this.k = 0; }
    // kies een aanval uit de pool van deze fase, liefst niet twee keer dezelfde
    pick(pool) {
      const opts = pool.filter((a) => a !== this.last);
      const a = U.choose(opts.length ? opts : pool);
      this.last = a;
      return a;
    }
    // vuurt precies één keer zodra de statustijd `time` passeert (vergelijkt met de vorige frame-tijd,
    // niet met st - dt: dat geeft afrondingsfouten waardoor een moment soms helemaal wordt overgeslagen)
    at(time) { return this.st >= time && this.prevSt < time; }
    tick(dt) { this.prevSt = this.st; this.st += dt; }
    wake() {
      this.setState('intro');
      this.run.startBoss(this);
    }
    update(dt) {
      this.t += dt;
      this.flash = Math.max(0, this.flash - dt);
      if (this.dyingT >= 0) { this.updateDying(dt); return; }
      if (this.state === 'sleep') {
        if (!this.run.trans) this.wake();
        return;
      }
      if (this.state === 'intro') {
        this.tick(dt);
        this.introUpdate(dt);
        if (this.st >= INTRO) {
          this.hurtable = true;
          this.pogoable = true;
          this.setState('idle');
        }
        return;
      }
      const want = this.phases.filter((f) => this.hpFrac <= f).length;
      if (want > this.phase) {
        this.phase = want;
        this.onPhase(want);
      }
      // Nieuw Spel+: elke ronde een vlotter aanvalsritme (+12%, tot +48%) (oplevering 8)
      const tempo = 1 + 0.12 * Math.min(4, this.run.ngPlus || 0);
      this.tick(dt * tempo);
      this.think(dt * tempo);
      if (this.touchHurts()) this.contact();
    }
    introUpdate() {}
    onPhase() {
      FL.Audio.sfx('bossRoar');
      this.run.shake(5, 0.4);
      this.run.floatText(this.cx, this.y - 10, ['GRRR!', 'NU WORDT HET VET!', 'HEELLEKK!!'][this.phase % 3], this.color);
    }
    think() {}
    touchHurts() { return true; }
    die() {
      this.dead = true;
      this.hurtable = false;
      this.pogoable = false;
      this.dyingT = 0;
      const run = this.run;
      FL.Audio.sfx('boom');
      run.shake(9, 0.7);
      run.hitstop(0.3);
      for (const p of run.proj.list) if (p.team === 'enemy' || p.team === 'fx') run.proj.kill(p, false);
      this.onDie();
    }
    onDie() {}
    get dyingDur() { return 2.2; }
    updateDying(dt) {
      this.dyingT += dt;
      const run = this.run;
      if (Math.random() < dt * 14) {
        const x = this.x + Math.random() * this.w, y = this.y + Math.random() * this.h;
        run.particles.burst(x, y, { n: 8, speed: [60, 220], life: [0.3, 0.7], size: [3, 6], size2: 1, color: this.pieces, glow: true });
        if (Math.random() < 0.3) FL.Audio.sfx('crash');
      }
      if (this.dyingT >= this.dyingDur) {
        this.remove = true;
        Ent.debris(run, this.cx, this.cy, this.pieces, 30, 1.6);
        run.particles.ring(this.cx, this.cy, '#ffffff', 10, 140, 0.5);
        this.onGone();
      }
    }
    onGone() { this.run.onBossDefeated(this); }
    // sprite met witte flits en trillen tijdens de sterfscène
    drawBoss(g, spr, o) {
      o = Object.assign({}, o || {});
      let x = this.cx, y = this.y + this.h;
      if (this.dyingT >= 0) {
        x += Math.round((Math.random() - 0.5) * 10);
        o.flash = Math.floor(this.dyingT * 12) % 2 === 0;
        if (this.dyingT > this.dyingDur - 0.5) o.alpha = Math.max(0, (this.dyingDur - this.dyingT) / 0.5);
      } else if (this.flash > 0) o.flash = true;
      Pix.draw(g, spr, x, y, o);
    }
    // schaduw op de vloer
    drawShadow(g, w) {
      const X = Pix.w(this.cx), Y = Pix.w(FLOOR);
      g.fillStyle = 'rgba(8,4,12,0.45)';
      g.fillRect(X - w, Y - 1, w * 2, 2);
      g.fillRect(X - w + 3, Y - 2, w * 2 - 6, 1);
    }
  }

  // ======================= Smeltor de Kaasschicht =======================
  class Smeltor extends Boss {
    constructor(run, sp) {
      super(run, sp.x - 48, -140, 96, 84, {
        id: 'smeltor', name: 'Smeltor de Kaasschicht', title: 'Eerste van de Vettige Vier', color: '#ffd23f',
        hp: 900, dmg: 16, cause: 'smeltor', gold: [20, 12], pieces: ['#f6c431', '#ffe07a', '#c9901a']
      });
      this.baseY = 150;
      this.tx = this.x;
      this.ringRot = 0;
    }
    introUpdate() {
      const k = Math.min(1, this.st / 1.6);
      this.y = -140 + (this.baseY + 140) * (1 - Math.pow(1 - k, 3));
    }
    think(dt) {
      const run = this.run, pl = run.player, P = this.phase;
      this.facing = pl.cx < this.cx ? -1 : 1;
      const room = run.room;
      switch (this.state) {
        case 'idle': {
          if (this.st === dt || this.k === 0) {
            this.k = 1;
            const spots = [room.pw * 0.22, room.pw * 0.5, room.pw * 0.78];
            this.tx = U.choose(spots.filter((x) => Math.abs(x - this.cx) > 100)) - this.w / 2;
            this.baseY = U.rand(110, 190);
          }
          this.x += (this.tx - this.x) * Math.min(1, dt * 2.6);
          this.y += (this.baseY + Math.sin(this.t * 2.2) * 12 - this.y) * Math.min(1, dt * 3);
          if (this.st > [1.2, 0.9, 0.72][P]) {
            this.setState(this.pick([['ring', 'salvo'], ['ring', 'salvo', 'drip'], ['ring', 'salvo', 'drip', 'spiral']][P]));
          }
          break;
        }
        case 'ring': {
          const n = [8, 12, 14][P];
          const fire = (off) => {
            FL.Audio.sfx('blob');
            for (let i = 0; i < n; i++) {
              const a = (i / n) * Math.PI * 2 + off;
              orb(run, this, this.cx, this.cy + 10, Math.cos(a) * 210, Math.sin(a) * 210, { r: 11, ghost: false });
            }
          };
          if (this.at(0.45, dt)) { fire(this.ringRot); this.ringRot += 0.2; }
          if (P >= 1 && this.at(0.9, dt)) fire(this.ringRot + Math.PI / n);
          if (P >= 2 && this.at(1.35, dt)) fire(this.ringRot + Math.PI / (2 * n));
          if (this.st > [1.0, 1.4, 1.8][P]) this.setState('idle');
          break;
        }
        case 'salvo': {
          const n = [3, 5, 6][P], gap = 0.16;
          for (let i = 0; i < n; i++) {
            if (this.at(0.35 + i * gap, dt)) {
              const a = aimAt({ x: this.cx, y: this.cy }, pl) + U.rand(-0.12, 0.12);
              orb(run, this, this.cx, this.cy + 10, Math.cos(a) * 380, Math.sin(a) * 380, { r: 9, color: '#ffb020' });
              FL.Audio.sfx('shoot');
            }
          }
          if (this.st > 0.5 + n * gap) this.setState('idle');
          break;
        }
        case 'drip': {
          // kaasregen van het plafond, één druppel altijd boven de speler
          if (this.at(0.1, dt)) {
            const n = P >= 2 ? 8 : 6;
            for (let i = 0; i < n; i++) {
              const x = i === 0 ? pl.cx : U.rand(100, room.pw - 100);
              warn(run, x - 14, 64, 28, 16, 0.7, '#ffd23f');
              orb(run, this, x, 80, 0, 60, { r: 12, gravity: 1100, delay: 0.7, life: 3, color: '#ffe07a', k: 0.85 });
            }
            FL.Audio.sfx('drip');
          }
          if (this.st > 1.4) this.setState('idle');
          break;
        }
        case 'spiral': {
          this.k = (this.k || 0) + dt;
          while (this.k > 0.09) {
            this.k -= 0.09;
            this.ringRot += 0.42;
            for (const off of [0, Math.PI]) {
              const a = this.ringRot + off;
              orb(run, this, this.cx, this.cy + 10, Math.cos(a) * 190, Math.sin(a) * 190, { r: 9, color: '#ffc840' });
            }
          }
          if (this.st > 2.4) this.setState('idle');
          break;
        }
      }
    }
    draw(g) {
      if (this.dyingT < 0) this.drawShadow(g, 18);
      const mouth = this.state === 'ring' || this.state === 'salvo' || this.state === 'spiral' || this.state === 'intro';
      this.drawBoss(g, S.get(mouth && Math.floor(this.t * 6) % 2 ? 'smeltor1' : 'smeltor0'), { flip: this.facing > 0 });
    }
  }

  // ======================= Kapitein Zoutwond =======================
  class Zoutwond extends Boss {
    constructor(run, sp) {
      super(run, sp.x - 30, sp.y - 100, 60, 100, {
        id: 'zoutwond', name: 'Kapitein Zoutwond', title: 'Tweede van de Vettige Vier', color: '#8ad0ff',
        hp: 760, dmg: 18, cause: 'zoutwond', gold: [20, 14], pieces: ['#f3f3f6', '#1e4a7a', '#d8dce6'], phases: [0.5]
      });
      this.crew = [];
      this.anchor = null;
      this.onGround = false;
    }
    crewAlive() { this.crew = this.crew.filter((e) => !e.dead && !e.remove); return this.crew.length; }
    summon(n) {
      const run = this.run;
      for (let i = 0; i < n; i++) {
        const x = U.clamp(this.cx + (i % 2 ? 1 : -1) * U.rand(120, 220), 120, run.room.pw - 120);
        const e = Ent.create(run, { type: 'zoutvaatje', tx: Math.floor(x / T), ty: 13, x, y: FLOOR, props: {} });
        if (!e) continue;
        run.entities.push(e);
        this.crew.push(e);
        run.particles.smoke(x, FLOOR - 30, 5, '#e8e4f0');
      }
      FL.Audio.sfx('saltShake');
    }
    onPhase() {
      super.onPhase();
      this.run.floatText(this.cx, this.y - 24, 'ALLE HENS AAN DEK!', '#8ad0ff');
      this.summon(2);
    }
    onDie() { for (const e of this.crew) if (!e.dead) e.die(); }
    crystal(x, delay) {
      const run = this.run;
      warn(run, x - 22, FLOOR - 10, 44, 10, delay, '#8ad0ff');
      run.proj.add({
        x, y: FLOOR - 46, r: 26, team: 'enemy', dmg: Math.round(this.dmg * 0.9), life: 1.5, delay, persistent: true,
        ignoreWalls: true, cause: 'zoutwond', kind: 'zoutkristal', silentExpire: true,
        draw(g, p) {
          const X = Pix.w(p.x), Y = Pix.w(FLOOR);
          const k = Math.min(1, p.age / 0.12) * (p.age > p.life - 0.3 ? (p.life - p.age) / 0.3 : 1);
          for (const [dx, h, w] of [[-8, 26, 5], [0, 40, 7], [8, 30, 5], [-14, 14, 3], [14, 18, 3]]) {
            const hh = Math.round(h * k);
            if (hh <= 0) continue;
            g.fillStyle = OUT; g.fillRect(X + dx - w / 2 - 1, Y - hh - 1, w + 2, hh + 1);
            g.fillStyle = '#e8f4ff'; g.fillRect(X + dx - w / 2, Y - hh, w, hh);
            g.fillStyle = '#8ad0ff'; g.fillRect(X + dx + w / 2 - 2, Y - hh + 2, 2, hh - 2);
            g.fillStyle = '#ffffff'; g.fillRect(X + dx - w / 2, Y - hh, Math.max(1, w >> 1), 1);
          }
        },
        onDeath(p, r) { r.particles.burst(p.x, FLOOR - 20, { n: 6, speed: [60, 160], life: [0.3, 0.5], size: [2, 3], size2: 1, color: ['#e8f4ff', '#8ad0ff'], gravity: 900 }); }
      });
    }
    think(dt) {
      const run = this.run, pl = run.player, P = this.phase;
      if (this.state !== 'leap') this.vx *= Math.exp(-8 * dt);
      this.vy += 1900 * dt;
      const wasGround = this.onGround;
      FL.Physics.move(this, dt, run.room);
      if (this.state !== 'anchor') this.facing = pl.cx < this.cx ? -1 : 1;
      switch (this.state) {
        case 'idle':
          if (this.st > [0.7, 0.45][P]) this.setState('walk');
          break;
        case 'walk': {
          this.vx = this.facing * [95, 130][P];
          if (this.st > 1.1) {
            const pool = ['anchor', 'crystals', 'anchor'];
            if (this.crewAlive() < [2, 3][P]) pool.push('crew');
            if (P >= 1) pool.push('leap', 'crystals');
            this.setState(this.pick(pool));
          }
          break;
        }
        case 'anchor': {
          if (this.at(0.4, dt)) {
            FL.Audio.sfx('slash');
            const boss = this;
            const tx = U.clamp(pl.cx, 100, run.room.pw - 100), ty = Math.min(FLOOR - 40, pl.cy);
            this.anchor = run.proj.add({
              x: this.cx + this.facing * 30, y: this.cy, r: 18, team: 'enemy', dmg: Math.round(this.dmg * 0.9), life: 3.5,
              persistent: true, ignoreWalls: true, cause: 'zoutwond', kind: 'anker', pogoable: true, back: false,
              tx, ty, rot: 0, vr: 14,
              update(p, d) {
                if (!p.back) {
                  p.x += (p.tx - p.x) * Math.min(1, d * 4);
                  p.y += (p.ty - p.y) * Math.min(1, d * 4);
                  if (p.age > 0.6) p.back = true;
                } else {
                  const dx = boss.cx - p.x, dy = boss.cy - p.y, dist = Math.hypot(dx, dy);
                  const sp = 820 + p.age * 160;
                  p.x += (dx / (dist || 1)) * sp * d;
                  p.y += (dy / (dist || 1)) * sp * d;
                  if (dist < 40 || boss.dead) run.proj.kill(p, false);
                }
              },
              draw(g, p) { Pix.drawP(g, S.get('anker'), Pix.w(p.x), Pix.w(p.y), { rot: p.rot }); },
              dieColor: ['#8a8e98']
            });
            if (P >= 1) {
              // tweede anker als boog over de vloer
              orb(run, this, this.cx, this.cy - 20, this.facing * 300, -620, { r: 12, gravity: 1300, color: '#d8dce6', hi: '#ffffff', life: 2 });
            }
          }
          if ((this.st > 0.5 && this.anchor && this.anchor.dead) || this.st > 2.4) { this.anchor = null; this.setState('idle'); }
          break;
        }
        case 'crew':
          if (this.at(0.35, dt)) this.summon(P >= 1 ? 2 : 1);
          if (this.st > 1.0) this.setState('idle');
          break;
        case 'crystals': {
          if (this.at(0.3, dt)) {
            FL.Audio.sfx('saltShot');
            if (P === 0) {
              for (const off of [-150, 0, 150]) this.crystal(U.clamp(pl.cx + off, 90, run.room.pw - 90), 0.75);
            } else {
              const dir = pl.cx < this.cx ? -1 : 1;
              for (let i = 1; i <= 7; i++) {
                const x = this.cx + dir * i * 110;
                if (x < 80 || x > run.room.pw - 80) break;
                this.crystal(x, 0.5 + i * 0.12);
              }
            }
          }
          if (this.st > 1.6) this.setState('idle');
          break;
        }
        case 'leap': {
          if (this.at(0.25, dt)) {
            this.vy = -980;
            this.vx = U.clamp((pl.cx - this.cx) * 1.15, -560, 560);
            FL.Audio.sfx('djump');
          }
          if (this.st > 0.4 && this.onGround && !wasGround) {
            FL.Audio.sfx('golemSlam');
            run.shake(7, 0.35);
            wave(run, this, this.cx, -1, { color: '#e8f4ff' });
            wave(run, this, this.cx, 1, { color: '#e8f4ff' });
            this.vx = 0;
            this.setState('idle');
          }
          if (this.st > 2.5) this.setState('idle');
          break;
        }
      }
    }
    draw(g) {
      const throwing = this.state === 'anchor' && this.st > 0.4;
      const walk = this.state === 'walk' ? Math.floor(this.t * 6) % 2 : 0;
      const spr = S.get(throwing ? 'zoutwondThrow' : 'zoutwond' + walk);
      this.drawBoss(g, spr, { flip: this.facing < 0 });
      if (this.state === 'anchor' && this.st < 0.4) {
        const X = Pix.w(this.cx), Y = Pix.w(this.y);
        Pix.drawP(g, S.get('anker'), X + this.facing * 12, Y - 4, { rot: -this.facing * this.st * 4 });
      }
    }
  }

  // ======================= Snarlsjel de Ui =======================
  const ONION = { 3: [100, 104], 2: [84, 88], 1: [68, 72] };
  class Snarlsjel extends Boss {
    constructor(run, sp) {
      super(run, sp.x - 50, sp.y - 104, 100, 104, {
        id: 'snarlsjel', name: 'Snarlsjel de Ui', title: 'Derde van de Vettige Vier', color: '#ff6ad8',
        hp: 700, dmg: 20, cause: 'snarlsjel', gold: [22, 16], pieces: ['#a8507a', '#e8c0d8', '#5a9a3a']
      });
      this.layer = 3;
      this.cloudT = 0;
      this.hopT = 0;
      this.onGround = false;
    }
    resize(layer) {
      const [w, h] = ONION[layer];
      const cx = this.cx, bottom = this.y + this.h;
      this.w = w; this.h = h;
      this.x = cx - w / 2; this.y = bottom - h;
    }
    onPhase() {
      super.onPhase();
      this.setState('peel');
    }
    cloud() {
      const run = this.run;
      const live = run.proj.list.filter((p) => p.kind === 'uiendamp').length;
      if (live > 18) return;
      run.proj.add({
        x: this.cx + U.rand(-20, 20), y: FLOOR - U.rand(22, 60), vx: U.rand(-12, 12), vy: U.rand(-8, 4), r: 22,
        team: 'enemy', dmg: Math.round(this.dmg * 0.45), life: [5, 6, 7][this.phase], persistent: true, ignoreWalls: true,
        cause: 'snarlsjel', kind: 'uiendamp', silentExpire: true, seed: Math.random() * 6,
        update(p, d) { p.x += p.vx * d; p.y += p.vy * d; p.vx *= Math.exp(-d); p.vy *= Math.exp(-d); },
        draw(g, p) {
          const k = p.age / p.life;
          const X = Pix.w(p.x), Y = Pix.w(p.y), R = Math.round(10 + Math.sin(p.age * 2 + p.seed) * 1.5);
          g.save();
          g.globalAlpha = Math.round((k < 0.1 ? k / 0.1 : k > 0.8 ? (1 - k) / 0.2 : 1) * 5) / 8;
          pixDisc(g, X - 5, Y + 2, R - 3, '#7a4a9a');
          pixDisc(g, X + 5, Y, R - 4, '#9a6ac0');
          pixDisc(g, X, Y - 3, R - 2, '#c89ae8');
          g.fillStyle = '#8ad0ff';
          g.fillRect(X - 3 + Math.round(Math.sin(p.age * 4 + p.seed) * 3), Y + R - 4, 1, 2);
          g.restore();
        }
      });
    }
    tears(n, spread) {
      const run = this.run;
      for (let i = 0; i < n; i++) {
        const dir = i % 2 ? 1 : -1;
        orb(run, this, this.cx, this.y + 20, dir * U.rand(80, spread), U.rand(-720, -420), {
          r: 8, gravity: 1300, color: '#8ad0ff', hi: '#ffffff', life: 3, k: 0.6
        });
      }
      FL.Audio.sfx('drip');
    }
    think(dt) {
      const run = this.run, pl = run.player, P = this.phase;
      this.vy += 1900 * dt;
      const wasGround = this.onGround;
      FL.Physics.move(this, dt, run.room);
      const spd = [160, 220, 285][P];
      switch (this.state) {
        case 'idle':
          this.vx *= Math.exp(-6 * dt);
          if (this.st > [0.6, 0.45, 0.3][P]) this.setState(this.pick(P === 0 ? ['chase', 'chase', 'leap'] : ['chase', 'leap', 'cry', 'chase']));
          break;
        case 'chase': {
          this.facing = pl.cx < this.cx ? -1 : 1;
          this.vx = U.approach(this.vx, this.facing * spd, 900 * dt);
          this.hopT -= dt;
          if (this.onGround && this.hopT <= 0) { this.vy = -330; this.hopT = 0.42; }
          this.cloudT -= dt;
          if (this.cloudT <= 0) { this.cloud(); this.cloudT = [0.42, 0.34, 0.28][P]; }
          if (this.st > 2.6) this.setState('idle');
          break;
        }
        case 'leap': {
          if (this.at(0.3, dt)) {
            this.vy = -1050;
            this.vx = U.clamp((pl.cx - this.cx) * 1.2, -620, 620);
            FL.Audio.sfx('djump');
          }
          if (this.st > 0.45 && this.onGround && !wasGround) {
            run.shake(6, 0.3);
            FL.Audio.sfx('golemSlam');
            this.tears(6 + P * 2, 360);
            this.cloud(); this.cloud();
            this.vx = 0;
            this.setState('idle');
          }
          if (this.st > 2.5) this.setState('idle');
          break;
        }
        case 'cry': {
          this.vx *= Math.exp(-8 * dt);
          this.k = (this.k || 0) + dt;
          while (this.k > 0.11) { this.k -= 0.11; this.tears(1, 420); }
          if (this.st > 1.6) this.setState('idle');
          break;
        }
        case 'peel': {
          this.vx = 0;
          if (this.at(0.4, dt)) {
            this.hurtable = false;
            this.layer = 3 - this.phase;
            this.resize(this.layer);
            FL.Audio.sfx('break');
            Ent.debris(run, this.cx, this.cy, ['#a8507a', '#7a2a50', '#e8c0d8'], 26, 1.4);
            run.floatText(this.cx, this.y - 10, 'SNIF... EEN SCHIL MINDER', '#ff6ad8');
          }
          if (this.st > 1.0) { this.hurtable = true; this.setState('chase'); }
          break;
        }
      }
    }
    draw(g) {
      const squash = (this.state === 'chase' && this.onGround) || this.state === 'peel' ? Math.floor(this.t * 8) % 2 : 0;
      this.drawBoss(g, S.get('snarlsjel' + this.layer + (squash ? 'b' : 'a')), { flip: this.facing > 0 });
    }
  }

  // ======================= Eierbrij de Slijmer =======================
  const BLOB = {
    3: { w: 120, h: 88, hp: 320, dmg: 22, wait: 1.15, jump: 720, spr: 'eierbrij3' },
    2: { w: 80, h: 62, hp: 140, dmg: 18, wait: 0.85, jump: 660, spr: 'eierbrij2' },
    1: { w: 50, h: 38, hp: 60, dmg: 14, wait: 0.6, jump: 600, spr: 'eierbrij1' }
  };
  const fullHp = (size) => BLOB[size].hp + (size > 1 ? 2 * fullHp(size - 1) : 0);

  class EierBlob extends Ent.Enemy {
    constructor(run, boss, x, y, size) {
      const B = BLOB[size];
      super(run, x - B.w / 2, y - B.h, B.w, B.h, {
        name: 'Eierbrij de Slijmer', hp: B.hp, dmg: B.dmg, cause: 'eierbrij', gold: [size, 8],
        pieces: ['#f3efe2', '#f6a820', '#ffd86a']
      });
      this.boss = boss;
      this.size = size;
      this.wait = B.wait;
      this.onGround = false;
      this.invuln = 0.35;
      this.facing = 1;
      this.countsAsKill = size === 1;
      this.z = 1;
      this.k = this.maxHp / B.hp;   // bioom- en vloekschaal, ook voor de kleintjes die nog komen
    }
    potential() { return this.dead ? 0 : Math.max(0, this.hp) + (this.size > 1 ? 2 * fullHp(this.size - 1) * this.k : 0); }
    takeHit(h) {
      if (this.invuln > 0) return null;
      return super.takeHit(h);
    }
    onHurt(h) { if (this.size === 1) this.vx = (U.sign(h.kbx) || 1) * 160; }
    die() {
      this.dead = true;
      this.hurtable = false;
      this.pogoable = false;
      this.remove = true;
      const run = this.run;
      FL.Audio.sfx(this.size > 1 ? 'splatBig' : 'splat');
      run.particles.splat(this.cx, this.cy, ['#f3efe2', '#f6a820'], 12);
      if (this.size > 1) {
        // splitsen in twee kleinere slijmers
        for (const dir of [-1, 1]) {
          const c = new EierBlob(run, this.boss, this.cx + dir * 20, this.y + this.h, this.size - 1);
          c.vx = dir * 220;
          c.vy = -560;
          c.wait = 0.9;
          run.entities.push(c);
          this.boss.blobs.push(c);
        }
        run.floatText(this.cx, this.y - 6, 'SPLITS!', '#f6a820');
      } else {
        run.spawnCoins(this.cx, this.cy, 2, 10);
      }
    }
    update(dt) {
      this.t += dt;
      this.flash = Math.max(0, this.flash - dt);
      this.invuln = Math.max(0, this.invuln - dt);
      const run = this.run, pl = run.player;
      this.vy += 1700 * dt;
      const was = this.onGround;
      FL.Physics.move(this, dt, run.room);
      if (this.onGround) {
        this.vx *= Math.exp(-10 * dt);
        if (!was && this.t > 0.3) this.land();
        // hoe minder slijmers er over zijn, hoe feller ze springen
        this.wait -= dt * (1 + (this.boss.angerLevel() * 0.5));
        if (this.wait <= 0) {
          const B = BLOB[this.size];
          this.facing = pl.cx < this.cx ? -1 : 1;
          this.vy = -B.jump * U.rand(0.85, 1.05);
          this.vx = U.clamp((pl.cx - this.cx) * 1.0, -300, 300);
          this.wait = B.wait * U.rand(0.8, 1.2);
          FL.Audio.sfx('blob');
        }
      }
      this.contact();
    }
    land() {
      const run = this.run;
      run.shake(this.size * 1.5, 0.15);
      run.particles.dust(this.cx, this.y + this.h, 4 + this.size * 2);
      if (this.size >= 2) {
        for (const dir of [-1, 1]) {
          orb(run, this, this.cx, this.y + 10, dir * U.rand(160, 260), -U.rand(420, 560), { r: 8, gravity: 1300, color: '#f6a820', hi: '#ffd86a', life: 2.5, k: 0.7 });
        }
      }
      if (this.size === 3) {
        wave(run, this, this.cx, -1, { color: '#f3efe2', speed: 300 });
        wave(run, this, this.cx, 1, { color: '#f3efe2', speed: 300 });
      }
    }
    light() { return { x: this.cx, y: this.cy, r: 26 + this.size * 14, color: '#f6c431' }; }
    draw(g) {
      const B = BLOB[this.size];
      const hi = !this.onGround ? 'b' : 'a';
      const o = {};
      if (this.flash > 0) o.flash = true;
      if (this.invuln > 0 && Math.floor(this.invuln * 16) % 2) o.alpha = 0.5;
      Pix.draw(g, S.get(B.spr + hi), this.cx, this.y + this.h, o);
    }
  }

  // De baas zelf is de regisseur van alle slijmers: zijn HP-balk is wat er van de hele familie over is.
  class Eierbrij extends Boss {
    constructor(run, sp) {
      super(run, sp.x - 10, sp.y - 20, 20, 20, {
        id: 'eierbrij', name: 'Eierbrij de Slijmer', title: 'Vierde van de Vettige Vier', color: '#ff7a3a',
        hp: fullHp(3), dmg: 20, cause: 'eierbrij', gold: [26, 18], pieces: ['#f3efe2', '#f6a820', '#ffd86a'], phases: []
      });
      this.blobs = [];
      this.spawnX = sp.x;
      this.hurtable = false;
      this.countsAsKill = false;
      this.scaleK = this.maxHp / fullHp(3);
    }
    alive() { this.blobs = this.blobs.filter((b) => !b.dead && !b.remove); return this.blobs; }
    bossHp() {
      if (this.state === 'sleep' || this.state === 'intro') return this.maxHp;
      let n = 0;
      for (const b of this.alive()) n += b.potential();
      return n;
    }
    angerLevel() { return Math.min(3, Math.max(0, this.alive().length - 1) / 2); }
    introUpdate(dt) {
      if (this.at(0.6, dt)) {
        const b = new EierBlob(this.run, this, this.spawnX, 120, 3);
        b.vy = 200;
        b.wait = 2.2;
        this.run.entities.push(b);
        this.blobs.push(b);
        FL.Audio.sfx('splatBig');
      }
    }
    update(dt) {
      super.update(dt);
      if (this.state !== 'intro') this.hurtable = false;
      this.pogoable = false;
    }
    think() {
      const list = this.alive();
      // de regisseur volgt de laatste slijmer (voor de sterfscène en de gouden regen)
      if (list.length) { this.x = list[0].cx - this.w / 2; this.y = list[0].cy - this.h / 2; }
      this.hp = this.bossHp();
      if (!list.length && this.state !== 'intro') this.die();
    }
    touchHurts() { return false; }
    get dyingDur() { return 1.4; }
    draw() {}
  }

  // ======================= Cutscene (v1.2) =======================
  // Een rij "beats" met zwarte balken boven en onder. De run zet de erfgenaam stil en laat de camera
  // `focus` volgen. Elke beat: { who, color, text, big, dur, hold, until(), enter(scene) }.
  //   text  verschijnt letter voor letter in de onderste balk; Enter = sneller / volgende
  //   hold  niet weg te drukken (voor getimede acties); until() houdt de beat vast tot het waar is
  // Zonder toetsen loopt alles vanzelf door (dur), zodat een cutscene nooit kan blijven hangen.
  const I = FL.Input;
  const D = FL.Draw;
  class Cutscene {
    constructor(run, beats, o) {
      o = o || {};
      this.run = run;
      this.beats = beats;
      this.focus = o.focus || null;
      this.onDone = o.onDone || null;
      this.i = -1;
      this.t = 0;
      this.age = 0;
      this.barK = 0;
      this.chars = 0;
      this.talkT = 0;
      this.closing = false;
      this.done = false;
      this.fog = 0;            // groengele walm over het hele beeld (de ruft)
      this.next();
    }
    get beat() { return this.beats[this.i] || null; }
    next() {
      this.i++;
      this.t = 0;
      this.chars = 0;
      const b = this.beat;
      if (!b) { this.closing = true; return; }
      if (b.focus) this.focus = b.focus;
      if (b.enter) b.enter(this);
    }
    update(dt) {
      this.t += dt;
      this.age += dt;
      this.fog = Math.max(0, this.fog - dt * 0.22);
      this.barK = U.approach(this.barK, this.closing ? 0 : 1, dt * 3.5);
      if (this.closing) {
        if (this.barK <= 0 && !this.done) {
          this.done = true;
          if (this.onDone) this.onDone();
        }
        return;
      }
      const b = this.beat;
      const len = b.text ? b.text.length : 0;
      if (len && this.chars < len) {
        const before = Math.floor(this.chars);
        this.chars = Math.min(len, this.chars + dt * (b.big ? 26 : 42));
        if (Math.floor(this.chars) > before) {
          this.talkT -= dt;
          if (this.talkT <= 0) { FL.Audio.sfx('talk'); this.talkT = 0.07; }
        }
      }
      const full = this.chars >= len;
      const press = this.age > 0.4 && (I.pressed('confirm') || I.pressed('attack') || I.pressed('jump'));
      if (!full && press && !b.hold && this.t > 0.12) { this.chars = len; return; }
      if (b.until && !b.until() && this.t < 8) return;
      const dur = b.dur != null ? b.dur : len / 42 + 2.4;
      if (this.t >= dur || (full && press && !b.hold && this.t > 0.25)) this.next();
    }
    draw(g) {
      const k = this.barK;
      if (this.fog > 0) D.dim(g, Math.min(0.5, this.fog * 0.5), '#9aa820');
      if (k <= 0) return;
      const top = Math.round(22 * k), bot = Math.round(46 * k);
      g.fillStyle = '#08060c';
      g.fillRect(0, 0, 480, top);
      g.fillRect(0, 270 - bot, 480, bot);
      g.fillStyle = '#b06cff';
      g.fillRect(0, top, 480, 1);
      g.fillRect(0, 270 - bot - 1, 480, 1);
      const b = this.beat;
      if (!b || this.closing || k < 0.95 || !b.text) return;
      const y0 = 270 - bot + 4;
      if (b.big) {
        const jx = Math.round(Math.sin(this.age * 40) * 1.5);
        D.text(g, b.text.slice(0, Math.floor(this.chars)), 240 + jx, y0 + 12, { color: b.color || '#e3b22b', align: 'center', scale: 2, shadow: '#111118' });
        return;
      }
      if (b.who) D.text(g, b.who, 20, y0, { color: b.color || '#ffd23f' });
      const lines = D.wrap(b.text, 440, 1);
      let used = 0;
      const shown = b.text.slice(0, Math.floor(this.chars));
      lines.forEach((ln, n) => {
        D.text(g, shown.slice(used, used + ln.length), 20, y0 + (b.who ? 11 : 4) + n * 10, { color: b.who ? '#f3efe2' : '#c9b98a' });
        used += ln.length + 1;
      });
      if (this.chars >= b.text.length && !b.hold && Math.floor(this.age * 2) % 2) D.text(g, 'Enter', 462, 270 - 12, { color: '#6a6070', align: 'right' });
    }
  }

  // De Mega-Mosterdkroket op zijn sokkel, achter in de bunker. Na de hap van Patat Jap zit er een stuk uit.
  class MegaKroket extends Ent.Entity {
    constructor(run, sp) {
      super(run, sp.x - 46, sp.y - 110, 92, 110);
      this.name = 'Mega-Mosterdkroket';
      this.t = 0;
      this.z = -2;
      this.bitten = false;
      this.floorY = sp.y;
    }
    update(dt) {
      this.t += dt;
      if (!Pix.flat && Math.random() < dt * 5) {
        this.run.particles.add({ x: this.cx + U.rand(-40, 40), y: this.floorY - 62 - U.rand(0, 40), vx: U.rand(-8, 8), vy: U.rand(-40, -15),
          life: U.rand(0.6, 1.2), size: 2, size2: 1, color: U.choose(['#ffd23f', '#fff6c0', '#e3b22b']), glow: true });
      }
    }
    get biteSpot() { return { x: this.cx - 38, y: this.floorY - 78 }; }
    light() { return { x: this.cx, y: this.floorY - 74, r: 70 + Math.round(Math.sin(this.t * 3) * 3), color: '#ffd23f' }; }
    draw(g) {
      const X = Pix.w(this.cx), Y = Pix.w(this.floorY);
      Pix.drawP(g, S.get('kroketSokkel'), X, Y);
      Pix.drawP(g, S.get(this.bitten ? 'megaKroket1' : 'megaKroket0'), X, Y - 26 - Math.round(Math.sin(this.t * 2) * 1.5) - 2);
    }
  }

  // Patat Jap en Mega Patat Jap tekenen: de heldensprite van de bloedlijn in donkere kleuren, `k` keer zo groot.
  function drawJap(g, b, k, glow, alpha) {
    const frames = b.frames;
    const set = frames[b.anim] || frames.idle;
    const idx = b.anim === 'run' ? Math.floor(b.animT * 13) % set.length : b.anim === 'idle' ? Math.floor(b.animT * 5) % set.length : 0;
    const spr = set[idx];
    const X = Pix.w(b.cx), Y = Pix.w(b.y + b.h);
    g.save();
    g.translate(X, Y);
    g.scale(b.facing * k, k);
    if (!Pix.flat && glow) {
      g.globalAlpha = Math.round(alpha * 4) / 8;
      const tint = spr.tinted(glow);
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(tint, -spr.ox + dx, -spr.oy + dy);
    }
    g.globalAlpha = Math.round(alpha * 8) / 8;
    const sp = S.get('spatula');
    const ang = b.anim === 'attack' ? 0.6 : b.anim === 'cast' ? -1.4 : 0.8;
    const weapon = () => { g.save(); g.translate(spr.hand.x, spr.hand.y); g.rotate(ang); g.drawImage(sp.img, -sp.ox, -sp.oy); g.restore(); };
    if (b.anim !== 'attack') weapon();
    g.drawImage(spr.img, -spr.ox, -spr.oy);
    if (b.flash > 0 || b.whiteFlash) g.drawImage(spr.white, -spr.ox, -spr.oy);
    if (b.anim === 'attack') weapon();
    g.restore();
  }

  // Een mosterdgaswolk die blijft hangen (de ruften van Mega Patat Jap).
  function gasCloud(run, boss, x, y, vx, vy, life, k) {
    return run.proj.add({
      x, y, vx, vy, r: 24, team: 'enemy', dmg: Math.round(boss.dmg * (k || 0.45)), life, persistent: true, ignoreWalls: true,
      cause: boss.cause, kind: 'mosterdgas', silentExpire: true, seed: Math.random() * 6,
      update(p, d) { p.x += p.vx * d; p.y += p.vy * d; p.vx *= Math.exp(-1.2 * d); p.vy *= Math.exp(-1.2 * d); },
      draw(g, p) {
        const f = p.age / p.life;
        const X = Pix.w(p.x), Y = Pix.w(p.y), R = Math.round(11 + Math.sin(p.age * 2 + p.seed) * 1.5);
        g.save();
        g.globalAlpha = Math.round((f < 0.1 ? f / 0.1 : f > 0.8 ? (1 - f) / 0.2 : 1) * 5) / 8;
        pixDisc(g, X - 5, Y + 2, R - 3, '#7a8a1e');
        pixDisc(g, X + 5, Y, R - 4, '#a8b030');
        pixDisc(g, X, Y - 3, R - 2, '#d8d860');
        g.restore();
      }
    });
  }
  // Alleen voor de show (doet geen pijn): een groengele walm.
  function fartPuff(run, x, y, dir, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = (dir > 0 ? 0 : Math.PI) + U.rand(-0.7, 0.7);
      const sp = U.rand(speed * 0.3, speed);
      run.particles.add({ x: x + U.rand(-8, 8), y: y + U.rand(-10, 10), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - 20, life: U.rand(0.8, 2.0),
        size: U.rand(10, 16), size2: U.rand(30, 56), color: U.choose(['#a8b030', '#d8d860', '#7a8a1e', '#c8c848']), alpha: 0.7, drag: 1.4 });
    }
  }

  // ======================= Patat Jap (finale, fase 1) =======================
  class PatatJap extends Boss {
    constructor(run, sp) {
      super(run, sp.x - 13, sp.y - 54, 26, 54, {
        id: 'patatjap', name: 'Patat Jap', title: 'Duistere Zoon - Fase 1', color: '#b06cff',
        hp: 560, dmg: 16, cause: 'patatjap', gold: [0, 1], pieces: ['#2a2433', '#b06cff', '#9a8aa8'], phases: [0.5]
      });
      this.megaK = 1;
      this.walkTo = null;
      this.growing = false;
      this.cutscene = null;
      this.introDone = false;
      const heir = run.heir;
      this.palette = S.patatJapPalette(heir);
      this.frames = S.hero(this.palette);
      this.spellDef = FL.SpellDefs[heir.spellId] || FL.SpellDefs[FL.SpellOrder[0]];
      this.castKind = (FL.U.hashString(heir.spellId || 'x') % 3);
      this.anim = 'idle';
      this.animT = 0;
      this.onGround = false;
      this.alpha = 1;
      this.copyText = 'kopieert ' + heir.name + ', ' + FL.Heirs.className(heir);
    }
    get kroket() { return this.run.entities.find((e) => e instanceof MegaKroket) || null; }
    // Eerst een stukje verhaal (v1.2), dan pas de titelkaart en het gevecht.
    wake() {
      const run = this.run;
      if (this.introDone) { super.wake(); return; }
      if (run.scene) return;
      this.facing = run.player.cx < this.cx ? -1 : 1;
      const PJ = { who: 'Patat Jap', color: '#b06cff' };
      const save = FL.Save.load() || {};
      const vader = run.heir && run.heir.firstName === 'Frietchinees';
      let beats;
      if (save.finaleGezien) {
        // al eens gezien: de korte versie
        beats = [
          Object.assign({ text: vader ? 'HEELLEKK!! Daar ben je weer, vader. Je leert het ook nooit.' : 'HEELLEKK!! Alweer eentje van vaders bloedlijn. Jullie blijven maar komen.' }, PJ),
          Object.assign({ text: 'De kroket blijft hier. En jij blijft hier ook: onder de grond.' }, PJ)
        ];
      } else {
        beats = [
          { text: 'De Bunker. Op een sokkel van gestold frituurvet ligt hij te glimmen: de Mega-Mosterdkroket.', focus: this.kroket || this },
          Object.assign({ focus: this, text: vader ? 'HEELLEKK!! Daar ben je dan, vader. Kom je me weer vertellen dat mijn frieten te slap zijn?'
            : 'HEELLEKK!! Daar ben je dan. Nog een erfgenaam van vader. Hoeveel van jullie heeft hij er eigenlijk gebakken?' }, PJ),
          Object.assign({ text: 'Hij frituurde voor heel Frietopolis. Voor iedereen, behalve voor mij. Dus nam ik het enige mee waar ze allemaal van houden.' }, PJ),
          Object.assign({ text: 'Cheddar wees me de weg, de Vettige Vier hielden de wacht. En toch sta jij hier. Knap. Irritant, maar knap.' }, PJ),
          Object.assign({ text: 'Wil je de kroket terug? Dan moet je eerst langs je eigen spiegelbeeld. Ik ken elke beweging van jullie bloedlijn.' }, PJ)
        ];
        FL.Save.update((s) => { s.finaleGezien = true; });
      }
      run.scene = new Cutscene(run, beats, { focus: this, onDone: () => { this.introDone = true; } });
    }
    introUpdate(dt) {
      this.vy += 1900 * dt;
      FL.Physics.move(this, dt, this.run.room);
      this.facing = this.run.player.cx < this.cx ? -1 : 1;
      if (this.at(1.2, dt)) this.run.floatText(this.cx, this.y - 16, 'HEELLEKK!!', '#b06cff');
    }
    slashBox() { return { x: this.facing > 0 ? this.x + this.w : this.x - 84, y: this.y - 10, w: 84, h: 70 }; }
    cast() {
      const run = this.run, pl = run.player;
      const col = '#b06cff', hi = '#e8d0ff';
      const a = aimAt({ x: this.cx, y: this.cy - 10 }, pl);
      FL.Audio.sfx('shoot');
      if (this.castKind === 0) {
        for (const off of [-0.12, 0, 0.12]) orb(run, this, this.cx, this.cy - 10, Math.cos(a + off) * 520, Math.sin(a + off) * 520, { r: 8, color: col, hi, k: 0.7, ghost: true, life: 2 });
      } else if (this.castKind === 1) {
        for (let i = 0; i < 3; i++) orb(run, this, this.cx, this.cy - 10, this.facing * (180 + i * 120), -700 + i * 60, { r: 11, gravity: 1200, color: col, hi, k: 0.8, life: 2.5 });
      } else {
        for (let i = 0; i < 10; i++) {
          const b = (i / 10) * Math.PI * 2;
          orb(run, this, this.cx, this.cy - 10, Math.cos(b) * 210, Math.sin(b) * 210, { r: 9, color: col, hi, k: 0.7, ghost: true, life: 3 });
        }
      }
      if (!this.namedSpell) {
        this.namedSpell = true;
        run.floatText(this.cx, this.y - 20, 'Duistere ' + this.spellDef.name + '!', col);
      }
    }
    think(dt) {
      const run = this.run, pl = run.player, P = this.phase;
      this.animT += dt;
      this.vy += 1900 * dt;
      FL.Physics.move(this, dt, run.room);
      const dist = pl.cx - this.cx;
      switch (this.state) {
        case 'idle':
          this.vx *= Math.exp(-10 * dt);
          this.facing = dist < 0 ? -1 : 1;
          this.anim = 'idle';
          if (this.st > [0.35, 0.22][P]) this.setState('stalk');
          break;
        case 'stalk': {
          this.facing = dist < 0 ? -1 : 1;
          const want = Math.abs(dist) > 110 ? this.facing : (Math.abs(dist) < 60 ? -this.facing : 0);
          this.vx = U.approach(this.vx, want * 300, 2400 * dt);
          this.anim = want ? 'run' : 'idle';
          if (this.onGround && pl.y + pl.h < this.y - 40 && Math.abs(dist) < 220) { this.vy = -860; FL.Audio.sfx('jump'); }
          if (this.st > U.rand(0.5, 1.0)) {
            const pool = Math.abs(dist) < 140 ? ['slash', 'slash', 'dash', 'cast'] : ['cast', 'dash', 'stalk'];
            if (P >= 1) pool.push('blink');
            const next = this.pick(pool);
            this.setState(next === 'stalk' ? 'cast' : next);
          }
          break;
        }
        case 'slash': {
          this.vx *= Math.exp(-12 * dt);
          this.anim = this.st < 0.22 ? 'idle' : 'attack';
          if (this.at(0.22, dt)) {
            FL.Audio.sfx('slash');
            const box = this.slashBox();
            if (U.aabb(box, pl.hurtBox())) pl.hurt(Math.round(this.dmg * 1.1), this.cx, 'patatjap', { src: this });
            run.particles.sparks(box.x + box.w / 2, box.y + box.h / 2, 6, ['#b06cff', '#e8d0ff'], this.facing > 0 ? 0 : Math.PI);
          }
          if (this.st > 0.55) this.setState(P >= 1 && Math.random() < 0.35 ? 'dash' : 'idle');
          break;
        }
        case 'dash': {
          if (this.st < 0.18) { this.vx = 0; this.anim = 'idle'; break; }
          if (this.at(0.18, dt)) { this.facing = dist < 0 ? -1 : 1; FL.Audio.sfx('dash'); }
          this.anim = 'dash';
          this.vx = this.facing * 760;
          if (Math.random() < 0.6) run.particles.add({ x: this.cx, y: this.cy, vx: 0, vy: 0, life: 0.25, size: 6, size2: 2, color: '#6a3aa0', alpha: 0.6 });
          if (this.st > 0.48 || this.hitWall) { this.vx = 0; this.setState('idle'); }
          break;
        }
        case 'cast': {
          this.vx *= Math.exp(-12 * dt);
          this.facing = dist < 0 ? -1 : 1;
          this.anim = 'cast';
          if (this.at(0.35, dt)) this.cast();
          if (P >= 1 && this.at(0.7, dt)) this.cast();
          if (this.st > (P >= 1 ? 0.95 : 0.7)) this.setState('idle');
          break;
        }
        case 'blink': {
          // verdwijnt in paarse rook en duikt achter je op
          this.vx = 0;
          this.alpha = this.st < 0.3 ? 1 - this.st / 0.3 : Math.min(1, (this.st - 0.3) / 0.15);
          if (this.at(0.3, dt)) {
            run.particles.smoke(this.cx, this.cy, 6, '#6a3aa0');
            this.x = U.clamp(pl.cx - pl.facing * 110 - this.w / 2, 80, run.room.pw - 80 - this.w);
            this.y = pl.y + pl.h - this.h;
            this.facing = pl.cx < this.cx ? -1 : 1;
            FL.Audio.sfx('warp');
          }
          if (this.st > 0.45) { this.alpha = 1; this.setState('slash'); }
          break;
        }
      }
    }
    touchHurts() { return this.state === 'dash' && this.st > 0.18; }
    // Fase 1 voorbij: geen overwinning. Patat Jap strompelt naar de sokkel, neemt een hap van de
    // Mega-Mosterdkroket, laat een dikke ruft en zwelt op tot Mega Patat Jap (v1.2).
    updateDying(dt) {
      const run = this.run;
      this.dyingT += dt;
      this.animT += dt;
      this.alpha = 1;
      this.vy += 1900 * dt;
      FL.Physics.move(this, dt, run.room);
      if (!this.cutscene) this.startTransform();
      // naar de sokkel lopen
      if (this.walkTo != null) {
        const dx = this.walkTo - this.cx;
        if (Math.abs(dx) < 6) { this.walkTo = null; this.vx = 0; this.anim = 'idle'; this.facing = 1; }
        else { this.facing = dx < 0 ? -1 : 1; this.vx = this.facing * 250; this.anim = 'run'; }
      } else {
        this.vx = 0;
      }
      // rommelende buik
      if (this.rumble) {
        run.shake(1.5 + this.rumble * 2.5, 0.1);
        this.rumble = Math.min(1, this.rumble + dt * 0.5);
      }
      // opzwellen
      if (this.growing) {
        this.megaK = Math.min(3, this.megaK + dt * 0.95);
        this.whiteFlash = Math.floor(this.dyingT * 14) % 3 === 0;
        run.shake(3 + this.megaK, 0.1);
        if (Math.random() < dt * 22) fartPuff(run, this.cx - this.facing * 10, this.y + this.h - 20 * this.megaK, -this.facing, 1, 260);
      }
    }
    startTransform() {
      const run = this.run, pl = run.player;
      const PJ = { who: 'Patat Jap', color: '#b06cff' };
      const kr = this.kroket;
      if (run.reviveFallen) run.reviveFallen();      // samen spelen: wie gevallen was, staat weer op voor de volgende fase
      this.anim = 'idle';
      this.facing = pl.cx < this.cx ? -1 : 1;
      const spot = kr ? kr.biteSpot.x - 18 : this.cx;
      const beats = [
        Object.assign({ text: 'Hhh... hhh... Dit kan niet. Ik heb elke beweging van je gekopieerd. ELKE!' }, PJ),
        Object.assign({ text: 'Weet je wat vader nooit heeft gedurfd? Hem zelf opeten.', until: () => this.walkTo == null,
          enter: () => { this.walkTo = spot; } }, PJ),
        { text: 'HAP.', big: true, hold: true, dur: 1.3, color: '#ffd23f', enter: () => {
          this.anim = 'cast';
          this.facing = 1;
          if (kr) {
            kr.bitten = true;
            const b = kr.biteSpot;
            run.particles.burst(b.x, b.y, { n: 18, speed: [60, 240], life: [0.4, 0.9], size: [2, 4], color: ['#c8822e', '#e8ac52', '#f3e0a8', '#e3b22b'], gravity: 900 });
          }
          FL.Audio.sfx('hap');
          run.shake(4, 0.2);
        } },
        Object.assign({ text: 'Mmm. Mosterd. Pittig. Ik voel... ik voel iets... wacht even...', dur: 3.4,
          enter: () => { this.anim = 'idle'; this.rumble = 0.05; this.facing = pl.cx < this.cx ? -1 : 1; FL.Audio.sfx('bossDoor'); } }, PJ),
        { text: 'PRRRRRRRRRRRT!!', big: true, hold: true, dur: 2.5, color: '#d8d860', enter: () => {
          // de dikke ruft: een walm door de hele bunker, en jij wordt achteruit geblazen
          this.rumble = 0;
          this.anim = 'hurt';
          const dir = pl.cx < this.cx ? -1 : 1;
          this.facing = dir;
          FL.Audio.sfx('ruft');
          run.shake(12, 2.0);
          run.flash = 0.5;
          if (run.scene) run.scene.fog = 1;
          fartPuff(run, this.cx - dir * 8, this.y + this.h - 16, -dir, 70, 900);
          fartPuff(run, this.cx - dir * 8, this.y + this.h - 16, dir, 50, 800);
          fartPuff(run, this.cx, this.y + this.h - 40, -dir, 30, 300);
          run.particles.ring(this.cx, this.y + this.h - 16, '#d8d860', 10, 260, 0.7);
          pl.vx = (pl.cx < this.cx ? -1 : 1) * 640;
          pl.vy = -300;
          run.floatText(pl.cx, pl.y - 14, 'BAH!', '#d8d860');
        } },
        { text: 'De mosterd slaat naar zijn hoofd. En naar de rest van Patat Jap.', hold: true, dur: 3.0,
          enter: () => { this.growing = true; this.anim = 'cast'; FL.Audio.sfx('bossRoar'); } }
      ];
      this.cutscene = new Cutscene(run, beats, { focus: this, onDone: () => {
        this.remove = true;
        run.particles.ring(this.cx, this.cy, '#e3b22b', 10, 220, 0.6);
        run.entities.push(new MegaPatatJap(run, { x: this.cx, y: this.y + this.h }, this));
      } });
      run.scene = this.cutscene;
    }
    draw(g) {
      const k = this.megaK > 1 ? this.megaK + Math.sin(this.dyingT * 34) * 0.06 : 1;
      drawJap(g, this, k, this.growing ? '#e3b22b' : '#b06cff', this.alpha);
    }
  }

  // ======================= Mega Patat Jap (finale, fase 2, v1.2) =======================
  // Drie keer zo groot, mosterdgeel van binnen. Veegt met een reuzenspatel schokgolven over de vloer,
  // stampt, laat mosterdruften hangen en laat het mosterd regenen.
  const MEGA = 3;
  class MegaPatatJap extends Boss {
    constructor(run, sp, from) {
      super(run, sp.x - 13 * MEGA, sp.y - 54 * MEGA, 26 * MEGA, 54 * MEGA, {
        id: 'megajap', name: 'Mega Patat Jap', title: 'Opgeblazen door de Mosterdkroket - Fase 2', color: '#e3b22b',
        hp: 760, dmg: 20, cause: 'megajap', gold: [0, 1], pieces: ['#2a2433', '#e3b22b', '#d8d860', '#9a8aa8'], phases: [0.5]
      });
      this.x = U.clamp(this.x, 80, run.room.pw - 80 - this.w);
      this.frames = from.frames;
      this.facing = run.player.cx < this.cx ? -1 : 1;
      this.anim = 'idle';
      this.animT = 0;
      this.onGround = false;
      this.megaK = MEGA;
      this.gasT = 0;
    }
    wake() {
      super.wake();
      FL.Audio.sfx('bossRoar');
      this.run.shake(8, 0.8);
    }
    introUpdate(dt) {
      this.animT += dt;
      this.fall(dt);
      this.facing = this.run.player.cx < this.cx ? -1 : 1;
      this.anim = 'cast';
      if (this.at(1.0, dt)) this.run.floatText(this.cx, this.y - 16, 'MEGA HEELLEKK!!', '#e3b22b');
    }
    // te zwaar voor de planken: hij zakt er dwars doorheen en staat altijd op de vloer
    fall(dt) {
      this.vy += 1900 * dt;
      FL.Physics.move(this, dt, this.run.room, { drop: true });
    }
    get butt() { return { x: this.cx - this.facing * 30, y: this.y + this.h - 62 }; }
    slashBox() { return { x: this.facing > 0 ? this.x + this.w - 16 : this.x - 190 + 16, y: this.y + 24, w: 190, h: this.h - 24 }; }
    onPhase() {
      super.onPhase();
      this.run.floatText(this.cx, this.y - 26, 'DE MOSTERD KOOKT OVER!', '#e3b22b');
    }
    think(dt) {
      const run = this.run, pl = run.player, P = this.phase;
      this.animT += dt;
      const wasGround = this.onGround;
      this.fall(dt);
      const dist = pl.cx - this.cx;
      switch (this.state) {
        case 'idle':
          this.vx *= Math.exp(-10 * dt);
          this.facing = dist < 0 ? -1 : 1;
          this.anim = 'idle';
          if (this.st > [0.5, 0.3][P]) this.setState('walk');
          break;
        case 'walk': {
          this.facing = dist < 0 ? -1 : 1;
          const far = Math.abs(dist) > 150;
          this.vx = far ? this.facing * [115, 150][P] : this.vx * Math.exp(-10 * dt);
          this.anim = far ? 'run' : 'idle';
          if (this.st > [1.1, 0.8][P]) {
            const pool = Math.abs(dist) < 260 ? ['veeg', 'veeg', 'stamp', 'ruft'] : ['stamp', 'regen', 'ruft', 'veeg'];
            if (P >= 1) pool.push('regen', 'stamp');
            this.setState(this.pick(pool));
          }
          break;
        }
        case 'veeg': {
          // reuzenveeg: eerst uithalen (waarschuwing), dan de klap plus een schokgolf over de vloer
          this.vx *= Math.exp(-12 * dt);
          this.anim = this.st < 0.5 ? 'cast' : 'attack';
          if (this.at(0.05, dt)) {
            this.facing = dist < 0 ? -1 : 1;
            const b = this.slashBox();
            warn(run, b.x, FLOOR - 12, b.w, 12, 0.45, '#e3b22b');
            FL.Audio.sfx('guard');
          }
          if (this.at(0.5, dt)) {
            FL.Audio.sfx('slash');
            FL.Audio.sfx('golemSlam');
            run.shake(6, 0.25);
            const box = this.slashBox();
            if (U.aabb(box, pl.hurtBox())) pl.hurt(Math.round(this.dmg * 1.15), this.cx, 'megajap', { src: this });
            run.particles.sparks(box.x + box.w / 2, box.y + box.h * 0.7, 14, ['#e3b22b', '#fff6c0', '#b06cff'], this.facing > 0 ? 0 : Math.PI);
            wave(run, this, this.cx + this.facing * 60, this.facing, { color: '#e3b22b', speed: 380 });
            if (P >= 1) wave(run, this, this.cx - this.facing * 60, -this.facing, { color: '#e3b22b', speed: 300 });
          }
          if (this.st > 1.0) this.setState('idle');
          break;
        }
        case 'stamp': {
          this.anim = this.onGround ? 'idle' : 'jump';
          if (this.st < 0.4) { this.vx *= Math.exp(-12 * dt); break; }
          if (this.at(0.4, dt)) {
            this.vy = -1080;
            this.vx = U.clamp(dist * 1.05, -560, 560);
            FL.Audio.sfx('djump');
          }
          if (this.st > 0.5 && this.onGround && !wasGround) {
            FL.Audio.sfx('golemSlam');
            run.shake(11, 0.5);
            wave(run, this, this.cx, -1, { color: '#e3b22b', speed: 360 });
            wave(run, this, this.cx, 1, { color: '#e3b22b', speed: 360 });
            const n = P >= 1 ? 6 : 4;
            for (let i = 0; i < n; i++) {
              orb(run, this, this.cx, this.y + this.h - 30, (i % 2 ? 1 : -1) * U.rand(90, 360), -U.rand(520, 820), { r: 9, gravity: 1300, color: '#e3b22b', hi: '#fff6c0', life: 2.6, k: 0.65 });
            }
            run.particles.dust(this.cx, this.y + this.h, 14);
            this.vx = 0;
            this.setState('idle');
          }
          if (this.st > 2.6) this.setState('idle');
          break;
        }
        case 'ruft': {
          // gaat door zijn knieën en laat een rij mosterdgaswolken los die blijven hangen
          this.vx *= Math.exp(-12 * dt);
          this.anim = this.st < 0.55 ? 'hurt' : 'cast';
          if (this.at(0.05, dt)) { run.floatText(this.cx, this.y - 12, 'Oei... daar komt er nog een...', '#d8d860'); this.facing = dist < 0 ? -1 : 1; }
          if (this.at(0.55, dt)) {
            FL.Audio.sfx('ruftje');
            run.shake(5, 0.4);
            const b = this.butt;
            fartPuff(run, b.x, b.y, -this.facing, 14, 420);
            const n = P >= 1 ? 8 : 5;
            const live = run.proj.list.filter((p) => p.kind === 'mosterdgas').length;
            for (let i = 0; i < n && live + i < 16; i++) {
              // de helft naar achteren, de helft over zijn schouder richting de speler
              const toPl = i % 2 === 0;
              const dir = toPl ? this.facing : -this.facing;
              gasCloud(run, this, b.x, b.y + U.rand(-10, 20), dir * U.rand(160, 520), U.rand(-140, 30), [5, 6.5][P], 0.45);
            }
          }
          if (this.st > 1.2) this.setState('idle');
          break;
        }
        case 'regen': {
          // mosterdregen: brult omhoog, druppels met een waarschuwing, altijd een paar boven de speler
          this.vx *= Math.exp(-12 * dt);
          this.anim = 'cast';
          if (this.at(0.05, dt)) FL.Audio.sfx('bossRoar');
          this.k = (this.k || 0) + dt;
          const every = P >= 1 ? 0.1 : 0.15;
          while (this.k > every && this.st > 0.3 && this.st < 1.9) {
            this.k -= every;
            const x = Math.random() < 0.3 ? pl.cx + U.rand(-30, 30) : U.rand(90, run.room.pw - 90);
            warn(run, x - 12, 64, 24, 14, 0.6, '#e3b22b');
            orb(run, this, x, 80, 0, 80, { r: 11, gravity: 1150, delay: 0.6, life: 3, color: '#e3b22b', hi: '#fff6c0', k: 0.7 });
          }
          if (this.k > every) this.k = 0;
          if (this.st > 2.3) this.setState('idle');
          break;
        }
      }
    }
    // Verslagen: hij loopt leeg als een ballon. Wat er overblijft, versmelt met Krudebulk.
    get dyingDur() { return 3.6; }
    updateDying(dt) {
      const prev = this.dyingT;
      this.dyingT += dt;
      this.animT += dt;
      const run = this.run;
      this.anim = 'hurt';
      this.megaK = Math.max(0.7, MEGA - this.dyingT * 0.75);
      this.whiteFlash = Math.floor(this.dyingT * 12) % 2 === 0;
      this.gasT -= dt;
      if (this.gasT <= 0) {
        this.gasT = 0.5;
        FL.Audio.sfx('ruftje');
      }
      if (Math.random() < dt * 40) fartPuff(run, this.cx, this.y + this.h - 30, Math.random() < 0.5 ? 1 : -1, 1, 380);
      if (this.dyingT > 1.6) this.y -= dt * 40;
      if (this.dyingT >= 1.6 && prev < 1.6) {
        run.showBanner('PATAT JAP VERSMELT MET KRUDEBULK', 'Leeggelopen, maar nog niet klaar. De ultieme vetentiteit ontwaakt.', '#c8902a', 3);
        FL.Audio.sfx('bossRoar');
      }
      run.shake(2 + this.dyingT, 0.1);
      if (this.dyingT >= this.dyingDur) {
        this.remove = true;
        run.particles.ring(this.cx, this.cy, '#e3b22b', 10, 200, 0.6);
        // de kroket verdwijnt in Krudebulk; een paar kruimels blijven liggen (even op adem komen)
        const kr = run.entities.find((e) => e instanceof MegaKroket);
        if (kr) {
          kr.remove = true;
          run.spawnPickup(kr.cx - 150, FLOOR - 60, 'frikandel');
          run.spawnPickup(kr.cx - 220, FLOOR - 60, 'frikandel');
          run.spawnPickup(kr.cx - 290, FLOOR - 60, 'sausfles');
        }
        run.entities.push(new Krudebulk(run, { x: run.room.pw * 0.7, y: FLOOR }));
        if (run.reviveFallen) run.reviveFallen();
      }
    }
    draw(g) {
      if (this.dyingT < 0) this.drawShadow(g, 30);
      const alpha = this.dyingT > this.dyingDur - 0.6 ? Math.max(0, (this.dyingDur - this.dyingT) / 0.6) : 1;
      const k = this.megaK + (this.dyingT >= 0 ? Math.sin(this.dyingT * 30) * 0.08 : 0);
      drawJap(g, this, k, '#e3b22b', alpha);
    }
  }

  // ======================= Krudebulk (finale, fase 2) =======================
  class Krudebulk extends Boss {
    constructor(run, sp) {
      super(run, sp.x - 100, sp.y, 200, 200, {
        id: 'krudebulk', name: 'Krudebulk', title: 'De Ultieme Vetentiteit - Fase 3', color: '#c8902a',
        hp: 820, dmg: 22, cause: 'krudebulk', gold: [0, 1], pieces: ['#c8902a', '#f0c050', '#8a5a18', '#a85a1a'], phases: [0.5]
      });
      this.homeX = this.x;
      this.pups = [];
      this.beam = null;
      this.mouth = 0;
    }
    get mouthPos() { return { x: this.cx - 20, y: this.y + 160 }; }
    introUpdate() {
      const k = Math.min(1, this.st / 2.2);
      this.y = FLOOR - 200 * (1 - Math.pow(1 - k, 2));
      this.run.shake(3, 0.1);
    }
    wake() {
      this.y = FLOOR;
      super.wake();
      FL.Audio.sfx('bossRoar');
    }
    pupsAlive() { this.pups = this.pups.filter((e) => !e.dead && !e.remove); return this.pups.length; }
    onDie() { for (const e of this.pups) if (!e.dead) e.die(); }
    think(dt) {
      const run = this.run, pl = run.player, P = this.phase;
      this.mouth = Math.max(0, this.mouth - dt);
      // schuift langzaam mee
      const tx = U.clamp(pl.cx - this.w / 2 + 260, run.room.pw * 0.45, run.room.pw - 80 - this.w);
      if (this.state === 'idle') this.x += U.clamp(tx - this.x, -60 * dt, 60 * dt);
      switch (this.state) {
        case 'idle':
          if (this.st > [1.0, 0.65][P]) {
            const pool = ['rain', 'beam', 'slam', 'beam'];
            if (this.pupsAlive() < 3) pool.push('pups');
            if (P >= 1) pool.push('ring', 'rain');
            this.setState(this.pick(pool));
          }
          break;
        case 'rain': {
          this.k = (this.k || 0) + dt;
          const every = P >= 1 ? 0.09 : 0.13;
          while (this.k > every && this.st < 1.8) {
            this.k -= every;
            const x = Math.random() < 0.25 ? pl.cx : U.rand(90, this.x - 20);
            warn(run, x - 12, 64, 24, 14, 0.55, '#f0c050');
            orb(run, this, x, 80, 0, 80, { r: 11, gravity: 1200, delay: 0.55, life: 3, color: '#f0c050', hi: '#fff6c0', k: 0.75 });
          }
          if (this.at(0.05, dt)) { this.mouth = 1.8; FL.Audio.sfx('bossRoar'); }
          if (this.st > 2.4) this.setState('idle');
          break;
        }
        case 'beam': {
          if (this.at(0.01, dt)) {
            const low = Math.random() < 0.55;
            this.beam = { y: low ? FLOOR - 30 : FLOOR - 124, h: 34, on: false };
            this.mouth = 1.6;
            FL.Audio.sfx('vetSpray');
          }
          if (this.beam) {
            if (this.st >= 0.85 && !this.beam.on) { this.beam.on = true; run.shake(4, 0.6); FL.Audio.sfx('flame'); }
            if (this.beam.on) {
              const box = { x: 64, y: this.beam.y - this.beam.h / 2, w: this.mouthPos.x - 64, h: this.beam.h };
              if (U.aabb(box, pl.hurtBox())) pl.hurt(Math.round(this.dmg * 0.9), this.mouthPos.x, 'krudebulk', { src: this });
            }
          }
          if (this.st > 1.55) { this.beam = null; this.setState('idle'); }
          break;
        }
        case 'pups': {
          if (this.at(0.4, dt) || this.at(0.75, dt)) {
            this.mouth = 0.4;
            const e = Ent.create(run, { type: 'pup', tx: Math.floor(this.mouthPos.x / T), ty: 13, x: this.mouthPos.x - 40, y: this.mouthPos.y, props: {} });
            if (e) {
              e.vx = -U.rand(250, 420);
              e.vy = -500;
              run.entities.push(e);
              this.pups.push(e);
              FL.Audio.sfx('corgi');
              if (this.pups.length === 1) run.floatText(this.mouthPos.x, this.mouthPos.y - 30, 'CHEDDARS WELPEN!', '#ffd23f');
            }
          }
          if (this.st > 1.2) this.setState('idle');
          break;
        }
        case 'slam': {
          if (this.at(0.75, dt)) {
            run.shake(10, 0.5);
            FL.Audio.sfx('golemSlam');
            wave(run, this, this.x - 10, -1, { color: '#f0c050', speed: 360 });
            if (P >= 1) wave(run, this, this.x - 10, -1, { color: '#f0c050', speed: 360, delay: 0.45 });
          }
          if (this.st > 1.3) this.setState('idle');
          break;
        }
        case 'ring': {
          const m = this.mouthPos;
          if (this.at(0.4, dt) || this.at(0.9, dt)) {
            this.mouth = 0.5;
            FL.Audio.sfx('blob');
            const off = this.st > 0.8 ? 0.2 : 0;
            for (let i = 0; i < 14; i++) {
              const a = (i / 14) * Math.PI * 2 + off;
              orb(run, this, m.x, m.y - 40, Math.cos(a) * 230, Math.sin(a) * 230, { r: 10, color: '#c8902a', hi: '#f0c050', ghost: true, life: 3.5 });
            }
          }
          if (this.st > 1.3) this.setState('idle');
          break;
        }
      }
    }
    get dyingDur() { return 3.4; }
    onGone() { this.run.onFinalVictory(this); }
    draw(g) {
      const raised = this.state === 'slam' && this.st < 0.75;
      let spr = S.get(this.mouth > 0 || this.state === 'intro' ? 'krudebulk1' : 'krudebulk0');
      const o = {};
      if (raised) o.sy = 1.04;
      this.drawBoss(g, spr, o);
      // de vetstraal
      if (this.beam) {
        const m = this.mouthPos;
        const X0 = Pix.w(64), X1 = Pix.w(m.x), Y = Pix.w(this.beam.y), H = Pix.w(this.beam.h);
        if (!this.beam.on) {
          if (Math.floor(this.st * 10) % 2 === 0) {
            g.fillStyle = 'rgba(255,58,58,0.5)';
            g.fillRect(X0, Y - 1, X1 - X0, 2);
          }
        } else {
          const wob = Math.floor(this.t * 20) % 2;
          g.fillStyle = OUT; g.fillRect(X0, Y - H / 2 - 1, X1 - X0, H + 2);
          g.fillStyle = '#c8902a'; g.fillRect(X0, Y - H / 2 + wob, X1 - X0, H - wob * 2);
          g.fillStyle = '#f0c050'; g.fillRect(X0, Y - 3, X1 - X0, 5);
          g.fillStyle = '#fff6c0'; g.fillRect(X0, Y - 1, X1 - X0, 1);
        }
      }
    }
  }

  // ======================= Frietportaal terug na de overwinning =======================
  class ArenaExit extends Ent.Entity {
    constructor(run, x) {
      super(run, x - 44, FLOOR - 24, 88, 24);
      this.name = 'Frietportaal';
      this.prompt = 'Terug naar de voorkamer';
      this.t = 0;
      this.z = -2;
    }
    get interactBox() { return { x: this.x + 8, y: this.y - 70, w: this.w - 16, h: 94 }; }
    update(dt) {
      this.t += dt;
      if (Math.random() < 0.25) {
        this.run.particles.add({ x: this.cx + U.rand(-30, 30), y: this.y + 6, vx: U.rand(-6, 6), vy: U.rand(-90, -50),
          life: U.rand(0.5, 1.0), size: 2, size2: 1, color: U.choose(['#8ad0ff', '#fff6c0', '#ffd23f']), glow: true });
      }
    }
    interact(run) {
      FL.Audio.sfx('teleport');
      run.leaveArena();
    }
    light() { return { x: this.cx, y: this.y - 20, r: 64, color: '#8ad0ff' }; }
    draw(g) { Ent.Teleporter.prototype.draw.call(this, g); }
  }

  // ======================= Arena's =======================
  const BUNKER = {
    code: 'X', id: 'bunker', palette: 'bunker', music: 'finale', dark: false, enemyScale: 2.6,
    name: 'De Bunker van Patat Jap', short: 'Bunker', sub: 'Waar de Mega-Mosterdkroket verborgen ligt', boss: 'patatjap',
    color: '#b06cff', map: '#3a2a5a', mapHi: '#6a4a9a', mapCur: '#9a7ac8'
  };
  const ARENAS = {
    C: { cw: 2, boss: 'boss_smeltor', bx: 0.6,
      build(r) {
        r.fill(10, 10, 15, 10, TILE.ONEWAY); r.fill(26, 10, 33, 10, TILE.ONEWAY); r.fill(44, 10, 49, 10, TILE.ONEWAY);
        r.fill(18, 7, 22, 7, TILE.ONEWAY); r.fill(37, 7, 41, 7, TILE.ONEWAY);
        for (const x of [6, 24, 35, 53]) r.deco('banner', x, 3);
        for (const x of [14, 45]) r.deco('window', x, 3);
        for (const x of [4, 20, 39, 55]) r.spawn('torch', x, 6);
      } },
    J: { cw: 2, boss: 'boss_zoutwond', bx: 0.65,
      build(r) {
        r.fill(8, 10, 13, 10, TILE.ONEWAY); r.fill(46, 10, 51, 10, TILE.ONEWAY); r.fill(25, 8, 34, 8, TILE.ONEWAY);
        for (const x of [5, 18, 38, 52]) r.deco('net', x, 3);
        for (const x of [28]) r.deco('caps', x, 4);
        for (const x of [4, 22, 37, 55]) r.spawn('lamp', x, 6, { style: 'lantern' });
      } },
    M: { cw: 3, boss: 'boss_snarlsjel', bx: 0.75,
      build(r) {
        for (const x of [12, 30, 48, 66]) r.fill(x, 10, x + 4, 10, TILE.ONEWAY);
        r.fill(21, 7, 25, 7, TILE.ONEWAY); r.fill(57, 7, 61, 7, TILE.ONEWAY);
        for (const x of [6, 40, 78]) r.deco('mural', x, 2);
        for (const x of [20, 34, 56, 70]) r.deco('drape', x, 2);
        for (const x of [4, 28, 52, 76, 86]) r.spawn('lamp', x, 6, { style: 'brazier' });
      } },
    G: { cw: 2, boss: 'boss_eierbrij', bx: 0.62,
      build(r) {
        r.fill(9, 10, 14, 10, TILE.ONEWAY); r.fill(45, 10, 50, 10, TILE.ONEWAY); r.fill(25, 7, 34, 7, TILE.ONEWAY);
        for (const x of [6, 20, 38, 52]) r.deco('shackles', x, 5);
        for (const x of [14, 44]) r.deco('bars', x, 4);
        for (const x of [12, 30, 48]) r.spawn('lamp', x, 2, { style: 'cage', hang: true });
      } },
    X: { cw: 2, boss: 'boss_patatjap', bx: 0.62,
      build(r) {
        r.fill(7, 10, 12, 10, TILE.ONEWAY); r.fill(22, 10, 27, 10, TILE.ONEWAY); r.fill(14, 7, 19, 7, TILE.ONEWAY);
        for (const x of [5, 30, 44]) r.deco('banner', x, 3);
        for (const x of [16, 40]) r.deco('chain', x, 2);
        for (const x of [4, 20, 36, 55]) r.spawn('torch', x, 6);
        r.spawn('megakroket', 50, 13);
      } }
  };

  function buildArena(run, code) {
    const A = ARENAS[code];
    const biome = code === 'X' ? BUNKER : FL.Biomes.byCode[code];
    const bossDef = FL.Lore.bosses[biome.boss];
    const room = new FL.Room('arena:' + code, A.cw, 1, biome.palette);
    room.arena = code;
    room.biome = biome;
    room.title = code === 'X' ? 'De Bunker van Patat Jap' : 'Arena van ' + bossDef.name;
    room.music = null;
    room.dark = biome.dark;
    room.enemyScale = biome.enemyScale;
    const from = run.castle && run.castle.rooms[run.arenaFrom];
    if (from) { room.gx = from.gx; room.gy = from.gy; }
    room.seed = (U.hashString(room.id) ^ ((run.castle && run.castle.seed) || 1)) >>> 0;
    room.shell();
    room.fill(2, 14, room.w - 3, 14, TILE.SOLID);
    A.build(room);
    room.spawn('player', 5, 13);
    room.spawn(A.boss, Math.round(room.w * A.bx), 13);
    room.render();
    return room;
  }

  Object.assign(Ent.extra, {
    boss_smeltor: (run, sp) => new Smeltor(run, sp),
    boss_zoutwond: (run, sp) => new Zoutwond(run, sp),
    boss_snarlsjel: (run, sp) => new Snarlsjel(run, sp),
    boss_eierbrij: (run, sp) => new Eierbrij(run, sp),
    boss_patatjap: (run, sp) => new PatatJap(run, sp),
    megakroket: (run, sp) => new MegaKroket(run, sp)
  });

  FL.Bosses = { Boss, Smeltor, Zoutwond, Snarlsjel, Eierbrij, EierBlob, PatatJap, MegaPatatJap, Krudebulk, MegaKroket, Cutscene, ArenaExit, ARENAS, BUNKER, buildArena, FLOOR, INTRO };
})(window.FL = window.FL || {});
