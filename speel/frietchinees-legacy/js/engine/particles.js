// Frietchinees Legacy — engine/particles.js
// Lichtgewicht particle-systeem: vonken, stof, saus-spetters, frieten, rook, ringen.
(function (FL) {
  'use strict';
  const U = FL.U;
  const OUT = '#111118';

  class Particles {
    constructor() {
      this.list = [];
      this.max = 1500;
    }

    add(o) {
      if (this.list.length >= this.max) this.list.shift();
      const p = Object.assign({
        x: 0, y: 0, vx: 0, vy: 0, life: 0.5, t: 0, size: 3, size2: null, color: '#fff',
        gravity: 0, drag: 0, shape: 'circle', outline: false, rot: 0, vr: 0, alpha: 1,
        fade: true, bounce: 0, collide: false, glow: false
      }, o);
      if (p.size2 == null) p.size2 = p.size;
      this.list.push(p);
      return p;
    }

    burst(x, y, o) {
      const n = o.n || 8;
      const a0 = o.angle ? o.angle[0] : 0, a1 = o.angle ? o.angle[1] : U.TAU;
      const s0 = o.speed ? o.speed[0] : 50, s1 = o.speed ? o.speed[1] : 200;
      for (let i = 0; i < n; i++) {
        const a = U.rand(a0, a1), s = U.rand(s0, s1);
        const p = Object.assign({}, o, {
          x: x + U.rand(-(o.spread || 0), o.spread || 0),
          y: y + U.rand(-(o.spread || 0), o.spread || 0),
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          life: o.life ? (Array.isArray(o.life) ? U.rand(o.life[0], o.life[1]) : o.life) : 0.5,
          size: o.size ? (Array.isArray(o.size) ? U.rand(o.size[0], o.size[1]) : o.size) : 3,
          color: Array.isArray(o.color) ? U.choose(o.color) : o.color,
          rot: U.rand(0, U.TAU),
          vr: o.vr != null ? o.vr : U.rand(-10, 10)
        });
        delete p.n; delete p.angle; delete p.speed; delete p.spread;
        this.add(p);
      }
    }

    // ---------- presets ----------
    dust(x, y, n, dir) {
      this.burst(x, y, {
        n: n || 6, angle: dir ? (dir > 0 ? [Math.PI * 1.05, Math.PI * 1.3] : [-Math.PI * 0.3, -Math.PI * 0.05]) : [Math.PI * 1.05, Math.PI * 1.95],
        speed: [40, 140], life: [0.25, 0.5], size: [3, 6], size2: 0.5, color: ['#d8c9a8', '#bfae8c', '#efe3c8'],
        drag: 4, gravity: -60, shape: 'circle'
      });
    }
    sparks(x, y, n, colors, dirAngle) {
      const a = dirAngle == null ? null : [dirAngle - 0.9, dirAngle + 0.9];
      this.burst(x, y, {
        n: n || 8, angle: a || [0, U.TAU], speed: [180, 480], life: [0.15, 0.35], size: [2, 3.5], size2: 0.5,
        color: colors || ['#fff7c2', '#ffd23f', '#ffffff'], drag: 6, shape: 'spark', glow: true
      });
    }
    splat(x, y, color, n) {
      this.burst(x, y, {
        n: n || 10, speed: [60, 260], life: [0.3, 0.7], size: [2.5, 5], size2: 1, color: color || ['#fbf3d0', '#f0dc8a'],
        gravity: 700, drag: 1, shape: 'circle', outline: true, collide: true, bounce: 0.2
      });
    }
    fries(x, y, n, dir) {
      this.burst(x, y, {
        n: n || 4, angle: dir > 0 ? [-1.2, 0.2] : [Math.PI - 0.2, Math.PI + 1.2], speed: [140, 320],
        life: [0.4, 0.7], size: [2.2, 2.8], color: ['#f6c945', '#ffd86a', '#e8b83a'], gravity: 1100, shape: 'fry', outline: true
      });
    }
    ring(x, y, color, r0, r1, life) {
      this.add({ x, y, size: r0 || 6, size2: r1 || 40, life: life || 0.3, color: color || '#ffffff', shape: 'ring' });
    }
    smoke(x, y, n, color) {
      this.burst(x, y, {
        n: n || 5, angle: [-Math.PI * 0.9, -Math.PI * 0.1], speed: [10, 50], life: [0.6, 1.2], size: [6, 10], size2: 18,
        color: color || ['rgba(80,70,90,0.6)', 'rgba(110,100,120,0.5)'], drag: 1, gravity: -40, shape: 'circle'
      });
    }

    update(dt, room) {
      const L = this.list;
      for (let i = 0; i < L.length; i++) {
        const p = L[i];
        p.t += dt;
        if (p.t >= p.life) continue;
        p.vy += p.gravity * dt;
        if (p.drag) {
          const k = Math.exp(-p.drag * dt);
          p.vx *= k;
          p.vy *= k;
        }
        const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
        if (p.collide && room && room.solidAtPixel(nx, ny)) {
          if (room.solidAtPixel(p.x, ny)) { p.vy *= -p.bounce; p.vx *= 0.7; } else p.y = ny;
          if (room.solidAtPixel(nx, p.y)) p.vx *= -p.bounce; else p.x = nx;
        } else {
          p.x = nx;
          p.y = ny;
        }
        p.rot += p.vr * dt;
      }
      this.list = L.filter((p) => p.t < p.life);
    }

    // Tekenen op het pixelraster: alles snapt naar hele pixels (1 px = 2 wereld-eenheden).
    draw(g) {
      for (const p of this.list) {
        const k = p.t / p.life;
        let a = p.fade ? p.alpha * (1 - k) : p.alpha;
        a = Math.round(a * 4) / 4;
        if (a <= 0) continue;
        const s = Math.max(1, Math.round(U.lerp(p.size, p.size2, k) / 2));
        const X = Math.round(p.x / 2), Y = Math.round(p.y / 2);
        g.globalAlpha = a;
        if (p.glow) g.globalCompositeOperation = 'lighter';
        const o = Math.floor(s / 2);
        switch (p.shape) {
          case 'spark': {
            const len = Math.min(7, Math.max(1, Math.round(Math.hypot(p.vx, p.vy) * 0.018)));
            const d = Math.hypot(p.vx, p.vy) || 1;
            const ux = -p.vx / d, uy = -p.vy / d;
            g.fillStyle = p.color;
            for (let i = 0; i < len; i++) g.fillRect(Math.round(X + ux * i), Math.round(Y + uy * i), s > 1 ? 2 : 1, s > 1 ? 2 : 1);
            break;
          }
          case 'ring': {
            const r = Math.max(1, Math.round(U.lerp(p.size, p.size2, k) / 2));
            g.fillStyle = p.color;
            const n = Math.max(8, Math.round(r * 6.3));
            for (let i = 0; i < n; i++) {
              const ang = (i / n) * U.TAU;
              g.fillRect(Math.round(X + Math.cos(ang) * r), Math.round(Y + Math.sin(ang) * r), 1, 1);
            }
            break;
          }
          case 'fry': {
            const q = ((Math.round(p.rot / (Math.PI / 4)) % 4) + 4) % 4;
            const dx = [1, 1, 0, -1][q], dy = [0, 1, 1, 1][q];
            if (p.outline) {
              g.fillStyle = OUT;
              for (let i = -2; i <= 2; i++) g.fillRect(X + dx * i - 1, Y + dy * i - 1, 3, 3);
            }
            g.fillStyle = p.color;
            for (let i = -2; i <= 2; i++) g.fillRect(X + dx * i, Y + dy * i, 1, 1);
            break;
          }
          case 'text':
            FL.Draw.text(g, p.text, X, Y, { color: p.color, align: 'center', baseline: 'middle', raw: true });
            break;
          default: {
            if (p.outline) {
              g.fillStyle = OUT;
              g.fillRect(X - o - 1, Y - o, s + 2, s);
              g.fillRect(X - o, Y - o - 1, s, s + 2);
            }
            g.fillStyle = p.color;
            if (s >= 3 && p.shape !== 'square') {
              g.fillRect(X - o + 1, Y - o, s - 2, s);
              g.fillRect(X - o, Y - o + 1, s, s - 2);
            } else {
              g.fillRect(X - o, Y - o, s, s);
            }
          }
        }
        g.globalCompositeOperation = 'source-over';
      }
      g.globalAlpha = 1;
    }
  }

  FL.Particles = Particles;
})(window.FL = window.FL || {});
