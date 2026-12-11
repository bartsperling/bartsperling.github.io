// Frietchinees Legacy — engine/camera.js
// Volgt de speler met look-ahead, klemt binnen de kamer en doet screen-shake.
(function (FL) {
  'use strict';
  const U = FL.U;

  class Camera {
    constructor(w, h) {
      this.w = w;
      this.h = h;
      this.x = 0;
      this.y = 0;
      this.ox = 0;
      this.oy = 0;
      this.look = 0;
      this.shakeT = 0;
      this.shakeD = 0.0001;
      this.shakeI = 0;
    }

    targetFor(t, room) {
      let tx = t.cx - this.w / 2 + this.look;
      let ty = t.cy - this.h / 2 - 30;
      tx = room.pw <= this.w ? (room.pw - this.w) / 2 : U.clamp(tx, 0, room.pw - this.w);
      ty = room.ph <= this.h ? (room.ph - this.h) / 2 : U.clamp(ty, 0, room.ph - this.h);
      return [tx, ty];
    }

    snap(t, room) {
      this.look = (t.facing || 1) * 60;
      const [tx, ty] = this.targetFor(t, room);
      this.x = tx;
      this.y = ty;
    }

    follow(t, room, dt) {
      this.look = U.approach(this.look, (t.facing || 1) * 70, 260 * dt);
      const [tx, ty] = this.targetFor(t, room);
      this.x = U.damp(this.x, tx, 9, dt);
      this.y = U.damp(this.y, ty, 7, dt);
      this.updateShake(dt);
    }

    shake(intensity, duration) {
      // controller trilt mee bij de echte klappen (los van de schermschud-instelling)
      if (intensity >= 3 && FL.Input && intensity >= this.shakeI * (this.shakeT / this.shakeD)) FL.Input.rumble(intensity / 12, duration);
      if (FL.Settings && FL.Settings.shake === false) return;
      if (intensity >= this.shakeI * (this.shakeT / this.shakeD)) {
        this.shakeI = intensity;
        this.shakeD = duration;
        this.shakeT = duration;
      }
    }

    updateShake(dt) {
      if (this.shakeT > 0) {
        this.shakeT = Math.max(0, this.shakeT - dt);
        const k = this.shakeT / this.shakeD;
        this.ox = (Math.random() * 2 - 1) * this.shakeI * k;
        this.oy = (Math.random() * 2 - 1) * this.shakeI * k;
      } else {
        this.ox = 0;
        this.oy = 0;
      }
    }

    get viewX() { return Math.round(this.x + this.ox); }
    get viewY() { return Math.round(this.y + this.oy); }
    // camerapositie op het pixelraster (1 px = 2 wereld-eenheden)
    get px() { return Math.round((this.x + this.ox) / 2); }
    get py() { return Math.round((this.y + this.oy) / 2); }

    contains(e, margin) {
      const m = margin || 0;
      return e.x + e.w > this.x - m && e.x < this.x + this.w + m && e.y + e.h > this.y - m && e.y < this.y + this.h + m;
    }
  }

  FL.Camera = Camera;
})(window.FL = window.FL || {});
