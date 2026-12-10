// Frietchinees Legacy — game/manor-ui.js
// De schermen van het voorhof (MANOR_HUB):
//   ManorTree      de bouwboom van het landgoed: Snackbar Lekkel groeit zichtbaar mee met elke upgrade
//   SmithPanel     Bernards smidse: blauwdrukken kopen, 5 slots uitrusten binnen het draaggewicht
//   RunePanel      Sausophies runenaltaar: gevonden runen kopen en er één per slot aanleggen
//   ArchitectPanel Bamibrokbram zet het kasteel van de vorige run vast (40% goudbelasting)
//   TollPanel      Poortwachter Joris neemt de tol (al je goud) en opent de poort naar het Mayonaiseslot
// Elk paneel: update(dt) leest de invoer, draw(g) tekent op de UI-laag (480x270). Sluiten via hub.closePanel().
(function (FL) {
  'use strict';
  const U = FL.U;
  const D = FL.Draw;
  const I = FL.Input;
  const Pix = FL.Pix;
  const S = FL.Sprites;
  const M = FL.Meta;
  const OUT = '#111118';

  const ok = () => I.pressed('confirm') || I.pressed('attack');
  const back = () => I.pressed('back') || I.pressed('pause');

  function goldLabel(g, gold, x, y, t) {
    const txt = String(gold);
    const w = D.measure(txt);
    D.coin(g, x - w - 8, y + 4, t);
    D.text(g, txt, x, y, { color: '#ffd23f', align: 'right' });
  }
  function pixDisc(g, X, Y, r, col) {
    g.fillStyle = col;
    for (let dy = -r; dy <= r; dy++) {
      const hw = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)));
      g.fillRect(X - hw, Y + dy, hw * 2 + 1, 1);
    }
  }
  function dotted(g, x0, y0, x1, y1, col) {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 3));
    g.fillStyle = col;
    for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1);
  }
  function wrapLines(g, text, x, y, w, col, max) {
    const lines = D.wrap(text, w);
    lines.slice(0, max || 9).forEach((ln, i) => D.text(g, ln, x, y + i * 10, { color: col || '#f3efe2', outline: false, shadow: OUT }));
    return Math.min(lines.length, max || 9) * 10;
  }
  // Een berichtje onderaan het paneel (zoals "Te weinig goud").
  class Msg {
    constructor() { this.text = ''; this.t = 0; this.col = '#f3efe2'; }
    set(text, good) { this.text = text; this.t = 2.6; this.col = good ? '#9fe07a' : '#ff8a6a'; }
    update(dt) { this.t = Math.max(0, this.t - dt); }
    draw(g, x, y, align) { if (this.t > 0) D.text(g, this.text, x, y, { color: this.col, align: align || 'left', alpha: Math.min(1, this.t * 2) }); }
  }

  // ======================= Bouwboom van het landgoed =======================
  let skyCache = null;
  function manorSky() {
    if (skyCache) return skyCache;
    const c = Pix.canvas(480, 270);
    const p = new Pix.Painter(c);
    const top = [26, 18, 48], bot = [120, 60, 70];
    for (let y = 0; y < 270; y++) {
      const k = Math.min(1, y / 220);
      const col = 'rgb(' + top.map((v, i) => Math.round(v + (bot[i] - v) * k)).join(',') + ')';
      p.rect(0, y, 480, 1, col);
    }
    for (let i = 0; i < 70; i++) {
      const x = FL.hash2(i, 3, 11) % 480, y = FL.hash2(i, 7, 13) % 150;
      p.px(x, y, i % 5 ? '#c8c0e0' : '#ffffff');
    }
    p.disc(420, 40, 12, '#f0d078');
    p.disc(424, 37, 10, 'rgba(26,18,48,0.85)');
    // heuvels van Frietopolis en de grond
    for (let x = 0; x < 480; x++) {
      const h = 34 + Math.round(Math.sin(x * 0.03) * 8 + Math.sin(x * 0.011 + 1) * 10);
      p.vl(x, 208 - h, 208, '#2a2238');
    }
    p.rect(0, 208, 480, 62, '#3a5a2e');
    p.dither(0, 208, 480, 6, '#4a7a3a', 0.5);
    p.rect(0, 214, 480, 56, '#2a3a22');
    return (skyCache = c);
  }

  class ManorTree {
    constructor(hub) {
      this.hub = hub;
      this.t = 0;
      this.msg = new Msg();
      this.rebuild();
      // begin bij de goedkoopste node die je nu kunt bouwen (of bij de snackbar zelf)
      const buy = FL.Manor.NODES.filter((n) => M.canBuyNode(this.save, n.id));
      buy.sort((a, b) => M.nodeCost(this.save, a.id) - M.nodeCost(this.save, b.id));
      this.sel = buy.length ? buy[0].id : 'snackbar';
      this.flashT = 0;
    }
    rebuild() {
      this.save = M.load();
      this.art = FL.Manor.drawManor(this.save.manor.upgrades);
    }
    visible() { return FL.Manor.NODES.filter((n) => M.visible(this.save, n.id)); }
    move(dx, dy) {
      const cur = FL.Manor.byId[this.sel];
      let best = null, bs = 1e9;
      for (const n of this.visible()) {
        if (n === cur) continue;
        const vx = n.at[0] - cur.at[0], vy = n.at[1] - cur.at[1];
        const along = vx * dx + vy * dy;
        if (along <= 2) continue;
        const perp = Math.abs(vx * dy - vy * dx);
        if (perp > along * 1.8) continue;
        const score = along + perp * 2.2;
        if (score < bs) { bs = score; best = n; }
      }
      if (best) {
        this.sel = best.id;
        FL.Audio.sfx('menuMove');
      }
    }
    buy() {
      const n = FL.Manor.byId[this.sel];
      const s = this.save;
      if (n.root) { this.msg.set('Snackbar Lekkel staat er al sinds de stamvader. Kies een bouwdeel.'); FL.Audio.sfx('nomana'); return; }
      if (M.level(s, n.id) >= n.max) { this.msg.set(n.name + ' is helemaal uitgebouwd.'); FL.Audio.sfx('nomana'); return; }
      const c = M.nodeCost(s, n.id);
      if (s.gold < c) { this.msg.set('Te weinig goud: je hebt ' + s.gold + ', dit kost ' + c + '.'); FL.Audio.sfx('nomana'); return; }
      if (!M.buyNode(n.id)) return;
      FL.Audio.sfx('build');
      this.flashT = 0.5;
      this.rebuild();
      const l = M.level(this.save, n.id);
      this.msg.set(n.name + (n.max > 1 ? ' - niveau ' + l + '/' + n.max : ' gebouwd!') + (n.unlock ? ' (nieuwe erfgenamen vanaf de volgende generatie)' : ''), true);
      this.hub.refreshMeta();
    }
    update(dt) {
      this.t += dt;
      this.flashT = Math.max(0, this.flashT - dt);
      this.msg.update(dt);
      if (I.pressed('left')) this.move(-1, 0);
      if (I.pressed('right')) this.move(1, 0);
      if (I.pressed('up')) this.move(0, -1);
      if (I.pressed('down')) this.move(0, 1);
      if (ok()) this.buy();
      if (back()) { FL.Audio.sfx('menuBack'); this.hub.closePanel(); }
    }
    draw(g) {
      const s = this.save;
      const OX = 40, OY = 20;
      g.drawImage(manorSky(), 0, 0);
      g.drawImage(this.art, OX, OY);
      if (this.flashT > 0) D.dim(g, this.flashT * 0.6, '#fff6c0');
      const vis = this.visible();
      // takken van de boom
      for (const n of vis) {
        for (const pid of n.parents) {
          const p = FL.Manor.byId[pid];
          if (!M.visible(s, pid)) continue;
          dotted(g, OX + n.at[0], OY + n.at[1], OX + p.at[0], OY + p.at[1], M.level(s, n.id) > 0 ? '#ffd86a' : 'rgba(243,239,226,0.55)');
        }
      }
      // nodes
      for (const n of vis) {
        const X = OX + n.at[0], Y = OY + n.at[1];
        const l = M.level(s, n.id);
        let col;
        if (n.root) col = '#f3efe2';
        else if (l >= n.max) col = '#ffd23f';
        else if (M.canBuyNode(s, n.id)) col = '#7ae05a';
        else col = '#a85a4a';
        const sel = n.id === this.sel;
        if (sel) pixDisc(g, X, Y, 7 + (Math.floor(this.t * 4) % 2), '#ffffff');
        pixDisc(g, X, Y, 5, OUT);
        pixDisc(g, X, Y, 4, col);
        if (l > 0 && !n.root) pixDisc(g, X, Y, 2, l >= n.max ? '#fff6c0' : '#2a5a1a');
        if (n.root) pixDisc(g, X, Y, 2, '#c0302a');
      }
      // kop
      D.panel(g, 4, 2, 472, 16, { style: 'dark' });
      D.text(g, 'LANDGOED VAN SNACKBAR LEKKEL', 10, 6, { color: '#ffd23f' });
      const built = FL.Manor.NODES.filter((n) => !n.root && M.level(s, n.id) > 0).length;
      D.text(g, built + '/' + (FL.Manor.NODES.length - 1) + ' bouwdelen', 200, 6, { color: '#c9b98a' });
      goldLabel(g, s.gold, 470, 6, this.t);
      // info
      const n = FL.Manor.byId[this.sel];
      const l = M.level(s, n.id);
      D.panel(g, 6, 210, 468, 56);
      D.text(g, n.name, 14, 216, { color: '#ffd23f' });
      if (n.rl) D.text(g, 'Rogue Legacy: ' + n.rl, 466, 216, { color: '#6a6070', align: 'right' });
      if (!n.root) D.text(g, 'niveau ' + l + '/' + n.max, 14 + D.measure(n.name) + 8, 216, { color: '#c9b98a' });
      wrapLines(g, n.desc(l), 14, 228, 452, '#f3efe2', 2);
      let costTxt, costCol;
      if (n.root) { costTxt = ''; costCol = '#f3efe2'; }
      else if (l >= n.max) { costTxt = 'Volledig uitgebouwd'; costCol = '#ffd23f'; }
      else {
        const c = M.nodeCost(s, n.id);
        costTxt = 'Bouwen: ' + c + ' goud';
        costCol = s.gold >= c ? '#9fe07a' : '#ff8a6a';
      }
      if (this.msg.t > 0) this.msg.draw(g, 14, 251);
      else D.text(g, costTxt, 14, 251, { color: costCol });
      D.text(g, 'Pijltjes kiezen  Enter bouwen  Esc terug', 466, 251, { color: '#6a6070', align: 'right' });
    }
  }

  // ======================= Lijstpanelen (smidse en runenaltaar) =======================
  class ListPanel {
    constructor(hub) {
      this.hub = hub;
      this.t = 0;
      this.tab = 0;
      this.row = 0;
      this.msg = new Msg();
      this.save = M.load();
    }
    get slots() { return FL.Equipment.SLOTS; }
    rows() { return []; }
    use() {}
    update(dt) {
      this.t += dt;
      this.msg.update(dt);
      const n = this.slots.length;
      if (I.pressed('left')) { this.tab = (this.tab + n - 1) % n; FL.Audio.sfx('menuMove'); }
      if (I.pressed('right')) { this.tab = (this.tab + 1) % n; FL.Audio.sfx('menuMove'); }
      const rn = this.rows().length;
      if (I.pressed('up')) { this.row = (this.row + rn - 1) % rn; FL.Audio.sfx('menuMove'); }
      if (I.pressed('down')) { this.row = (this.row + 1) % rn; FL.Audio.sfx('menuMove'); }
      if (ok()) this.use();
      if (back()) { FL.Audio.sfx('menuBack'); this.hub.closePanel(); }
    }
    frame(g, title, color) {
      D.dim(g, 0.7);
      D.panel(g, 10, 8, 460, 254);
      D.text(g, title, 20, 15, { color });
      goldLabel(g, this.save.gold, 460, 15, this.t);
      // tabs
      this.slots.forEach((sl, i) => {
        const x = 22 + i * 66, y = 28;
        const sel = i === this.tab;
        D.panel(g, x, y, 64, 18, sel ? { border: '#ffd23f', hi: '#fff6c0' } : { style: 'stone' });
        Pix.drawP(g, S.gearIcon(sl.id, sel ? '#ffd23f' : '#a8a0b8'), x + 10, y + 9);
        D.text(g, sl.name, x + 20, y + 6, { color: sel ? '#ffd23f' : '#8a8090', outline: false });
      });
      D.text(g, '◀ ▶ slot  ▲ ▼ kiezen  Enter  Esc', 460, 228, { color: '#6a6070', align: 'right', raw: true });
    }
  }

  class SmithPanel extends ListPanel {
    rows() {
      const slot = this.slots[this.tab].id;
      return FL.Equipment.ITEMS.filter((it) => it.slot === slot);
    }
    use() {
      const it = this.rows()[this.row];
      const r = M.useItem(it.id);
      this.save = M.load();
      if (!r) return;
      this.msg.set(r.text, r.ok);
      FL.Audio.sfx(r.ok ? (r.buy ? 'buy' : 'menuSelect') : 'nomana');
      if (r.ok) this.hub.refreshMeta();
    }
    draw(g) {
      const s = this.save;
      this.frame(g, 'BERNARDS SMIDSE', '#e8822a');
      const rows = this.rows();
      const cap = M.weightCap(s), used = M.weightUsed(s);
      rows.forEach((it, i) => {
        const y = 52 + i * 17;
        const st = M.itemState(s, it);
        const sel = i === this.row;
        if (sel) D.panel(g, 18, y - 3, 236, 16, { border: '#ffd23f', hi: '#fff6c0', fill: 'rgba(60,44,30,0.95)' });
        const known = st !== 'unknown';
        Pix.drawP(g, st === 'blueprint' ? S.blueprintIcon(it.slot, it.color) : S.gearIcon(it.slot, known ? it.color : '#3a3446'), 30, y + 4);
        D.text(g, known ? it.name : 'T' + it.tier + ' - ???', 42, y, { color: known ? (sel ? '#ffd23f' : '#f3efe2') : '#5a5260', outline: false });
        let txt = '', col = '#8a8090';
        if (st === 'blueprint') { const c = M.itemCost(s, it); txt = c + 'g'; col = s.gold >= c ? '#ffd23f' : '#a85a4a'; }
        else if (st === 'owned') { txt = M.fits(s, it) ? 'in bezit' : 'te zwaar'; col = M.fits(s, it) ? '#c9b98a' : '#ff8a6a'; }
        else if (st === 'equipped') { txt = 'AAN'; col = '#9fe07a'; }
        D.text(g, txt, 248, y, { color: col, align: 'right', outline: false });
      });
      // details
      const it = rows[this.row];
      const st = M.itemState(s, it);
      const x = 264;
      D.panel(g, x - 4, 48, 206, 172, { style: 'stone' });
      if (st === 'unknown') {
        D.text(g, 'Onbekend stuk (tier ' + it.tier + ')', x + 4, 56, { color: '#8a8090' });
        wrapLines(g, 'Bernard heeft hier nog geen blauwdruk van. Blauwdrukken zitten in kisten; hoe dieper in het kasteel, hoe beter.', x + 4, 70, 190, '#c9b98a');
      } else {
        D.text(g, it.name, x + 4, 54, { color: it.color });
        D.text(g, 'Set: ' + it.setName + '  -  tier ' + it.tier, x + 4, 65, { color: '#c9b98a', outline: false });
        let y = 78 + wrapLines(g, it.lore, x + 4, 78, 192, '#a8a0b8', 3) + 2;
        for (const line of FL.Equipment.statText(it.stats)) { D.text(g, line, x + 4, y, { color: '#9fe07a', outline: false }); y += 10; }
        if (it.fx) {
          for (const k in it.fx) { D.text(g, '+' + it.fx[k] + ' ' + FL.Runes.DEFS[k].name.replace('-rune', ''), x + 4, y, { color: FL.Runes.DEFS[k].color, outline: false }); y += 10; }
        }
        D.text(g, 'Gewicht ' + it.weight, x + 4, y + 2, { color: '#c8c4d0', outline: false });
        // vergelijking met wat je nu draagt
        const curId = s.equipment.equipped[it.slot];
        const cur = curId ? FL.Equipment.byId[curId] : null;
        const cy = 188;
        D.rule(g, x + 2, x + 196, cy - 4);
        if (cur && cur !== it) {
          D.text(g, 'Nu: ' + cur.name, x + 4, cy, { color: '#8a8090', outline: false });
          const diff = [];
          for (const k of ['hp', 'mp', 'str', 'int', 'armor']) {
            const d = (it.stats[k] || 0) - (cur.stats[k] || 0);
            if (d) diff.push((d > 0 ? '+' : '') + d + ' ' + FL.Equipment.STAT_LABEL[k]);
          }
          D.text(g, diff.join('  ') || 'geen verschil', x + 4, cy + 11, { color: '#c9b98a', outline: false });
        } else if (cur === it) {
          D.text(g, 'Dit draag je nu. Enter legt het af.', x + 4, cy, { color: '#9fe07a', outline: false });
        } else {
          D.text(g, 'Dit slot is nu leeg.', x + 4, cy, { color: '#8a8090', outline: false });
        }
      }
      // draaggewicht
      D.text(g, 'Draaggewicht', 20, 228, { color: '#c8c4d0' });
      D.bar(g, 90, 229, 160, 6, cap ? used / cap : 0, used > cap ? '#d9342b' : '#c79a2e');
      D.text(g, used + '/' + cap, 256, 228, { color: '#c8c4d0' });
      if (this.msg.t > 0) this.msg.draw(g, 20, 244);
      else D.text(g, 'Bernard: "Elk blauwdrukje uit het kasteel smeed ik voor je, als het goud er is."', 20, 244, { color: '#8a8090', outline: false });
    }
  }

  class RunePanel extends ListPanel {
    get slots() { return FL.Runes.SLOTS.map((s) => ({ id: s.id, name: s.name })); }
    rows() {
      const slot = this.slots[this.tab].id;
      return FL.Runes.ORDER.map((type) => type + ':' + slot);
    }
    use() {
      const id = this.rows()[this.row];
      const r = M.useRune(id);
      this.save = M.load();
      if (!r) return;
      this.msg.set(r.text, r.ok);
      FL.Audio.sfx(r.ok ? (r.buy ? 'rune' : 'menuSelect') : 'nomana');
      if (r.ok) this.hub.refreshMeta();
    }
    draw(g) {
      const s = this.save;
      this.frame(g, 'SAUSOPHIES RUNENALTAAR', '#c88aff');
      const rows = this.rows();
      rows.forEach((id, i) => {
        const y = 52 + i * 15;
        const info = FL.Runes.describe(id);
        const st = M.runeState(s, id);
        const sel = i === this.row;
        if (sel) D.panel(g, 18, y - 3, 236, 15, { border: '#c88aff', hi: '#f0d0ff', fill: 'rgba(50,30,60,0.95)' });
        const known = st !== 'unknown';
        Pix.drawP(g, S.runeIcon(known ? info.def.color : '#3a3446'), 30, y + 3);
        D.text(g, known ? info.def.name : '???', 42, y, { color: known ? (sel ? '#f0d0ff' : '#f3efe2') : '#5a5260', outline: false });
        let txt = '', col = '#8a8090';
        if (st === 'found') { const c = M.runeCost(s, id); txt = c + 'g'; col = s.gold >= c ? '#ffd23f' : '#a85a4a'; }
        else if (st === 'owned') { txt = 'in bezit'; col = '#c9b98a'; }
        else if (st === 'equipped') { txt = 'GEBONDEN'; col = '#9fe07a'; }
        D.text(g, txt, 248, y, { color: col, align: 'right', outline: false });
      });
      const id = rows[this.row];
      const info = FL.Runes.describe(id);
      const st = M.runeState(s, id);
      const x = 264;
      D.panel(g, x - 4, 48, 206, 172, { style: 'stone' });
      if (st === 'unknown') {
        D.text(g, 'Onbekende rune', x + 4, 56, { color: '#8a8090' });
        wrapLines(g, 'Runen vind je in de paarse uitdagingskisten in het kasteel. Elke rune hoort bij één plek: ' + info.slot.name + '.', x + 4, 70, 190, '#c9b98a');
      } else {
        D.text(g, info.def.name, x + 4, 54, { color: info.def.color });
        D.text(g, 'Plek: ' + info.slot.name + '  -  Rogue Legacy: ' + info.def.rl, x + 4, 65, { color: '#c9b98a', outline: false });
        wrapLines(g, info.def.desc + ' Meerdere runen van dezelfde soort stapelen.', x + 4, 79, 192, '#f3efe2', 4);
      }
      // actieve effecten (runen + uitrusting)
      const fx = M.totals(s).fx;
      D.rule(g, x + 2, x + 196, 140);
      D.text(g, 'Actief (runen + uitrusting):', x + 4, 145, { color: '#c8c4d0', outline: false });
      let yy = 157, xx = x + 4;
      for (const k of FL.Runes.ORDER) {
        if (!fx[k]) continue;
        const t = FL.Runes.DEFS[k].name.replace('-rune', '') + ' x' + fx[k];
        const w = D.measure(t) + 8;
        if (xx + w > x + 198) { xx = x + 4; yy += 10; }
        D.text(g, t, xx, yy, { color: FL.Runes.DEFS[k].color, outline: false });
        xx += w;
      }
      if (yy === 157 && xx === x + 4) D.text(g, 'nog niets', x + 4, 157, { color: '#6a6070', outline: false });
      const found = s.runes.found.length;
      D.text(g, 'Gevonden: ' + found + '/55  -  in bezit: ' + s.runes.owned.length, 20, 228, { color: '#c8c4d0' });
      if (this.msg.t > 0) this.msg.draw(g, 20, 244);
      else D.text(g, 'Sausophie: "Een rune is een saus die nooit opdroogt. Welke wil je binden?"', 20, 244, { color: '#8a8090', outline: false });
    }
  }

  // ======================= Architect en Poortwachter =======================
  class TalkPanel {
    constructor(hub, who, color, sprite) {
      this.hub = hub;
      this.who = who;
      this.color = color;
      this.sprite = sprite;
      this.t = 0;
      this.msg = new Msg();
    }
    update(dt) {
      this.t += dt;
      this.msg.update(dt);
      if (this.menu.update(dt) === null && I.pressed('pause')) this.hub.closePanel();
    }
    frame(g, lines) {
      D.dim(g, 0.6);
      D.panel(g, 70, 40, 340, 190);
      D.panel(g, 82, 33, D.measure(this.who) + 18, 15, { fill: 'rgba(70,44,24,0.97)' });
      D.text(g, this.who, 91, 37, { color: this.color, outline: false });
      Pix.drawP(g, S.get(this.sprite + (Math.floor(this.t * 2) % 2)), 104, 96);
      let y = 56;
      for (const ln of lines) {
        y += wrapLines(g, ln.text, 128, y, 270, ln.color || '#f3efe2', 4) + 4;
      }
      return y;
    }
  }

  class ArchitectPanel extends TalkPanel {
    constructor(hub) {
      super(hub, 'Bamibrokbram de Architect', '#f6c431', 'npcBram');
      this.build();
    }
    build() {
      const s = M.load();
      this.save = s;
      const A = s.architect;
      this.menu = new FL.UI.Menu([
        { label: () => (A.locked ? 'Kasteel vrijgeven' : 'Kasteel vastzetten'),
          disabled: () => !A.locked && !M.canLock(this.save),
          action: () => {
            M.toggleLock();
            this.build();
            FL.Audio.sfx('build');
            this.msg.set(this.save.architect.locked ? 'Het kasteel blijft staan zoals het was.' : 'Het kasteel mag weer verschuiven.', true);
          } },
        { label: 'Terug', action: () => this.hub.closePanel() }
      ], { onBack: () => this.hub.closePanel() });
    }
    draw(g) {
      const A = this.save.architect;
      const lines = [
        { text: '"Elke keer dat jullie naar binnen gaan, schuift het Mayonaiseslot in elkaar als een slordige stapel bamiblokken. Ik kan het laten staan zoals het de vorige keer was."' },
        { text: 'Vastzetten = hetzelfde kasteel (zelfde seed). Kisten die je toen opende blijven leeg, en Bamibrokbram houdt 40% van al het goud dat je vindt.', color: '#c9b98a' }
      ];
      const y = this.frame(g, lines);
      let st;
      if (A.locked) st = 'Status: VASTGEZET (seed ' + A.seed + ', ' + (A.opened || []).length + ' kisten leeg)';
      else if (A.lastSeed) st = 'Status: vrij. Vorige kasteel: seed ' + A.lastSeed;
      else st = 'Status: vrij. Er is nog geen vorig kasteel om vast te zetten.';
      D.text(g, st, 128, y + 2, { color: A.locked ? '#ffd23f' : '#9fe07a' });
      this.menu.draw(g, 240, 186, { lh: 14 });
      this.msg.draw(g, 240, 218, 'center');
    }
  }

  class TollPanel extends TalkPanel {
    constructor(hub) {
      super(hub, 'Poortwachter Joris', '#d8572a', 'npcJoris');
      this.save = M.load();
      this.menu = new FL.UI.Menu([
        { label: 'Tol betalen en naar binnen', action: () => this.hub.enterCastle() },
        { label: 'Nog even niet', action: () => this.hub.closePanel() }
      ], { onBack: () => this.hub.closePanel() });
    }
    draw(g) {
      const s = this.save;
      const toll = M.toll(s);
      const lines = [
        { text: '"Halt. Niemand gaat het Mayonaiseslot in zonder tol. Ik ken het geheim van de kern, en ik ken ook je portemonnee."' },
        { text: 'Joris neemt al het goud dat je nog hebt' + (toll.keep ? ', maar laat je ' + Math.round(M.keepFrac(s) * 100) + '% houden (Tolhuisje).' : '. Geef het dus eerst uit op het landgoed!'), color: '#c9b98a' }
      ];
      let y = this.frame(g, lines);
      D.text(g, 'Tol: ' + toll.take + ' goud   -   je houdt: ' + toll.keep, 128, y + 2, { color: '#ffd23f' });
      if (s.architect.locked) D.text(g, 'Kasteel vastgezet door Bamibrokbram: goud x0,6', 128, y + 14, { color: '#f6c431' });
      this.menu.draw(g, 240, 190, { lh: 14 });
    }
  }

  FL.ManorUI = { ManorTree, SmithPanel, RunePanel, ArchitectPanel, TollPanel };
})(window.FL = window.FL || {});
