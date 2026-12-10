// Frietchinees Legacy — game/enemies.js
// De elf vijand-archetypes van oplevering 4 (samen met de vier uit oplevering 1 de volledige 15 uit de lore):
//   grond      Knakbert            sjokt op je af in een wolk van stank (stankwolken blijven hangen)
//   schutter   Knakworstbert       houdt afstand, draait zich om en lobt stinkbollen (uit de verkeerde kant)
//   hinderlaag Vetdruppel          hangt aan het plafond, valt als je eronder loopt en kruipt als plas verder
//   hinderlaag Patatzak-Mimic      lijkt een kist (maar fonkelt niet); bijt en springt achter je aan
//   vlieger    Uienring-Spook      zweeft dwars door muren; vanaf tier 3 een ring van uientranen
//   glijder    Kaasschicht-Plak    kruipt over vloeren, muren en plafonds (rechterhandregel op tegels)
//   kamikaze   Sambal-Pepertje     rent op je af en ontploft in loeihete sambal
//   duikvlucht Flesdop-Kraai       zweeft, duikt op je af en spuugt flesdoppen (tier 2+)
//   zwaar      Bamiblok-Golem      traag, geen knockback; dreunt op de vloer met schokgolven
//   stormer    Cheddar-Pup         blaft en stormt in een rechte lijn tot muur of afgrond
//   salvo      Zoutvaatje-Schutter strooit zout in waaiers; huppelt naar een gunstige afstand
// Elke vijand schaalt met het bioom: HP/schade/goud via room.enemyScale en gedrag via tier (1-4).
(function (FL) {
  'use strict';
  const U = FL.U;
  const Pix = FL.Pix;
  const S = FL.Sprites;
  const K = S.EC;
  const C = S.C;
  const TILE = FL.TILE;
  const Ent = FL.Ent;
  const Enemy = Ent.Enemy;
  const keepIn = Ent.keepIn;
  const T = 32;

  // ---------------- hulpjes ----------------
  function tick(e, dt) {
    e.t += dt;
    e.stateT = (e.stateT || 0) + dt;
    e.flash = Math.max(0, e.flash - dt);
    e.stun = Math.max(0, e.stun - dt);
  }
  function sees(e, rx, ry) {
    const pl = e.run.player;
    return !pl.hidden && !pl.dead && Math.abs(pl.cx - e.cx) < rx && Math.abs(pl.cy - e.cy) < ry;
  }
  function setState(e, s) { e.state = s; e.stateT = 0; }
  function scaled(e, base) { return Math.round(base * (e.dmgK || 1 + (e.scale - 1) * 0.75)); }
  function fall(e, dt, g) { e.vy = Math.min(e.vy + (g || 1800) * dt, 900); }
  // muur of afgrond (of frietvorken) recht voor de voeten?
  function blockedAhead(e, dir) {
    const room = e.run.room;
    const fx = dir > 0 ? e.x + e.w + 4 : e.x - 4;
    const tx = Math.floor(fx / T);
    const foot = room.get(tx, Math.floor((e.y + e.h + 4) / T));
    const wallLow = room.get(tx, Math.floor((e.y + e.h - 8) / T));
    const wallMid = room.get(tx, Math.floor((e.y + e.h * 0.4) / T));
    return (e.onGround && (foot === TILE.EMPTY || foot === TILE.SPIKE)) || wallLow === TILE.SOLID || wallMid === TILE.SOLID;
  }
  function pixDisc(g, X, Y, r, col) {
    g.fillStyle = col;
    for (let dy = -r; dy <= r; dy++) {
      const hw = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)));
      g.fillRect(X - hw, Y + dy, hw * 2 + 1, 1);
    }
  }
  function hurtKnock(e, h, power) {
    e.vx = (U.sign(h.kbx) || U.sign(e.cx - h.srcX) || 1) * power;
  }

  // Stankwolk: blijft even hangen en doet schade bij aanraking (Knakbert en zijn stinkbollen).
  function stinkCloud(run, x, y, dmg, life, cause, r) {
    run.proj.add({
      x, y, vx: U.rand(-18, 18), vy: U.rand(-30, -14), r: r || 20, team: 'enemy', dmg, life, ignoreWalls: true,
      persistent: true, cause, kind: 'stink', silentExpire: true, seed: U.rand(0, 10),
      draw(g, p) {
        const k = p.age / p.life;
        const X = Pix.w(p.x), Y = Pix.w(p.y), R = Math.max(2, Math.round(Pix.w(p.r) * (0.55 + k * 0.5)));
        g.save();
        g.globalAlpha = Math.round((k < 0.15 ? k / 0.15 : k > 0.7 ? (1 - k) / 0.3 : 1) * 6) / 8;
        pixDisc(g, X - R / 2, Y + 1, Math.round(R * 0.7), '#4a6a1a');
        pixDisc(g, X + R / 2, Y, Math.round(R * 0.65), '#5e8a22');
        pixDisc(g, X, Y - R / 3, Math.round(R * 0.75), '#8ab43a');
        g.fillStyle = '#c4d870';
        g.fillRect(X - 2 + Math.round(Math.sin(p.age * 3 + p.seed) * 2), Y - R / 2, 2, 1);
        g.restore();
      },
      dieColor: ['#8ab43a']
    });
  }

  // ================= Knakbert =================
  class Knakbert extends Enemy {
    constructor(run, sp) {
      super(run, sp.x - 14, sp.y - 56, 28, 56, {
        name: 'Knakbert', hp: 40, dmg: 11, cause: 'knakbert', gold: [2, 10], pieces: [K.knak, K.knakHi, K.shirt]
      });
      this.facing = U.chance(0.5) ? 1 : -1;
      this.onGround = false;
      this.stinkT = U.rand(0.6, 1.6);
      this.puffT = 0;
    }
    update(dt) {
      tick(this, dt);
      this.puffT = Math.max(0, this.puffT - dt);
      const pl = this.run.player;
      const dx = pl.cx - this.cx;
      const near = sees(this, 460, 150);
      if (this.stun > 0) this.vx = U.approach(this.vx, 0, 800 * dt);
      else {
        if (near) this.facing = U.sign(dx) || this.facing;
        this.vx = this.facing * (near ? 66 + 10 * (this.tier - 1) : 38);
        if (this.onGround && blockedAhead(this, this.facing)) {
          if (near) this.vx = 0;
          else this.facing *= -1;
        }
      }
      this.stinkT -= dt;
      if (this.stinkT <= 0) {
        this.stinkT = [1.8, 1.5, 1.25, 1.0][this.tier - 1];
        if (near || U.chance(0.35)) {
          stinkCloud(this.run, this.cx - this.facing * 10, this.y + 14, scaled(this, 6), this.tier >= 4 ? 3 : 2.2, 'knakbert');
          this.puffT = 0.35;
          if (near) FL.Audio.sfx('stink');
        }
      }
      fall(this, dt);
      FL.Physics.move(this, dt, this.run.room, {});
      keepIn(this);
      if (this.hitWall && !near) this.facing *= -1;
      this.contact();
    }
    onHurt(h) {
      hurtKnock(this, h, 150);
      this.stun = 0.2;
      this.run.particles.splat(this.cx, this.cy, [K.knak, K.knakDk], 4);
    }
    draw(g) {
      const name = this.puffT > 0 ? 'knakbertStink' : Math.floor(this.t * 4) % 2 ? 'knakbert1' : 'knakbert0';
      this.drawSpr(g, S.get(name), this.cx, this.y + this.h + 2, { flip: this.facing < 0, flash: this.flash > 0 });
    }
  }

  // ================= Knakworstbert =================
  class Knakworstbert extends Enemy {
    constructor(run, sp) {
      super(run, sp.x - 14, sp.y - 56, 28, 56, {
        name: 'Knakworstbert', hp: 34, dmg: 9, cause: 'knakworstbert', gold: [3, 10], pieces: [K.worst, K.worstHi, '#3b3552']
      });
      this.state = 'walk';
      this.facing = U.chance(0.5) ? 1 : -1;
      this.fireCd = U.rand(0.8, 1.6);
      this.onGround = false;
    }
    update(dt) {
      tick(this, dt);
      const pl = this.run.player;
      const dx = pl.cx - this.cx, dist = Math.abs(dx);
      const near = sees(this, 520, 240);
      this.fireCd -= dt;
      if (this.stun > 0) this.vx = U.approach(this.vx, 0, 800 * dt);
      else if (this.state === 'walk') {
        if (near) {
          if (dist < 160 && !blockedAhead(this, -U.sign(dx))) {
            this.facing = U.sign(dx) || 1;
            this.vx = -this.facing * 85;
          } else {
            this.vx = 0;
            this.facing = U.sign(dx) || this.facing;
          }
          if (this.fireCd <= 0 && dist > 100) {
            setState(this, 'aim');
            this.facing = -(U.sign(dx) || 1);
            FL.Audio.sfx('stinkThrow');
          }
        } else {
          this.vx = this.facing * 34;
          if (this.onGround && blockedAhead(this, this.facing)) this.facing *= -1;
        }
      } else if (this.state === 'aim') {
        this.vx = 0;
        if (this.stateT > 0.55) { this.fire(); setState(this, 'fire'); }
      } else if (this.state === 'fire') {
        if (this.stateT > 0.35) setState(this, 'recover');
      } else if (this.state === 'recover') {
        if (this.stateT > 0.4) {
          setState(this, 'walk');
          this.fireCd = [2.4, 2.1, 1.8, 1.5][this.tier - 1];
        }
      }
      fall(this, dt);
      FL.Physics.move(this, dt, this.run.room, {});
      keepIn(this);
      this.contact();
    }
    fire() {
      const run = this.run, pl = run.player;
      FL.Audio.sfx('fart');
      const n = this.tier >= 3 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const sx = this.cx + this.facing * 18, sy = this.y + 20;
        const tx = pl.cx + (i ? pl.vx * 0.45 + U.rand(-40, 40) : 0), ty = pl.cy;
        const ddx = tx - sx, ddy = ty - sy;
        const tt = U.clamp(Math.abs(ddx) / 420, 0.55, 1.1) * (i ? 1.15 : 1);
        const G = 1000;
        const dmg = scaled(this, 10);
        run.proj.add({
          x: sx, y: sy, vx: ddx / tt, vy: (ddy - 0.5 * G * tt * tt) / tt, r: 9, team: 'enemy', dmg, life: 3,
          pogoable: true, blockable: true, cause: 'knakworstbert', kind: 'stinkbal', ignoreWalls: true, vr: 9,
          dieColor: ['#6e5a2a', '#8ab43a'],
          update(p, dt2, r) {
            p.vy += G * dt2;
            p.x += p.vx * dt2;
            p.y += p.vy * dt2;
            if (r.room.solidAtPixel(p.x, p.y) || r.room.get(Math.floor(p.x / T), Math.floor((p.y + 6) / T)) === TILE.ONEWAY && p.vy > 0) {
              stinkCloud(r, p.x, p.y - 12, Math.round(dmg * 0.6), 1.5, 'knakworstbert', 18);
              FL.Audio.sfx('splat');
              r.proj.kill(p);
            }
          },
          draw: (g, p) => Pix.draw(g, S.get('stinkbal'), p.x, p.y, { rot: p.rot })
        });
      }
      this.run.particles.burst(this.cx + this.facing * 16, this.y + 22, { n: 6, speed: [40, 110], life: [0.3, 0.6], size: [2, 4], color: ['#8ab43a', '#5e8a22'], gravity: -40 });
    }
    onHurt(h) {
      if (this.state !== 'aim') { hurtKnock(this, h, 170); this.stun = 0.2; }
      this.run.particles.splat(this.cx, this.cy, [K.worst, K.worstDk], 4);
    }
    draw(g) {
      let name = 'worstbert0';
      if (this.state === 'aim' || this.state === 'recover') name = 'worstbertAim';
      else if (this.state === 'fire') name = 'worstbertFire';
      const ox = this.state === 'aim' ? (Math.floor(this.stateT * 24) % 2 ? 2 : -2) : 0;
      this.drawSpr(g, S.get(name), this.cx + ox, this.y + this.h + 2, { flip: this.facing < 0, flash: this.flash > 0 });
    }
  }

  // ================= Vetdruppel =================
  class Vetdruppel extends Enemy {
    constructor(run, sp) {
      super(run, sp.x - 12, sp.ty * T, 24, 30, {
        name: 'Vetdruppel', hp: 18, dmg: 12, cause: 'vetdruppel', gold: [1, 10], pieces: [K.fat, K.fatHi, K.fatDk]
      });
      this.state = 'hang';
      this.pogoable = false;
      this.onGround = false;
    }
    update(dt) {
      tick(this, dt);
      const pl = this.run.player;
      const dx = pl.cx - this.cx;
      if (this.state === 'hang') {
        if (!pl.hidden && Math.abs(dx) < 44 + 10 * this.tier && pl.cy > this.y && pl.cy - this.y < 720) {
          setState(this, 'shiver');
          FL.Audio.sfx('drip');
        }
      } else if (this.state === 'shiver') {
        if (this.stateT > 0.22) setState(this, 'fall');
      } else if (this.state === 'fall') {
        fall(this, dt, 1700);
        FL.Physics.move(this, dt, this.run.room, {});
        keepIn(this);
        if (this.onGround) this.land();
      } else if (this.state === 'puddle') {
        const sp = [55, 70, 92, 110][this.tier - 1];
        if (this.stun > 0) this.vx = U.approach(this.vx, 0, 600 * dt);
        else if (sees(this, 520, 200)) {
          this.facing = U.sign(dx) || this.facing;
          this.vx = blockedAhead(this, this.facing) ? 0 : this.facing * sp;
        } else this.vx = U.approach(this.vx, 0, 300 * dt);
        fall(this, dt);
        FL.Physics.move(this, dt, this.run.room, {});
        keepIn(this);
      }
      this.contact();
    }
    land() {
      setState(this, 'puddle');
      const b = this.y + this.h, cx = this.cx;
      this.w = 40;
      this.h = 14;
      this.x = cx - this.w / 2;
      this.y = b - this.h;
      this.pogoable = true;
      FL.Audio.sfx('splatBig');
      this.run.shake(3, 0.12);
      this.run.particles.burst(this.cx, this.y + this.h, { n: 10, angle: [Math.PI, Math.PI * 2], speed: [80, 220], life: [0.3, 0.6], size: [2, 4], color: [K.fat, K.fatDk, K.fatHi], gravity: 900 });
      if (this.tier >= 2) {
        for (const s of [-1, 1]) {
          this.run.proj.add({
            x: this.cx + s * 12, y: this.y, vx: s * 210, vy: -330, gravity: 1200, r: 6, team: 'enemy', dmg: scaled(this, 6),
            life: 1.4, cause: 'vetdruppel', blockable: true, dieColor: [K.fat, K.fatDk],
            draw: (g, p) => { const X = Pix.w(p.x), Y = Pix.w(p.y); pixDisc(g, X, Y, 3, Pix.OUT); pixDisc(g, X, Y, 2, K.fat); g.fillStyle = K.fatHi; g.fillRect(X - 1, Y - 1, 1, 1); }
          });
        }
      }
    }
    onHurt(h) {
      if (this.state === 'hang' || this.state === 'shiver') setState(this, 'fall');
      else if (this.state === 'puddle') { hurtKnock(this, h, 140); this.stun = 0.25; }
      this.run.particles.splat(this.cx, this.cy, [K.fat, K.fatDk], 5);
    }
    draw(g) {
      if (this.state === 'hang' || this.state === 'shiver') {
        const sh = this.state === 'shiver' ? (Math.floor(this.stateT * 40) % 2 ? 1 : -1) * 2 : 0;
        this.drawSpr(g, S.get(Math.floor(this.t * 1.5) % 2 ? 'vetHang1' : 'vetHang0'), this.cx + sh, this.y, { flash: this.flash > 0 });
      } else if (this.state === 'fall') {
        this.drawSpr(g, S.get('vetFall'), this.cx, this.cy, { flash: this.flash > 0 });
      } else {
        this.drawSpr(g, S.get(Math.floor(this.t * 5) % 2 ? 'vetPuddle1' : 'vetPuddle0'), this.cx, this.y + this.h + 2, { flip: this.facing < 0, flash: this.flash > 0 });
      }
    }
  }

  // ================= Patatzak-Mimic =================
  class Mimic extends Enemy {
    constructor(run, sp) {
      super(run, sp.x - 22, sp.y - 38, 44, 38, {
        name: 'Patatzak-Mimic', hp: 70, dmg: 16, cause: 'mimic', gold: [8, 10], pieces: [C.wood, C.woodHi, '#f6d04a', '#d84a6a']
      });
      this.state = 'disguised';
      this.prompt = 'Openen';
      this.z = -1;
      this.onGround = true;
      this.hopT = 0.25;
    }
    get interactBox() {
      return this.state === 'disguised' ? { x: this.x - 8, y: this.y - 10, w: this.w + 16, h: this.h + 10 } : { x: -9999, y: -9999, w: 0, h: 0 };
    }
    interact() { this.reveal(); }
    onPogo() { if (this.state === 'disguised') this.reveal(); }
    takeHit(h) {
      if (this.state === 'disguised') this.reveal();
      return super.takeHit(h);
    }
    reveal() {
      if (this.state !== 'disguised') return;
      setState(this, 'hop');
      this.z = 0;
      this.prompt = null;
      this.hopT = 0.35;
      FL.Audio.sfx('mimic');
      this.run.shake(5, 0.2);
      this.run.floatText(this.cx, this.y - 10, 'HAP!', '#ff6a4a');
      this.run.particles.burst(this.cx, this.y + 10, { n: 10, speed: [80, 200], life: [0.3, 0.6], size: [2, 3], color: ['#f6d04a', '#d84a6a'], gravity: 600 });
    }
    update(dt) {
      tick(this, dt);
      const pl = this.run.player;
      const dx = pl.cx - this.cx, dy = pl.cy - this.cy;
      if (this.state === 'disguised') {
        if (!pl.hidden && Math.abs(dx) < 64 && Math.abs(dy) < 70) this.reveal();
        return;
      }
      if (this.onGround && this.stun <= 0) {
        this.vx = U.approach(this.vx, 0, 1200 * dt);
        this.hopT -= dt;
        if (this.hopT <= 0) {
          this.facing = U.sign(dx) || this.facing;
          const far = Math.abs(dx) > 260;
          this.vy = far ? -620 : -480;
          this.vx = this.facing * (far ? 300 : 230) * (1 + (this.tier - 1) * 0.08);
          this.onGround = false;
          this.hopT = [0.75, 0.62, 0.52, 0.44][this.tier - 1];
          FL.Audio.sfx('mimicChomp');
        }
      }
      fall(this, dt, 1600);
      const was = this.onGround;
      FL.Physics.move(this, dt, this.run.room, {});
      keepIn(this);
      if (this.hitWall) this.vx = -this.vx * 0.4;
      if (this.onGround && !was) { this.run.shake(2, 0.08); this.run.particles.dust(this.cx, this.y + this.h, 5); }
      this.contact();
    }
    onHurt(h) {
      hurtKnock(this, h, 120);
      this.stun = 0.12;
    }
    die() {
      super.die();
      const k = 1 + (this.scale - 1) * 0.5;
      this.run.spawnCoins(this.cx, this.cy, Math.round(10 * k), 10, 1.2);
      this.run.spawnCoins(this.cx, this.cy, Math.round(2 * k), 50, 1.2);
    }
    draw(g) {
      if (this.state === 'disguised') {
        // precies een bronzen kist... alleen fonkelt hij niet
        Pix.draw(g, S.get('chestBrons'), this.cx, this.y + this.h + 2, { flash: this.flash > 0 });
        return;
      }
      const name = !this.onGround ? 'mimicHop' : Math.floor(this.t * 8) % 2 ? 'mimic1' : 'mimic0';
      this.drawSpr(g, S.get(name), this.cx, this.y + this.h + 2, { flip: this.facing < 0, flash: this.flash > 0 });
    }
  }

  // ================= Uienring-Spook =================
  class Uienring extends Enemy {
    constructor(run, sp) {
      super(run, sp.x - 18, sp.y - 44, 36, 34, {
        name: 'Uienring-Spook', hp: 22, dmg: 10, cause: 'uienring', gold: [2, 10], pieces: [K.batter, K.batterHi, K.ghost]
      });
      this.homeX = this.x;
      this.homeY = this.y;
      this.ringT = U.rand(1.5, 3);
      this.alpha = 0.8;
      this.noSpikes = true;
    }
    update(dt) {
      tick(this, dt);
      const pl = this.run.player;
      const dx = pl.cx - this.cx, dy = pl.cy - 8 - this.cy, d = Math.hypot(dx, dy) || 1;
      const near = !pl.hidden && !pl.dead && d < 660;
      const max = 72 + 16 * (this.tier - 1);
      if (this.stun > 0) {
        this.vx *= Math.exp(-4 * dt);
        this.vy *= Math.exp(-4 * dt);
      } else if (near) {
        this.vx += (dx / d) * 260 * dt;
        this.vy += (dy / d) * 260 * dt + Math.sin(this.t * 3) * 120 * dt;
        const sp = Math.hypot(this.vx, this.vy);
        if (sp > max) { this.vx *= max / sp; this.vy *= max / sp; }
      } else {
        this.vx = U.approach(this.vx, (this.homeX - this.x) * 0.5 + Math.cos(this.t * 0.7) * 30, 120 * dt);
        this.vy = U.approach(this.vy, (this.homeY - this.y) * 0.5 + Math.sin(this.t * 1.1) * 24, 120 * dt);
      }
      if (Math.abs(this.vx) > 8) this.facing = U.sign(this.vx);
      // dwars door muren: geen botsingen, alleen binnen de kamer blijven
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      const room = this.run.room;
      this.x = U.clamp(this.x, 40, room.pw - 40 - this.w);
      this.y = U.clamp(this.y, 40, room.ph - 40 - this.h);
      this.alpha = 0.6 + 0.3 * Math.sin(this.t * 2.3);
      if (this.tier >= 3 && near) {
        this.ringT -= dt;
        if (this.ringT <= 0) {
          this.ringT = this.tier >= 4 ? 3.2 : 4;
          const n = this.tier >= 4 ? 8 : 6;
          FL.Audio.sfx('ghost');
          for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2 + this.t;
            this.run.proj.add({
              x: this.cx, y: this.cy, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, r: 6, team: 'enemy', dmg: scaled(this, 7),
              life: 2.6, ignoreWalls: true, blockable: true, cause: 'uienring', dieColor: ['#8ad0ff', '#ffffff'],
              draw: (g, p) => Pix.draw(g, S.get('uienTraan'), p.x, p.y, { rot: Math.atan2(p.vy, p.vx) - Math.PI / 2 })
            });
          }
        }
      }
      this.contact();
    }
    onHurt(h) {
      this.vx = (U.sign(h.kbx) || U.sign(this.cx - h.srcX) || 1) * 260;
      this.vy = h.type === 'pogo' ? 220 : -100;
      this.stun = 0.4;
      this.run.particles.burst(this.cx, this.cy, { n: 6, speed: [40, 130], life: [0.3, 0.5], size: [2, 3], color: [K.ghost, K.ghostHi], gravity: -60, glow: true });
    }
    light() { return { x: this.cx, y: this.cy, r: 26, color: '#a88ae0' }; }
    draw(g) {
      const bob = Math.round(Math.sin(this.t * 2) * 2) * 2;
      this.drawSpr(g, S.get(Math.floor(this.t * 4) % 2 ? 'onion1' : 'onion0'), this.cx, this.cy - 6 + bob, { flip: this.facing < 0, flash: this.flash > 0, alpha: this.alpha });
    }
  }

  // ================= Kaasschicht-Plak (muurkruiper) =================
  const rotCW = (d) => ({ x: -d.y, y: d.x });
  const rotCCW = (d) => ({ x: d.y, y: -d.x });
  const rotH = (d, h) => (h > 0 ? rotCW(d) : rotCCW(d));
  class Kaasplak extends Enemy {
    constructor(run, sp) {
      super(run, sp.x - 13, sp.y - 26, 26, 26, {
        name: 'Kaasschicht-Plak', hp: 26, dmg: 10, cause: 'kaasplak', gold: [2, 10], pieces: [K.cheese, K.cheeseHi, K.cheeseDk]
      });
      this.mode = 'fall';
      this.onGround = false;
      this.noSpikes = true;
      this.dirPref = U.chance(0.5) ? 1 : -1;
    }
    solid(x, y) {
      const room = this.run.room;
      if (x < 0 || y < 0 || x >= room.w || y >= room.h) return true;
      const t = room.tiles[y * room.w + x];
      return t === TILE.SOLID || t === TILE.SPIKE;
    }
    attach() {
      const cx = Math.floor(this.cx / T), cy = Math.floor((this.y + this.h - 4) / T);
      if (!this.solid(cx, cy + 1)) return false;
      this.cell = { x: cx, y: cy };
      this.dir = { x: this.dirPref, y: 0 };
      this.hand = this.dirPref > 0 ? 1 : -1;
      this.prog = 0;
      this.mode = 'crawl';
      return true;
    }
    hasSurface() {
      const c = this.cell;
      return this.solid(c.x + 1, c.y) || this.solid(c.x - 1, c.y) || this.solid(c.x, c.y + 1) || this.solid(c.x, c.y - 1);
    }
    update(dt) {
      tick(this, dt);
      if (this.mode === 'fall') {
        fall(this, dt);
        FL.Physics.move(this, dt, this.run.room, {});
        keepIn(this);
        if (this.onGround && !this.attach()) {
          // op een plank geland: van de plank af laten glijden
          this.vx = this.dirPref * 90;
        }
        this.contact();
        return;
      }
      if (this.stun <= 0) {
        // vanaf tier 3 versnelt hij als je dichtbij bent
        const hurry = this.tier >= 3 && sees(this, 240, 120) ? 1.5 : 1;
        this.prog += ((92 + 18 * (this.tier - 1)) * hurry * dt) / T;
        let guard = 0;
        while (this.prog >= 1 && guard++ < 4) {
          this.prog -= 1;
          this.cell = { x: this.cell.x + this.dir.x, y: this.cell.y + this.dir.y };
          if (!this.hasSurface()) { this.dropOff(); return; }
          const s = rotH(this.dir, this.hand);
          if (!this.solid(this.cell.x + s.x, this.cell.y + s.y)) this.dir = s;
          else if (this.solid(this.cell.x + this.dir.x, this.cell.y + this.dir.y)) {
            this.dir = rotH(this.dir, -this.hand);
            if (this.solid(this.cell.x + this.dir.x, this.cell.y + this.dir.y)) this.dir = rotH(this.dir, -this.hand);
          }
        }
      }
      this.place();
      this.contact();
    }
    dropOff() {
      this.mode = 'fall';
      this.vx = 0;
      this.vy = 0;
    }
    surf() { return rotH(this.dir, this.hand); }
    place() {
      const s = this.surf();
      const px = this.cell.x * T + T / 2 + this.dir.x * this.prog * T;
      const py = this.cell.y * T + T / 2 + this.dir.y * this.prog * T;
      this.contactX = px + s.x * (T / 2);
      this.contactY = py + s.y * (T / 2);
      const bx = px + s.x * (T / 2 - 12), by = py + s.y * (T / 2 - 12);
      this.x = bx - this.w / 2;
      this.y = by - this.h / 2;
    }
    onHurt(h) {
      this.stun = 0.45;
      this.run.particles.splat(this.cx, this.cy, [K.cheese, K.cheeseDk], 5);
      if (this.mode === 'fall') hurtKnock(this, h, 120);
    }
    draw(g) {
      const name = Math.floor(this.t * 6) % 2 ? 'cheese1' : 'cheese0';
      if (this.mode === 'fall') {
        this.drawSpr(g, S.get(name), this.cx, this.y + this.h + 2, { flash: this.flash > 0 });
        return;
      }
      const s = this.surf();
      const rot = s.y > 0 ? 0 : s.y < 0 ? Math.PI : s.x > 0 ? -Math.PI / 2 : Math.PI / 2;
      // naar de bewegingsrichting kijken (spiegelen in het eigen assenstelsel)
      const flip = this.hand < 0;
      this.drawSpr(g, S.get(name), this.contactX, this.contactY, { rot, flip, flash: this.flash > 0 });
    }
  }

  // ================= Sambal-Pepertje =================
  class Pepertje extends Enemy {
    constructor(run, sp) {
      super(run, sp.x - 12, sp.y - 38, 24, 38, {
        name: 'Sambal-Pepertje', hp: 16, dmg: 8, cause: 'sambal', gold: [2, 10], pieces: [K.pep, K.pepHi, K.stem]
      });
      this.state = 'idle';
      this.facing = U.chance(0.5) ? 1 : -1;
      this.onGround = false;
    }
    update(dt) {
      tick(this, dt);
      const pl = this.run.player;
      const dx = pl.cx - this.cx, dy = pl.cy - this.cy;
      if (this.state === 'idle') {
        this.vx = this.facing * 28;
        if (this.onGround && blockedAhead(this, this.facing)) this.facing *= -1;
        if (sees(this, 400, 120)) {
          setState(this, 'run');
          FL.Audio.sfx('pepper');
          this.run.floatText(this.cx, this.y - 8, '!!', '#ff6a4a');
        }
      } else if (this.state === 'run') {
        if (this.stun <= 0) {
          this.facing = U.sign(dx) || this.facing;
          this.vx = this.facing * (225 + 30 * (this.tier - 1));
          if (this.onGround && (this.hitWall || blockedAhead(this, this.facing))) {
            const room = this.run.room;
            const tx = Math.floor((this.facing > 0 ? this.x + this.w + 4 : this.x - 4) / T);
            const foot = room.get(tx, Math.floor((this.y + this.h + 4) / T));
            if (foot === TILE.EMPTY || foot === TILE.SPIKE) this.vx = 0;   // niet zomaar de kuil in
            else this.vy = -560;
          }
        }
        if (!pl.hidden && Math.abs(dx) < 60 && Math.abs(dy) < 66) {
          setState(this, 'fuse');
          FL.Audio.sfx('hiss');
        }
        if (!sees(this, 640, 260)) setState(this, 'idle');
      } else if (this.state === 'fuse') {
        this.vx = U.approach(this.vx, 0, 1400 * dt);
        if (this.stateT > (this.tier >= 4 ? 0.34 : 0.45)) { this.explode(); return; }
      }
      fall(this, dt);
      FL.Physics.move(this, dt, this.run.room, {});
      keepIn(this);
      this.contact();
    }
    explode() {
      const run = this.run, pl = run.player;
      this.dead = true;
      this.remove = true;
      this.hurtable = false;
      this.pogoable = false;
      FL.Audio.sfx('boom');
      run.shake(9, 0.3);
      run.flash = Math.max(run.flash, 0.25);
      run.particles.burst(this.cx, this.cy, { n: 28, speed: [100, 380], life: [0.3, 0.7], size: [3, 6], size2: 1, color: ['#ff3a1a', '#ff9a2a', '#ffd23f', K.pepDk], glow: true, gravity: 300 });
      run.particles.ring(this.cx, this.cy, '#ff6a3a', 8, 100, 0.3);
      run.particles.smoke(this.cx, this.cy, 6);
      if (!pl.hidden && Math.hypot(pl.cx - this.cx, pl.cy - this.cy) < 100) pl.hurt(scaled(this, 22), this.cx, 'sambal');
      if (this.tier >= 3) {
        for (let i = 0; i < 4; i++) {
          run.proj.add({
            x: this.cx, y: this.cy - 6, vx: U.rand(-260, 260), vy: U.rand(-480, -260), gravity: 1300, r: 7, team: 'enemy',
            dmg: scaled(this, 8), life: 1.6, cause: 'sambal', blockable: true, trail: ['#ff3a1a', '#ff9a2a'], trailRate: 0.6,
            dieColor: ['#ff3a1a', '#ffd23f'],
            draw: (g, p) => { const X = Pix.w(p.x), Y = Pix.w(p.y); pixDisc(g, X, Y, 4, Pix.OUT); pixDisc(g, X, Y, 3, '#d8281c'); g.fillStyle = '#ffd23f'; g.fillRect(X - 1, Y - 1, 2, 1); }
          });
        }
      }
    }
    onHurt(h) {
      if (this.state !== 'fuse') { hurtKnock(this, h, 200); this.vy = -200; this.stun = 0.25; }
      if (this.state === 'idle') setState(this, 'run');
      this.run.particles.splat(this.cx, this.cy, [K.pep, K.pepDk], 5);
    }
    draw(g) {
      let name = 'pepperIdle';
      if (this.state === 'run') name = Math.floor(this.t * 12) % 2 ? 'pepper1' : 'pepper0';
      else if (this.state === 'idle') name = Math.floor(this.t * 4) % 2 ? 'pepper1' : 'pepperIdle';
      const fuse = this.state === 'fuse';
      const sw = fuse ? 1 + this.stateT * 0.9 : 1;
      this.drawSpr(g, S.get(name), this.cx, this.y + this.h + 2, {
        flip: this.facing < 0, flash: this.flash > 0 || (fuse && Math.floor(this.stateT * 22) % 2 === 0), sx: sw, sy: sw
      });
    }
  }

  // ================= Flesdop-Kraai =================
  class Kraai extends Enemy {
    constructor(run, sp) {
      super(run, sp.x - 18, sp.y - 44, 36, 26, {
        name: 'Flesdop-Kraai', hp: 18, dmg: 10, cause: 'kraai', gold: [2, 10], pieces: [K.crow, K.crowHi, K.beak, K.cap]
      });
      this.state = 'hover';
      this.homeX = this.x;
      this.homeY = this.y;
      this.cd = U.rand(0.8, 1.8);
    }
    update(dt) {
      tick(this, dt);
      const pl = this.run.player;
      const dx = pl.cx - this.cx, dy = pl.cy - this.cy;
      const room = this.run.room;
      if (this.state === 'hover') {
        this.cd -= dt;
        const tx = this.homeX + Math.sin(this.t * 1.2) * 26, ty = this.homeY + Math.sin(this.t * 2.6) * 10;
        this.vx = U.approach(this.vx, (tx - this.x) * 3, 400 * dt);
        this.vy = U.approach(this.vy, (ty - this.y) * 3, 400 * dt);
        if (!pl.hidden) this.facing = U.sign(dx) || this.facing;
        if (this.cd <= 0 && this.stun <= 0 && sees(this, 380, 440) && dy > -30) {
          setState(this, 'dive');
          const lead = pl.vx * 0.25;
          const ax = dx + lead, d = Math.hypot(ax, dy) || 1;
          const sp = 430 + 30 * (this.tier - 1);
          this.vx = (ax / d) * sp;
          this.vy = (dy / d) * sp;
          this.facing = U.sign(this.vx) || this.facing;
          FL.Audio.sfx('caw');
          if (this.tier >= 2) this.spit(dx, dy);
        }
      } else if (this.state === 'dive') {
        if (this.hitWall || this.onGround || this.hitCeil || this.stateT > 0.95) setState(this, 'rise');
      } else if (this.state === 'rise') {
        const ddx = this.homeX - this.x, ddy = this.homeY - this.y, d = Math.hypot(ddx, ddy);
        if (d < 16 || this.stateT > 2.6) {
          if (d >= 16) { this.homeX = this.x; this.homeY = this.y; }
          setState(this, 'hover');
          this.cd = U.rand(0.9, 1.6) - (this.tier - 1) * 0.12;
        } else {
          this.vx = U.approach(this.vx, (ddx / d) * 175, 900 * dt);
          this.vy = U.approach(this.vy, (ddy / d) * 175 - (this.hitWall ? 120 : 0), 900 * dt);
        }
      }
      if (this.stun > 0) { this.vx *= Math.exp(-5 * dt); this.vy *= Math.exp(-5 * dt); }
      FL.Physics.move(this, dt, room, { drop: true });
      keepIn(this);
      this.contact();
    }
    spit(dx, dy) {
      const d = Math.hypot(dx, dy) || 1;
      this.run.proj.add({
        x: this.cx + this.facing * 16, y: this.cy, vx: (dx / d) * 300, vy: (dy / d) * 300, r: 6, team: 'enemy',
        dmg: scaled(this, 8), life: 2.5, pogoable: true, blockable: true, cause: 'kraai', vr: 14, dieColor: [K.cap, '#cfd3e0'],
        draw: (g, p) => Pix.draw(g, S.get('flesdop'), p.x, p.y, { rot: p.rot })
      });
    }
    onHurt(h) {
      hurtKnock(this, h, 300);
      this.vy = h.type === 'pogo' ? 260 : -160;
      this.stun = 0.35;
      if (this.state === 'dive') setState(this, 'rise');
      this.run.particles.burst(this.cx, this.cy, { n: 6, speed: [60, 160], life: [0.3, 0.6], size: [2, 3], color: [K.crow, K.crowHi], gravity: 300 });
    }
    draw(g) {
      let name;
      let rot = 0;
      if (this.state === 'dive') { name = 'crowPerch'; rot = Math.atan2(this.vy, Math.abs(this.vx)) * (this.facing < 0 ? -1 : 1); }
      else name = Math.floor(this.t * 9) % 2 ? 'crowDown' : 'crowUp';
      this.drawSpr(g, S.get(name), this.cx, this.cy, { flip: this.facing < 0, flash: this.flash > 0, rot });
    }
  }

  // ================= Bamiblok-Golem =================
  class Golem extends Enemy {
    constructor(run, sp) {
      super(run, sp.x - 28, sp.y - 84, 56, 84, {
        name: 'Bamiblok-Golem', hp: 130, dmg: 18, cause: 'golem', gold: [6, 10], pieces: [K.bami, K.bamiHi, K.noodle, K.bamiDk]
      });
      this.state = 'walk';
      this.facing = U.chance(0.5) ? 1 : -1;
      this.cd = 1;
      this.onGround = false;
    }
    update(dt) {
      tick(this, dt);
      const pl = this.run.player;
      const dx = pl.cx - this.cx, dy = pl.cy - this.cy;
      this.cd -= dt;
      if (this.state === 'walk') {
        const near = sees(this, 540, 170);
        if (near) this.facing = U.sign(dx) || this.facing;
        this.vx = this.facing * (near ? 40 + 6 * (this.tier - 1) : 24);
        if (this.onGround && blockedAhead(this, this.facing)) { if (near) this.vx = 0; else this.facing *= -1; }
        if (near && this.cd <= 0 && Math.abs(dx) < 175 && Math.abs(dy) < 120 && this.onGround) {
          setState(this, 'raise');
          FL.Audio.sfx('golemRaise');
        }
      } else if (this.state === 'raise') {
        this.vx = 0;
        if (this.stateT > 0.75) this.slam();
      } else if (this.state === 'slam') {
        this.vx = 0;
        if (this.stateT > 0.35) setState(this, 'recover');
      } else if (this.state === 'recover') {
        this.vx = 0;
        if (this.stateT > 0.95) { setState(this, 'walk'); this.cd = 1.2; }
      }
      fall(this, dt, 2000);
      FL.Physics.move(this, dt, this.run.room, {});
      keepIn(this);
      this.contact();
    }
    slam() {
      setState(this, 'slam');
      const run = this.run, pl = run.player;
      FL.Audio.sfx('golemSlam');
      run.shake(12, 0.35);
      const fy = this.y + this.h;
      run.particles.burst(this.cx, fy, { n: 16, angle: [Math.PI, Math.PI * 2], speed: [120, 320], life: [0.4, 0.8], size: [3, 5], color: [K.bami, K.noodle, K.bamiDk], gravity: 1200, collide: true, bounce: 0.3 });
      run.particles.dust(this.cx - 40, fy, 6);
      run.particles.dust(this.cx + 40, fy, 6);
      const box = { x: this.cx - 110, y: fy - 44, w: 220, h: 50 };
      if (!pl.hidden && pl.onGround && U.aabb(box, pl.hurtBox())) pl.hurt(scaled(this, 20), this.cx, 'golem', { up: true });
      const waves = this.tier >= 3 ? 2 : 1;
      for (let w = 0; w < waves; w++) {
        for (const s of [-1, 1]) {
          run.proj.add({
            x: this.cx + s * 40, y: fy - 12, vx: s * (300 + 30 * (this.tier - 1) + w * 90), vy: 0, r: 14, team: 'enemy',
            dmg: scaled(this, 12), life: 1.3, delay: w * 0.25, pogoable: true, blockable: true, cause: 'golem', kind: 'shock',
            dieColor: [K.bami, K.noodle],
            update(p, dt2, r) {
              p.x += p.vx * dt2;
              const below = r.room.get(Math.floor(p.x / T), Math.floor((p.y + 20) / T));
              if (below !== TILE.SOLID && below !== TILE.ONEWAY) r.proj.kill(p);
              if (Math.random() < 0.5) r.particles.add({ x: p.x, y: p.y + 10, vx: U.rand(-30, 30), vy: U.rand(-160, -60), life: 0.3, size: 3, size2: 1, color: K.bamiDk, gravity: 600 });
            },
            draw(g, p) {
              const X = Pix.w(p.x), Y = Pix.w(p.y);
              const k = p.age / p.life;
              const hgt = Math.max(2, Math.round(9 * (1 - k * 0.5)));
              g.fillStyle = Pix.OUT;
              g.fillRect(X - 5, Y + 7 - hgt - 1, 10, hgt + 2);
              g.fillStyle = K.bamiDk;
              g.fillRect(X - 4, Y + 7 - hgt, 8, hgt);
              g.fillStyle = K.bami;
              g.fillRect(X - 3, Y + 7 - hgt, 6, Math.max(1, hgt - 3));
              g.fillStyle = K.noodle;
              g.fillRect(X - 2, Y + 7 - hgt, 4, 1);
            }
          });
        }
      }
      if (this.tier >= 4) {
        for (let i = 0; i < 3; i++) {
          run.proj.add({
            x: this.cx, y: this.y + 10, vx: U.rand(-240, 240), vy: U.rand(-620, -440), gravity: 1300, r: 8, team: 'enemy',
            dmg: scaled(this, 9), life: 2, pogoable: true, blockable: true, cause: 'golem', vr: 6, dieColor: [K.noodle, K.bami],
            draw: (g, p) => { const X = Pix.w(p.x), Y = Pix.w(p.y); g.fillStyle = Pix.OUT; g.fillRect(X - 4, Y - 4, 8, 8); g.fillStyle = K.bami; g.fillRect(X - 3, Y - 3, 6, 6); g.fillStyle = K.noodle; g.fillRect(X - 3, Y - 1, 6, 1); }
          });
        }
      }
    }
    onHurt() {
      this.run.particles.burst(this.cx, this.cy, { n: 4, speed: [60, 160], life: [0.2, 0.4], size: [2, 3], color: [K.noodle, K.bami], gravity: 700 });
    }
    draw(g) {
      let name = Math.floor(this.t * 3) % 2 ? 'golem1' : 'golem0';
      if (this.state === 'raise') name = 'golemRaise';
      else if (this.state === 'slam') name = 'golemSlam';
      else if (this.state === 'recover') name = this.stateT < 0.4 ? 'golemSlam' : 'golem0';
      const sh = this.state === 'raise' ? (Math.floor(this.stateT * 30) % 2 ? 2 : -2) : 0;
      this.drawSpr(g, S.get(name), this.cx + sh, this.y + this.h + 2, { flip: this.facing < 0, flash: this.flash > 0 });
    }
  }

  // ================= Cheddar-Pup =================
  class Pup extends Enemy {
    constructor(run, sp) {
      super(run, sp.x - 20, sp.y - 30, 40, 30, {
        name: 'Cheddar-Pup', hp: 22, dmg: 12, cause: 'corgi', gold: [2, 10], pieces: [K.corgi, K.corgiHi, K.white]
      });
      this.state = 'trot';
      this.facing = U.chance(0.5) ? 1 : -1;
      this.cd = U.rand(0.3, 1);
      this.onGround = false;
      this.baseDmg = this.dmg;
    }
    update(dt) {
      tick(this, dt);
      const pl = this.run.player;
      const dx = pl.cx - this.cx, dy = pl.cy - this.cy;
      this.cd -= dt;
      this.dmg = this.state === 'charge' ? Math.round(this.baseDmg * 1.3) : this.baseDmg;
      if (this.stun > 0) this.vx = U.approach(this.vx, 0, 900 * dt);
      else if (this.state === 'trot') {
        this.vx = this.facing * 70;
        if (this.onGround && blockedAhead(this, this.facing)) this.facing *= -1;
        if (this.cd <= 0 && this.onGround && !pl.hidden && Math.abs(dx) < 440 && Math.abs(pl.y + pl.h - (this.y + this.h)) < 70) {
          setState(this, 'bark');
          this.facing = U.sign(dx) || this.facing;
          FL.Audio.sfx('corgi');
          this.run.floatText(this.cx, this.y - 8, 'WAF!', '#ffd23f');
        }
      } else if (this.state === 'bark') {
        this.vx = 0;
        if (this.stateT > 0.42) setState(this, 'charge');
      } else if (this.state === 'charge') {
        this.vx = this.facing * (520 + 40 * (this.tier - 1));
        if (Math.random() < 0.5) this.run.particles.dust(this.cx - this.facing * 16, this.y + this.h, 1);
        if (this.onGround && blockedAhead(this, this.facing)) { this.vx = 0; this.endCharge(); }
        else if (this.stateT > 1.1) this.endCharge();
      } else if (this.state === 'pant') {
        this.vx = U.approach(this.vx, 0, 1200 * dt);
        if (this.stateT > 0.9) { setState(this, 'trot'); this.cd = 0.6; }
      }
      fall(this, dt);
      FL.Physics.move(this, dt, this.run.room, {});
      keepIn(this);
      if (this.hitWall && this.state === 'charge') { this.run.shake(3, 0.1); this.endCharge(); }
      else if (this.hitWall && this.state === 'trot') this.facing *= -1;
      this.contact();
    }
    endCharge() {
      setState(this, 'pant');
      if (this.tier >= 3 && this.onGround) {
        const pl = this.run.player;
        this.facing = U.sign(pl.cx - this.cx) || this.facing;
        this.vy = -480;
        this.vx = this.facing * 220;
      }
    }
    onHurt(h) {
      hurtKnock(this, h, 240);
      this.vy = -180;
      this.stun = 0.3;
      if (this.state === 'charge' || this.state === 'bark') setState(this, 'pant');
      this.run.particles.splat(this.cx, this.cy, [K.corgi, K.white], 4);
    }
    draw(g) {
      let name = Math.floor(this.t * (this.state === 'charge' ? 16 : 8)) % 2 ? 'pup1' : 'pup0';
      if (this.state === 'bark') name = 'pupBark';
      else if (this.state === 'pant') name = Math.floor(this.t * 6) % 2 ? 'pupBark' : 'pup0';
      this.drawSpr(g, S.get(name), this.cx, this.y + this.h + 2, { flip: this.facing < 0, flash: this.flash > 0 });
    }
  }

  // ================= Zoutvaatje-Schutter =================
  class Zoutvaatje extends Enemy {
    constructor(run, sp) {
      super(run, sp.x - 16, sp.y - 48, 32, 48, {
        name: 'Zoutvaatje-Schutter', hp: 30, dmg: 9, cause: 'zout', gold: [3, 10], pieces: [K.glass, K.salt, C.iron, '#c0302a']
      });
      this.state = 'idle';
      this.cd = U.rand(0.8, 1.8);
      this.hopT = U.rand(1.5, 2.5);
      this.onGround = false;
    }
    update(dt) {
      tick(this, dt);
      const pl = this.run.player;
      const dx = pl.cx - this.cx;
      const near = sees(this, 620, 280);
      if (this.state === 'idle') {
        if (this.onGround) this.vx = U.approach(this.vx, 0, 900 * dt);
        if (near) {
          this.facing = U.sign(dx) || this.facing;
          this.cd -= dt;
          this.hopT -= dt;
          if (this.cd <= 0) { setState(this, 'shake'); FL.Audio.sfx('saltShake'); }
          else if (this.hopT <= 0 && this.onGround) {
            this.hopT = U.rand(2, 3.2);
            const ad = Math.abs(dx);
            const dir = ad < 240 ? -U.sign(dx) : ad > 430 ? U.sign(dx) : 0;
            if (dir && !blockedAhead(this, dir)) { this.vy = -430; this.vx = dir * 130; this.onGround = false; }
          }
        }
      } else if (this.state === 'shake') {
        this.vx = 0;
        if (this.stateT > 0.5) { this.salvo(); setState(this, 'recover'); }
      } else if (this.state === 'recover') {
        if (this.stateT > 0.35) { setState(this, 'idle'); this.cd = [2.6, 2.3, 2.0, 1.7][this.tier - 1]; }
      }
      fall(this, dt);
      FL.Physics.move(this, dt, this.run.room, {});
      keepIn(this);
      this.contact();
    }
    salvo() {
      const run = this.run, pl = run.player;
      const sx = this.cx + this.facing * 10, sy = this.y + 8;
      const base = Math.atan2(pl.cy - 20 - sy, pl.cx - sx);
      const n = 2 + this.tier;
      FL.Audio.sfx('saltShot');
      for (let i = 0; i < n; i++) {
        const a = base + (n > 1 ? (i / (n - 1) - 0.5) * 0.56 : 0) + U.rand(-0.04, 0.04);
        const sp = 360 + U.rand(-30, 30);
        run.proj.add({
          x: sx, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, gravity: 380, r: 6, team: 'enemy',
          dmg: scaled(this, 7), life: 2.2, blockable: true, cause: 'zout', dieColor: [K.salt, '#ffffff'],
          draw: (g, p) => Pix.draw(g, S.get('zoutkorrel'), p.x, p.y)
        });
      }
      run.particles.burst(sx, sy, { n: 8, speed: [40, 140], life: [0.2, 0.5], size: [1, 2], color: [K.salt, '#ffffff'], gravity: 400 });
    }
    onHurt(h) {
      if (this.state !== 'shake') { hurtKnock(this, h, 160); this.stun = 0.2; }
      this.run.particles.burst(this.cx, this.cy, { n: 6, speed: [60, 180], life: [0.3, 0.5], size: [1, 2], color: [K.salt, K.glass], gravity: 600 });
    }
    draw(g) {
      const shake = this.state === 'shake';
      const rot = shake ? (Math.floor(this.stateT * 18) % 2 ? 0.4 : -0.4) * this.facing : this.state === 'recover' ? 0.5 * this.facing : 0;
      this.drawSpr(g, S.get(shake ? 'salt1' : 'salt0'), this.cx, this.y + this.h + 2, { flip: this.facing < 0, flash: this.flash > 0, rot });
    }
  }

  // ================= Behekst Portret =================
  // Heel af en toe is een schilderij in het Mayonaiseslot behekst (Rogue Legacy: de vliegende portretten).
  // Het hangt er precies zo bij als de andere, tot je in de buurt komt: dan gaan de ogen gloeien, rukt het
  // zich los van de muur, zweeft dwars door muren op je af en stormt in rechte lijnen op je in.
  //   tier 2+: smijt na elke storm verfklodders in het rond;  tier 3+: twee stormen achter elkaar.
  const PAINT = {
    frietchinees: ['#d8572a', '#f3efe2', '#f1c08e'], peking: ['#c0302a', '#f6c431', '#2a3a5a'],
    landschap: ['#4a7aaa', '#3a6a3a', '#e8dcb8'], kroket: ['#c8822e', '#e3b22b', '#6a8a3a'], patatjap: ['#b06cff', '#22222a', '#ff3a2a']
  };
  class Portret extends Enemy {
    constructor(run, sp) {
      super(run, sp.x - 32, sp.y - 30, 64, 60, {
        name: 'Behekst Portret', hp: 40, dmg: 13, cause: 'portret', gold: [4, 10],
        pieces: ['#f6c431', '#b07a12', '#8a5a10', '#5a2a1a']
      });
      this.variant = (sp.props && sp.props.variant) || 'frietchinees';
      this.paint = PAINT[this.variant] || PAINT.frietchinees;
      this.noSpikes = true;
      this.homeX = this.x;
      this.homeY = this.y;
      this.state = 'dormant';
      this.z = -1;
      this.pogoable = true;
      this.rot = 0;
      this.charges = 0;
      this.cvx = 0;
      this.cvy = 0;
    }
    get speed() { return 70 + this.tier * 14; }
    takeHit(h) {
      if (this.state === 'dormant') this.wake();
      return super.takeHit(h);
    }
    onPogo() { if (this.state === 'dormant') this.wake(); }
    wake() {
      if (this.state !== 'dormant') return;
      setState(this, 'wake');
      this.z = 1;
      FL.Audio.sfx('portretWake');
      this.run.shake(3, 0.3);
      this.run.particles.burst(this.cx, this.cy, { n: 12, speed: [40, 140], life: [0.4, 0.9], size: [1, 3], color: ['#8a8090', '#5a5066', this.paint[0]], gravity: 300 });
    }
    update(dt) {
      tick(this, dt);
      const pl = this.run.player;
      const dx = pl.cx - this.cx, dy = pl.cy - this.cy;
      const dist = Math.hypot(dx, dy) || 1;
      switch (this.state) {
        case 'dormant':
          if (!pl.hidden && Math.abs(dx) < 230 && Math.abs(dy) < 170) this.wake();
          return;
        case 'wake':
          // rammelt aan de spijker en komt los
          this.x = this.homeX + (Math.floor(this.stateT * 24) % 2 ? 2 : -2) * (this.stateT < 0.55 ? 1 : 0);
          if (this.stateT > 0.55) this.y = this.homeY + (this.stateT - 0.55) * 60;
          if (this.stateT > 0.8) { setState(this, 'float'); this.charges = 0; }
          break;
        case 'float': {
          if (this.stun <= 0) {
            const sp = this.speed;
            this.vx = U.approach(this.vx, (dx / dist) * sp, 300 * dt);
            this.vy = U.approach(this.vy, (dy / dist) * sp + Math.sin(this.t * 2.4) * 40, 300 * dt);
          }
          this.rot = U.approach(this.rot, U.clamp(this.vx / 400, -0.25, 0.25), dt * 2);
          if (this.stateT > 1.7 - this.tier * 0.12 && !pl.hidden && dist < 520) {
            setState(this, 'windup');
            FL.Audio.sfx('portretCharge');
          }
          break;
        }
        case 'windup':
          // trekt terug en draait een kwartslag op en neer
          this.vx = U.approach(this.vx, -(dx / dist) * 60, 600 * dt);
          this.vy = U.approach(this.vy, -(dy / dist) * 60, 600 * dt);
          this.rot = Math.sin(this.stateT * 30) * 0.18;
          if (this.stateT > 0.42) {
            const sp = 430 + this.tier * 45;
            this.cvx = (dx / dist) * sp;
            this.cvy = (dy / dist) * sp;
            this.charges++;
            setState(this, 'charge');
          }
          break;
        case 'charge':
          this.vx = this.cvx;
          this.vy = this.cvy;
          this.rot += dt * 14 * (this.cvx >= 0 ? 1 : -1);
          if (Math.random() < dt * 30) {
            this.run.particles.add({ x: this.cx + U.rand(-14, 14), y: this.cy + U.rand(-14, 14), vx: -this.cvx * 0.1, vy: -this.cvy * 0.1, life: 0.35,
              size: 3, size2: 1, color: U.choose(this.paint) });
          }
          if (this.stateT > 0.55) {
            this.splash();
            if (this.tier >= 3 && this.charges < 2) setState(this, 'windup');
            else setState(this, 'recover');
          }
          break;
        case 'recover':
          this.vx = U.approach(this.vx, 0, 900 * dt);
          this.vy = U.approach(this.vy, 0, 900 * dt);
          this.rot = U.approach(this.rot, 0, dt * 6);
          if (this.stateT > 0.7) { setState(this, 'float'); this.charges = 0; }
          break;
      }
      // geesten van verf vliegen dwars door muren, maar blijven binnen de kamer
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      if (this.state !== 'wake') keepIn(this);
      if (this.state !== 'wake') this.contact();
    }
    // Verfklodders na een storm (tier 2+): een waaier die met een boog neerkomt.
    splash() {
      if (this.tier < 2) return;
      const run = this.run;
      const n = this.tier >= 4 ? 5 : 3;
      FL.Audio.sfx('splat');
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.55;
        const col = this.paint[i % this.paint.length];
        run.proj.add({
          x: this.cx, y: this.cy, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260 - 120, r: 9, gravity: 900, team: 'enemy',
          dmg: Math.round(this.dmg * 0.7), life: 2.5, cause: 'portret', kind: 'verf', pogoable: true,
          draw(g, p) {
            const X = Pix.w(p.x), Y = Pix.w(p.y);
            pixDisc(g, X, Y, 4, '#111118');
            pixDisc(g, X, Y, 3, col);
            g.fillStyle = '#ffffff';
            g.fillRect(X - 1, Y - 2, 1, 1);
          },
          dieColor: [col]
        });
      }
    }
    onHurt(h) {
      if (this.state === 'charge') return;
      const k = U.sign(h.kbx) || U.sign(this.cx - h.srcX) || 1;
      this.vx = k * 240;
      this.stun = 0.18;
    }
    // Het deksel houdt ook een stormend portret tegen: het stuitert terug en moet even bijkomen.
    onShieldBounce(pl) {
      const d = pl.facing;
      if (d > 0) this.x = Math.max(this.x, pl.x + pl.w + 6);
      else this.x = Math.min(this.x, pl.x - this.w - 6);
      this.cvx = 0;
      this.cvy = 0;
      this.vx = d * 420;
      this.vy = -140;
      this.stun = 0.5;
      if (this.state !== 'dormant' && this.state !== 'wake') setState(this, 'recover');
      this.run.particles.sparks(d > 0 ? this.x : this.x + this.w, this.cy, 8, ['#ffffff', '#f6c431', this.paint[0]], d > 0 ? 0 : Math.PI);
    }
    die() {
      super.die();
      // de lijst breekt: goud van de lijst en snippers doek
      this.run.particles.burst(this.cx, this.cy, { n: 16, speed: [80, 260], life: [0.5, 1], size: [2, 4], color: this.paint, gravity: 700, shape: 'square' });
    }
    draw(g) {
      const spr = S.portrait(this.variant);
      const awake = this.state !== 'dormant';
      const o = { flash: this.flash > 0, rot: this.rot };
      if (awake) this.drawSpr(g, spr, this.cx, this.cy, o);
      else Pix.draw(g, spr, this.cx, this.cy, o);
      if (!awake) return;
      // ogen: in het portret, meedraaiend met de lijst
      const glow = this.state === 'windup' || this.state === 'charge';
      const ex = this.cx - Math.sin(this.rot) * -4, ey = this.cy - Math.cos(this.rot) * 4;
      Pix.draw(g, S.portraitEyes(glow && Math.floor(this.t * 16) % 2 ? 1 : 0), ex, ey, { rot: this.rot });
    }
    light() { return this.state === 'dormant' ? null : { x: this.cx, y: this.cy - 8, r: 26, color: '#ff3a2a' }; }
  }

  Object.assign(Ent, { Knakbert, Knakworstbert, Vetdruppel, Mimic, Uienring, Kaasplak, Pepertje, Kraai, Golem, Pup, Zoutvaatje, Portret, stinkCloud });
  Object.assign(Ent.extra, {
    knakbert: (run, sp) => new Knakbert(run, sp),
    knakworstbert: (run, sp) => new Knakworstbert(run, sp),
    vetdruppel: (run, sp) => new Vetdruppel(run, sp),
    mimic: (run, sp) => new Mimic(run, sp),
    uienring: (run, sp) => new Uienring(run, sp),
    kaasplak: (run, sp) => new Kaasplak(run, sp),
    pepertje: (run, sp) => new Pepertje(run, sp),
    kraai: (run, sp) => new Kraai(run, sp),
    golem: (run, sp) => new Golem(run, sp),
    pup: (run, sp) => new Pup(run, sp),
    zoutvaatje: (run, sp) => new Zoutvaatje(run, sp),
    portret: (run, sp) => new Portret(run, sp)
  });
})(window.FL = window.FL || {});
