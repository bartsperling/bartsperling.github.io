// Frietchinees Legacy — states/manor.js
// MANOR_HUB: het voorhof voor de grote poort van het Mayonaiseslot. Tussen twee runs loopt de nieuwe
// erfgenaam hier rond (zelfde besturing, fysica en traits als in het kasteel) langs de stations:
//   - het bouwbord van Snackbar Lekkel: de bouwboom van het landgoed (het huis groeit zichtbaar mee);
//   - Bernards smidse: blauwdrukken kopen en uitrusting aanleggen binnen het draaggewicht;
//   - Sausophies runenaltaar: gevonden runen kopen en binden, één per slot;
//   - Bamibrokbram de Architect: het vorige kasteel vastzetten (40% goudbelasting);
//   - Poortwachter Joris: neemt de tol (al het goud dat je nog hebt) en opent de poort naar CASTLE_RUN.
// Stations die nog niet gebouwd zijn staan er als dichtgetimmerde bouwplaats.
(function (FL) {
  'use strict';
  const U = FL.U;
  const D = FL.Draw;
  const Pix = FL.Pix;
  const S = FL.Sprites;
  const M = FL.Meta;
  const OUT = Pix.OUT;
  const GY = 224;                 // grondlijn in pixels (tegelrij 14)
  const GYW = GY * 2;             // grondlijn in wereld-eenheden

  // ======================= De kamer: open lucht, een keienpad =======================
  class HubRoom extends FL.Room {
    constructor() {
      super('voorhof', 3, 1, 'mayonaiseslot');
      this.title = 'Het voorhof';
      this.subtitle = 'Snackbar Lekkel';
      this.fill(0, 14, this.w - 1, this.h - 1, FL.TILE.SOLID);
    }
    // Alleen de grond; de lucht blijft doorzichtig zodat de achtergrond (lucht, kasteel, landgoed) zichtbaar is.
    render() {
      const W = this.w * 16, H = this.h * 16;
      const c = Pix.canvas(W, H);
      const p = new Pix.Painter(c);
      p.rect(0, GY, W, H - GY, '#2e2632');
      const cob = ['#5a4e5e', '#665a68', '#4e4454', '#6e6270'];
      for (let row = 0, y = GY + 4; y < H; row++, y += 6) {
        const off = (row % 2) * 5;
        for (let x = -off; x < W; x += 10) {
          const h = FL.hash2(x + 999, row, 77);
          const col = cob[h % cob.length];
          p.rect(x + 1, y, 8, 5, col);
          p.hl(x + 1, x + 8, y, Pix.shade(col, 0.18));
          p.hl(x + 1, x + 8, y + 4, Pix.shade(col, -0.25));
          if (h % 11 === 0) p.px(x + 4, y + 2, '#3a3040');
        }
      }
      // grasrand met pollen
      p.rect(0, GY, W, 1, OUT);
      p.rect(0, GY + 1, W, 2, '#5a8a3a');
      p.rect(0, GY + 3, W, 1, '#3a5a2a');
      for (let x = 0; x < W; x += 3) {
        const h = FL.hash2(x, 5, 31);
        if (h % 3 === 0) { p.px(x, GY - 1, '#5a8a3a'); p.px(x, GY - 2, OUT); }
        if (h % 7 === 0) p.px(x + 1, GY + 4, '#3a5a2a');
      }
      this.cache = c;
    }
  }

  // ======================= Achtergrond =======================
  let skyC = null, farC = null, castleC = null, gateC = null;
  function sky() {
    if (skyC) return skyC;
    const c = Pix.canvas(480, 270);
    const p = new Pix.Painter(c);
    // avondlucht boven Frietopolis: banden in plaats van een zachte gradient
    const bands = ['#1a1230', '#22163a', '#2c1a44', '#3a2050', '#4c2858', '#62305c', '#7a3a5a', '#944a58', '#b05e54'];
    for (let i = 0; i < bands.length; i++) {
      const y0 = Math.round(i * 230 / bands.length);
      p.rect(0, y0, 480, Math.ceil(230 / bands.length) + 1, bands[i]);
      if (i > 0) p.dither(0, y0 - 2, 480, 2, bands[i], 0.5);
    }
    for (let i = 0; i < 90; i++) {
      const x = FL.hash2(i, 3, 11) % 480, y = FL.hash2(i, 7, 13) % 140;
      p.px(x, y, i % 6 ? '#c8c0e0' : '#ffffff');
    }
    // halve maan als een frietje
    p.disc(70, 46, 13, '#f0d078');
    p.disc(76, 42, 12, '#1e1434');
    return (skyC = c);
  }
  // verre heuvels van Frietopolis met lichtjes (parallax 0.15)
  function farHills() {
    if (farC) return farC;
    const W = 640;
    const c = Pix.canvas(W, 270);
    const p = new Pix.Painter(c);
    for (let x = 0; x < W; x++) {
      const h = 46 + Math.round(Math.sin(x * 0.021) * 12 + Math.sin(x * 0.007 + 2) * 16);
      p.vl(x, 226 - h, 226, '#2a1e3a');
      const h2 = 22 + Math.round(Math.sin(x * 0.035 + 1) * 8 + Math.sin(x * 0.013) * 9);
      p.vl(x, 226 - h2, 226, '#1e1630');
    }
    for (let i = 0; i < 40; i++) {
      const x = FL.hash2(i, 9, 2) % W, y = 200 + (FL.hash2(i, 4, 8) % 22);
      p.px(x, y, i % 3 ? '#f6c431' : '#ff9a4a');
    }
    return (farC = c);
  }
  // het Mayonaiseslot in de verte: torens met mayo-korst en verlichte ramen (parallax 0.35)
  function castleFar() {
    if (castleC) return castleC;
    const W = 840;
    const c = Pix.canvas(W, 270);
    const p = new Pix.Painter(c);
    const body = '#241a34', dk = '#1a1228', mayo = '#efe3a6', mayoDk = '#c9b86a';
    const towers = [[560, 34, 150], [600, 26, 186], [640, 44, 120], [690, 30, 206], [740, 40, 140], [780, 24, 170], [520, 22, 96]];
    for (const [x, w, h] of towers) {
      const top = 226 - h;
      p.rect(x - w / 2, top, w, h, body);
      p.rect(x + w / 2 - 4, top, 4, h, dk);
      // kantelen
      for (let k = x - w / 2; k < x + w / 2; k += 6) p.rect(k, top - 4, 3, 4, body);
      // mayo-korst die over de rand druipt
      p.rect(x - w / 2, top - 4, w, 2, mayo);
      for (let k = x - w / 2 + 2; k < x + w / 2 - 2; k += 5) {
        const len = 2 + (FL.hash2(k, top, 5) % 6);
        p.vl(k, top - 2, top - 2 + len, mayoDk);
      }
      // ramen
      for (let y = top + 14; y < 216; y += 22) {
        for (let k = x - w / 2 + 6; k < x + w / 2 - 6; k += 10) {
          if (FL.hash2(k, y, 9) % 3 === 0) continue;
          p.rect(k, y, 3, 5, FL.hash2(k, y, 3) % 4 ? '#f6c431' : '#ff7a2a');
        }
      }
      // spits
      p.poly([[x - w / 2 - 2, top - 4], [x + w / 2 + 2, top - 4], [x, top - 4 - Math.round(w * 0.9)]], '#3a2448');
    }
    // vlag met een frietzak
    p.vl(690, 226 - 206 - 30 - 26, 226 - 206 - 30, '#8a8090');
    p.rect(691, 226 - 206 - 30 - 26, 12, 7, '#d9342b');
    p.rect(695, 226 - 206 - 30 - 25, 4, 5, '#f6c431');
    return (castleC = Pix.outline(c));
  }
  // de muur en de grote poort aan de rechterkant van het voorhof (in de wereld, x 1180..1440)
  function gateWall() {
    if (gateC) return gateC;
    const W = 260, H = 226;
    const c = Pix.canvas(W, H);
    const p = new Pix.Painter(c);
    const st = ['#5a4e6a', '#4e4460', '#665a76'];
    const x0 = 30;
    p.rect(x0, 34, W - x0, H - 34, '#4e4460');
    for (let y = 34, row = 0; y < H; y += 8, row++) {
      for (let x = x0 - (row % 2) * 8; x < W; x += 16) {
        const xx = Math.max(x0, x);
        const col = st[FL.hash2(x, y, 4) % st.length];
        p.rect(xx, y, Math.min(15, x + 15 - xx), 7, col);
        p.hl(xx, xx + Math.min(14, x + 14 - xx), y, Pix.shade(col, 0.15));
      }
    }
    // kantelen en mayo-korst
    for (let x = x0; x < W; x += 14) p.rect(x, 24, 8, 10, '#5a4e6a');
    p.rect(x0, 32, W - x0, 3, '#efe3a6');
    for (let x = x0 + 3; x < W; x += 7) p.vl(x, 35, 35 + (FL.hash2(x, 1, 1) % 7), '#c9b86a');
    // steunbeer links
    p.rect(x0 - 14, 80, 16, H - 80, '#463c58');
    p.rect(x0 - 18, 76, 24, 6, '#5a4e6a');
    // poortboog
    const gx = 120, gw = 70, gtop = 112;
    p.rect(gx - gw / 2 - 6, gtop - 6, gw + 12, H - gtop + 6, '#3a3048');
    p.ell(gx, gtop, gw / 2 + 6, 30, '#3a3048', (x, y) => y <= gtop);
    p.rect(gx - gw / 2, gtop, gw, H - gtop, '#120c18');
    p.ell(gx, gtop, gw / 2, 24, '#120c18', (x, y) => y <= gtop);
    // sluitsteen met de frietzak van Lekkel
    p.rect(gx - 6, gtop - 32, 12, 12, '#7a6a8a');
    p.rect(gx - 3, gtop - 29, 6, 7, '#d9342b');
    p.rect(gx - 2, gtop - 31, 1, 3, '#f6c431'); p.rect(gx, gtop - 32, 1, 4, '#f6c431'); p.rect(gx + 2, gtop - 31, 1, 3, '#f6c431');
    // fakkelhouders
    for (const fx of [gx - gw / 2 - 18, gx + gw / 2 + 18]) {
      p.rect(fx - 2, 150, 5, 4, '#2a2030');
      p.rect(fx - 1, 142, 3, 8, '#6a4a30');
    }
    return (gateC = Pix.outline(c));
  }

  // ======================= Stations =======================
  class Station extends FL.Ent.Entity {
    // o: { px, hw, stall, npc, npcDx, who, need, prompt, panel, locked, talk }
    constructor(run, o) {
      super(run, (o.px - o.hw) * 2, GYW - 120, o.hw * 4, 120);
      this.o = o;
      this.name = o.who;
      this.t = FL.hash2(o.px, 1, 1) % 100 / 37;
      this.z = -3;
    }
    get open() { return !this.o.need || M.stationOpen(this.run.save, this.o.need); }
    get prompt() { return this.open ? this.o.prompt : 'Bekijken'; }
    update(dt) { this.t += dt; }
    interact(run) {
      if (!this.open) {
        FL.Audio.sfx('page');
        const node = FL.Manor.byId[this.o.need];
        run.openDialog(this.o.who, [this.o.locked, 'Bouw "' + node.name + '" via het bouwbord naast Snackbar Lekkel (' + M.nodeCost(run.save, this.o.need) + ' goud).'], { owner: this, color: '#e0c07a' });
        return;
      }
      FL.Audio.sfx('menuSelect');
      run.openPanel(new this.o.panel(run));
    }
    draw(g) {
      const o = this.o;
      const fr = Math.floor(this.t * 2) % 2;
      if (o.stall) Pix.drawP(g, S.get(this.open ? o.stall : 'stallClosed'), o.px, GY);
      if (o.npc) {
        const nx = o.px + (this.open ? o.npcDx : o.hw + 6);
        const face = this.run.player.cx < nx * 2 ? -1 : 1;
        Pix.drawP(g, S.get(o.npc + fr), nx, GY, face < 0 ? { flip: true } : null);
        if (o.npc === 'npcBernard' && this.open) Pix.drawP(g, S.get('npcPrikkie' + fr), nx + 12, GY);
      }
      // uitroepteken als je hier iets kunt doen
      if (this.open && o.hint && o.hint(this.run.save) && fr) {
        const nx = o.px + (o.npc ? o.npcDx : 0);
        D.text(g, '!', nx, GY - (o.npc ? 46 : 54), { color: '#ffd23f', align: 'center' });
      }
    }
  }

  // ======================= De status =======================
  class ManorState extends FL.States.Run {
    enter(params) {
      const pre = FL.Save.load() || FL.Save.fresh();
      const heir = (params && params.heir) || pre.currentHeir || FL.Heirs.founder(pre.generation);
      this.save = this.initCommon(Object.assign({}, params, { heir }));
      this.hub = true;
      this.locked = false;
      this.preOpened = null;
      this.goldTax = 1;
      this.seed = 0;
      this.castle = null;
      this.gold = this.save.gold;
      this.enterT = -1;
      this.manorArt = FL.Manor.drawManor(this.save.manor.upgrades);

      const room = new HubRoom();
      this.room = room;
      this.cur = { id: 'voorhof', room, entities: [], visited: true, chests: 0 };
      this.rooms = { voorhof: this.cur };
      this.entities = this.cur.entities;
      this.roomsSeen = 1;

      const UI = FL.ManorUI;
      const add = (o) => this.entities.push(new Station(this, o));
      add({ px: 474, hw: 22, stall: 'bouwbord', who: 'Bouwbord van Snackbar Lekkel', prompt: 'Bouwen', panel: UI.ManorTree,
        hint: (s) => FL.Manor.NODES.some((n) => M.canBuyNode(s, n.id)) });
      add({ px: 610, hw: 36, stall: 'stallSmid', npc: 'npcBernard', npcDx: -30, who: 'Bernard Eikenhout', need: 'smid', prompt: 'Smidse',
        panel: UI.SmithPanel, locked: 'Bernard staat met zijn egel Prikkie bij een stapel planken. "Geef me een smidse en ik smeed alles wat je uit dat kasteel sleept."',
        hint: (s) => FL.Equipment.ITEMS.some((it) => M.itemState(s, it) === 'blueprint' && s.gold >= M.itemCost(s, it)) });
      add({ px: 776, hw: 34, stall: 'stallSaus', npc: 'npcSausophie', npcDx: -28, who: 'Sausophie de Saustovenares', need: 'stovenares', prompt: 'Runenaltaar',
        panel: UI.RunePanel, locked: 'Sausophie roert in een lege pan. "Zonder tent kan ik geen runen binden. De wind waait mijn saus weg."',
        hint: (s) => s.runes.found.some((id) => M.runeState(s, id) === 'found' && s.gold >= M.runeCost(s, id)) });
      add({ px: 940, hw: 36, stall: 'stallBouw', npc: 'npcBram', npcDx: -30, who: 'Bamibrokbram de Architect', need: 'architect', prompt: 'Architect',
        panel: UI.ArchitectPanel, locked: 'Bamibrokbram tekent met een stuk krijt op de keien. "Een architect zonder bouwkeet is gewoon een man met krijt."' });
      add({ px: 1244, hw: 18, npc: 'npcJoris', npcDx: 0, who: 'Poortwachter Joris', prompt: 'Naar het kasteel', panel: UI.TollPanel });
      const tako = FL.Ent.create(this, { type: 'tako', tx: 0, ty: 0, x: 1080 * 2, y: GYW, props: {} });
      if (tako) this.entities.push(tako);

      this.player = new FL.Player(this, this.heir, 150, GYW);
      this.player.facing = 1;
      this.camera.snap(this.player, this.room);
      FL.TraitSystem.onRunEnter(this);
      // tekst op het landgoed blijft leesbaar (de traits werken pas in het kasteel op de letters)
      D.textTransform = (s) => s;
      FL.Audio.playMusic('manor');
      const node = (FL.Manor.NODES.filter((n) => !n.root && M.level(this.save, n.id) > 0)).length;
      this.showBanner('HET VOORHOF', node ? 'Snackbar Lekkel - ' + node + ' bouwdelen' : 'Snackbar Lekkel wacht op uitbreiding', '#ffd23f', 3);
    }

    // ---------- panelen ----------
    openPanel(p) { this.panel = p; }
    closePanel() {
      this.panel = null;
      this.refreshMeta();
    }
    // Na een aankoop: save opnieuw lezen, stats en het landgoed opnieuw opbouwen.
    refreshMeta() {
      this.save = FL.Save.load() || this.save;
      this.gold = this.save.gold;
      this.meta = M.totals(this.save);
      this.curse = this.meta.curse;
      this.player.applyMeta(this.meta);
      this.manorArt = FL.Manor.drawManor(this.save.manor.upgrades);
    }

    // De tol betalen en door de poort.
    enterCastle() {
      if (this.enterT >= 0) return;
      const toll = M.toll(this.save);
      FL.Save.update((s) => { s.gold = toll.keep; });
      this.save.gold = toll.keep;
      this.gold = toll.keep;
      this.panel = null;
      this.enterT = 0;
      FL.Audio.sfx('toll');
      if (toll.take > 0) this.floatText(1244 * 2, GYW - 110, '-' + toll.take + ' goud', '#ffd23f');
      this.showBanner('DE POORT GAAT OPEN', this.save.architect.locked ? 'Hetzelfde kasteel als de vorige keer' : 'Het Mayonaiseslot schuift opnieuw in elkaar', '#d8572a', 2);
    }

    // Opgeven op het voorhof (pauzemenu): het goud ligt al in de save, dus de grafsteen telt niets extra.
    summary() {
      const s = super.summary();
      s.gold = 0;
      s.place = 'het voorhof van Snackbar Lekkel';
      return s;
    }

    // ---------- geen kaart, geen deuren ----------
    openMap() {}
    checkExit() {}
    mapInfo() { return { rooms: [], px: 0, py: 0 }; }

    update(dt) {
      if (this.panel) {
        this.time += dt;
        this.updateFloaters(dt);
        if (this.banner) { this.banner.t += dt; if (this.banner.t > this.banner.dur) this.banner = null; }
        this.panel.update(dt);
        return;
      }
      if (this.enterT >= 0) {
        // de poort gaat omhoog; de erfgenaam loopt naar binnen
        this.enterT += dt;
        this.time += dt;
        this.updateFloaters(dt);
        if (this.banner) { this.banner.t += dt; if (this.banner.t > this.banner.dur) this.banner = null; }
        const p = this.player;
        const target = 1310 * 2;
        if (this.enterT > 0.5) {
          p.facing = p.cx < target ? 1 : -1;
          p.x += U.clamp(target - p.cx, -320 * dt, 320 * dt);
        }
        if (this.enterT > 1.6 && !this.leaving) {
          this.leaving = true;
          FL.Game.change('CASTLE_RUN', { heir: this.heir, architect: true });
        }
        this.camera.follow(p, this.room, dt);
        return;
      }
      super.update(dt);
    }

    // ---------- tekenen ----------
    renderBack(g) {
      const cx = this.camera.px;
      g.drawImage(sky(), 0, 0);
      g.drawImage(farHills(), -Math.round(cx * 0.15), 0);
      g.drawImage(castleFar(), -Math.round(cx * 0.35), 0);
    }
    renderBackWorld(g) {
      // het landgoed van Snackbar Lekkel, met de grond op dezelfde lijn als het voorhof
      g.drawImage(this.manorArt, 40, GY - FL.Manor.GY);
      // muur en poort
      g.drawImage(gateWall(), 1180, 0);
      const lift = this.enterT >= 0 ? U.clamp((this.enterT - 0.15) / 0.8, 0, 1) : 0;
      const gx = 1180 + 120, gw = 70, top = 112;
      const bottom = GY - Math.round(lift * 104);
      // valhek
      g.save();
      g.beginPath();
      g.rect(gx - gw / 2, top - 24, gw, GY - top + 24);
      g.clip();
      for (let x = gx - gw / 2 + 4; x < gx + gw / 2; x += 9) {
        g.fillStyle = OUT; g.fillRect(x - 1, top - 30, 4, bottom - top + 30);
        g.fillStyle = '#6a6070'; g.fillRect(x, top - 30, 2, bottom - top + 28);
        g.fillStyle = OUT; g.fillRect(x - 1, bottom - 4, 4, 4);
        g.fillStyle = '#8a8098'; g.fillRect(x, bottom - 4, 2, 3);
      }
      for (let y = bottom - 10; y > top - 30; y -= 18) {
        g.fillStyle = OUT; g.fillRect(gx - gw / 2, y - 1, gw, 4);
        g.fillStyle = '#5a5060'; g.fillRect(gx - gw / 2, y, gw, 2);
      }
      g.restore();
      // fakkelvlammen naast de poort
      for (const fx of [1180 + 120 - 35 - 18, 1180 + 120 + 35 + 18]) {
        const f = Math.floor(this.time * 8 + fx) % 3;
        g.fillStyle = OUT; g.fillRect(fx - 3, 134 - f, 7, 9 + f);
        g.fillStyle = '#ff7a2a'; g.fillRect(fx - 2, 135 - f, 5, 7 + f);
        g.fillStyle = '#ffd23f'; g.fillRect(fx - 1, 137 - f, 3, 4 + f);
      }
      // lantaarnpalen langs het pad
      for (const lx of [540, 700, 860, 1020, 1150]) {
        g.fillStyle = OUT; g.fillRect(lx - 2, GY - 52, 4, 52); g.fillRect(lx - 5, GY - 62, 11, 11);
        g.fillStyle = '#3a3448'; g.fillRect(lx - 1, GY - 51, 2, 51);
        g.fillStyle = Math.floor(this.time * 3 + lx) % 7 ? '#ffd86a' : '#ffb84a'; g.fillRect(lx - 4, GY - 61, 9, 9);
        g.fillStyle = '#fff6c0'; g.fillRect(lx - 1, GY - 58, 3, 4);
      }
    }

    render(g, ui) {
      super.render(g, ui);
      if (this.enterT >= 0) {
        const k = U.clamp((this.enterT - 0.9) / 0.7, 0, 1);
        D.dim(ui, k, '#000000');
      }
    }
  }

  FL.States.Manor = ManorState;
})(window.FL = window.FL || {});
