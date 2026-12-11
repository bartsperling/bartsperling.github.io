// Frietchinees Legacy — game/extras.js  (versie 1.1)
// Alles wat er na de eerste uitgave bij kwam:
//  - de Snackkar van Loempia-Loes: één winkel per kasteel, op een willekeurige plek (3 dingen te koop, rouleert);
//  - draagbare flessen (HP / saus) en Oma Rina's Noodrantsoen (sta één keer op uit de dood);
//  - een geheime kamer achter een breekbare muur (5 klappen, 3 kisten), hooguit één per kasteel;
//  - het rare mannetje als zeldzame ontmoeting (1 op de 5 kastelen), ergens diep verstopt;
//  - cadeautjes van de maker via de meekijkpagina.
// Welke kamer wat krijgt, ligt vast per kasteel-seed (plan), zodat de Architect hetzelfde kasteel teruggeeft.
(function (FL) {
  'use strict';
  const U = FL.U;
  const Pix = FL.Pix;
  const S = FL.Sprites;
  const D = FL.Draw;
  const I = FL.Input;
  const Ent = FL.Ent;
  const TILE = FL.TILE;
  const T = 32;
  const OUT = '#111118';

  FL.VERSION = '1.3.0';

  const HOSTILE = new Set(['guard', 'mayo', 'bat', 'kanon', 'knakbert', 'knakworstbert', 'vetdruppel', 'uienring', 'kaasplak',
    'pepertje', 'kraai', 'golem', 'pup', 'zoutvaatje', 'mimic', 'portret', 'vorkval', 'stekelbal', 'vetspuwer']);

  // ======================= Plan per kasteel =======================
  // Vlakke vloer van `w` tegels breed met `h` tegels lucht erboven, weg van deuren en andere spullen.
  function floorSpots(room, w, h, strict) {
    const out = [];
    for (let y = h + 1; y < room.h - 2; y++) {
      for (let x = 4; x <= room.w - 4 - w; x++) {
        let ok = true;
        for (let i = 0; i < w && ok; i++) {
          if (room.get(x + i, y + 1) !== TILE.SOLID) ok = false;
          for (let j = 0; j < h && ok; j++) if (room.get(x + i, y - j) !== TILE.EMPTY) ok = false;
        }
        if (!ok) continue;
        const busy = room.spawns.some((sp) => sp.tx >= x - 1 && sp.tx <= x + w && sp.ty >= y - h && sp.ty <= y + 1 &&
          (strict || !HOSTILE.has(sp.type)));
        if (!busy) out.push({ tx: x, ty: y });
      }
    }
    return out;
  }

  // Massief blok van `len`+1 tegels diep en 4 hoog, met ervoor een plek om te staan: daar past een
  // geheime kamer in. x,y = de onderste voorste muurtegel, dir = de kant die de steen in gaat.
  function secretSpots(room, len) {
    const out = [];
    for (let y = 4; y < room.h - 3; y++) {
      for (let x = 3; x < room.w - 3; x++) {
        for (const dir of [1, -1]) {
          const ex = x - dir;
          if (room.get(ex, y) !== TILE.EMPTY || room.get(ex, y - 1) !== TILE.EMPTY || room.get(ex, y + 1) !== TILE.SOLID) continue;
          let ok = true;
          for (let k = 0; k <= len && ok; k++) {
            const tx = x + dir * k;
            if (tx < 2 || tx > room.w - 3) { ok = false; break; }
            for (let yy = y - 2; yy <= y + 1; yy++) if (room.get(tx, yy) !== TILE.SOLID) { ok = false; break; }
          }
          if (ok) out.push({ x, y, dir, len });
        }
      }
    }
    return out;
  }

  // Tweede vorm, voor kamers zonder dik massief: een stenen blok van 7x3 op een vlakke vloer met de
  // kamer erin (zoals het blok van de dwergtunnel, maar dan potdicht). Altijd te beklimmen: 3 hoog.
  const MOVABLE = new Set(['table', 'chair', 'vase', 'barrel', 'candelabra', 'crate', 'urn', 'bucket']);
  function blockSpots(room) {
    const out = [];
    for (let y = 6; y < room.h - 2; y++) {
      for (let x = 4; x <= room.w - 5; x++) {
        for (const dir of [1, -1]) {
          const cols = [];
          for (let k = -1; k <= 6; k++) cols.push(x + dir * k);
          if (cols.some((tx) => tx < 3 || tx > room.w - 4)) continue;
          let ok = true;
          for (const tx of cols) {
            if (room.get(tx, y + 1) !== TILE.SOLID) { ok = false; break; }
            for (let yy = y - 4; yy <= y; yy++) if (room.get(tx, yy) !== TILE.EMPTY) { ok = false; break; }
            if (!ok) break;
          }
          if (!ok) continue;
          const x0 = Math.min(cols[0], cols[7]), x1 = Math.max(cols[0], cols[7]);
          if (room.spawns.some((sp) => sp.tx >= x0 && sp.tx <= x1 && sp.ty >= y - 4 && sp.ty <= y + 1 && !MOVABLE.has(sp.type))) continue;
          out.push({ x, y, dir, len: 6, block: true });
        }
      }
    }
    return out;
  }
  function fillBlock(room, c) {
    for (let k = 0; k <= c.len; k++) for (let yy = c.y - 2; yy <= c.y; yy++) room.set(c.x + c.dir * k, yy, TILE.SOLID);
  }
  // Blijven alle deuren bereikbaar (en de plek voor de muur) als het blok er staat?
  function blockOk(room, c) {
    const snap = room.tiles.slice();
    fillBlock(room, c);
    const ok = !FL.Reach || FL.Reach.doorsConnected(room, [c.x - c.dir, c.y]);
    room.tiles.set(snap);
    room.cache = null;
    return ok;
  }

  const MAN_CHANCE = 0.25;
  function plan(castle) {
    if (castle.specials) return castle.specials;
    const sp = { secret: null, shop: null, man: null };
    const rng = new U.RNG(((castle.seed >>> 0) ^ 0x5ec7e7) >>> 0);
    const calm = (id) => !castle.rooms[id].tags.some((t) => t === 'start' || t === 'boss' || t === 'tele');
    const ids = castle.order.filter(calm);
    const order = rng.shuffle(ids.slice());
    const wantMan = rng.chance(0.2);
    const cache = {};
    const build = (id) => cache[id] || (cache[id] = FL.CastleGen.buildRoom(castle, id, true));

    // 1) de winkel: de eerste kamer (in willekeurige volgorde) met een mooie vlakke plek
    for (const id of order) {
      const room = build(id);
      const spots = floorSpots(room, 5, 4, false);
      if (!spots.length) continue;
      const mid = room.w / 2;
      spots.sort((a, b) => Math.abs(a.tx + 2.5 - mid) - Math.abs(b.tx + 2.5 - mid));
      sp.shop = { id, tx: spots[0].tx, ty: spots[0].ty };
      break;
    }
    // 2) de geheime kamer: liefst ruim (6 breed), anders krapper (4 breed)
    for (const len of [8, 6]) {
      if (sp.secret) break;
      for (const id of order) {
        if (sp.shop && sp.shop.id === id) continue;
        const spots = secretSpots(build(id), len);
        if (!spots.length) continue;
        sp.secret = Object.assign({ id }, rng.pick(spots));
        break;
      }
    }
    // geen dik massief te vinden: dan een stenen blok op een vlakke vloer
    if (!sp.secret) {
      for (const id of order) {
        if (sp.shop && sp.shop.id === id) continue;
        const room = build(id);
        const spots = rng.shuffle(blockSpots(room)).slice(0, 6);
        const hit = spots.find((c) => blockOk(room, c));
        if (!hit) continue;
        sp.secret = Object.assign({ id }, hit);
        break;
      }
    }
    // 3) het rare mannetje (1 op de 5 kastelen): in een doodlopende kamer, zo ver mogelijk van de ingang
    const start = castle.rooms[castle.start];
    const score = (id) => {
      const r = castle.rooms[id];
      return (r.doors.length === 1 ? 100 : 0) + Math.abs(r.gx - start.gx) + Math.abs(r.gy - start.gy);
    };
    if (wantMan) {
      const cand = ids.filter((id) => !(sp.shop && sp.shop.id === id) && !(sp.secret && sp.secret.id === id))
        .sort((a, b) => score(b) - score(a)).slice(0, 14);
      for (const id of cand) {
        const spots = floorSpots(build(id), 3, 3, true);
        if (!spots.length) continue;
        const s = rng.pick(spots);
        sp.man = { id, tx: s.tx, ty: s.ty };
        break;
      }
    }

    // ---- v1.2: twee andere mannetjes en een of twee extra geheime kamers ----
    // Met eigen dobbelstenen, zodat de winkel, de eerste geheime kamer en het schaakmannetje van een
    // (door de Architect vastgezet) kasteel precies blijven staan waar ze stonden.
    const rng2 = new U.RNG(((castle.seed >>> 0) ^ 0x1e9a7b) >>> 0);
    const taken = new Set();
    if (sp.shop) taken.add(sp.shop.id);
    if (sp.secret) taken.add(sp.secret.id);
    if (sp.man) taken.add(sp.man.id);
    // 4) het louche mannetje (eenentwintigen) en het hongerige mannetje (boter, kaas en eieren):
    //    elk in 1 op de 4 kastelen, ergens in een uithoek
    sp.men = [];
    for (const kind of ['kaart', 'ei']) {
      if (!rng2.chance(MAN_CHANCE)) continue;
      const cand = rng2.shuffle(ids.filter((id) => !taken.has(id)).sort((a, b) => score(b) - score(a)).slice(0, 14));
      for (const id of cand) {
        const spots = floorSpots(build(id), 3, 3, true);
        if (!spots.length) continue;
        const s = rng2.pick(spots);
        sp.men.push({ id, tx: s.tx, ty: s.ty, kind });
        taken.add(id);
        break;
      }
    }
    // 5) extra geheime kamers: altijd een tweede, soms (35%) een derde. Liefst in een ander bioom.
    sp.secrets = sp.secret ? [sp.secret] : [];
    const extra = 1 + (rng2.chance(0.35) ? 1 : 0);
    for (let n = 0; n < extra; n++) {
      const usedBiomes = new Set(sp.secrets.map((c) => castle.rooms[c.id].biome));
      const pool = rng2.shuffle(ids.filter((id) => !taken.has(id)));
      const order2 = pool.filter((id) => !usedBiomes.has(castle.rooms[id].biome)).concat(pool.filter((id) => usedBiomes.has(castle.rooms[id].biome)));
      let hit = null;
      for (const len of [8, 6]) {
        if (hit) break;
        for (const id of order2) {
          const spots = secretSpots(build(id), len);
          if (!spots.length) continue;
          hit = Object.assign({ id }, rng2.pick(spots));
          break;
        }
      }
      if (!hit) {
        for (const id of order2) {
          const room = build(id);
          const c = rng2.shuffle(blockSpots(room)).slice(0, 6).find((b) => blockOk(room, b));
          if (!c) continue;
          hit = Object.assign({ id }, c);
          break;
        }
      }
      if (!hit) break;
      sp.secrets.push(hit);
      taken.add(hit.id);
    }
    // 6) de grootste fan van Yair en Marissa: in ELK kasteel, twee tot vier kamers van de ingang
    //    (zo kom je hem elke run tegen). Als laatste gedobbeld, zodat de rest blijft staan waar het stond.
    sp.fan = null;
    const dist = { [castle.start]: 0 };
    const queue = [castle.start];
    while (queue.length) {
      const id = queue.shift();
      for (const d of castle.rooms[id].doors) if (dist[d.to] === undefined) { dist[d.to] = dist[id] + 1; queue.push(d.to); }
    }
    const fanOrder = rng2.shuffle(ids.filter((id) => !taken.has(id) && dist[id] !== undefined))
      .sort((a, b) => Math.abs(dist[a] - 3) - Math.abs(dist[b] - 3));
    for (const id of fanOrder) {
      const spots = floorSpots(build(id), 3, 3, true);
      if (!spots.length) continue;
      const mid = castle.rooms[id].cw * FL.CELL_W / 2;
      spots.sort((a, b) => Math.abs(a.tx + 1.5 - mid) - Math.abs(b.tx + 1.5 - mid));
      const s = spots[Math.min(spots.length - 1, rng2.int(0, 2))];
      sp.fan = { id, tx: s.tx, ty: s.ty };
      taken.add(id);
      break;
    }
    castle.specials = sp;
    return sp;
  }

  // Wordt door CastleGen.buildRoom aangeroepen (alleen als het kasteel een plan heeft).
  function applySpecials(room, castle, id) {
    const sp = castle.specials;
    if (!sp) return;
    if (sp.shop && sp.shop.id === id) {
      // bij de snackkar is het rustig: geen vijanden of vallen in deze kamer
      room.spawns = room.spawns.filter((s) => !HOSTILE.has(s.type));
      room.spawn('winkel', sp.shop.tx + 2, sp.shop.ty, {});
      room.shop = true;
      room.title = 'De Snackkar van Loempia-Loes';
    }
    if (sp.man && sp.man.id === id) room.spawn('mannetje', sp.man.tx + 1, sp.man.ty, {});
    for (const m of sp.men || []) if (m.id === id) room.spawn('mannetje', m.tx + 1, m.ty, { kind: m.kind });
    if (sp.fan && sp.fan.id === id) room.spawn('fan', sp.fan.tx + 1, sp.fan.ty, {});
    for (const c of sp.secrets || (sp.secret ? [sp.secret] : [])) {
      if (c.id !== id) continue;
      if (c.block) {
        // het blok neerzetten; meubels en wanddecor op die plek maken plaats
        const x0 = Math.min(c.x, c.x + c.dir * c.len), x1 = Math.max(c.x, c.x + c.dir * c.len);
        room.spawns = room.spawns.filter((s) => !(s.tx >= x0 && s.tx <= x1 && s.ty >= c.y - 2 && s.ty <= c.y && MOVABLE.has(s.type)));
        fillBlock(room, c);
        FL.CastleGen.pruneDecor(room);
      }
      room.spawn('breekmuur', c.x, c.y, { dir: c.dir, len: c.len });
    }
  }

  // ======================= Breekbare muur + geheime kamer =======================
  // Krassen in een vak van 32x32 pixels (twee tegels); per klap komen er meer bij.
  const CRACKS = [
    [[9, 3], [12, 9], [10, 15], [14, 21]],
    [[12, 9], [18, 12], [21, 18]],
    [[10, 15], [5, 20], [7, 27]],
    [[18, 12], [24, 9], [27, 4]],
    [[14, 21], [19, 26], [17, 31]],
    [[21, 18], [27, 22], [29, 29]]
  ];
  class BreekMuur extends Ent.Entity {
    constructor(run, sp) {
      const dir = sp.props.dir || 1;
      const x0 = Math.min(sp.tx, sp.tx + dir);
      super(run, x0 * T, (sp.ty - 1) * T, 2 * T, 2 * T);
      this.name = 'Muur';
      this.dir = dir;
      this.len = sp.props.len || 8;
      this.tx = sp.tx;
      this.ty = sp.ty;
      this.hits = 0;
      this.hurtable = true;
      this.z = -1;
      this.hitCd = 0;
      this.shakeT = 0;
      this.roomId = run.room && run.room.id;
    }
    update(dt) {
      this.hitCd = Math.max(0, this.hitCd - dt);
      this.shakeT = Math.max(0, this.shakeT - dt);
    }
    takeHit(h) {
      if (this.remove || this.hitCd > 0 || (h && (h.type === 'spikes' || h.type === 'retaliation'))) return null;
      const run = this.run;
      this.hitCd = 0.15;
      this.shakeT = 0.12;
      this.hits++;
      // klinkt hol: hier zit iets achter
      FL.Audio.sfx('land');
      FL.Audio.sfx('block');
      const fx = this.dir > 0 ? this.x : this.x + this.w;
      run.particles.burst(fx, this.cy, { n: 5 + this.hits, speed: [30, 150], life: [0.3, 0.7], size: [2, 3], color: ['#8a8090', '#5a5066', '#c8c4d0'], gravity: 700 });
      run.shake(2 + this.hits * 0.5, 0.1);
      if (this.hits >= 5) this.breakOpen();
      return null;
    }
    breakOpen() {
      const run = this.run, room = run.room;
      this.remove = true;
      this.hurtable = false;
      // de ramen en bogen van deze kamer blijven staan waar ze stonden
      room.keepOps = room.openings || [];
      for (let k = 0; k < this.len; k++) {
        for (let yy = this.ty - 1; yy <= this.ty; yy++) room.set(this.tx + this.dir * k, yy, TILE.EMPTY);
      }
      // drie kisten in het kamertje
      const n = this.len - 2;
      const tiers = ['brons', 'zilver', 'zilver'];
      for (let i = 0; i < 3; i++) {
        const fx = 2 + (n - 1) * (i + 0.5) / 3 + 0.5;       // tegel-offset vanaf de voorkant
        const wx = (this.tx + this.dir * fx + (this.dir > 0 ? 0 : 1)) * T;
        const sp = { type: 'chest', tx: this.tx + this.dir * Math.round(fx), ty: this.ty, x: wx, y: (this.ty + 1) * T, props: { tier: tiers[i] } };
        sp.key = room.id + ':geheim' + i;
        const e = Ent.create(run, sp);
        if (!e) continue;
        if (run.preOpened && run.preOpened.has(sp.key) && e.markEmpty) e.markEmpty();
        else run.cur.chests++;
        run.entities.push(e);
      }
      FL.Audio.sfx('boom');
      FL.Audio.sfx('crash');
      run.shake(8, 0.4);
      run.hitstop(0.08);
      Ent.debris(run, this.cx, this.cy, ['#8a8090', '#5a5066', '#3a3446', '#c8c4d0'], 22, 1.3);
      run.particles.smoke(this.cx, this.cy, 8);
      run.showBanner('GEHEIME KAMER!', 'De muur was hol. Drie kisten, helemaal voor jou.', '#ffd23f', 3.6);
      FL.Audio.sfx('fairyUnlock');
    }
    draw(g) {
      // Heel vage haarscheurtjes: alleen te zien als je goed oplet. Per klap worden ze duidelijker.
      const X0 = Pix.w(this.x) + (this.shakeT > 0 ? (Math.floor(this.shakeT * 60) % 2 ? 1 : -1) : 0), Y0 = Pix.w(this.y);
      const n = Math.min(CRACKS.length, 2 + this.hits);
      g.save();
      g.globalAlpha = Math.min(0.9, 0.17 + this.hits * 0.16);
      g.fillStyle = '#0a0610';
      for (let c = 0; c < n; c++) {
        const pts = CRACKS[c];
        for (let i = 0; i < pts.length - 1; i++) {
          let [ax, ay] = pts[i], [bx, by] = pts[i + 1];
          if (this.dir < 0) { ax = 31 - ax; bx = 31 - bx; }
          const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
          for (let s = 0; s <= steps; s++) {
            g.fillRect(X0 + Math.round(ax + (bx - ax) * s / steps), Y0 + Math.round(ay + (by - ay) * s / steps), 1, 1);
          }
        }
      }
      g.restore();
    }
  }

  // ======================= De Snackkar van Loempia-Loes =======================
  S.BUILDERS.snackkar = () => Pix.sprite(66, 46, 33, 45, (p) => {
    // wielen
    for (const wx of [17, 49]) { p.disc(wx, 40, 4.5, '#2a2018'); p.disc(wx, 40, 2.5, '#6a5a3a'); p.px(wx, 40, '#c9a23a'); }
    // bak van de kar
    p.rect(8, 25, 50, 13, '#b0452a');
    p.hl(8, 57, 25, '#e0703a');
    p.rect(8, 31, 50, 2, '#ffd23f');
    p.hl(8, 57, 37, '#7a2a18');
    // toonbank
    p.rect(6, 22, 54, 3, '#8a5a30');
    p.hl(6, 59, 22, '#c08a50');
    // palen en gestreept afdak
    p.vl(9, 8, 21, '#6a4a2a'); p.vl(10, 8, 21, '#8a6a3a');
    p.vl(55, 8, 21, '#6a4a2a'); p.vl(56, 8, 21, '#8a6a3a');
    for (let i = 0; i < 6; i++) {
      const c = i % 2 ? '#f3efe2' : '#d8402a';
      p.rect(5 + i * 9, 2, 9, 6, c);
      p.rect(6 + i * 9, 8, 7, 1, c);
      p.rect(8 + i * 9, 9, 3, 1, c);
    }
    p.hl(5, 58, 2, '#ff8a6a');
    // lantaarn
    p.vl(52, 9, 11, '#545868');
    p.rect(50, 11, 5, 5, '#ffd86a');
    p.px(52, 13, '#ffffff');
    // Loempia-Loes achter de toonbank
    p.rect(27, 16, 12, 6, '#3aa04a');
    p.disc(33, 13, 5, '#f1c08e');
    p.rect(28, 7, 11, 4, '#2a2433');
    p.px(27, 11, '#2a2433'); p.px(39, 11, '#2a2433');
    p.px(31, 13, OUT); p.px(35, 13, OUT);
    p.hl(32, 34, 16, '#c0302a');
    p.rect(30, 4, 7, 3, '#f3efe2');
    // koopwaar
    p.rect(13, 17, 4, 5, '#d9342b'); p.px(14, 16, '#e8e0d0'); p.px(15, 16, '#e8e0d0');
    p.rect(19, 17, 4, 5, '#3a7fe0'); p.px(20, 16, '#e8e0d0'); p.px(21, 16, '#e8e0d0');
    p.disc(45, 19, 2.5, '#c8822e'); p.px(44, 18, '#ffd23f');
  });

  // Wat er te koop kan zijn. Prijzen tussen 500 en 2000 goud; er liggen er altijd drie in de kar.
  const ITEMS = {
    hpfles: {
      name: 'Frikandel-Smoothie', price: 500, color: '#d9342b',
      desc: 'Draagbare fles: herstelt de helft van je HP. Drink hem met toets 1.',
      can: (run) => (run.inv.hp < 3 ? null : 'Je kunt er maar 3 dragen.'),
      buy: (run) => { run.inv.hp++; }
    },
    mpfles: {
      name: 'Curry-Infuus', price: 500, color: '#3a7fe0',
      desc: 'Draagbare fles: herstelt 60% van je saus (MP). Drink hem met toets 2.',
      can: (run) => (run.inv.mp < 3 ? null : 'Je kunt er maar 3 dragen.'),
      buy: (run) => { run.inv.mp++; }
    },
    revive: {
      name: 'Oma Rina\'s Noodrantsoen', price: 2000, color: '#8ad0ff', once: true,
      desc: 'Ga je dood, dan sta je vanzelf weer op met de helft van je HP. Eén per run.',
      buy: (run) => { run.inv.revive = 1; }
    },
    kist: {
      name: 'Verrassingspatatzak', price: 1000, color: '#c8822e',
      desc: 'Een willekeurige vondst zoals uit een kist: blauwdruk, rune of een stevige bonus.',
      buy: (run) => {
        const pl = run.player;
        if (run.rollBlueprint({ tier: 'zilver' })) return;
        const r = FL.Runes.award();
        if (r) {
          (run.runesFound = run.runesFound || []).push(r.id);
          run.showBanner('RUNE GEVONDEN: ' + r.def.name.toUpperCase(), r.slot.name + ' - ' + r.def.desc, r.def.color, 4);
          return;
        }
        pl.stats.maxHP += 25;
        pl.heal(25, 0);
        run.showBanner('STEVIGE BONUS', '+25 Max HP voor deze erfgenaam.', '#9fe07a', 3.2);
      }
    },
    kaart: {
      name: 'Plattegrond van de Schoonmaker', price: 800, color: '#e8dcb8', once: true,
      desc: 'Het hele kasteel staat meteen op je kaart, met alle kisten erbij.',
      buy: (run) => { run.mapRevealed = true; run.chestHints = run.scanChests(); }
    },
    knisper: {
      name: 'Knisperkruiden', price: 1200, color: '#ffb020',
      desc: '+10% knisperkans voor deze erfgenaam.',
      avail: (run) => !run.player.cls.forceNoCrit,
      buy: (run) => { run.player.stats.crit += 0.1; }
    },
    rune: {
      name: 'Mysterieuze Rune', price: 1500, color: '#c88aff',
      desc: 'Een rune die je nog niet had. Leg hem aan bij Sausophie op het voorhof.',
      avail: () => {
        const save = FL.Save.load() || {};
        const found = new Set((save.runes && save.runes.found) || []);
        return FL.Runes.allIds().some((id) => !found.has(id));
      },
      buy: (run) => {
        const r = FL.Runes.award();
        if (!r) return;
        (run.runesFound = run.runesFound || []).push(r.id);
        run.showBanner('RUNE GEVONDEN: ' + r.def.name.toUpperCase(), r.slot.name + ' - ' + r.def.desc, r.def.color, 4);
      }
    },
    kans: {
      name: 'Tweede-Kans-Sleutel', price: 700, color: '#c9a23a',
      desc: 'Mislukt een uitdagingskist? Dan mag je het één keer opnieuw proberen.',
      can: (run) => (run.inv.second < 2 ? null : 'Twee sleutels is genoeg.'),
      buy: (run) => { run.inv.second++; }
    },
    kracht: {
      name: 'Dubbelgebakken Krachtkroket', price: 900, color: '#e3b22b',
      desc: '+15% kracht en intelligentie voor deze erfgenaam.',
      buy: (run) => {
        const st = run.player.stats;
        st.str = Math.round(st.str * 1.15);
        st.int = Math.round(st.int * 1.15);
      }
    }
  };
  const ITEM_IDS = Object.keys(ITEMS);

  function shopOf(run) {
    if (run.shop) return run.shop;
    const shop = { rng: new U.RNG((((run.seed || 1) >>> 0) ^ 0x51a0b) >>> 0), slots: [null, null, null], bought: {} };
    run.shop = shop;
    for (let i = 0; i < 3; i++) shop.slots[i] = rollItem(run, i);
    return shop;
  }
  function rollItem(run, slot) {
    const shop = run.shop;
    const opts = ITEM_IDS.filter((id) => {
      const it = ITEMS[id];
      if (it.once && shop.bought[id]) return false;
      if (it.avail && !it.avail(run)) return false;
      return !shop.slots.some((s, i) => i !== slot && s === id);
    });
    return opts.length ? shop.rng.pick(opts) : null;
  }

  class Winkel extends Ent.Entity {
    constructor(run, sp) {
      super(run, sp.x - 66, sp.y - 92, 132, 92);
      this.name = 'Snackkar';
      this.prompt = 'Winkelen';
      this.z = -2;
      this.t = 0;
    }
    get interactBox() { return { x: this.x + 14, y: this.y + 30, w: this.w - 28, h: this.h - 30 }; }
    update(dt) { this.t += dt; }
    interact(run) {
      FL.Audio.sfx('menuSelect');
      run.openPanel(new ShopPanel(run));
    }
    light() { return { x: this.cx + 38, y: this.y + 26, r: 44 + (Math.floor(this.t * 6) % 2), color: '#ffd86a' }; }
    draw(g) {
      Pix.draw(g, S.get('snackkar'), this.cx, this.y + this.h + 2);
      if (Math.floor(this.t * 2) % 2 === 0) D.text(g, 'SNACKS', Pix.w(this.cx), Pix.w(this.y) - 7, { color: '#ffd23f', align: 'center' });
    }
  }

  class ShopPanel {
    constructor(run) {
      this.run = run;
      this.shop = shopOf(run);
      this.i = 0;
      this.t = 0;
      this.msg = 'Welkom bij de snackkar! Alles vers uit het vet.';
      this.msgCol = '#c9b98a';
    }
    say(m, col) { this.msg = m; this.msgCol = col || '#c9b98a'; }
    update(dt) {
      this.t += dt;
      if (I.pressed('up')) { this.i = (this.i + 2) % 3; FL.Audio.sfx('menuMove'); }
      if (I.pressed('down')) { this.i = (this.i + 1) % 3; FL.Audio.sfx('menuMove'); }
      if (this.t > 0.25 && (I.pressed('confirm') || I.pressed('attack'))) this.buy();
      if (I.pressed('back') || I.pressed('pause')) {
        FL.Audio.sfx('menuBack');
        this.run.closePanel();
      }
    }
    buy() {
      const run = this.run, id = this.shop.slots[this.i];
      if (!id) { FL.Audio.sfx('nomana'); this.say('Dit vak is leeg. Uitverkocht!', '#ff8a6a'); return; }
      const it = ITEMS[id];
      if (run.gold < it.price) {
        FL.Audio.sfx('nomana');
        this.say('Te weinig goud: je hebt ' + run.gold + ', dit kost ' + it.price + '.', '#ff8a6a');
        return;
      }
      const no = it.can ? it.can(run) : null;
      if (no) { FL.Audio.sfx('nomana'); this.say(no, '#ff8a6a'); return; }
      run.gold -= it.price;
      this.shop.bought[id] = (this.shop.bought[id] || 0) + 1;
      it.buy(run);
      FL.Audio.sfx('coin');
      FL.Audio.sfx('rune');
      this.say('Verkocht: ' + it.name + '. Eet smakelijk!', '#9fe07a');
      this.shop.slots[this.i] = null;
      this.shop.slots[this.i] = rollItem(run, this.i);
    }
    draw(g) {
      const run = this.run;
      D.dim(g, 0.62);
      const x = 60, y = 34, w = 360, h = 202;
      D.panel(g, x, y, w, h);
      D.text(g, 'DE SNACKKAR VAN LOEMPIA-LOES', 240, y + 8, { color: '#ffd23f', align: 'center' });
      D.coin(g, x + w - 62, y + 13, this.t);
      D.text(g, String(run.gold), x + w - 54, y + 9, { color: '#ffd23f' });
      for (let k = 0; k < 3; k++) {
        const id = this.shop.slots[k], it = id && ITEMS[id];
        const ry = y + 26 + k * 46, sel = k === this.i;
        D.panel(g, x + 10, ry, w - 20, 42, { style: sel ? 'stone' : 'dark' });
        if (sel && Math.floor(this.t * 3) % 2 === 0) D.text(g, '>', x + 15, ry + 8, { color: '#ffd23f' });
        if (!it) {
          D.text(g, 'Uitverkocht', x + 28, ry + 16, { color: '#6a6070' });
          continue;
        }
        g.fillStyle = OUT;
        g.fillRect(x + 26, ry + 7, 8, 10);
        g.fillStyle = it.color;
        g.fillRect(x + 27, ry + 8, 6, 8);
        const can = run.gold >= it.price;
        D.text(g, it.name, x + 40, ry + 8, { color: sel ? '#ffffff' : '#f3efe2' });
        D.text(g, it.price + ' goud', x + w - 22, ry + 8, { color: can ? '#ffd23f' : '#ff6a6a', align: 'right' });
        D.wrap(it.desc, w - 70, 1).slice(0, 2).forEach((ln, n) => D.text(g, ln, x + 40, ry + 20 + n * 10, { color: '#c9b98a' }));
      }
      D.text(g, this.msg, 240, y + h - 34, { color: this.msgCol, align: 'center' });
      const inv = run.inv;
      D.text(g, 'In je zak: ' + inv.hp + ' HP-fles(sen), ' + inv.mp + ' sausfles(sen)' + (inv.revive ? ', noodrantsoen' : '') + (inv.second ? ', ' + inv.second + ' sleutel(s)' : ''),
        240, y + h - 23, { color: '#8a8090', align: 'center' });
      D.text(g, 'Pijltjes: kiezen   Enter: kopen   Esc: sluiten', 240, y + h - 12, { color: '#6a6070', align: 'center' });
    }
  }

  // ======================= Het rare mannetje, ergens verstopt =======================
  const NICK_BOOS = 'JIJ BENT NICK HE?!?!?!?! IK WIST HET!?!!!? AYESHA HAD GELIJK!!!!!!!!!!!!!!!!!!!';
  // kind: 'schaak' (het rare mannetje), 'kaart' (het louche mannetje) of 'ei' (het hongerige mannetje)
  const MAN_KINDS = {
    schaak: { name: 'Een raar mannetje', sprite: 'raarMannetje0' },
    kaart: { name: 'Een louche mannetje', sprite: 'kaartMannetje0' },
    ei: { name: 'Een hongerig mannetje', sprite: 'eiMannetje0' }
  };
  class Mannetje extends Ent.Entity {
    constructor(run, sp) {
      super(run, sp.x - 16, sp.y - 66, 32, 66);
      this.kind = MAN_KINDS[sp.props && sp.props.kind] ? sp.props.kind : 'schaak';
      this.name = MAN_KINDS[this.kind].name;
      this.prompt = 'Praten';
      this.z = -2;
      this.t = 0;
      this.hurtable = true;
      this.busy = false;
      this.facing = 1;
    }
    update(dt) {
      this.t += dt;
      const pl = this.run.player;
      if (pl) this.facing = pl.cx < this.cx ? -1 : 1;
    }
    interact() { this.talk(false); }
    // Wie hem een mep geeft in plaats van te praten, maakt hem pas echt boos.
    takeHit(h) {
      if (this.remove || this.busy || (h && (h.type === 'spikes' || h.type === 'retaliation'))) return null;
      FL.Audio.sfx('hurt');
      this.run.shake(5, 0.3);
      this.talk(true);
      return null;
    }
    talk(angry) {
      if (this.busy || this.remove || !FL.Schaak) return;
      const run = this.run;
      const o = { reward: true, angry, onDone: (res) => { this.busy = false; this.finish(res); } };
      const SP = FL.Spelletjes;
      if (this.kind !== 'schaak' && !SP) return;
      this.busy = true;
      run.openPanel(this.kind === 'kaart' ? new SP.Blackjack(run, o) : this.kind === 'ei' ? new SP.Bke(run, o) : new FL.Schaak.Encounter(run, o));
    }
    finish(res) {
      const run = this.run, pl = run.player;
      if (res === 'weg') return;                      // weggelopen: hij blijft hier op je wachten
      if (this.kind === 'ei' && res === 'goud') {
        run.gold += 750;
        run.floatText(pl.cx, pl.y - 12, '+750', '#ffd23f');
        run.showBanner('+750 GOUD', 'Gewonnen van het hongerige mannetje. Kiekeboe.', '#ffd23f', 3.6);
        FL.Audio.sfx('coin');
      } else if (this.kind === 'ei' && res === 'flessen') {
        run.inv.hp = Math.min(3, run.inv.hp + 1);
        run.inv.mp = Math.min(3, run.inv.mp + 1);
        pl.heal(pl.stats.maxHP, pl.stats.maxMP);
        run.showBanner('TWEE FLESSEN EN EEN VOLLE MAAG', 'Een Frikandel-Smoothie (1), een Curry-Infuus (2) en volle HP en saus.', '#7ae05a', 4);
        FL.Audio.sfx('pickup');
      } else if (this.kind !== 'schaak') {
        // het louche mannetje rekent meteen af aan tafel; hier valt niks meer te regelen
      } else if (res === 'hp') {
        pl.stats.maxHP += 50;
        pl.heal(50, 0);
        run.showBanner('+50 MAX HP', 'Gewonnen van het rare mannetje. Voor deze erfgenaam.', '#7ae05a', 3.6);
      } else if (res === 'goud') {
        run.gold += 2000;
        run.floatText(pl.cx, pl.y - 12, '+2000', '#ffd23f');
        run.showBanner('+2000 GOUD', 'Gewonnen van het rare mannetje.', '#ffd23f', 3.6);
        FL.Audio.sfx('coin');
      }
      if (this.kind === 'schaak' && (res === 'hp' || res === 'goud')) FL.Save.update((s) => { s.nickVerslagen = true; });
      // poef: weg is hij
      this.remove = true;
      this.hurtable = false;
      FL.Audio.sfx('ghostPop');
      run.particles.smoke(this.cx, this.cy, 6);
      run.particles.burst(this.cx, this.cy, { n: 14, speed: [40, 160], life: [0.3, 0.7], size: [2, 3], color: ['#ffffff', '#c9b98a', '#8a8090'], gravity: -60 });
    }
    draw(g) {
      const bob = Math.floor(this.t * 2) % 2;
      Pix.draw(g, S.get(MAN_KINDS[this.kind].sprite), this.cx, this.y + this.h + 2 - bob * 2, { flip: this.facing < 0 });
    }
  }

  // ======================= Buff na een verslagen baas (v1.2) =======================
  // Een van de Vettige Vier verslagen: kies één van drie buffs. Geldt voor deze erfgenaam, deze run.
  const BUFFS = [
    { id: 'kracht', name: 'KRACHTKORST', color: '#ffb06a', kort: '+20% kracht en intelligentie', lines: ['+20% kracht', 'en intelligentie.', 'Slagen en spreuken', 'doen meer pijn.'],
      apply(pl) { const st = pl.stats; st.str = Math.round(st.str * 1.2); st.int = Math.round(st.int * 1.2); } },
    { id: 'hp', name: 'DUBBELE PORTIE', color: '#7ae05a', kort: '+25% Max HP en meteen volle HP', lines: ['+25% Max HP', 'en meteen', 'helemaal', 'volle HP.'],
      apply(pl) { const st = pl.stats; st.maxHP = Math.round(st.maxHP * 1.25); pl.heal(st.maxHP, 0); } },
    { id: 'mp', name: 'EXTRA SAUS', color: '#7ab0ff', kort: '+35% Max saus en meteen volle saus', lines: ['+35% Max saus', '(MP) en meteen', 'helemaal', 'volle saus.'],
      apply(pl) { const st = pl.stats; st.maxMP = Math.round(st.maxMP * 1.35); pl.heal(0, st.maxMP); } }
  ];
  class BuffPanel {
    constructor(run) {
      this.run = run;
      this.i = 0;
      this.t = 0;
      FL.Audio.sfx('fairyUnlock');
    }
    update(dt) {
      this.t += dt;
      if (I.pressed('left')) { this.i = (this.i + 2) % 3; FL.Audio.sfx('menuMove'); }
      if (I.pressed('right')) { this.i = (this.i + 1) % 3; FL.Audio.sfx('menuMove'); }
      if (this.t > 0.7 && I.pressed('confirm')) this.pick(this.i);
    }
    pick(i) {
      const run = this.run, pl = run.player, b = BUFFS[i];
      // bij samen spelen krijgt iedereen de gekozen buff
      for (const q of (run.allPlayers ? run.allPlayers() : [pl])) b.apply(q);
      run.buffs.push(b.id);
      run.closePanel();
      FL.Audio.sfx('rune');
      FL.Audio.sfx('pickup');
      run.particles.ring(pl.cx, pl.cy, b.color, 6, 70, 0.45);
      run.particles.burst(pl.cx, pl.cy, { n: 26, speed: [60, 260], life: [0.4, 1.0], size: [2, 4], size2: 1, color: [b.color, '#ffffff'], glow: true, gravity: -140 });
      run.showBanner('BUFF: ' + b.name, b.kort + (run.multi ? ', voor iedereen.' : ', tot het einde van deze run.'), b.color, 4);
    }
    draw(g) {
      D.dim(g, 0.6);
      D.panel(g, 60, 52, 360, 166);
      D.text(g, 'ZEGEL VERBROKEN: KIES JE BUFF', 240, 61, { color: '#ffd23f', align: 'center' });
      D.text(g, 'Voor deze erfgenaam, tot het einde van deze run.', 240, 73, { color: '#c9b98a', align: 'center' });
      BUFFS.forEach((b, k) => {
        const x = 72 + k * 114, y = 88, w = 108, h = 102, sel = k === this.i;
        D.panel(g, x, y - (sel ? 2 : 0), w, h, sel ? { style: 'stone', border: b.color, hi: '#ffffff' } : { style: 'dark' });
        const yy = y - (sel ? 2 : 0);
        // icoon: zwaard / hart / druppel in blokjes
        const cx = x + w / 2, iy = yy + 12;
        g.fillStyle = OUT; g.fillRect(cx - 9, iy - 2, 18, 18);
        g.fillStyle = b.color;
        if (b.id === 'kracht') { g.fillRect(cx - 1, iy, 3, 10); g.fillRect(cx - 5, iy + 9, 11, 2); g.fillRect(cx - 1, iy + 11, 3, 3); g.fillStyle = '#ffffff'; g.fillRect(cx - 1, iy, 1, 9); }
        else if (b.id === 'hp') { g.fillRect(cx - 6, iy + 1, 5, 5); g.fillRect(cx + 1, iy + 1, 5, 5); g.fillRect(cx - 6, iy + 4, 12, 4); g.fillRect(cx - 4, iy + 8, 8, 2); g.fillRect(cx - 2, iy + 10, 4, 2); g.fillStyle = '#ffffff'; g.fillRect(cx - 5, iy + 2, 2, 2); }
        else { g.fillRect(cx - 1, iy, 2, 3); g.fillRect(cx - 3, iy + 3, 6, 3); g.fillRect(cx - 5, iy + 6, 10, 5); g.fillRect(cx - 3, iy + 11, 6, 2); g.fillStyle = '#ffffff'; g.fillRect(cx - 3, iy + 7, 2, 2); }
        D.text(g, b.name, cx, yy + 34, { color: sel ? b.color : '#f3efe2', align: 'center' });
        b.lines.forEach((ln, n) => D.text(g, ln, cx, yy + 50 + n * 10, { color: '#c9b98a', align: 'center' }));
        if (sel && Math.floor(this.t * 3) % 2 === 0) D.text(g, '^', cx, yy + h + 1, { color: '#ffd23f', align: 'center' });
      });
      D.text(g, 'Links / rechts: kiezen   Enter: nemen', 240, 204, { color: '#6a6070', align: 'center' });
    }
  }

  // ======================= De grootste fan van Yair en Marissa (v1.2) =======================
  // Staat in elk kasteel, een paar kamers van de ingang. Loop je langs, dan roept hij je aan: Yair en
  // Marissa zijn geweldig, hier is 100 goud, en dan een dansje. Het goud krijg je een keer per run;
  // dansen kan daarna zo vaak als je wil.
  function fanMan(k) {
    return Pix.sprite(30, 38, 15, 37, (p) => {
      const shirt = '#ff6ad8', shirtDk = '#c83aa0', skin = '#f1c08e';
      // benen (om en om een knie omhoog)
      const lu = k === 1 || k === 2 ? 2 : 0, ru = k === 3 || k === 2 ? 2 : 0;
      p.rect(11, 29 - lu, 3, 5, '#3a7fe0'); p.rect(16, 29 - ru, 3, 5, '#3a7fe0');
      p.rect(10, 34 - lu, 5, 2, '#f3efe2'); p.rect(15, 34 - ru, 5, 2, '#f3efe2');
      // shirt met een geel hart
      p.rect(9, 19, 12, 11, shirt);
      p.vl(9, 19, 29, shirtDk); p.vl(20, 19, 29, shirtDk);
      p.rect(12, 22, 2, 2, '#ffd23f'); p.rect(16, 22, 2, 2, '#ffd23f'); p.rect(12, 24, 6, 2, '#ffd23f'); p.rect(13, 26, 4, 1, '#ffd23f'); p.rect(14, 27, 2, 1, '#ffd23f');
      // armen: 0 = wijd, 1 = links omhoog, 2 = allebei omhoog, 3 = rechts omhoog
      const arm = (side, up) => {
        const x = side < 0 ? 6 : 21;
        if (up) { p.rect(x, 11, 3, 9, shirt); p.disc(x + 1, 10, 1.6, skin); }
        else { p.rect(side < 0 ? 4 : 21, 20, 5, 3, shirt); p.disc(side < 0 ? 3 : 26, 21, 1.6, skin); }
      };
      arm(-1, k === 1 || k === 2);
      arm(1, k === 3 || k === 2);
      // hoofd met een brede lach en dichtgeknepen blije ogen
      p.ell(15, 12, 6, 6, skin);
      p.px(9, 14, '#e88a7a'); p.px(20, 14, '#e88a7a');
      p.hl(11, 13, 11, OUT); p.px(12, 10, OUT);
      p.hl(17, 19, 11, OUT); p.px(18, 10, OUT);
      p.rect(12, 14, 7, 2, '#7a2020'); p.hl(13, 17, 14, '#ffffff');
      p.rect(10, 6, 10, 2, '#5a3418');
      // feesthoedje met pompon
      p.poly([[11, 6], [19, 6], [15, -1]], '#3aa04a');
      p.hl(12, 18, 5, '#ffd23f'); p.hl(13, 16, 3, '#ffd23f');
      p.disc(15, 0, 1.4, '#ffffff');
    });
  }
  for (let k = 0; k < 4; k++) S.BUILDERS['fanMannetje' + k] = () => fanMan(k);

  const FAN_NOTE = ['..##', '..#.', '..#.', '###.', '###.'];
  const FAN_HEART = ['#.#', '###', '###', '.#.'];
  function glyph(g, art, x, y, col) {
    g.fillStyle = OUT;
    for (let j = 0; j < art.length; j++) for (let i = 0; i < art[j].length; i++) if (art[j][i] === '#') g.fillRect(x + i - 1, y + j - 1, 3, 3);
    g.fillStyle = col;
    for (let j = 0; j < art.length; j++) for (let i = 0; i < art[j].length; i++) if (art[j][i] === '#') g.fillRect(x + i, y + j, 1, 1);
  }

  class Fan extends Ent.Entity {
    constructor(run, sp) {
      super(run, sp.x - 16, sp.y - 66, 32, 66);
      this.name = 'De grootste fan';
      this.prompt = 'Praten';
      this.z = -2;
      this.t = 0;
      this.facing = 1;
      this.given = false;
      this.met = false;
      this.danceT = 0;
      this.tuneT = 0;
    }
    update(dt) {
      this.t += dt;
      const run = this.run, pl = run.player;
      if (!pl) return;
      if (this.danceT <= 0) this.facing = pl.cx < this.cx ? -1 : 1;
      // de eerste keer roept hij je zelf aan zodra je in de buurt komt
      if (!this.met && !pl.dead && !run.dialog && !run.panel && !run.trans && !run.scene &&
          Math.abs(pl.cx - this.cx) < 120 && Math.abs((pl.y + pl.h) - (this.y + this.h)) < 70) {
        this.interact(run);
      }
      if (this.danceT > 0) {
        this.danceT -= dt;
        this.tuneT -= dt;
        if (this.tuneT <= 0) { this.tuneT = 1.92; FL.Audio.sfx('dansje'); }
        // de erfgenaam danst mee zolang hij stilstaat in de buurt
        if (!pl.dead && pl.onGround && I.axisX() === 0 && Math.abs(pl.cx - this.cx) < 220 && pl.atkT <= 0) {
          pl.facing = Math.floor(this.t * 4) % 2 ? 1 : -1;
        }
        if (Math.random() < dt * 9) {
          run.particles.add({ x: this.cx + U.rand(-60, 60), y: this.y + U.rand(-30, 30), vx: U.rand(-20, 20), vy: U.rand(-90, -40), life: U.rand(0.6, 1.2),
            size: 3, size2: 1, color: U.choose(['#ff6ad8', '#ffd23f', '#8ad0ff', '#7ae05a', '#ffffff']), glow: true });
        }
      }
    }
    interact(run) {
      if (run.dialog) return;
      this.met = true;
      FL.Audio.sfx('menuSelect');
      const lines = this.given
        ? ['Yair en Marissa! Yair en Marissa! Nog steeds geweldig. Het goud is op, maar een dansje kan altijd.']
        : ['Hé, wacht even! Jij ziet eruit als iemand die Yair en Marissa kent.',
          'Niet? Dat zijn de twee geweldigste mensen die er rondlopen. Vraag het aan wie je wil. Vraag het aan mij. Ja: geweldig.',
          'Als ik aan ze denk, moet ik twee dingen doen: goud uitdelen en dansen. Hier, 100 goud voor jou. En nu: het dansje!'];
      run.openDialog('De grootste fan van Yair en Marissa', lines, { owner: this, color: '#ff6ad8', onDone: () => this.party() });
    }
    party() {
      const run = this.run, pl = run.player;
      if (!this.given) {
        this.given = true;
        run.gold += 100;
        run.floatText(pl.cx, pl.y - 12, '+100', '#ffd23f');
        FL.Audio.sfx('coin');
        run.particles.burst(pl.cx, pl.cy, { n: 18, speed: [60, 240], life: [0.4, 0.9], size: [2, 3], color: ['#ffd23f', '#fff6c0'], glow: true, gravity: 500 });
        run.showBanner('YAIR EN MARISSA ZIJN GEWELDIG!', '+100 goud en een dansje van hun grootste fan.', '#ff6ad8', 4.5);
      }
      this.danceT = 5.8;
      this.tuneT = 0;
      run.particles.ring(this.cx, this.cy, '#ff6ad8', 6, 80, 0.45);
    }
    light() {
      if (this.danceT <= 0) return null;
      const col = ['#ff6ad8', '#ffd23f', '#8ad0ff', '#7ae05a'][Math.floor(this.t * 6) % 4];
      return { x: this.cx, y: this.cy - 10, r: 70, color: col };
    }
    draw(g) {
      const dancing = this.danceT > 0;
      const k = dancing ? [1, 2, 3, 2][Math.floor(this.t * 8) % 4] : (Math.floor(this.t * 2) % 4 === 0 ? 1 : 0);
      const hop = dancing ? Math.abs(Math.round(Math.sin(this.t * 12.5) * 5)) : Math.floor(this.t * 2) % 2;
      const flip = dancing ? Math.floor(this.t * 2) % 2 === 0 : this.facing < 0;
      Pix.draw(g, S.get('fanMannetje' + k), this.cx, this.y + this.h + 2 - hop * 2, { flip });
      if (dancing) {
        const X = Pix.w(this.cx), Y = Pix.w(this.y);
        for (let i = 0; i < 4; i++) {
          const ph = this.t * 2.2 + i * 1.7;
          const x = X + Math.round(Math.sin(ph) * (16 + i * 5)), y = Y - 6 - Math.round(((ph * 9) % 26));
          if (i % 2) glyph(g, FAN_HEART, x, y, i === 1 ? '#ff6ad8' : '#ff4d6a');
          else glyph(g, FAN_NOTE, x, y, i === 0 ? '#ffd23f' : '#8ad0ff');
        }
      }
    }
  }

  Object.assign(Ent.extra, {
    winkel: (run, sp) => new Winkel(run, sp),
    mannetje: (run, sp) => new Mannetje(run, sp),
    fan: (run, sp) => new Fan(run, sp),
    breekmuur: (run, sp) => new BreekMuur(run, sp)
  });
  Object.assign(Ent, { Winkel, Mannetje, Fan, BreekMuur });

  // ======================= Flessen, wederopstanding, cadeautjes =======================
  const Extras = {
    ITEMS, NICK_BOOS, BUFFS, BuffPanel, plan, applySpecials, floorSpots, secretSpots, shopOf,

    initRun(run) {
      run.inv = { hp: 0, mp: 0, revive: 0, second: 0 };
      run.shop = null;
      run.mapRevealed = false;
    },

    // Elke stap van de run: de flestoetsen.
    // main = de beurt van speler 1 (de buff-klok loopt maar één keer per stap; flessen kan iedereen drinken)
    updateRun(run, main) {
      const pl = run.player;
      if (!pl || run.hub || !run.inv) return;
      // de buff-keuze, even na de klap waarmee een van de Vettige Vier viel
      if (main !== false && run.buffT >= 0) {
        run.buffT -= 1 / 60;
        if (run.buffT < 0 && !run.panel && !run.dialog && !run.trans) run.openPanel(new BuffPanel(run));
        else if (run.buffT < 0) run.buffT = 0.2;
      }
      if (pl.dead) return;
      if (I.pressed('flaskHP')) Extras.useFlask(run, 'hp');
      if (I.pressed('flaskMP')) Extras.useFlask(run, 'mp');
    },
    useFlask(run, kind) {
      const pl = run.player, inv = run.inv;
      if (!inv[kind]) { FL.Audio.sfx('nomana'); return false; }
      const st = pl.stats;
      const pot = 1 + ((pl.meta && pl.meta.potion) || 0);
      if (kind === 'hp') {
        if (pl.hp >= st.maxHP) { run.floatText(pl.cx, pl.y - 12, 'HP is al vol', '#c9b98a'); FL.Audio.sfx('nomana'); return false; }
        const hp = Math.round(st.maxHP * 0.5 * pot);
        pl.heal(hp, 0);
        run.floatText(pl.cx, pl.y - 12, '+' + hp + ' HP', '#7ae05a');
      } else {
        if (pl.mp >= st.maxMP) { run.floatText(pl.cx, pl.y - 12, 'Saus is al vol', '#c9b98a'); FL.Audio.sfx('nomana'); return false; }
        const mp = Math.round(st.maxMP * 0.6 * pot);
        pl.heal(0, mp);
        run.floatText(pl.cx, pl.y - 12, '+' + mp + ' MP', '#7ab0ff');
      }
      inv[kind]--;
      FL.Audio.sfx('pickup');
      run.particles.burst(pl.cx, pl.cy, { n: 14, speed: [40, 160], life: [0.3, 0.7], size: [2, 3], color: kind === 'hp' ? ['#7ae05a', '#ffffff'] : ['#7ab0ff', '#ffffff'], glow: true, gravity: -140 });
      return true;
    },

    // Dodelijke klap met een Noodrantsoen op zak: meteen weer overeind met de helft van je HP.
    tryRevive(pl) {
      const run = pl.run, inv = run.inv;
      if (!inv || !inv.revive) return false;
      inv.revive--;
      pl.hp = Math.max(1, Math.round(pl.stats.maxHP * 0.5));
      pl.hpGhost = pl.hp;
      pl.iframes = 3;
      pl.hurtLockT = 0;
      pl.vx = 0;
      pl.vy = -320;
      run.flash = 1;
      run.shake(10, 0.6);
      run.hitstop(0.25);
      FL.Audio.sfx('bossWin');
      FL.Audio.sfx('fairyUnlock');
      for (const [r0, r1, d] of [[6, 70, 0.45], [10, 120, 0.6], [14, 180, 0.8]]) run.particles.ring(pl.cx, pl.cy, '#8ad0ff', r0, r1, d);
      run.particles.burst(pl.cx, pl.cy, { n: 40, speed: [80, 360], life: [0.5, 1.2], size: [2, 4], size2: 1, color: ['#8ad0ff', '#ffffff', '#ffd23f', '#c8ecff'], glow: true, gravity: -160 });
      // alles om je heen vliegt achteruit, vijandelijke projectielen spatten uit elkaar
      for (const e of run.entities) {
        if (!(e instanceof Ent.Enemy) || e.dead || e.isBoss) continue;
        const dx = e.cx - pl.cx;
        if (Math.abs(dx) < 260 && Math.abs(e.cy - pl.cy) < 180) {
          e.vx = (U.sign(dx) || 1) * 420;
          e.vy = Math.min(e.vy, -260);
          e.stun = Math.max(e.stun || 0, 1.4);
        }
      }
      for (const q of run.proj.list) if (q.team === 'enemy') run.proj.kill(q);
      run.showBanner('WEDEROPSTANDING!', 'Oma Rina\'s Noodrantsoen: terug met de helft van je HP.', '#8ad0ff', 3.6);
      return true;
    },

    // HUD: wat je uit de winkel op zak hebt (onder de goudteller).
    drawHud(g, run) {
      const inv = run.inv;
      if (!inv || run.hub) return;
      let x = 34;
      const y = 44;
      const fles = (col, n, key) => {
        g.fillStyle = OUT;
        g.fillRect(x + 1, y - 2, 4, 2);
        g.fillRect(x, y, 6, 8);
        g.fillStyle = '#e8e0d0';
        g.fillRect(x + 2, y - 1, 2, 1);
        g.fillStyle = col;
        g.fillRect(x + 1, y + 1, 4, 6);
        g.fillStyle = '#ffffff';
        g.fillRect(x + 1, y + 1, 1, 2);
        x += 8;
        x += D.text(g, 'x' + n, x, y, { color: '#f3efe2' }) + 2;
        x += D.text(g, key, x, y, { color: '#6a6070' }) + 7;
      };
      if (inv.hp) fles('#d9342b', inv.hp, '(1)');
      if (inv.mp) fles('#3a7fe0', inv.mp, '(2)');
      if (inv.revive) {
        g.fillStyle = OUT;
        g.fillRect(x, y - 1, 9, 9);
        g.fillStyle = Math.floor(run.time * 3) % 2 ? '#8ad0ff' : '#c8ecff';
        g.fillRect(x + 3, y, 3, 7);
        g.fillRect(x + 1, y + 2, 7, 3);
        x += 13;
      }
      if (inv.second) {
        g.fillStyle = OUT;
        g.fillRect(x, y + 1, 9, 5);
        g.fillStyle = '#c9a23a';
        g.fillRect(x + 1, y + 2, 3, 3);
        g.fillRect(x + 4, y + 3, 4, 1);
        g.fillRect(x + 6, y + 4, 1, 1);
        x += 11;
        if (inv.second > 1) D.text(g, 'x' + inv.second, x, y, { color: '#f3efe2' });
      }
    },

    // Cadeautje van de maker, verstuurd vanaf de meekijkpagina.
    gift(kind) {
      const G = FL.Game, run = G.state;
      if (G.stateName !== 'CASTLE_RUN' || !run || !run.player || run.player.dead) return { ok: false, tekst: 'niet in het kasteel' };
      const pl = run.player;
      let tekst = '';
      if (kind === 'vol') {
        pl.heal(pl.stats.maxHP, pl.stats.maxMP);
        tekst = 'Volle HP en volle saus!';
      } else if (kind === 'goud100' || kind === 'goud500') {
        const n = kind === 'goud100' ? 100 : 500;
        run.gold += n;
        run.floatText(pl.cx, pl.y - 12, '+' + n, '#ffd23f');
        tekst = '+' + n + ' goud!';
      } else if (kind === 'revive') {
        run.inv.revive = 1;
        tekst = 'Een Noodrantsoen: je staat één keer op uit de dood.';
      } else if (kind === 'fles') {
        run.inv.hp = Math.min(3, run.inv.hp + 1);
        tekst = 'Een Frikandel-Smoothie (toets 1).';
      } else if (kind === 'schild') {
        pl.iframes = Math.max(pl.iframes || 0, 30);
        tekst = 'Een halve minuut onkwetsbaar!';
      } else {
        return { ok: false, tekst: 'onbekend cadeau' };
      }
      FL.Audio.sfx('rune');
      FL.Audio.sfx('coin');
      run.particles.burst(pl.cx, pl.cy, { n: 22, speed: [60, 240], life: [0.4, 0.9], size: [2, 4], size2: 1, color: ['#ffd23f', '#ffffff', '#ff6ad8'], glow: true, gravity: -120 });
      run.particles.ring(pl.cx, pl.cy, '#ffd23f', 6, 60, 0.4);
      run.showBanner('CADEAUTJE VAN DE MAKER', tekst, '#ff6ad8', 3.4);
      return { ok: true, tekst };
    }
  };

  FL.Extras = Extras;
})(window.FL = window.FL || {});
