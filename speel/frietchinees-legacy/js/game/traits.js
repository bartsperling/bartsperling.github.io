// Frietchinees Legacy — game/traits.js
// TraitSystem: de genetische afwijkingen van de bloedlijn (19 stuks, zoals in het origineel).
//  - roll(): 0–2 onderling verenigbare traits per erfgenaam
//  - applyToPlayer(): schaal/hitbox (DWARFISM/GIGANTISM), knockback (ECTO/ENDO/HYPERGONADISM), FLEXIBLE
//  - TraitPostProcessing: shader-uniforms (NEARSIGHTED, FARSIGHTED, COLOR_BLIND, NOSTALGIC, VERTIGO)
//  - obfuscate_text(): de letterhusselaar van DYSLEXIA (binnenste letters van woorden door elkaar)
//  - STEREO_BLIND (plat: geen rotaties, geen gloed), COPROLALIA (scheldballon), IBS (bamigas bij dash),
//    CIP (geen HP-balk, geen pijngeluid), DEMENTIA (hallucinaties), SAVANT (willekeurige spreuk),
//    TUNNEL_VISION (geen waarschuwingen voor gevaar buiten beeld).
(function (FL) {
  'use strict';
  const U = FL.U;
  const Pix = FL.Pix;
  const D = FL.Draw;

  // ---------- DYSLEXIA: tekst-husselaar ----------
  const shuffleCache = new Map();
  const WORD = /[A-Za-zÀ-ÖØ-öø-ÿ]{4,}/g;
  function shuffleWord(w) {
    const inner = w.slice(1, -1).split('');
    // deterministisch per woord, zodat tekst niet flikkert maar wel elke keer hetzelfde "fout" is
    const rng = new U.RNG((U.hashString(w) ^ 0x5bd1e995) >>> 0);
    for (let tries = 0; tries < 4; tries++) {
      for (let i = inner.length - 1; i > 0; i--) {
        const j = Math.floor(rng.next() * (i + 1));
        const t = inner[i]; inner[i] = inner[j]; inner[j] = t;
      }
      if (inner.join('') !== w.slice(1, -1)) break;
    }
    return w[0] + inner.join('') + w[w.length - 1];
  }
  function obfuscateText(str) {
    const s = String(str);
    let r = shuffleCache.get(s);
    if (r !== undefined) return r;
    r = s.replace(WORD, shuffleWord);
    if (shuffleCache.size > 4000) shuffleCache.clear();
    shuffleCache.set(s, r);
    return r;
  }
  FL.obfuscate_text = obfuscateText;

  // ---------- TraitSystem ----------
  const TS = {
    DEFS: FL.TraitDefs,
    ORDER: FL.TraitOrder,

    // Is trait `id` toegestaan naast `list` en voor deze klasse?
    compatible(id, list, classId) {
      const def = FL.TraitDefs[id];
      if (!def || list.includes(id)) return false;
      for (const o of list) {
        if (def.incompatible.includes(o)) return false;
        if (FL.TraitDefs[o].incompatible.includes(id)) return false;
      }
      // een draak heeft één vaste spreuk, dus SAVANT heeft daar geen betekenis
      if (id === 'SAVANT' && classId === 'sambaldraak') return false;
      return true;
    },

    // 0–2 traits, zoals in het origineel (ongeveer 20% geen, 45% één, 35% twee).
    roll(rng, classId) {
      const r = rng.next();
      const n = r < 0.2 ? 0 : r < 0.65 ? 1 : 2;
      const out = [];
      let guard = 0;
      while (out.length < n && guard++ < 60) {
        const id = TS.ORDER[Math.floor(rng.next() * TS.ORDER.length)];
        if (TS.compatible(id, out, classId)) out.push(id);
      }
      return out;
    },

    has(heir, id) { return !!(heir && heir.traits && heir.traits.includes(id)); },

    // Alle vlaggen van de traits van een erfgenaam samengevoegd.
    flags(heir) {
      const f = { near: false, far: false, gray: false, sepia: false, flip: false, scale: 1, kbTaken: 1, kbDealt: 1,
        flexible: false, shuffle: false, flat: false, swear: false, fart: false, hideHP: false, hallucinate: false,
        randomSpell: false, noIndicators: false };
      for (const id of (heir && heir.traits) || []) {
        const d = FL.TraitDefs[id];
        if (!d) continue;
        if (d.fx) f[d.fx] = true;
        if (d.scale) f.scale = d.scale;
        if (d.kbTaken != null) f.kbTaken = d.kbTaken;
        if (d.kbDealt != null) f.kbDealt = d.kbDealt;
        if (d.flexible) f.flexible = true;
        if (d.text === 'shuffle') f.shuffle = true;
        if (d.flat) f.flat = true;
        if (d.swear) f.swear = true;
        if (d.fart) f.fart = true;
        if (d.hideHP) f.hideHP = true;
        if (d.hallucinate) f.hallucinate = true;
        if (d.randomSpell) f.randomSpell = true;
        if (d.noIndicators) f.noIndicators = true;
      }
      return f;
    },

    // Schaal + fysica op de speler. De botsbox schaalt mee (dwerg past door lage tunnels); voor de reus
    // wordt de botsbox begrensd op wat door de smalste gangen past, terwijl sprite, raakbaar lichaam
    // (hurtBox) en aanvalsbereik wél volledig 1,45x zijn.
    applyToPlayer(pl) {
      const f = pl.traits;
      pl.scale = f.scale;
      const foot = pl.y + pl.h, cx = pl.cx;
      pl.w = Math.min(26 * f.scale, 30);
      pl.h = Math.min(54 * f.scale, 62);
      pl.x = cx - pl.w / 2;
      pl.y = foot - pl.h;
      pl.mods.kbTaken = f.kbTaken;
      pl.mods.kbDealt = f.kbDealt;
      pl.mods.flexible = f.flexible;
    },

    // Globale (render-/audio-)toestand bij het betreden en verlaten van een run.
    onRunEnter(run) {
      const f = run.player.traits;
      D.textTransform = f.shuffle ? obfuscateText : (s) => s;
      Pix.flat = f.flat;
      FL.Audio.setNostalgic(f.sepia);
      run.hallucinateT = U.rand(6, 10);
      run.swear = null;
    },
    onRunExit() {
      D.textTransform = (s) => s;
      Pix.flat = false;
      FL.Audio.setNostalgic(false);
    },

    // COPROLALIA: gecensureerde scheldballon bij elke klap.
    onHurt(pl) {
      const run = pl.run;
      if (pl.traits.swear) {
        run.swear = { text: U.choose(FL.Lore.coprolalia), t: 0, life: 1.4 };
        FL.Audio.sfx('bleep');
      }
    },

    // IBS: bruine wolk + pruttel bij elke dash.
    onDash(pl) {
      if (!pl.traits.fart) return;
      const run = pl.run;
      FL.Audio.sfx('fart');
      const x = pl.cx - pl.dashDir * 14 * pl.scale, y = pl.y + pl.h * 0.62;
      for (let i = 0; i < 14; i++) {
        run.particles.add({
          x: x + U.rand(-8, 8), y: y + U.rand(-8, 8), vx: -pl.dashDir * U.rand(20, 90) + U.rand(-30, 30), vy: U.rand(-50, 10),
          life: U.rand(0.7, 1.3), size: U.rand(5, 8) * pl.scale, size2: U.rand(12, 18) * pl.scale,
          color: U.choose(['#7a5a30', '#8a6a3a', '#5a3a1a', '#6a4a24']), alpha: 0.85, drag: 1.4
        });
      }
      run.floatText(x, pl.y - 6, 'PRRRT', '#a8803a');
    },

    // DEMENTIA: periodiek een hallucinatie in de kamer.
    update(run, dt) {
      if (run.swear) {
        run.swear.t += dt;
        if (run.swear.t > run.swear.life) run.swear = null;
      }
      const pl = run.player;
      if (!pl.traits.hallucinate || pl.dead) return;
      run.hallucinateT -= dt;
      if (run.hallucinateT > 0) return;
      run.hallucinateT = U.rand(8, 15);
      const ghosts = run.entities.filter((e) => e instanceof Hallucination).length;
      if (ghosts >= 2) return;
      // verschijnt net buiten of aan de rand van beeld, in de buurt van de speler
      const cam = run.camera;
      const side = U.chance(0.5) ? -1 : 1;
      const x = U.clamp(pl.cx + side * U.rand(380, 520), 80, run.room.pw - 80);
      const y = U.clamp(pl.cy + U.rand(-160, 60), 80, run.room.ph - 80);
      run.entities.push(new Hallucination(run, x, y));
      if (cam) FL.Audio.sfx('ghost');
    },

    // Scheldballon boven het hoofd (wereld-pixelruimte).
    drawWorld(g, run) {
      const s = run.swear, pl = run.player;
      if (!s) return;
      const k = s.t / s.life;
      const X = Pix.w(pl.cx), Y = Pix.w(pl.y) - 14 - Math.round(Math.min(1, s.t * 8) * 3);
      const w = D.measure(s.text) + 10;
      const a = k > 0.75 ? (1 - k) / 0.25 : 1;
      g.save();
      g.globalAlpha = Math.round(a * 4) / 4;
      D.panel(g, X - Math.floor(w / 2), Y - 6, w, 14, { style: 'paper' });
      // staartje van de ballon
      g.fillStyle = D.OUT;
      g.fillRect(X - 2, Y + 7, 5, 2);
      g.fillRect(X - 1, Y + 9, 3, 1);
      g.fillStyle = '#e8dcb8';
      g.fillRect(X - 1, Y + 7, 3, 1);
      g.fillRect(X, Y + 8, 1, 1);
      g.restore();
      const jit = Math.floor(s.t * 20) % 2;
      D.text(g, s.text, X + jit, Y - 3, { color: '#c0302a', align: 'center', outline: false, raw: true, alpha: a });
    }
  };

  // ---------- TraitPostProcessing: shader-uniforms ----------
  // De straal in de specificatie is in wereldeenheden (220 / 240); de shader werkt in renderpixels (÷2).
  const TraitPostProcessing = {
    NEAR_R: 220,
    FAR_R: 240,
    apply(fx, flags) {
      if (flags.near) { fx.near = 1; fx.nearR = Pix.w(TraitPostProcessing.NEAR_R); }
      if (flags.far) { fx.far = 1; fx.farR = Pix.w(TraitPostProcessing.FAR_R); }
      if (flags.gray) fx.gray = 1;
      if (flags.sepia) fx.sepia = 1;
      if (flags.flip) fx.flip = true;
      if (flags.flat) fx.vignette = 0;
      return fx;
    }
  };

  // ---------- DEMENTIA: hallucinatie-vijand ----------
  // Ziet eruit als een echte vijand, zweeft dwars door muren op je af, doet geen schade en
  // verdwijnt in een paarse puf zodra je hem raakt (of na een paar seconden).
  const MIMICS = [
    { frames: ['mayoIdle0', 'mayoIdle1'], w: 28, h: 20, rate: 3, name: 'Mayo-Klodder' },
    { frames: ['batFly0', 'batFly1', 'batFly2', 'batFly1'], w: 24, h: 20, rate: 14, name: 'Bitterbal-Vleermuis' },
    { frames: ['guardWalk0', 'guardWalk1'], w: 28, h: 58, rate: 6, name: 'Frikandel-Bewaker' }
  ];
  class Hallucination extends FL.Ent.Entity {
    constructor(run, x, y) {
      const m = U.choose(MIMICS);
      super(run, x - m.w / 2, y - m.h / 2, m.w, m.h);
      this.m = m;
      this.name = m.name;
      this.hurtable = true;
      this.pogoable = true;
      this.countsAsKill = false;
      this.freezable = false;
      this.facing = -1;
      this.t = 0;
      this.life = U.rand(6, 9);
      this.z = 2;
    }
    hitbox() { return this; }
    update(dt) {
      this.t += dt;
      const pl = this.run.player;
      const dx = pl.cx - this.cx, dy = pl.cy - 10 - this.cy;
      const d = Math.hypot(dx, dy) || 1;
      const sp = 120;
      this.vx = U.damp(this.vx, (dx / d) * sp, 3, dt);
      this.vy = U.damp(this.vy, (dy / d) * sp + Math.sin(this.t * 3) * 60, 3, dt);
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      if (Math.abs(this.vx) > 5) this.facing = U.sign(this.vx);
      // door de speler heen zweven = in rook opgaan (geen schade)
      if (this.t > this.life || (this.t > 0.6 && U.aabb(this, pl.hurtBox()))) this.vanish(false);
    }
    takeHit() {
      this.vanish(true);
      return null;
    }
    vanish(hit) {
      if (this.remove) return;
      this.remove = true;
      this.hurtable = false;
      this.pogoable = false;
      const run = this.run;
      FL.Audio.sfx('ghostPop');
      run.particles.burst(this.cx, this.cy, { n: 16, speed: [40, 160], life: [0.3, 0.7], size: [3, 6], size2: 1, color: ['#c9a0ff', '#8a5ad0', '#f0e0ff'], glow: true, gravity: -120 });
      run.floatText(this.cx, this.y - 8, hit ? '...?' : 'Was daar iets?', '#c9a0ff');
    }
    light() { return { x: this.cx, y: this.cy, r: 26, color: '#8a5ad0' }; }
    draw(g) {
      const f = this.m.frames[Math.floor(this.t * this.m.rate) % this.m.frames.length];
      const fade = Math.min(1, this.t * 2, (this.life - this.t) * 2);
      const flick = 0.45 + 0.2 * Math.sin(this.t * 17) * Math.sin(this.t * 5.3);
      const y = this.m.h > 30 ? this.y + this.h + 2 : this.cy;
      Pix.draw(g, FL.Sprites.get(f), this.cx, y, { flip: this.facing < 0, alpha: Math.max(0.1, fade * flick) });
    }
  }
  FL.Ent.Hallucination = Hallucination;

  FL.TraitSystem = TS;
  FL.TraitPostProcessing = TraitPostProcessing;
})(window.FL = window.FL || {});
