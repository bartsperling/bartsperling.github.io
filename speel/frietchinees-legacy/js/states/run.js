// Frietchinees Legacy — states/run.js
// CASTLE_RUN: actieve platformer-gameplay. Elke run genereert de CastleGenerator een nieuw kasteel
// (Mayonaiseslot, Frietofjord, Frituurpsychose-Tempel, Frikandellengevangenis). Kamers worden bij het
// eerste bezoek opgebouwd en onthouden (kapotte meubels blijven kapot, verslagen vijanden blijven
// weg, geopende kisten blijven open). Deuren leiden met een korte zwarte overgang naar de volgende
// kamer; Frietportalen en baasdeuren zijn via de grote kaart met elkaar verbonden.
(function (FL) {
  'use strict';
  const U = FL.U;
  const I = FL.Input;
  const D = FL.Draw;
  const Pix = FL.Pix;

  // Shader-preview (F4) — demonstreert de PostFX-uniforms die de traits in oplevering 3 gebruiken.
  const FX_PREVIEW = [
    { name: 'uit', fx: {} },
    { name: 'NEARSIGHTED', fx: { near: 1 } },
    { name: 'FARSIGHTED', fx: { far: 1 } },
    { name: 'COLOR_BLIND', fx: { gray: 1 } },
    { name: 'NOSTALGIC', fx: { sepia: 1 }, nostalgic: true },
    { name: 'VERTIGO', fx: { flip: true } },
    { name: 'DONKERE ZONE', fx: { dark: 1, lightR: 120 } }
  ];
  const TRANS = 0.13;
  const CI_GO = 0.45;   // laatste stukje van de uitdagingsintro: "Daar gaan we!"
  const WARP = 0.32;
  const BIOME_ORDER = 'CJMG';

  class RunState {
    // Gedeelde velden van een run (ook gebruikt door het voorhof, MANOR_HUB).
    initCommon(params) {
      this.heir = (params && params.heir) || FL.Heirs.founder(1);
      this.camera = new FL.Camera(FL.Game.VW, FL.Game.VH);
      this.ambient = new FL.Parallax.Ambient();
      this.particles = new FL.Particles();
      this.proj = new FL.ProjectileSystem(this);
      this.rooms = {};
      this.floaters = [];
      this.gold = 0;
      this.kills = 0;
      this.killLog = {};
      this.time = 0;
      this.timeStop = 0;
      this.hitstopT = 0;
      this.dialog = null;
      this.pause = null;
      this.mapOpen = false;
      this.deathT = -1;
      this.leaving = false;
      this.banner = null;
      this.flash = 0;
      this.fxPreview = 0;
      this.showHelp = false;
      this.trans = null;
      this.testMode = true;
      this.roomsSeen = 0;
      this.mapMode = 'view';
      this.teleSel = 0;
      this.teleList = [];
      this.biomeCode = null;
      this.challenge = null;
      this.runesFound = [];
      this.blueprintsFound = [];
      this.openedKeys = [];
      this.panel = null;
      // meta-progressie: landgoed, uitrusting, runen
      const save = FL.Save.load() || FL.Save.fresh();
      this.meta = FL.Meta.totals(save);
      this.curse = this.meta.curse;
      // Nieuw Spel+: elke doorgespeelde ronde maakt het kasteel 50% zwaarder
      this.ngPlus = save.ngPlus || 0;
      if (this.ngPlus) this.curse *= 1 + 0.5 * this.ngPlus;
      // kasteelniveau: vijanden groeien mee met het landgoed (oplevering 8)
      this.lvl = FL.Meta.castleScale(save);
      // v1.2: de zegels op de Bunkerpoort gelden alleen voor deze erfgenaam, deze run. Valt hij, dan staan de
      // Vettige Vier weer op: je moet ze altijd alle vier verslaan voor de Bunker opengaat.
      this.bossesBeaten = {};
      this.boss = null;
      this.bossIntro = null;
      this.arenaFrom = null;
      this.victoryT = -1;
      // samen spelen (v1.3): alle spelers van deze run; this.player is wie er "aan de beurt" is (standaard speler 1)
      this.players = [];
      this.p1 = null;
      this.scene = null;       // lopende cutscene (eindbaas, v1.2)
      this.buffT = -1;         // aftellen tot de buff-keuze na een verslagen baas
      this.buffs = [];
      if (FL.Extras) FL.Extras.initRun(this);
      return save;
    }

    enter(params) {
      const save = this.initCommon(params);
      // De Architect: hetzelfde kasteel als de vorige run, de toen geopende kisten blijven leeg,
      // en Bamibrokbram houdt 40% van al het goud dat je vindt.
      const A = save.architect;
      // nieuwe run, schone poort (save.bossesDefeated houdt alleen de zegels van de lopende run bij)
      if ((save.bossesDefeated || []).length) FL.Save.update((s) => { s.bossesDefeated = []; });
      this.locked = !!(params && params.architect && A.locked && A.seed);
      this.preOpened = new Set(this.locked ? A.opened || [] : []);
      this.goldTax = this.locked ? FL.Meta.ARCHITECT_GOLD : 1;

      // nieuw kasteel per run (een vaste seed kan worden meegegeven, bv. voor de Architect)
      this.seed = this.locked ? A.seed >>> 0 : ((params && params.seed) >>> 0) || ((Math.random() * 0xffffffff) >>> 0) || 1;
      this.castle = FL.CastleGen.generate(this.seed);
      // v1.1: waar staan de winkel, de geheime kamer en (soms) het rare mannetje?
      if (FL.Extras) FL.Extras.plan(this.castle);

      FL.Audio.setNostalgic(false);
      this.loadRoom(this.castle.start);
      const ps = this.room.spawns.find((sp) => sp.type === 'player') || { x: 320, y: 480 };
      this.player = new FL.Player(this, this.heir, ps.x, ps.y);
      this.p1 = this.player;
      this.players = [this.player];
      this.syncCoop(true);
      this.camera.snap(this.camTarget(), this.room);
      for (const e of this.entities) if (e.onRoomEnter) e.onRoomEnter(this);
      FL.TraitSystem.onRunEnter(this);
      // Bamibrok-Delver: alle kisten van het kasteel staan meteen op de kaart
      this.chestHints = this.player.talent.id === 'frituurlamp' ? this.scanChests() : null;
    }

    exit() {
      I.use(null);
      FL.TraitSystem.onRunExit(this);
    }

    // Tel per kamer de kisten (zonder de kamer te renderen of te bevolken).
    scanChests() {
      const out = {};
      for (const id of this.castle.order) {
        if (this.rooms[id]) continue;
        const room = FL.CastleGen.buildRoom(this.castle, id, true);
        out[id] = room.spawns.filter((sp) => sp.type === 'chest' || sp.type === 'fairy').length;
      }
      return out;
    }

    // ---------- samen spelen (v1.3) ----------
    // Twee of drie spelers delen één scherm. Bijna alle spelcode kijkt naar `this.player`; daarom wisselt
    // de run die steeds om: tijdens de beurt van een speler is het die speler, en voor elke vijand, munt of
    // val de dichtstbijzijnde levende speler. Buiten de beurten is het weer speler 1 (HUD, dialogen).
    allPlayers() { return this.players && this.players.length ? this.players : [this.player]; }
    living() { return this.allPlayers().filter((p) => !p.dead); }
    get multi() { return !!(this.players && this.players.length > 1); }
    leader() { return this.living()[0] || this.p1 || this.player; }
    targetFor(e) {
      let best = null, bd = Infinity;
      const ex = e.x + (e.w || 0) / 2, ey = e.y + (e.h || 0) / 2;
      for (const p of this.players) {
        if (p.dead) continue;
        const d = Math.abs(p.cx - ex) + Math.abs(p.cy - ey);
        if (d < bd) { bd = d; best = p; }
      }
      return best || this.p1;
    }
    // Waar de camera naar kijkt: het midden van de groep, maar de voorste levende speler blijft altijd in beeld.
    camTarget() {
      const L = this.living();
      if (L.length <= 1) return L[0] || this.p1 || this.player;
      const lead = L[0];
      let x = 0, y = 0;
      for (const p of L) { x += p.cx; y += p.cy; }
      x /= L.length;
      y /= L.length;
      const mx = this.camera.w / 2 - 160, my = this.camera.h / 2 - 140;
      return { cx: U.clamp(x, lead.cx - mx, lead.cx + mx), cy: U.clamp(y, lead.cy - my, lead.cy + my), facing: 0.001 };
    }
    // Spelers erbij of eraf, ook midden in een run (controller aangemeld, iemand met een code binnen of weg).
    syncCoop(silent) {
      if (this.hub || !FL.Coop || !this.p1) return;
      const want = FL.Coop.active();
      if (!want.length && this.players.length === 1) { this.p1.device = null; return; }
      for (const p of this.players.slice(1)) {
        if (want.includes(p.slot)) continue;
        this.players.splice(this.players.indexOf(p), 1);
        this.particles.smoke(p.cx, p.cy, 6);
        FL.Audio.sfx('ghostPop');
        this.showBanner((p.slot.name || 'Speler ' + p.nr) + ' is weg', 'Verder met ' + (this.players.length === 1 ? 'één speler.' : this.players.length + ' spelers.'), '#c9b98a', 2.6);
        if (!this.living().length && this.deathT < 0) this.deathT = 0;
      }
      for (const s of want) {
        if (this.players.some((p) => p.slot === s)) continue;
        const L = this.leader();
        const p = new FL.Player(this, s.heir, L.cx, L.y + L.h);
        p.slot = s;
        p.nr = s.nr;
        p.device = s.device;
        p.facing = L.facing;
        p.iframes = 2;
        p.tagT = 6;
        this.players.push(p);
        this.players.sort((a, b) => a.nr - b.nr);
        if (!silent) {
          FL.Audio.sfx('fairyUnlock');
          this.particles.ring(p.cx, p.cy, FL.Coop.color(p.nr), 6, 70, 0.45);
          this.particles.smoke(p.cx, p.cy, 5);
          this.showBanner((s.name || 'Speler ' + p.nr) + ' doet mee!', 'Speler ' + p.nr + ' - ' + FL.Heirs.className(s.heir) + '. Nieuwe kamers worden zwaarder.', FL.Coop.color(p.nr), 3.6);
        }
      }
      this.p1.nr = 1;
      this.p1.device = this.players.length > 1 ? FL.Coop.p1 : null;
    }
    // Wie uit beeld raakt, wordt na een tel bij de voorste speler neergezet.
    regroup(dt) {
      const L = this.living();
      if (L.length < 2) return;
      const lead = L[0], cam = this.camera;
      for (const p of L) {
        if (p === lead) continue;
        const out = p.cx < cam.x - 12 || p.cx > cam.x + cam.w + 12 || p.cy < cam.y - 80 || p.cy > cam.y + cam.h + 60;
        p.offT = out ? (p.offT || 0) + dt : 0;
        if (p.offT > 0.8) this.bringTo(p, lead);
      }
    }
    bringTo(p, to) {
      this.particles.smoke(p.cx, p.cy, 4);
      p.x = U.clamp(to.cx - p.w / 2, 40, this.room.pw - 40 - p.w);
      p.y = to.y + to.h - p.h;
      p.vx = 0;
      p.vy = 0;
      p.dashT = 0;
      p.offT = 0;
      p.tagT = 2.5;
      p.iframes = Math.max(p.iframes, 0.8);
      this.particles.ring(p.cx, p.cy, FL.Coop ? FL.Coop.color(p.nr) : '#ffffff', 4, 46, 0.3);
    }
    // Gevallen medespelers staan weer op (nieuwe kamer, of als de baas valt) met een kwart van hun HP.
    reviveFallen() {
      if (!this.multi) return;
      const lead = this.leader();
      if (!lead || lead.dead) return;
      for (const p of this.players) {
        if (!p.dead) continue;
        p.dead = false;
        p.deadT = 0;
        p.cause = null;
        p.hp = Math.max(1, Math.round(p.stats.maxHP * 0.25));
        p.hpGhost = p.hp;
        p.hurtLockT = 0;
        p.iframes = 2;
        this.bringTo(p, lead);
        p.tagT = 4;
        this.floatText(p.cx, p.y - 16, 'TERUG!', FL.Coop.color(p.nr));
        FL.Audio.sfx('fairyUnlock');
      }
    }

    // ---------- kamers ----------
    roomRec(id) {
      if (!this.rooms[id]) {
        // arena's van de eindbazen zitten niet in de kasteelplattegrond: 'arena:' + bioomcode
        const room = id.startsWith('arena:') ? FL.Bosses.buildArena(this, id.slice(6)) : FL.CastleGen.buildRoom(this.castle, id);
        const rec = { id, room, entities: [], visited: false, chests: 0 };
        this.rooms[id] = rec;
        const prevRoom = this.room;
        this.room = room;
        for (const sp of room.spawns) {
          if (sp.type === 'player') continue;
          sp.key = id + ':' + sp.tx + ',' + sp.ty;
          const e = FL.Ent.create(this, sp);
          if (!e) continue;
          rec.entities.push(e);
          // Nieuw Spel+: een deel van de vijanden is "Gefrituurd" (12% + 6% per ronde, vast per kasteel)
          if (this.ngPlus && e instanceof FL.Ent.Enemy && !(e instanceof FL.Bosses.Boss) && e.makeElite &&
              (FL.hash2(sp.tx * 31 + sp.ty, U.hashString(id), this.seed | 0) % 1000) / 1000 < Math.min(0.4, 0.06 + 0.06 * this.ngPlus)) e.makeElite();
          // Architect: kisten die in een vorige run met dit kasteel al open gingen, blijven leeg
          if (this.preOpened && this.preOpened.has(sp.key) && e.markEmpty) {
            e.markEmpty();
            continue;
          }
          if (sp.type === 'chest' || sp.type === 'fairy') rec.chests++;
        }
        this.room = prevRoom;
      }
      return this.rooms[id];
    }

    loadRoom(id) {
      const rec = this.roomRec(id);
      this.cur = rec;
      this.room = rec.room;
      this.entities = rec.entities;
      if (!rec.visited) {
        rec.visited = true;
        this.roomsSeen++;
      }
      this.particles.list.length = 0;
      this.proj.list = this.proj.list.filter((p) => p.team === 'player' && (p.kind === 'sambal' || p.kind === 'zaag'));
      // buiten een arena is er geen baas (HP-balk en titelkaart weg)
      if (!this.room.arena) { this.boss = null; this.bossIntro = null; }
      this.scene = null;
      // uitdagingskisten beginnen bij elke binnenkomst opnieuw te tellen
      this.challenge = null;
      this.challengeIntro = null;
      if (this.player) for (const e of this.entities) if (e.onRoomEnter) e.onRoomEnter(this);
      // een nieuw bioom: titelbanner en eigen muziek
      const b = this.room.biome;
      if (b && b.code !== this.biomeCode) {
        this.biomeCode = b.code;
        this.showBanner(b.name.toUpperCase(), b.sub, b.color, 3.4);
        FL.Audio.sfx('banner');
        if (this.room.music) FL.Audio.playMusic(this.room.music);
      }
    }

    // ---------- reizen via Frietportalen en baasdeuren ----------
    // Ontdekte bestemmingen: bezochte teleporterkamers en baasvoorkamers, gesorteerd per bioom.
    teleTargets() {
      const out = [];
      for (const id of this.castle.order) {
        const def = this.castle.rooms[id];
        const rec = this.rooms[id];
        if (!rec || !rec.visited) continue;
        const tele = def.tags.includes('tele'), boss = def.tags.includes('boss');
        if (!tele && !boss) continue;
        const b = FL.Biomes.byCode[def.biome];
        out.push({ id, kind: tele ? 'tele' : 'boss', biome: def.biome, label: (tele ? 'Frietportaal' : 'Baasdeur') + ' - ' + b.name });
      }
      out.sort((a, b) => BIOME_ORDER.indexOf(a.biome) - BIOME_ORDER.indexOf(b.biome) || (a.kind === 'tele' ? -1 : 1));
      return out;
    }
    // Staat de speler bij een reispunt? (in een teleporterkamer of baasvoorkamer)
    atTravelPoint() {
      if (this.room.arena) return false;
      const tags = this.castle.rooms[this.cur.id].tags;
      return tags.includes('tele') || tags.includes('boss');
    }
    openMap(tele) {
      this.mapOpen = true;
      this.mapT = 0;
      this.mapMode = tele || this.atTravelPoint() ? 'tele' : 'view';
      this.teleList = this.teleTargets();
      const here = this.teleList.findIndex((d) => d.id === this.cur.id);
      this.teleSel = Math.max(0, here);
      FL.Audio.sfx('menuSelect');
    }
    openTeleportMap() { this.openMap(true); }

    updateMap(dt) {
      this.mapT += dt;
      if (I.pressed('map') || I.pressed('back') || I.pressed('pause') || (this.mapMode !== 'tele' && I.pressed('confirm'))) {
        this.mapOpen = false;
        FL.Audio.sfx('menuBack');
        return;
      }
      if (this.mapMode !== 'tele' || !this.teleList.length) return;
      const n = this.teleList.length;
      if (I.pressed('left') || I.pressed('up')) { this.teleSel = (this.teleSel + n - 1) % n; FL.Audio.sfx('menuMove'); }
      if (I.pressed('right') || I.pressed('down')) { this.teleSel = (this.teleSel + 1) % n; FL.Audio.sfx('menuMove'); }
      if (I.pressed('confirm')) {
        const dest = this.teleList[this.teleSel];
        this.mapOpen = false;
        if (dest.id === this.cur.id) { FL.Audio.sfx('menuBack'); return; }
        FL.Audio.sfx('teleport');
        this.particles.burst(this.player.cx, this.player.cy, { n: 24, speed: [60, 220], life: [0.3, 0.7], size: [2, 4], size2: 1, color: ['#8ad0ff', '#fff6c0', '#ffd23f'], glow: true, gravity: -200 });
        this.trans = { t: 0, phase: 'out', warp: dest.id, dur: WARP };
      }
    }

    doWarp(id) {
      this.loadRoom(id);
      const p = this.player;
      const target = this.room.arena ? null : this.entities.find((e) => e instanceof FL.Ent.Teleporter) || this.entities.find((e) => e instanceof FL.Ent.BossDoor) || this.entities.find((e) => e instanceof FL.Ent.BunkerGate);
      const ps = this.room.arena && this.room.spawns.find((sp) => sp.type === 'player');
      if (ps) {
        p.x = ps.x - p.w / 2;
        p.y = ps.y - p.h;
        p.facing = 1;
      } else if (target) {
        p.x = target.cx - p.w / 2 + (target instanceof FL.Ent.BossDoor ? -90 : 0);
        p.y = target.y + target.h - p.h;
      } else {
        p.x = this.room.pw / 2 - p.w / 2;
        p.y = this.room.ph - 3 * this.room.T - p.h;
      }
      p.vx = 0;
      p.vy = 0;
      p.coyote = 0;
      p.dashT = 0;
      p.atkT = 0;
      p.atkType = null;
      // medespelers reizen mee (en wie gevallen was, staat weer op)
      this.reviveFallen();
      let k = 0;
      for (const q of this.allPlayers()) {
        if (q === p) continue;
        k++;
        q.x = U.clamp(p.x - 22 * k, 40, this.room.pw - 40 - q.w);
        q.y = p.y;
        q.vx = 0; q.vy = 0; q.coyote = 0; q.dashT = 0; q.atkT = 0; q.atkType = null;
      }
      this.camera.snap(this.camTarget(), this.room);
      this.arrive();
      FL.Audio.sfx('warp');
      this.particles.burst(p.cx, p.cy, { n: 28, speed: [80, 260], life: [0.3, 0.8], size: [2, 4], size2: 1, color: ['#8ad0ff', '#fff6c0', '#ffd23f'], glow: true });
      this.particles.ring(p.cx, p.cy, '#8ad0ff', 6, 60, 0.35);
    }

    // ---------- eindbazen (oplevering 6) ----------
    // Door de baasdeur (of de Bunkerpoort) naar de arena van de baas.
    enterArena(code) {
      if (this.trans) return;
      this.arenaFrom = this.cur.id;
      delete this.rooms['arena:' + code];
      // geen bioom-banner in de arena: de baas krijgt zijn eigen titelkaart
      this.biomeCode = code === 'X' ? 'X' : this.room.biome && this.room.biome.code;
      FL.Audio.sfx('bossDoor');
      FL.Audio.stopMusic && FL.Audio.stopMusic();
      this.shake(4, 0.4);
      this.trans = { t: 0, phase: 'out', warp: 'arena:' + code, dur: 0.6 };
    }
    // Na de overwinning: via het Frietportaal terug naar de voorkamer.
    leaveArena() {
      if (this.trans || !this.arenaFrom) return;
      this.trans = { t: 0, phase: 'out', warp: this.arenaFrom, dur: WARP, back: true };
      this.arenaFrom = null;
    }
    // De baas wordt wakker: titelkaart, baasmuziek en de HP-balk.
    startBoss(boss) {
      this.boss = boss;
      this.bossIntro = { name: boss.name, title: boss.title, color: boss.color, t: 0 };
      this.banner = null;
      FL.Audio.sfx('bossIntro');
      FL.Audio.playMusic(this.room.arena === 'X' ? 'finale' : 'boss');
    }
    // Een van de Vettige Vier is verslagen: zegel op de Bunkerpoort, gouden regen, weg terug.
    onBossDefeated(boss) {
      const code = this.room.arena;
      this.boss = null;
      this.bossesBeaten[code] = true;
      FL.Save.update((s) => { if (!s.bossesDefeated.includes(code)) s.bossesDefeated.push(code); });
      FL.Audio.sfx('bossWin');
      this.flash = 0.8;
      const lg = (this.lvl && this.lvl.gold) || 1;
      const v = Math.round(25 * (this.room.enemyScale || 1) * lg);
      this.spawnCoins(boss.cx, boss.cy, 26, v, 1.6);
      this.spawnCoins(boss.cx, boss.cy, 4, Math.round(100 * lg), 1.4);
      const left = 4 - ['C', 'J', 'M', 'G'].filter((c) => this.bossesBeaten[c]).length;
      this.showBanner(boss.name.toUpperCase() + ' VERSLAGEN', left ? 'Er brandt een zegel op de Bunkerpoort. Nog ' + left + ' te gaan.' : 'Alle vier de zegels branden. De Bunkerpoort gaat open!', boss.color, 4.5);
      this.entities.push(new FL.Bosses.ArenaExit(this, this.room.pw / 2));
      // v1.2: een van de Vettige Vier verslaan levert een buff naar keuze op, voor de rest van deze run
      this.buffT = 2.4;
      this.reviveFallen();
      const b = this.room.biome;
      setTimeout(() => { if (FL.Game.state === this && b && b.music) FL.Audio.playMusic(b.music); }, 2600);
    }
    // Krudebulk is gevallen: de Mega-Mosterdkroket is terug. Even nagenieten, dan het einde.
    onFinalVictory(boss) {
      this.boss = null;
      this.victoryT = 0;
      this.flash = 1;
      FL.Audio.sfx('bossWin');
      FL.Audio.stopMusic && FL.Audio.stopMusic();
      this.showBanner('DE MEGA-MOSTERDKROKET IS TERUG!', 'Krudebulk smelt weg. Frietopolis is gered. (Er is wel een hap uit.)', '#ffd23f', 5);
      this.spawnCoins(boss.cx, boss.cy, 30, Math.round(40 * (this.room.enemyScale || 1)), 1.8);
      this.player.iframes = 99;
    }
    // Wordt door de Bunkerpoort aangeroepen als alle zegels branden.
    enterBunker() { this.enterArena('X'); }

    // Generieke panelen (schaakpartij met het rare mannetje, de stations op het voorhof).
    openPanel(p) { this.panel = p; }
    closePanel() { this.panel = null; }

    // Controleer of de speler door een deuropening de kamer verlaat.
    checkExit(who) {
      const p = who || this.player, r = this.room;
      let side = null;
      if (p.cx < 0) side = 'L';
      else if (p.cx > r.pw) side = 'R';
      else if (p.y < -6) side = 'T';
      else if (p.y + p.h > r.ph + 6) side = 'B';
      if (!side) return;
      const T = r.T;
      for (const d of r.doors) {
        if (d.side !== side) continue;
        const inside = side === 'L' || side === 'R'
          ? Math.floor(p.cy / T) >= d.t0 - 1 && Math.floor(p.cy / T) <= d.t1 + 1
          : Math.floor(p.cx / T) >= d.t0 - 1 && Math.floor(p.cx / T) <= d.t1 + 1;
        if (inside) {
          this.trans = { t: 0, phase: 'out', door: d, who: p };
          FL.Audio.sfx('door');
          return;
        }
      }
    }

    doTransition(d, who) {
      const from = this.room;
      const rec = this.roomRec(d.to);
      const to = rec.room;
      const e = FL.CastleGen.matchDoor(this.castle, from.id, d);
      const p = who || this.player;
      const T = from.T;
      this.loadRoom(d.to);
      if (!e) {
        const ps = to.spawns.find((sp) => sp.type === 'player') || { x: to.pw / 2, y: to.ph - 96 };
        p.x = ps.x - p.w / 2;
        p.y = ps.y - p.h;
      } else if (d.side === 'R' || d.side === 'L') {
        p.x = d.side === 'R' ? 10 : to.pw - 10 - p.w;
        p.y = (e.t1 + 1) * T - p.h;
        p.vy = Math.min(0, p.vy);
      } else {
        const off = p.x - d.t0 * T;
        p.x = U.clamp(e.t0 * T + off, e.t0 * T, (e.t1 + 1) * T - p.w);
        if (d.side === 'T') {
          p.y = to.ph - p.h - 4;
          p.vy = Math.min(p.vy, -760);
          p.jumping = false;
        } else {
          p.y = 8;
        }
      }
      p.coyote = 0;
      p.dashT = 0;
      p.atkT = 0;
      p.atkType = null;
      // gaat er één door de deur, dan gaat iedereen mee (en wie gevallen was, staat weer op)
      this.reviveFallen();
      for (const q of this.allPlayers()) {
        if (q === p) continue;
        q.x = p.x; q.y = p.y; q.vx = 0; q.vy = p.vy; q.jumping = false;
        q.coyote = 0; q.dashT = 0; q.atkT = 0; q.atkType = null;
      }
      this.camera.snap(this.camTarget(), to);
      this.arrive();
    }

    // ---------- API voor entiteiten/speler/spreuken ----------
    hittables() { return this.entities.filter((e) => e.hurtable && !e.dead && !e.remove); }
    pogoTargets() { return this.entities.filter((e) => (e.pogoable || e.hurtable) && !e.dead && !e.remove); }
    hitstop(t) { this.hitstopT = Math.max(this.hitstopT, t); }
    shake(i, d) { this.camera.shake(i, d); }
    startTimeStop(sec) { this.timeStop = Math.max(this.timeStop, sec); }

    damageEntity(e, h) {
      const wasAlive = !e.dead;
      const dealt = e.takeHit(h, this);
      if (dealt == null) return;
      this.floatNumber(e.cx, e.y, dealt, h.crit ? '#ffd23f' : '#ffffff', h.crit, false);
      if (h.crit && FL.Settings.damageNumbers) this.floaters.push({ x: e.cx, y: e.y - 16, vy: -70, t: 0, life: 0.7, text: 'KNISPER!', color: '#ffb020', crit: false });
      FL.Audio.sfx(h.crit ? 'crit' : 'hit');
      if (wasAlive && e.dead && e.countsAsKill) {
        this.kills++;
        this.killLog[e.name] = (this.killLog[e.name] || 0) + 1;
        this.player.onKill(e);
      }
    }

    floatNumber(x, y, n, color, crit, isPlayer) {
      if (!FL.Settings.damageNumbers && !isPlayer) return;
      this.floaters.push({ x: x + U.rand(-8, 8), y, vy: -110, t: 0, life: 0.85, text: String(n) + (crit ? '!' : ''), color, crit: !!crit });
    }
    floatText(x, y, text, color) {
      this.floaters.push({ x, y, vy: -60, t: 0, life: 1.3, text, color: color || '#f3efe2', crit: false });
    }

    spawnCoins(x, y, n, value, power) {
      for (let i = 0; i < n; i++) this.entities.push(new FL.Ent.GoldCoin(this, x, y, value, power));
    }
    spawnPickup(x, y, kind) {
      this.entities.push(new FL.Ent.Pickup(this, x, y, kind));
    }
    addGold(v) {
      const amount = Math.max(1, Math.round(v * this.player.stats.goldMult * (this.goldTax || 1)));
      this.gold += amount;
      FL.Audio.sfx('coin');
      this.floatText(this.player.cx, this.player.y - 8, '+' + amount, '#ffd23f');
    }
    onChestOpened(e) {
      this.cur.chests = Math.max(0, this.cur.chests - 1);
      if (e && e.key && !this.openedKeys.includes(e.key)) this.openedKeys.push(e.key);
    }
    // Een kist kan een blauwdruk bevatten (brons 25%, zilver 60%); de tier hangt af van het bioom.
    rollBlueprint(chest) {
      const chance = chest.tier === 'zilver' ? 0.6 : 0.25;
      if (Math.random() > chance) return null;
      const code = (this.room.biome && this.room.biome.code) || 'C';
      const it = FL.Equipment.award(FL.Equipment.BIOME_TIERS[code] || [1, 3]);
      if (!it) return null;
      this.blueprintsFound.push(it.id);
      this.showBanner('BLAUWDRUK: ' + it.name.toUpperCase(), 'Laat Bernard hem smeden op het voorhof (tier ' + it.tier + ').', it.color, 3.8);
      FL.Audio.sfx('rune');
      return it;
    }

    openDialog(speaker, lines, o) {
      this.dialog = new FL.UI.Dialog(speaker, lines, o);
    }

    findInteractable(who) {
      const p = who || this.player;
      for (const e of this.entities) {
        if (!e.interact || e.remove) continue;
        if (U.aabb(p, e.interactBox || e)) return e;
      }
      return null;
    }

    showBanner(title, sub, color, dur) {
      this.banner = { title, sub, color, t: 0, dur: dur || 3.2 };
    }

    fxPreviewName() { return FX_PREVIEW[this.fxPreview].name; }

    onPlayerDeath(p) {
      if (this.multi && this.living().length) {
        // medespelers leven nog: de run gaat door, de gevallene komt terug
        const naam = (p && p.slot && p.slot.name) || (p && p.nr > 1 ? 'Speler ' + p.nr : 'Speler 1');
        this.floatText(p.cx, p.y - 16, 'GEVALLEN!', '#ff6a6a');
        this.showBanner(naam + ' is gevallen', this.room.arena ? 'Staat weer op als de baas valt.' : 'Staat weer op in de volgende kamer, met een kwart HP.', '#ff8a6a', 3.4);
        return;
      }
      this.deathT = 0;
    }

    // Kaartgegevens voor minimap en kaartscherm.
    mapInfo() {
      const list = [];
      const SP = this.castle.specials;
      for (const id of this.castle.order) {
        const L = this.castle.rooms[id];
        const rec = this.rooms[id];
        const hint = this.chestHints && !rec ? this.chestHints[id] || 0 : 0;
        list.push({
          id, gx: L.gx, gy: L.gy, cw: L.cw, ch: L.ch, biome: L.biome,
          tele: L.tags.includes('tele'), boss: L.tags.includes('boss'), start: L.tags.includes('start'),
          visited: !!(rec && rec.visited) || !!this.mapRevealed, current: this.cur.id === id,
          shop: !!(SP && SP.shop && SP.shop.id === id),
          chests: rec ? rec.chests : hint, hinted: hint > 0, title: L.name, doors: L.doors
        });
      }
      const p = this.leader(), r = this.room;
      return {
        rooms: list,
        px: r.gx + p.cx / (FL.CELL_W * r.T),
        py: r.gy + p.cy / (FL.CELL_H * r.T)
      };
    }

    summary() {
      return {
        heir: this.heir,
        time: this.time,
        cause: this.player.cause || 'generic',
        gold: this.gold,
        kills: this.kills,
        killLog: this.killLog,
        place: this.room.title,
        rooms: this.roomsSeen,
        runes: (this.runesFound || []).slice(),
        blueprints: (this.blueprintsFound || []).slice(),
        opened: (this.openedKeys || []).slice(),
        locked: !!this.locked,
        seed: this.seed
      };
    }

    // ---------- update ----------
    update(dt) {
      if (I.pressed('debug')) FL.Game.debug = !FL.Game.debug;
      if (this.ambient && this.room && this.room.biome && !this.pause) this.ambient.update(dt, this.room.paletteId, this.camera);
      if (this.panel) {
        this.time += dt;
        this.updateFloaters(dt);
        this.camera.updateShake(dt);
        this.panel.update(dt);
        return;
      }
      if (this.pause) {
        this.pause.update(dt);
        return;
      }
      if (I.pressed('help')) this.showHelp = !this.showHelp;
      if (this.showHelp) {
        if (I.pressed('back') || I.pressed('pause')) this.showHelp = false;
        return;
      }
      if (this.mapOpen) {
        this.updateMap(dt);
        return;
      }
      if (I.pressed('pause') && this.deathT < 0 && !this.dialog) {
        this.pause = new FL.UI.PauseMenu(this);
        FL.Audio.sfx('menuSelect');
        return;
      }
      if (I.pressed('map') && this.deathT < 0 && !this.dialog && !this.trans) {
        this.openMap(false);
        return;
      }
      if (this.testMode && I.pressed('fxPreview')) {
        this.fxPreview = (this.fxPreview + 1) % FX_PREVIEW.length;
        const pv = FX_PREVIEW[this.fxPreview];
        FL.Audio.setNostalgic(!!pv.nostalgic || this.player.traits.sepia);
        this.showBanner('Shader-preview', pv.name, '#a8dcff', 1.8);
      }
      if (this.testMode && I.pressed('cycleSpell') && !this.player.dead) {
        const order = FL.SpellOrder;
        this.player.spellId = order[(order.indexOf(this.player.spellId) + 1) % order.length];
        const def = FL.SpellDefs[this.player.spellId];
        this.showBanner(def.name, def.mp + ' MP - ' + def.desc, def.color === '#fbf3d0' ? '#ffd23f' : def.color, 2.6);
        FL.Audio.sfx('menuSelect');
      }

      this.flash = Math.max(0, this.flash - dt * 2.5);
      if (this.bossIntro) {
        this.bossIntro.t += dt;
        if (this.bossIntro.t > FL.Bosses.INTRO + 0.4) this.bossIntro = null;
      }
      if (this.victoryT >= 0) {
        this.victoryT += dt;
        if (this.victoryT > 5.5 && !this.leaving) {
          this.leaving = true;
          const sum = this.summary();
          sum.victory = true;
          sum.cause = 'overwinning';
          FL.Game.change('ENDING_CREDITS', sum);
          return;
        }
      }
      if (this.banner) {
        this.banner.t += dt;
        if (this.banner.t > this.banner.dur) this.banner = null;
      }
      this.updateFloaters(dt);

      // deur-overgang
      if (this.trans) {
        const tr = this.trans;
        tr.t += dt;
        const dur = tr.dur || TRANS;
        if (tr.phase === 'out' && tr.t >= dur) {
          if (tr.warp) {
            this.doWarp(tr.warp);
            if (tr.back && this.room.music) FL.Audio.playMusic(this.room.music);
          } else this.doTransition(tr.door, tr.who);
          tr.phase = 'in';
          tr.t = 0;
        } else if (tr.phase === 'in' && tr.t >= dur) {
          this.trans = null;
        }
        if (tr.warp) this.particles.update(dt, this.room);
        return;
      }

      // cutscene (eindbaas): de erfgenaam staat stil, de camera volgt wie er aan het woord is
      if (this.scene) {
        this.updateScene(dt);
        return;
      }

      if (this.dialog) {
        this.dialog.update(dt);
        if (this.dialog.done) this.dialog = null;
        this.particles.update(dt, this.room);
        for (const e of this.entities) if (!e.freezable) e.update(dt);
        return;
      }

      if (this.hitstopT > 0) {
        this.hitstopT -= dt;
        this.camera.updateShake(dt);
        return;
      }

      // Uitdagingskist: eerst de uitleg, met de wereld in supertrage slowmotion en de erfgenaam stil.
      if (this.challengeIntro && this.deathT < 0) {
        this.updateChallengeIntro(dt);
        return;
      }

      let sdt = dt;
      if (this.deathT >= 0) {
        this.deathT += dt;
        sdt = dt * 0.4;
        if (this.deathT > 2.2 && !this.leaving) {
          this.leaving = true;
          FL.Game.change('DEATH_SCREEN', this.summary());
        }
      } else {
        this.time += dt;
      }
      if (this.timeStop > 0) this.timeStop = Math.max(0, this.timeStop - sdt);

      if (I.pressed('minimap') && !this.hub) {
        FL.Settings.bigMap = !FL.Settings.bigMap;
        FL.Save.saveSettings(FL.Settings);
        FL.Audio.sfx('menuMove');
      }
      if (this.deathT < 0) this.syncCoop(false);
      const P = this.allPlayers(), p1 = this.p1 || this.player, multi = P.length > 1;
      for (const p of P) {
        // elke speler met zijn eigen knoppen
        this.player = p;
        I.use(p.device);
        if (FL.Extras && this.deathT < 0) FL.Extras.updateRun(this, p === p1);
        p.update(sdt);
        if (p.tagT > 0) p.tagT -= sdt;
      }
      I.use(null);
      this.player = p1;
      FL.TraitSystem.update(this, sdt);
      const list = this.entities.slice();
      for (const e of list) {
        if (this.timeStop > 0 && e.freezable) continue;
        if (multi) this.player = this.targetFor(e);   // vijanden, munten en vallen kijken naar wie het dichtst bij is
        e.update(sdt);
      }
      this.player = p1;
      this.spikeEnemies(sdt);
      this.entities = this.entities.filter((e) => !e.remove);
      this.cur.entities = this.entities;
      this.proj.update(sdt);
      this.particles.update(sdt, this.room);
      if (multi) this.regroup(sdt);
      this.camera.follow(this.camTarget(), this.room, sdt);
      for (const p of P) if (!p.dead && !this.trans) this.checkExit(p);
    }

    updateScene(dt) {
      const sc = this.scene;
      this.time += dt;
      sc.update(dt);
      // de erfgenamen doen niks meer zelf: uitglijden, op de grond blijven staan, niet te raken
      for (const p of this.allPlayers()) {
        p.vx = U.approach(p.vx, 0, 1500 * dt);
        p.vy = Math.min(p.vy + 1900 * dt, 1100);
        p.dashT = 0;
        p.atkT = 0;
        p.atkType = null;
        p.hurtLockT = 0;
        p.iframes = Math.max(p.iframes, 0.6);
        FL.Physics.move(p, dt, this.room, {});
        p.animT += dt;
        p.updateAnim();
      }
      const p = this.leader();
      for (const e of this.entities.slice()) e.update(dt);
      this.entities = this.entities.filter((e) => !e.remove);
      this.cur.entities = this.entities;
      this.proj.update(dt);
      this.particles.update(dt, this.room);
      this.camera.follow(sc.focus || p, this.room, dt);
      if (sc.done) this.scene = null;
    }

    // Frietvorken (spikes) prikken ook vijanden die erin belanden (geduwd, gevallen of gesprongen).
    spikeEnemies(dt) {
      const room = this.room;
      for (const e of this.entities) {
        if (!(e instanceof FL.Ent.Enemy) || e.dead || e.remove || e.isBoss || e.noSpikes || !e.hurtable) continue;
        e.spikeCd = Math.max(0, (e.spikeCd || 0) - dt);
        if (e.spikeCd > 0 || !room.spikeOverlap(e.hitbox())) continue;
        e.spikeCd = 0.7;
        this.damageEntity(e, { dmg: Math.max(room.spikeDamage, Math.round(e.maxHp * 0.3)), crit: false, kbx: 0, kby: -200, srcX: e.cx, type: 'spikes' });
        if (!e.dead) e.vy = -360;
      }
    }

    // Net een kamer binnen: heel even onkwetsbaar (met een aflopend metertje), en vijanden die vlak bij
    // de deur staan wachten een tel, zodat je nooit meteen bij binnenkomst een klap krijgt.
    arrive() {
      const p = this.leader();
      if (!p || this.hub) return;
      const dur = 0.5 + ((this.meta && this.meta.roomGuard) || 0);
      for (const q of this.allPlayers()) {
        q.roomGuardT = dur;
        q.roomGuardMax = dur;
        q.offT = 0;
        if (this.multi) q.tagT = 3;
      }
      for (const e of this.entities) {
        if (!(e instanceof FL.Ent.Enemy) || e.isBoss || e.dead) continue;
        if (Math.abs(e.cx - p.cx) < 180 && Math.abs(e.cy - p.cy) < 130) e.stun = Math.max(e.stun || 0, dur + 0.4);
      }
    }

    updateChallengeIntro(dt) {
      const ci = this.challengeIntro;
      ci.t += dt;
      this.time += dt;
      // de uitleg blijft staan tot je zelf begint (Enter, aanvallen of springen); geen timer meer
      if (!ci.go) {
        if (ci.t > 0.6 && (I.pressed('confirm') || I.pressed('attack') || I.pressed('jump'))) {
          ci.go = true;
          ci.goT = 0;
          FL.Audio.sfx('menuSelect');
        }
      } else {
        ci.goT += dt;
      }
      if ((ci.go && ci.goT >= CI_GO) || ci.chest.state !== 'active' || this.player.dead) {
        this.challengeIntro = null;
        return;
      }
      // vijanden, vallen en deeltjes kruipen op 5% van de snelheid; de erfgenaam staat stil
      const sdt = dt * 0.05;
      for (const e of this.entities.slice()) e.update(sdt);
      this.entities = this.entities.filter((e) => !e.remove);
      this.cur.entities = this.entities;
      this.proj.update(sdt);
      this.particles.update(sdt, this.room);
      this.camera.follow(this.player, this.room, dt);
    }

    updateFloaters(dt) {
      for (const f of this.floaters) {
        f.t += dt;
        f.y += f.vy * dt;
        f.vy *= Math.exp(-3 * dt);
      }
      this.floaters = this.floaters.filter((f) => f.t < f.life);
    }

    // ---------- render ----------
    // Achtergrond achter de kamer (het voorhof tekent hier lucht, het kasteel en het landgoed).
    renderBack(g) {
      // het bioom-uitzicht in twee parallax-lagen, zichtbaar door de boogopeningen in de achtermuur
      FL.Parallax.draw(g, this.room, this.camera);
    }
    renderBackWorld() {}

    render(g, ui) {
      const cam = this.camera;
      this.renderBack(g);

      g.save();
      g.translate(-cam.px, -cam.py);
      this.renderBackWorld(g);
      this.room.draw(g);
      FL.Parallax.drawShafts(g, this.room, this.time);

      // licht van fakkels, kroonluchters en kandelaars (STEREO_BLIND: alles plat, geen gloed)
      if (!Pix.flat) {
        g.globalCompositeOperation = 'lighter';
        for (const e of this.entities) {
          if (!e.light) continue;
          const L = e.light();
          if (!L) continue;
          Pix.draw(g, Pix.light(L.r, L.color), L.x, L.y);
        }
        g.globalCompositeOperation = 'source-over';
      }

      const sorted = this.entities.slice().sort((a, b) => a.z - b.z);
      for (const e of sorted) if (e.z < 0) e.draw(g);
      let near = null;
      if (!this.dialog && !this.panel && !this.trans) {
        for (const q of this.allPlayers()) { if (!q.dead) near = this.findInteractable(q); if (near) break; }
      }
      for (const e of sorted) if (e.z >= 0) e.draw(g);
      // medespelers eerst, speler 1 bovenop; bij samen spelen een gekleurd pijltje boven ieders hoofd
      const PL = this.allPlayers();
      for (let i = PL.length - 1; i >= 0; i--) PL[i].draw(g);
      if (PL.length > 1 && FL.Coop) {
        for (const q of PL) {
          if (q.dead) continue;
          const X = Pix.w(q.cx), Y = Pix.w(q.y) - 5 - (Math.floor(this.time * 3) % 2);
          const col = FL.Coop.color(q.nr);
          g.fillStyle = Pix.OUT;
          g.fillRect(X - 3, Y - 4, 7, 3); g.fillRect(X - 2, Y - 1, 5, 2); g.fillRect(X - 1, Y + 1, 3, 2);
          g.fillStyle = col;
          g.fillRect(X - 2, Y - 3, 5, 2); g.fillRect(X - 1, Y - 1, 3, 2); g.fillRect(X, Y + 1, 1, 1);
          if (q.tagT > 0) D.text(g, 'P' + q.nr, X, Y - 13, { color: col, align: 'center' });
        }
      }
      this.proj.draw(g);
      this.particles.draw(g);
      FL.TraitSystem.drawWorld(g, this);
      if (near) FL.HUD.drawPrompt(g, near, this.time);
      for (const f of this.floaters) {
        const k = f.t / f.life;
        D.text(g, f.text, Pix.w(f.x), Pix.w(f.y), {
          color: f.color, align: 'center', baseline: 'middle', alpha: k > 0.7 ? (1 - k) / 0.3 : 1, raw: true,
          scale: f.crit && k < 0.18 ? 2 : 1
        });
      }
      if (FL.Game.debug) {
        this.player.debugDraw(g);
        g.strokeStyle = '#ffaa00';
        g.lineWidth = 1;
        for (const e of this.entities) {
          const b = e.hitbox ? e.hitbox() : e;
          g.strokeRect(Pix.w(b.x) + 0.5, Pix.w(b.y) + 0.5, Pix.w(b.w), Pix.w(b.h));
        }
        this.proj.debugDraw(g);
      }
      g.restore();

      // sfeerdeeltjes van het bioom (stof, mist, goudvonkjes, as, paarse vonken)
      if (this.ambient && this.room.biome) this.ambient.draw(g);
      // UI-thema van het bioom voor panelen en menu's
      FL.Draw.theme = this.room.biome ? this.room.paletteId : null;

      // deur-overgang: kort naar zwart en terug
      if (this.trans) {
        const k = Math.min(1, this.trans.t / (this.trans.dur || TRANS));
        D.dim(g, this.trans.phase === 'out' ? k : 1 - k, this.trans.warp ? '#0a1a2a' : '#000000');
      }

      // UI-laag
      FL.HUD.draw(ui, this);
      FL.UI.drawBanner(ui, this.banner);
      if (this.challengeIntro && !this.trans) FL.HUD.drawChallengeIntro(ui, this.challengeIntro);
      if (this.scene) this.scene.draw(ui);
      if (this.dialog) this.dialog.draw(ui);
      if (this.panel) this.panel.draw(ui);
      if (this.mapOpen) FL.HUD.drawMap(ui, this);
      if (FL.Game.debug) this.drawDebug(ui);
      if (this.showHelp) FL.HUD.drawHelp(ui);
      if (this.pause) this.pause.draw(ui);
      FL.Draw.theme = null;
    }

    drawDebug(ui) {
      const p = this.player;
      const lines = [
        `FPS ${FL.Game.fps.toFixed(0)}  PostFX ${FL.PostFX.mode}  kamer ${this.room.id} (${this.castle && this.castle.rooms[this.room.id] ? this.castle.rooms[this.room.id].tpl : 'arena'})  seed ${this.seed}`,
        `pos ${p.x.toFixed(0)},${p.y.toFixed(0)}  vel ${p.vx.toFixed(0)},${p.vy.toFixed(0)}`,
        `grond ${p.onGround ? 1 : 0} plank ${p.onOneWay ? 1 : 0} coyote ${p.coyote.toFixed(2)} buffer ${p.jumpBuf.toFixed(2)}`,
        `anim ${p.anim}  aanval ${p.atkType || '-'}  iframes ${p.iframes.toFixed(2)}`,
        `entiteiten ${this.entities.length}  proj ${this.proj.list.length}  particles ${this.particles.list.length}`
      ];
      D.panel(ui, 236, 196, 240, 70, { alpha: 0.92 });
      lines.forEach((l, i) => D.text(ui, l, 242, 202 + i * 12, { color: '#9fe07a', outline: false, raw: true }));
    }

    getFX() {
      // (bij samen spelen: de lichtcirkel hoort bij speler 1, of bij de voorste speler als die gevallen is)
      const p = this.multi && this.player.dead ? this.leader() : this.player, cam = this.camera;
      // CIP: ook geen pulserende rode rand bij weinig HP (je voelt niks)
      const lowHP = !p.traits.hideHP && p.hp > 0 && p.hp / p.stats.maxHP < 0.25;
      const fx = {
        player: [Pix.w(p.cx) - cam.px, Pix.w(p.cy) - cam.py],
        freeze: this.timeStop > 0 ? Math.min(1, this.timeStop / 0.4) : 0,
        hurt: p.hurtFx * 0.9 + (lowHP ? 0.2 + Math.sin(this.time * 6) * 0.08 : 0),
        flash: this.flash,
        vignette: 1.0
      };
      // TraitPostProcessing: shaders van de traits van deze erfgenaam (F4 kan ze in testmodus overschrijven)
      FL.TraitPostProcessing.apply(fx, p.traits);
      Object.assign(fx, FX_PREVIEW[this.fxPreview].fx);
      // donkere zone (Frikandellengevangenis): alleen een lichtcirkel rond de speler en de lampen
      if (this.room.dark && !fx.dark) {
        fx.dark = 1;
        fx.lightR = 125;
      }
      // de frituurlamp van de Bamibrok-Delver schijnt veel verder
      if (fx.dark && p.talent.lightR) fx.lightR = Math.max(fx.lightR, p.talent.lightR());
      if (fx.dark) {
        const px = fx.player[0], py = fx.player[1];
        const lights = [];
        for (const e of this.entities) {
          if (!e.light || e.remove) continue;
          const L = e.light();
          if (!L) continue;
          const x = Pix.w(L.x) - cam.px, y = Pix.w(L.y) - cam.py, r = L.r * 1.25;
          if (x < -r || y < -r || x > FL.Game.W + r || y > FL.Game.H + r) continue;
          lights.push([x, y, r, (x - px) * (x - px) + (y - py) * (y - py)]);
        }
        // medespelers dragen in het donker hun eigen lichtje
        for (const q of this.allPlayers()) {
          if (q === p || q.dead) continue;
          const x = Pix.w(q.cx) - cam.px, y = Pix.w(q.cy) - cam.py;
          lights.push([x, y, 110, 0]);
        }
        lights.sort((a, b) => a[3] - b[3]);
        fx.lights = lights.slice(0, 8);
      }
      return fx;
    }
  }

  FL.States = FL.States || {};
  FL.States.Run = RunState;
})(window.FL = window.FL || {});
