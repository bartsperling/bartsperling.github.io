// Frietchinees Legacy — game/player.js
// PlayerController: kinematische AABB-platformer met exact de gevraagde parameters:
// 320 px/s, 0,05 s acceleratie, directe stop, zwaartekracht 1800, max val 900,
// sprong -680 met variabele hoogte (×0,45 bij loslaten), coyote 0,08 s, jump-buffer 0,10 s,
// drop-through, 180°-slag (0,16 s actief / 0,28 s cooldown), pogo down-strike (-620 + reset
// + 0,04 s hitstop), hitstop/knockback/i-frames bij schade, dash, dubbele sprong en spreuken.
// Oplevering 3: klasse-talenten (game/talents.js), traits (game/traits.js: schaal, knockback,
// COPROLALIA, IBS, CIP, SAVANT), vliegen voor de Sambaldraak en de groei van de Vlekgeest.
(function (FL) {
  'use strict';
  const U = FL.U;
  const I = FL.Input;

  const PHYS = FL.PHYS = {
    moveSpeed: 320, accelTime: 0.05, gravity: 1800, maxFall: 900,
    jumpVel: -680, jumpCut: 0.45, coyote: 0.08, jumpBuffer: 0.10, airJumpVel: -620,
    dashSpeed: 900, dashTime: 0.18, dashCd: 0.42, dropTime: 0.22,
    pogoVel: -620, pogoHitstop: 0.04,
    hurtHitstop: 0.06, kbX: 350, kbY: -300, iframes: 1.0, hurtLock: 0.22,
    attackActive: 0.16, attackCd: 0.28, slashRadius: 74, castCd: 0.3
  };

  class Player {
    constructor(run, heir, footX, footY) {
      this.run = run;
      this.heir = heir;
      this.cls = FL.ClassDefs[heir.classId] || FL.ClassDefs.frituurridder;
      // meta-progressie: landgoed, uitrusting en runen (de run geeft ze mee; anders uit de save)
      this.meta = run.meta || FL.Meta.totals();
      this.stats = FL.Stats.compute(heir, this.meta.bonus);
      this.palette = FL.Heirs.palette(heir);
      this.traits = FL.TraitSystem.flags(heir);
      this.scale = 1;
      this.w = 26;
      this.h = 54;
      this.x = footX - this.w / 2;
      this.y = footY - this.h;
      this.vx = 0;
      this.vy = 0;
      this.onGround = false;
      this.onOneWay = false;
      this.facing = 1;

      this.hp = this.stats.maxHP;
      this.mp = this.stats.maxMP;
      this.hpGhost = this.hp;
      // onkwetsbaar vlak na het binnenkomen van een kamer (zie Run.arrive)
      this.roomGuardT = 0;
      this.roomGuardMax = 0;

      this.coyote = 0;
      this.jumpBuf = 0;
      this.jumping = false;
      this.dropT = 0;

      this.flying = !!this.cls.flies;
      this.abilities = this.baseAbilities();
      this.hoverLeft = 0;
      this.defied = false;
      this.airJumpsLeft = this.abilities.airJumps;
      this.dashesLeft = this.abilities.dashes;
      this.dashT = 0;
      this.dashCdT = 0;
      this.dashDir = 1;

      this.atkT = 0;
      this.atkCdT = 0;
      this.atkType = null;
      this.atkDir = 1;
      this.atkHits = new Set();

      this.castT = 0;
      this.castCdT = 0;
      this.spellId = heir.spellId;
      // het sausrek van de Sausmagiër (andere klassen hebben één spreuk)
      this.spellPool = (heir.spellPool && heir.spellPool.length ? heir.spellPool : [heir.spellId]).slice();
      if (!this.spellPool.includes(this.spellId)) this.spellPool.unshift(this.spellId);
      this.rehit = false;

      this.iframes = 0;
      this.hurtLockT = 0;
      this.flashT = 0;
      this.hurtFx = 0;
      this.landT = 0;
      this.pogoGrace = 0;

      this.dead = false;
      this.deadT = 0;
      this.cause = null;
      // samen spelen: spelernummer, eigen knoppen (null = alles) en het slot van de meespeler
      this.nr = 1;
      this.device = null;
      this.slot = null;
      this.tagT = 0;

      this.anim = 'idle';
      this.animT = 0;
      this.noBlinkT = 0;
      this.wingT = 0;
      // Modifiers die de trait-engine invult (knockback, FLEXIBLE) + schaal en hitbox.
      this.mods = { kbTaken: 1, kbDealt: 1, flexible: false };
      FL.TraitSystem.applyToPlayer(this);
      // Vlekgeest: groeit per kill tot 200% van het basis-HP (incl. landhuis-bonus en upgrade)
      this.baseHPCap = (this.cls.hpCap || 1) * FL.Stats.BASE.maxHP * (heir.upgraded ? 1.1 : 1);
      this.lichGrown = 0;
      this.talent = FL.Talents.create(this);
    }

    // Sprongen en dashes: erfgenaam + Huppel-/Vetglij-runen (en uitrusting met die effecten).
    baseAbilities() {
      const fx = this.meta.fx;
      return {
        airJumps: this.flying ? 0 : (this.heir.airJumps || 0) + (fx.huppel || 0),
        dashes: (this.heir.dashes || 0) + (fx.vetglij || 0)
      };
    }
    get hoverMax() { return 0.6 * (this.meta.fx.vliegfriet || 0); }

    // Nieuwe meta-totalen toepassen (op het voorhof na een aankoop): stats opnieuw, HP/MP weer vol.
    applyMeta(meta) {
      this.meta = meta;
      this.stats = FL.Stats.compute(this.heir, meta.bonus);
      this.hp = this.stats.maxHP;
      this.mp = this.stats.maxMP;
      this.hpGhost = this.hp;
      this.abilities = this.baseAbilities();
      this.airJumpsLeft = this.abilities.airJumps;
      this.dashesLeft = this.abilities.dashes;
    }

    get cx() { return this.x + this.w / 2; }
    get cy() { return this.y + this.h / 2; }
    get dashing() { return this.dashT > 0; }
    // Onvindbaar voor vijanden: dood, of opgelost in Mayomist.
    get hidden() { return this.dead || this.talent.invisible; }
    // Het raakbare lijf: schaalt volledig mee met DWARFISM/GIGANTISM (de botsbox kan kleiner zijn).
    hurtBox() {
      const w = 26 * this.scale, h = 54 * this.scale;
      return { x: this.cx - w / 2, y: this.y + this.h - h, w, h };
    }

    update(dt) {
      const run = this.run;
      const P = PHYS;
      this.animT += dt;
      this.coyote = Math.max(0, this.coyote - dt);
      this.jumpBuf = Math.max(0, this.jumpBuf - dt);
      this.dropT = Math.max(0, this.dropT - dt);
      this.dashCdT = Math.max(0, this.dashCdT - dt);
      this.atkCdT = Math.max(0, this.atkCdT - dt);
      this.castT = Math.max(0, this.castT - dt);
      this.castCdT = Math.max(0, this.castCdT - dt);
      this.iframes = Math.max(0, this.iframes - dt);
      this.roomGuardT = Math.max(0, this.roomGuardT - dt);
      this.hurtLockT = Math.max(0, this.hurtLockT - dt);
      this.flashT = Math.max(0, this.flashT - dt);
      this.landT = Math.max(0, this.landT - dt);
      this.pogoGrace = Math.max(0, this.pogoGrace - dt);
      this.hurtFx = Math.max(0, this.hurtFx - dt * 1.6);
      this.noBlinkT = Math.max(0, this.noBlinkT - dt);
      this.wingT += dt;
      this.hpGhost = U.approach(this.hpGhost, this.hp, this.stats.maxHP * 0.6 * dt);

      if (this.stats.mpRegen > 0) this.mp = Math.min(this.stats.maxMP, this.mp + this.stats.mpRegen * dt);

      if (this.dead) {
        this.deadT += dt;
        this.flying = false;
        this.vy = Math.min(this.vy + P.gravity * dt, P.maxFall);
        this.vx = U.approach(this.vx, 0, 260 * dt);
        FL.Physics.move(this, dt, run.room, {});
        this.updateAnim();
        return;
      }

      const mx = I.axisX();
      const down = I.held('down');

      // kijkrichting (vast tijdens een slag, tenzij FLEXIBLE)
      const canTurn = this.atkT <= 0 || this.mods.flexible;
      if (mx !== 0 && canTurn && !this.dashing && this.hurtLockT <= 0) this.facing = mx;

      // dash (een vliegende draak krijgt zijn dash terug zodra de cooldown om is)
      if (this.flying && this.dashCdT <= 0 && !this.dashing) this.dashesLeft = this.abilities.dashes;
      if (I.pressed('dash') && this.dashesLeft > 0 && this.dashCdT <= 0 && this.hurtLockT <= 0) {
        this.startDash(mx || this.facing);
      }

      // klasse-talent
      this.talent.update(dt);
      const tMove = this.talent.moveMult();

      // horizontale beweging
      if (this.dashing) {
        this.dashT -= dt;
        this.vx = this.dashDir * P.dashSpeed;
        this.vy = 0;
        if (Math.random() < 0.7) {
          run.particles.add({ x: this.cx - this.dashDir * 10, y: this.y + U.rand(8, this.h - 6), vx: -this.dashDir * U.rand(40, 120),
            vy: U.rand(-20, 20), life: 0.25, size: 3, size2: 0.5, color: U.choose(['#fff1a8', '#ffd86a', '#ffffff']) });
        }
        if (this.dashT <= 0) this.vx = this.dashDir * P.moveSpeed;
      } else if (this.hurtLockT > 0) {
        this.vx = U.approach(this.vx, 0, 900 * dt);
      } else {
        const target = mx * P.moveSpeed * this.stats.moveMult * tMove;
        if (mx === 0) {
          this.vx = 0;
        } else {
          if (U.sign(this.vx) !== mx) this.vx = 0;
          this.vx = U.approach(this.vx, target, (P.moveSpeed / P.accelTime) * dt);
        }
      }

      // vliegen (Sambaldraak): geen zwaartekracht, omhoog/omlaag sturen met pijltjes of springen
      if (this.flying) {
        const my = (down ? 1 : 0) - (I.held('up') || I.held('jump') ? 1 : 0);
        if (!this.dashing) {
          if (this.hurtLockT > 0) this.vy = U.approach(this.vy, 0, 900 * dt);
          else this.vy = U.approach(this.vy, my * 300 * tMove, 2600 * dt);
        }
        if (I.pressed('jump') && Math.random() < 0.9) this.run.particles.ring(this.cx, this.y + this.h * 0.4, '#ff9a2a', 4, 18, 0.2);
      }

      // springen: buffer, coyote, drop-through, dubbele sprong
      if (I.pressed('jump') && !this.flying) this.jumpBuf = P.jumpBuffer;
      if (this.hurtLockT <= 0 && !this.flying) {
        if (this.jumpBuf > 0 && down && this.onGround && this.onOneWay) {
          this.dropThrough();
        } else if (this.jumpBuf > 0 && (this.onGround || this.coyote > 0)) {
          this.jump();
        } else if (I.pressed('jump') && !this.onGround && this.coyote <= 0 && this.airJumpsLeft > 0) {
          this.airJump();
        }
      }
      if (I.released('jump') && this.jumping && this.vy < 0) {
        this.vy *= P.jumpCut;
        this.jumping = false;
      }

      // zwaartekracht
      if (!this.dashing && !this.flying) this.vy = Math.min(this.vy + P.gravity * dt, P.maxFall);
      // Vliegfriet-rune: springen ingedrukt houden tijdens het vallen = even zweven
      if (!this.flying && !this.onGround && !this.dashing && this.hoverLeft > 0 && this.vy > 0 && I.held('jump') && this.coyote <= 0) {
        this.vy = Math.min(this.vy, 45);
        this.hoverLeft = Math.max(0, this.hoverLeft - dt);
        if (Math.random() < dt * 20) {
          run.particles.add({ x: this.cx + U.rand(-10, 10), y: this.y + this.h, vx: U.rand(-20, 20), vy: U.rand(30, 80), life: 0.4,
            size: 2, size2: 1, color: U.choose(['#dff0ff', '#ffffff', '#f6c431']), glow: true });
        }
      }

      // aanvallen (wie in Mayomist aanvalt, komt eerst uit de mist)
      if (I.pressed('attack') && this.talent.invisible) this.talent.exit();
      if (I.pressed('attack') && this.atkCdT <= 0 && this.hurtLockT <= 0 && !this.talent.blocksAttack()) {
        this.startAttack(!this.onGround && down && !this.flying ? 'down' : 'slash');
      }

      // spreuk
      if (I.pressed('spell') && this.castCdT <= 0 && this.hurtLockT <= 0 && !this.talent.blocksCast()) {
        this.castSpell();
      }

      // interactie (fontein, bordjes, NPC's)
      if (I.pressed('up') && this.onGround && this.atkT <= 0) {
        const e = run.findInteractable();
        if (e) {
          this.vx = 0;
          e.interact(run, this);
        }
      }

      // beweging + collision
      const wasGround = this.onGround;
      const preVy = this.vy;
      FL.Physics.move(this, dt, run.room, { drop: this.dropT > 0 });
      if (this.onGround) {
        this.coyote = P.coyote;
        if (!wasGround) this.onLand(preVy);
      }
      if (this.hitCeil) this.jumping = false;

      // gevaren
      if (run.room.spikeOverlap(this)) {
        this.hurt(run.room.spikeDamage, this.cx + this.facing * 10, 'spikes', { up: true });
      }

      // aanval-hitboxen
      if (this.atkT > 0) {
        this.resolveAttack();
        this.atkT -= dt;
        if (this.atkT <= 0) this.atkType = null;
      }

      this.updateAnim();
    }

    // ---------- acties ----------
    // Werp de huidige spreuk (SAVANT: de Snackgoden kiezen elke keer een andere).
    castSpell(opts) {
      if (this.traits.randomSpell) {
        const pool = FL.SpellOrder.filter((id) => id !== this.spellId);
        this.spellId = U.choose(pool);
        const def = FL.SpellDefs[this.spellId];
        this.run.floatText(this.cx, this.y - 18, def.name, '#c9a0ff');
      }
      const ok = FL.Spells.cast(this, this.spellId, opts);
      if (ok) this.castT = 0.22;
      this.castCdT = PHYS.castCd;
      return ok;
    }

    jump() {
      this.jumpCount = (this.jumpCount || 0) + 1;   // telt voor de uitdagingskist NO_JUMP
      this.vy = PHYS.jumpVel;
      this.jumping = true;
      this.jumpBuf = 0;
      this.coyote = 0;
      this.onGround = false;
      this.dashT = 0;
      FL.Audio.sfx('jump');
      this.run.particles.dust(this.cx, this.y + this.h, 6);
    }

    airJump() {
      this.jumpCount = (this.jumpCount || 0) + 1;
      this.vy = PHYS.airJumpVel;
      this.jumping = true;
      this.jumpBuf = 0;
      this.airJumpsLeft--;
      this.dashT = 0;
      FL.Audio.sfx('djump');
      this.run.particles.ring(this.cx, this.y + this.h, '#fff1a8', 4, 26, 0.25);
      this.run.particles.fries(this.cx, this.y + this.h, 3, -this.facing);
    }

    dropThrough() {
      this.dropT = PHYS.dropTime;
      this.y += 2;
      this.onGround = false;
      this.jumpBuf = 0;
      this.coyote = 0;
    }

    startDash(dir) {
      this.dashT = PHYS.dashTime;
      this.dashCdT = PHYS.dashCd;
      this.dashDir = dir;
      this.facing = dir;
      this.dashesLeft--;
      this.vy = 0;
      this.jumping = false;
      this.atkT = 0;
      this.atkType = null;
      FL.Audio.sfx('dash');
      this.run.particles.dust(this.cx, this.y + this.h - 4, 5, dir);
      FL.TraitSystem.onDash(this);
      if (this.run.onPlayerDash) this.run.onPlayerDash(this);
    }

    startAttack(type) {
      this.atkType = type;
      this.atkT = PHYS.attackActive;
      // Corgi-Verrader: razendsnelle slagen die twee keer raken
      this.atkCdT = this.cls.talent === 'cheddargolf' ? PHYS.attackCd * 0.55 : PHYS.attackCd;
      this.rehit = this.cls.talent === 'cheddargolf' && type === 'slash';
      this.atkDir = this.facing;
      this.atkHits.clear();
      if (type === 'slash') {
        FL.Audio.sfx('slash');
        this.run.particles.fries(this.cx + this.facing * 30, this.cy - 6, 2, this.facing);
      } else {
        FL.Audio.sfx('downslash');
      }
    }

    resolveAttack() {
      const run = this.run;
      if (this.rehit && this.atkT < PHYS.attackActive * 0.5) {
        this.rehit = false;
        this.atkHits.clear();
        FL.Audio.sfx('slash');
      }
      if (this.atkType === 'slash') {
        const R = PHYS.slashRadius * this.scale * this.stats.reachMult;
        const cx = this.cx, cy = this.cy - 4;
        const dir = this.mods.flexible ? this.facing : this.atkDir;
        for (const e of run.hittables()) {
          if (this.atkHits.has(e)) continue;
          const box = e.hitbox ? e.hitbox() : e;
          if (!U.circleRect(cx, cy, R, box)) continue;
          const nx = U.clamp(cx, box.x, box.x + box.w);
          if ((nx - cx) * dir < -this.w * 0.5) continue;
          this.atkHits.add(e);
          const roll = this.meleeRoll();
          run.damageEntity(e, { dmg: roll.dmg, crit: roll.crit, kbx: dir * 260 * this.mods.kbDealt, kby: -120, srcX: cx, type: 'melee' });
          this.onDealDamage(roll.dmg);
          run.hitstop(0.03);
          run.shake(roll.crit ? 6 : 3, 0.12);
          run.particles.sparks(U.clamp(cx + dir * R * 0.6, box.x, box.x + box.w), U.clamp(cy, box.y, box.y + box.h), 9, null, dir > 0 ? 0 : Math.PI);
        }
      } else if (this.atkType === 'down') {
        const box = { x: this.x - 10 * this.scale, y: this.y + this.h - 8, w: this.w + 20 * this.scale, h: 46 * this.scale };
        let bounced = false;
        for (const e of run.pogoTargets()) {
          if (this.atkHits.has(e)) continue;
          const hb = e.hitbox ? e.hitbox() : e;
          if (!U.aabb(box, hb)) continue;
          this.atkHits.add(e);
          if (e.hurtable && !e.dead) {
            const roll = this.meleeRoll();
            run.damageEntity(e, { dmg: roll.dmg, crit: roll.crit, kbx: 0, kby: 160 * this.mods.kbDealt, srcX: this.cx, type: 'pogo' });
            this.onDealDamage(roll.dmg);
          }
          if (e.onPogo) e.onPogo(this);
          bounced = true;
        }
        for (const p of run.proj.list) {
          if (p.team !== 'enemy' || !p.pogoable || p.dead || p.delay > 0) continue;
          if (U.circleRect(p.x, p.y, p.r, box)) {
            run.proj.kill(p);
            bounced = true;
          }
        }
        if (bounced) this.pogo();
      }
    }

    pogo() {
      this.vy = PHYS.pogoVel;
      this.jumping = false;
      this.airJumpsLeft = this.abilities.airJumps;
      this.dashesLeft = this.abilities.dashes;
      this.atkT = 0;
      this.atkType = null;
      this.atkCdT = 0.06;
      this.pogoGrace = 0.15;
      this.run.hitstop(PHYS.pogoHitstop);
      FL.Audio.sfx('pogo');
      this.run.particles.ring(this.cx, this.y + this.h + 6, '#ffffff', 6, 34, 0.22);
      this.run.particles.sparks(this.cx, this.y + this.h + 8, 6, ['#fff7c2', '#ffd23f'], Math.PI / 2);
    }

    onLand(preVy) {
      this.hoverLeft = this.hoverMax;
      this.airJumpsLeft = this.abilities.airJumps;
      this.dashesLeft = this.abilities.dashes;
      this.jumping = false;
      if (preVy > 420) {
        this.landT = 0.09;
        FL.Audio.sfx('land');
        this.run.particles.dust(this.cx, this.y + this.h, 7);
      }
    }

    onDealDamage(dmg) {
      if (this.stats.manaLeech > 0) this.mp = Math.min(this.stats.maxMP, this.mp + dmg * this.stats.manaLeech);
    }

    // Schaderol; de Mayo-Sluipmoordenaar die net uit de mist komt slaat altijd kritiek.
    meleeRoll() {
      const roll = FL.Stats.rollMelee(this.stats);
      if (!roll.crit && this.talent.forceCrit && this.talent.forceCrit() && !this.cls.forceNoCrit) {
        roll.crit = true;
        roll.dmg = Math.round(roll.dmg * this.stats.critDmg);
      }
      return roll;
    }

    onKill(e) {
      if (this.stats.mpOnKill > 0) this.mp = Math.min(this.stats.maxMP, this.mp + this.stats.mpOnKill);
      // Bloedworst (HP), Sausslurp (MP) en Balans (allebei) per verslagen vijand
      const fx = this.meta.fx;
      const hp = 2 * (fx.bloedworst || 0) + (fx.balans || 0);
      const mp = 3 * (fx.sausslurp || 0) + (fx.balans || 0);
      if (hp || mp) {
        this.heal(hp, mp);
        if (hp) this.run.floatText(this.cx, this.y - 16, '+' + hp + ' HP', '#7ae05a');
      }
      this.talent.onKill(e);
    }

    heal(hp, mp) {
      this.hp = Math.min(this.stats.maxHP, this.hp + hp);
      this.mp = Math.min(this.stats.maxMP, this.mp + mp);
      this.hpGhost = Math.max(this.hpGhost, this.hp);
    }

    // Geeft true terug als de klap echt aankwam.
    // Geeft 'blocked' terug als het pannendeksel de klap opving (projectielen verdwijnen dan ook).
    hurt(dmg, srcX, cause, o) {
      o = o || {};
      if (this.dead || this.iframes > 0 || this.roomGuardT > 0 || this.talent.invisible) return false;
      if (this.talent.onHurt(dmg, srcX, o)) return 'blocked';
      const run = this.run;
      this.hurtCount = (this.hurtCount || 0) + 1;   // telt voor de uitdagingskist NO_HIT
      const taken = FL.Stats.armorReduce(dmg, this.stats.armor);
      this.hp -= taken;
      this.cause = cause || 'generic';
      this.flashT = 0.1;
      this.hurtFx = this.traits.hideHP ? 0.35 : 1;
      // CIP: geen getallen en geen pijngeluid
      if (!this.traits.hideHP) {
        run.floatNumber(this.cx, this.y - 4, taken, '#ff4d4d', false, true);
        FL.Audio.sfx('hurt');
      } else {
        FL.Audio.sfx('land');
      }
      run.hitstop(PHYS.hurtHitstop);
      run.shake(9, 0.28);
      run.particles.splat(this.cx, this.cy, ['#d92b1c', '#ff5a3a', '#a8181a'], 10);
      FL.TraitSystem.onHurt(this);
      const kb = this.mods.kbTaken;
      const dir = U.sign(this.cx - srcX) || -this.facing;
      if (kb > 0) {
        this.vx = dir * PHYS.kbX * kb;
        this.vy = (o.up ? -420 : PHYS.kbY) * kb;
        this.hurtLockT = PHYS.hurtLock;
        this.jumping = false;
        this.dashT = 0;
        this.atkT = 0;
        this.atkType = null;
      }
      this.iframes = PHYS.iframes + this.stats.iframeBonus;
      if (run.onPlayerHurt) run.onPlayerHurt(this, taken);
      // Stekelsaté: wie je aanraakt, krijgt de helft (per rune) terug
      const ret = this.meta.fx.stekelsate || 0;
      if (ret && o.src && o.src.hurtable && !o.src.dead && run.damageEntity) {
        run.damageEntity(o.src, { dmg: Math.max(1, Math.round(taken * 0.5 * ret)), type: 'retaliation', srcX: this.cx, kbx: -dir, crit: false });
      }
      if (this.hp <= 0) {
        // Oma Rina's Altaar: eenmaal per run een kans om de dodelijke klap te overleven
        if (!this.defied && this.meta.deathDefy > 0 && Math.random() < this.meta.deathDefy) {
          this.defied = true;
          this.hp = 1;
          this.iframes = 2;
          run.showBanner('OMA RINA GRIJPT IN', 'Haar geest houdt je overeind. Eén keer.', '#8ad0ff', 2.6);
          run.particles.ring(this.cx, this.cy, '#8ad0ff', 8, 70, 0.5);
          FL.Audio.sfx('rune');
          return true;
        }
        // Oma Rina's Noodrantsoen uit de snackkar: meteen weer overeind
        if (FL.Extras && FL.Extras.tryRevive(this)) return true;
        this.hp = 0;
        this.die(this.cause);
      }
      return true;
    }

    die(cause) {
      if (this.dead) return;
      this.dead = true;
      this.cause = cause || this.cause || 'generic';
      this.vx = -this.facing * 140;
      this.vy = -420;
      this.atkT = 0;
      this.atkType = null;
      this.dashT = 0;
      this.talent.onDeath();
      FL.Audio.sfx('death');
      // de muziek stopt alleen als er niemand meer overeind staat
      const run = this.run;
      if (!(run.multi && run.living().length)) FL.Audio.stopMusic();
      run.onPlayerDeath(this);
    }

    updateAnim() {
      let a = 'idle';
      if (this.dead || this.hurtLockT > 0) a = 'hurt';
      else if (this.dashing) a = 'dash';
      else if (this.atkT > 0) a = this.atkType === 'down' ? 'down' : 'attack';
      else if (this.castT > 0) a = 'cast';
      else if (this.flying && !this.onGround) a = Math.abs(this.vx) > 10 ? 'run' : 'idle';
      else if (!this.onGround) a = this.vy < 0 ? 'jump' : 'fall';
      else if (Math.abs(this.vx) > 10) a = 'run';
      if (a !== this.anim) {
        this.anim = a;
        this.animT = 0;
      }
    }

    // ---------- tekenen ----------
    weaponAngle() {
      switch (this.anim) {
        case 'attack': {
          const prog = 1 - Math.max(0, this.atkT) / PHYS.attackActive;
          return -2.0 + U.easeOutCubic(prog) * 3.3;
        }
        case 'down': return Math.PI / 2;
        case 'dash': return Math.PI - 0.35;
        case 'jump': return -0.7;
        case 'fall': return -0.9;
        case 'cast': return -1.4;
        case 'hurt': return -2.3;
        case 'run': return 0.55 + Math.sin(this.animT * 13) * 0.25;
        default: return 0.8 + Math.sin(this.animT * 3) * 0.05;
      }
    }

    draw(g) {
      const Pix = FL.Pix;
      const frames = FL.Sprites.hero(this.palette);
      const set = frames[this.anim] || frames.idle;
      let idx = 0;
      if (this.anim === 'idle') idx = Math.floor(this.animT * 5) % set.length;
      else if (this.anim === 'run') idx = Math.floor(this.animT * 13) % set.length;
      const spr = set[idx];
      const blink = this.iframes > 0 && this.noBlinkT <= 0 && !this.dead && Math.floor(this.iframes * 14) % 2 === 0;
      const s = this.scale;
      // zwevende draak: licht op en neer deinen
      const hover = this.flying && !this.onGround ? Math.round(Math.sin(this.wingT * 6) * 1.5) : 0;
      const X = Pix.w(this.cx), Y = Pix.w(this.y + this.h) + (this.landT > 0 ? 1 : 0) + hover;
      const flat = Pix.flat;

      this.talent.drawBack(g);
      g.save();
      g.translate(X, Y);
      if (this.dead && !flat) g.rotate(-this.facing * Math.round(Math.min(1.45, this.deadT * 3.2) / (Math.PI / 8)) * (Math.PI / 8));
      g.scale(this.facing * s, s);
      if (blink) g.globalAlpha = 0.4;
      if (this.talent.invisible) g.globalAlpha = 0.22 + 0.08 * Math.sin(this.animT * 9);
      // drakenvleugels achter het lijf
      if (this.cls.flies) {
        const k = this.dead ? 1 : [0, 1, 2, 1][Math.floor(this.wingT * (this.onGround ? 4 : 10)) % 4];
        const w = FL.Sprites.get('wing' + k);
        g.drawImage(w.img, -6 - w.ox, -22 - w.oy);
        g.save();
        g.scale(-1, 1);
        g.globalAlpha *= 0.85;
        g.drawImage(w.img, -2 - w.ox, -23 - w.oy);
        g.restore();
      }
      // wokspatel achter het lijf bij rust/rennen, ervoor bij aanvallen
      const sp = FL.Sprites.get('spatula');
      const front = this.anim === 'attack' || this.anim === 'down' || this.anim === 'dash' || this.anim === 'cast';
      const weapon = () => {
        g.save();
        g.translate(spr.hand.x, spr.hand.y);
        // STEREO_BLIND: geen tussenhoeken, alleen platte kwartslagen
        const step = flat ? Math.PI / 2 : Math.PI / 8;
        g.rotate(Math.round(this.weaponAngle() / step) * step);
        g.drawImage(sp.img, -sp.ox, -sp.oy);
        if (this.flashT > 0) g.drawImage(sp.white, -sp.ox, -sp.oy);
        g.restore();
      };
      if (!front) weapon();
      g.drawImage(spr.img, -spr.ox, -spr.oy);
      if (this.flashT > 0) g.drawImage(spr.white, -spr.ox, -spr.oy);
      this.drawAccessory(g, spr);
      if (front) weapon();
      g.restore();

      this.talent.drawFront(g);
      this.drawAttackFx(g);
    }

    // Klasse-kenmerken op het hoofd (lokale sprite-ruimte, voeten = oorsprong).
    drawAccessory(g, spr) {
      const c = this.heir.classId;
      // hoofdmidden = (1, -24) t.o.v. de voeten; bob volgt de romp in de pose
      const bob = { idle: Math.floor(this.animT * 5) % 4 >= 2 ? 1 : 0, jump: -1, down: -1, dash: 1 }[this.anim] || 0;
      const lean = { run: 1, attack: 1, dash: 2, hurt: -1 }[this.anim] || 0;
      const hy = -24 + bob;
      let name = null, lift = 5;
      if (c === 'kroketkrijger' && this.heir.upgraded) name = 'kingCrown';
      else if (c === 'vlekgeest' && this.heir.upgraded) name = 'lichCrown';
      else if (c === 'wokshinobi') { name = 'headband'; lift = 2; }
      else if (c === 'corgiverrader') { name = 'corgiEars'; lift = 4; }
      if (!name) return;
      const a = FL.Sprites.get(name);
      g.drawImage(a.img, 1 + lean - a.ox, hy - a.oy - lift);
    }

    drawAttackFx(g) {
      if (this.atkT <= 0 || !this.atkType) return;
      const Pix = FL.Pix;
      const prog = 1 - this.atkT / PHYS.attackActive;
      const k = Math.min(3, Math.floor(prog * 4));
      if (this.atkType === 'slash') {
        const R = Pix.w(PHYS.slashRadius * this.scale * this.stats.reachMult);
        const dir = this.mods.flexible ? this.facing : this.atkDir;
        Pix.draw(g, FL.Sprites.slash(R, k, false), this.cx, this.cy - 4, { flip: dir < 0 });
      } else {
        Pix.draw(g, FL.Sprites.slash(Pix.w(42 * this.scale), k, true), this.cx, this.y + this.h - 6);
      }
    }

    debugDraw(g) {
      const w = FL.Pix.w;
      g.strokeStyle = '#00ff66';
      g.lineWidth = 1;
      g.strokeRect(w(this.x) + 0.5, w(this.y) + 0.5, w(this.w), w(this.h));
      if (this.atkType === 'slash' && this.atkT > 0) {
        const R = PHYS.slashRadius * this.scale * this.stats.reachMult;
        g.strokeStyle = '#ff3366';
        g.beginPath();
        const a0 = -Math.PI / 2 + (this.atkDir < 0 ? Math.PI : 0);
        g.arc(w(this.cx), w(this.cy - 4), w(R), a0, a0 + Math.PI);
        g.stroke();
      } else if (this.atkType === 'down' && this.atkT > 0) {
        g.strokeStyle = '#ff3366';
        g.strokeRect(w(this.x - 10 * this.scale) + 0.5, w(this.y + this.h - 8) + 0.5, w(this.w + 20 * this.scale), w(46 * this.scale));
      }
    }
  }

  FL.Player = Player;
})(window.FL = window.FL || {});
