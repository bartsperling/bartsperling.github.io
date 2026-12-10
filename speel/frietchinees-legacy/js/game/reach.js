// Frietchinees Legacy — game/reach.js
// Bereikbaarheidsanalyse op tegelniveau met een voorzichtig springmodel (max. 3 tegels omhoog,
// ~3 tegels opzij op de top, sturen tijdens het vallen; geen dubbele sprong of dash). Gebruikt door de
// CastleGenerator (geheime dwergtunnels mogen geen route afsnijden) en door tools/validate-castle.js.
(function (FL) {
  'use strict';
  const TILE = FL.TILE;
  const CW = FL.CELL_W, CH = FL.CELL_H;

  const RISE = 3, RISE_B = 4, DRIFT = 3;   // sprong -680: ~123 eenheden = 3,8 tegels, dus 3 rijen omhoog

  // opts.noJump: alleen lopen, vallen en door planken zakken (voor de uitdagingskist NO_JUMP)
  function analyze(room, opts) {
    const noJump = !!(opts && opts.noJump);
    const w = room.w, h = room.h;
    const get = (x, y) => room.get(x, y);
    const pass = (x, y) => { const t = get(x, y); return t !== TILE.SOLID && t !== TILE.SPIKE; };
    const body = (x, y) => pass(x, y) && pass(x, y - 1);
    const ground = (x, y) => { const b = get(x, y + 1); return b === TILE.SOLID || b === TILE.ONEWAY; };
    const memo = new Map();

    // Valt vanaf (x,y) (gememoïseerd): landingsplekken en uitgangen als array van sleutels.
    function fallSet(x, y) {
      const k = x + ',' + y;
      let r = memo.get(k);
      if (r) return r;
      r = new Set();
      memo.set(k, r);
      if (x < 0) r.add('L' + Math.floor(y / CH));
      else if (x >= w) r.add('R' + Math.floor(y / CH));
      else if (y >= h) r.add('B' + Math.floor(x / CW));
      else if (ground(x, y)) r.add(k);
      else {
        for (const d of [0, -1, 1]) {
          if (body(x + d, y + 1) && (d === 0 || body(x + d, y))) for (const v of fallSet(x + d, y + 1)) r.add(v);
        }
      }
      return r;
    }
    const addAll = (out, set) => { for (const v of set) out.add(v); };

    function jump(x, y, rise, out) {
      for (let dy = 1; dy <= rise; dy++) {
        const top = y - dy - 1;
        if (!pass(x, top)) break;
        if (top <= -1) { out.add('T' + Math.floor(x / CW)); break; }
        const ay = y - dy;
        addAll(out, fallSet(x, ay));
        for (const dir of [-1, 1]) {
          for (let d = 1; d <= DRIFT; d++) {
            const nx = x + dir * d;
            if (!body(nx, ay)) break;
            addAll(out, fallSet(nx, ay));
          }
        }
      }
    }

    const succ = new Map();
    function successors(k) {
      let out = succ.get(k);
      if (out) return out;
      out = new Set();
      const [x, y] = k.split(',').map(Number);
      for (const d of [-1, 1]) {
        const nx = x + d;
        if (!body(nx, y)) continue;
        if (nx < 0) { out.add('L' + Math.floor(y / CH)); continue; }
        if (nx >= w) { out.add('R' + Math.floor(y / CH)); continue; }
        addAll(out, fallSet(nx, y));
      }
      if (get(x, y + 1) === TILE.ONEWAY && body(x, y + 1)) addAll(out, fallSet(x, y + 1));
      if (!noJump) jump(x, y, RISE, out);
      succ.set(k, out);
      return out;
    }

    function reach(entry) {
      const start = new Set();
      if (entry.kind === 'stand') {
        if (body(entry.x, entry.y) && ground(entry.x, entry.y)) start.add(entry.x + ',' + entry.y);
        else addAll(start, fallSet(entry.x, entry.y));
      } else if (entry.kind === 'fall') addAll(start, fallSet(entry.x, entry.y));
      else if (!noJump) jump(entry.x, entry.y, RISE_B, start);
      const stands = new Set(), exits = new Set();
      const queue = [];
      const visit = (v) => {
        if (v.indexOf(',') < 0) { exits.add(v); return; }
        if (!stands.has(v)) { stands.add(v); queue.push(v); }
      };
      for (const v of start) visit(v);
      while (queue.length) for (const v of successors(queue.pop())) visit(v);
      return { stands, exits };
    }

    function entryFor(slot) {
      const side = slot[0], idx = +slot.slice(1);
      if (side === 'L') return { kind: 'stand', x: 0, y: idx * CH + 14 };
      if (side === 'R') return { kind: 'stand', x: w - 1, y: idx * CH + 14 };
      if (side === 'T') return { kind: 'fall', x: idx * CW + 14, y: 1 };
      return { kind: 'rise', x: idx * CW + 14, y: h - 1 };
    }
    return { reach, entryFor, body, ground };
  }

  // Kan je vanaf elke deur bij elke andere deur komen? (+ optioneel: staat (x,y) op een bereikbare plek)
  function doorsConnected(room, mustStand) {
    const A = analyze(room);
    const res = {};
    const stands = new Set();
    for (const d of room.doors) {
      const r = A.reach(A.entryFor(d.side + d.idx));
      res[d.side + d.idx] = r;
      for (const k of r.stands) stands.add(k);
    }
    for (const a in res) for (const b in res) if (!res[a].exits.has(b)) return false;
    if (mustStand && !stands.has(mustStand[0] + ',' + mustStand[1])) return false;
    return true;
  }

  FL.Reach = { analyze, doorsConnected, RISE, RISE_B, DRIFT };
})(window.FL = window.FL || {});
