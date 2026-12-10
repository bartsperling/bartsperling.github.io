// Frietchinees Legacy — game/projectiles.js
// Gedeeld projectielsysteem voor speler- en vijandprojectielen: muren, pierce, multi-hit,
// blokkeren (Sambalcirkel), pogo-baar, en bevriezing tijdens Koud Frituurvet.
(function (FL) {
  'use strict';
  const U = FL.U;
  const OUT = '#111118';

  const DEFAULTS = {
    x: 0, y: 0, vx: 0, vy: 0, r: 8, team: 'player', dmg: 10, life: 1, age: 0,
    gravity: 0, ignoreWalls: false, pierce: false, hitInterval: 0, knock: 140, rot: 0, vr: 0,
    pogoable: false, blockable: false, blocker: false, delay: 0, cause: 'generic',
    trail: null, trailRate: 0.5, dieColor: ['#ffffff'], kind: 'generic', persistent: false
  };

  class ProjectileSystem {
    constructor(run) {
      this.run = run;
      this.list = [];
    }

    add(o) {
      const p = Object.assign({}, DEFAULTS, o);
      // samen spelen: van wie is dit projectiel? (voor terugkerende spreuken en wie de kill krijgt)
      if (p.team === 'player' && !p.owner) p.owner = this.run.player;
      p.hits = new Map();
      p.dead = false;
      this.list.push(p);
      return p;
    }

    kill(p, burst) {
      if (p.dead) return;
      p.dead = true;
      if (burst !== false) this.run.particles.splat(p.x, p.y, p.dieColor, 7);
      if (p.onDeath) p.onDeath(p, this.run);
    }

    update(dt) {
      const run = this.run;
      const room = run.room;
      const frozen = run.timeStop > 0;
      const p1 = run.player;
      const multi = !!run.multi;
      for (const p of this.list) {
        if (p.dead) continue;
        if (p.team === 'enemy' && frozen) continue;
        // samen spelen: eigen projectielen horen bij hun werper, vijandelijke kijken naar wie het dichtst bij is
        if (multi) run.player = p.team === 'player' ? (p.owner && !p.owner.dead ? p.owner : p1) : run.targetFor({ x: p.x, y: p.y });
        if (p.delay > 0) {
          p.delay -= dt;
          continue;
        }
        p.age += dt;
        if (p.life != null && p.age >= p.life) {
          this.kill(p, !p.silentExpire);
          continue;
        }
        if (p.update) p.update(p, dt, run);
        else {
          p.vy += p.gravity * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }
        p.rot += p.vr * dt;

        if (p.trail && Math.random() < p.trailRate) {
          run.particles.add({
            x: p.x + U.rand(-p.r * 0.4, p.r * 0.4), y: p.y + U.rand(-p.r * 0.4, p.r * 0.4),
            vx: U.rand(-20, 20), vy: U.rand(-20, 20), life: U.rand(0.15, 0.35),
            size: p.r * 0.35, size2: 0.5, color: Array.isArray(p.trail) ? U.choose(p.trail) : p.trail, glow: true
          });
        }

        if (!p.ignoreWalls && room.solidAtPixel(p.x, p.y)) {
          this.kill(p);
          FL.Audio.sfx('splat');
          continue;
        }
        if (p.x < -300 || p.x > room.pw + 300 || p.y > room.ph + 300 || p.y < -600) {
          p.dead = true;
          continue;
        }

        if (p.team === 'player') {
          for (const t of run.hittables()) {
            const box = t.hitbox ? t.hitbox() : t;
            if (!U.circleRect(p.x, p.y, p.r, box)) continue;
            const last = p.hits.get(t);
            if (last !== undefined && (p.hitInterval <= 0 || p.age - last < p.hitInterval)) continue;
            p.hits.set(t, p.age);
            const dir = U.sign(p.vx) || U.sign(t.cx - p.x) || 1;
            run.damageEntity(t, { dmg: p.dmg, crit: false, kbx: dir * p.knock, kby: -90, srcX: p.x, type: 'spell' });
            if (p.onHit) p.onHit(p, t, run);
            if (!p.pierce) {
              this.kill(p);
              break;
            }
          }
          if (p.blocker && !p.dead) {
            for (const q of this.list) {
              if (q.dead || q.team !== 'enemy' || !q.blockable || q.delay > 0) continue;
              if (U.circleCircle(p.x, p.y, p.r, q.x, q.y, q.r)) {
                this.kill(q);
                run.particles.sparks(q.x, q.y, 8, ['#ff6a3a', '#ffd23f']);
                FL.Audio.sfx('block');
              }
            }
          }
        } else if (p.team === 'enemy') {
          for (const pl of (multi ? run.players : [run.player])) {
          if (p.dead || p.team !== 'enemy') break;
          if (!pl.hidden && U.circleRect(p.x, p.y, p.r, pl.hurtBox())) {
            const hurt = pl.hurt(p.dmg, p.x, p.cause);
            if (hurt === 'blocked' && !p.persistent && !p.update && !p.noReflect) {
              // afgekaatst door het pannendeksel: vliegt terug als projectiel van de speler
              p.team = 'player';
              p.vx = -p.vx * 1.15;
              p.vy = -Math.abs(p.vy) * 0.6 - (p.gravity ? 180 : 0);
              p.hits = new Map();
              if (p.life != null) p.life = Math.max(p.life, p.age + 1.4);
              p.pogoable = false;
              run.particles.sparks(p.x, p.y, 6, ['#ffffff', '#cfd3e0', '#ffd23f']);
            } else if (hurt && !p.persistent) this.kill(p);
          }
          }
        }
      }
      if (multi) run.player = p1;
      this.list = this.list.filter((p) => !p.dead);
    }

    draw(g) {
      for (const p of this.list) {
        if (p.delay > 0 || p.dead) continue;
        if (p.draw) p.draw(g, p, this.run);
        else {
          const X = FL.Pix.w(p.x), Y = FL.Pix.w(p.y), r = Math.max(1, FL.Pix.w(p.r));
          g.fillStyle = OUT;
          g.fillRect(X - r - 1, Y - r, r * 2 + 2, r * 2);
          g.fillRect(X - r, Y - r - 1, r * 2, r * 2 + 2);
          g.fillStyle = '#ffffff';
          g.fillRect(X - r, Y - r, r * 2, r * 2);
        }
      }
    }

    debugDraw(g) {
      const w = FL.Pix.w;
      g.strokeStyle = '#00ffff';
      g.lineWidth = 1;
      for (const p of this.list) {
        g.beginPath();
        g.arc(w(p.x), w(p.y), Math.max(1, w(p.r)), 0, U.TAU);
        g.stroke();
      }
    }
  }

  FL.ProjectileSystem = ProjectileSystem;
})(window.FL = window.FL || {});
