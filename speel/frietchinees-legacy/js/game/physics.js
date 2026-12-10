// Frietchinees Legacy — game/physics.js
// Eigen AABB-vs-tilemap collision: per as bewegen, solid tegels en eenrichtingsplatforms
// (alleen van boven, en niet tijdens "drop-through").
(function (FL) {
  'use strict';
  const TILE = FL.TILE;

  function moveX(b, dx, room) {
    const T = room.T;
    b.x += dx;
    const top = Math.floor(b.y / T), bot = Math.floor((b.y + b.h - 0.01) / T);
    if (dx > 0) {
      const tx = Math.floor((b.x + b.w - 0.01) / T);
      for (let ty = top; ty <= bot; ty++) {
        if (room.get(tx, ty) === TILE.SOLID) {
          b.x = tx * T - b.w;
          b.vx = 0;
          b.hitWall = 1;
          return;
        }
      }
    } else if (dx < 0) {
      const tx = Math.floor(b.x / T);
      for (let ty = top; ty <= bot; ty++) {
        if (room.get(tx, ty) === TILE.SOLID) {
          b.x = (tx + 1) * T;
          b.vx = 0;
          b.hitWall = -1;
          return;
        }
      }
    }
  }

  function moveY(b, dy, room, drop) {
    const T = room.T;
    const prevBottom = b.y + b.h;
    b.y += dy;
    const l = Math.floor(b.x / T), r = Math.floor((b.x + b.w - 0.01) / T);
    if (dy > 0) {
      const ty = Math.floor((b.y + b.h - 0.01) / T);
      let landed = false, anySolid = false;
      for (let tx = l; tx <= r; tx++) {
        const t = room.get(tx, ty);
        if (t === TILE.SOLID) { landed = true; anySolid = true; }
        else if (t === TILE.ONEWAY && !drop && prevBottom <= ty * T + 0.5) landed = true;
      }
      if (landed) {
        b.y = ty * T - b.h;
        b.vy = 0;
        b.onGround = true;
        b.onOneWay = !anySolid;
      }
    } else if (dy < 0) {
      const ty = Math.floor(b.y / T);
      for (let tx = l; tx <= r; tx++) {
        if (room.get(tx, ty) === TILE.SOLID) {
          b.y = (ty + 1) * T;
          b.vy = 0;
          b.hitCeil = true;
          return;
        }
      }
    }
  }

  // Grondcontrole zonder beweging (staan op een platform terwijl vy == 0).
  function probeGround(b, room, drop) {
    const T = room.T;
    const by = b.y + b.h + 0.5;
    const ty = Math.floor(by / T);
    if (Math.abs(ty * T - (b.y + b.h)) > 0.6) return;
    const l = Math.floor(b.x / T), r = Math.floor((b.x + b.w - 0.01) / T);
    let landed = false, anySolid = false;
    for (let tx = l; tx <= r; tx++) {
      const t = room.get(tx, ty);
      if (t === TILE.SOLID) { landed = true; anySolid = true; }
      else if (t === TILE.ONEWAY && !drop) landed = true;
    }
    if (landed) {
      b.onGround = true;
      b.onOneWay = !anySolid;
    }
  }

  const Physics = {
    move(b, dt, room, o) {
      o = o || {};
      b.hitWall = 0;
      b.hitCeil = false;
      b.onGround = false;
      b.onOneWay = false;
      const maxStep = room.T / 2 - 1;
      const dx = b.vx * dt;
      const nx = Math.max(1, Math.ceil(Math.abs(dx) / maxStep));
      for (let i = 0; i < nx; i++) {
        moveX(b, dx / nx, room);
        if (b.hitWall) break;
      }
      const dy = b.vy * dt;
      const ny = Math.max(1, Math.ceil(Math.abs(dy) / maxStep));
      for (let i = 0; i < ny; i++) {
        moveY(b, dy / ny, room, !!o.drop);
        if (b.onGround || b.hitCeil) break;
      }
      if (!b.onGround && b.vy >= 0) probeGround(b, room, !!o.drop);
    }
  };

  FL.Physics = Physics;
})(window.FL = window.FL || {});
