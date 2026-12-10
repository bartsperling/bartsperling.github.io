// Frietchinees Legacy — game/castle.js
// CastleGenerator: bouwt per run (of per vergrendelde seed) een verbonden kasteel op een
// cellenraster. Het Mayonaiseslot groeit vanuit De Poort; daarna takken de Frietofjord (oost),
// de Frituurpsychose-Tempel (boven) en de Frikandellengevangenis (onder) af, elk met een eigen
// teleporter en een baasdeur op het verste punt. Extra deuren tussen buurkamers maken lussen.
// De volledige indeling is deterministisch per seed; kamers worden pas bij het eerste bezoek
// opgebouwd (template + open deuren + bioom-aankleding).
(function (FL) {
  'use strict';
  const U = FL.U;
  const TILE = FL.TILE;
  const CW = FL.CELL_W, CH = FL.CELL_H;
  const OPP = { L: 'R', R: 'L', T: 'B', B: 'T' };

  // Hoeveel kamers per bioom (exclusief teleporter- en baaskamer).
  const TARGET = { C: 17, J: 13, M: 13, G: 13 };
  const ORDER = ['J', 'M', 'G'];

  const key = (x, y) => x + ',' + y;

  // Cel aan de andere kant van een deur-slot.
  function neighborCell(r, side, idx) {
    if (side === 'L') return [r.gx - 1, r.gy + idx];
    if (side === 'R') return [r.gx + r.cw, r.gy + idx];
    if (side === 'T') return [r.gx + idx, r.gy - 1];
    return [r.gx + idx, r.gy + r.ch];
  }

  // Positie van een nieuwe kamer zodat haar slot (opp, k) aansluit op cel (nx, ny).
  function originFor(side, nx, ny, tpl, k) {
    if (side === 'R') return [nx, ny - k];
    if (side === 'L') return [nx - tpl.cw + 1, ny - k];
    if (side === 'B') return [nx - k, ny];
    return [nx - k, ny - tpl.ch + 1];
  }

  // ---------------------------------------------------------------
  // Template → tegels (gedeeld met tools/validate-castle.js)
  // ---------------------------------------------------------------
  function applyTemplate(room, tpl, open, rng, doorTargets) {
    room.shell();
    const b = new FL.Templates.Builder(room, tpl, open, rng);
    tpl.build(b);
    for (const s of open) {
      const side = s[0], idx = +s.slice(1);
      room.door(side, idx, doorTargets ? doorTargets[s] : null);
      // drempel onder een zijdeur die niet in de onderste celrij zit
      if ((side === 'L' || side === 'R') && idx < tpl.ch - 1) {
        const y = idx * CH + 15;
        if (side === 'L') room.fill(2, y, 4, y + 1, TILE.SOLID);
        else room.fill(room.w - 5, y, room.w - 3, y + 1, TILE.SOLID);
      }
    }
    settleSpawns(room);
    return room;
  }

  const FLOOR_TYPES = new Set(['prop', 'chest', 'fairy', 'mimic', 'table', 'chair', 'vase', 'barrel', 'candelabra', 'crate', 'urn', 'bucket',
    'teleporter', 'bossdoor', 'diary', 'dummy', 'tako', 'bunkergate', 'player']);
  // Zet staande objecten die door een deuropening of kuil hun vloer kwijt zijn opnieuw neer.
  function settleSpawns(room) {
    const T = room.T;
    const ok = (tx, ty) => {
      const below = room.get(tx, ty + 1);
      const here = room.get(tx, ty);
      return (below === TILE.SOLID || below === TILE.ONEWAY) && here !== TILE.SOLID && here !== TILE.SPIKE &&
        room.get(tx, ty - 1) !== TILE.SOLID && tx >= 2 && tx < room.w - 2;
    };
    room.spawns = room.spawns.filter((sp) => {
      const floor = FLOOR_TYPES.has(sp.type) || (sp.type === 'foe' && sp.props.kind === 'ground');
      if (!floor || ok(sp.tx, sp.ty)) return true;
      for (let d = 1; d <= 6; d++) {
        for (const dx of [d, -d]) {
          if (ok(sp.tx + dx, sp.ty)) {
            sp.tx += dx;
            sp.x = sp.tx * T + T / 2;
            return true;
          }
        }
      }
      return sp.type === 'player' || sp.type === 'bunkergate';
    });
  }

  // ---------------------------------------------------------------
  // Generator
  // ---------------------------------------------------------------
  class Gen {
    constructor(seed) {
      this.rng = new U.RNG(seed);
      this.rooms = {};
      this.list = [];
      this.grid = new Map();
      this.uses = {};
      this.n = 0;
    }

    free(x, y) { return !this.grid.has(key(x, y)); }

    fits(tpl, gx, gy, region) {
      for (let y = gy; y < gy + tpl.ch; y++) {
        for (let x = gx; x < gx + tpl.cw; x++) {
          if (!this.free(x, y) || !region(x, y)) return false;
        }
      }
      return true;
    }

    place(tpl, gx, gy, code) {
      const id = 'k' + this.n++;
      const r = { id, tpl: tpl.id, biome: code, gx, gy, cw: tpl.cw, ch: tpl.ch, doors: [], name: tpl.names[code], tags: tpl.tags.slice() };
      this.rooms[id] = r;
      this.list.push(r);
      for (let y = gy; y < gy + tpl.ch; y++) for (let x = gx; x < gx + tpl.cw; x++) this.grid.set(key(x, y), id);
      this.uses[tpl.id] = (this.uses[tpl.id] || 0) + 1;
      return r;
    }

    used(r, side, idx) { return r.doors.some((d) => d.side === side && d.idx === idx); }

    connect(a, side, idx, b, k) {
      a.doors.push({ side, idx, to: b.id });
      b.doors.push({ side: OPP[side], idx: k, to: a.id });
    }

    // Vrije slots van kamer r waarvan de buurcel leeg is en in `region` ligt.
    slotsOf(r, region) {
      const tpl = FL.Templates.byId[r.tpl];
      const out = [];
      for (const d of tpl.doors) {
        if (this.used(r, d.side, d.idx)) continue;
        const [nx, ny] = neighborCell(r, d.side, d.idx);
        if (!this.free(nx, ny) || !region(nx, ny)) continue;
        out.push({ r, side: d.side, idx: d.idx, nx, ny });
      }
      return out;
    }

    // Probeer aan slot s een kamer uit `pool` te hangen.
    attach(s, pool, code, region) {
      const opp = OPP[s.side];
      const cands = [];
      for (const tpl of pool) {
        if (tpl.max && (this.uses[tpl.id] || 0) >= tpl.max) continue;
        for (const d of tpl.doors) {
          if (d.side !== opp) continue;
          const [gx, gy] = originFor(s.side, s.nx, s.ny, tpl, d.idx);
          if (!this.fits(tpl, gx, gy, region)) continue;
          // variatie: veelgebruikte templates worden minder waarschijnlijk
          const w = tpl.weight / (1 + 1.5 * (this.uses[tpl.id] || 0));
          cands.push({ tpl, gx, gy, k: d.idx, w });
        }
      }
      if (!cands.length) return null;
      let sum = 0;
      for (const c of cands) sum += c.w;
      let roll = this.rng.next() * sum;
      let pick = cands[cands.length - 1];
      for (const c of cands) { roll -= c.w; if (roll <= 0) { pick = c; break; } }
      const nr = this.place(pick.tpl, pick.gx, pick.gy, code);
      this.connect(s.r, s.side, s.idx, nr, pick.k);
      return nr;
    }

    grow(code, region, seeds, target) {
      const pool = FL.Templates.forBiome(code);
      const telePool = FL.Templates.forBiome(code, 'tele');
      const mine = seeds.slice();
      let placed = 0, tele = null;
      const teleAt = Math.max(2, Math.floor(target * 0.45));
      let guard = 0;
      while (placed < target && guard++ < 400) {
        let frontier = [];
        for (const r of mine) frontier = frontier.concat(this.slotsOf(r, region));
        if (!frontier.length) break;
        const s = frontier[this.rng.int(0, frontier.length - 1)];
        const wantTele = !tele && placed >= teleAt;
        const nr = this.attach(s, wantTele ? telePool : pool, code, region);
        if (!nr) continue;
        mine.push(nr);
        if (wantTele) tele = nr;
        else placed++;
      }
      // teleporter alsnog proberen als de groei vroeg stopte
      if (!tele) {
        let frontier = [];
        for (const r of mine) frontier = frontier.concat(this.slotsOf(r, region));
        this.rng.shuffle(frontier);
        for (const s of frontier) { tele = this.attach(s, telePool, code, region); if (tele) { mine.push(tele); break; } }
      }
      return { rooms: mine, placed, tele };
    }

    // Diepte (aantal deuren) vanaf een kamer, binnen één bioom.
    depths(fromId, code) {
      const dist = { [fromId]: 0 };
      const q = [fromId];
      while (q.length) {
        const id = q.shift();
        for (const d of this.rooms[id].doors) {
          const o = this.rooms[d.to];
          if (o.biome !== code || dist[o.id] !== undefined) continue;
          dist[o.id] = dist[id] + 1;
          q.push(o.id);
        }
      }
      return dist;
    }

    placeBoss(code, region, entryId, mine) {
      const pool = FL.Templates.forBiome(code, 'boss');
      const dist = this.depths(entryId, code);
      let frontier = [];
      for (const r of mine) frontier = frontier.concat(this.slotsOf(r, region));
      frontier.sort((a, b) => (dist[b.r.id] || 0) - (dist[a.r.id] || 0) + (this.rng.next() - 0.5) * 0.5);
      for (const s of frontier) {
        const nr = this.attach(s, pool, code, region);
        if (nr) return nr;
      }
      return null;
    }

    // Extra deuren tussen buurkamers van hetzelfde bioom (lussen, zoals in het origineel).
    addLoops(chance) {
      for (const r of this.list) {
        const tpl = FL.Templates.byId[r.tpl];
        if (tpl.tags.includes('boss') || tpl.tags.includes('start')) continue;
        for (const d of tpl.doors) {
          if (this.used(r, d.side, d.idx)) continue;
          const [nx, ny] = neighborCell(r, d.side, d.idx);
          const oid = this.grid.get(key(nx, ny));
          if (!oid) continue;
          const o = this.rooms[oid];
          if (o.biome !== r.biome) continue;
          const otpl = FL.Templates.byId[o.tpl];
          if (otpl.tags.includes('boss') || otpl.tags.includes('start')) continue;
          const opp = OPP[d.side];
          const k = d.side === 'L' || d.side === 'R' ? r.gy + d.idx - o.gy : r.gx + d.idx - o.gx;
          if (!otpl.doors.some((e) => e.side === opp && e.idx === k) || this.used(o, opp, k)) continue;
          if (this.rng.next() < chance) this.connect(r, d.side, d.idx, o, k);
        }
      }
    }

    bounds(code) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const r of this.list) {
        if (code && r.biome !== code) continue;
        x0 = Math.min(x0, r.gx); y0 = Math.min(y0, r.gy);
        x1 = Math.max(x1, r.gx + r.cw - 1); y1 = Math.max(y1, r.gy + r.ch - 1);
      }
      return { x0, y0, x1, y1 };
    }
  }

  function tryGenerate(seed) {
    const g = new Gen(seed);
    const start = g.place(FL.Templates.byId.poort, 0, 0, 'C');
    const result = { start: start.id, entries: { C: start.id }, tele: {}, boss: {} };

    // 1) Het Mayonaiseslot
    const castleRegion = (x, y) => x >= 0 && x <= 8 && y >= -2 && y <= 2;
    const c = g.grow('C', castleRegion, [start], TARGET.C);
    if (c.placed < TARGET.C * 0.8 || !c.tele) return null;
    result.tele.C = c.tele.id;
    const cb = g.bounds('C');

    // 2) De drie zijtakken
    const regions = {
      J: (x, y) => x >= cb.x1 + 1 && x <= cb.x1 + 8 && y >= cb.y0 - 4 && y <= cb.y1 + 4,
      M: (x, y) => y <= cb.y0 - 1 && y >= cb.y0 - 7 && x >= cb.x0 - 2 && x <= cb.x1,
      G: (x, y) => y >= cb.y1 + 1 && y <= cb.y1 + 7 && x >= cb.x0 - 2 && x <= cb.x1
    };
    const exitSide = { J: 'R', M: 'T', G: 'B' };
    const branchRooms = {};
    for (const code of ORDER) {
      const region = regions[code];
      let links = [];
      for (const r of c.rooms) {
        if (r.tags.includes('boss') || r.tags.includes('start')) continue;
        links = links.concat(g.slotsOf(r, region).filter((s) => s.side === exitSide[code]));
      }
      g.rng.shuffle(links);
      let entry = null;
      const pool = FL.Templates.forBiome(code);
      for (const s of links) { entry = g.attach(s, pool, code, region); if (entry) break; }
      if (!entry) return null;
      result.entries[code] = entry.id;
      const b = g.grow(code, region, [entry], TARGET[code] - 1);
      if (b.placed < (TARGET[code] - 1) * 0.75 || !b.tele) return null;
      result.tele[code] = b.tele.id;
      branchRooms[code] = b.rooms;
    }

    // 3) Baasdeuren op het verste punt van elk bioom
    const cbBoss = g.placeBoss('C', castleRegion, start.id, c.rooms);
    if (!cbBoss) return null;
    result.boss.C = cbBoss.id;
    for (const code of ORDER) {
      const nr = g.placeBoss(code, regions[code], result.entries[code], branchRooms[code]);
      if (!nr) return null;
      result.boss[code] = nr.id;
    }

    // 4) Lussen
    g.addLoops(0.35);

    result.rooms = g.rooms;
    result.order = g.list.map((r) => r.id);
    return result;
  }

  // ---------------------------------------------------------------
  // Publieke API
  // ---------------------------------------------------------------
  const CastleGen = {
    TARGET,
    applyTemplate,
    neighborCell,

    generate(seed) {
      seed = seed >>> 0;
      for (let attempt = 0; attempt < 60; attempt++) {
        const res = tryGenerate((seed + attempt * 7919) >>> 0);
        if (res) {
          res.seed = seed;
          res.attempt = attempt;
          return res;
        }
      }
      throw new Error('CastleGenerator: geen geldige indeling gevonden voor seed ' + seed);
    },

    // Bouw de tegels + spawns van kamer `id` (pas bij het eerste bezoek).
    buildRoom(castle, id, noRender) {
      const def = castle.rooms[id];
      const tpl = FL.Templates.byId[def.tpl];
      const biome = FL.Biomes.byCode[def.biome];
      const room = new FL.Room(id, def.cw, def.ch, biome.palette);
      room.gx = def.gx;
      room.gy = def.gy;
      room.biome = biome;
      room.title = def.name;
      room.music = biome.music;
      room.dark = biome.dark;
      room.enemyScale = biome.enemyScale;
      room.seed = (U.hashString(id) ^ castle.seed) >>> 0;
      const open = def.doors.map((d) => d.side + d.idx);
      const targets = {};
      for (const d of def.doors) targets[d.side + d.idx] = d.to;
      const rng = new U.RNG(room.seed);
      applyTemplate(room, tpl, open, rng, targets);
      FL.Biomes.dress(room, biome, rng);
      CastleGen.carveDwarfTunnel(room, rng);
      CastleGen.pruneDecor(room);
      CastleGen.placeSpecialChests(room, rng, def);
      CastleGen.hauntPaintings(room, rng, def);
      // v1.1: winkel, geheime kamer en het rare mannetje (alleen als de run een plan voor dit kasteel heeft)
      if (castle.specials && FL.Extras) FL.Extras.applySpecials(room, castle, id);
      if (!noRender) room.render();
      return room;
    },

    // Wanddecor (banieren, muurschilderingen, ramen ...) dat door een deurvariant of een tunnelblok
    // deels in massieve steen is komen te hangen, gaat weg: geen vlaggen meer dwars door stenen.
    pruneDecor(room) {
      const F = FL.Biomes.FOOT;
      const HANG = { banner: 1, mural: 1, drape: 1, window: 1, painting: 1, net: 1, caps: 1, shackles: 1, tally: 1, chain: 1 };
      const n0 = room.decor.length;
      room.decor = room.decor.filter((d) => {
        if (!HANG[d.type]) return true;
        const f = F[d.type] || { w: 2, h: 2 };
        const hgt = d.type === 'chain' ? ((d.props && d.props.len) || 2) + 1 : f.h;
        for (let y = d.ty; y < d.ty + hgt; y++) {
          for (let x = d.tx; x < d.tx + f.w; x++) {
            if (x < 1 || y < 1 || x >= room.w - 1 || y >= room.h - 1 || room.get(x, y) === TILE.SOLID) return false;
          }
        }
        return true;
      });
      if (room.decor.length !== n0) room.cache = null;
    },

    // Van een gewone kist een uitdagingskist (34%) of een Patatzak-Mimic (10%) maken. De conditie van een
    // uitdagingskist wordt alleen gekozen als hij in die kamer ook echt te halen is:
    //  KILL_ALL   minstens twee vijanden in de kamer;
    //  TIME_LIMIT de kist ligt vanaf elke deur binnen ~6 seconden lopen;
    //  NO_JUMP    de kist is vanaf minstens één zij- of plafonddeur te bereiken zonder één sprong (FL.Reach);
    //             de conditie begint bij elke binnenkomst opnieuw, dus je kunt via die deur terugkomen.
    // Zeldzamere condities wegen iets zwaarder, zodat NO_HIT niet overheerst.
    placeSpecialChests(room, rng, def) {
      if (def.tags && def.tags.some((t) => t === 'start' || t === 'boss' || t === 'tele')) return;
      const chests = room.spawns.filter((sp) => sp.type === 'chest' && !(sp.props && sp.props.secret));
      if (!chests.length) return;
      const roll = rng.next();
      const sp = chests[rng.int(0, chests.length - 1)];
      if (roll < 0.34) {
        const conds = CastleGen.challengeOptions(room, sp);
        if (!conds.length) return;
        const W = { NO_HIT: 1, DONT_LOOK: 1, KILL_ALL: 1.3, TIME_LIMIT: 1.4, NO_JUMP: 1.8 };
        let total = 0;
        for (const c of conds) total += W[c];
        let r = rng.next() * total, cond = conds[0];
        for (const c of conds) { r -= W[c]; if (r <= 0) { cond = c; break; } }
        sp.type = 'fairy';
        sp.props = { cond };
        room.challenge = sp.props.cond;
      } else if (roll < 0.44) {
        sp.type = 'mimic';
        sp.props = {};
      }
    },

    // Heel af en toe is een schilderij behekst: het decor wordt een lege plek op de muur en op die plek
    // hangt een Behekst Portret dat er precies zo uitziet (rustige kamers als start/baas/portaal nooit).
    hauntPaintings(room, rng, def) {
      if (def.tags && def.tags.some((t) => t === 'start' || t === 'boss' || t === 'tele')) return;
      for (const dc of room.decor) {
        if (dc.type !== 'painting' || !rng.chance(0.05)) continue;
        const variant = dc.props.variant || ['frietchinees', 'peking', 'landschap', 'kroket', 'patatjap'][room.seed % 5];
        dc.type = 'paintingSpot';
        const T = room.T;
        room.spawns.push({ type: 'portret', tx: dc.tx, ty: dc.ty, x: dc.tx * T + T, y: dc.ty * T + T, props: { variant } });
      }
    },

    challengeOptions(room, sp) {
      const out = ['NO_HIT', 'DONT_LOOK'];
      const ENEMIES = new Set(['guard', 'mayo', 'bat', 'kanon', 'knakbert', 'knakworstbert', 'vetdruppel', 'uienring', 'kaasplak',
        'pepertje', 'kraai', 'golem', 'pup', 'zoutvaatje']);
      if (room.spawns.filter((s) => ENEMIES.has(s.type)).length >= 2) out.push('KILL_ALL');
      const doorTile = (d) => (d.side === 'L' ? [0, (d.t0 + d.t1) / 2] : d.side === 'R' ? [room.w - 1, (d.t0 + d.t1) / 2]
        : d.side === 'T' ? [(d.t0 + d.t1) / 2, 0] : [(d.t0 + d.t1) / 2, room.h - 1]);
      // ~6 s: loopsnelheid ruim 10 tegels/s, maar er moet ook geklommen worden
      if (room.doors.every((d) => { const [x, y] = doorTile(d); return Math.abs(x - sp.tx) + Math.abs(y - sp.ty) * 1.6 <= 24; })) out.push('TIME_LIMIT');
      if (FL.Reach) {
        const A = FL.Reach.analyze(room, { noJump: true });
        const side = room.doors.filter((d) => d.side !== 'B');
        const ok = side.some((d) => {
          const r = A.reach(A.entryFor(d.side + d.idx));
          for (let dx = -2; dx <= 2; dx++) if (r.stands.has((sp.tx + dx) + ',' + sp.ty)) return true;
          return false;
        });
        if (ok) out.push('NO_JUMP');
      }
      return out;
    },

    // Geheime lage doorgang (DWARFISM): een tunnel van 1 tegel hoog naar een kamertje met een zilveren
    // bonuskist. Alleen een erfgenaam met Bitterbal-Formaat (0,55x) past erdoor; voor de rest is het een
    // donker gat in de muur. Twee vormen:
    //  - uitgehakt: 4 tegels diep in een bestaand massief blok, met een kamertje van 3x2;
    //  - ingebouwd: een stenen blok van 6x3 op een lege vloer (precies 3 hoog, dus altijd te beklimmen)
    //    met een tunnel van 3 en een kamertje van 2x2.
    // Elke plaatsing wordt met FL.Reach gecontroleerd: alle deuren moeten elkaar blijven bereiken en de
    // ingang moet bereikbaar zijn. Anders wordt de plaatsing teruggedraaid en de volgende geprobeerd.
    carveDwarfTunnel(room, rng) {
      if (!rng.chance(0.14)) return null;
      const carve = rng.shuffle(CastleGen.tunnelCarveSpots(room));
      const block = rng.shuffle(CastleGen.tunnelBlockSpots(room));
      const tries = carve.concat(block).slice(0, 8);
      for (const c of tries) {
        const snap = { tiles: room.tiles.slice(), spawns: room.spawns.slice(), decor: room.decor.slice() };
        CastleGen.applyTunnel(room, c);
        if (!FL.Reach || FL.Reach.doorsConnected(room, [c.x - c.dir, c.y])) {
          room.dwarfTunnel = { x: c.x, y: c.y, dir: c.dir, block: c.kind === 'block' };
          return room.dwarfTunnel;
        }
        room.tiles.set(snap.tiles);
        room.spawns = snap.spawns;
        room.decor = snap.decor;
        room.cache = null;
      }
      return null;
    },

    // Plekken waar een tunnel in bestaand massief kan worden uitgehakt.
    tunnelCarveSpots(room) {
      const S = TILE.SOLID, E = TILE.EMPTY;
      const W = room.w, H = room.h;
      const out = [];
      for (let y = 3; y < H - 2; y++) {
        for (let x = 2; x < W - 2; x++) {
          for (const dir of [1, -1]) {
            const ex = x - dir;
            if (room.get(ex, y) !== E || room.get(ex, y - 1) !== E || room.get(ex, y + 1) !== S) continue;
            let ok = true;
            for (let k = 0; k <= 7 && ok; k++) {
              const tx = x + dir * k;
              if (tx < 1 || tx > W - 2) { ok = false; break; }
              for (let yy = y - 2; yy <= y + 1; yy++) if (room.get(tx, yy) !== S) { ok = false; break; }
            }
            if (ok) out.push({ kind: 'carve', x, y, dir });
          }
        }
      }
      return out;
    },

    // Plekken op een lege vloer voor een tunnelblok: [tunnel 3][kamertje 2][eindmuur], dir = ingang → muur.
    tunnelBlockSpots(room) {
      const S = TILE.SOLID, E = TILE.EMPTY;
      const W = room.w;
      const MOVABLE = new Set(['table', 'chair', 'vase', 'barrel', 'candelabra', 'crate', 'urn', 'bucket']);
      const out = [];
      for (let cy = 0; cy < room.ch; cy++) {
        const y = cy * CH + 14;                       // voetrij op de vloer van deze celrij
        for (let x = 2; x <= W - 3; x++) {
          for (const dir of [1, -1]) {
            const cols = [];
            for (let k = 0; k <= 5; k++) cols.push(x + dir * k);
            const ex = x - dir;
            if (cols.some((tx) => tx < 2 || tx > W - 3) || ex < 2 || ex > W - 3) continue;
            let ok = true;
            for (const tx of cols.concat([ex])) {
              if (room.get(tx, y + 1) !== S) { ok = false; break; }
              for (let yy = y - 4; yy <= y; yy++) if (room.get(tx, yy) !== E) { ok = false; break; }
              if (!ok) break;
            }
            if (!ok) continue;
            const x0 = Math.min(ex, cols[5]), x1 = Math.max(ex, cols[5]);
            const inside = room.spawns.filter((sp) => sp.tx >= x0 && sp.tx <= x1 && sp.ty >= y - 4 && sp.ty <= y);
            if (inside.some((sp) => !MOVABLE.has(sp.type))) continue;
            out.push({ kind: 'block', x, y, dir, inside });
          }
        }
      }
      return out;
    },

    applyTunnel(room, c) {
      const S = TILE.SOLID, E = TILE.EMPTY;
      const { x, y, dir } = c;
      let chestTx, wide;
      if (c.kind === 'carve') {
        for (let k = 0; k <= 3; k++) room.set(x + dir * k, y, E);
        for (let k = 4; k <= 6; k++) for (let yy = y - 1; yy <= y; yy++) room.set(x + dir * k, yy, E);
        chestTx = x + dir * 5;
        wide = false;
      } else {
        // breekbaar meubilair op die plek maakt plaats voor het blok
        room.spawns = room.spawns.filter((sp) => !c.inside.includes(sp));
        for (let k = 0; k <= 5; k++) for (let yy = y - 2; yy <= y; yy++) room.set(x + dir * k, yy, S);
        for (let k = 0; k <= 2; k++) room.set(x + dir * k, y, E);
        for (let k = 3; k <= 4; k++) for (let yy = y - 1; yy <= y; yy++) room.set(x + dir * k, yy, E);
        const xa = Math.min(x, x + dir * 5), xb = Math.max(x, x + dir * 5);
        room.decor = room.decor.filter((d) => !(d.tx >= xa && d.tx <= xb && d.ty >= y - 2 && d.ty <= y));
        chestTx = Math.min(x + dir * 3, x + dir * 4);
        wide = true;
      }
      room.spawn('chest', chestTx, y, { tier: 'zilver', secret: true });
      // in het kamertje van 2 breed staat de kist precies in het midden
      if (wide) room.spawns[room.spawns.length - 1].x = (chestTx + 1) * room.T;
    },

    // Deur in kamer `to` die aansluit op deur d van kamer `from`.
    matchDoor(castle, fromId, d) {
      const a = castle.rooms[fromId], b = castle.rooms[d.to];
      const opp = OPP[d.side];
      const k = d.side === 'L' || d.side === 'R' ? a.gy + d.idx - b.gy : a.gx + d.idx - b.gx;
      const e = b.doors.find((x) => x.side === opp && x.idx === k && x.to === fromId);
      if (!e) return null;
      if (opp === 'L' || opp === 'R') return { side: opp, idx: k, t0: k * CH + 11, t1: k * CH + 14 };
      return { side: opp, idx: k, t0: k * CW + 13, t1: k * CW + 16 };
    }
  };

  FL.CastleGen = CastleGen;
})(window.FL = window.FL || {});
