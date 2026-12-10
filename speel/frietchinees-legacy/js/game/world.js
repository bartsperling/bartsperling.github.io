// Frietchinees Legacy — game/world.js
// Tegel-kamers in pixel art: data + collision-queries, en een gecachete render op het
// pixelraster (16 px per tegel = 32 wereld-eenheden). Lagen: achtermuur (bakstenen),
// ingebakken decor, schaduw/AO, stenen blokken met mayo-korst, planken en frietvorken.
(function (FL) {
  'use strict';
  const U = FL.U;
  const Pix = FL.Pix;
  const OUT = Pix.OUT;

  const TILE = { EMPTY: 0, SOLID: 1, ONEWAY: 2, SPIKE: 3 };
  FL.TILE = TILE;
  const T = 32;          // wereld-eenheden per tegel
  const TP = 16;         // pixels per tegel
  FL.TILE_SIZE = T;
  FL.TILE_PX = TP;
  const CELL_W = 30, CELL_H = 17;   // één kasteel-cel = één scherm
  FL.CELL_W = CELL_W;
  FL.CELL_H = CELL_H;

  // Bioom-paletten (de 4 biomen + bunker; oplevering 2 koppelt ze aan de generator).
  FL.Palettes = {
    mayonaiseslot: {
      wall: ['#2a2236', '#272033', '#2d2539', '#241d2f'], wallHi: '#382e47', mortar: '#18121e',
      stone: ['#5a5070', '#544a68', '#5f5576', '#4f4663'], stoneHi: '#7a7092', stoneDk: '#3e3650', stoneMortar: '#2c2538',
      deep: ['#2a2336', '#262031'], deepMortar: '#1c1726',
      crust: '#f3e8c0', crustHi: '#fffbe8', crustDk: '#d8c88a', crustDk2: '#a8945a',
      plank: '#8a5530', plankHi: '#b4783e', plankDk: '#5a3218',
      spike: '#d5d8e2', spikeDk: '#8a8d9c', spikeBase: '#545868',
      sky: ['#120c26', '#1c1238', '#2a1a4a'], moon: '#f0d078', ambient: '#ff9a3a', bg: '#100c16'
    },
    frietofjord: {
      wall: ['#1e3040', '#1b2b3a', '#223446', '#192838'], wallHi: '#2c4256', mortar: '#101a24',
      stone: ['#5a7a6a', '#527060', '#628272', '#4c6a5c'], stoneHi: '#7a9a8a', stoneDk: '#3a5448', stoneMortar: '#26382e',
      deep: ['#1e2e2a', '#1a2826'], deepMortar: '#121c1a',
      crust: '#e3c05a', crustHi: '#fff0a0', crustDk: '#a8892e', crustDk2: '#6e5a1e',
      plank: '#7a5a3a', plankHi: '#a07a4a', plankDk: '#4e3a26',
      spike: '#cfd3d8', spikeDk: '#6a7078', spikeBase: '#3a4048',
      sky: ['#0a1a2a', '#123048', '#1e4866'], moon: '#e8f0d0', ambient: '#8ad0ff', bg: '#0a121a'
    },
    tempel: {
      wall: ['#3a1a30', '#34172c', '#401e36', '#301428'], wallHi: '#4e2a44', mortar: '#1e0c1a',
      stone: ['#b06a3a', '#a46034', '#ba7444', '#9a5830'], stoneHi: '#d8925a', stoneDk: '#7a4426', stoneMortar: '#5a2e1a',
      deep: ['#3a1a22', '#34161e'], deepMortar: '#220c14',
      crust: '#ffd86a', crustHi: '#fff4c0', crustDk: '#c9a23a', crustDk2: '#8a6a1e',
      plank: '#8a3aa0', plankHi: '#b06cff', plankDk: '#4a1a60',
      spike: '#ffd23f', spikeDk: '#a8861a', spikeBase: '#6a3aa0',
      sky: ['#2a0a2a', '#401040', '#5a1a50'], moon: '#ffb0e0', ambient: '#ff6ad8', bg: '#180a16'
    },
    gevangenis: {
      wall: ['#1e181e', '#1a151a', '#221b22', '#171217'], wallHi: '#2c242c', mortar: '#0c080c',
      stone: ['#4e4048', '#463a42', '#56464e', '#40343c'], stoneHi: '#6a5a62', stoneDk: '#2e2430', stoneMortar: '#221a22',
      deep: ['#181218', '#150f15'], deepMortar: '#0c080c',
      crust: '#8b3a2a', crustHi: '#b85a40', crustDk: '#5a2418', crustDk2: '#3a160e',
      plank: '#5a4030', plankHi: '#7a5a40', plankDk: '#3a2a1a',
      spike: '#b8bcc6', spikeDk: '#5a5e68', spikeBase: '#2e3038',
      sky: ['#06040a', '#0c0810', '#140c18'], moon: '#a8a0b8', ambient: '#ff7a3a', bg: '#060408'
    },
    bunker: {
      wall: ['#1e1e26', '#1a1a22', '#22222a', '#18181e'], wallHi: '#2c2c36', mortar: '#0e0e14',
      stone: ['#4a4a56', '#42424e', '#52525e', '#3c3c46'], stoneHi: '#6a6a78', stoneDk: '#2c2c36', stoneMortar: '#22222a',
      deep: ['#16161c', '#131318'], deepMortar: '#0a0a0e',
      crust: '#b06cff', crustHi: '#d8b0ff', crustDk: '#6a3aa0', crustDk2: '#40206a',
      plank: '#6a6a74', plankHi: '#8a8a96', plankDk: '#3a3a44',
      spike: '#d8dce6', spikeDk: '#6a6e78', spikeBase: '#2a2a30',
      sky: ['#08080e', '#101018', '#181826'], moon: '#c8a0ff', ambient: '#b06cff', bg: '#08080c'
    }
  };

  function hash(x, y, s) {
    let h = (Math.imul(x | 0, 73856093) ^ Math.imul(y | 0, 19349663) ^ Math.imul(s | 0, 83492791)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return (h ^ (h >>> 16)) >>> 0;
  }
  FL.hash2 = hash;

  class Room {
    constructor(id, cw, ch, paletteId) {
      this.id = id;
      this.cw = cw;
      this.ch = ch;
      this.w = cw * CELL_W;
      this.h = ch * CELL_H;
      this.T = T;
      this.gx = 0;
      this.gy = 0;
      this.paletteId = paletteId;
      this.palette = FL.Palettes[paletteId] || FL.Palettes.mayonaiseslot;
      this.tiles = new Uint8Array(this.w * this.h);
      this.spawns = [];
      this.decor = [];
      this.doors = [];
      this.cache = null;
      this.seed = U.hashString(id);
      this.title = id;
      this.subtitle = '';
      this.music = null;
      this.spikeDamage = 15;
    }
    get pw() { return this.w * T; }
    get ph() { return this.h * T; }

    get(tx, ty) {
      if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) return this.edgeTile(tx, ty);
      return this.tiles[ty * this.w + tx];
    }
    // Buiten de kamer is alles massief, behalve recht voor een deuropening (zodat je erdoor kunt).
    edgeTile(tx, ty) {
      for (const d of this.doors) {
        if ((d.side === 'L' && tx < 0) || (d.side === 'R' && tx >= this.w)) {
          if (ty >= d.t0 && ty <= d.t1) return TILE.EMPTY;
        } else if ((d.side === 'T' && ty < 0) || (d.side === 'B' && ty >= this.h)) {
          if (tx >= d.t0 && tx <= d.t1) return TILE.EMPTY;
        }
      }
      return TILE.SOLID;
    }
    set(tx, ty, t) {
      if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) return;
      this.tiles[ty * this.w + tx] = t;
      this.cache = null;
    }
    fill(x0, y0, x1, y1, t) {
      for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) {
        for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) this.set(x, y, t);
      }
    }
    isSolid(tx, ty) { return this.get(tx, ty) === TILE.SOLID; }
    solidAtPixel(px, py) { return this.isSolid(Math.floor(px / T), Math.floor(py / T)); }

    // Spike-hitbox = onderste ~60% van de tegel, iets smaller.
    spikeOverlap(box) {
      const x0 = Math.floor(box.x / T), x1 = Math.floor((box.x + box.w - 0.01) / T);
      const y0 = Math.floor(box.y / T), y1 = Math.floor((box.y + box.h - 0.01) / T);
      for (let ty = y0; ty <= y1; ty++) {
        for (let tx = x0; tx <= x1; tx++) {
          if (this.get(tx, ty) !== TILE.SPIKE) continue;
          const hb = { x: tx * T + 4, y: ty * T + 13, w: T - 8, h: T - 13 };
          if (U.aabb(box, hb)) return true;
        }
      }
      return false;
    }

    spawn(type, tx, ty, props) {
      this.spawns.push({ type, tx, ty, x: tx * T + T / 2, y: (ty + 1) * T, props: props || {} });
    }

    // ---------- bouwen ----------
    // Massieve schil met een open binnenruimte (muren 2 tegels dik).
    shell() {
      this.fill(0, 0, this.w - 1, this.h - 1, TILE.SOLID);
      this.fill(2, 2, this.w - 3, this.h - 3, TILE.EMPTY);
    }
    // side: L/R (idx = celrij), T/B (idx = celkolom)
    door(side, idx, to) {
      let t0, t1;
      if (side === 'L' || side === 'R') {
        t0 = idx * CELL_H + 11;
        t1 = idx * CELL_H + 14;
        const xs = side === 'L' ? [0, 1] : [this.w - 2, this.w - 1];
        this.fill(xs[0], t0, xs[1], t1, TILE.EMPTY);
      } else {
        t0 = idx * CELL_W + 13;
        t1 = idx * CELL_W + 16;
        const ys = side === 'T' ? [0, 1] : [this.h - 2, this.h - 1];
        this.fill(t0, ys[0], t1, ys[1], TILE.EMPTY);
      }
      this.doors.push({ side, idx, to, t0, t1 });
    }
    deco(type, tx, ty, props) { this.decor.push({ type, tx, ty, props: props || {} }); this.cache = null; }

    // ---------- render ----------
    render() {
      const W = this.w * TP, H = this.h * TP;
      const c = Pix.canvas(W, H);
      const g = c.getContext('2d');
      const P = this.palette;
      const seed = this.seed;
      const img = g.createImageData(W, H);
      const d = img.data;
      const rgb = (hx) => Pix.rgb(hx);
      const wallC = P.wall.map(rgb), wallHi = rgb(P.wallHi), mortar = rgb(P.mortar);
      const stoneC = P.stone.map(rgb), stoneHi = rgb(P.stoneHi), stoneDk = rgb(P.stoneDk), stoneM = rgb(P.stoneMortar);
      const deepC = P.deep.map(rgb), deepM = rgb(P.deepMortar);
      const solid = (tx, ty) => this.get(tx, ty) === TILE.SOLID;
      // diepte = geen lucht binnen 1 tegel
      const isDeep = (tx, ty) => {
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (!solid(tx + i, ty + j)) return false;
        return true;
      };
      const deepMap = new Uint8Array(this.w * this.h);
      for (let ty = 0; ty < this.h; ty++) for (let tx = 0; tx < this.w; tx++) deepMap[ty * this.w + tx] = solid(tx, ty) && isDeep(tx, ty) ? 1 : 0;

      // Boogopeningen in de achtermuur (oplevering 7): daardoor zie je de parallax-lagen van het bioom.
      // Alleen in grote lege stukken muur, weg van tegels, decor en elkaar. ops[] = {cx, cy, r, y1} in pixels.
      const ops = this.openings = this.keepOps ? this.keepOps.slice() : [];
      const orng = new U.RNG(seed ^ 0xa4c7);
      const want = Math.min(6, Math.round(this.cw * this.ch * 1.4));
      const taken = [];
      const free = (x0, y0, x1, y1) => {
        for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (tx < 1 || ty < 1 || tx >= this.w - 1 || ty >= this.h - 1 || this.get(tx, ty) !== TILE.EMPTY) return false;
        for (const dc of this.decor) if (dc.tx + 3 >= x0 && dc.tx - 1 <= x1 && dc.ty + 4 >= y0 && dc.ty - 1 <= y1) return false;
        // geen fakkel, kroonluchter of portaal die voor het gat zou zweven
        for (const sp of this.spawns) if (WALL_FIXED[sp.type] && sp.tx + 1 >= x0 && sp.tx - 1 <= x1 && sp.ty + 1 >= y0 && sp.ty - 2 <= y1) return false;
        for (const t of taken) if (t[0] - 2 <= x1 && t[2] + 2 >= x0 && t[1] - 2 <= y1 && t[3] + 2 >= y0) return false;
        return true;
      };
      const place = (tx, ty, ow, oh) => {
        taken.push([tx, ty, tx + ow - 1, ty + oh - 1]);
        const X = tx * TP, Y = ty * TP, Wd = ow * TP, Hd = oh * TP;
        const r = Wd / 2 - 5;
        ops.push({ cx: X + Wd / 2, cy: Y + 5 + r, r, y1: Y + Hd - 7, x0: X, y0: Y, x1: X + Wd, y1b: Y + Hd });
      };
      for (let tries = 0; !this.keepOps && tries < 160 && ops.length < want; tries++) {
        const ow = orng.int(tries < 80 ? 4 : 3, 7), oh = orng.int(ow + 1, ow + 3);
        const tx = orng.int(2, Math.max(2, this.w - ow - 3)), ty = orng.int(2, Math.max(2, this.h - oh - 3));
        if (!free(tx - 1, ty - 1, tx + ow, ty + oh)) continue;
        place(tx, ty, ow, oh);
      }
      // Elk scherm (kasteelcel) krijgt er minstens één: systematisch zoeken, met steeds soepelere eisen.
      // lax 1: alleen het gat zelf moet leeg zijn (planken ervoor mogen), decor mag er vlak naast hangen;
      // lax 2: los decor dat in de weg hangt (schilderij, banier, boekenkast ...) wijkt voor het uitzicht.
      const KEEP = { paintingSpot: 1, gate: 1 };
      const fits = (tx, ty, ow, oh, lax) => {
        const x1 = tx + ow - 1, y1 = ty + oh - 1;
        if (tx < 1 || ty < 1 || x1 >= this.w - 1 || y1 >= this.h - 1) return null;
        for (let y = ty; y <= y1; y++) for (let x = tx; x <= x1; x++) { const t = this.get(x, y); if (t === TILE.SOLID || t === TILE.SPIKE) return null; }
        // de bovenste rij en de zijkanten dragen de boog: daar geen planken
        for (let x = tx; x <= x1; x++) if (this.get(x, ty) !== TILE.EMPTY) return null;
        for (const sp of this.spawns) if (WALL_FIXED[sp.type] && sp.tx >= tx - 1 && sp.tx <= x1 + 1 && sp.ty >= ty - 1 && sp.ty - 2 <= y1) return null;
        for (const t of taken) if (t[0] - 1 <= x1 && t[2] + 1 >= tx && t[1] - 1 <= y1 && t[3] + 1 >= ty) return null;
        const hit = this.decor.filter((dc) => dc.tx + 2 >= tx && dc.tx <= x1 && dc.ty + 3 >= ty && dc.ty <= y1);
        if (hit.length && (lax < 2 || hit.some((dc) => KEEP[dc.type]))) return null;
        return hit;
      };
      for (let cy = 0; !this.keepOps && cy < this.ch; cy++) for (let cx = 0; cx < this.cw; cx++) {
        const X0 = cx * CELL_W, Y0 = cy * CELL_H;
        if (ops.some((o) => o.cx / TP >= X0 && o.cx / TP < X0 + CELL_W && o.cy / TP >= Y0 && o.cy / TP < Y0 + CELL_H)) continue;
        // posities gesorteerd op afstand tot een mooi punt: midden van het scherm, iets boven het midden
        const pos = [];
        for (let ty = Y0 + 1; ty < Y0 + CELL_H - 3; ty++) for (let tx = X0 + 1; tx < X0 + CELL_W - 2; tx++) {
          pos.push([tx, ty, Math.abs(tx + 2 - (X0 + CELL_W / 2)) + Math.abs(ty - (Y0 + 4)) * 1.5]);
        }
        pos.sort((a, b) => a[2] - b[2]);
        let done = false;
        for (let lax = 1; lax <= 2 && !done; lax++) {
          for (const sz of [[5, 7], [4, 6], [4, 5], [3, 5], [3, 4], [2, 4], [2, 3]]) {
            for (const [tx, ty] of pos) {
              const hit = fits(tx, ty, sz[0], sz[1], lax);
              if (!hit) continue;
              for (const dc of hit) this.decor.splice(this.decor.indexOf(dc), 1);
              place(tx, ty, sz[0], sz[1]);
              done = true;
              break;
            }
            if (done) break;
          }
        }
      }
      // signed distance tot de rand van een opening (negatief = binnen)
      const sdf = (o, x, y) => {
        const dx = Math.abs(x + 0.5 - o.cx), yy = y + 0.5;
        const side = yy >= o.cy ? dx - o.r : Math.hypot(dx, yy - o.cy) - o.r;
        return Math.max(side, yy - o.y1);
      };
      const opAt = (x, y) => {
        for (const o of ops) if (x >= o.x0 && x < o.x1 && y >= o.y0 && y < o.y1b) return o;
        return null;
      };
      const frameC = [rgb(OUT), rgb(P.stoneHi), P.stone.map(rgb)[0], rgb(P.stoneDk), rgb(OUT)];

      for (let y = 0; y < H; y++) {
        const ty = (y / TP) | 0;
        const row = (y / 8) | 0;
        const yb = y & 7;
        for (let x = 0; x < W; x++) {
          const tx = (x / TP) | 0;
          const t = this.tiles[ty * this.w + tx];
          const isS = t === TILE.SOLID;
          const off = (row & 1) * 8;
          const xb = (x + off) & 15;
          const bx = ((x + off) / 16) | 0;
          const hv = hash(bx, row, seed);
          let col;
          const op = !isS && ops.length ? opAt(x, y) : null;
          if (op) {
            const sd = sdf(op, x, y);
            const i4 = (y * W + x) * 4;
            if (sd < -3) { d[i4 + 3] = 0; continue; }
            if (sd < 0) { d[i4] = 8; d[i4 + 1] = 4; d[i4 + 2] = 12; d[i4 + 3] = Pix.bayer(x, y) < -sd / 3.6 ? 0 : 150; continue; }
            if (sd < 5) {
              const k = Math.floor(sd);
              col = k === 0 || k === 4 ? frameC[0] : k === 1 ? (y < op.cy ? frameC[1] : frameC[2]) : k === 2 ? frameC[2] : frameC[3];
              d[i4] = col[0]; d[i4 + 1] = col[1]; d[i4 + 2] = col[2]; d[i4 + 3] = 255;
              continue;
            }
          }
          if (!isS) {
            if (yb === 7 || xb === 15) col = mortar;
            else {
              col = wallC[hv % wallC.length];
              if (yb === 0 && hv % 3 === 0) col = wallHi;
              // gebarsten steen
              if (hv % 23 === 0 && (xb === 6 + (yb >> 1) || xb === 7 + (yb >> 1))) col = mortar;
            }
          } else if (deepMap[ty * this.w + tx]) {
            if (yb === 7 || xb === 15) col = deepM;
            else col = deepC[hv % deepC.length];
          } else {
            if (yb === 7 || xb === 15) col = stoneM;
            else if (yb === 0) col = stoneHi;
            else if (yb === 6 || xb === 14) col = stoneDk;
            else {
              col = stoneC[hv % stoneC.length];
              if (xb === 0 && hv % 2) col = stoneHi;
              if (hv % 17 === 0 && xb > 3 && xb < 11 && yb === 3) col = stoneDk;
            }
          }
          const i = (y * W + x) * 4;
          d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
      const p = new Pix.Painter(c);

      // vensterbank onder elke opening, met een mayo-korst, en een sluitsteen bovenin
      for (const o of ops) {
        const xa = Math.round(o.cx - o.r - 6), xb = Math.round(o.cx + o.r + 6), y = Math.round(o.y1);
        p.rect(xa - 1, y - 1, xb - xa + 2, 7, OUT);
        p.rect(xa, y, xb - xa, 5, P.stone[0]);
        p.rect(xa, y, xb - xa, 1, P.crustHi);
        p.rect(xa, y + 1, xb - xa, 1, P.crust);
        p.rect(xa, y + 4, xb - xa, 1, P.stoneDk);
        const kx = Math.round(o.cx), ky = Math.round(o.cy - o.r - 5);
        p.rect(kx - 4, ky - 1, 9, 9, OUT);
        p.rect(kx - 3, ky, 7, 7, P.stoneHi);
        p.rect(kx - 2, ky + 1, 5, 5, P.stone[0]);
      }

      // decor op de achtermuur
      for (const dc of this.decor) {
        const fn = DECOR[dc.type];
        if (fn) fn(p, dc.tx * TP, dc.ty * TP, dc.props, P, this);
      }

      // schaduw (AO) op de achtermuur naast massieve tegels
      const shadow = 'rgba(8,4,12,0.55)';
      for (let ty = 0; ty < this.h; ty++) {
        for (let tx = 0; tx < this.w; tx++) {
          if (solid(tx, ty)) continue;
          const X = tx * TP, Y = ty * TP;
          if (solid(tx, ty - 1)) { p.rect(X, Y, TP, 2, shadow); p.dither(X, Y + 2, TP, 4, shadow, 0.5); p.dither(X, Y + 6, TP, 3, shadow, 0.2); }
          if (solid(tx - 1, ty)) { p.rect(X, Y, 2, TP, shadow); p.dither(X + 2, Y, 3, TP, shadow, 0.4); }
          if (solid(tx + 1, ty)) { p.rect(X + TP - 2, Y, 2, TP, shadow); p.dither(X + TP - 5, Y, 3, TP, shadow, 0.4); }
          if (solid(tx, ty + 1)) p.dither(X, Y + TP - 3, TP, 3, shadow, 0.35);
        }
      }

      // randen van massieve tegels: outline, mayo-korst bovenop, druppels aan plafonds
      const rng = new U.RNG(seed ^ 0x5eed);
      for (let ty = 0; ty < this.h; ty++) {
        for (let tx = 0; tx < this.w; tx++) {
          if (!solid(tx, ty)) continue;
          const X = tx * TP, Y = ty * TP;
          const up = !solid(tx, ty - 1), dn = !solid(tx, ty + 1), lf = !solid(tx - 1, ty), rt = !solid(tx + 1, ty);
          if (lf) p.rect(X, Y, 1, TP, OUT);
          if (rt) p.rect(X + TP - 1, Y, 1, TP, OUT);
          if (dn) p.rect(X, Y + TP - 1, TP, 1, OUT);
          if (up) {
            p.rect(X, Y, TP, 1, OUT);
            p.rect(X, Y + 1, TP, 1, P.crustHi);
            p.rect(X, Y + 2, TP, 2, P.crust);
            p.rect(X, Y + 4, TP, 1, P.crustDk);
            if (lf) { p.rect(X, Y, 1, 5, OUT); }
            if (rt) { p.rect(X + TP - 1, Y, 1, 5, OUT); }
            for (let k = 0; k < 2; k++) {
              if (!rng.chance(0.55)) continue;
              const dx = X + rng.int(2, TP - 3), len = rng.int(1, 4);
              p.rect(dx, Y + 4, 1, len, P.crustDk);
              p.px(dx, Y + 4 + len, P.crustDk2);
              if (len > 2) p.px(dx + 1, Y + 4, P.crustDk);
            }
          }
          if (dn && rng.chance(0.3) && !solid(tx, ty + 1)) {
            // mayo die van het plafond druipt
            const dx = X + rng.int(3, TP - 4), len = rng.int(2, 6);
            p.rect(dx, Y + TP, 1, len, P.crustDk);
            p.px(dx, Y + TP + len, P.crust);
          }
        }
      }

      // planken en frietvorken
      for (let ty = 0; ty < this.h; ty++) {
        for (let tx = 0; tx < this.w; tx++) {
          const t = this.get(tx, ty);
          if (t === TILE.ONEWAY) this.drawPlank(p, tx, ty, P);
          else if (t === TILE.SPIKE) this.drawSpike(p, tx, ty, P);
        }
      }
      this.cache = c;
    }

    drawPlank(p, tx, ty, P) {
      const X = tx * TP, Y = ty * TP;
      const lf = this.get(tx - 1, ty) !== TILE.ONEWAY, rt = this.get(tx + 1, ty) !== TILE.ONEWAY;
      p.rect(X, Y, TP, 1, OUT);
      p.rect(X, Y + 1, TP, 1, P.plankHi);
      p.rect(X, Y + 2, TP, 2, P.plank);
      p.rect(X, Y + 4, TP, 1, P.plankDk);
      p.rect(X, Y + 5, TP, 1, OUT);
      p.px(X + 3, Y + 3, P.plankDk);
      p.px(X + 11, Y + 2, P.plankDk);
      if ((tx & 1) === 0) p.vl(X + TP - 1, Y + 1, Y + 4, P.plankDk);
      if (lf) {
        p.rect(X, Y, 1, 6, OUT);
        p.line(X + 2, Y + 6, X + 6, Y + 10, OUT, 2);
        p.line(X + 2, Y + 6, X + 6, Y + 10, '#8a8ea0');
      }
      if (rt) {
        p.rect(X + TP - 1, Y, 1, 6, OUT);
        p.line(X + TP - 3, Y + 6, X + TP - 7, Y + 10, OUT, 2);
        p.line(X + TP - 3, Y + 6, X + TP - 7, Y + 10, '#8a8ea0');
      }
    }

    drawSpike(p, tx, ty, P) {
      const X = tx * TP, Y = ty * TP;
      p.rect(X, Y + TP - 4, TP, 4, OUT);
      p.rect(X, Y + TP - 3, TP, 2, P.spikeBase);
      for (let k = 0; k < 4; k++) {
        const x = X + 1 + k * 4;
        p.rect(x - 1, Y + 6, 4, TP - 9, OUT);
        p.rect(x, Y + 7, 2, TP - 10, P.spike);
        p.vl(x + 1, Y + 8, Y + TP - 4, P.spikeDk);
        p.px(x, Y + 5, OUT); p.px(x + 1, Y + 5, OUT);
        p.px(x, Y + 6, P.spike);
      }
    }

    draw(g) {
      if (!this.cache) this.render();
      g.drawImage(this.cache, 0, 0);
    }
  }

  const WALL_FIXED = { torch: 1, light: 1, lamp: 1, candelabra: 1, chandelier: 1, hang: 1, portret: 1, winkel: 1, mannetje: 1, fan: 1, teleporter: 1, bossdoor: 1, bunkergate: 1, diary: 1 };

  // ---------- ingebakken decor (pixelcoördinaten, X/Y = linksboven van de ankertegel) ----------
  const DECOR = {
    window(p, X, Y, o, P) {
      // boogvenster 2x3 tegels met nachtlucht en (soms) de maan
      const w = 32, h = 48;
      p.rect(X - 1, Y - 1, w + 2, h + 2, OUT);
      p.rect(X, Y, w, h, P.stoneDk);
      p.ell(X + 16, Y + 12, 16, 12, P.stoneDk);
      p.rect(X + 3, Y + 12, w - 6, h - 15, OUT);
      p.ell(X + 16, Y + 13, 13, 10.5, OUT);
      const ix = X + 4, iy = Y + 4, iw = w - 8, ih = h - 8;
      for (let j = 0; j < ih; j++) {
        const k = j / ih;
        const ci = k < 0.4 ? 0 : k < 0.75 ? 1 : 2;
        for (let i = 0; i < iw; i++) {
          const x = ix + i, y = iy + j;
          const dx = (x + 0.5 - (X + 16)) / 12, dy = (y + 0.5 - (Y + 13)) / 9.5;
          if (y < Y + 13 && dx * dx + dy * dy > 1) continue;
          let col = P.sky[ci];
          if (ci < 2 && Pix.bayer(x, y) < (k % 0.4) / 0.4 * 0.5) col = P.sky[ci + 1];
          p.px(x, y, col);
        }
      }
      const r = FL.hash2(X, Y, 7);
      for (let s = 0; s < 6; s++) {
        const sx = ix + 1 + ((r >>> (s * 3)) % (iw - 2)), sy = iy + 2 + ((r >>> (s * 2 + 1)) % (ih - 12));
        p.px(sx, sy, s % 3 ? '#8a80b8' : '#e8e0ff');
      }
      if (o.moon || r % 3 === 0) {
        p.disc(X + 21, Y + 14, 4.5, P.moon);
        p.disc(X + 22, Y + 13, 1.5, Pix.shade(P.moon, -0.25));
        p.px(X + 19, Y + 16, Pix.shade(P.moon, -0.25));
      }
      // verre torens van Frietopolis onderin
      p.rect(ix, iy + ih - 5, iw, 5, '#0c0818');
      p.rect(ix + 3, iy + ih - 9, 4, 4, '#0c0818');
      p.rect(ix + 15, iy + ih - 11, 3, 6, '#0c0818');
      p.px(ix + 4, iy + ih - 7, '#ffb04a');
      p.px(ix + 16, iy + ih - 8, '#ffb04a');
      // raamstijl + vensterbank
      p.rect(X + 15, Y + 4, 2, h - 8, P.stoneDk);
      p.rect(X + 4, Y + 25, w - 8, 2, P.stoneDk);
      p.rect(X - 2, Y + h - 3, w + 4, 3, P.stone[0]);
      p.hl(X - 2, X + w + 1, Y + h - 3, P.stoneHi);
      p.hl(X - 3, X + w + 2, Y + h, OUT);
      // maanlicht dat op de muur valt
      for (let j = 0; j < 30; j++) {
        p.dither(X + 2 - (j >> 2), Y + h + 1 + j, w - 4 + (j >> 1), 1, 'rgba(170,160,230,0.10)', 0.5 - j / 60);
      }
    },

    painting(p, X, Y, o, P, room) {
      const w = 32, h = 30;
      p.rect(X - 1, Y - 1, w + 2, h + 2, OUT);
      p.rect(X, Y, w, h, '#b07a12');
      p.rect(X + 1, Y + 1, w - 2, h - 2, '#f6c431');
      p.rect(X + 2, Y + 2, w - 4, h - 4, '#8a5a10');
      p.rect(X + 3, Y + 3, w - 6, h - 6, OUT);
      const ix = X + 4, iy = Y + 4, iw = w - 8, ih = h - 8;
      const v = o.variant || ['frietchinees', 'peking', 'landschap', 'kroket', 'patatjap'][room.seed % 5];
      if (v === 'frietchinees') {
        p.rect(ix, iy, iw, ih, '#5a2a1a');
        p.dither(ix, iy, iw, ih, '#7a3a22', 0.4);
        p.ell(ix + 12, iy + 21, 9, 7, '#d8572a');
        p.ell(ix + 12, iy + 22, 5, 6, '#f3efe2');
        p.disc(ix + 12, iy + 9, 6, '#f1c08e');
        p.disc(ix + 12, iy + 9, 6, '#1b1a22', (x, y) => y < iy + 6);
        p.px(ix + 10, iy + 9, OUT); p.px(ix + 14, iy + 9, OUT);
        p.hl(ix + 10, ix + 14, iy + 12, '#7a2020');
        p.px(ix + 9, iy + 11, '#f08a7a'); p.px(ix + 15, iy + 11, '#f08a7a');
        p.hl(ix + 9, ix + 15, iy + 20, '#d4282c');
      } else if (v === 'peking') {
        // Mevrouw Peking Deluxe
        p.rect(ix, iy, iw, ih, '#2a3a5a');
        p.dither(ix, iy, iw, ih, '#3a4a6a', 0.35);
        p.ell(ix + 12, iy + 21, 8, 7, '#c0302a');
        p.hl(ix + 6, ix + 18, iy + 17, '#f6c431');
        p.disc(ix + 12, iy + 9, 5, '#f1c08e');
        p.disc(ix + 12, iy + 3, 3.5, '#1b1a22');
        p.disc(ix + 12, iy + 9, 5.5, '#1b1a22', (x, y) => y < iy + 7);
        p.px(ix + 10, iy + 9, OUT); p.px(ix + 14, iy + 9, OUT);
        p.px(ix + 12, iy + 12, '#d4282c');
        p.px(ix + 9, iy + 2, '#f6c431');
      } else if (v === 'landschap') {
        // Frietopolis met het Mayonaiseslot in de verte
        p.rect(ix, iy, iw, ih, '#3a5a8a');
        p.rect(ix, iy + 10, iw, ih - 10, '#4a7aaa');
        p.disc(ix + 18, iy + 5, 2.5, '#fff0a0');
        p.ell(ix + 6, iy + 20, 10, 6, '#3a6a3a');
        p.ell(ix + 18, iy + 21, 10, 5, '#2e5a2e');
        p.rect(ix + 10, iy + 8, 6, 8, '#e8dcb8');
        p.poly([[ix + 9, iy + 8], [ix + 13, iy + 2], [ix + 17, iy + 8]], '#c0302a');
        p.px(ix + 12, iy + 11, '#2a2433');
      } else if (v === 'kroket') {
        // stilleven: kroket op een bord met mosterd
        p.rect(ix, iy, iw, ih, '#3a2a1a');
        p.dither(ix, iy, iw, ih, '#4a3622', 0.4);
        p.ell(ix + 12, iy + 16, 10, 3, '#e8e8f0');
        p.ell(ix + 12, iy + 13, 7, 3, '#c8822e');
        p.px(ix + 9, iy + 12, '#e8ac52'); p.px(ix + 14, iy + 12, '#e8ac52');
        p.ell(ix + 20, iy + 16, 2, 1.5, '#e3b22b');
        p.rect(ix + 3, iy + 4, 3, 8, '#6a8a3a');
        p.px(ix + 4, iy + 3, '#8aaa4a');
      } else {
        // Patat Jap: zwart schort, paarse letters — zijn portret hangt hier, dreigend
        p.rect(ix, iy, iw, ih, '#1a1020');
        p.dither(ix, iy, iw, ih, '#2a1a30', 0.35);
        p.ell(ix + 12, iy + 21, 9, 7, '#22222a');
        p.hl(ix + 8, ix + 16, iy + 20, '#b06cff');
        p.disc(ix + 12, iy + 9, 6, '#e0b888');
        p.disc(ix + 12, iy + 9, 6, '#2a1a10', (x, y) => y < iy + 7 || x > ix + 15);
        p.hl(ix + 9, ix + 11, iy + 9, OUT); p.hl(ix + 13, ix + 15, iy + 9, OUT);
        p.px(ix + 10, iy + 10, '#ff3a2a'); p.px(ix + 14, iy + 10, '#ff3a2a');
        p.hl(ix + 10, ix + 14, iy + 13, '#5a1a2a');
      }
      // vernisglans
      p.px(ix + 1, iy + 1, 'rgba(255,255,255,0.35)');
      p.px(ix + 2, iy + 1, 'rgba(255,255,255,0.2)');
      // naamplaatje
      p.rect(X + 11, Y + h - 2, 10, 3, '#f6c431');
      p.hl(X + 11, X + 20, Y + h + 1, OUT);
    },

    banner(p, X, Y, o) {
      const col = o.color || '#9a1e1e', dk = Pix.shade(col, -0.35), hi = Pix.shade(col, 0.25);
      p.rect(X - 1, Y, 18, 3, OUT);
      p.rect(X, Y + 1, 16, 1, '#b07a12');
      p.px(X - 1, Y + 1, '#f6c431'); p.px(X + 16, Y + 1, '#f6c431');
      p.poly([[X + 1, Y + 3], [X + 15, Y + 3], [X + 15, Y + 44], [X + 8, Y + 38], [X + 1, Y + 44]], OUT);
      p.poly([[X + 2, Y + 3], [X + 14, Y + 3], [X + 14, Y + 42], [X + 8, Y + 36], [X + 2, Y + 42]], col);
      p.vl(X + 13, Y + 3, Y + 40, dk);
      p.vl(X + 3, Y + 3, Y + 40, hi);
      p.vl(X + 2, Y + 3, Y + 41, '#d8a83a');
      p.vl(X + 14, Y + 3, Y + 41, '#d8a83a');
      // embleem: een gouden puntzak friet
      p.poly([[X + 5, Y + 16], [X + 11, Y + 16], [X + 8, Y + 26]], '#f6c431');
      p.poly([[X + 6, Y + 17], [X + 10, Y + 17], [X + 8, Y + 23]], '#d8402a');
      for (const dx of [5, 7, 9, 11]) p.vl(X + dx, Y + 11 + (dx % 3), Y + 15, '#ffe07a');
    },

    pillar(p, X, Y, o, P, room) {
      // zuil van de ankertegel tot op de vloer
      let ty = Y / TP;
      while (ty < room.h && room.get(X / TP, ty) !== TILE.SOLID) ty++;
      const bottom = ty * TP;
      const x0 = X + 2, w = 12;
      p.rect(x0 - 1, Y, w + 2, bottom - Y, OUT);
      p.rect(x0, Y, w, bottom - Y, P.stone[0]);
      p.rect(x0, Y, 2, bottom - Y, P.stoneHi);
      p.rect(x0 + w - 3, Y, 3, bottom - Y, P.stoneDk);
      for (let y = Y + 6; y < bottom - 6; y += 10) p.hl(x0 + 2, x0 + w - 4, y, P.stoneMortar);
      // kapiteel + voet
      p.rect(X - 1, Y, TP + 2, 5, OUT);
      p.rect(X, Y + 1, TP, 3, P.stoneHi);
      p.hl(X, X + TP - 1, Y + 3, P.stoneDk);
      p.rect(X - 1, bottom - 5, TP + 2, 5, OUT);
      p.rect(X, bottom - 4, TP, 3, P.stone[2]);
      p.hl(X, X + TP - 1, bottom - 4, P.stoneHi);
    },

    bookshelf(p, X, Y, o) {
      // 3 tegels breed, 4 hoog; anker = linksonder
      const w = 48, h = 60, x0 = X, y0 = Y + TP - h;
      p.rect(x0 - 1, y0 - 1, w + 2, h + 1, OUT);
      p.rect(x0, y0, w, h, '#5a3218');
      p.rect(x0 + 2, y0 + 2, w - 4, h - 3, '#2a1810');
      const cols = ['#9a1e1e', '#1e4a8a', '#2e6a3a', '#8a6a1e', '#5a2a6a', '#b8a888', '#6a3a1e'];
      const r = FL.hash2(X, Y, 11);
      for (let s = 0; s < 4; s++) {
        const sy = y0 + 2 + s * 14;
        let bx = x0 + 3, k = s * 5;
        while (bx < x0 + w - 5) {
          const bw = 2 + ((r >> (k % 20)) & 1) + (k % 3 === 0 ? 1 : 0);
          const bh = 9 + ((r >> ((k * 3) % 24)) & 3);
          const col = cols[((r >>> (k % 13)) + k * 3) % cols.length];
          if ((k * 7 + s) % 11 !== 0) {
            p.rect(bx, sy + 12 - bh, bw, bh, col);
            p.vl(bx, sy + 12 - bh, sy + 11, Pix.shade(col, 0.25));
            p.px(bx + (bw > 2 ? 1 : 0), sy + 14 - bh, '#e8d8a0');
          }
          bx += bw + (k % 5 === 0 ? 1 : 0);
          k++;
        }
        p.rect(x0 + 1, sy + 12, w - 2, 2, '#8a5530');
        p.hl(x0 + 1, x0 + w - 2, sy + 12, '#b4783e');
      }
      p.rect(x0, y0, w, 2, '#8a5530');
      p.hl(x0, x0 + w - 1, y0, '#b4783e');
    },

    cobweb(p, X, Y, o) {
      const col = 'rgba(220,220,240,0.35)';
      const fx = o.side === 'r' ? -1 : 1;
      const ox = o.side === 'r' ? X + TP - 1 : X;
      for (let i = 0; i < 4; i++) {
        const a = (i / 3) * (Math.PI / 2);
        p.line(ox, Y, ox + fx * Math.cos(a) * 15, Y + Math.sin(a) * 15, col);
      }
      for (const r of [5, 9, 13]) {
        for (let i = 0; i <= 6; i++) {
          const a = (i / 6) * (Math.PI / 2);
          p.px(ox + fx * Math.cos(a) * r, Y + Math.sin(a) * r, col);
        }
      }
    },

    armor(p, X, Y) {
      // frituurharnas op een standaard; anker = de grondtegel
      const bx = X + 8, by = Y + TP;
      p.rect(bx - 6, by - 2, 12, 2, OUT);
      p.rect(bx - 5, by - 2, 10, 1, '#545868');
      p.rect(bx - 1, by - 8, 2, 6, '#3a3e50');
      p.rect(bx - 5, by - 22, 10, 14, OUT);
      p.rect(bx - 4, by - 21, 8, 12, '#8a8ea0');
      p.vl(bx - 4, by - 21, by - 10, '#cfd3e0');
      p.hl(bx - 4, bx + 3, by - 15, '#545868');
      p.ell(bx, by - 26, 5, 4, OUT);
      p.ell(bx, by - 26, 4, 3, '#8a8ea0');
      p.hl(bx - 3, bx + 3, by - 26, '#1a1218');
      p.px(bx - 2, by - 28, '#cfd3e0');
      p.px(bx - 1, by - 30, '#c0302a'); p.px(bx, by - 31, '#c0302a'); p.px(bx + 1, by - 30, '#c0302a');
      // frietvork
      p.vl(bx + 7, by - 34, by - 2, '#5a3218');
      for (const dx of [5, 7, 9]) p.vl(bx + dx, by - 38, by - 34, '#cfd3e0');
      p.hl(bx + 5, bx + 9, by - 34, '#cfd3e0');
    },

    // De lege plek van een behekst portret: een schonere rechthoek in de muur en de kale spijker.
    paintingSpot(p, X, Y) {
      p.rect(X, Y, 32, 30, 'rgba(255,255,255,0.05)');
      p.dither(X, Y, 32, 30, 'rgba(0,0,0,0.25)', 0.12);
      p.hl(X, X + 31, Y, 'rgba(0,0,0,0.35)');
      p.vl(X, Y, Y + 29, 'rgba(0,0,0,0.25)');
      p.px(X + 16, Y - 3, '#8a8090');
      p.px(X + 16, Y - 2, '#5a5066');
    },

    gate(p, X, Y) {
      // grote kasteelpoort; anker = grondtegel linksonder, 2 breed x 4 hoog
      const w = 30, h = 58, x0 = X + 1, y0 = Y + TP - h;
      p.rect(x0 - 3, y0 - 3, w + 6, h + 3, OUT);
      p.rect(x0 - 2, y0 - 2, w + 4, h + 2, '#5a5070');
      p.ell(x0 + w / 2, y0 + 10, w / 2 + 2, 12, OUT, (x, y) => y < y0 + 10);
      p.ell(x0 + w / 2, y0 + 10, w / 2 + 1, 11, '#5a5070', (x, y) => y < y0 + 10);
      p.ell(x0 + w / 2, y0 + 10, w / 2 - 1, 9, '#4a2a16', (x, y) => y < y0 + 10);
      p.rect(x0 + 1, y0 + 10, w - 2, h - 10, '#4a2a16');
      for (let x = x0 + 4; x < x0 + w - 2; x += 5) p.vl(x, y0 + 2, y0 + h - 1, '#3a1e10');
      p.vl(x0 + w / 2, y0 + 1, y0 + h - 1, OUT);
      for (const yy of [y0 + 16, y0 + 36]) {
        p.rect(x0 + 1, yy, w - 2, 3, '#3a3e50');
        p.hl(x0 + 1, x0 + w - 2, yy, '#8a8ea0');
        for (let x = x0 + 3; x < x0 + w - 2; x += 4) p.px(x, yy + 1, '#cfd3e0');
      }
      p.disc(x0 + w / 2 - 4, y0 + 30, 2, '#f6c431');
      p.disc(x0 + w / 2 + 4, y0 + 30, 2, '#f6c431');
    },

    chain(p, X, Y, o) {
      const len = (o.len || 3) * TP;
      for (let y = 0; y < len; y += 4) {
        p.rect(X + 7, Y + y, 2, 3, '#545868');
        p.px(X + 7, Y + y, '#8a8ea0');
      }
      p.rect(X + 5, Y + len, 6, 4, '#545868');
      p.hl(X + 5, X + 10, Y + len, '#8a8ea0');
    }
  };
  FL.DECOR = DECOR;

  FL.Room = Room;
})(window.FL = window.FL || {});
