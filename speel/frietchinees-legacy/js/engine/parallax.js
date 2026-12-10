// Frietchinees Legacy — engine/parallax.js (oplevering 7)
// Parallax-achtergronden per bioom. De achtermuur van elke kamer heeft grote boogopeningen (world.js);
// daardoor zie je twee dieptelagen die trager meeschuiven dan de kamer:
//   ver  (0.2x)  — het uitzicht: nachtlucht met bitterbalmaan boven Frietopolis, de fjord met frietzak-zeilen,
//                  de roze hemel van de Pakora-tempel, een grot vol verre fakkels, de paarse vaten van de bunker;
//   midden (0.55x) — silhouetten in de hal erachter: zuilen met mayo-banieren, steigerpalen met netten,
//                  lantaarns aan kettingen, tralies van cellen, buizen en liggers.
// Procedureel geschilderd met de Painter, eenmalig per palet gecachet.
(function (FL) {
  'use strict';
  const U = FL.U;
  const Pix = FL.Pix;
  const OUT = Pix.OUT;
  const FW = 640, FH = 360;   // verre laag (horizontaal naadloos)
  const MW = 384, MH = 320;   // middenlaag (naadloos in beide richtingen)
  const P = {};
  const cache = {};

  function mk(w, h) { const c = Pix.canvas(w, h); return [c, new Pix.Painter(c)]; }

  // verticale lucht met ordered dithering tussen de banden
  function sky(p, cols, y0, y1, w) {
    const n = cols.length - 1;
    for (let y = y0; y < y1; y++) {
      const k = U.clamp((y - y0) / (y1 - y0), 0, 0.9999) * n;
      const i = Math.floor(k), f = k - i;
      for (let x = 0; x < w; x++) p.px(x, y, Pix.bayer(x, y) < f ? cols[i + 1] : cols[i]);
    }
  }
  // naadloze 1D-ruis (som van sinussen met hele periodes over de breedte)
  function ridge(x, w, seed, amp) {
    let v = 0;
    for (let k = 1; k <= 4; k++) {
      const ph = ((seed * (k * 7919)) % 1000) / 1000 * Math.PI * 2;
      v += Math.sin((x / w) * Math.PI * 2 * (k * 2 - 1) + ph) / k;
    }
    return v * amp;
  }

  function stars(p, rng, n, w, maxY) {
    for (let i = 0; i < n; i++) {
      const x = rng.int(0, w - 1), y = rng.int(0, maxY);
      const big = rng.chance(0.15);
      p.px(x, y, big ? '#fff6d0' : rng.chance(0.5) ? '#a898d8' : '#6a5a98');
      if (big && x > 0 && x < w - 1) { p.px(x - 1, y, '#6a5a98'); p.px(x + 1, y, '#6a5a98'); }
    }
  }

  // ---------- verre lagen ----------
  const FAR = {
    // Nacht boven Frietopolis: bitterbalmaan, sterren, de stad met puntzak-torens en verlichte ramen.
    mayonaiseslot(p, Q, rng) {
      sky(p, ['#120c2a', '#1e1440', '#2c1c58', '#3e266e', '#5a3480', '#7a4a88'], 0, 300, FW);
      stars(p, rng, 260, FW, 230);
      const mx = 470, my = 120, r = 24;
      p.disc(mx, my, r + 9, 'rgba(240,180,90,0.10)');
      p.disc(mx, my, r + 4, 'rgba(240,180,90,0.16)');
      p.disc(mx, my, r + 1, OUT);
      p.disc(mx, my, r, '#c8862e');
      p.disc(mx - 4, my - 5, r - 6, '#e0a04a');
      p.disc(mx - 8, my - 9, 6, '#f0c070');
      for (let i = 0; i < 26; i++) {
        const a = rng.range(0, Math.PI * 2), d = rng.range(2, r - 3);
        p.px(Math.round(mx + Math.cos(a) * d), Math.round(my + Math.sin(a) * d), rng.chance(0.5) ? '#9a5a1e' : '#f6d08a');
      }
      // verre heuvels en de stad
      for (let x = 0; x < FW; x++) {
        const h1 = 268 + ridge(x, FW, 3, 10);
        p.vl(x, Math.round(h1), FH - 1, '#160f26');
      }
      let x = 0;
      while (x < FW) {
        const w = rng.int(14, 30), h = rng.int(24, 70), base = 300;
        const col = '#0c0818';
        p.rect(x, base - h, w, FH - base + h, col);
        if (rng.chance(0.45)) {
          // puntzak-toren: een omgekeerde frietzak als dak
          const cx = x + w / 2;
          p.poly([[cx - w / 2 - 2, base - h], [cx + w / 2 + 2, base - h], [cx, base - h - rng.int(14, 26)]], col);
        }
        for (let wy = base - h + 6; wy < FH - 6; wy += 9) {
          for (let wx = x + 3; wx < x + w - 3; wx += 6) if (rng.chance(0.28)) p.rect(wx, wy, 2, 3, rng.chance(0.8) ? '#ffb84a' : '#ffe08a');
        }
        x += w + rng.int(0, 6);
      }
    },
    // De Frietofjord: steile kliffen, een glinsterend fjord, bootjes met frietzak-zeilen.
    frietofjord(p, Q, rng) {
      sky(p, ['#0a1a2a', '#123048', '#1e4866', '#2e6484', '#4a86a0'], 0, 250, FW);
      stars(p, rng, 90, FW, 130);
      p.disc(140, 100, 15, 'rgba(232,240,208,0.12)');
      p.disc(140, 100, 11, OUT);
      p.disc(140, 100, 10, Q.moon);
      p.disc(144, 97, 3, Pix.shade(Q.moon, -0.15));
      for (let x = 0; x < FW; x++) {
        const far = Math.round(150 + ridge(x, FW, 11, 34));
        p.vl(x, far, 250, '#1c3a50');
        if (far < 140) p.vl(x, far, Math.min(250, far + 6 + (x % 3)), '#c8dce6');
        const near = Math.round(200 + ridge(x, FW, 29, 26));
        p.vl(x, near, 250, '#12283a');
      }
      // water
      for (let y = 250; y < FH; y++) for (let x = 0; x < FW; x++) p.px(x, y, Pix.bayer(x, y) < (y - 250) / 110 ? '#0a1e2e' : '#0f2a3e');
      for (let i = 0; i < 90; i++) {
        const y = rng.int(252, FH - 4), x = rng.int(0, FW - 20), len = rng.int(4, 18);
        p.hl(x, x + len, y, y < 280 ? '#3a7090' : '#2a5a7a');
      }
      // spiegeling van de maan
      for (let y = 254; y < 320; y += 3) p.hl(134 + rng.int(-3, 3), 146 + rng.int(-3, 3), y, '#c8dce6');
      for (let b = 0; b < 4; b++) {
        const bx = rng.int(20, FW - 60), by = rng.int(262, 330), s = rng.range(0.7, 1.3);
        p.poly([[bx, by], [bx + 34 * s, by], [bx + 28 * s, by + 6 * s], [bx + 6 * s, by + 6 * s]], '#08141e');
        p.vl(Math.round(bx + 17 * s), Math.round(by - 26 * s), by, '#08141e');
        // zeil = een frietzak, punt naar beneden
        p.poly([[bx + 6 * s, by - 24 * s], [bx + 28 * s, by - 24 * s], [bx + 17 * s, by - 3 * s]], '#a8892e');
        p.poly([[bx + 9 * s, by - 22 * s], [bx + 25 * s, by - 22 * s], [bx + 17 * s, by - 7 * s]], '#e3c05a');
      }
    },
    // De Pakora-tempel: roze avondhemel, een gloeiende zon, wolken en zwevende tempeltjes.
    tempel(p, Q, rng) {
      sky(p, ['#1a0418', Q.sky[0], Q.sky[1], Q.sky[2], '#a03a70', '#e07a90'], 0, FH, FW);
      const sx = 320, sy = 210;
      for (let k = 5; k >= 1; k--) p.disc(sx, sy, 34 + k * 9, `rgba(255,176,224,${0.05 * (6 - k)})`);
      p.disc(sx, sy, 35, OUT);
      p.disc(sx, sy, 34, '#ffd0a0');
      for (let y = sy - 30; y < sy + 34; y += 7) p.hl(sx - 40, sx + 40, y, 'rgba(160,58,112,0.55)');
      const cloud = (cx, cy, w, col, hi) => {
        for (let i = 0; i < 6; i++) p.ell(cx + (i - 2.5) * w / 6, cy + Math.sin(i * 2.1) * 3, w / 5, w / 9, col);
        p.hl(Math.round(cx - w / 2), Math.round(cx + w / 2), Math.round(cy - w / 12), hi);
      };
      for (let i = 0; i < 9; i++) cloud(rng.int(30, FW - 30), rng.int(40, 300), rng.int(50, 120), i % 2 ? '#5a1a50' : '#7a2a6a', '#b04a8a');
      // zwevende eilandjes met een tempel erop
      for (let i = 0; i < 4; i++) {
        const ix = 70 + i * 160 + rng.int(-20, 20), iy = rng.int(120, 250), w = rng.int(40, 70);
        p.poly([[ix - w / 2, iy], [ix + w / 2, iy], [ix + w / 6, iy + w / 2], [ix - w / 8, iy + w / 2.4]], '#1e0c1a');
        p.rect(ix - w / 3, iy - 10, (w * 2) / 3, 10, '#1e0c1a');
        p.poly([[ix - w / 2.4, iy - 10], [ix + w / 2.4, iy - 10], [ix, iy - 26]], '#1e0c1a');
        p.rect(ix - 4, iy - 8, 3, 5, '#ffd23f');
        p.rect(ix + 3, iy - 8, 3, 5, '#ffd23f');
      }
      for (let x = 0; x < FW; x++) p.vl(x, Math.round(320 + ridge(x, FW, 5, 12)), FH - 1, '#2a0a24');
    },
    // De Frikandellengevangenis: een diepe grot, druipsteen en verre fakkels.
    gevangenis(p, Q, rng) {
      for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
        const n = ridge(x, FW, 7 + (y >> 5), 1) + Math.sin(y * 0.09 + x * 0.013) * 0.6;
        p.px(x, y, n + Pix.bayer(x, y) * 0.8 > 0.6 ? '#140c18' : n > -0.8 ? '#0e0a12' : '#08060a');
      }
      for (let i = 0; i < 26; i++) {
        const x = rng.int(0, FW - 8), len = rng.int(14, 60), w = rng.int(5, 12);
        p.poly([[x, 0], [x + w, 0], [x + w / 2, len]], '#06040a');
        p.vl(Math.round(x + w / 2), 0, Math.round(len * 0.7), '#1c1420');
      }
      for (let i = 0; i < 10; i++) {
        const x = rng.int(20, FW - 20), y = rng.int(90, 320);
        p.disc(x, y, 14, 'rgba(255,122,58,0.06)');
        p.disc(x, y, 8, 'rgba(255,122,58,0.12)');
        p.rect(x - 1, y, 2, 5, '#3a2418');
        p.rect(x - 1, y - 3, 2, 3, '#ff9a3a');
        p.px(x, y - 4, '#ffe08a');
      }
      for (let x = 0; x < FW; x++) p.vl(x, Math.round(330 + ridge(x, FW, 17, 14)), FH - 1, '#050307');
    },
    // De bunker van Patat Jap: vaten met gloeiend paars vet, buizen en waarschuwingslampen.
    bunker(p, Q, rng) {
      sky(p, ['#050508', Q.sky[0], Q.sky[1], Q.sky[2]], 0, FH, FW);
      for (let i = 0; i < 7; i++) {
        const x = i * 92 + rng.int(0, 20), w = rng.int(46, 70), top = rng.int(140, 220);
        p.rect(x - 1, top - 1, w + 2, FH - top + 1, OUT);
        p.rect(x, top, w, FH - top, '#1a1a24');
        p.rect(x + 4, top + 10, w - 8, 40, '#2a1a3a');
        const lvl = rng.int(10, 34);
        p.rect(x + 4, top + 50 - lvl, w - 8, lvl, '#6a3aa0');
        p.hl(x + 4, x + w - 5, top + 50 - lvl, '#c8a0ff');
        p.disc(x + w / 2, top + 30, w / 2 + 10, 'rgba(176,108,255,0.06)');
        for (let r = top + 60; r < FH; r += 14) p.hl(x, x + w - 1, r, '#12121a');
      }
      for (let k = 0; k < 4; k++) {
        const y = rng.int(40, 130);
        p.rect(0, y, FW, 6, '#14141c');
        p.hl(0, FW - 1, y, '#2c2c36');
        for (let x = rng.int(0, 40); x < FW; x += rng.int(50, 120)) p.rect(x, y - 1, 4, 8, '#2c2c36');
      }
      for (let i = 0; i < 6; i++) {
        const x = rng.int(10, FW - 10), y = rng.int(20, 120);
        p.disc(x, y, 6, 'rgba(255,60,60,0.12)');
        p.disc(x, y, 2, '#ff5a5a');
      }
    }
  };

  // ---------- middenlagen (transparant, silhouetten) ----------
  const MID = {
    mayonaiseslot(p, Q, rng, sil, hi) {
      for (let x = 24; x < MW; x += 192) {
        p.rect(x - 1, 0, 22, MH, OUT);
        p.rect(x, 0, 20, MH, sil);
        p.vl(x + 2, 0, MH - 1, hi);
        for (let y = 0; y < MH; y += 80) { p.rect(x - 3, y, 26, 6, OUT); p.rect(x - 2, y + 1, 24, 4, sil); p.hl(x - 2, x + 21, y + 1, hi); }
        // mayo-banier tussen de zuilen
        const bx = x + 80, by = 40;
        p.hl(bx - 14, bx + 34, by - 2, OUT);
        p.rect(bx - 1, by - 1, 22, 82, OUT);
        p.rect(bx, by, 20, 78, '#4a3a2a');
        p.rect(bx + 2, by, 16, 78, '#6a5434');
        p.poly([[bx, by + 78], [bx + 20, by + 78], [bx + 10, by + 90]], '#6a5434');
        p.disc(bx + 10, by + 24, 5, '#8a7a4a');
        p.vl(bx + 10, by + 30, by + 50, '#8a7a4a');
      }
    },
    frietofjord(p, Q, rng, sil, hi) {
      for (let x = 40; x < MW; x += 128) {
        p.rect(x - 1, 0, 12, MH, OUT);
        p.rect(x, 0, 10, MH, '#2a2418');
        p.vl(x + 2, 0, MH - 1, '#3a3222');
        for (let y = 10; y < MH; y += 40) p.hl(x, x + 9, y, '#1a160e');
      }
      // touwen en netten tussen de palen
      for (let y = 30; y < MH; y += 160) {
        for (let x = 0; x < MW; x++) {
          const k = ((x - 45) % 128 + 128) % 128 / 128;
          const sag = Math.round(Math.sin(k * Math.PI) * 18);
          p.px(x, y + sag, '#3a3222');
          if (x % 6 === 0) p.vl(x, y + sag, y + sag + 10, 'rgba(58,50,34,0.7)');
        }
      }
    },
    tempel(p, Q, rng, sil, hi) {
      for (let x = 30; x < MW; x += 96) {
        p.vl(x, 0, MH - 1, '#2a1420');
        for (let y = 70 + (x % 3) * 40; y < MH; y += 160) {
          p.rect(x - 7, y - 1, 15, 22, OUT);
          p.rect(x - 6, y, 13, 20, '#c83a5a');
          p.rect(x - 4, y + 2, 9, 16, '#ff7a8a');
          p.hl(x - 6, x + 6, y + 6, '#a02a4a');
          p.hl(x - 6, x + 6, y + 13, '#a02a4a');
          p.rect(x - 3, y - 3, 7, 3, '#3a1a20');
          p.rect(x - 3, y + 20, 7, 3, '#3a1a20');
          p.vl(x, y + 23, y + 30, '#ffd23f');
        }
      }
    },
    gevangenis(p, Q, rng, sil, hi) {
      for (let cx = 0; cx < MW; cx += 128) {
        const x0 = cx + 24, w = 72;
        p.rect(x0 - 2, 0, w + 4, MH, 'rgba(6,4,10,0.35)');
        for (let x = x0; x <= x0 + w; x += 8) { p.rect(x - 1, 0, 4, MH, OUT); p.rect(x, 0, 2, MH, '#2c242c'); }
        for (let y = 20; y < MH; y += 100) { p.rect(x0 - 2, y - 1, w + 6, 6, OUT); p.rect(x0 - 1, y, w + 4, 4, '#3a3038'); }
      }
      for (let x = 100; x < MW; x += 128) for (let y = 0; y < MH; y += 6) { p.rect(x, y, 3, 4, '#2c242c'); p.px(x + 1, y + 1, OUT); }
    },
    bunker(p, Q, rng, sil, hi) {
      for (let x = 30; x < MW; x += 112) {
        p.rect(x - 1, 0, 16, MH, OUT);
        p.rect(x, 0, 14, MH, '#24242e');
        p.vl(x + 3, 0, MH - 1, '#34343e');
        for (let y = 30; y < MH; y += 90) { p.rect(x - 3, y, 20, 8, OUT); p.rect(x - 2, y + 1, 18, 6, '#30303a'); }
      }
      for (let y = 60; y < MH; y += 160) {
        p.rect(0, y - 1, MW, 12, OUT);
        p.rect(0, y, MW, 10, '#1c1c26');
        for (let x = 0; x < MW; x += 16) p.line(x, y, x + 8, y + 9, '#2c2c36');
      }
    }
  };

  P.layers = function (id) {
    if (cache[id]) return cache[id];
    const Q = FL.Palettes[id] || FL.Palettes.mayonaiseslot;
    const key = FAR[id] ? id : 'mayonaiseslot';
    const [far, pf] = mk(FW, FH);
    FAR[key](pf, Q, new U.RNG(U.hashString('ver:' + key)));
    // de verre laag een tikje dimmen zodat de kamer ervoor blijft "staan"
    const fg = far.getContext('2d');
    fg.fillStyle = 'rgba(6,4,12,0.1)';
    fg.fillRect(0, 0, FW, FH);
    const [mid, pm] = mk(MW, MH);
    MID[key](pm, Q, new U.RNG(U.hashString('mid:' + key)), Pix.shade(Q.wall[0], -0.35), Q.wallHi);
    cache[id] = { far, mid };
    return cache[id];
  };

  // Tekent de achtergrond achter de kamer (schermcoördinaten, vóór de wereld-translate).
  P.draw = function (g, room, cam) {
    const W = FL.Game.W, H = FL.Game.H;
    g.fillStyle = room.palette.bg;
    g.fillRect(0, 0, W, H);
    if (!room.openings || !room.openings.length) return;
    const L = P.layers(room.paletteId);
    const fx = -(((cam.px * 0.2) % FW) + FW) % FW;
    // verticaal: het midden van het uitzicht hoort bij het midden van de kamer, en schuift traag mee
    const roomMid = (FL.Pix.w ? FL.Pix.w(room.ph) : room.ph / 2) / 2;
    const fy = -Math.round(U.clamp((FH - H) / 2 + (cam.py + H / 2 - roomMid) * 0.12, 0, FH - H));
    for (let x = Math.round(fx); x < W; x += FW) g.drawImage(L.far, x, fy);
    const mx = -(((cam.px * 0.55) % MW) + MW) % MW;
    const my = -(((cam.py * 0.55) % MH) + MH) % MH;
    for (let y = Math.round(my); y < H; y += MH) for (let x = Math.round(mx); x < W; x += MW) g.drawImage(L.mid, x, y);
  };

  // Lichtbundels die schuin door de boogopeningen naar binnen vallen (wereldpixels, additief).
  const SHAFT = { mayonaiseslot: '160,140,255', frietofjord: '170,220,255', tempel: '255,150,200', gevangenis: '255,140,80', bunker: '190,130,255' };
  P.drawShafts = function (g, room, time) {
    if (Pix.flat || !room.openings || !room.openings.length) return;
    const col = SHAFT[room.paletteId] || SHAFT.mayonaiseslot;
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (const o of room.openings) {
      const len = 150, slant = 70, w = o.r * 1.6;
      const x0 = o.cx - w / 2, y0 = o.cy - o.r * 0.3;
      const pulse = 0.85 + 0.15 * Math.sin(time * 0.7 + o.cx * 0.01);
      const gr = g.createLinearGradient(o.cx, y0, o.cx + slant, y0 + len);
      gr.addColorStop(0, `rgba(${col},${0.10 * pulse})`);
      gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x0 + w, y0);
      g.lineTo(x0 + w + slant + 30, y0 + len);
      g.lineTo(x0 + slant - 10, y0 + len);
      g.closePath();
      g.fill();
    }
    g.restore();
  };

  // ---------- sfeerdeeltjes per bioom (schermruimte, met diepte: verre deeltjes schuiven minder mee) ----------
  const AMB = {
    mayonaiseslot: { n: 34, cols: ['#f3e8c0', '#d8c88a', '#fffbe8'], vx: [-3, 3], vy: [-4, 2], size: [1, 1], flick: 1, alpha: 0.55 },
    frietofjord: { n: 60, cols: ['#e8f4ff', '#c8dce6', '#8ad0ff'], vx: [-14, -6], vy: [10, 22], size: [1, 2], flick: 0, alpha: 0.7 },
    tempel: { n: 40, cols: ['#ffd23f', '#ff9ad5', '#ffe8a0'], vx: [-3, 3], vy: [-14, -6], size: [1, 1], flick: 1, alpha: 0.8 },
    gevangenis: { n: 30, cols: ['#ff9a3a', '#ffcf6a', '#6a5a60'], vx: [-4, 4], vy: [-10, -3], size: [1, 1], flick: 1, alpha: 0.75 },
    bunker: { n: 36, cols: ['#c8a0ff', '#b06cff', '#ffffff'], vx: [-5, 5], vy: [-18, -8], size: [1, 1], flick: 1, alpha: 0.8 }
  };
  class Ambient {
    constructor() { this.list = []; this.kind = null; this.lx = null; this.ly = 0; this.t = 0; }
    reset(kind) {
      this.kind = kind;
      this.list.length = 0;
      const A = AMB[kind];
      if (!A) return;
      for (let i = 0; i < A.n; i++) {
        this.list.push({
          x: Math.random() * FL.Game.W, y: Math.random() * FL.Game.H, z: 0.3 + Math.random() * 0.7,
          vx: U.lerp ? U.lerp(A.vx[0], A.vx[1], Math.random()) : A.vx[0] + (A.vx[1] - A.vx[0]) * Math.random(),
          vy: A.vy[0] + (A.vy[1] - A.vy[0]) * Math.random(),
          c: A.cols[i % A.cols.length], s: A.size[0] + Math.round(Math.random() * (A.size[1] - A.size[0])), ph: Math.random() * 6.3
        });
      }
    }
    update(dt, kind, cam) {
      if (kind !== this.kind) { this.reset(kind); this.lx = null; }
      this.t += dt;
      const W = FL.Game.W, H = FL.Game.H;
      const dx = this.lx == null ? 0 : cam.px - this.lx, dy = this.lx == null ? 0 : cam.py - this.ly;
      this.lx = cam.px; this.ly = cam.py;
      // na een kamerwissel springt de camera: dan niet meeschuiven
      const jump = Math.abs(dx) > 60 || Math.abs(dy) > 60;
      for (const m of this.list) {
        m.x += m.vx * m.z * dt + Math.sin(this.t * 0.8 + m.ph) * 4 * dt - (jump ? 0 : dx * m.z);
        m.y += m.vy * m.z * dt - (jump ? 0 : dy * m.z);
        m.x = ((m.x % W) + W) % W;
        m.y = ((m.y % H) + H) % H;
      }
    }
    draw(g) {
      const A = AMB[this.kind];
      if (!A || Pix.flat) return;
      g.save();
      for (const m of this.list) {
        let a = A.alpha * (0.4 + 0.6 * m.z);
        if (A.flick) a *= 0.55 + 0.45 * Math.sin(this.t * 2.6 + m.ph * 3);
        if (a <= 0.03) continue;
        g.globalAlpha = a;
        g.fillStyle = m.c;
        g.fillRect(Math.round(m.x), Math.round(m.y), m.s, m.s);
      }
      g.restore();
    }
  }
  P.Ambient = Ambient;

  FL.Parallax = P;
})(window.FL = window.FL || {});
