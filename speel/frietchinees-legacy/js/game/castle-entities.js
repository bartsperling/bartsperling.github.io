// Frietchinees Legacy — game/castle-entities.js
// Kasteel-objecten van oplevering 2:
//  - Lamp: bioom-lichtbronnen (scheepslantaarn in de Frietofjord, roze vuurschaal in de Tempel,
//    kooilantaarn in de Gevangenis), aan de muur of aan een ketting; ze verlichten ook de donkere zone;
//  - Teleporter (Frietportaal): OMHOOG opent de grote kaart in reismodus;
//  - BossDoor: de verzegelde deur naar de baas van het bioom (de gevechten volgen in oplevering 6);
//  - BunkerGate: de grote poort in de startkamer met vier zegels, één per verslagen baas.
(function (FL) {
  'use strict';
  const U = FL.U;
  const Pix = FL.Pix;
  const S = FL.Sprites;
  const Ent = FL.Ent;
  const T = FL.TILE_SIZE;
  const Entity = Ent.Entity;

  const LAMP = {
    lantern: { color: '#ffc060', r: 54, wall: 'lanternWall', hang: 'lanternHang' },
    brazier: { color: '#ff6ad8', r: 58, wall: 'brazier', hang: 'brazierHang' },
    cage: { color: '#ff7a3a', r: 46, wall: 'lanternWall', hang: 'cageHang' }
  };

  // Ketting tekenen van (X,Y) omhoog tot aan het plafond (pixelcoördinaten).
  function chainUp(g, run, X, Y, col) {
    g.fillStyle = col || '#545868';
    for (let y = Y; y > Y - 120; y -= 3) {
      if (run.room.get(Math.floor((X * 2) / T), Math.floor((y * 2) / T)) !== FL.TILE.EMPTY) break;
      g.fillRect(X, y - 1, 1, 2);
    }
  }

  class Lamp extends Entity {
    constructor(run, sp) {
      const style = LAMP[sp.props.style] ? sp.props.style : 'lantern';
      const hang = !!sp.props.hang;
      if (hang) super(run, sp.tx * T + T / 2 - 12, sp.ty * T + 40, 24, 36);
      else super(run, sp.tx * T + 4, sp.ty * T, 24, 32);
      this.style = style;
      this.def = LAMP[style];
      this.hang = hang;
      this.name = 'Lamp';
      this.t = U.rand(0, 5);
      this.z = -3;
      // de vuurkorven van de Frituurpsychose-Tempel kun je kapotslaan
      if (style === 'brazier') this.hurtable = true;
    }
    takeHit(h) {
      if (this.remove) return null;
      const run = this.run, L = this.light();
      this.remove = true;
      this.hurtable = false;
      FL.Audio.sfx('crash');
      Ent.debris(run, this.cx, this.cy, ['#c9a23a', '#8a6a1e', '#6a4a6a'], 9, 0.8);
      run.particles.burst(L.x, L.y, { n: 14, speed: [40, 170], life: [0.3, 0.8], size: [2, 3], color: ['#ff6ad8', '#ffd0f0', '#ffffff'], glow: true, gravity: 320 });
      run.particles.smoke(this.cx, this.cy, 2);
      if (U.chance(0.5)) run.spawnCoins(this.cx, this.cy, 1, Math.round(10 * ((run.lvl && run.lvl.gold) || 1)));
      if (h && h.type !== 'pogo') run.hitstop(0.02);
      return null;
    }
    update(dt) {
      this.t += dt;
      // af en toe een vonkje dat uit de vlam opstijgt (oplevering 7)
      if (!Pix.flat && Math.random() < dt * 2.2) {
        const L = this.light();
        this.run.particles.add({
          x: L.x + U.rand(-4, 4), y: L.y - 6, vx: U.rand(-14, 14), vy: U.rand(-70, -35), life: U.rand(0.5, 1.1),
          size: 2, size2: 0.5, color: Math.random() < 0.5 ? this.def.color : '#fff2b0', drag: 0.6, gravity: -10, glow: true
        });
      }
    }
    light() {
      const fl = Math.floor(this.t * 8) % 3;
      return { x: this.cx, y: this.hang ? this.y + 18 : this.y + 12, r: this.def.r + fl * 2, color: this.def.color };
    }
    draw(g) {
      const X = Pix.w(this.cx), Y = Pix.w(this.y);
      if (this.hang) {
        chainUp(g, this.run, X, Y - 1, this.style === 'brazier' ? '#c9a23a' : '#545868');
        Pix.drawP(g, S.get(this.def.hang), X, Y);
        if (this.style === 'brazier') {
          Pix.drawP(g, S.get('pinkFlame' + (Math.floor(this.t * 9) % 3)), X, Y + 7);
          if (Math.random() < 0.06) this.spark(this.cx, this.y + 4, '#ff6ad8');
        } else if (Math.floor(this.t * 5) % 7 === 0) {
          g.fillStyle = '#fff4c0';
          g.fillRect(X - 1, Y + 8, 2, 2);
        }
        return;
      }
      if (this.style === 'brazier') {
        Pix.drawP(g, S.get('brazier'), X, Y + 8);
        Pix.drawP(g, S.get('pinkFlame' + (Math.floor(this.t * 9) % 3)), X, Y + 7);
        if (Math.random() < 0.08) this.spark(this.cx, this.y + 6, '#ff6ad8');
      } else {
        Pix.drawP(g, S.get(this.def.wall), X, Y + 4);
        if (this.style === 'cage') {
          g.fillStyle = '#ff9a3a';
          g.fillRect(X - 2, Y + 7, 4, 6);
        }
        if (Math.floor(this.t * 6) % 5 === 0) {
          g.fillStyle = '#fff4c0';
          g.fillRect(X - 1, Y + 8, 2, 3);
        }
      }
    }
    spark(x, y, color) {
      this.run.particles.add({ x: x + U.rand(-4, 4), y, vx: U.rand(-12, 12), vy: U.rand(-60, -30), life: U.rand(0.4, 0.8), size: 2, size2: 1, color, glow: true });
    }
  }

  // ---------- Frietportaal ----------
  class Teleporter extends Entity {
    constructor(run, sp) {
      super(run, sp.x - 44, sp.y - 24, 88, 24);
      this.name = 'Frietportaal';
      this.prompt = 'Reizen';
      this.t = 0;
      this.z = -2;
    }
    get interactBox() { return { x: this.x + 8, y: this.y - 70, w: this.w - 16, h: 94 }; }
    update(dt) {
      this.t += dt;
      if (Math.random() < 0.25) {
        this.run.particles.add({
          x: this.cx + U.rand(-30, 30), y: this.y + 6, vx: U.rand(-6, 6), vy: U.rand(-90, -50),
          life: U.rand(0.5, 1.0), size: 2, size2: 1, color: U.choose(['#8ad0ff', '#fff6c0', '#ffd23f']), glow: true
        });
      }
    }
    interact(run) {
      FL.Audio.sfx('teleport');
      run.openTeleportMap(this);
    }
    light() { return { x: this.cx, y: this.y - 20, r: 64 + Math.round(Math.sin(this.t * 3) * 3), color: '#8ad0ff' }; }
    draw(g) {
      const X = Pix.w(this.cx), Y = Pix.w(this.y + this.h);
      Pix.drawP(g, S.get('telePad'), X, Y + 1);
      // draaiende ring van gouden frietolie boven het platform
      const ry = Y - 22, rx = 15, rh = 5;
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2 + this.t * 2.4;
        const x = Math.round(X + Math.cos(a) * rx), y = Math.round(ry + Math.sin(a) * rh + Math.sin(this.t * 2) * 2);
        g.fillStyle = Math.sin(a) > 0 ? '#8ad0ff' : '#3a7fe0';
        g.fillRect(x, y, 1, 1);
        if (i % 7 === 0) { g.fillStyle = '#fff6c0'; g.fillRect(x, y - 1, 1, 1); }
      }
      // lichtzuil
      g.fillStyle = 'rgba(138,208,255,0.18)';
      g.fillRect(X - 12, Y - 34, 24, 28);
      g.fillStyle = 'rgba(255,246,192,0.15)';
      g.fillRect(X - 5, Y - 40, 10, 34);
    }
  }

  // ---------- Baasdeur ----------
  class BossDoor extends Entity {
    constructor(run, sp) {
      super(run, sp.x - 56, sp.y - 140, 112, 140);
      this.name = 'Baasdeur';
      this.prompt = 'Bekijken';
      this.biome = run.room.biome || FL.Biomes.byCode.C;
      this.boss = FL.Lore.bosses[this.biome.boss];
      this.t = 0;
      this.z = -2;
    }
    get interactBox() { return { x: this.x + 20, y: this.y + 40, w: this.w - 40, h: this.h - 40 }; }
    update(dt) { this.t += dt; }
    get beaten() { return !!(this.run.bossesBeaten && this.run.bossesBeaten[this.biome.code]); }
    get prompt() { return this.beaten ? 'Bekijken' : 'Naar binnen'; }
    set prompt(v) {}
    interact(run) {
      const b = this.boss;
      if (this.beaten) {
        FL.Audio.sfx('page');
        run.openDialog(b.name, [
          'De korst is opengebarsten en de arena is stil. ' + b.name + ' is verslagen; zijn zegel brandt op de Bunkerpoort, zolang deze erfgenaam leeft.',
          'Deze baasdeur staat op je kaart. Vanaf een Frietportaal kun je hier direct naartoe reizen.'
        ], { owner: this, color: this.biome.color });
        return;
      }
      FL.Audio.sfx('bossDoor');
      run.shake(2, 0.2);
      run.openDialog(b.name, [
        'De deur is dichtgekoekt met een dikke korst gestolde mayonaise. Erachter wacht ' + b.name + ', ' + b.title + '.',
        b.pattern + ' Er is geen weg terug tot een van jullie valt.'
      ], { owner: this, color: this.biome.color, onDone: () => run.enterArena(this.biome.code) });
    }
    light() { return { x: this.cx, y: this.y + 90, r: 50, color: this.biome.color }; }
    draw(g) {
      const X = Pix.w(this.cx), Y = Pix.w(this.y + this.h);
      Pix.drawP(g, S.get('bossDoor'), X, Y + 1);
      if (this.beaten) {
        // verslagen: de korst is opengebarsten, het zegel brandt wit
        g.fillStyle = '#111118';
        g.fillRect(X - 1, Y - 60, 2, 56);
        g.fillRect(X - 3, Y - 40, 2, 10);
        g.fillRect(X + 1, Y - 26, 2, 12);
        g.fillStyle = '#ffffff';
        g.fillRect(X - 1, Y - 30, 2, 2);
        return;
      }
      // het zegel pulseert in de kleur van het bioom
      if (Math.floor(this.t * 2) % 2 === 0) {
        g.fillStyle = this.biome.color;
        g.fillRect(X - 1, Y - 30, 2, 2);
      }
    }
  }

  // ---------- De poort naar de Bunker van Patat Jap ----------
  const SEALS = [['C', 'smeltor'], ['J', 'zoutwond'], ['M', 'snarlsjel'], ['G', 'eierbrij']];
  class BunkerGate extends Entity {
    constructor(run, sp) {
      super(run, sp.x - 52 + 16, sp.y - 144, 104, 144);
      this.name = 'Bunkerpoort';
      this.prompt = 'Bekijken';
      this.t = 0;
      this.z = -3;
    }
    get interactBox() { return { x: this.x + 16, y: this.y + 40, w: this.w - 32, h: this.h - 40 }; }
    update(dt) { this.t += dt; }
    beaten() { return this.run.bossesBeaten || {}; }
    get open() { return SEALS.every(([c]) => this.beaten()[c]); }
    get prompt() { return this.open ? 'Naar de Bunker' : 'Bekijken'; }
    set prompt(v) {}
    interact(run) {
      const B = this.beaten();
      const done = SEALS.filter(([c]) => B[c]).length;
      const names = SEALS.map(([c, id]) => (B[c] ? '[x] ' : '[ ] ') + FL.Lore.bosses[id].name).join('   ');
      FL.Audio.sfx('page');
      if (done < 4) {
        run.openDialog('De Bunkerpoort', [
          'Achter dit valhek ligt de Bunker van Patat Jap. Daar verstopt hij de Mega-Mosterdkroket, samen met de verrader Cheddar de Corgi.',
          'Vier zegelkassen boven de poort. ' + done + ' van de 4 branden. ' + names,
          'Pas als deze erfgenaam alle Vettige Vier heeft verslagen, gaat het hek omhoog. Valt hij eerder, dan doven de zegels en staan de bazen weer op.'
        ], { owner: this, color: '#b06cff' });
        return;
      }
      const save = FL.Save.load() || {};
      const enter = () => run.openDialog('De Bunkerpoort', [
        'Alle vier de zegels branden. Het hek kreunt, trilt en schuift omhoog. Uit het donker klinkt een stem: "HEELLEKK!! Kom maar binnen, vader..."'
      ], { owner: this, color: '#b06cff', onDone: () => run.enterBunker() });
      // (het rare mannetje staat hier niet meer: sinds v1.1 zit hij soms ergens in het kasteel verstopt)
      enter();
    }
    light() { return { x: this.cx, y: this.y + 60, r: 40, color: '#b06cff' }; }
    draw(g) {
      const X = Pix.w(this.cx), Y = Pix.w(this.y + this.h);
      Pix.drawP(g, S.get('bunkerGate'), X, Y + 1);
      const B = this.beaten();
      SEALS.forEach(([c], i) => {
        const sx = X - 26 + [9, 19, 33, 43][i], sy = Y - 71 + 3;
        if (B[c]) {
          g.fillStyle = FL.Biomes.byCode[c].color;
          g.fillRect(sx - 2, sy, 4, 4);
          g.fillStyle = '#ffffff';
          g.fillRect(sx - 1, sy + 1, 1, 1);
        } else if (Math.floor(this.t * 1.5 + i) % 4 === 0) {
          g.fillStyle = '#3a3a44';
          g.fillRect(sx - 1, sy + 1, 2, 2);
        }
      });
    }
  }

  Object.assign(Ent.extra, {
    lamp: (run, sp) => new Lamp(run, sp),
    teleporter: (run, sp) => new Teleporter(run, sp),
    bossdoor: (run, sp) => new BossDoor(run, sp),
    bunkergate: (run, sp) => new BunkerGate(run, sp)
  });
  Object.assign(Ent, { Lamp, Teleporter, BossDoor, BunkerGate });
})(window.FL = window.FL || {});
