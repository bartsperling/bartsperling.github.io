// Frietchinees Legacy — game/entities.js
// Entiteiten van het Mayonaiseslot (oplevering 1):
//  - vijanden: Mayo-Klodder (springer), Bitterbal-Vleermuis (vlieger), Kroketten-Kanon (wandgeschut),
//    Frikandel-Bewaker (schild + frietvork-stoot), plus de Knakbert-oefenpop;
//  - breekbare meubels (tafel, stoel, sauspot, ton, kandelaar) die goud en pickups laten vallen;
//  - kisten, Frietmunten en pickups met stuiterfysica;
//  - decor met licht: fakkels, kroonluchters; dagboeken en Tako de Worsthond.
// Vijanden schalen mee met het bioom (room.enemyScale) en krijgen per bioom een tier (1-4) die hun gedrag
// aanscherpt; tier 3 en 4 zijn te herkennen aan een oranje of paarse gloedrand. De overige 11 archetypes
// staan in enemies.js.
(function (FL) {
  'use strict';
  const U = FL.U;
  const Pix = FL.Pix;
  const S = FL.Sprites;
  const C = S.C;
  const T = 32;

  class Entity {
    constructor(run, x, y, w, h) {
      this.run = run;
      this.x = x;
      this.y = y;
      this.w = w;
      this.h = h;
      this.vx = 0;
      this.vy = 0;
      this.dead = false;
      this.remove = false;
      this.hurtable = false;
      this.pogoable = false;
      this.freezable = false;
      this.countsAsKill = false;
      this.flash = 0;
      this.z = 0;
      this.name = 'Entiteit';
    }
    get cx() { return this.x + this.w / 2; }
    get cy() { return this.y + this.h / 2; }
    update() {}
    draw() {}
    takeHit() { return null; }
  }

  // Brokstukken die met zwaartekracht over de vloer stuiteren.
  function debris(run, x, y, colors, n, power) {
    const pw = power || 1;
    run.particles.burst(x, y, {
      n: n || 10, angle: [Math.PI * 1.05, Math.PI * 1.95], speed: [120 * pw, 360 * pw], life: [0.6, 1.1],
      size: [3, 6], size2: 2, color: colors, gravity: 1400, drag: 0.6, shape: 'square', outline: true,
      collide: true, bounce: 0.35, fade: false, vr: 0
    });
  }

  // Houd een bewegend object binnen de kamermuren (niet door deuropeningen naar buiten).
  function keepIn(e) {
    const room = e.run.room, m = 64;
    if (e.x < m) { e.x = m; if (e.vx < 0) e.vx = -e.vx * 0.5; if (e.facing) e.facing = 1; }
    if (e.x + e.w > room.pw - m) { e.x = room.pw - m - e.w; if (e.vx > 0) e.vx = -e.vx * 0.5; if (e.facing) e.facing = -1; }
    if (e.y < m) { e.y = m; if (e.vy < 0) e.vy = 0; }
    if (e.y + e.h > room.ph - m) {
      e.y = room.ph - m - e.h;
      // Boven een deurgat in de vloer is er niets om op te staan: spring terug naar de dichtstbijzijnde rand
      // (vroeger bleven vijanden daar in de lucht hangen en liepen ze dwars over het gat).
      const tx = Math.floor((e.x + e.w / 2) / T), ty = Math.floor((e.y + e.h + 4) / T);
      if (room.get(tx, ty) === FL.TILE.EMPTY) {
        let dir = 0;
        for (let i = 1; i < 10 && !dir; i++) {
          if (room.get(tx - i, ty) === FL.TILE.SOLID) dir = -1;
          else if (room.get(tx + i, ty) === FL.TILE.SOLID) dir = 1;
        }
        e.vy = -520;
        e.vx = dir * 190;
        if (e.facing) e.facing = dir || e.facing;
        e.holeHopT = 0.45;
      } else {
        if (e.vy > 0) e.vy = 0;
        e.onGround = true;
      }
    }
  }

  // ======================= VIJANDEN =======================
  class Enemy extends Entity {
    constructor(run, x, y, w, h, o) {
      super(run, x, y, w, h);
      // dieper in het kasteel = sterkere vijanden en meer goud (bioom-schaal, zoals in het origineel)
      const sc = (run.room && run.room.enemyScale) || 1;
      this.scale = sc;
      // tier per bioom: Mayonaiseslot 1, Frietofjord 2, Tempel 3, Gevangenis 4
      this.tier = Math.max(1, Math.min(4, Math.round((sc - 1) / 0.4) + 1));
      // Vetvloek-runen maken vijanden sterker (en leveren meer goud op)
      const curse = run.curse || 1;
      // kasteelniveau (landgoed) en Nieuw Spel+ (oplevering 8)
      const L = run.lvl || { hp: 1, dmg: 1, gold: 1 };
      // samen spelen (v1.3): per extra speler 50% meer HP en 15% meer schade
      const extra = !run.hub && FL.Coop ? FL.Coop.count() - 1 : 0;
      this.maxHp = Math.round(o.hp * sc * curse * L.hp * (1 + 0.5 * extra));
      this.hp = this.maxHp;
      // dmgK schaalt ook projectielen en schokgolven (scaled() in enemies.js)
      this.dmgK = (1 + (sc - 1) * 0.75) * curse * L.dmg * (1 + 0.15 * extra);
      this.dmg = Math.round(o.dmg * this.dmgK);
      this.cause = o.cause;
      const gold = o.gold || [1, 10];
      this.gold = [Math.max(1, Math.round(gold[0] * (1 + (sc - 1) * 0.6))), Math.max(1, Math.round(gold[1] * L.gold))];
      this.pieces = o.pieces || ['#ffffff'];
      this.name = o.name;
      this.hurtable = true;
      this.pogoable = true;
      this.freezable = true;
      this.countsAsKill = true;
      this.facing = -1;
      this.stun = 0;
      this.t = U.rand(0, 5);
    }
    hitbox() { return this; }
    // Tegen het Pannendeksel-Schild gebotst: terug waar je vandaan kwam.
    onShieldBounce(pl) {
      if (this.isBoss) return;
      this.vx = pl.facing * 320;
      this.stun = Math.max(this.stun || 0, 0.35);
    }
    // Nieuw Spel+: een "Gefrituurde" elite — goud omrand, dubbel HP, harder, driedubbel goud (oplevering 8).
    makeElite() {
      if (this.elite) return;
      this.elite = true;
      this.maxHp *= 2;
      this.hp = this.maxHp;
      this.dmgK *= 1.3;
      this.dmg = Math.round(this.dmg * 1.3);
      this.gold = [this.gold[0] * 3, this.gold[1]];
      this.name = 'Gefrituurde ' + this.name;
    }
    // Sprite tekenen, met een pulserende gloedrand voor de zwaardere tiers.
    drawSpr(g, spr, wx, wy, o) {
      o = o || {};
      if ((this.tier >= 3 || this.elite) && !Pix.flat && !this.dead) {
        const col = this.elite ? (Math.floor(this.t * 8) % 2 ? '#ffd23f' : '#fff27a') : this.tier >= 4 ? '#c84aff' : '#ff8a2a';
        const a = (0.5 + 0.25 * Math.sin(this.t * 6)) * (o.alpha == null ? 1 : o.alpha);
        const X = Math.round(wx / 2), Y = Math.round(wy / 2);
        const ao = Object.assign({}, o, { tint: col, alpha: a, flash: false });
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) Pix.drawP(g, spr, X + dx, Y + dy, ao);
      }
      Pix.draw(g, spr, wx, wy, o);
    }
    // Geeft true als de klap geblokkeerd wordt (schild).
    blocks() { return false; }
    takeHit(h) {
      if (this.dead) return null;
      if (this.blocks(h)) {
        FL.Audio.sfx('block');
        const run = this.run;
        run.particles.sparks(this.cx + this.facing * 20, this.cy, 7, ['#ffffff', '#cfd3e0', '#ffd23f'], this.facing > 0 ? 0 : Math.PI);
        run.floatText(this.cx, this.y - 6, 'TOK!', '#cfd3e0');
        if (h.type === 'melee') run.player.vx = -this.facing * 260;
        this.flash = 0.05;
        return null;
      }
      this.hp -= h.dmg;
      this.flash = 0.1;
      this.onHurt(h);
      if (this.hp <= 0) this.die();
      return h.dmg;
    }
    onHurt() {}
    die() {
      this.dead = true;
      this.hurtable = false;
      this.pogoable = false;
      this.remove = true;
      const run = this.run;
      FL.Audio.sfx('enemyDie');
      run.shake(4, 0.15);
      debris(run, this.cx, this.cy, this.pieces, 12);
      run.particles.ring(this.cx, this.cy, '#ffffff', 4, 34, 0.25);
      run.particles.smoke(this.cx, this.cy, 4);
      const [n, v] = this.gold;
      run.spawnCoins(this.cx, this.cy, n + U.randInt(0, 1), v);
      if (U.chance(0.2)) run.spawnCoins(this.cx, this.cy, 1, 50);
    }
    contact(box) {
      const pl = this.run.player;
      if (pl.hidden || pl.pogoGrace > 0 || this.dead) return;
      if (U.aabb(box || this.hitbox(), pl.hurtBox())) pl.hurt(this.dmg, this.cx, this.cause, { src: this });
    }
  }

  // ---------- Mayo-Klodder: hopt op je af; vanaf tier 3 splitst hij zich in twee kleintjes ----------
  class Mayoklodder extends Enemy {
    constructor(run, sp) {
      const mini = !!(sp.props && sp.props.mini);
      const w = mini ? 18 : 28, h = mini ? 13 : 20;
      super(run, sp.x - w / 2, sp.y - h, w, h, {
        name: mini ? 'Mayo-Klodderke' : 'Mayo-Klodder', hp: mini ? 11 : 26, dmg: mini ? 7 : 10, cause: 'mayoklodder', gold: mini ? [1, 10] : [2, 10],
        pieces: [C.mayo, C.mayoHi, C.mayoDk]
      });
      this.mini = mini;
      this.hopT = U.rand(0.6, 1.4);
      this.squash = 0;
      this.onGround = false;
    }
    die() {
      super.die();
      if (this.tier >= 3 && !this.mini) {
        for (const s of [-1, 1]) {
          const m = new Mayoklodder(this.run, { x: this.cx + s * 10, y: this.y + this.h, props: { mini: true } });
          m.vx = s * 220;
          m.vy = -380;
          m.onGround = false;
          m.hopT = 0.6;
          this.run.entities.push(m);
        }
      }
    }
    update(dt) {
      this.t += dt;
      this.flash = Math.max(0, this.flash - dt);
      this.squash = Math.max(0, this.squash - dt);
      this.stun = Math.max(0, this.stun - dt);
      const pl = this.run.player;
      const dx = pl.cx - this.cx, dy = pl.cy - this.cy;
      const near = Math.abs(dx) < 320 && Math.abs(dy) < 220 && !pl.hidden;
      if (this.onGround && this.stun <= 0) {
        this.vx = U.approach(this.vx, 0, 900 * dt);
        this.hopT -= dt * (near ? 1 : 0.4);
        if (this.hopT <= 0) {
          this.facing = near ? U.sign(dx) || 1 : (U.chance(0.5) ? 1 : -1);
          this.vy = near ? -470 : -300;
          this.vx = this.facing * (near ? 175 : 70);
          this.onGround = false;
          this.hopT = near ? U.rand(0.7, 1.1) : U.rand(1.4, 2.4);
          FL.Audio.sfx('blob');
        }
      }
      this.vy = Math.min(this.vy + 1500 * dt, 900);
      const was = this.onGround, pre = this.vy;
      FL.Physics.move(this, dt, this.run.room, {});
      keepIn(this);
      if (this.hitWall) this.vx = -this.vx * 0.5;
      if (this.onGround && !was && pre > 200) {
        this.squash = 0.14;
        this.run.particles.burst(this.cx, this.y + this.h, { n: 4, angle: [Math.PI, Math.PI * 2], speed: [30, 90], life: [0.2, 0.35], size: [2, 3], color: [C.mayo, C.mayoDk], gravity: 600 });
      }
      this.contact();
    }
    onHurt(h) {
      this.vx = (U.sign(h.kbx) || U.sign(this.cx - h.srcX) || 1) * 220;
      if (h.type !== 'pogo') { this.vy = -220; this.onGround = false; }
      this.stun = 0.3;
      this.run.particles.splat(this.cx, this.cy, [C.mayo, C.mayoDk], 5);
    }
    draw(g) {
      let name;
      if (!this.onGround) name = this.vy < 0 ? 'mayoJump' : 'mayoIdle0';
      else if (this.squash > 0) name = 'mayoLand';
      else name = Math.floor(this.t * 3) % 2 ? 'mayoIdle1' : 'mayoIdle0';
      const k = this.mini ? 0.625 : 1;
      this.drawSpr(g, S.get(name), this.cx, this.y + this.h + 2, { flip: this.facing < 0, flash: this.flash > 0, sx: k, sy: k });
    }
  }

  // ---------- Bitterbal-Vleermuis: hangt, ontwaakt, duikt in sinusbanen ----------
  class Bat extends Enemy {
    constructor(run, sp) {
      super(run, sp.x - 12, sp.ty * T + 2, 24, 20, {
        name: 'Bitterbal-Vleermuis', hp: 14, dmg: 8, cause: 'vleermuis', gold: [1, 10],
        pieces: [C.bitter, C.bitterHi, '#4a2a4a']
      });
      this.state = 'hang';
      this.stateT = 0;
      this.hangX = this.x;
      this.hangY = this.y;
    }
    update(dt) {
      this.t += dt;
      this.stateT += dt;
      this.flash = Math.max(0, this.flash - dt);
      this.stun = Math.max(0, this.stun - dt);
      const pl = this.run.player;
      const dx = pl.cx - this.cx, dy = pl.cy - this.cy;
      if (this.state === 'hang') {
        if (!pl.hidden && Math.abs(dx) < 260 && dy > -40 && dy < 380) {
          this.state = 'wake';
          this.stateT = 0;
          FL.Audio.sfx('bat');
        }
        return;
      }
      if (this.state === 'wake') {
        this.vy = 120;
        this.vx = 0;
        if (this.stateT > 0.3) { this.state = 'chase'; this.stateT = 0; }
      } else if (this.state === 'chase') {
        if (this.stun <= 0) {
          const tx = pl.cx, ty = pl.cy - 10 + Math.sin(this.t * 4) * 50;
          const ddx = tx - this.cx, ddy = ty - this.cy, d = Math.hypot(ddx, ddy) || 1;
          this.vx += (ddx / d) * 700 * dt;
          this.vy += (ddy / d) * 700 * dt;
          const sp = Math.hypot(this.vx, this.vy), max = 185 + 22 * (this.tier - 1);
          if (sp > max) { this.vx *= max / sp; this.vy *= max / sp; }
        }
        if (U.aabb(this, pl.hurtBox()) && !pl.hidden) { this.state = 'retreat'; this.stateT = 0; }
      } else if (this.state === 'retreat') {
        this.vy = U.approach(this.vy, -170, 900 * dt);
        this.vx = U.approach(this.vx, -U.sign(dx || 1) * 120, 900 * dt);
        if (this.stateT > 0.8) { this.state = 'chase'; this.stateT = 0; }
      }
      if (Math.abs(this.vx) > 10) this.facing = U.sign(this.vx);
      FL.Physics.move(this, dt, this.run.room, { drop: true });
      keepIn(this);
      if (this.hitWall) this.vx = -this.vx * 0.6;
      if (this.hitCeil || this.onGround) this.vy = -this.vy * 0.6;
      this.contact();
    }
    onHurt(h) {
      this.vx = (U.sign(h.kbx) || U.sign(this.cx - h.srcX) || 1) * 330;
      this.vy = h.type === 'pogo' ? 260 : -140;
      this.stun = 0.35;
      if (this.state === 'hang' || this.state === 'wake') this.state = 'chase';
      this.run.particles.burst(this.cx, this.cy, { n: 5, speed: [60, 160], life: [0.2, 0.4], size: [2, 3], color: [C.bitterHi, C.bitter], gravity: 500 });
    }
    draw(g) {
      let name = 'batHang';
      if (this.state !== 'hang') name = ['batFly0', 'batFly1', 'batFly2', 'batFly1'][Math.floor(this.t * 14) % 4];
      this.drawSpr(g, S.get(name), this.cx, this.cy, { flip: this.facing < 0, flash: this.flash > 0 });
    }
  }

  // ---------- Kroketten-Kanon: wandgeschut dat in een vast ritme vuurt ----------
  class Kanon extends Enemy {
    constructor(run, sp) {
      const f = sp.props.facing || 1;
      const mountX = f > 0 ? sp.tx * T : (sp.tx + 1) * T;
      const cy = sp.ty * T + T / 2;
      super(run, f > 0 ? mountX : mountX - 56, cy - 20, 56, 40, {
        name: 'Kroketten-Kanon', hp: 34, dmg: 8, cause: 'kroket', gold: [3, 10],
        pieces: [C.kroket, C.kroketHi, C.ironDk]
      });
      this.facing = f;
      this.noSpikes = true;
      this.mountX = mountX;
      this.mountY = cy;
      this.fireT = U.rand(1.2, 2.2);
      this.recoil = 0;
      this.remove = false;
      this.wreck = false;
      this.z = -1;
    }
    update(dt) {
      this.t += dt;
      this.flash = Math.max(0, this.flash - dt);
      this.recoil = Math.max(0, this.recoil - dt * 5);
      if (this.wreck) return;
      if (this.pendingFx > 0) {
        this.pendingFx -= dt;
        if (this.pendingFx <= 0) {
          const nx = this.mountX + this.facing * 58;
          this.recoil = 1;
          FL.Audio.sfx('shoot');
          this.run.particles.smoke(nx, this.mountY, 3);
        }
      }
      const pl = this.run.player;
      const dx = (pl.cx - this.mountX) * this.facing, dy = pl.cy - this.mountY;
      const sees = !pl.hidden && dx > 0 && dx < 1000 && Math.abs(dy) < 360;
      this.fireT -= dt * (sees ? 1 : 0.25);
      if (this.fireT <= 0) {
        this.fireT = 2.4;
        if (sees) {
          // tier 2+: een tweede kroket kort erna; tier 4: een waaier van drie
          this.fire(0);
          if (this.tier >= 2) this.fire(0.22);
        }
      }
      this.contact();
    }
    fire(delay) {
      const nx = this.mountX + this.facing * 58, ny = this.mountY;
      const run = this.run;
      const f = this.facing;
      const angles = this.tier >= 4 && !delay ? [-0.22, 0, 0.22] : [0];
      for (const a of angles) {
        run.proj.add({
          x: nx, y: ny, vx: Math.cos(a) * f * 300, vy: Math.sin(a) * 300, r: 9, team: 'enemy', dmg: Math.round(12 * this.dmgK), life: 5, pogoable: true, blockable: true,
          cause: 'kroket', kind: 'kroket', dieColor: [C.kroket, C.kroketHi, C.kroketDk], delay: delay || 0,
          draw: (gg, p) => Pix.draw(gg, S.get('kroket'), p.x, p.y, { flip: p.vx < 0, rot: Math.atan2(p.vy, Math.abs(p.vx)) * (p.vx < 0 ? -1 : 1) })
        });
      }
      if (delay) {
        this.pendingFx = delay;
        return;
      }
      this.recoil = 1;
      FL.Audio.sfx('shoot');
      run.particles.smoke(nx, ny, 3);
      run.particles.sparks(nx, ny, 4, ['#ffd23f', '#ff9a2a'], this.facing > 0 ? 0 : Math.PI);
    }
    die() {
      this.dead = true;
      this.wreck = true;
      this.hurtable = false;
      this.pogoable = false;
      const run = this.run;
      FL.Audio.sfx('enemyDie');
      FL.Audio.sfx('break');
      run.shake(6, 0.2);
      debris(run, this.cx, this.cy, this.pieces, 14);
      run.particles.smoke(this.cx, this.cy, 6);
      run.spawnCoins(this.cx, this.cy, this.gold[0], this.gold[1]);
    }
    draw(g) {
      if (this.wreck) {
        Pix.draw(g, S.get('kanonBroken'), this.mountX, this.mountY, { flip: this.facing < 0 });
        return;
      }
      const charge = this.fireT < 0.35;
      const off = -this.facing * this.recoil * 4 + (charge ? (Math.floor(this.fireT * 40) % 2 ? 1 : -1) : 0);
      this.drawSpr(g, S.get('kanon'), this.mountX + off, this.mountY, { flip: this.facing < 0, flash: this.flash > 0 || (charge && Math.floor(this.fireT * 20) % 2 === 0) });
    }
  }

  // ---------- Frikandel-Bewaker: patrouilleert, blokt met een pannendeksel, stoot met een frietvork ----------
  class Guard extends Enemy {
    constructor(run, sp) {
      super(run, sp.x - 14, sp.y - 58, 28, 58, {
        name: 'Frikandel-Bewaker', hp: 48, dmg: 12, cause: 'bewaker', gold: [3, 10],
        pieces: [C.frik, C.frikHi, C.iron, C.ironDk]
      });
      this.state = 'walk';
      this.stateT = 0;
      this.facing = U.chance(0.5) ? 1 : -1;
      this.onGround = false;
      this.throwCd = U.rand(1, 2);
    }
    blocks(h) {
      if (this.state === 'thrust' || h.type === 'pogo') return false;
      const from = U.sign(h.srcX - this.cx) || -this.facing;
      return from === this.facing;
    }
    update(dt) {
      this.t += dt;
      this.stateT += dt;
      this.flash = Math.max(0, this.flash - dt);
      this.stun = Math.max(0, this.stun - dt);
      const pl = this.run.player;
      const room = this.run.room;
      const dx = pl.cx - this.cx, dy = pl.cy - this.cy;
      if (this.stun > 0) {
        this.vx = U.approach(this.vx, 0, 700 * dt);
      } else if (this.state === 'walk') {
        this.vx = this.facing * 55;
        // omdraaien bij muur of afgrond
        const fx = this.facing > 0 ? this.x + this.w + 4 : this.x - 4;
        const footTile = room.get(Math.floor(fx / T), Math.floor((this.y + this.h + 4) / T));
        const wallTile = room.get(Math.floor(fx / T), Math.floor((this.y + this.h - 8) / T));
        if (this.onGround && (footTile === FL.TILE.EMPTY || footTile === FL.TILE.SPIKE || wallTile === FL.TILE.SOLID)) this.facing *= -1;
        // speler in de buurt: draai bij en zet een stoot in
        if (!pl.hidden && Math.abs(dy) < 80 && Math.abs(dx) < 190) {
          this.facing = U.sign(dx) || this.facing;
          if (Math.abs(dx) < 170) { this.state = 'wind'; this.stateT = 0; this.vx = 0; FL.Audio.sfx('guard'); }
        }
        // tier 3+: werpt zijn frietvork als je op afstand blijft
        this.throwCd -= dt;
        if (this.tier >= 3 && this.throwCd <= 0 && !pl.hidden && Math.abs(dy) < 70 && Math.abs(dx) > 200 && Math.abs(dx) < 440) {
          this.facing = U.sign(dx) || this.facing;
          this.state = 'aimThrow';
          this.stateT = 0;
          this.vx = 0;
          FL.Audio.sfx('guard');
        }
      } else if (this.state === 'aimThrow') {
        this.vx = 0;
        if (this.stateT > 0.45) {
          const f = this.facing;
          this.run.proj.add({
            x: this.cx + f * 30, y: this.cy - 8, vx: f * 440, vy: 0, r: 8, team: 'enemy', dmg: Math.round(14 * this.dmgK),
            life: 2.5, pogoable: true, blockable: true, cause: 'bewaker', dieColor: [C.iron, C.wood],
            draw: (gg, p) => Pix.draw(gg, S.get('frietvorkWerp'), p.x, p.y, { flip: p.vx < 0 })
          });
          FL.Audio.sfx('slash');
          this.throwCd = this.tier >= 4 ? 2.2 : 3;
          this.state = 'recover';
          this.stateT = 0;
        }
      } else if (this.state === 'wind') {
        this.vx = 0;
        if (this.stateT > 0.5) { this.state = 'thrust'; this.stateT = 0; FL.Audio.sfx('slash'); }
      } else if (this.state === 'thrust') {
        this.vx = this.facing * (this.stateT < 0.22 ? 380 : 60);
        const box = { x: this.facing > 0 ? this.cx + 6 : this.cx - 78, y: this.cy - 16, w: 72, h: 18 };
        if (!pl.hidden && pl.pogoGrace <= 0 && U.aabb(box, pl.hurtBox())) pl.hurt(18, this.cx, this.cause);
        if (this.stateT > 0.32) { this.state = 'recover'; this.stateT = 0; }
      } else if (this.state === 'recover') {
        this.vx = U.approach(this.vx, 0, 900 * dt);
        if (this.stateT > 0.7) { this.state = 'walk'; this.stateT = 0; }
      }
      this.vy = Math.min(this.vy + 1800 * dt, 900);
      FL.Physics.move(this, dt, room, {});
      keepIn(this);
      if (this.hitWall && this.state === 'walk') this.facing *= -1;
      this.contact();
    }
    onHurt(h) {
      if (this.state !== 'thrust') {
        this.vx = (U.sign(h.kbx) || U.sign(this.cx - h.srcX) || 1) * 160;
        this.stun = 0.18;
      }
      this.run.particles.splat(this.cx, this.cy, [C.frik, C.frikDk], 4);
    }
    draw(g) {
      let name = Math.floor(this.t * 6) % 2 ? 'guardWalk1' : 'guardWalk0';
      let ox = 0;
      if (this.state === 'wind' || this.state === 'aimThrow') { name = 'guardWind'; ox = Math.floor(this.stateT * 30) % 2 ? 1 : -1; }
      else if (this.state === 'thrust') name = 'guardThrust';
      else if (this.state === 'recover' || this.stun > 0) name = 'guardWalk0';
      this.drawSpr(g, S.get(name), this.cx + ox * 2, this.y + this.h + 2, { flip: this.facing < 0, flash: this.flash > 0 });
    }
  }

  // ---------- Knakbert-oefenpop (onverwoestbaar) ----------
  class TrainingDummy extends Entity {
    constructor(run, sp) {
      super(run, sp.x - 16, sp.y - 72, 32, 72);
      this.name = 'Knakbert-Oefenpop';
      this.hurtable = true;
      this.pogoable = true;
      this.sway = 0;
      this.swayV = 0;
      this.stinkT = U.rand(0, 10);
      this.z = -1;
    }
    update(dt) {
      this.swayV += (-this.sway * 90 - this.swayV * 6) * dt;
      this.sway += this.swayV * dt;
      this.flash = Math.max(0, this.flash - dt);
      this.stinkT += dt;
    }
    takeHit(h) {
      this.flash = 0.1;
      this.swayV += (U.sign(h.kbx) || (this.cx > h.srcX ? 1 : -1)) * Math.min(9, 2.5 + h.dmg / 8) * (h.type === 'pogo' ? 0.4 : 1);
      if (U.chance(0.12)) this.run.spawnCoins(this.cx, this.y + 14, 1, Math.round(10 * ((this.run.lvl && this.run.lvl.gold) || 1)));
      return h.dmg;
    }
    draw(g) {
      Pix.draw(g, S.get('dummy'), this.cx, this.y + this.h + 4, { rot: U.clamp(this.sway * 0.12, -0.5, 0.5), flash: this.flash > 0 });
      // stinklijntjes van Knakbert
      g.fillStyle = 'rgba(150,210,100,0.6)';
      for (let k = 0; k < 3; k++) {
        const tt = (this.stinkT * 0.6 + k / 3) % 1;
        const bx = Pix.w(this.cx) - 6 + k * 6, by = Pix.w(this.y) - Math.round(tt * 14);
        for (let j = 0; j < 5; j++) {
          if (tt > 0.85 && j > 2) continue;
          g.fillRect(bx + Math.round(Math.sin((j + tt * 6) * 1.3)), by - j * 2, 1, 2);
        }
      }
    }
  }

  // ======================= BREEKBARE MEUBELS =======================
  const PROPS = {
    table: { w: 52, h: 26, spr: 'table', colors: [C.wood, C.woodHi, '#d8d0c0'], coins: [1, 3], drops: { frikandel: 0.1, sausfles: 0.06 } },
    chair: { w: 18, h: 34, spr: 'chair', colors: [C.wood, C.woodDk, C.red], coins: [0, 2], drops: { frikandel: 0.06 } },
    vase: { w: 20, h: 26, spr: 'vase', colors: ['#4a6aa8', '#2e4a80', C.mayo], coins: [1, 2], drops: { sausfles: 0.1, big: 0.12 } },
    barrel: { w: 24, h: 32, spr: 'barrel', colors: [C.wood, C.woodDk, C.ironDk], coins: [1, 3], drops: { frikandel: 0.08, sausfles: 0.08 } },
    candelabra: { w: 16, h: 56, spr: 'candelabra', colors: [C.gold, C.goldDk, C.candle], coins: [0, 2], drops: {}, light: true },
    crate: { w: 32, h: 34, spr: 'crate', colors: [C.wood, C.woodHi, C.woodDk], coins: [1, 3], drops: { frikandel: 0.08, sausfles: 0.06 } },
    urn: { w: 22, h: 38, spr: 'urn', colors: ['#8a3aa0', '#c9a23a', '#ff6ad8'], coins: [1, 3], drops: { sausfles: 0.1, big: 0.14 } },
    bucket: { w: 24, h: 26, spr: 'bucket', colors: ['#6a6e7c', '#a8acb8', '#e3b22b'], coins: [0, 2], drops: { frikandel: 0.1 } }
  };

  class Breakable extends Entity {
    constructor(run, sp, kind) {
      const def = PROPS[kind];
      super(run, sp.x - def.w / 2, sp.y - def.h, def.w, def.h);
      this.kind = kind;
      this.def = def;
      this.name = kind;
      this.hurtable = true;
      this.pogoable = true;
      this.z = -1;
      this.t = U.rand(0, 5);
    }
    update(dt) { this.t += dt; }
    takeHit(h) {
      if (this.remove) return null;
      const run = this.run;
      this.remove = true;
      this.hurtable = false;
      FL.Audio.sfx('crash');
      debris(run, this.cx, this.cy, this.def.colors, 10, 0.8);
      run.particles.smoke(this.cx, this.cy, 2);
      const [a, b] = this.def.coins;
      const n = U.randInt(a, b);
      if (n > 0) run.spawnCoins(this.cx, this.cy, n, Math.round(10 * ((run.lvl && run.lvl.gold) || 1)));
      const d = this.def.drops;
      if (d.big && U.chance(d.big)) run.spawnCoins(this.cx, this.cy, 1, 50);
      if (d.frikandel && U.chance(d.frikandel)) run.spawnPickup(this.cx, this.cy, 'frikandel');
      else if (d.sausfles && U.chance(d.sausfles)) run.spawnPickup(this.cx, this.cy, 'sausfles');
      if (h.type !== 'pogo') run.hitstop(0.02);
      return null;
    }
    light() {
      if (!this.def.light) return null;
      return { x: this.cx, y: this.y + 10, r: 30, color: '#ff9a3a' };
    }
    draw(g) {
      Pix.draw(g, S.get(this.def.spr), this.cx, this.y + this.h + 2);
      if (this.kind === 'candelabra') {
        const X = Pix.w(this.cx), Y = Pix.w(this.y + this.h + 2) - 31;
        for (const [k, dx] of [[0, -6], [1, -1], [2, 4]]) {
          const fl = S.get(Math.floor(this.t * 7 + k) % 2 ? 'candleFlame1' : 'candleFlame0');
          Pix.drawP(g, fl, X + dx + 1, Y + 4);
        }
      }
    }
  }

  // ======================= KISTEN =======================
  class Chest extends Entity {
    constructor(run, sp) {
      super(run, sp.x - 22, sp.y - 38, 44, 38);
      this.name = 'Kist';
      this.tier = sp.props.tier || 'brons';
      this.opened = false;
      this.prompt = 'Openen';
      this.z = -1;
      // een geheime kist (in een dwergtunnel) gaat alleen open als je er echt bij kunt
      this.secret = !!sp.props.secret;
      this.hurtable = !this.secret;
      this.pogoable = !this.secret;
      this.glowT = 0;
      this.key = sp.key;
      this.scale = (run.room && run.room.enemyScale) || 1;
    }
    get interactBox() { return this.opened ? { x: -9999, y: -9999, w: 0, h: 0 } : { x: this.x - 8, y: this.y - 10, w: this.w + 16, h: this.h + 10 }; }
    update(dt) {
      this.glowT += dt;
      if (this.bpT > 0) this.bpT = Math.max(0, this.bpT - dt);
    }
    interact(run) { this.open(run); }
    takeHit() {
      if (!this.opened) this.open(this.run);
      return null;
    }
    // Architect: deze kist ging in een eerdere run met hetzelfde kasteel al open.
    markEmpty() {
      this.opened = true;
      this.hurtable = false;
      this.pogoable = false;
    }
    open(run) {
      if (this.opened) return;
      this.opened = true;
      this.hurtable = false;
      this.pogoable = false;
      FL.Audio.sfx('chest');
      run.shake(3, 0.15);
      run.particles.burst(this.cx, this.y + 8, { n: 18, angle: [Math.PI * 1.15, Math.PI * 1.85], speed: [120, 300], life: [0.4, 0.8], size: [2, 4], size2: 1, color: ['#ffd23f', '#fff2a0', '#ffffff'], glow: true, gravity: 300 });
      const silver = this.tier === 'zilver';
      const k = 1 + (this.scale - 1) * 0.5;
      // soms zit er een blauwdruk in voor Bernards smidse; dan iets minder goud
      const bp = run.rollBlueprint ? run.rollBlueprint(this) : null;
      if (bp) {
        this.blueprint = bp;
        this.bpT = 2.2;
      }
      const less = bp ? 0.5 : 1;
      run.spawnCoins(this.cx, this.y + 6, Math.max(1, Math.round((silver ? 12 : 8) * k * less)), 10, 1.25);
      run.spawnCoins(this.cx, this.y + 6, Math.round((silver ? 3 : 1) * k * less), 50, 1.25);
      run.onChestOpened(this);
    }
    light() { return this.opened ? null : { x: this.cx, y: this.cy, r: 22, color: '#ffd23f' }; }
    draw(g) {
      const silver = this.tier === 'zilver';
      const name = (silver ? 'chestZilver' : 'chestBrons') + (this.opened ? 'Open' : '');
      Pix.draw(g, S.get(name), this.cx, this.y + this.h + 2);
      if (this.blueprint && this.bpT > 0) {
        // de blauwdruk stijgt op uit de kist
        const k = 1 - this.bpT / 2.2;
        Pix.drawP(g, S.blueprintIcon(this.blueprint.slot, this.blueprint.color), Pix.w(this.cx), Pix.w(this.y) - 6 - Math.round(k * 22),
          { alpha: this.bpT < 0.5 ? this.bpT / 0.5 : 1 });
      }
      if (!this.opened && Math.floor(this.glowT * 2) % 3 === 0) {
        const X = Pix.w(this.cx) + 6, Y = Pix.w(this.y) + 2;
        g.fillStyle = '#fff6c0';
        g.fillRect(X, Y, 1, 1);
        g.fillRect(X - 1, Y + 1, 3, 1);
        g.fillRect(X, Y + 2, 1, 1);
      }
    }
  }

  // ======================= GOUD & PICKUPS =======================
  class Bouncer extends Entity {
    constructor(run, x, y, w, h, power) {
      super(run, x - w / 2, y - h / 2, w, h);
      const pw = power || 1;
      this.vx = U.rand(-160, 160) * pw;
      this.vy = U.rand(-480, -300) * pw;
      this.age = 0;
      this.life = 20;
      this.z = 2;
    }
    physics(dt) {
      this.vy = Math.min(this.vy + 1500 * dt, 900);
      this.vx *= Math.exp(-1.5 * dt);
      const preVy = this.vy, preVx = this.vx;
      FL.Physics.move(this, dt, this.run.room, {});
      keepIn(this);
      if (this.onGround && preVy > 140) {
        this.vy = -preVy * 0.45;
        this.onGround = false;
        if (preVy > 300) FL.Audio.sfx('clink');
      } else if (this.onGround) {
        this.vx *= Math.exp(-8 * dt);
      }
      if (this.hitWall) this.vx = -preVx * 0.5;
    }
    blinkHidden() { return this.age > this.life - 3 && Math.floor(this.age * 10) % 2 === 0; }
  }

  class GoldCoin extends Bouncer {
    constructor(run, x, y, value, power) {
      const big = (value || 10) >= 50;
      super(run, x, y, big ? 16 : 12, big ? 16 : 12, power);
      this.name = 'Frietmunt';
      this.value = value || 10;
      this.big = big;
      this.spin = U.rand(0, 4);
    }
    update(dt) {
      this.age += dt;
      this.spin += dt;
      const pl = this.run.player;
      if (!pl.dead && this.age > 0.35) {
        const dx = pl.cx - this.cx, dy = pl.cy - this.cy, d = Math.hypot(dx, dy) || 1;
        if (d < 90) {
          this.vx += (dx / d) * 2400 * dt;
          this.vy += (dy / d) * 2400 * dt;
        }
        if (U.aabb(this, pl)) {
          this.remove = true;
          this.run.addGold(this.value);
          this.run.particles.sparks(this.cx, this.cy, 4, ['#ffd23f', '#fff3b0']);
          return;
        }
      }
      this.physics(dt);
      if (this.age > this.life) this.remove = true;
    }
    draw(g) {
      if (this.blinkHidden()) return;
      FL.Draw.coin(g, Pix.w(this.cx), Pix.w(this.cy), this.spin, this.big);
    }
  }

  class Pickup extends Bouncer {
    constructor(run, x, y, kind) {
      super(run, x, y, kind === 'frikandel' ? 28 : 16, kind === 'frikandel' ? 12 : 24, 0.8);
      this.kind = kind;
      this.name = kind;
    }
    update(dt) {
      this.age += dt;
      const pl = this.run.player;
      if (!pl.dead && this.age > 0.4 && U.aabb(this, pl)) {
        this.remove = true;
        const run = this.run;
        FL.Audio.sfx('pickup');
        if (this.kind === 'frikandel') {
          const hp = Math.max(10, Math.round(pl.stats.maxHP * 0.15 * (1 + pl.meta.potion)));
          pl.heal(hp, 0);
          run.floatText(pl.cx, pl.y - 8, '+' + hp + ' HP', '#7ae05a');
        } else {
          const mp = Math.max(10, Math.round(pl.stats.maxMP * 0.25 * (1 + pl.meta.potion)));
          pl.heal(0, mp);
          run.floatText(pl.cx, pl.y - 8, '+' + mp + ' MP', '#7ab0ff');
        }
        run.particles.burst(pl.cx, pl.cy, { n: 10, speed: [40, 140], life: [0.3, 0.6], size: [2, 3], color: this.kind === 'frikandel' ? ['#7ae05a', '#ffffff'] : ['#7ab0ff', '#ffffff'], glow: true, gravity: -120 });
        return;
      }
      this.physics(dt);
      if (this.age > this.life) this.remove = true;
    }
    draw(g) {
      if (this.blinkHidden()) return;
      const bob = this.onGround ? Math.round(Math.sin(this.age * 4)) : 0;
      Pix.draw(g, S.get(this.kind), this.cx, this.y + this.h + 2 + bob * 2);
    }
  }

  // ======================= DECOR MET LICHT =======================
  class Torch extends Entity {
    constructor(run, sp) {
      super(run, sp.tx * T + 6, sp.ty * T, 20, 28);
      this.name = 'Fakkel';
      this.t = U.rand(0, 5);
      this.z = -3;
    }
    update(dt) { this.t += dt; }
    light() { return { x: this.cx, y: this.y + 4, r: 52 + (Math.floor(this.t * 9) % 2) * 2, color: '#ff9a3a' }; }
    draw(g) {
      const X = Pix.w(this.cx), Y = Pix.w(this.y) + 8;
      Pix.drawP(g, S.get('torch'), X, Y);
      Pix.drawP(g, S.get('flame' + (Math.floor(this.t * 9) % 3)), X, Y - 4);
      if (Math.random() < 0.05) {
        this.run.particles.add({ x: this.cx + U.rand(-3, 3), y: this.y - 6, vx: U.rand(-10, 10), vy: U.rand(-50, -30), life: U.rand(0.4, 0.8), size: 2, size2: 2, color: '#ffd23f', glow: true });
      }
    }
  }

  class Chandelier extends Entity {
    constructor(run, sp) {
      super(run, sp.tx * T + T / 2 - 44, sp.ty * T, 88, 40);
      this.name = 'Kroonluchter';
      this.t = U.rand(0, 5);
      this.z = -3;
    }
    update(dt) { this.t += dt; }
    light() { return { x: this.cx, y: this.y + 24, r: 70, color: '#ffb04a' }; }
    draw(g) {
      const X = Pix.w(this.cx), Y = Pix.w(this.y);
      // ketting tot het plafond
      g.fillStyle = '#545868';
      for (let y = Y - 3; y > Y - 40; y -= 3) {
        const tile = this.run.room.get(Math.floor((this.cx) / T), Math.floor((y * 2) / T));
        if (tile === FL.TILE.SOLID) break;
        g.fillRect(X, y, 1, 2);
      }
      Pix.drawP(g, S.get('chandelier'), X, Y);
      [-18, -9, 0, 9, 17].forEach((dx, k) => {
        Pix.drawP(g, S.get(Math.floor(this.t * 6 + k * 1.7) % 2 ? 'candleFlame1' : 'candleFlame0'), X + dx, Y + 8);
      });
    }
  }

  // ======================= NPC'S & DAGBOEKEN =======================
  class Diary extends Entity {
    constructor(run, sp) {
      super(run, sp.x - 20, sp.y - 50, 40, 50);
      this.name = 'Dagboek';
      this.entry = sp.props.entry;
      this.prompt = 'Lezen';
      this.z = -2;
      this.t = 0;
      this.read = false;
    }
    update(dt) { this.t += dt; }
    interact(run) {
      const e = FL.Lore.diaries[this.entry];
      if (!e) return;
      this.read = true;
      FL.Audio.sfx('page');
      run.openDialog(e.title, e.lines, { owner: this, color: '#e0c07a' });
    }
    draw(g) {
      Pix.draw(g, S.get('lectern'), this.cx, this.y + this.h + 2);
      if (!this.read && Math.floor(this.t * 2) % 2 === 0) {
        const X = Pix.w(this.cx), Y = Pix.w(this.y) - 6;
        FL.Draw.text(g, '!', X, Y, { color: '#ffd23f', align: 'center' });
      }
    }
  }

  class TakoNPC extends Entity {
    constructor(run, sp) {
      super(run, sp.x - 52, sp.y - 54, 104, 54);
      this.name = 'Tako de Worsthond';
      this.t = 0;
      this.tip = 0;
      this.prompt = 'Praten';
      this.z = -2;
    }
    get interactBox() { return { x: this.x + 20, y: this.y, w: this.w - 40, h: this.h }; }
    update(dt) { this.t += dt; }
    interact(run) {
      FL.Audio.sfx('bark');
      const tips = FL.Lore.takoTips;
      const line = tips[this.tip % tips.length];
      this.tip++;
      run.openDialog('Tako de Worsthond', [line], { owner: this, color: '#c9d98a' });
    }
    draw(g) {
      const bob = Math.floor(this.t * 3) % 2;
      Pix.draw(g, S.get('takoCar'), this.cx, this.y + this.h + 2 - bob * 2);
      if (this.run.dialog && this.run.dialog.owner === this) {
        const gy = this.y - 30 + Math.round(Math.sin(this.t * 2) * 3) * 2;
        Pix.draw(g, S.get('omaRina'), this.cx + 50, gy, { alpha: 0.6 });
      }
    }
  }

  const Ent = {
    Entity, Enemy, Mayoklodder, Bat, Kanon, Guard, TrainingDummy, Breakable, Chest,
    GoldCoin, Pickup, Torch, Chandelier, Diary, TakoNPC, PROPS, debris, keepIn,
    // extra spawn-typen uit andere bestanden (castle-entities.js): type -> (run, sp) => entiteit
    extra: {},
    create(run, sp) {
      switch (sp.type) {
        case 'mayo': return new Mayoklodder(run, sp);
        case 'bat': return new Bat(run, sp);
        case 'kanon': return new Kanon(run, sp);
        case 'guard': return new Guard(run, sp);
        case 'dummy': return new TrainingDummy(run, sp);
        case 'table': case 'chair': case 'vase': case 'barrel': case 'candelabra':
        case 'crate': case 'urn': case 'bucket':
          return new Breakable(run, sp, sp.type);
        case 'chest': return new Chest(run, sp);
        case 'torch': return new Torch(run, sp);
        case 'chandelier': return new Chandelier(run, sp);
        case 'diary': return new Diary(run, sp);
        case 'tako': return new TakoNPC(run, sp);
        default:
          if (Ent.extra[sp.type]) return Ent.extra[sp.type](run, sp);
          console.warn('[Ent] Onbekend spawn-type:', sp.type);
          return null;
      }
    }
  };

  FL.Ent = Ent;
})(window.FL = window.FL || {});
