// Frietchinees Legacy — game/schaak.js
// Paasei vlak voor de eindbaas: bij de Bunkerpoort duikt er een raar mannetje op dat vraagt of je Nick bent.
// Zeg je "ja", dan roept hij "DAN GAAN WE NU SCHAKEN!!" en moet je eerst een potje van hem winnen
// voordat je door mag (zijn bot speelt rond elo 400). Verlies of remise = nog een potje.
// Encounter is een paneel (update/draw op de UI-laag) dat in CASTLE_RUN draait en ook los in de
// testmodus vanaf het titelscherm (SCHAAK_TEST). Besturing: pijltjes + Enter, of klikken met de muis.
(function (FL) {
  'use strict';
  const U = FL.U;
  const D = FL.Draw;
  const I = FL.Input;
  const Pix = FL.Pix;
  const S = FL.Sprites;
  const C = FL.Chess;
  const OUT = Pix.OUT;

  // ======================= Sprites =======================
  const WHITE = { fill: '#f6f0dc', shade: '#c9bc98', hi: '#ffffff' };
  const BLACK = { fill: '#4a3e5a', shade: '#2e2638', hi: '#7a6a94' };
  // Symmetrische rij rond het midden (x = 9) van een 19 px breed stuk.
  const row = (p, y, hw, col) => p.hl(9 - hw, 9 + hw, y, col);
  const PIECE = {
    p(p, c) {
      p.disc(9, 7, 3, c.fill);
      p.px(8, 6, c.hi);
      row(p, 11, 2, c.fill);
      for (let y = 12; y <= 16; y++) row(p, y, 2 + ((y - 12) >> 1), c.fill);
      row(p, 17, 5, c.shade); row(p, 18, 6, c.fill); row(p, 19, 6, c.shade);
    },
    r(p, c) {
      for (const x of [4, 8, 12]) p.rect(x, 3, 3, 3, c.fill);
      p.rect(4, 6, 11, 2, c.fill);
      p.rect(6, 8, 7, 8, c.fill);
      p.vl(7, 8, 15, c.hi);
      p.rect(6, 11, 7, 1, c.shade);
      row(p, 16, 5, c.shade); row(p, 17, 6, c.fill); row(p, 18, 6, c.fill); row(p, 19, 6, c.shade);
    },
    n(p, c) {
      // paardenhoofd naar links
      p.poly([[12, 3], [14, 6], [14, 16], [5, 16], [7, 11], [4, 11], [3, 8], [7, 4]], c.fill);
      p.px(7, 7, OUT);
      p.vl(13, 5, 14, c.shade);
      p.px(4, 9, c.shade);
      p.hl(10, 13, 4, c.hi);
      row(p, 17, 6, c.fill); row(p, 18, 6, c.fill); row(p, 19, 6, c.shade);
    },
    b(p, c) {
      p.disc(9, 2, 1, c.fill);
      p.ell(9, 8, 3, 5, c.fill);
      p.line(10, 5, 8, 8, c.shade);
      p.px(8, 6, c.hi);
      row(p, 13, 2, c.fill); row(p, 14, 3, c.shade); row(p, 15, 2, c.fill);
      row(p, 16, 3, c.fill);
      row(p, 17, 5, c.shade); row(p, 18, 6, c.fill); row(p, 19, 6, c.shade);
    },
    q(p, c) {
      // spitse kroon met bolletjes op de punten
      for (const [x, top] of [[3, 3], [6, 2], [9, 1], [12, 2], [15, 3]]) {
        p.vl(x, top + 1, 8, c.fill);
        p.px(x, top, c.hi);
      }
      p.poly([[3, 6], [15, 6], [12, 11], [6, 11]], c.fill);
      row(p, 8, 4, c.shade);
      row(p, 11, 3, c.shade);
      for (let y = 12; y <= 15; y++) row(p, y, 2, c.fill);
      row(p, 16, 4, c.fill);
      row(p, 17, 5, c.shade); row(p, 18, 6, c.fill); row(p, 19, 6, c.shade);
    },
    k(p, c) {
      p.vl(9, 0, 4, c.fill); p.hl(7, 11, 2, c.fill);
      p.ell(9, 8, 5, 3, c.fill);
      row(p, 7, 3, c.hi);
      row(p, 11, 4, c.shade);
      for (let y = 12; y <= 15; y++) row(p, y, 3, c.fill);
      row(p, 16, 4, c.fill);
      row(p, 17, 5, c.shade); row(p, 18, 6, c.fill); row(p, 19, 6, c.shade);
    }
  };
  for (const t of Object.keys(PIECE)) {
    S.BUILDERS['schaak_w' + t] = () => Pix.sprite(19, 21, 9, 20, (p) => PIECE[t](p, WHITE));
    S.BUILDERS['schaak_b' + t] = () => Pix.sprite(19, 21, 9, 20, (p) => PIECE[t](p, BLACK));
  }
  const pieceSpr = (pc) => S.get('schaak_' + C.colorOf(pc) + C.typeOf(pc));

  // Het rare mannetje: te groot hoofd, plukjes grijs haar opzij, enorme ronde bril, een geruit
  // schaakbord-truitje, te korte broek, witte sokken in sandalen. k = 0/1 mond dicht/open.
  function mannetje(k) {
    return Pix.sprite(26, 36, 13, 35, (p) => {
      // benen, sokken, sandalen
      p.rect(9, 26, 3, 4, '#6a5a3a'); p.rect(14, 26, 3, 4, '#6a5a3a');
      p.rect(9, 30, 3, 3, '#f3efe2'); p.rect(14, 30, 3, 3, '#f3efe2');
      p.rect(8, 33, 5, 2, '#8a5a30'); p.rect(13, 33, 5, 2, '#8a5a30');
      // schaakbord-truitje
      p.rect(7, 17, 12, 10, '#f3efe2');
      for (let y = 17; y < 27; y += 2) for (let x = 7; x < 19; x += 2) if (((x + y) >> 1) % 2) p.rect(x, y, 2, 2, '#2a2433');
      // armpjes met grote handen
      p.rect(5, 18, 2, 7, '#f3efe2'); p.rect(19, 18, 2, 7, '#f3efe2');
      p.disc(5, 25, 1, '#f1c08e'); p.disc(20, 25, 1, '#f1c08e');
      // groot hoofd
      p.ell(13, 10, 7, 7, '#f1c08e');
      p.ell(13, 13, 6, 4, '#d9a070', (x, y) => y > 14);
      // haarplukken opzij, kale kruin
      p.rect(4, 6, 3, 3, '#c8c4d0'); p.rect(3, 7, 2, 2, '#e8e4f0');
      p.rect(19, 6, 3, 3, '#c8c4d0'); p.rect(21, 7, 2, 2, '#e8e4f0');
      p.px(12, 2, '#c8c4d0'); p.px(13, 1, '#c8c4d0'); p.px(14, 2, '#c8c4d0');
      // enorme ronde bril
      p.ring(10, 10, 3, OUT); p.ring(16, 10, 3, OUT);
      p.disc(10, 10, 2, '#dff0ff'); p.disc(16, 10, 2, '#dff0ff');
      p.px(10, 10, OUT); p.px(16, 10, OUT);
      p.px(9, 9, '#ffffff'); p.px(15, 9, '#ffffff');
      p.hl(12, 14, 9, OUT);
      // neus en mond
      p.rect(12, 12, 2, 2, '#e09070');
      if (k) { p.rect(11, 15, 4, 2, '#7a2020'); p.hl(12, 13, 15, '#ffffff'); }
      else p.hl(11, 14, 15, '#7a2020');
    });
  }
  S.BUILDERS.raarMannetje0 = () => mannetje(0);
  S.BUILDERS.raarMannetje1 = () => mannetje(1);

  // ======================= Teksten =======================
  const BOT_THINK = ['Hmmm...', 'Even denken...', 'Paardje... nee, toch niet.', 'Ik weet het! Of niet.', 'Wacht, wacht, wacht...', 'Dit had ik voorzien.', 'Schaken is net frituren. Timing!'];
  const BOT_CAPTURE = ['HAP!', 'Hebbes!', 'Die is van mij!', 'Lekker!', 'Hoppa!'];
  const BOT_LOSES = ['Au! Mijn ', 'NEE! Niet mijn ', 'Hé! Dat was mijn ', 'Oei, mijn '];
  const BOT_CHECKED = ['Oei oei oei...', 'Schaak? Dat mag toch niet!', 'Help, mijn koning!'];
  const BOT_GIVES = ['SCHAAK! Hihihi.', 'Schaak, Nick!', 'Pas op je koning!'];

  // ======================= Het paneel =======================
  const SQ = 26, BX = 150, BY = 24;

  class Encounter {
    // o: { test, onDone(result) }  result: 'gewonnen' | 'nee'
    constructor(host, o) {
      this.host = host;
      this.o = o || {};
      this.t = 0;
      this.phase = 'appear';
      this.phaseT = 0;
      this.say(null);
      this.games = 0;
      this.menu = null;
      FL.Audio.sfx('ghostPop');
    }

    // ---------- tekstballon ----------
    say(text, hold) {
      this.bubble = text;
      this.bubbleChars = 0;
      this.bubbleHold = hold || 0;
      this.talkT = 0;
    }
    get bubbleDone() { return !this.bubble || this.bubbleChars >= this.bubble.length; }

    setPhase(ph) {
      this.phase = ph;
      this.phaseT = 0;
      this.menu = null;
      if (ph === 'ask') {
        this.say('Psst! Hé! Jij daar! Ben jij Nick?');
      } else if (ph === 'angry') {
        // je hebt hem een mep gegeven in plaats van te praten
        this.say((FL.Extras && FL.Extras.NICK_BOOS) || 'JIJ BENT NICK HE?!');
        FL.Audio.sfx('shout');
        if (this.host.shake) this.host.shake(8, 0.7);
      } else if (ph === 'reward') {
        this.say('Zeg het maar, Nick. Wat wil je hebben?');
      } else if (ph === 'shout') {
        this.say('DAN GAAN WE NU SCHAKEN!!');
        FL.Audio.sfx('shout');
        if (this.host.shake) this.host.shake(6, 0.5);
      } else if (ph === 'nee') {
        this.say('Oh. Jammer. Dan ga ik Nick wel ergens anders zoeken. Succes daarbinnen!');
      } else if (ph === 'chess') {
        this.newGame();
      } else if (ph === 'won') {
        FL.Audio.sfx('fairyOpen');
        this.say(this.o.reward
          ? 'NEE!! Schaakmat?! ...Goed gespeeld, Nick. Een afspraak is een afspraak: je mag een beloning kiezen.'
          : 'NEE!! Schaakmat?! ...Goed gespeeld, Nick. Een afspraak is een afspraak. Pas op voor Patat Jap!');
      } else if (ph === 'lost') {
        FL.Audio.sfx('fairyFail');
        this.say(this.result === 'mat' ? 'HAHA! Schaakmat! Nick verliest! NOG EEN POTJE!!' : 'Gelijkspel telt niet, Nick! NOG EEN POTJE!!');
      } else if (ph === 'leave') {
        FL.Audio.sfx('ghostPop');
      }
    }

    // ---------- schaakpartij ----------
    newGame() {
      this.games++;
      this.board = C.start();
      this.moves = [];
      this.legal = C.legal(this.board);
      this.cursor = 12;
      this.sel = -1;
      this.last = null;
      this.botT = 0;
      this.anim = null;
      this.capW = [];
      this.capB = [];
      this.result = null;
      this.endT = 0;
      this.confirm = null;
      this.say(this.games === 1 ? 'Jij bent wit, Nick. Jij begint. Ik ben heel goed hoor!' : 'Revanche! Nu let ik écht op.');
    }
    targetsOf(sq) { return this.legal.filter((m) => m.from === sq); }
    play(m) {
      const before = this.board;
      const txt = C.notation(before, m);
      this.board = C.make(before, m);
      this.moves.push(txt);
      this.last = m;
      this.anim = { m, t: 0 };
      if (m.cap) (before.turn === 'w' ? this.capW : this.capB).push(m.cap);
      FL.Audio.sfx(m.cap ? 'hit' : 'schaakZet');
      this.legal = C.legal(this.board);
      const st = C.status(this.board);
      if (st === 'mat' || st === 'pat' || st === 'remise') {
        this.result = st;
        this.winner = st === 'mat' ? before.turn : null;
        this.endT = 0;
        if (st === 'mat') FL.Audio.sfx(this.winner === 'w' ? 'fairyUnlock' : 'boom');
        return;
      }
      // commentaar van het mannetje
      if (before.turn === 'w') {
        if (st === 'schaak') this.say(U.choose(BOT_CHECKED));
        else if (m.cap) this.say(U.choose(BOT_LOSES) + C.NAME[C.typeOf(m.cap)] + '!');
        this.botT = U.rand(0.7, 1.3);
        if (!m.cap && st !== 'schaak' && Math.random() < 0.45) this.say(U.choose(BOT_THINK));
      } else {
        if (st === 'schaak') this.say(U.choose(BOT_GIVES));
        else if (m.cap) this.say(U.choose(BOT_CAPTURE));
      }
    }
    squareAt(x, y) {
      const f = Math.floor((x - BX) / SQ), r = 7 - Math.floor((y - BY) / SQ);
      if (f < 0 || f > 7 || r < 0 || r > 7) return -1;
      return r * 8 + f;
    }
    choose(sq) {
      const pc = this.board.b[sq];
      if (this.sel >= 0) {
        const m = this.targetsOf(this.sel).find((mv) => mv.to === sq);
        if (m) {
          this.sel = -1;
          this.play(m);
          return;
        }
      }
      if (pc && C.colorOf(pc) === 'w' && this.targetsOf(sq).length) {
        this.sel = sq;
        FL.Audio.sfx('menuSelect');
      } else if (pc && C.colorOf(pc) === 'w') {
        FL.Audio.sfx('nomana');
        this.say('Die kan nergens heen, Nick.');
      } else {
        this.sel = -1;
        FL.Audio.sfx('menuBack');
      }
    }
    openConfirm() {
      const items = [
        { label: 'Verder spelen', action: () => { this.confirm = null; } },
        { label: 'Opgeven (nieuw potje)', action: () => { this.confirm = null; this.result = 'opgegeven'; this.winner = 'b'; this.setPhase('lost'); } }
      ];
      if (this.o.test) items.push({ label: 'Terug naar het titelscherm', action: () => this.finish('test') });
      else items.push({ label: 'Weglopen (later terugkomen)', action: () => { FL.Audio.sfx('ghostPop'); this.finish('weg'); } });
      this.confirm = new FL.UI.Menu(items, { onBack: () => { this.confirm = null; } });
    }
    updateChess(dt) {
      if (this.anim) {
        this.anim.t += dt / 0.16;
        if (this.anim.t >= 1) this.anim = null;
      }
      if (this.result) {
        this.endT += dt;
        if (this.endT > 1.4) this.setPhase(this.winner === 'w' ? 'won' : 'lost');
        return;
      }
      if (this.confirm) {
        this.confirm.update(dt);
        return;
      }
      if (this.board.turn === 'b') {
        this.botT -= dt;
        if (this.botT <= 0 && !this.anim) {
          const m = C.botMove(this.board);
          if (m) this.play(m);
        }
        return;
      }
      // speler: pijltjes en Enter, of de muis
      const f = this.cursor & 7, r = this.cursor >> 3;
      const mv = (df, dr) => { this.cursor = U.clamp(r + dr, 0, 7) * 8 + U.clamp(f + df, 0, 7); FL.Audio.sfx('menuMove'); };
      if (I.pressed('left')) mv(-1, 0);
      if (I.pressed('right')) mv(1, 0);
      if (I.pressed('up')) mv(0, 1);
      if (I.pressed('down')) mv(0, -1);
      if (I.pressed('confirm') || I.pressed('attack')) this.choose(this.cursor);
      const ms = FL.Game.mouse;
      if (ms && ms.moved) {
        const sq = this.squareAt(ms.x, ms.y);
        if (sq >= 0) this.cursor = sq;
        ms.moved = false;
      }
      const click = FL.Game.consumeClickAt && FL.Game.consumeClickAt();
      if (click) {
        const sq = this.squareAt(click.x, click.y);
        if (sq >= 0) { this.cursor = sq; this.choose(sq); }
      }
      if (I.pressed('back') || I.pressed('pause')) {
        if (this.sel >= 0) { this.sel = -1; FL.Audio.sfx('menuBack'); }
        else this.openConfirm();
      }
    }

    finish(result) {
      this.host.closePanel();
      if (this.o.onDone) this.o.onDone(result);
    }

    // ---------- update ----------
    update(dt) {
      this.t += dt;
      this.phaseT += dt;
      if (this.bubble && this.bubbleChars < this.bubble.length) {
        const before = Math.floor(this.bubbleChars);
        this.bubbleChars = Math.min(this.bubble.length, this.bubbleChars + dt * (this.phase === 'shout' ? 30 : 45));
        if (Math.floor(this.bubbleChars) > before) {
          this.talkT -= dt;
          if (this.talkT <= 0) { FL.Audio.sfx('mannetje'); this.talkT = 0.06; }
        }
      }
      const next = I.pressed('confirm') || I.pressed('attack') || (FL.Game.consumeClickAt && this.phase !== 'chess' && this.phase !== 'ask' && FL.Game.consumeClickAt());
      switch (this.phase) {
        case 'appear':
          if (this.phaseT > 0.9) this.setPhase(this.o.angry ? 'angry' : 'ask');
          break;
        case 'ask':
          if (!this.bubbleDone) { if (next) this.bubbleChars = this.bubble.length; break; }
          if (!this.menu) {
            this.menu = new FL.UI.Menu([
              { label: 'Ja', action: () => this.setPhase('shout') },
              { label: 'Nee', action: () => this.setPhase('nee') }
            ]);
          }
          this.menu.update(dt);
          if (FL.Game.consumeClickAt) {
            const c = FL.Game.consumeClickAt();
            if (c && c.y >= 196 && c.y < 224 && Math.abs(c.x - 74) < 40) {
              const it = this.menu.items[c.y < 210 ? 0 : 1];
              FL.Audio.sfx('menuSelect');
              it.action();
            }
          }
          break;
        case 'angry':
          if (this.phaseT > 6 || (this.bubbleDone && this.phaseT > 1.2 && next)) this.setPhase('shout');
          else if (next) this.bubbleChars = this.bubble.length;
          break;
        case 'reward':
          if (!this.menu) {
            this.menu = new FL.UI.Menu([
              { label: '+50 Max HP (deze erfgenaam)', action: () => { this.leaveResult = 'hp'; this.setPhase('leave'); } },
              { label: '2000 goud', action: () => { this.leaveResult = 'goud'; this.setPhase('leave'); } }
            ]);
          }
          this.menu.update(dt);
          break;
        case 'shout':
          if (this.phaseT > 2.2 || (this.phaseT > 0.8 && next)) this.setPhase('chess');
          break;
        case 'nee':
          if (this.bubbleDone && (next || this.phaseT > 6)) this.setPhase('leave');
          else if (next) this.bubbleChars = this.bubble.length;
          this.leaveResult = 'nee';
          break;
        case 'chess':
          this.updateChess(dt);
          break;
        case 'won':
          this.leaveResult = 'gewonnen';
          if (this.bubbleDone && next) this.setPhase(this.o.reward ? 'reward' : 'leave');
          else if (next) this.bubbleChars = this.bubble.length;
          break;
        case 'lost':
          if (this.bubbleDone && next) this.setPhase('chess');
          else if (next) this.bubbleChars = this.bubble.length;
          break;
        case 'leave':
          if (this.phaseT > 0.7) this.finish(this.leaveResult);
          break;
      }
    }

    // ---------- tekenen ----------
    drawBubble(g, x, y, w) {
      if (!this.bubble) return;
      const shown = this.bubble.slice(0, Math.floor(this.bubbleChars));
      const big = this.phase === 'shout' || this.phase === 'angry';
      const lines = D.wrap(this.bubble, big ? w / 2 - 8 : w - 12, big ? 2 : 1);
      const lh = big ? 16 : 10;
      const h = lines.length * lh + 10;
      const top = y - h;
      D.panel(g, x, top, w, h, { style: 'paper' });
      // staartje naar het mannetje
      g.fillStyle = OUT; g.fillRect(x + 20, y - 1, 7, 2); g.fillRect(x + 21, y + 1, 5, 2); g.fillRect(x + 22, y + 3, 3, 2);
      g.fillStyle = '#e8dcb8'; g.fillRect(x + 21, y - 2, 5, 2); g.fillRect(x + 22, y, 3, 2); g.fillRect(x + 23, y + 2, 1, 1);
      let used = 0;
      lines.forEach((ln, i) => {
        const part = shown.slice(used, used + ln.length);
        used += ln.length + 1;
        const jx = big ? Math.round(Math.sin(this.t * 40 + i) * 1.5) : 0;
        D.text(g, part, x + 6 + jx, top + 6 + i * lh, { color: big ? '#c0302a' : '#2a2433', outline: false, scale: big ? 2 : 1 });
      });
    }
    drawMan(g, x, y, scale) {
      let k = 0;
      if (this.bubble && !this.bubbleDone) k = Math.floor(this.t * 10) % 2;
      const spr = S.get('raarMannetje' + k);
      let a = 1, sy = 0;
      if (this.phase === 'appear') { a = Math.min(1, this.phaseT / 0.5); sy = Math.round((1 - a) * 20); }
      if (this.phase === 'leave') a = Math.max(0, 1 - this.phaseT / 0.5);
      const jump = this.phase === 'shout' ? Math.abs(Math.round(Math.sin(this.phaseT * 12) * 6)) : (this.phase === 'won' ? 0 : Math.round(Math.sin(this.t * 3)));
      g.save();
      g.globalAlpha = Math.round(a * 8) / 8;
      g.drawImage(spr.img, Math.round(x - spr.ox * scale), Math.round(y - spr.oy * scale - jump + sy), spr.img.width * scale, spr.img.height * scale);
      g.restore();
      // rookwolkje bij verschijnen en verdwijnen
      const puff = this.phase === 'appear' ? this.phaseT / 0.6 : this.phase === 'leave' ? this.phaseT / 0.6 : 2;
      if (puff < 1) {
        for (let i = 0; i < 8; i++) {
          const ang = i / 8 * Math.PI * 2, d = 10 + puff * 22 * scale / 2;
          const px = Math.round(x + Math.cos(ang) * d), py = Math.round(y - 20 * scale / 2 + Math.sin(ang) * d * 0.7);
          const r = Math.max(1, Math.round((1 - puff) * 6));
          g.fillStyle = '#e8e4f0';
          g.fillRect(px - r, py - r, r * 2, r * 2);
        }
      }
    }

    drawBoard(g) {
      const st = this.board;
      // rand
      D.panel(g, BX - 12, BY - 6, SQ * 8 + 24, SQ * 8 + 18, { fill: '#5a3a1e', border: '#2a1a0e', hi: '#8a5a30' });
      const checkSq = C.inCheck(st, st.turn) ? st.b.indexOf(st.turn === 'w' ? 'K' : 'k') : -1;
      const targets = this.sel >= 0 ? this.targetsOf(this.sel) : [];
      for (let r = 0; r < 8; r++) {
        for (let f = 0; f < 8; f++) {
          const sq = r * 8 + f;
          const x = BX + f * SQ, y = BY + (7 - r) * SQ;
          const light = (r + f) % 2 === 1;
          g.fillStyle = light ? '#e8d4a0' : '#9a6a3a';
          g.fillRect(x, y, SQ, SQ);
          if (light) { g.fillStyle = '#f0e0b8'; g.fillRect(x, y, SQ, 1); }
          if (this.last && (this.last.from === sq || this.last.to === sq)) {
            g.fillStyle = 'rgba(255,210,63,0.35)';
            g.fillRect(x, y, SQ, SQ);
          }
          if (sq === this.sel) { g.fillStyle = 'rgba(120,224,90,0.5)'; g.fillRect(x, y, SQ, SQ); }
          if (sq === checkSq) { g.fillStyle = 'rgba(217,52,43,' + (0.45 + 0.2 * Math.sin(this.t * 8)) + ')'; g.fillRect(x, y, SQ, SQ); }
        }
      }
      // coördinaten
      for (let i = 0; i < 8; i++) {
        D.text(g, 'abcdefgh'[i], BX + i * SQ + SQ / 2, BY + SQ * 8 + 2, { color: '#e8d4a0', align: 'center', outline: false });
        D.text(g, String(i + 1), BX - 7, BY + (7 - i) * SQ + 9, { color: '#e8d4a0', align: 'center', outline: false });
      }
      // stukken
      const animTo = this.anim ? this.anim.m.to : -1;
      for (let sq = 0; sq < 64; sq++) {
        const pc = st.b[sq];
        if (!pc || sq === animTo) continue;
        const x = BX + (sq & 7) * SQ + SQ / 2, y = BY + (7 - (sq >> 3)) * SQ + SQ - 3;
        Pix.drawP(g, pieceSpr(pc), x, y);
      }
      if (this.anim) {
        const m = this.anim.m, k = 1 - (1 - this.anim.t) * (1 - this.anim.t);
        const fx = BX + (m.from & 7) * SQ + SQ / 2, fy = BY + (7 - (m.from >> 3)) * SQ + SQ - 3;
        const tx = BX + (m.to & 7) * SQ + SQ / 2, ty = BY + (7 - (m.to >> 3)) * SQ + SQ - 3;
        Pix.drawP(g, pieceSpr(st.b[m.to]), fx + (tx - fx) * k, fy + (ty - fy) * k - Math.round(Math.sin(k * Math.PI) * 6));
      }
      // mogelijke zetten
      for (const m of targets) {
        const x = BX + (m.to & 7) * SQ + SQ / 2, y = BY + (7 - (m.to >> 3)) * SQ + SQ / 2;
        if (m.cap) {
          g.fillStyle = '#d9342b';
          const x0 = x - SQ / 2, y0 = y - SQ / 2;
          for (const [dx, dy] of [[0, 0], [SQ - 4, 0], [0, SQ - 4], [SQ - 4, SQ - 4]]) g.fillRect(x0 + dx, y0 + dy, 4, 4);
        } else {
          g.fillStyle = OUT; g.fillRect(x - 3, y - 3, 6, 6);
          g.fillStyle = '#78e05a'; g.fillRect(x - 2, y - 2, 4, 4);
        }
      }
      // cursor
      if (this.board.turn === 'w' && !this.result && !this.confirm) {
        const x = BX + (this.cursor & 7) * SQ, y = BY + (7 - (this.cursor >> 3)) * SQ;
        const blink = Math.floor(this.t * 4) % 2;
        g.fillStyle = blink ? '#ffd23f' : '#fff6c0';
        g.fillRect(x, y, SQ, 2); g.fillRect(x, y + SQ - 2, SQ, 2);
        g.fillRect(x, y, 2, SQ); g.fillRect(x + SQ - 2, y, 2, SQ);
      }
    }

    drawSide(g) {
      const x = 372, w = 102;
      D.panel(g, x, 24, w, 214, { style: 'stone' });
      let st;
      if (this.result === 'mat') st = this.winner === 'w' ? ['SCHAAKMAT!', '#9fe07a'] : ['Schaakmat...', '#ff8a6a'];
      else if (this.result) st = ['Remise', '#c9b98a'];
      else if (this.board.turn === 'w') st = [C.inCheck(this.board, 'w') ? 'Schaak! Jij.' : 'Jij bent aan zet', C.inCheck(this.board, 'w') ? '#ff8a6a' : '#ffd23f'];
      else st = ['Mannetje denkt' + '...'.slice(0, 1 + Math.floor(this.t * 3) % 3), '#c8c4d0'];
      D.text(g, st[0], x + w / 2, 30, { color: st[1], align: 'center' });
      D.text(g, 'Potje ' + this.games, x + w / 2, 41, { color: '#8a8090', align: 'center', outline: false });
      // geslagen stukken
      const drawCaps = (list, y, label) => {
        D.text(g, label, x + 6, y, { color: '#c8c4d0', outline: false });
        list.forEach((pc, i) => {
          const spr = pieceSpr(pc);
          const cx = x + 8 + (i % 9) * 10, cy = y + 10 + Math.floor(i / 9) * 12;
          g.drawImage(spr.img, cx, cy, Math.ceil(spr.img.width / 2), Math.ceil(spr.img.height / 2));
        });
      };
      drawCaps(this.capW, 52, 'Jij sloeg:');
      drawCaps(this.capB, 80, 'Hij sloeg:');
      // zettenlijst
      D.rule(g, x + 4, x + w - 4, 108);
      D.text(g, 'Zetten', x + 6, 112, { color: '#c8c4d0', outline: false });
      const n = this.moves.length;
      const firstPair = Math.max(0, Math.ceil(n / 2) - 10);
      for (let pi = firstPair; pi * 2 < n; pi++) {
        const y = 123 + (pi - firstPair) * 10;
        D.text(g, (pi + 1) + '.', x + 4, y, { color: '#6a6070', outline: false, raw: true });
        D.text(g, this.moves[pi * 2], x + 20, y, { color: '#f3efe2', outline: false, raw: true });
        if (this.moves[pi * 2 + 1]) D.text(g, this.moves[pi * 2 + 1], x + 60, y, { color: '#a8a0b8', outline: false, raw: true });
      }
    }

    draw(g) {
      if (this.phase === 'chess' || this.phase === 'lost' || this.phase === 'won' || this.phase === 'reward' ||
          (this.phase === 'leave' && (this.leaveResult === 'gewonnen' || this.leaveResult === 'hp' || this.leaveResult === 'goud'))) {
        // de schaakkamer
        g.fillStyle = '#16101e';
        g.fillRect(0, 0, 480, 270);
        for (let y = 0; y < 270; y += 18) for (let x = (y / 18) % 2 ? 0 : 18; x < 480; x += 36) { g.fillStyle = '#1c1426'; g.fillRect(x, y, 18, 18); }
        D.text(g, 'SCHAKEN MET HET RARE MANNETJE', 240, 6, { color: '#ffd23f', align: 'center' });
        this.drawBoard(g);
        this.drawSide(g);
        this.drawMan(g, 72, 236, 2);
        this.drawBubble(g, 6, 152, 136);
        D.text(g, 'Pijltjes + Enter of klikken: zet   Esc: ' + (this.sel >= 0 ? 'stuk loslaten' : 'menu'), 240, 260, { color: '#6a6070', align: 'center' });
        if (this.confirm) {
          D.dim(g, 0.6);
          D.panel(g, 150, 100, 180, 70, { style: 'stone' });
          this.confirm.draw(g, 240, 112, { lh: 14 });
        }
        if (this.result && this.endT > 0.2) {
          const txt = this.result === 'mat' ? (this.winner === 'w' ? 'SCHAAKMAT!' : 'SCHAAKMAT...') : 'REMISE';
          D.text(g, txt, BX + SQ * 4, BY + SQ * 4 - 8, { color: this.winner === 'w' ? '#9fe07a' : '#ff8a6a', align: 'center', scale: 2, shadow: '#111118' });
        }
        if (this.phase === 'won' || this.phase === 'lost') {
          if (this.bubbleDone && Math.floor(this.t * 2) % 2) D.text(g, 'Enter', 72, 244, { color: '#f3efe2', align: 'center' });
        }
        if (this.phase === 'reward' && this.menu) {
          D.dim(g, 0.5);
          D.panel(g, 130, 96, 220, 72, { style: 'stone' });
          D.text(g, 'KIES JE BELONING', 240, 104, { color: '#ffd23f', align: 'center' });
          this.menu.draw(g, 240, 124, { lh: 16 });
        }
        return;
      }
      // op de plek zelf: het mannetje voor de Bunkerpoort
      D.dim(g, 0.55);
      if (this.phase === 'shout' || this.phase === 'angry') {
        const k = Math.min(1, this.phaseT / 0.2);
        D.dim(g, 0.25 * k, '#c0302a');
      }
      this.drawMan(g, 74, 186, 3);
      this.drawBubble(g, 14, this.phase === 'angry' ? 84 : 70, this.phase === 'angry' ? 452 : this.phase === 'shout' ? 300 : 220);
      if (this.phase === 'ask' && this.menu) {
        D.panel(g, 36, 192, 76, 34, { style: 'stone' });
        this.menu.draw(g, 74, 198, { lh: 14 });
      }
      if (this.phase === 'nee' && this.bubbleDone && Math.floor(this.t * 2) % 2) D.text(g, 'Enter', 74, 196, { color: '#f3efe2', align: 'center' });
      D.text(g, 'Een raar mannetje', 74, 236, { color: '#c9b98a', align: 'center' });
    }
  }

  FL.Schaak = { Encounter };
})(window.FL = window.FL || {});
