// Frietchinees Legacy — game/talents.js
// Klasse-talenten (Rogue Legacy 1-mechanieken, Frietchinees-stijl). Elke klasse heeft een talent op
// de TALENT-toets (I / V, gamepad Y). De geüpgradede variant (via het landhuis) is overal iets sterker.
//   Frituurridder   Pannendeksel-Schild   vasthouden: blokkeert schade + projectielen van voren, kost MP
//   Sausmagiër      Sausrek-Wissel        wisselt tussen de spreuken in je sausrek; MP terug per kill
//   Kroketkrijger   LEKKEL!!-Kreet        schokgolf die vijanden wegblaast en projectielen wist
//   Mayoschurk      Mayomist              onzichtbaar + onaantastbaar, kost MP per seconde
//   Wok-Shinobi     Wokflits              teleport-dash door de lucht (stopt bij muren)
//   Bamibrok-Delver Frituurlamp           licht in donkere zones; kisten zichtbaar op de kaart
//   Saussteler      Dubbele Dosis         vergrote, dubbel zo sterke spreuk voor dubbele MP
//   Vlekgeest       Afwasmiddel-Ruil      zet Max HP om in Max MP (groeit zelf per kill)
//   Sambaldraak     Peking Deluxe Vuur    vasthouden: vuurstroom uit de bek (vliegt altijd)
//   Corgi-Verrader  Cheddar-Golf          golf van gesmolten cheddar; slagen raken dubbel
(function (FL) {
  'use strict';
  const U = FL.U;
  const I = FL.Input;
  const Pix = FL.Pix;

  class Talent {
    constructor(pl) {
      this.pl = pl;
      this.run = pl.run;
      this.cls = FL.ClassDefs[pl.heir.classId];
      this.up = !!pl.heir.upgraded;
      this.cd = 0;
      this.invisible = false;
      this.t = 0;
    }
    get id() { return this.cls.talent; }
    get name() { return this.cls.talentName; }
    // voor de HUD: tekst onder het icoon en of het talent nu "aan" staat
    costText() { return ''; }
    active() { return false; }
    ready() { return this.cd <= 0; }
    update(dt) {
      this.t += dt;
      this.cd = Math.max(0, this.cd - dt);
      const pl = this.pl;
      if (I.pressed('talent') && pl.hurtLockT <= 0) this.use();
      this.tick(dt);
    }
    use() {}
    tick() {}
    blocksAttack() { return false; }
    blocksCast() { return false; }
    moveMult() { return 1; }
    onHurt() { return false; }
    onKill() {}
    onDeath() {}
    drawBack() {}
    drawFront() {}
    noMana() {
      FL.Audio.sfx('nomana');
      this.run.floatText(this.pl.cx, this.pl.y - 12, 'Te weinig saus!', '#7fb4ff');
    }
    pay(cost) {
      if (this.pl.mp < cost) { this.noMana(); return false; }
      this.pl.mp -= cost;
      return true;
    }
  }

  // ---------- Frituurridder / Sauspaladijn ----------
  class Dekselschild extends Talent {
    constructor(pl) {
      super(pl);
      this.raised = false;
      this.guardT = 0;
      this.drain = this.up ? 1.5 : 3;
      this.blockMult = this.up ? 0.35 : 0.6;
    }
    costText() { return this.up ? '1.5/s' : '3/s'; }
    active() { return this.raised; }
    tick(dt) {
      const pl = this.pl;
      this.guardT = Math.max(0, this.guardT - dt);
      const want = I.held('talent') && !pl.dashing && pl.hurtLockT <= 0 && pl.mp > 0.5;
      if (want && !this.raised) FL.Audio.sfx('shieldUp');
      this.raised = want;
      if (this.raised) pl.mp = Math.max(0, pl.mp - this.drain * dt);
    }
    blocksAttack() { return this.raised; }
    blocksCast() { return this.raised; }
    moveMult() { return this.raised ? 0.45 : 1; }
    // Blokkeert een klap van voren (geen omgevingsschade zoals frietvorken).
    onHurt(dmg, srcX, o) {
      if (!this.raised || (o && o.up)) return false;
      const pl = this.pl, run = this.run;
      const from = U.sign(srcX - pl.cx);
      if (from !== 0 && from !== pl.facing) return false;
      if (this.guardT > 0) { this.bounce(o); return true; }
      const cost = Math.max(4, Math.round(dmg * this.blockMult));
      if (pl.mp < cost) {
        this.raised = false;
        FL.Audio.sfx('nomana');
        run.floatText(pl.cx, pl.y - 12, 'Deksel bezwijkt!', '#7fb4ff');
        return false;
      }
      pl.mp -= cost;
      this.guardT = 0.3;
      this.bounce(o);
      FL.Audio.sfx('shieldBlock');
      const sx = pl.cx + pl.facing * 18 * pl.scale;
      run.particles.sparks(sx, pl.cy - 4, 10, ['#ffffff', '#cfd3e0', '#ffd23f'], pl.facing > 0 ? 0 : Math.PI);
      run.floatText(sx, pl.y - 6, 'BONK!', '#cfd3e0');
      run.shake(3, 0.1);
      run.hitstop(0.04);
      pl.vx = -pl.facing * 180;
      // vijanden die tegen het deksel lopen worden teruggeduwd
      for (const e of run.hittables()) {
        if (!(e instanceof FL.Ent.Enemy)) continue;
        const dx = e.cx - pl.cx;
        if (U.sign(dx) === pl.facing && Math.abs(dx) < 110 * pl.scale && Math.abs(e.cy - pl.cy) < 80) {
          e.vx = pl.facing * 320;
          if (e.stun !== undefined) e.stun = Math.max(e.stun, 0.3);
        }
      }
      return true;
    }
    // Wat tegen het deksel botst, kaatst terug (ook portretten en spoken die anders dwars door je heen gaan).
    bounce(o) {
      const s = o && o.src;
      if (s && !s.dead && s.onShieldBounce) s.onShieldBounce(this.pl);
    }
    drawFront(g) {
      if (!this.raised) return;
      const pl = this.pl;
      const spr = FL.Sprites.get(this.up ? 'lidGold' : 'lid');
      const bob = Math.floor(this.t * 6) % 2;
      Pix.draw(g, spr, pl.cx + pl.facing * 17 * pl.scale, pl.cy - 2 + bob, {
        flip: pl.facing < 0, sx: pl.scale !== 1 ? pl.scale : 0, sy: pl.scale !== 1 ? pl.scale : 0, flash: this.guardT > 0.2
      });
    }
  }

  // ---------- Sausmagiër / Aartssausmagiër ----------
  class Spreukwissel extends Talent {
    costText() { return (this.pl.spellPool.indexOf(this.pl.spellId) + 1) + '/' + this.pl.spellPool.length; }
    use() {
      const pl = this.pl;
      const pool = pl.spellPool;
      if (pool.length < 2) return;
      pl.spellId = pool[(pool.indexOf(pl.spellId) + 1) % pool.length];
      const def = FL.SpellDefs[pl.spellId];
      FL.Audio.sfx('menuSelect');
      this.run.floatText(pl.cx, pl.y - 14, def.name, def.color === '#fbf3d0' ? '#ffd23f' : def.color);
      this.run.particles.burst(pl.cx, pl.y + 10, { n: 10, speed: [40, 140], life: [0.2, 0.45], size: [2, 3], color: [def.color, '#c9a0ff'], glow: true });
    }
  }

  // ---------- Kroketkrijger / Kroketkoning(in) ----------
  class Lekkelkreet extends Talent {
    constructor(pl) {
      super(pl);
      this.cost = this.up ? 15 : 20;
      this.radius = this.up ? 330 : 260;
      this.wave = null;
    }
    costText() { return String(this.cost); }
    active() { return !!this.wave; }
    use() {
      if (!this.ready()) return;
      if (!this.pay(this.cost)) return;
      const pl = this.pl, run = this.run;
      this.cd = 0.6;
      this.wave = { t: 0, x: pl.cx, y: pl.cy };
      FL.Audio.sfx('shout');
      run.shake(9, 0.35);
      run.hitstop(0.05);
      run.floatText(pl.cx, pl.y - 16, 'LEKKEL!!', '#ffd23f');
      run.particles.ring(pl.cx, pl.cy, '#ffd23f', 10, this.radius * 0.6, 0.25);
      run.particles.ring(pl.cx, pl.cy, '#fff6c0', 20, this.radius, 0.35);
      for (const e of run.hittables()) {
        const box = e.hitbox ? e.hitbox() : e;
        const ex = box.x + box.w / 2, ey = box.y + box.h / 2;
        const d = Math.hypot(ex - pl.cx, ey - pl.cy);
        if (d > this.radius) continue;
        if (e instanceof FL.Ent.Hallucination) { e.vanish(true); continue; }
        if (!(e instanceof FL.Ent.Enemy)) continue;
        const dir = U.sign(ex - pl.cx) || pl.facing;
        e.vx = dir * 720 * (1 - d / this.radius * 0.5);
        if (e.vy !== undefined) e.vy = Math.min(e.vy, -260);
        if (e.onGround !== undefined) e.onGround = false;
        if (e.stun !== undefined) e.stun = Math.max(e.stun, 0.8);
        e.flash = 0.1;
      }
      for (const q of run.proj.list) {
        if (q.team !== 'enemy' || q.dead) continue;
        if (Math.hypot(q.x - pl.cx, q.y - pl.cy) <= this.radius) {
          run.proj.kill(q);
          run.particles.sparks(q.x, q.y, 6, ['#ffd23f', '#ffffff']);
        }
      }
    }
    tick(dt) {
      if (this.wave) {
        this.wave.t += dt;
        if (this.wave.t > 0.35) this.wave = null;
      }
    }
    drawFront(g) {
      if (!this.wave) return;
      const k = this.wave.t / 0.35;
      const R = Pix.w(this.radius * U.easeOutCubic(k));
      const X = Pix.w(this.wave.x), Y = Pix.w(this.wave.y);
      g.fillStyle = k < 0.5 ? '#fff6c0' : '#ffd23f';
      const n = Math.max(24, Math.round(R * 1.6));
      for (let i = 0; i < n; i++) {
        if (k > 0.6 && Pix.bayer(i, 3) < (k - 0.6) / 0.4) continue;
        const a = (i / n) * U.TAU;
        g.fillRect(Math.round(X + Math.cos(a) * R) - 1, Math.round(Y + Math.sin(a) * R) - 1, 2, 2);
      }
    }
  }

  // ---------- Mayoschurk / Mayo-Sluipmoordenaar ----------
  class Mayomist extends Talent {
    constructor(pl) {
      super(pl);
      this.drain = this.up ? 7 : 10;
      this.ambushT = 0;
    }
    costText() { return '5+' + this.drain + '/s'; }
    active() { return this.invisible; }
    use() {
      if (this.invisible) { this.exit(); return; }
      if (!this.ready()) return;
      if (!this.pay(5)) return;
      this.invisible = true;
      this.cd = 0.25;
      FL.Audio.sfx('mistOn');
      this.puff(18);
    }
    exit() {
      if (!this.invisible) return;
      this.invisible = false;
      this.cd = 0.25;
      // de Mayo-Sluipmoordenaar slaat vanuit de mist altijd kritiek toe
      if (this.up) this.ambushT = 0.8;
      FL.Audio.sfx('mistOff');
      this.puff(10);
    }
    puff(n) {
      const pl = this.pl;
      this.run.particles.burst(pl.cx, pl.cy, { n, speed: [30, 140], life: [0.4, 0.9], size: [4, 7], size2: 12, color: [FL.Sprites.C.mayo, FL.Sprites.C.mayoHi, FL.Sprites.C.mayoDk], alpha: 0.8, drag: 1.5 });
    }
    tick(dt) {
      const pl = this.pl;
      this.ambushT = Math.max(0, this.ambushT - dt);
      if (!this.invisible) return;
      pl.mp -= this.drain * dt;
      if (pl.mp <= 0) { pl.mp = 0; this.exit(); return; }
      if (Math.random() < dt * 14) {
        this.run.particles.add({ x: pl.cx + U.rand(-14, 14), y: pl.y + U.rand(0, pl.h), vx: U.rand(-20, 20), vy: U.rand(-40, -10),
          life: U.rand(0.5, 0.9), size: U.rand(3, 5), size2: 9, color: U.choose([FL.Sprites.C.mayo, FL.Sprites.C.mayoHi]), alpha: 0.6, drag: 1 });
      }
    }
    blocksCast() { return this.invisible; }
    forceCrit() { return this.ambushT > 0; }
    onDeath() { this.invisible = false; }
  }

  // ---------- Wok-Shinobi / Grootmeester van de Wok ----------
  class Wokflits extends Talent {
    constructor(pl) {
      super(pl);
      this.cost = this.up ? 6 : 10;
      this.dist = this.up ? 360 : 300;
      this.trail = [];
    }
    costText() { return String(this.cost); }
    use() {
      if (!this.ready()) return;
      const pl = this.pl, run = this.run, room = run.room;
      let dx = I.axisX(), dy = (I.held('down') ? 1 : 0) - (I.held('up') ? 1 : 0);
      if (!dx && !dy) dx = pl.facing;
      const len = Math.hypot(dx, dy);
      dx /= len; dy /= len;
      if (!this.pay(this.cost)) return;
      this.cd = 0.3;
      const free = (x, y) => {
        const T = room.T;
        const x0 = Math.floor(x / T), x1 = Math.floor((x + pl.w - 0.01) / T);
        const y0 = Math.floor(y / T), y1 = Math.floor((y + pl.h - 0.01) / T);
        for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (room.get(tx, ty) === FL.TILE.SOLID) return false;
        return x > 4 && x + pl.w < room.pw - 4 && y > 4 && y + pl.h < room.ph - 4;
      };
      const sx = pl.x, sy = pl.y;
      let bx = sx, by = sy;
      for (let s = 8; s <= this.dist; s += 8) {
        const nx = sx + dx * s, ny = sy + dy * s;
        if (!free(nx, ny)) break;
        bx = nx; by = ny;
      }
      // nagloei-silhouetten langs de route
      this.trail = [];
      for (let i = 0; i <= 4; i++) this.trail.push({ x: U.lerp(sx, bx, i / 4) + pl.w / 2, y: U.lerp(sy, by, i / 4) + pl.h, t: 0.25 + i * 0.03 });
      run.particles.smoke(pl.cx, pl.cy, 6, '#c0c8d0');
      // de Grootmeester snijdt alles wat hij passeert
      if (this.up) {
        const path = { x: Math.min(sx, bx), y: Math.min(sy, by), w: Math.abs(bx - sx) + pl.w, h: Math.abs(by - sy) + pl.h };
        for (const e of run.hittables()) {
          if (!U.aabb(path, e.hitbox ? e.hitbox() : e)) continue;
          const roll = FL.Stats.rollMelee(pl.stats);
          run.damageEntity(e, { dmg: Math.round(roll.dmg * 0.6), crit: false, kbx: dx * 200, kby: -80, srcX: pl.cx, type: 'melee' });
        }
      }
      pl.x = bx;
      pl.y = by;
      pl.vx = dx * 200;
      pl.vy = dy < 0 ? -200 : 0;
      pl.jumping = false;
      pl.iframes = Math.max(pl.iframes, 0.18);
      pl.noBlinkT = 0.18;
      FL.Audio.sfx('wokflits');
      run.particles.burst(pl.cx, pl.cy, { n: 12, speed: [60, 200], life: [0.2, 0.4], size: [2, 4], size2: 1, color: ['#ffd23f', '#fff6c0', '#ff9a2a'], glow: true });
    }
    tick(dt) {
      for (const tr of this.trail) tr.t -= dt;
      this.trail = this.trail.filter((tr) => tr.t > 0);
    }
    drawBack(g) {
      if (!this.trail.length) return;
      const pl = this.pl;
      const frames = FL.Sprites.hero(pl.palette);
      const spr = frames.dash[0];
      for (const tr of this.trail) {
        Pix.draw(g, spr, tr.x, tr.y, { flip: pl.facing < 0, white: true, alpha: Math.min(0.6, tr.t * 2.4), sx: pl.scale !== 1 ? pl.scale : 0, sy: pl.scale !== 1 ? pl.scale : 0 });
      }
    }
  }

  // ---------- Bamibrok-Delver / Bamibrok-Speleoloog ----------
  class Frituurlamp extends Talent {
    constructor(pl) {
      super(pl);
      this.on = true;
      this.radius = this.up ? 300 : 240;
    }
    costText() { return this.on ? 'aan' : 'uit'; }
    active() { return this.on; }
    use() {
      this.on = !this.on;
      FL.Audio.sfx('lamp');
    }
    lightR() { return this.on ? Pix.w(this.radius) : 0; }
    drawFront(g) {
      const pl = this.pl;
      // de lamp zit op de helm; de bundel schijnt in kijkrichting
      const hx = pl.cx + pl.facing * 3 * pl.scale, hy = pl.y + 4 * pl.scale;
      Pix.draw(g, FL.Sprites.get('headLamp'), hx, hy, { flip: pl.facing < 0 });
      if (!this.on || Pix.flat) return;
      g.save();
      g.globalCompositeOperation = 'lighter';
      Pix.draw(g, Pix.light(16, '#ffd86a'), hx + pl.facing * 30, hy + 6);
      g.restore();
    }
  }

  // ---------- Saussteler / Sauszwaard ----------
  class Dubbeledosis extends Talent {
    costText() { return '2x'; }
    use() {
      const pl = this.pl;
      if (pl.castCdT > 0 || this.blocked()) return;
      pl.castSpell({ costMult: 2, powerMult: this.up ? 2.3 : 2, sizeMult: 1.6 });
    }
    blocked() { return false; }
  }

  // ---------- Vlekgeest / Vlekkoning(in) ----------
  class Afwasmiddelruil extends Talent {
    costText() { return 'HP>MP'; }
    use() {
      if (!this.ready()) return;
      const pl = this.pl, run = this.run, s = pl.stats;
      const amount = Math.floor(s.maxHP * 0.5);
      if (s.maxHP - amount < 10 || amount < 2) {
        FL.Audio.sfx('nomana');
        run.floatText(pl.cx, pl.y - 12, 'Te weinig levenssap!', '#9fe0c0');
        return;
      }
      this.cd = 1;
      s.maxHP -= amount;
      s.maxMP += this.up ? Math.round(amount * 1.25) : amount;
      pl.hp = Math.min(pl.hp, s.maxHP);
      pl.hpGhost = Math.min(pl.hpGhost, s.maxHP);
      pl.mp = Math.min(s.maxMP, pl.mp + amount);
      FL.Audio.sfx('convert');
      run.floatText(pl.cx, pl.y - 18, '-' + amount + ' Max HP', '#ff6a6a');
      run.floatText(pl.cx, pl.y - 4, '+' + (this.up ? Math.round(amount * 1.25) : amount) + ' Max MP', '#7fb4ff');
      run.particles.burst(pl.cx, pl.cy, { n: 18, speed: [40, 180], life: [0.3, 0.7], size: [2, 4], size2: 1, color: ['#3ab0a0', '#7ae0d0', '#9fd0ff'], glow: true, gravity: -150 });
    }
    // Permanente groei per kill (tot 200% van het basis-HP).
    onKill() {
      const pl = this.pl, s = pl.stats;
      const cap = Math.round(pl.baseHPCap);
      const gain = Math.min(s.hpPerKill, cap - s.maxHP);
      if (gain <= 0) return;
      s.maxHP += gain;
      pl.hp = Math.min(s.maxHP, pl.hp + gain);
      pl.lichGrown += gain;
      FL.Audio.sfx('lichGrow');
      this.run.floatText(pl.cx, pl.y - 10, '+' + gain + ' Max HP', '#9fe0c0');
    }
  }

  // ---------- Sambaldraak ----------
  class Sambalvuur extends Talent {
    constructor(pl) {
      super(pl);
      this.breathing = false;
      this.spawnT = 0;
      this.sndT = 0;
    }
    costText() { return '14/s'; }
    active() { return this.breathing; }
    tick(dt) {
      const pl = this.pl, run = this.run;
      this.breathing = I.held('talent') && pl.mp > 0.5 && pl.hurtLockT <= 0 && !pl.dashing;
      if (!this.breathing) return;
      pl.mp = Math.max(0, pl.mp - 14 * dt);
      this.spawnT -= dt;
      this.sndT -= dt;
      if (this.sndT <= 0) { FL.Audio.sfx('flame'); this.sndT = 0.11; }
      if (this.spawnT > 0) return;
      this.spawnT = 0.05;
      const f = pl.facing;
      const a = U.rand(-0.18, 0.18) + ((I.held('down') ? 0.35 : 0) - (I.held('up') ? 0.35 : 0));
      run.proj.add({
        x: pl.cx + f * 24 * pl.scale, y: pl.y + 14 * pl.scale, vx: Math.cos(a) * 560 * f, vy: Math.sin(a) * 560,
        r: 14, team: 'player', dmg: Math.max(1, Math.round(pl.stats.int * 0.35)), life: 0.3, pierce: true, hitInterval: 0.22,
        knock: 60, kind: 'flame', ignoreWalls: false, silentExpire: true,
        draw(g, p) {
          // vlammentong: ronde pixelbol die groeit en afkoelt (wit-geel kern -> oranje -> rood -> rook)
          const k = p.age / p.life;
          const r = Math.max(2, Math.round(Pix.w(p.r) * (0.35 + k * 0.75)));
          const X = Pix.w(p.x), Y = Pix.w(p.y) - Math.round(k * 3);
          const blob = (rr, col) => {
            g.fillStyle = col;
            for (let dy = -rr; dy <= rr; dy++) {
              const hw = Math.round(Math.sqrt(rr * rr - dy * dy + rr * 0.6));
              g.fillRect(X - hw, Y + dy, hw * 2, 1);
            }
          };
          if (k > 0.75) { blob(r, '#5a4a52'); return; }
          blob(r + 1, Pix.OUT);
          blob(r, k < 0.45 ? '#ff8a1e' : '#d8481a');
          if (k < 0.6) blob(Math.max(1, r - 2), k < 0.25 ? '#fff6c0' : '#ffd23f');
        },
        dieColor: ['#d8481a', '#ffb23a']
      });
    }
    blocksAttack() { return this.breathing; }
  }

  // ---------- Corgi-Verrader ----------
  class Cheddargolf extends Talent {
    costText() { return '15'; }
    use() {
      if (!this.ready()) return;
      if (!this.pay(15)) return;
      const pl = this.pl, run = this.run;
      this.cd = 0.4;
      FL.Audio.sfx('cheddar');
      FL.Audio.sfx('corgi');
      const f = pl.facing;
      const roll = FL.Stats.rollMelee(pl.stats);
      for (const dir of [f, -f]) {
        run.proj.add({
          x: pl.cx + dir * 20, y: pl.y + pl.h - 30 * pl.scale, vx: dir * (dir === f ? 640 : 420), vy: 0, r: 26 * pl.scale, team: 'player',
          dmg: Math.round(roll.dmg * (dir === f ? 1.2 : 0.7)), life: dir === f ? 1.0 : 0.55, pierce: true, hitInterval: 0.5, knock: 260,
          kind: 'cheddar', silentExpire: true, trail: ['#e3a72f', '#ffd23f'], trailRate: 0.8, dieColor: ['#e3a72f', '#ffd23f'],
          draw(g, p) { Pix.draw(g, FL.Sprites.get('cheddarWave'), p.x, p.y, { flip: p.vx < 0, alpha: Math.min(1, (p.life - p.age) * 5) }); }
        });
      }
      run.shake(4, 0.12);
    }
  }

  const TALENTS = {
    dekselschild: Dekselschild, spreukwissel: Spreukwissel, lekkelkreet: Lekkelkreet, mayomist: Mayomist,
    wokflits: Wokflits, frituurlamp: Frituurlamp, dubbeledosis: Dubbeledosis, afwasmiddelruil: Afwasmiddelruil,
    sambalvuur: Sambalvuur, cheddargolf: Cheddargolf
  };

  // Korte uitleg per talent (voor de stamboom en het hulpscherm).
  const INFO = {
    dekselschild: 'Houd vast: het deksel blokkeert klappen en projectielen van voren (MP).',
    spreukwissel: 'Wissel tussen de spreuken in je sausrek. Elke kill geeft MP terug.',
    lekkelkreet: 'Een LEKKEL!!-brul blaast vijanden weg en wist alle projectielen.',
    mayomist: 'Verdwijn in mayomist: onzichtbaar en onaantastbaar. Kost MP per sec.',
    wokflits: 'Teleporteer in een flits (met richting), tot aan de eerste muur.',
    frituurlamp: 'Lamp aan/uit: licht in donkere zones. Alle kisten staan op je kaart.',
    dubbeledosis: 'Grote spreuk, dubbele kracht, dubbele MP. Klappen geven MP terug.',
    afwasmiddelruil: 'Kills geven blijvend Max HP (tot 200%). Zet de helft Max HP om in MP.',
    sambalvuur: 'Je vliegt altijd. Houd vast voor een vuurstroom; SPREUK spuugt sambal.',
    cheddargolf: 'Slagen raken dubbel. Stuur een golf van gesmolten cheddar weg.'
  };

  FL.Talents = {
    INFO,
    create(pl) {
      const id = FL.ClassDefs[pl.heir.classId].talent;
      const C = TALENTS[id] || Talent;
      return new C(pl);
    }
  };
})(window.FL = window.FL || {});
