// Frietchinees Legacy — game/spells.js
// Gedrag + visuals van alle 8 spreuken. Elke spreuk is een functie die projectielen of
// effecten in de run plaatst. Schade schaalt met je hoogste van Kracht en Int (v1.2), zodat spreuken
// (toets L / C) ook meegroeien als je vooral in aanvalskracht investeert.
(function (FL) {
  'use strict';
  const U = FL.U;
  const Spells = {};

  function spellDamage(ctx) {
    const st = ctx.player.stats;
    return Math.max(1, Math.round(Math.max(st.int, st.str) * ctx.power * U.rand(0.92, 1.08)));
  }

  // ---------- visuals (pixel art) ----------
  const Pix = FL.Pix;
  const SP = (n) => FL.Sprites.proj(n);
  const CAPS = { '#c9302c': 'capR', '#2c6fc9': 'capB', '#e3b22b': 'capY', '#3aa04a': 'capG' };
  function glow(g, p, r, col) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    Pix.draw(g, Pix.light(r, col), p.x, p.y);
    g.restore();
  }
  const DRAW = {
    fry(g, p) { Pix.draw(g, SP('fry'), p.x, p.y, { rot: Math.atan2(p.vy, p.vx) }); },
    bami(g, p) { Pix.draw(g, SP(Math.floor(p.age * 12) % 2 ? 'bami1' : 'bami0'), p.x, p.y, { rot: p.rot }); },
    sambal(g, p) {
      glow(g, p, 14, '#ff5a2a');
      Pix.draw(g, SP('sambal'), p.x, p.y);
    },
    bitterbal(g, p) { Pix.draw(g, SP('bitterbal'), p.x, p.y, { rot: p.rot }); },
    zaag(g, p) {
      glow(g, p, 22, '#ffb04a');
      Pix.draw(g, SP('zaag'), p.x, p.y, { rot: p.rot });
    },
    cap(g, p) { Pix.draw(g, SP(CAPS[p.capColor] || 'capR'), p.x, p.y, { rot: p.rot }); },
    mayo(g, p) { Pix.draw(g, SP(p.enemy ? 'mayoEnemy' : 'mayo'), p.x, p.y, { rot: Math.atan2(p.vy, p.vx || 0.0001) }); },
    ice(g, p) { Pix.draw(g, SP('ice'), p.x, p.y, { rot: p.rot }); }
  };
  Spells.DRAW = DRAW;

  // ---------- gedrag ----------
  const BEHAVIOR = {
    frietwerpmes(ctx) {
      const { run, player } = ctx;
      const f = player.facing;
      run.proj.add({
        x: player.cx + f * 18, y: player.y + 22 * player.scale, vx: f * 1100, vy: 0, r: 8 * ctx.size,
        team: 'player', dmg: spellDamage(ctx), life: 0.9, knock: 120, kind: 'fry',
        draw: DRAW.fry, trail: ['#ffd86a', '#fff1a8'], trailRate: 0.7, dieColor: ['#f6c945', '#ffd86a']
      });
    },

    bamischijf(ctx) {
      const { run, player } = ctx;
      const f = player.facing;
      run.proj.add({
        x: player.cx + f * 10, y: player.y + 10, vx: f * 330, vy: -880, r: 18 * ctx.size, gravity: 1700,
        team: 'player', dmg: spellDamage(ctx), life: 2.4, ignoreWalls: true, pierce: true, hitInterval: 0,
        vr: f * 14, knock: 220, kind: 'bami', draw: DRAW.bami, trail: ['#e08a2c', '#f7d36b'], trailRate: 0.5,
        dieColor: ['#e08a2c', '#f2b04f'], silentExpire: true
      });
    },

    sambalcirkel(ctx) {
      const { run, player } = ctx;
      for (const q of run.proj.list) if (q.kind === 'sambal') q.dead = true;
      const dmg = spellDamage(ctx);
      for (let i = 0; i < 4; i++) {
        run.proj.add({
          x: player.cx, y: player.cy, r: 11 * ctx.size, team: 'player', dmg, life: 5, ignoreWalls: true,
          pierce: true, hitInterval: 0.35, blocker: true, knock: 160, kind: 'sambal', base: (i / 4) * U.TAU,
          orbit: 62 * ctx.size,
          update(p, dt, r) {
            const a = p.base + p.age * 4.6;
            p.vx = -Math.sin(a) * 4.6 * p.orbit;
            p.vy = Math.cos(a) * 4.6 * p.orbit;
            p.x = r.player.cx + Math.cos(a) * p.orbit;
            p.y = r.player.cy + Math.sin(a) * p.orbit;
          },
          draw: DRAW.sambal, trail: ['#ff5a2a', '#ffb23a'], trailRate: 0.6, dieColor: ['#d92b1c', '#ff7a4a'],
          silentExpire: false
        });
      }
    },

    bitterbalboemerang(ctx) {
      const { run, player } = ctx;
      const f = player.facing;
      run.proj.add({
        x: player.cx + f * 16, y: player.cy - 6, vx: f * 980, vy: 0, r: 13 * ctx.size, team: 'player',
        dmg: spellDamage(ctx), life: 3.5, ignoreWalls: true, pierce: true, hitInterval: 0.25, vr: f * 18,
        knock: 150, kind: 'boemerang', draw: DRAW.bitterbal, trail: ['#b5803f'], trailRate: 0.4,
        dieColor: ['#8a5a2b', '#b5803f'], silentExpire: true,
        update(p, dt, r) {
          const pl = r.player;
          const dx = pl.cx - p.x, dy = pl.cy - 6 - p.y;
          const d = Math.hypot(dx, dy) || 1;
          if (p.age > 0.12) {
            p.vx += (dx / d) * 2700 * dt;
            p.vy += (dy / d) * 2700 * dt;
            const sp = Math.hypot(p.vx, p.vy);
            if (sp > 980) { p.vx *= 980 / sp; p.vy *= 980 / sp; }
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.age > 0.45 && d < 26) {
            p.dead = true;
            r.particles.ring(pl.cx, pl.cy, '#ffd86a', 6, 26, 0.2);
          }
        }
      });
    },

    breakdancezaag(ctx) {
      const { run, player } = ctx;
      for (const q of run.proj.list) if (q.kind === 'zaag') q.dead = true;
      run.proj.add({
        x: player.cx + player.facing * 130, y: player.cy - 4, r: 36 * ctx.size, team: 'player',
        dmg: spellDamage(ctx), life: 2.6, ignoreWalls: true, pierce: true, hitInterval: 0.18, vr: 16,
        knock: 90, kind: 'zaag', draw: DRAW.zaag, dieColor: ['#8b3a2a', '#f3efe2'], dist: 130 * ctx.size,
        update(p, dt, r) {
          const pl = r.player;
          const tx = pl.cx + pl.facing * p.dist, ty = pl.cy - 4;
          p.x = U.damp(p.x, tx, 18, dt);
          p.y = U.damp(p.y, ty, 18, dt);
          p.vx = pl.facing;
          if (Math.random() < 0.5) {
            const a = Math.random() * U.TAU;
            r.particles.add({ x: p.x + Math.cos(a) * p.r, y: p.y + Math.sin(a) * p.r, vx: -Math.sin(a) * 160, vy: Math.cos(a) * 160,
              life: 0.25, size: 2, size2: 0.5, color: '#ffe0b0', shape: 'spark', glow: true });
          }
        }
      });
    },

    flesdoppenstorm(ctx) {
      const { run } = ctx;
      const cam = run.camera;
      const dmg = spellDamage(ctx);
      const colors = ['#c9302c', '#2c6fc9', '#e3b22b', '#3aa04a'];
      const targets = run.hittables().filter((t) => cam.contains(t, 10));
      const homing = (p, dt, r) => {
        const t = p.target;
        if (t && !t.dead && !t.remove) {
          const box = t.hitbox ? t.hitbox() : t;
          const tx = box.x + box.w / 2, ty = box.y + box.h / 2;
          const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1;
          const k = 1 - Math.exp(-9 * dt);
          p.vx = U.lerp(p.vx, (dx / d) * 1050, k);
          p.vy = U.lerp(p.vy, (dy / d) * 1050, k);
        } else {
          p.vy += 900 * dt;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      };
      if (targets.length) {
        targets.forEach((t, i) => {
          const fromLeft = i % 2 === 0;
          run.proj.add({
            x: cam.x + (fromLeft ? -20 : cam.w + 20), y: cam.y + U.rand(20, 200), vx: fromLeft ? 500 : -500, vy: U.rand(-300, 100),
            r: 9, team: 'player', dmg, life: 2.4, ignoreWalls: true, pierce: false, vr: 20, knock: 120, kind: 'cap',
            target: t, capColor: colors[i % colors.length], delay: i * 0.07, update: homing, draw: DRAW.cap,
            dieColor: ['#c9302c', '#e3b22b', '#ffffff']
          });
        });
      } else {
        for (let i = 0; i < 10; i++) {
          run.proj.add({
            x: cam.x + U.rand(40, cam.w - 40), y: cam.y - 20, vx: U.rand(-60, 60), vy: U.rand(300, 520), r: 9,
            team: 'player', dmg, life: 1.6, ignoreWalls: false, gravity: 600, pierce: false, vr: 20, kind: 'cap',
            capColor: colors[i % colors.length], delay: i * 0.06, draw: DRAW.cap, dieColor: ['#c9302c', '#e3b22b']
          });
        }
      }
    },

    koudfrituurvet(ctx) {
      const { run } = ctx;
      run.startTimeStop(4);
      run.flash = Math.max(run.flash, 0.6);
      const cam = run.camera;
      for (let i = 0; i < 40; i++) {
        run.particles.add({
          x: cam.x + U.rand(0, cam.w), y: cam.y + U.rand(0, cam.h), vx: U.rand(-15, 15), vy: U.rand(10, 40),
          life: U.rand(1.5, 3.5), size: U.rand(2, 4), color: U.choose(['#dff4ff', '#a8dcff', '#ffffff']), glow: true, fade: true
        });
      }
    },

    // Sambaldraak: een snelle vuurbal uit de bek, licht omhoog of omlaag te richten.
    sambalvuur(ctx) {
      const { run, player } = ctx;
      const f = player.facing;
      const aim = (FL.Input.held('up') ? -1 : 0) + (FL.Input.held('down') ? 1 : 0);
      const a = aim * 0.35;
      run.proj.add({
        x: player.cx + f * 22 * player.scale, y: player.y + 14 * player.scale, vx: Math.cos(a) * 820 * f, vy: Math.sin(a) * 820,
        r: 11 * ctx.size, team: 'player', dmg: spellDamage(ctx), life: 0.95, knock: 140, kind: 'sambalvuur', vr: f * 10,
        draw: DRAW.sambal, trail: ['#ff5a2a', '#ffb23a', '#ffd23f'], trailRate: 0.9, dieColor: ['#d92b1c', '#ff7a4a', '#ffd23f']
      });
    },

    mayowaaier(ctx) {
      const { run, player } = ctx;
      const f = player.facing;
      const dmg = spellDamage(ctx);
      for (const deg of [-24, -12, 0, 12, 24]) {
        const a = U.deg(deg);
        run.proj.add({
          x: player.cx + f * 14, y: player.cy - 4, vx: Math.cos(a) * 780 * f, vy: Math.sin(a) * 780, r: 9 * ctx.size,
          team: 'player', dmg, life: 0.8, knock: 110, kind: 'mayo', draw: DRAW.mayo,
          trail: ['#fbf3d0'], trailRate: 0.3, dieColor: ['#fbf3d0', '#f0dc8a']
        });
      }
    }
  };
  Spells.BEHAVIOR = BEHAVIOR;

  // opts: { costMult, powerMult, sizeMult }  (Spellsword / Dubbele Dosis gebruiken dit later)
  Spells.cast = function (player, spellId, opts) {
    opts = opts || {};
    const def = FL.SpellDefs[spellId];
    if (!def) return false;
    const run = player.run;
    const cost = Math.round(def.mp * (opts.costMult || 1) * ((player.meta && player.meta.manaCostMult) || 1));
    if (player.mp < cost) {
      FL.Audio.sfx('nomana');
      run.floatText(player.cx, player.y - 12, 'Te weinig saus!', '#7fb4ff', 15);
      return false;
    }
    player.mp -= cost;
    const ctx = { run, player, def, power: def.power * (opts.powerMult || 1), size: opts.sizeMult || 1 };
    const before = run.proj.list.length;
    BEHAVIOR[spellId](ctx);
    // vergrote spreuk (Dubbele Dosis): de sprites groeien mee met de hitbox
    if (ctx.size > 1) {
      for (let i = before; i < run.proj.list.length; i++) {
        const q = run.proj.list[i];
        const d = q.draw, k = ctx.size;
        if (!d) continue;
        q.draw = (g, p, r) => {
          const X = FL.Pix.w(p.x), Y = FL.Pix.w(p.y);
          g.save();
          g.translate(X, Y);
          g.scale(k, k);
          g.translate(-X, -Y);
          d(g, p, r);
          g.restore();
        };
      }
    }
    FL.Audio.sfx('spell_' + spellId);
    run.particles.burst(player.cx + player.facing * 14, player.y + 14, {
      n: 8, speed: [40, 160], life: [0.2, 0.4], size: [2, 4], size2: 0.5, color: [def.color, '#ffffff'], glow: true
    });
    return true;
  };

  // Spreuk-icoon (16x16 pixel art) voor HUD/menu's, gecentreerd op (cx,cy) in pixels.
  Spells.drawIcon = function (g, id, cx, cy, scale) {
    const sc = scale && scale > 1 ? Math.round(scale) : 0;
    FL.Pix.drawP(g, FL.Sprites.icon(id), cx, cy, sc ? { sx: sc, sy: sc } : null);
  };

  FL.Spells = Spells;
})(window.FL = window.FL || {});
