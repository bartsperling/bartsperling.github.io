// Frietchinees Legacy — game/chess.js
// Volledige schaakregels voor het paasei vlak voor de eindbaas: zetgeneratie met rokade, en passant en
// promotie (altijd tot dame), schaak, mat, pat, te weinig materiaal en de 50-zettenregel. Plus een
// bewust slechte bot (ongeveer elo 400): meestal een willekeurige zet, slaat graag iets (ook als dat dom
// is) en ziet een mat-in-één maar de helft van de keren.
// Vakjes: sq = rij * 8 + lijn, rij 0 = rij 1 (wit onderaan), lijn 0 = a. Stukken: 'PNBRQK' wit, 'pnbrqk' zwart.
(function (FL) {
  'use strict';

  const N_OFF = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  const K_OFF = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const B_DIR = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const R_DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  // Nederlandse notatie: Koning, Dame, Toren, Loper, Paard; een pion heeft geen letter.
  const NL = { k: 'K', q: 'D', r: 'T', b: 'L', n: 'P', p: '' };
  const NAME = { k: 'koning', q: 'dame', r: 'toren', b: 'loper', n: 'paard', p: 'pion' };

  const colorOf = (pc) => (pc ? (pc === pc.toUpperCase() ? 'w' : 'b') : null);
  const typeOf = (pc) => (pc ? pc.toLowerCase() : null);
  const sqName = (sq) => 'abcdefgh'[sq & 7] + ((sq >> 3) + 1);
  const on = (r, f) => r >= 0 && r < 8 && f >= 0 && f < 8;

  function start() {
    const b = new Array(64).fill(null);
    const back = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
    for (let f = 0; f < 8; f++) {
      b[f] = back[f].toUpperCase();
      b[8 + f] = 'P';
      b[48 + f] = 'p';
      b[56 + f] = back[f];
    }
    return { b, turn: 'w', castle: { K: true, Q: true, k: true, q: true }, ep: -1, half: 0, full: 1 };
  }

  function clone(s) {
    return { b: s.b.slice(), turn: s.turn, castle: Object.assign({}, s.castle), ep: s.ep, half: s.half, full: s.full };
  }

  // Wordt vakje sq aangevallen door kleur `by`?
  function attacked(s, sq, by) {
    const r = sq >> 3, f = sq & 7, b = s.b;
    const own = (pc, t) => pc && colorOf(pc) === by && typeOf(pc) === t;
    // pionnen
    const pr = by === 'w' ? r - 1 : r + 1;
    for (const df of [-1, 1]) if (on(pr, f + df) && own(b[pr * 8 + f + df], 'p')) return true;
    for (const [dr, df] of N_OFF) if (on(r + dr, f + df) && own(b[(r + dr) * 8 + f + df], 'n')) return true;
    for (const [dr, df] of K_OFF) if (on(r + dr, f + df) && own(b[(r + dr) * 8 + f + df], 'k')) return true;
    for (const [dr, df] of B_DIR) {
      for (let k = 1; on(r + dr * k, f + df * k); k++) {
        const pc = b[(r + dr * k) * 8 + f + df * k];
        if (!pc) continue;
        if (colorOf(pc) === by && (typeOf(pc) === 'b' || typeOf(pc) === 'q')) return true;
        break;
      }
    }
    for (const [dr, df] of R_DIR) {
      for (let k = 1; on(r + dr * k, f + df * k); k++) {
        const pc = b[(r + dr * k) * 8 + f + df * k];
        if (!pc) continue;
        if (colorOf(pc) === by && (typeOf(pc) === 'r' || typeOf(pc) === 'q')) return true;
        break;
      }
    }
    return false;
  }

  function kingSq(s, c) {
    const k = c === 'w' ? 'K' : 'k';
    return s.b.indexOf(k);
  }
  function inCheck(s, c) {
    const k = kingSq(s, c);
    return k >= 0 && attacked(s, k, c === 'w' ? 'b' : 'w');
  }

  // Alle zetten zonder te kijken of je eigen koning daarna schaak staat.
  function pseudo(s) {
    const out = [], b = s.b, c = s.turn, them = c === 'w' ? 'b' : 'w';
    const add = (from, to, extra) => {
      const m = Object.assign({ from, to, piece: b[from], cap: b[to] }, extra || {});
      out.push(m);
    };
    for (let sq = 0; sq < 64; sq++) {
      const pc = b[sq];
      if (!pc || colorOf(pc) !== c) continue;
      const r = sq >> 3, f = sq & 7, t = typeOf(pc);
      if (t === 'p') {
        const dir = c === 'w' ? 1 : -1, startR = c === 'w' ? 1 : 6, lastR = c === 'w' ? 7 : 0;
        const one = (r + dir) * 8 + f;
        if (on(r + dir, f) && !b[one]) {
          add(sq, one, r + dir === lastR ? { promo: c === 'w' ? 'Q' : 'q' } : null);
          const two = (r + 2 * dir) * 8 + f;
          if (r === startR && !b[two]) add(sq, two, { double: true });
        }
        for (const df of [-1, 1]) {
          if (!on(r + dir, f + df)) continue;
          const to = (r + dir) * 8 + f + df;
          if (b[to] && colorOf(b[to]) === them) add(sq, to, r + dir === lastR ? { promo: c === 'w' ? 'Q' : 'q' } : null);
          else if (to === s.ep) add(sq, to, { epCap: r * 8 + f + df, cap: b[r * 8 + f + df] });
        }
      } else if (t === 'n' || t === 'k') {
        for (const [dr, df] of t === 'n' ? N_OFF : K_OFF) {
          if (!on(r + dr, f + df)) continue;
          const to = (r + dr) * 8 + f + df;
          if (!b[to] || colorOf(b[to]) === them) add(sq, to);
        }
        if (t === 'k') {
          const home = c === 'w' ? 4 : 60;
          if (sq === home && !attacked(s, home, them)) {
            const K = c === 'w' ? 'K' : 'k', Q = c === 'w' ? 'Q' : 'q';
            if (s.castle[K] && !b[home + 1] && !b[home + 2] && b[home + 3] === (c === 'w' ? 'R' : 'r') &&
                !attacked(s, home + 1, them) && !attacked(s, home + 2, them)) add(sq, home + 2, { castle: 'K' });
            if (s.castle[Q] && !b[home - 1] && !b[home - 2] && !b[home - 3] && b[home - 4] === (c === 'w' ? 'R' : 'r') &&
                !attacked(s, home - 1, them) && !attacked(s, home - 2, them)) add(sq, home - 2, { castle: 'Q' });
          }
        }
      } else {
        const dirs = t === 'b' ? B_DIR : t === 'r' ? R_DIR : B_DIR.concat(R_DIR);
        for (const [dr, df] of dirs) {
          for (let k = 1; on(r + dr * k, f + df * k); k++) {
            const to = (r + dr * k) * 8 + f + df * k;
            if (!b[to]) { add(sq, to); continue; }
            if (colorOf(b[to]) === them) add(sq, to);
            break;
          }
        }
      }
    }
    return out;
  }

  function make(s, m) {
    const n = clone(s), b = n.b, c = s.turn;
    b[m.to] = m.promo || b[m.from];
    b[m.from] = null;
    if (m.epCap != null) b[m.epCap] = null;
    if (m.castle) {
      const home = c === 'w' ? 4 : 60;
      if (m.castle === 'K') { b[home + 1] = b[home + 3]; b[home + 3] = null; }
      else { b[home - 1] = b[home - 4]; b[home - 4] = null; }
    }
    const t = typeOf(m.piece);
    if (t === 'k') {
      if (c === 'w') { n.castle.K = false; n.castle.Q = false; } else { n.castle.k = false; n.castle.q = false; }
    }
    // een toren die vertrekt of geslagen wordt, kost dat rokaderecht
    const rookSq = { 0: 'Q', 7: 'K', 56: 'q', 63: 'k' };
    if (rookSq[m.from] != null) n.castle[rookSq[m.from]] = false;
    if (rookSq[m.to] != null) n.castle[rookSq[m.to]] = false;
    n.ep = m.double ? (m.from + m.to) >> 1 : -1;
    n.half = t === 'p' || m.cap ? 0 : s.half + 1;
    if (c === 'b') n.full++;
    n.turn = c === 'w' ? 'b' : 'w';
    return n;
  }

  function legal(s) {
    return pseudo(s).filter((m) => !inCheck(make(s, m), s.turn));
  }

  function insufficient(s) {
    const rest = s.b.filter((pc) => pc && typeOf(pc) !== 'k');
    if (!rest.length) return true;
    if (rest.length === 1 && (typeOf(rest[0]) === 'b' || typeOf(rest[0]) === 'n')) return true;
    return false;
  }

  // 'mat' | 'pat' | 'remise' | 'schaak' | 'spel'
  function status(s) {
    const moves = legal(s);
    const check = inCheck(s, s.turn);
    if (!moves.length) return check ? 'mat' : 'pat';
    if (insufficient(s) || s.half >= 100) return 'remise';
    return check ? 'schaak' : 'spel';
  }

  function notation(s, m) {
    if (m.castle) return m.castle === 'K' ? 'O-O' : 'O-O-O';
    const t = typeOf(m.piece);
    let txt = NL[t] + sqName(m.from) + (m.cap ? 'x' : '-') + sqName(m.to) + (m.promo ? 'D' : '');
    const after = make(s, m);
    const st = status(after);
    if (st === 'mat') txt += '#';
    else if (st === 'schaak') txt += '+';
    return txt;
  }

  // De bot van het rare mannetje (ongeveer elo 400).
  function botMove(s, rnd) {
    rnd = rnd || Math.random;
    const moves = legal(s);
    if (!moves.length) return null;
    const pick = (list) => list[Math.floor(rnd() * list.length)];
    // mat-in-één ziet hij maar de helft van de keren
    if (rnd() < 0.5) {
      const mates = moves.filter((m) => status(make(s, m)) === 'mat');
      if (mates.length) return pick(mates);
    }
    // slaan vindt hij leuk, of het nou slim is of niet
    const caps = moves.filter((m) => m.cap);
    if (caps.length && rnd() < 0.6) {
      if (rnd() < 0.5) {
        caps.sort((a, b) => VALUE[typeOf(b.cap)] - VALUE[typeOf(a.cap)]);
        return caps[0];
      }
      return pick(caps);
    }
    // af en toe schuift hij gewoon een pionnetje
    if (rnd() < 0.3) {
      const pawns = moves.filter((m) => typeOf(m.piece) === 'p');
      if (pawns.length) return pick(pawns);
    }
    return pick(moves);
  }

  // Perft: aantal knooppunten op diepte d (voor het controleren van de zetgenerator).
  function perft(s, d) {
    if (d === 0) return 1;
    let n = 0;
    for (const m of legal(s)) n += perft(make(s, m), d - 1);
    return n;
  }

  // Een stelling uit FEN (voor tests).
  function fromFEN(fen) {
    const [pos, turn, cas, ep, half, full] = fen.split(' ');
    const b = new Array(64).fill(null);
    pos.split('/').forEach((row, i) => {
      let f = 0;
      for (const ch of row) {
        if (/\d/.test(ch)) f += +ch;
        else { b[(7 - i) * 8 + f] = ch; f++; }
      }
    });
    const epSq = ep && ep !== '-' ? (+ep[1] - 1) * 8 + 'abcdefgh'.indexOf(ep[0]) : -1;
    return {
      b, turn: turn || 'w', ep: epSq, half: +half || 0, full: +full || 1,
      castle: { K: cas.includes('K'), Q: cas.includes('Q'), k: cas.includes('k'), q: cas.includes('q') }
    };
  }

  FL.Chess = { start, clone, legal, make, status, inCheck, notation, botMove, perft, fromFEN, colorOf, typeOf, sqName, VALUE, NAME, NL };
})(typeof window !== 'undefined' ? (window.FL = window.FL || {}) : (globalThis.FL = globalThis.FL || {}));
