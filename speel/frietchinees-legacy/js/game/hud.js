// Frietchinees Legacy — game/hud.js
// HUD in Rogue Legacy-stijl op het pixelraster: spreuk-slot met MP-kosten, HP-/MP-balken
// die meegroeien met je maximum, goudteller, dash/sprong-pips, minimap rechtsboven,
// het volledige kaartscherm (M/TAB) met bioomkleuren, iconen en Frietportaal-reizen,
// interactieprompts en het hulpscherm.
(function (FL) {
  'use strict';
  const D = FL.Draw;
  const Pix = FL.Pix;
  const U = FL.U;

  const HUD = {
    draw(g, run) {
      const p = run.player;
      const s = p.stats;
      const def = FL.SpellDefs[p.spellId];

      // spreuk-slot
      D.panel(g, 4, 4, 24, 24);
      FL.Spells.drawIcon(g, p.spellId, 16, 16);
      const cost = Math.round(def.mp * ((p.meta && p.meta.manaCostMult) || 1));
      const canCast = p.mp >= cost;
      D.text(g, String(cost), 16, 30, { color: canCast ? '#9fd0ff' : '#ff6a6a', align: 'center' });

      // talent-slot onder de spreuk
      this.drawTalent(g, p);

      // HP / MP (breedte groeit met het maximum, zoals in het origineel)
      const hw = U.clamp(Math.round(s.maxHP * 0.9), 70, 210);
      const mw = U.clamp(Math.round(s.maxMP * 0.7), 50, 180);
      if (p.traits.hideHP) {
        // CIP: geen HP-balk en geen getallen — alleen een leeg, verweerd vak
        D.bar(g, 32, 5, 70, 9, 0, '#d9342b', { back: '#2a2433' });
        D.text(g, '???', 35, 6, { color: '#6a6070', outline: false, shadow: '#111118', raw: true });
      } else {
        D.bar(g, 32, 5, hw, 9, p.hp / s.maxHP, '#d9342b', { ghost: p.hpGhost / s.maxHP });
        D.text(g, Math.ceil(p.hp) + '/' + s.maxHP, 35, 6, { color: '#ffffff', outline: false, shadow: '#111118' });
      }
      D.bar(g, 32, 17, mw, 9, s.maxMP ? p.mp / s.maxMP : 0, '#3a7fe0');
      D.text(g, Math.floor(p.mp) + '/' + s.maxMP, 35, 18, { color: '#ffffff', outline: false, shadow: '#111118' });

      // goud
      D.coin(g, 37, 34, run.time);
      const gw = D.text(g, String(run.gold), 44, 30, { color: '#ffd23f' });

      // dash- en dubbele-sprong-pips
      let ix = 44 + gw + 8;
      for (let i = 0; i < p.abilities.dashes; i++) {
        this.pip(g, ix, 34, i < p.dashesLeft, '#fff1a8', 'dash');
        ix += 9;
      }
      for (let i = 0; i < p.abilities.airJumps; i++) {
        this.pip(g, ix, 34, i < p.airJumpsLeft, '#9fd0ff', 'jump');
        ix += 9;
      }

      if (run.timeStop > 0) {
        D.text(g, 'KOUD FRITUURVET ' + run.timeStop.toFixed(1) + 's', 240, 6, { color: '#a8dcff', align: 'center' });
      } else if (run.challenge && run.challenge.state === 'active' && !run.banner && !run.challengeIntro) {
        this.drawChallenge(g, run.challenge);
      }

      if (FL.Extras) FL.Extras.drawHud(g, run);
      this.drawCoop(g, run);
      if (p.roomGuardT > 0 && !p.dead) this.drawRoomGuard(g, run);
      if (!run.hub && !run.room.arena) this.drawMinimap(g, run);
      if (run.boss && !run.boss.remove) this.drawBossBar(g, run);
      if (run.bossIntro) this.drawBossIntro(g, run.bossIntro);
      // waarschuwingen voor vijanden en projectielen buiten beeld (niet met TUNNEL_VISION)
      if (!p.traits.noIndicators) this.drawIndicators(g, run);
      this.drawTraits(g, run);

      if (FL.Settings.showHints) {
        const heir = run.heir;
        const hint = run.hub ? 'OMHOOG praten / gebruiken  F1 hulp' : 'I talent  M kaart  N minimap  F1 hulp';
        D.text(g, hint, 476, 260, { color: '#6a6070', align: 'right' });
        // naam + klasse links; wordt ingekort zodat hij nooit over de hint heen loopt
        const room = 476 - D.measure(hint) - 4 - 10;
        let who = heir.name + ' - ' + FL.Heirs.className(heir);
        if (D.measure(who) > room) who = FL.Heirs.className(heir) + ' gen. ' + heir.generation;
        while (who.length > 3 && D.measure(who) > room) who = who.slice(0, -3) + '..';
        D.text(g, who, 4, 260, { color: '#8a8090' });
      }
    },

    // Samen spelen (v1.3): onder de eigen balken een regel per medespeler (kleur, HP, saus, naam).
    drawCoop(g, run) {
      const P = run.players;
      if (!P || P.length < 2 || !FL.Coop) return;
      // rechts van het talent-slot, onder de flessen; de grote balken bovenin zijn van speler 1
      const x = 34;
      let y = 57;
      if (run.p1.dead) {
        D.text(g, 'P1', x, y, { color: FL.Coop.color(1) });
        D.text(g, 'gevallen', x + 16, y, { color: '#ff6a6a' });
        y += 12;
      }
      for (const p of P) {
        if (p === run.p1) continue;
        const col = FL.Coop.color(p.nr), s = p.stats;
        D.text(g, 'P' + p.nr, x, y, { color: col });
        if (p.dead) {
          D.text(g, 'gevallen', x + 16, y, { color: '#ff6a6a' });
        } else {
          D.bar(g, x + 16, y + 1, 54, 4, p.hp / s.maxHP, '#d9342b', { ghost: p.hpGhost / s.maxHP });
          D.bar(g, x + 16, y + 7, 40, 2, s.maxMP ? p.mp / s.maxMP : 0, '#3a7fe0');
        }
        const nm = (p.slot && p.slot.name) || '';
        if (nm) D.text(g, nm.length > 12 ? nm.slice(0, 11) + '.' : nm, x + 76, y, { color: '#8a8090' });
        y += 13;
      }
    },

    // Aflopend metertje boven het hoofd zolang de kamer-immuniteit loopt.
    drawRoomGuard(g, run) {
      const p = run.player, cam = run.camera;
      let x = Pix.w(p.cx) - cam.px, y = Pix.w(p.y) - cam.py - 9;
      // Vetdag-Kater: de wereld staat op z'n kop, het metertje dus ook
      if (p.traits.flip) { x = 480 - x; y = 270 - (Pix.w(p.y) - cam.py) + 6; }
      x = Math.round(U.clamp(x, 14, 466));
      y = Math.round(U.clamp(y, 44, 262));
      const k = Math.max(0, Math.min(1, p.roomGuardT / (p.roomGuardMax || 0.5)));
      g.fillStyle = D.OUT;
      g.fillRect(x - 11, y - 1, 22, 5);
      g.fillStyle = '#1c2a3a';
      g.fillRect(x - 10, y, 20, 3);
      g.fillStyle = Math.floor(run.time * 12) % 2 ? '#c8ecff' : '#8ad0ff';
      g.fillRect(x - 10, y, Math.round(20 * k), 3);
    },

    // HP-balk van de eindbaas, onderin het midden.
    drawBossBar(g, run) {
      const b = run.boss;
      const intro = run.bossIntro;
      // tijdens de titelkaart loopt de balk vol
      const fill = intro ? Math.min(1, intro.t / 2) : 1;
      const frac = Math.max(0, b.bossHp() / b.bossMax()) * fill;
      if (b.ghostFrac == null || b.ghostFrac < frac) b.ghostFrac = frac;
      b.ghostFrac += (frac - b.ghostFrac) * 0.04;
      const x = 90, w = 300, y = 244;
      D.text(g, b.name, x, y - 11, { color: b.color || '#f3efe2' });
      if (b.phase) D.text(g, 'fase ' + (b.phase + 1), x + w, y - 11, { color: '#8a8090', align: 'right' });
      D.bar(g, x, y, w, 8, frac, b.color || '#d9342b', { ghost: b.ghostFrac });
    },
    // Titelkaart als een baas wakker wordt.
    drawBossIntro(g, bi) {
      const t = bi.t, dur = FL.Bosses.INTRO;
      const k = Math.min(1, t / 0.35), out = t > dur - 0.3 ? Math.max(0, (dur + 0.4 - t) / 0.7) : 1;
      const a = k * out;
      if (a <= 0) return;
      const h = Math.round(46 * a);
      g.fillStyle = 'rgba(8,6,12,0.82)';
      g.fillRect(0, 112 - h / 2, 480, h);
      g.fillStyle = bi.color;
      g.fillRect(0, 112 - h / 2, 480, 1);
      g.fillRect(0, 112 + h / 2 - 1, 480, 1);
      if (a < 0.6) return;
      const slide = Math.round((1 - Math.min(1, (t - 0.1) / 0.4)) * 60);
      D.text(g, bi.title.toUpperCase(), 240 - slide, 96, { color: '#c8c4d0', align: 'center', alpha: out });
      D.text(g, bi.name.toUpperCase(), 240 + slide, 106, { color: bi.color, align: 'center', scale: 2, alpha: out, shadow: '#111118' });
    },

    // Uitdagingskist bij binnenkomst: uitlegkaart in het midden terwijl de wereld in slowmotion staat,
    // met een aflopende balk en tot slot "DAAR GAAN WE!".
    drawChallengeIntro(g, ci) {
      const c = ci.chest, GO = 0.45;
      const inA = Math.min(1, ci.t / 0.25);
      const go = !!ci.go;
      const cardA = go ? 0 : inA;
      // wereld iets donkerder, zodat de kaart eruit springt
      D.dim(g, 0.38 * (go ? Math.max(0, 1 - ci.goT / GO) : inA), '#06040a');
      if (cardA > 0) {
        g.save();
        g.globalAlpha = Math.round(cardA * 4) / 4;
        const lines = c.info.uitleg || [c.info.name];
        const w = Math.max(250, ...lines.map((l) => D.measure(l) + 28)), x = Math.round(240 - w / 2);
        const y = 92, h = 104;
        D.panel(g, x, y, w, h, { style: 'dark', border: '#8a5ab8', hi: '#e0c0ff', inner: '#3a2450' });
        // titel met het conditie-icoon aan weerszijden
        const tw = D.measure('UITDAGINGSKIST');
        D.text(g, 'UITDAGINGSKIST', 240, y + 8, { color: '#c88aff', align: 'center' });
        const icon = FL.Sprites.condIcon(c.cond);
        Pix.drawP(g, icon, 240 - tw / 2 - 12, y + 11);
        Pix.drawP(g, icon, 240 + tw / 2 + 11, y + 11);
        // de opdracht groot
        D.text(g, c.info.hud.toUpperCase(), 240, y + 24, { color: '#fff6c0', align: 'center', scale: 2, shadow: '#111118' });
        lines.forEach((l, i) => D.text(g, l, 240, y + 50 + i * 11, { color: '#e8e0d0', align: 'center' }));
        // geen timer: lees rustig en begin zelf
        g.fillStyle = '#3a2450';
        g.fillRect(x + 20, y + h - 26, w - 40, 1);
        if (ci.t > 0.6 && Math.floor(ci.t * 2.5) % 2 === 0) {
          D.text(g, 'Druk op Enter of aanvallen om te beginnen', 240, y + h - 18, { color: '#ffd23f', align: 'center' });
        }
        g.restore();
      }
      if (go) {
        const p = Math.min(1, ci.goT / GO);
        const a = p < 0.7 ? 1 : Math.max(0, (1 - p) / 0.3);
        D.text(g, 'DAAR GAAN WE!', 240, 134 - Math.round(p * 6), { color: '#ffd23f', align: 'center', scale: 2, alpha: a, shadow: '#111118' });
      }
    },

    // Talent-icoon met kosten/status; licht goud op als het talent actief is.
    // Actieve uitdagingskist: conditie bovenaan in beeld (met timer of aantal vijanden).
    drawChallenge(g, c) {
      let txt = c.info.hud;
      let col = '#f0d0ff';
      let meter = -1;
      if (c.cond === 'TIME_LIMIT') {
        txt += ': ' + c.timeLeft.toFixed(1) + 's';
        if (!c.started) txt += ' (start als je beweegt)';
        if (c.timeLeft < 2) col = '#ff6a4a';
      } else if (c.cond === 'KILL_ALL') {
        const n = c.enemiesLeft();
        txt = n ? txt + ' (nog ' + n + ')' : 'Alle vijanden verslagen: pak de kist!';
        if (!n) col = '#9fe07a';
      } else if (c.cond === 'DONT_LOOK') {
        meter = c.lookFrac;
        if (c.looking()) {
          txt = 'Kijk weg!';
          col = '#ff6a4a';
        }
      }
      const w = D.measure(txt) + 26 + (meter >= 0 ? 34 : 0);
      const x = Math.round(240 - w / 2);
      D.panel(g, x, 3, w, 15, { style: 'dark' });
      Pix.drawP(g, FL.Sprites.condIcon(c.cond), x + 10, 10);
      D.text(g, txt, x + 19, 7, { color: col });
      if (meter >= 0) {
        // kijkmeter: hoeveel kijktijd er nog over is
        const mx = x + w - 34;
        g.fillStyle = '#111118';
        g.fillRect(mx, 8, 28, 5);
        g.fillStyle = meter > 0.35 ? '#c88aff' : '#ff6a4a';
        g.fillRect(mx + 1, 9, Math.round(26 * meter), 3);
      }
    },

    drawTalent(g, p) {
      const t = p.talent;
      const active = t.active();
      D.panel(g, 4, 40, 24, 24, active ? { border: '#ffd23f', hi: '#fff6c0' } : null);
      Pix.drawP(g, FL.Sprites.talentIcon(t.id), 16, 52);
      if (t.cd > 0) {
        g.save();
        g.globalAlpha = 0.6;
        g.fillStyle = '#06040a';
        const h = Math.ceil(18 * Math.min(1, t.cd / 0.6));
        g.fillRect(7, 61 - h, 18, h);
        g.restore();
      }
      const txt = t.costText();
      if (txt) D.text(g, txt, 16, 66, { color: active ? '#ffd23f' : '#9fe07a', align: 'center' });
    },

    // Kleine trait-iconen onder de HP/MP-balken, zodat je weet wat er met je erfgenaam aan de hand is.
    drawTraits(g, run) {
      const tr = run.heir.traits || [];
      tr.forEach((id, i) => Pix.drawP(g, FL.Sprites.traitIcon(id), 38 + i * 13, 46));
    },

    // Pijltjes aan de schermrand voor gevaar buiten beeld (zoals de waarschuwingen in het origineel).
    drawIndicators(g, run) {
      const cam = run.camera;
      const W = FL.Game.W, H = FL.Game.H;
      const flip = run.player.traits.flip;
      const marks = [];
      const consider = (wx, wy, kind) => {
        const sx = Pix.w(wx) - cam.px, sy = Pix.w(wy) - cam.py;
        if (sx >= 0 && sx < W && sy >= 0 && sy < H) return;
        const dx = sx - W / 2, dy = sy - H / 2;
        if (Math.abs(dx) > W * 1.3 || Math.abs(dy) > H * 1.4) return;
        marks.push({ sx, sy, kind, d: Math.hypot(dx, dy) });
      };
      for (const e of run.entities) {
        if (!(e instanceof FL.Ent.Enemy) || e.dead || e.remove) continue;
        consider(e.cx, e.cy, 'foe');
      }
      for (const q of run.proj.list) {
        if (q.team !== 'enemy' || q.dead || q.delay > 0) continue;
        // alleen projectielen die op het beeld af komen
        const sx = Pix.w(q.x) - cam.px, sy = Pix.w(q.y) - cam.py;
        if ((sx < 0 && q.vx <= 0) || (sx >= W && q.vx >= 0) || (sy < 0 && q.vy <= 0) || (sy >= H && q.vy >= 0)) continue;
        consider(q.x, q.y, 'proj');
      }
      marks.sort((a, b) => a.d - b.d);
      for (const m of marks.slice(0, 8)) {
        let x = U.clamp(m.sx, 9, W - 10), y = U.clamp(m.sy, 9, H - 10);
        // het pijltje wijst langs de as waar het gevaar het verst buiten beeld is
        const ox = m.sx < 0 ? -m.sx : m.sx >= W ? m.sx - W : 0;
        const oy = m.sy < 0 ? -m.sy : m.sy >= H ? m.sy - H : 0;
        let dirX = 0, dirY = 0;
        if (ox * H >= oy * W) dirX = m.sx < 0 ? -1 : 1;
        else dirY = m.sy < 0 ? -1 : 1;
        // VERTIGO: de wereld staat op z'n kop, de UI niet — dus de pijltjes ook omdraaien
        if (flip) { x = W - 1 - x; y = H - 1 - y; dirX = -dirX; dirY = -dirY; }
        const col = m.kind === 'proj' ? '#ff9a2a' : '#ff4d4d';
        const blink = Math.floor(run.time * 6) % 2 === 0;
        this.arrow(g, Math.round(x), Math.round(y), dirX, dirY, blink ? col : Pix.shade(col, -0.3));
      }
    },

    // Driehoekje van 7 px breed dat naar (dx,dy) wijst (horizontaal of verticaal), met outline.
    arrow(g, x, y, dx, dy, col) {
      const put = (c, grow) => {
        g.fillStyle = c;
        for (let a = 0; a < 4; a++) {
          const half = 3 - a;                           // punt bij a = 3
          const along = a - 1;
          if (dx) g.fillRect(x + dx * along - grow, y - half - grow, 1 + grow * 2, half * 2 + 1 + grow * 2);
          else g.fillRect(x - half - grow, y + dy * along - grow, half * 2 + 1 + grow * 2, 1 + grow * 2);
        }
      };
      put(D.OUT, 1);
      put(col, 0);
      g.fillStyle = '#ffffff';
      g.fillRect(x - dx, y - dy, 1, 1);
    },

    pip(g, x, y, full, color, kind) {
      const c = full ? color : '#3a3040';
      g.fillStyle = D.OUT;
      g.fillRect(x - 3, y - 4, 7, 9);
      g.fillRect(x - 4, y - 3, 9, 7);
      g.fillStyle = c;
      if (kind === 'dash') {
        g.fillRect(x - 3, y - 1, 7, 3);
        g.fillRect(x + 1, y - 3, 2, 7);
        g.fillRect(x + 3, y, 1, 1);
      } else {
        g.fillRect(x - 2, y - 3, 5, 7);
        g.fillRect(x - 3, y - 2, 7, 5);
        if (full) { g.fillStyle = '#ffffff'; g.fillRect(x - 1, y - 2, 1, 1); }
      }
    },

    // ---------- minimap & kaart ----------
    // Grenzen van de bezochte kamers (de kaart groeit mee met wat je ontdekt, zoals in het origineel).
    bounds(info) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const r of info.rooms) {
        if (!r.visited) continue;
        x0 = Math.min(x0, r.gx); y0 = Math.min(y0, r.gy);
        x1 = Math.max(x1, r.gx + r.cw); y1 = Math.max(y1, r.gy + r.ch);
      }
      if (x0 === Infinity) return { x0: 0, y0: 0, x1: 1, y1: 1 };
      return { x0, y0, x1, y1 };
    },

    // Teken de bezochte kamers; (ox,oy) = schermpositie van rastercel (gx0,gy0).
    drawRooms(g, info, ox, oy, gx0, gy0, cw, ch, t, big, sel) {
      const X = (gx) => ox + Math.round((gx - gx0) * cw);
      const Y = (gy) => oy + Math.round((gy - gy0) * ch);
      // kamers met kisten die de Bamibrok-Delver al kent (nog niet bezocht): alleen een stippelrand
      for (const r of info.rooms) {
        if (r.visited || !r.hinted) continue;
        const x = X(r.gx), y = Y(r.gy), w = X(r.gx + r.cw) - x, h = Y(r.gy + r.ch) - y;
        g.fillStyle = '#6a5a3a';
        for (let i = 0; i < w; i += 2) { g.fillRect(x + i, y, 1, 1); g.fillRect(x + i, y + h - 1, 1, 1); }
        for (let i = 0; i < h; i += 2) { g.fillRect(x, y + i, 1, 1); g.fillRect(x + w - 1, y + i, 1, 1); }
        this.iconChest(g, x + Math.floor(w / 2), y + Math.floor(h / 2));
      }
      // eerst de kamers, dan de deuren erover
      for (const r of info.rooms) {
        if (!r.visited) continue;
        const b = FL.Biomes.byCode[r.biome];
        const x = X(r.gx), y = Y(r.gy), w = X(r.gx + r.cw) - x, h = Y(r.gy + r.ch) - y;
        g.fillStyle = '#120c18';
        g.fillRect(x, y, w, h);
        g.fillStyle = r.current ? b.mapCur : b.map;
        g.fillRect(x + 1, y + 1, w - 2, h - 2);
        g.fillStyle = r.current ? '#ffffff' : b.mapHi;
        g.fillRect(x + 1, y + 1, w - 2, 1);
        if (sel && sel === r.id && Math.floor(t * 4) % 2 === 0) {
          g.fillStyle = '#ffd23f';
          g.fillRect(x - 1, y - 1, w + 2, 1); g.fillRect(x - 1, y + h, w + 2, 1);
          g.fillRect(x - 1, y - 1, 1, h + 2); g.fillRect(x + w, y - 1, 1, h + 2);
        }
      }
      for (const r of info.rooms) {
        if (!r.visited) continue;
        const x = X(r.gx), y = Y(r.gy), w = X(r.gx + r.cw) - x, h = Y(r.gy + r.ch) - y;
        g.fillStyle = '#e0c07a';
        for (const d of r.doors) {
          if (d.side === 'L' || d.side === 'R') {
            const dy = y + Math.round((d.idx + 0.75) * ch);
            g.fillRect(d.side === 'L' ? x - 1 : x + w - 1, dy - 1, 2, big ? 3 : 2);
          } else {
            const dx = x + Math.round((d.idx + 0.5) * cw);
            g.fillRect(dx - 1, d.side === 'T' ? y - 1 : y + h - 1, big ? 3 : 2, 2);
          }
        }
        // iconen
        const cx = x + Math.floor(w / 2), cy = y + Math.floor(h / 2);
        if (r.tele) this.iconTele(g, cx, cy, t);
        else if (r.boss) this.iconBoss(g, cx, cy);
        else if (r.start) this.iconGate(g, cx, cy);
        else if (r.shop) this.iconShop(g, cx, cy);
        if (r.chests > 0) this.iconChest(g, r.tele || r.boss || r.start || r.shop ? cx + (big ? 7 : 4) : cx, cy);
      }
      // speler
      if (Math.floor(t * 3) % 2 === 0) {
        const px = X(info.px), py = Y(info.py);
        g.fillStyle = D.OUT;
        g.fillRect(px - 2, py - 2, 4, 4);
        g.fillStyle = '#ff5a3a';
        g.fillRect(px - 1, py - 1, 2, 2);
      }
    },

    iconTele(g, x, y, t) {
      g.fillStyle = D.OUT;
      g.fillRect(x - 1, y - 3, 3, 7); g.fillRect(x - 3, y - 1, 7, 3); g.fillRect(x - 2, y - 2, 5, 5);
      g.fillStyle = Math.floor(t * 2) % 2 ? '#8ad0ff' : '#c8ecff';
      g.fillRect(x, y - 2, 1, 5); g.fillRect(x - 2, y, 5, 1); g.fillRect(x - 1, y - 1, 3, 3);
    },
    iconBoss(g, x, y) {
      g.fillStyle = D.OUT;
      g.fillRect(x - 3, y - 3, 7, 7);
      g.fillStyle = '#e8e0c8';
      g.fillRect(x - 2, y - 2, 5, 4);
      g.fillRect(x - 1, y + 2, 3, 1);
      g.fillStyle = '#c0302a';
      g.fillRect(x - 1, y - 1, 1, 1); g.fillRect(x + 1, y - 1, 1, 1);
    },
    iconGate(g, x, y) {
      g.fillStyle = D.OUT;
      g.fillRect(x - 3, y - 3, 7, 7);
      g.fillStyle = '#b06cff';
      g.fillRect(x - 2, y - 2, 5, 5);
      g.fillStyle = '#18181e';
      g.fillRect(x - 1, y - 1, 1, 4); g.fillRect(x + 1, y - 1, 1, 4);
    },
    // de snackkar: een gouden munt
    iconShop(g, x, y) {
      g.fillStyle = D.OUT;
      g.fillRect(x - 2, y - 3, 5, 7); g.fillRect(x - 3, y - 2, 7, 5);
      g.fillStyle = '#ffd23f';
      g.fillRect(x - 1, y - 2, 3, 5); g.fillRect(x - 2, y - 1, 5, 3);
      g.fillStyle = '#b07a12';
      g.fillRect(x, y - 1, 1, 3);
    },
    iconChest(g, x, y) {
      g.fillStyle = D.OUT;
      g.fillRect(x - 2, y - 2, 5, 4);
      g.fillStyle = '#c8822e';
      g.fillRect(x - 1, y - 1, 3, 2);
      g.fillStyle = '#ffd23f';
      g.fillRect(x, y - 1, 1, 1);
    },

    // Minimap rechtsboven: vast venster, gecentreerd op de speler.
    drawMinimap(g, run) {
      const info = run.mapInfo();
      // v1.3: met N (of L3) wissel je naar een grote, half doorzichtige minimap, zoals in Binding of Isaac
      const big = !!(FL.Settings && FL.Settings.bigMap);
      const cw = big ? 28 : 16, ch = big ? 16 : 9;
      const pw = big ? 216 : 96, ph = big ? 128 : 58;
      const x = 476 - pw, y = 4;
      if (big) {
        // geen dicht paneel: een dun randje en een waas, zodat je het spel erdoorheen blijft zien
        g.fillStyle = 'rgba(10,8,16,0.3)';
        g.fillRect(x + 1, y + 1, pw - 2, ph - 2);
        g.fillStyle = 'rgba(216,180,106,0.4)';
        g.fillRect(x, y, pw, 1); g.fillRect(x, y + ph - 1, pw, 1);
        g.fillRect(x, y + 1, 1, ph - 2); g.fillRect(x + pw - 1, y + 1, 1, ph - 2);
      } else D.panel(g, x, y, pw, ph, { fill: 'rgba(14,10,20,0.9)' });
      const ix = x + 3, iy = y + 3, iw = pw - 6, ih = ph - 6;
      g.save();
      if (big) g.globalAlpha = 0.8;
      g.beginPath();
      g.rect(ix, iy, iw, ih);
      g.clip();
      const ox = Math.round(ix + iw / 2 - info.px * cw), oy = Math.round(iy + ih / 2 - info.py * ch);
      // Vetdag-Kater: de wereld staat op z'n kop, de kaart dus ook
      if (run.player.traits.flip) { g.translate(2 * ix + iw, 2 * iy + ih); g.scale(-1, -1); }
      this.drawRooms(g, info, ox, oy, 0, 0, cw, ch, run.time, false, null);
      g.restore();
      const b = run.room.biome;
      if (b) D.text(g, b.short, x + pw - 2, y + ph + 3, { color: b.color, align: 'right' });
      // kasteelniveau en Nieuw Spel+ (oplevering 8)
      if (run.lvl) {
        let tx = x + pw - 2;
        if (run.ngPlus) tx -= D.text(g, 'NG+' + run.ngPlus, tx, y + ph + 13, { color: '#ffd23f', align: 'right' }) + 5;
        D.text(g, 'Niv. ' + run.lvl.levelNr, tx, y + ph + 13, { color: '#8a8090', align: 'right' });
      }
    },

    drawMap(g, run) {
      D.dim(g, 0.82);
      const info = run.mapInfo();
      const B = this.bounds(info);
      const tele = run.mapMode === 'tele';
      const px0 = 10, py0 = 6, pw = 460, ph = 258;
      D.panel(g, px0, py0, pw, ph);
      const cur = run.room.biome;
      D.text(g, tele ? 'FRIETPORTAAL - KIES EEN BESTEMMING' : 'KAART VAN HET KASTEEL', 240, py0 + 7, { color: tele ? '#8ad0ff' : '#ffd23f', align: 'center' });
      // kaartvak met vaste verhouding van een cel (30 x 17 tegels)
      const areaW = pw - 24, areaH = ph - (tele ? 100 : 72);
      const gw = B.x1 - B.x0, gh = B.y1 - B.y0;
      let cw = Math.min(40, Math.floor(areaW / gw), Math.floor((areaH / gh) * 1.76));
      cw = Math.max(8, cw);
      const ch = Math.max(5, Math.round(cw / 1.76));
      const mw = gw * cw, mh = gh * ch;
      const ox = Math.round(240 - mw / 2), oy = py0 + 22 + Math.max(0, Math.round((areaH - mh) / 2));
      g.save();
      g.beginPath();
      g.rect(px0 + 6, py0 + 18, pw - 12, areaH + 8);
      g.clip();
      const sel = tele && run.teleList.length ? run.teleList[run.teleSel].id : null;
      if (run.player.traits.flip) { g.translate(480, 2 * (py0 + 18) + areaH + 8); g.scale(-1, -1); }
      this.drawRooms(g, info, ox, oy, B.x0, B.y0, cw, ch, run.mapT || 0, true, sel);
      g.restore();

      // legenda
      let ly = py0 + 26 + areaH;
      let lx = px0 + 14;
      for (const b of FL.Biomes.LIST) {
        const seen = info.rooms.some((r) => r.visited && r.biome === b.code);
        g.fillStyle = D.OUT; g.fillRect(lx, ly, 8, 7);
        g.fillStyle = seen ? b.map : '#2a2430'; g.fillRect(lx + 1, ly + 1, 6, 5);
        const w = D.text(g, seen ? b.short : '???', lx + 11, ly, { color: seen ? b.color : '#5a5060' });
        lx += w + 20;
      }
      ly += 12;
      lx = px0 + 14;
      const items = [['tele', 'Frietportaal'], ['boss', 'Baasdeur'], ['gate', 'Bunkerpoort'], ['chest', 'Ongeopende kist']];
      for (const [k, label] of items) {
        const ix = lx + 3, iy = ly + 3;
        if (k === 'tele') this.iconTele(g, ix, iy, run.mapT || 0);
        else if (k === 'boss') this.iconBoss(g, ix, iy);
        else if (k === 'gate') this.iconGate(g, ix, iy);
        else this.iconChest(g, ix, iy);
        lx += D.text(g, label, lx + 10, ly, { color: '#c9b98a' }) + 24;
      }
      const seenN = info.rooms.filter((r) => r.visited).length;
      D.text(g, seenN + ' / ' + info.rooms.length + ' kamers', px0 + pw - 14, ly, { color: '#8a8090', align: 'right' });

      if (tele) {
        ly += 14;
        if (!run.teleList.length) {
          D.text(g, 'Nog geen andere Frietportalen of baasdeuren ontdekt.', 240, ly + 4, { color: '#f3efe2', align: 'center' });
        } else {
          const d = run.teleList[run.teleSel];
          const here = d.id === run.cur.id;
          D.text(g, '< ' + (run.teleSel + 1) + '/' + run.teleList.length + '  ' + d.label + (here ? '  (hier)' : '') + ' >', 240, ly + 4, { color: here ? '#8a8090' : '#ffd23f', align: 'center' });
        }
        D.text(g, 'Pijltjes: kiezen   Enter/Spatie: reizen   M/Esc: sluiten', 240, py0 + ph - 11, { color: '#6a6070', align: 'center' });
      } else {
        const curR = info.rooms.find((r) => r.current);
        D.text(g, 'Je bent hier: ' + (curR ? curR.title : '?') + (cur ? ' - ' + cur.name : ''), 240, ly + 14, { color: '#f3efe2', align: 'center' });
        D.text(g, 'Reizen kan vanaf een Frietportaal of een baasdeur.   M/Esc: sluiten', 240, py0 + ph - 11, { color: '#6a6070', align: 'center' });
      }
    },

    // Prompt boven een interactief object (wereld-pixelruimte).
    drawPrompt(g, e, t) {
      const box = e.interactBox || e;
      const x = Pix.w(box.x + box.w / 2);
      const y = Pix.w(box.y) - 10 + (Math.floor(t * 4) % 2);
      const label = '▲ ' + (e.prompt || 'Gebruiken');
      const w = D.measure(label) + 10;
      D.panel(g, x - Math.floor(w / 2), y - 8, w, 15);
      D.text(g, label, x, y - 4, { color: '#ffd23f', align: 'center', outline: false });
    },

    drawHelp(g) {
      D.dim(g, 0.75);
      D.panel(g, 60, 24, 360, 222);
      D.text(g, 'HULP', 240, 32, { color: '#ffd23f', align: 'center', scale: 2 });
      const rows = [
        ['Lopen', 'Pijltjes / WASD'],
        ['Springen', 'Spatie / K / Z (vasthouden = hoger)'],
        ['Dubbele sprong', 'nog een keer springen in de lucht'],
        ['Wokspatel-slag', 'J / X'],
        ['Pogo-stuiter', 'in de lucht OMLAAG + AANVAL'],
        ['Door een plank', 'OMLAAG + SPRINGEN'],
        ['Spreuk', 'L / C'],
        ['Klasse-talent', 'I / V'],
        ['Dash', 'Shift / U'],
        ['Praten / lezen / kist', 'OMHOOG'],
        ['Kaart / reizen bij een Frietportaal', 'M / Tab'],
        ['Pauze', 'Esc / P'],
        ['Fles drinken (HP / saus)', '1 / 2'],
        ['Hitboxes / shader-preview', 'F3 / F4']
      ];
      rows.forEach((r, i) => {
        D.text(g, r[0], 74, 54 + i * 12, { color: '#f3efe2' });
        D.text(g, r[1], 406, 54 + i * 12, { color: '#c9b98a', align: 'right' });
      });
      D.text(g, 'F1: sluiten', 240, 232, { color: '#6a6070', align: 'center' });
    }
  };

  FL.HUD = HUD;
})(window.FL = window.FL || {});
