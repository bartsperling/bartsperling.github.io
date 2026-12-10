// Frietchinees Legacy — engine/pixel.js
// Pixel-art-motor: een "Painter" die uitsluitend op hele pixels tekent (Bresenham-lijnen,
// pixel-cirkels/ellipsen, scanline-polygonen, ordered dithering), automatische 1px-outlines
// in #111118, sprite-objecten en tekenhulpjes voor de wereld.
//
// Eenheden: de simulatie rekent in wereld-eenheden (spelersnelheid 320, tegel 32);
// het beeld is 480x270 echte pixels. 1 pixel = 2 wereld-eenheden.
(function (FL) {
  'use strict';
  const OUT = '#111118';
  const Pix = { OUT, SCALE: 2 };

  Pix.canvas = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, w | 0);
    c.height = Math.max(1, h | 0);
    c.getContext('2d').imageSmoothingEnabled = false;
    return c;
  };

  // wereld → pixel
  Pix.w = (v) => Math.round(v / 2);

  // ---------- kleur ----------
  function hexToRgb(h) {
    const s = h.replace('#', '');
    const n = parseInt(s.length === 3 ? s.split('').map((c) => c + c).join('') : s, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  }
  Pix.rgb = hexToRgb;
  Pix.mix = (a, b, t) => {
    const A = hexToRgb(a), B = hexToRgb(b);
    return rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
  };
  // amt > 0: lichter, amt < 0: donkerder (met een paarse schaduwtint, zoals klassieke pixel art)
  Pix.shade = (hex, amt) => (amt >= 0 ? Pix.mix(hex, '#fff6e0', amt) : Pix.mix(hex, '#140c1e', -amt));

  const BAYER4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ];
  Pix.bayer = (x, y) => BAYER4[y & 3][x & 3] / 16;

  // ---------- Painter ----------
  class Painter {
    constructor(c) {
      this.c = c;
      this.g = c.getContext('2d');
      this.g.imageSmoothingEnabled = false;
      this.w = c.width;
      this.h = c.height;
    }
    px(x, y, col) {
      this.g.fillStyle = col;
      this.g.fillRect(Math.floor(x), Math.floor(y), 1, 1);
    }
    rect(x, y, w, h, col) {
      if (w <= 0 || h <= 0) return;
      this.g.fillStyle = col;
      this.g.fillRect(Math.floor(x), Math.floor(y), Math.round(w), Math.round(h));
    }
    hl(x0, x1, y, col) { this.rect(Math.min(x0, x1), y, Math.abs(x1 - x0) + 1, 1, col); }
    vl(x, y0, y1, col) { this.rect(x, Math.min(y0, y1), 1, Math.abs(y1 - y0) + 1, col); }
    clear(x, y, w, h) { this.g.clearRect(x, y, w, h); }
    line(x0, y0, x1, y1, col, t) {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      const b = t || 1, o = Math.floor((b - 1) / 2);
      this.g.fillStyle = col;
      for (;;) {
        this.g.fillRect(x0 - o, y0 - o, b, b);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
    }
    // gevulde ellips; (cx,cy) in pixelcoördinaten (mag x.5 zijn)
    ell(cx, cy, rx, ry, col, test) {
      this.g.fillStyle = col;
      const y0 = Math.floor(cy - ry - 1), y1 = Math.ceil(cy + ry + 1);
      for (let y = y0; y <= y1; y++) {
        const dy = (y + 0.5 - cy) / ry;
        if (Math.abs(dy) > 1) continue;
        const half = rx * Math.sqrt(1 - dy * dy);
        const xa = Math.round(cx - half), xb = Math.round(cx + half);
        if (xb <= xa) continue;
        if (test) {
          for (let x = xa; x < xb; x++) if (test(x, y)) this.g.fillRect(x, y, 1, 1);
        } else {
          this.g.fillRect(xa, y, xb - xa, 1);
        }
      }
    }
    disc(cx, cy, r, col, test) { this.ell(cx, cy, r, r, col, test); }
    ring(cx, cy, r, col) {
      this.g.fillStyle = col;
      let x = Math.round(r), y = 0, err = 1 - x;
      const P = (a, b) => this.g.fillRect(Math.round(cx + a), Math.round(cy + b), 1, 1);
      while (x >= y) {
        P(x, y); P(y, x); P(-y, x); P(-x, y); P(-x, -y); P(-y, -x); P(y, -x); P(x, -y);
        y++;
        if (err < 0) err += 2 * y + 1;
        else { x--; err += 2 * (y - x) + 1; }
      }
    }
    // scanline-polygoon (punten in pixelcoördinaten)
    poly(pts, col) {
      let minY = Infinity, maxY = -Infinity;
      for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
      this.g.fillStyle = col;
      for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
        const yc = y + 0.5;
        const xs = [];
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length];
          if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) {
            xs.push(a[0] + ((yc - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
          }
        }
        xs.sort((p, q) => p - q);
        for (let i = 0; i + 1 < xs.length; i += 2) {
          const xa = Math.round(xs[i]), xb = Math.round(xs[i + 1]);
          if (xb > xa) this.g.fillRect(xa, y, xb - xa, 1);
        }
      }
    }
    // ordered dither: vult pixels waar bayer < level (0..1)
    dither(x, y, w, h, col, level) {
      this.g.fillStyle = col;
      for (let j = 0; j < h; j++) {
        for (let i = 0; i < w; i++) {
          if (Pix.bayer(x + i, y + j) < level) this.g.fillRect(x + i, y + j, 1, 1);
        }
      }
    }
    img(src, x, y) { this.g.drawImage(src, Math.round(x), Math.round(y)); }
  }
  Pix.Painter = Painter;

  // ---------- outline + silhouet ----------
  // 1px-outline rond alle niet-transparante pixels (4-buren; diag = ook schuin).
  Pix.outline = (src, color, diag) => {
    const w = src.width, h = src.height;
    const sg = src.getContext('2d');
    const data = sg.getImageData(0, 0, w, h).data;
    const c = Pix.canvas(w, h);
    const g = c.getContext('2d');
    const od = g.createImageData(w, h);
    const o = od.data;
    const [r, gg, b] = hexToRgb(color || OUT);
    const A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : data[(y * w + x) * 4 + 3]);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (data[i + 3] > 0) continue;
        let n = A(x - 1, y) || A(x + 1, y) || A(x, y - 1) || A(x, y + 1);
        if (!n && diag) n = A(x - 1, y - 1) || A(x + 1, y - 1) || A(x - 1, y + 1) || A(x + 1, y + 1);
        if (n) {
          o[i] = r; o[i + 1] = gg; o[i + 2] = b; o[i + 3] = 255;
        }
      }
    }
    g.putImageData(od, 0, 0);
    g.drawImage(src, 0, 0);
    return c;
  };

  Pix.silhouette = (src, color) => {
    const c = Pix.canvas(src.width, src.height);
    const g = c.getContext('2d');
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color;
    g.fillRect(0, 0, c.width, c.height);
    return c;
  };

  // horizontaal spiegelen (voor sprites die niet runtime geflipt worden)
  Pix.flipH = (src) => {
    const c = Pix.canvas(src.width, src.height);
    const g = c.getContext('2d');
    g.translate(src.width, 0);
    g.scale(-1, 1);
    g.drawImage(src, 0, 0);
    return c;
  };

  // ---------- Sprite ----------
  class Spr {
    constructor(img, ox, oy, meta) {
      this.img = img;
      this.ox = ox;
      this.oy = oy;
      this.w = img.width;
      this.h = img.height;
      this._white = null;
      if (meta) Object.assign(this, meta);
    }
    get white() {
      if (!this._white) this._white = Pix.silhouette(this.img, '#ffffff');
      return this._white;
    }
    tinted(color) {
      if (!this._tints) this._tints = {};
      if (!this._tints[color]) this._tints[color] = Pix.silhouette(this.img, color);
      return this._tints[color];
    }
  }
  Pix.Spr = Spr;

  // fn(painter) mag een meta-object teruggeven (bv. handpositie).
  Pix.sprite = (w, h, ox, oy, fn, o) => {
    o = o || {};
    const c = Pix.canvas(w, h);
    const p = new Painter(c);
    const meta = fn(p) || null;
    const img = o.outline === false ? c : Pix.outline(c, o.outlineColor || OUT, o.diag);
    return new Spr(img, ox, oy, meta);
  };

  Pix.fromCanvas = (c, ox, oy, meta, outline) => new Spr(outline ? Pix.outline(c) : c, ox, oy, meta);

  // ---------- tekenen ----------
  const QUANT = Math.PI / 16;
  Pix.flat = false;
  // Teken een sprite op pixelcoördinaten (px,py) = oorsprong van de sprite.
  // o: { flip, rot, alpha, flash, sx, sy, white, tint }  (tint = effen silhouet in die kleur, gecachet)
  Pix.drawP = (g, spr, px, py, o) => {
    if (!spr) return;
    px = Math.round(px);
    py = Math.round(py);
    if (!o || (!o.flip && !o.rot && o.alpha == null && !o.flash && !o.sx && !o.sy && !o.white && !o.tint)) {
      g.drawImage(spr.img, px - spr.ox, py - spr.oy);
      return;
    }
    g.save();
    if (o.alpha != null) g.globalAlpha *= Math.round(o.alpha * 8) / 8;
    g.translate(px, py);
    // STEREO_BLIND: alles plat, dus geen rotaties
    if (o.rot && !Pix.flat) g.rotate(Math.round(o.rot / QUANT) * QUANT);
    if (o.flip || o.sx || o.sy) g.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1);
    g.drawImage(o.tint ? spr.tinted(o.tint) : o.white ? spr.white : spr.img, -spr.ox, -spr.oy);
    if (o.flash) g.drawImage(spr.white, -spr.ox, -spr.oy);
    g.restore();
  };
  // Zelfde, maar met wereld-coördinaten.
  Pix.draw = (g, spr, wx, wy, o) => Pix.drawP(g, spr, Math.round(wx / 2), Math.round(wy / 2), o);

  // Pixel-rechthoek op wereldpositie, maat in pixels.
  Pix.rectW = (g, wx, wy, pw, ph, col) => {
    g.fillStyle = col;
    g.fillRect(Math.round(wx / 2), Math.round(wy / 2), pw, ph);
  };

  // ---------- licht ----------
  // Pixel-licht: concentrische banden (geen zachte gradient) — klassieke pixel-art gloed.
  const lightCache = {};
  Pix.light = (r, color) => {
    const key = r + color;
    if (lightCache[key]) return lightCache[key];
    const s = r * 2 + 2;
    const c = Pix.canvas(s, s);
    const p = new Painter(c);
    const [R, G, B] = hexToRgb(color);
    const bands = [[1, 0.07], [0.78, 0.08], [0.56, 0.09], [0.34, 0.11]];
    for (const [k, a] of bands) {
      p.disc(r + 1, r + 1, r * k, `rgba(${R},${G},${B},${a})`);
    }
    // dither-rand voor een pixel-art-overgang
    const g = p.g;
    g.fillStyle = `rgba(${R},${G},${B},0.06)`;
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const d = Math.hypot(x + 0.5 - (r + 1), y + 0.5 - (r + 1)) / r;
        if (d > 1 && d < 1.18 && Pix.bayer(x, y) < 0.5) g.fillRect(x, y, 1, 1);
      }
    }
    const spr = new Spr(c, r + 1, r + 1);
    lightCache[key] = spr;
    return spr;
  };

  FL.Pix = Pix;
})(window.FL = window.FL || {});
