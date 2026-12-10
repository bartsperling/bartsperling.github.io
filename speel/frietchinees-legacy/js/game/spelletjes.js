// Frietchinees Legacy — game/spelletjes.js  (versie 1.2)
// Twee nieuwe mannetjes die, net als het rare schaakmannetje, soms ergens in het kasteel verstopt staan:
//  - het louche mannetje: een potje eenentwintigen (blackjack) om je goud. Praat over Nick en zijn ex Ayesha;
//  - het hongerige mannetje: boter, kaas en eieren. Praat over Barts gehaktbal met een ei erin
//    ("gehaktbal kiekeboe").
// Beide zijn panelen (update/draw op de UI-laag) die in CASTLE_RUN draaien en los te testen zijn vanaf
// het titelscherm (SCHAAK_TEST met { spel: 'kaart' | 'ei' }).
// Uitkomst (onDone): 'weg' = weggelopen, hij blijft staan; 'nee' / 'klaar' = hij verdwijnt;
// bij boter-kaas-en-eieren ook 'goud' of 'flessen' (de gekozen beloning).
(function (FL) {
  'use strict';
  const U = FL.U;
  const D = FL.Draw;
  const I = FL.Input;
  const Pix = FL.Pix;
  const S = FL.Sprites;
  const OUT = Pix.OUT;

  // ======================= Sprites =======================
  // Het louche mannetje: groene zonneklep, dun snorretje, zwart vest, rood strikje, een waaier kaarten.
  function kaartMan(k) {
    return Pix.sprite(27, 36, 13, 35, (p) => {
      p.rect(9, 27, 3, 6, '#2a2433'); p.rect(14, 27, 3, 6, '#2a2433');
      p.rect(8, 33, 5, 2, '#4a3e5a'); p.rect(13, 33, 5, 2, '#4a3e5a');
      // overhemd, vest, knoopjes, strikje
      p.rect(8, 17, 10, 10, '#f3efe2');
      p.rect(8, 17, 3, 10, '#2a2433'); p.rect(15, 17, 3, 10, '#2a2433');
      p.px(13, 21, '#c9a23a'); p.px(13, 24, '#c9a23a');
      p.rect(11, 17, 2, 2, '#d9342b'); p.rect(14, 17, 2, 2, '#d9342b'); p.px(13, 18, '#8a1a14');
      // armen: links hangt, rechts houdt de kaarten omhoog
      p.rect(6, 18, 2, 7, '#f3efe2'); p.disc(6, 25, 1, '#f1c08e');
      p.rect(18, 19, 2, 4, '#f3efe2'); p.disc(20, 22, 1, '#f1c08e');
      p.rect(19, 15, 3, 6, '#ffffff'); p.rect(21, 14, 3, 6, '#e8dcb8'); p.rect(23, 15, 3, 6, '#ffffff');
      p.px(20, 17, '#d9342b'); p.px(22, 16, '#2a2433'); p.px(24, 17, '#d9342b');
      // smal hoofd
      p.ell(13, 10, 5, 6, '#f1c08e');
      p.ell(13, 13, 4, 3, '#d9a070', (x, y) => y > 14);
      p.rect(8, 3, 10, 3, '#3a3040');
      // zonneklep
      p.rect(7, 6, 12, 2, '#2f9a4a'); p.rect(5, 8, 16, 1, '#1f6a32'); p.hl(8, 17, 6, '#5ac878');
      // half dichtgeknepen ogen, neus, snor, mond
      p.hl(10, 11, 10, OUT); p.hl(15, 16, 10, OUT);
      p.rect(12, 11, 2, 2, '#e09070');
      p.hl(10, 16, 13, '#3a3040'); p.px(9, 14, '#3a3040'); p.px(17, 14, '#3a3040');
      if (k) p.rect(12, 14, 2, 2, '#7a2020'); else p.hl(12, 13, 14, '#7a2020');
    });
  }
  // Het hongerige mannetje: rond, papieren snackbarmutsje, schort vol vlekken en een vork met een
  // opengesneden gehaktbal (met ei).
  function eiMan(k) {
    return Pix.sprite(27, 36, 13, 35, (p) => {
      p.rect(9, 29, 3, 4, '#5a6a8a'); p.rect(14, 29, 3, 4, '#5a6a8a');
      p.rect(8, 33, 5, 2, '#6a4a2a'); p.rect(13, 33, 5, 2, '#6a4a2a');
      // dikke buik in een oranje trui, schort met vlekken
      p.ell(13, 23, 8, 7, '#e8a04a');
      p.rect(9, 19, 8, 10, '#f3efe2');
      p.px(10, 22, '#c8822e'); p.px(15, 25, '#d9342b'); p.px(12, 26, '#c8822e'); p.px(14, 21, '#e3b22b'); p.px(11, 24, '#7a4a2a');
      // armen
      p.rect(4, 20, 2, 5, '#e8a04a'); p.disc(4, 26, 1, '#f1c08e');
      p.rect(20, 17, 2, 5, '#e8a04a'); p.disc(21, 16, 1, '#f1c08e');
      // vork met de gehaktbal: bruine korst, wit, geel hartje
      p.vl(22, 9, 15, '#c8c4d0');
      p.disc(22.5, 5.5, 3.5, '#7a4a2a'); p.disc(22.5, 5.5, 2.4, '#f3efe2'); p.rect(22, 5, 1, 1, '#f6c431');
      // rond hoofd met blosjes
      p.ell(12, 10, 7, 7, '#f1c08e');
      p.px(6, 12, '#e88a7a'); p.px(7, 12, '#e88a7a'); p.px(17, 12, '#e88a7a'); p.px(18, 12, '#e88a7a');
      // papieren mutsje
      p.rect(7, 2, 11, 3, '#f3efe2'); p.hl(7, 17, 4, '#d9342b'); p.hl(8, 16, 1, '#ffffff');
      // grote ronde ogen
      p.rect(8, 8, 3, 3, '#ffffff'); p.rect(14, 8, 3, 3, '#ffffff');
      p.px(9, 9, OUT); p.px(15, 9, OUT);
      p.rect(11, 11, 2, 2, '#e09070');
      if (k) { p.rect(10, 13, 5, 3, '#7a2020'); p.hl(11, 13, 13, '#ffffff'); }
      else { p.hl(10, 14, 14, '#7a2020'); p.px(9, 13, '#7a2020'); p.px(15, 13, '#7a2020'); }
    });
  }
  S.BUILDERS.kaartMannetje0 = () => kaartMan(0);
  S.BUILDERS.kaartMannetje1 = () => kaartMan(1);
  S.BUILDERS.eiMannetje0 = () => eiMan(0);
  S.BUILDERS.eiMannetje1 = () => eiMan(1);

  // ======================= Basis: praten, dan spelen =======================
  // Een praatje is een rij regels: { t: tekst, big: schreeuwen, menu: [{ label, go() }] }.
  class ManPanel {
    constructor(host, o) {
      this.host = host;
      this.o = o || {};
      this.t = 0;
      this.phase = 'appear';
      this.phaseT = 0;
      this.queue = [];
      this.cur = null;
      this.after = null;
      this.menu = null;
      this.bubble = null;
      this.bubbleChars = 0;
      this.talkT = 0;
      this.played = 0;
      this.result = 'weg';
      FL.Audio.sfx('ghostPop');
    }
    get gold() { return Math.max(0, Math.floor(this.host.gold || 0)); }
    addGold(n) { this.host.gold = Math.max(0, Math.floor((this.host.gold || 0) + n)); }

    say(text) {
      this.bubble = text;
      this.bubbleChars = 0;
      this.talkT = 0;
    }
    get bubbleDone() { return !this.bubble || this.bubbleChars >= this.bubble.length; }
    setPhase(ph) { this.phase = ph; this.phaseT = 0; this.menu = null; }

    talk(lines, after) {
      this.queue = lines.slice();
      this.after = after || null;
      this.setPhase('talk');
      this.next();
    }
    next() {
      this.menu = null;
      this.lineT = 0;
      this.cur = this.queue.shift() || null;
      if (!this.cur) {
        const a = this.after;
        this.after = null;
        if (a) a();
        return;
      }
      this.say(this.cur.t);
      if (this.cur.big) {
        FL.Audio.sfx('shout');
        if (this.host.shake) this.host.shake(7, 0.6);
      }
    }
    leave(result, lines) {
      this.result = result;
      const go = () => { this.bubble = null; this.setPhase('leave'); FL.Audio.sfx('ghostPop'); };
      if (lines && lines.length) this.talk(lines, go);
      else go();
    }
    finish() {
      this.host.closePanel();
      if (this.o.onDone) this.o.onDone(this.result);
    }

    update(dt) {
      this.t += dt;
      this.phaseT += dt;
      this.lineT = (this.lineT || 0) + dt;
      if (this.bubble && this.bubbleChars < this.bubble.length) {
        const before = Math.floor(this.bubbleChars);
        const big = this.phase === 'talk' && this.cur && this.cur.big;
        this.bubbleChars = Math.min(this.bubble.length, this.bubbleChars + dt * (big ? 30 : 45));
        if (Math.floor(this.bubbleChars) > before) {
          this.talkT -= dt;
          if (this.talkT <= 0) { FL.Audio.sfx('mannetje'); this.talkT = 0.06; }
        }
      }
      const next = I.pressed('confirm') || I.pressed('attack');
      switch (this.phase) {
        case 'appear':
          if (this.phaseT > 0.9) this.begin();
          break;
        case 'talk':
          this.updateTalk(dt, next);
          break;
        case 'game':
          this.updateGame(dt, next);
          break;
        case 'leave':
          if (this.phaseT > 0.7) this.finish();
          break;
      }
    }
    updateTalk(dt, next) {
      if (!this.cur) return;
      if (!this.bubbleDone) {
        if (next && this.lineT > 0.15) this.bubbleChars = this.bubble.length;
        return;
      }
      if (this.cur.menu) {
        if (!this.menu) {
          this.menu = new FL.UI.Menu(this.cur.menu.map((m) => ({ label: m.label, action: () => { this.menu = null; m.go(); } })));
          return;
        }
        this.menu.update(dt);
        return;
      }
      if (next) this.next();
    }

    // ---------- tekenen ----------
    drawBubble(g, x, y, w, big) {
      if (!this.bubble) return;
      const shown = this.bubble.slice(0, Math.floor(this.bubbleChars));
      const lines = D.wrap(this.bubble, big ? w / 2 - 8 : w - 12, big ? 2 : 1);
      const lh = big ? 16 : 10;
      const h = lines.length * lh + 10;
      const top = y - h;
      D.panel(g, x, top, w, h, { style: 'paper' });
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
      const spr = S.get(this.sprite + k);
      let a = 1, sy = 0;
      if (this.phase === 'appear') { a = Math.min(1, this.phaseT / 0.5); sy = Math.round((1 - a) * 20); }
      if (this.phase === 'leave') a = Math.max(0, 1 - this.phaseT / 0.5);
      const big = this.phase === 'talk' && this.cur && this.cur.big;
      const jump = big ? Math.abs(Math.round(Math.sin(this.t * 12) * 6)) : Math.round(Math.sin(this.t * 3));
      g.save();
      g.globalAlpha = Math.round(a * 8) / 8;
      g.drawImage(spr.img, Math.round(x - spr.ox * scale), Math.round(y - spr.oy * scale - jump + sy), spr.img.width * scale, spr.img.height * scale);
      g.restore();
      const puff = this.phase === 'appear' || this.phase === 'leave' ? this.phaseT / 0.6 : 2;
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
    // het praatje op de plek zelf: groot mannetje links, tekstballon erboven, keuzes ernaast
    drawTalk(g) {
      D.dim(g, 0.55);
      const big = this.phase === 'talk' && this.cur && this.cur.big;
      if (big) D.dim(g, 0.25 * Math.min(1, this.lineT / 0.2), '#c0302a');
      this.drawMan(g, 74, 186, 3);
      if (this.phase !== 'leave') this.drawBubble(g, 14, big ? 84 : 70, big ? 452 : 270, big);
      if (this.menu) {
        const n = this.menu.items.length;
        D.panel(g, 136, 150, 256, n * 14 + 12, { style: 'stone' });
        this.menu.draw(g, 264, 157, { lh: 14 });
      } else if (this.phase === 'talk' && this.bubbleDone && Math.floor(this.t * 2) % 2) {
        D.text(g, 'Enter', 74, 196, { color: '#f3efe2', align: 'center' });
      }
      D.text(g, this.naam, 74, 236, { color: '#c9b98a', align: 'center' });
    }
    draw(g) {
      if (this.phase === 'game' || this.inGameTalk) this.drawGame(g);
      else this.drawTalk(g);
    }
  }

  // ======================= Eenentwintigen met het louche mannetje =======================
  const SUIT_ART = {
    h: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
    r: ['...#...', '..###..', '.#####.', '#######', '.#####.', '..###..', '...#...'],
    k: ['..###..', '..###..', '##.#.##', '#######', '##.#.##', '...#...', '..###..'],
    s: ['...#...', '..###..', '.#####.', '#######', '#######', '...#...', '..###..']
  };
  const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'V', 'H'];
  function newDeck() {
    const d = [];
    for (const s of ['h', 'r', 'k', 's']) for (const r of RANKS) d.push({ r, s });
    for (let i = d.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = d[i]; d[i] = d[j]; d[j] = t;
    }
    return d;
  }
  function handTotal(hand) {
    let t = 0, aces = 0;
    for (const c of hand) {
      if (c.r === 'A') { t += 11; aces++; } else if (c.r === 'B' || c.r === 'V' || c.r === 'H') t += 10; else t += +c.r;
    }
    while (t > 21 && aces) { t -= 10; aces--; }
    return t;
  }
  function drawCard(g, x, y, c, hidden) {
    g.fillStyle = OUT;
    g.fillRect(x + 1, y, 22, 32); g.fillRect(x, y + 1, 24, 30);
    if (hidden) {
      g.fillStyle = '#7a2030'; g.fillRect(x + 1, y + 1, 22, 30);
      g.fillStyle = '#b0405a';
      for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if ((i + j) % 2 === 0) g.fillRect(x + 3 + i * 4, y + 3 + j * 4, 2, 2);
      return;
    }
    g.fillStyle = '#f6f0dc'; g.fillRect(x + 1, y + 1, 22, 30);
    g.fillStyle = '#ffffff'; g.fillRect(x + 1, y + 1, 22, 1);
    const col = c.s === 'h' || c.s === 'r' ? '#c0302a' : '#2a2433';
    D.text(g, c.r, x + 3, y + 3, { color: col, outline: false, raw: true });
    const art = SUIT_ART[c.s];
    g.fillStyle = col;
    for (let j = 0; j < art.length; j++) for (let i = 0; i < 7; i++) if (art[j][i] === '#') g.fillRect(x + 9 + i, y + 16 + j, 1, 1);
  }

  const BJ_MAX = 5;
  const BJ_WIN = ['Pff. Beginnersgeluk.', 'Dat had Nick nooit gekund.', 'Ayesha zou trots zijn. Op jou. Niet op Nick.', 'Je telt beter dan Nick. Dat is geen compliment.'];
  const BJ_LOSE = ['HAHA! De bank wint altijd!', 'Net Nick. Die kocht ook altijd op 20.', 'Goud is goud. Dank je wel!', 'Dit vertel ik dinsdag aan Ayesha.'];
  const BJ_PUSH = ['Gelijk. Niemand blij. Net als bij Nick en Ayesha.', 'Gelijkspel. Je inzet terug, mijn humeur niet.'];
  const BJ_BUST = ['DOOD! Te veel gekocht!', 'Over de 21. Dat is Nick-gedrag.', 'Hebberig, hè? Net als Nick met de bitterballen van Ayesha.'];

  class Blackjack extends ManPanel {
    constructor(host, o) {
      super(host, o);
      this.sprite = 'kaartMannetje';
      this.naam = 'Een louche mannetje';
      this.free = 0;
    }
    begin() {
      if (this.o.angry) {
        this.talk([{ t: 'AU!! JE SLAAT ALS NICK!! DAT ZEI AYESHA OOK ALTIJD!!', big: true },
          { t: 'Nu MOET je met me kaarten. Zo zijn de regels. Die heb ik net verzonnen.' }], () => this.toBet());
        return;
      }
      const menu = () => [
        { label: 'Wie is Ayesha?', go: () => this.talk([
          { t: 'De ex van Nick. Toen het uit ging, heeft ze dit kaartspel in de frituur gegooid. Ruik maar. Nee, niet doen.' },
          { t: 'Ze belt me nog elke dinsdag. Niet om Nick. Ze wil haar oplader terug.' },
          { t: 'Maar goed. Kaarten?', menu: menu() }]) },
        { label: 'Wie is Nick?', go: () => this.talk([
          { t: 'Weet ik ook niet precies. Het rare mannetje met het schaakbord zoekt hem al jaren. Ayesha zoekt hem juist NIET.' },
          { t: 'Hij deed altijd alsof hij kon bluffen. Bij eenentwintigen. Daar kun je niet eens bluffen.' },
          { t: 'Maar goed. Kaarten?', menu: menu() }]) },
        { label: 'Delen maar.', go: () => this.talk([{ t: 'EENENTWINTIGEN!!', big: true }], () => this.toBet()) },
        { label: 'Nee, dank je.', go: () => this.leave('nee', [{ t: 'Ook goed. Mocht je Nick zien: Ayesha wil haar oplader terug. En ik mijn zeven euro.' }]) }
      ];
      this.talk([
        { t: 'Psst. Hé. Jij ruikt naar frituur. Mooi zo. Ik zoek iemand die tot 21 kan tellen.' },
        { t: 'Nick kon dat niet. Die bleef hangen bij 17. Zegt zijn ex. Ayesha.', menu: menu() }
      ]);
    }
    // ---------- inzet ----------
    toBet() {
      this.bubble = null;
      this.setPhase('game');
      this.state = 'bet';
      this.ph = [];
      this.dh = [];
      this.hole = true;
      this.msg = null;
      const g = this.gold;
      const items = [];
      for (const b of [100, 250, 500, 1000]) if (g >= b) items.push({ label: 'Inzet: ' + b + ' goud', action: () => this.startHand(b) });
      if (!items.length) {
        if (this.free < 3) {
          items.push({ label: 'Om de eer (je bent blut)', hint: 'Win je, dan krijg je 150 goud van hem.', action: () => { this.free++; this.startHand(0); } });
        }
      }
      items.push({ label: this.played ? 'Stoppen' : 'Toch maar niet', action: () => this.stop() });
      this.menu = new FL.UI.Menu(items, { onBack: () => this.stop() });
      if (!this.played) this.say('Wat zet je in? Hoe meer, hoe leuker. Voor mij.');
      else if (!items.some((it) => /Inzet/.test(it.label)) && this.free >= 3) this.say('Je bent blut en ik ook bijna. Wegwezen.');
    }
    stop() {
      this.menu = null;
      if (!this.played) { this.result = 'weg'; this.finish(); return; }
      this.inGameTalk = false;
      this.leave('klaar', [{ t: 'Ik moet ervandoor. Ayesha belt. Het is dinsdag.' }, { t: 'En onthoud: de bank wint altijd. Behalve van Ayesha.' }]);
    }
    startHand(bet) {
      this.menu = null;
      this.bet = bet;
      this.addGold(-bet);
      this.deck = newDeck();
      this.ph = [];
      this.dh = [];
      this.hole = true;
      this.state = 'deal';
      this.stT = 0;
      this.dealN = 0;
      this.msg = null;
      this.doubled = false;
      FL.Audio.sfx('page');
      this.say(U.choose(['Daar gaan ze.', 'Niet afkijken.', 'Deze heb ik zelf geschud. Eerlijk.', 'Ayesha schudde altijd beter.']));
    }
    give(hand) {
      hand.push(this.deck.pop());
      FL.Audio.sfx('schaakZet');
    }
    playerMenu() {
      const items = [
        { label: 'Kaart', action: () => this.hit() },
        { label: 'Passen', action: () => this.stand() }
      ];
      if (this.ph.length === 2 && this.bet > 0 && this.gold >= this.bet) {
        items.push({ label: 'Verdubbelen (+' + this.bet + ')', action: () => this.double() });
      }
      this.menu = new FL.UI.Menu(items);
      this.state = 'player';
    }
    hit() {
      this.give(this.ph);
      const t = handTotal(this.ph);
      if (t > 21) { this.menu = null; this.end('bust'); }
      else if (t === 21) this.stand();
      else this.playerMenu();
    }
    double() {
      this.addGold(-this.bet);
      this.bet *= 2;
      this.doubled = true;
      this.give(this.ph);
      if (handTotal(this.ph) > 21) { this.menu = null; this.end('bust'); }
      else this.stand();
    }
    stand() {
      this.menu = null;
      this.state = 'dealer';
      this.stT = 0;
      this.hole = false;
      FL.Audio.sfx('page');
    }
    end(kind) {
      this.hole = false;
      this.state = 'end';
      this.stT = 0;
      this.played++;
      const bet = this.bet;
      let win = 0, txt, sub, col;
      if (kind === 'blackjack') { win = bet ? bet + Math.round(bet * 1.5) : 250; txt = 'BLACKJACK!'; sub = '+' + (bet ? Math.round(bet * 1.5) : 250) + ' goud'; col = '#ffd23f'; }
      else if (kind === 'win') { win = bet ? bet * 2 : 150; txt = 'GEWONNEN!'; sub = '+' + (bet || 150) + ' goud'; col = '#9fe07a'; }
      else if (kind === 'push') { win = bet; txt = 'GELIJK'; sub = bet ? 'Je krijgt je inzet terug.' : 'Niemand wint.'; col = '#c9b98a'; }
      else if (kind === 'bust') { txt = 'DOOD!'; sub = 'Over de 21.' + (bet ? ' -' + bet + ' goud' : ''); col = '#ff8a6a'; }
      else { txt = 'VERLOREN'; sub = bet ? '-' + bet + ' goud' : 'Gelukkig ging het om de eer.'; col = '#ff8a6a'; }
      if (win) this.addGold(win);
      this.msg = { txt, sub, col };
      if (kind === 'blackjack') { FL.Audio.sfx('fairyUnlock'); FL.Audio.sfx('coin'); this.say('BLACKJACK?! Dat mag niet van Ayesha!'); }
      else if (kind === 'win') { FL.Audio.sfx('fairyOpen'); FL.Audio.sfx('coin'); this.say(U.choose(BJ_WIN)); }
      else if (kind === 'push') { FL.Audio.sfx('menuBack'); this.say(U.choose(BJ_PUSH)); }
      else { FL.Audio.sfx('fairyFail'); this.say(U.choose(kind === 'bust' ? BJ_BUST : BJ_LOSE)); }
    }
    updateGame(dt, next) {
      this.stT = (this.stT || 0) + dt;
      switch (this.state) {
        case 'bet':
          if (this.menu) this.menu.update(dt);
          break;
        case 'deal':
          // om en om: jij, hij, jij, hij (dicht)
          if (this.stT > 0.28) {
            this.stT = 0;
            this.give(this.dealN % 2 === 0 ? this.ph : this.dh);
            this.dealN++;
            if (this.dealN >= 4) {
              const pb = handTotal(this.ph) === 21, db = handTotal(this.dh) === 21;
              if (pb) this.end(db ? 'push' : 'blackjack');
              else this.playerMenu();
            }
          }
          break;
        case 'player':
          if (this.menu) this.menu.update(dt);
          break;
        case 'dealer':
          if (this.stT > 0.6) {
            this.stT = 0;
            const d = handTotal(this.dh), p = handTotal(this.ph);
            if (d < 17) this.give(this.dh);
            else if (d > 21 || p > d) this.end('win');
            else if (p === d) this.end('push');
            else this.end('lose');
          }
          break;
        case 'end':
          if (this.stT > 0.5 && next) {
            if (this.played >= BJ_MAX) {
              this.leave('klaar', [{ t: 'Vijf potjes. Meer mag ik niet van de dokter. En van Ayesha.' }, { t: 'Doe Nick de groeten. Of nee. Doe maar niet.' }]);
            } else this.toBet();
          }
          break;
      }
    }
    drawGame(g) {
      g.fillStyle = '#16101e';
      g.fillRect(0, 0, 480, 270);
      for (let y = 0; y < 270; y += 18) for (let x = (y / 18) % 2 ? 0 : 18; x < 480; x += 36) { g.fillStyle = '#1c1426'; g.fillRect(x, y, 18, 18); }
      D.text(g, 'EENENTWINTIGEN', 257, 8, { color: '#ffd23f', align: 'center' });
      // de tafel
      D.panel(g, 146, 22, 222, 216, { fill: '#1f5a36', border: '#5a3a1e', hi: '#8a5a30', inner: '#2a1a0e' });
      g.fillStyle = '#2a7046';
      for (let y = 30; y < 230; y += 6) for (let x = 154 + ((y / 6) % 2) * 3; x < 360; x += 6) g.fillRect(x, y, 1, 1);
      const row = (hand, y, label, hideSecond) => {
        const tot = hideSecond && hand.length > 1 ? '?' : String(handTotal(hand));
        D.text(g, label + (hand.length ? ': ' + tot : ''), 156, y - 11, { color: '#e8dcb8' });
        hand.forEach((c, i) => drawCard(g, 156 + i * 27, y, c, hideSecond && i === 1));
      };
      row(this.dh, 44, 'Hij', this.hole);
      row(this.ph, 132, 'Jij', false);
      if (this.msg) {
        D.text(g, this.msg.txt, 257, 86, { color: this.msg.col, align: 'center', scale: 2, shadow: '#111118' });
        D.text(g, this.msg.sub, 257, 104, { color: this.msg.col, align: 'center' });
        if (this.state === 'end' && this.stT > 0.5 && Math.floor(this.t * 2) % 2) D.text(g, 'Enter', 257, 116, { color: '#f3efe2', align: 'center' });
      }
      if (this.menu) {
        const n = this.menu.items.length;
        const y = this.state === 'bet' ? 84 : 178;
        D.panel(g, 176, y, 162, n * 14 + (this.state === 'bet' ? 26 : 12), { style: 'stone' });
        this.menu.draw(g, 257, y + 7, { lh: 14, hintGap: 2 });
      }
      // zijkant
      const x = 372, w = 102;
      D.panel(g, x, 24, w, 214, { style: 'stone' });
      D.text(g, 'Potje ' + Math.min(BJ_MAX, this.state === 'end' ? this.played : this.played + 1) + ' van ' + BJ_MAX, x + w / 2, 30, { color: '#ffd23f', align: 'center' });
      D.coin(g, x + 10, 50, this.t);
      D.text(g, String(this.gold), x + 18, 46, { color: '#ffd23f' });
      D.text(g, 'Inzet: ' + (this.state === 'bet' ? '-' : this.bet ? this.bet : 'de eer'), x + 6, 60, { color: '#f3efe2' });
      D.rule(g, x + 4, x + w - 4, 74);
      ['Kom dichter bij 21', 'dan hij. Over 21', 'ben je dood.', '', 'B, V, H = 10', 'A = 1 of 11', '', 'Hij koopt tot 17.', 'Winst: 2x je inzet.', 'Blackjack: 2,5x.'].forEach((ln, i) => {
        D.text(g, ln, x + 6, 80 + i * 10, { color: '#c8c4d0', outline: false });
      });
      this.drawMan(g, 72, 236, 2);
      this.drawBubble(g, 6, 152, 136, false);
      D.text(g, 'Pijltjes: kiezen   Enter: bevestigen', 240, 260, { color: '#6a6070', align: 'center' });
    }
  }

  // ======================= Boter, kaas en eieren met het hongerige mannetje =======================
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const BKE_X = 174, BKE_Y = 44, CELL = 44;

  class Bke extends ManPanel {
    constructor(host, o) {
      super(host, o);
      this.sprite = 'eiMannetje';
      this.naam = 'Een hongerig mannetje';
      this.games = 0;
      this.blunder = 0.45;
    }
    begin() {
      if (this.o.angry) {
        this.talk([{ t: 'AU!! NIET OP MIJN BAL SLAAN!! DAAR ZIT EEN EI IN!!', big: true },
          { t: 'Dat ga je goedmaken. Met een potje. Nu.' }], () => this.newGame());
        return;
      }
      const spel = () => this.talk([
        { t: 'Genoeg over Bart. Wij gaan iets doen met boter, kaas en EIEREN. Snap je hem? EIEREN!' }
      ], () => this.newGame());
      const napraat = () => [
        { label: 'Klinkt eigenlijk wel lekker.', go: () => this.talk([
          { t: 'Dat is het ergste: het IS lekker. Ik heb er drie op. Daarom sta ik hier even bij te komen.' }], spel) },
        { label: 'Dat heet een vogelnestje.', go: () => this.talk([
          { t: 'Bart zegt: gehaktbal kiekeboe. En wat Bart zegt, dat staat op het menu. Zo werkt dat hier.' }], spel) },
        { label: 'Ik wil gewoon een potje spelen.', go: spel }
      ];
      const ei = () => [
        { t: 'EEN EI. Een heel gekookt ei. Midden in de bal.' },
        { t: 'Je snijdt hem open, niks aan de hand, lekker jus erbij, en dan...' },
        { t: 'GEHAKTBAL KIEKEBOE!!', big: true },
        { t: 'Dan kijkt dat ei je gewoon aan. Bart noemt het koken. Ik noem het een hinderlaag.', menu: napraat() }
      ];
      this.talk([
        { t: 'Hé! Psst! Jij daar! Weet jij wat Bart in zijn gehaktbal stopt?', menu: [
          { label: 'Nou?', go: () => this.talk(ei()) },
          { label: 'Wie is Bart?', go: () => this.talk([
            { t: 'De man van de gehaktbal. Ze zeggen dat hij dit hele kasteel verzonnen heeft. En dan stopt hij er een ei in. In de bal, hè. Niet in het kasteel.' }].concat(ei())) },
          { label: 'Nee, en dat wil ik zo houden.', go: () => this.leave('nee', [
            { t: 'Verstandig. Sommige dingen kun je niet meer ont-weten.' }, { t: 'Kiekeboe.' }]) }
        ] }
      ]);
    }
    newGame() {
      this.games++;
      this.bubble = null;
      this.setPhase('game');
      this.inGameTalk = false;
      this.board = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      this.cursor = 4;
      this.turn = this.games % 2 === 1 ? 1 : 2;   // om en om beginnen; jij eerst
      this.botT = 0.8;
      this.win = null;
      this.over = null;
      this.endT = 0;
      this.confirm = null;
      this.say(this.games === 1 ? 'Jij bent de frietjes. Ik ben de gehaktbal. Drie op een rij wint!' : (this.turn === 2 ? 'Nu begin ik. Dat is eerlijk.' : 'Revanche! Jij mag weer beginnen.'));
    }
    lineOf(who) {
      for (const l of LINES) if (l.every((i) => this.board[i] === who)) return l;
      return null;
    }
    botMove() {
      const b = this.board;
      const free = [];
      for (let i = 0; i < 9; i++) if (!b[i]) free.push(i);
      const gap = (who) => {
        for (const l of LINES) {
          const mine = l.filter((i) => b[i] === who).length, open = l.filter((i) => !b[i]);
          if (mine === 2 && open.length === 1) return open[0];
        }
        return -1;
      };
      let m = gap(2);                                   // zelf winnen laat hij nooit liggen
      const suf = Math.random() < this.blunder;         // maar verder zit hij vooral aan zijn gehaktbal te denken
      if (m < 0 && !suf) m = gap(1);
      if (m < 0 && !suf && !b[4]) m = 4;
      if (m < 0 && !suf) {
        const corners = [0, 2, 6, 8].filter((i) => !b[i]);
        if (corners.length) m = U.choose(corners);
      }
      if (m < 0) m = U.choose(free);
      return m;
    }
    place(i, who) {
      this.board[i] = who;
      FL.Audio.sfx(who === 1 ? 'schaakZet' : 'blob');
      const l = this.lineOf(who);
      if (l) {
        this.win = l;
        this.over = who === 1 ? 'won' : 'lost';
        this.endT = 0;
        FL.Audio.sfx(who === 1 ? 'fairyUnlock' : 'boom');
        if (who === 2) this.say('KIEKEBOE!');
        return;
      }
      if (this.board.every((v) => v)) { this.over = 'draw'; this.endT = 0; FL.Audio.sfx('menuBack'); return; }
      this.turn = who === 1 ? 2 : 1;
      if (this.turn === 2) {
        this.botT = U.rand(0.6, 1.1);
        if (Math.random() < 0.5) this.say(U.choose(['Hmm. Ei. Eh, ik bedoel: hmm.', 'Even kauwen...', 'Wacht, ik zie het!', 'Bart zou hier een ei neerleggen.', 'Kiekeboe... nee, nog niet.']));
      }
    }
    cellAt(x, y) {
      const cx = Math.floor((x - BKE_X) / CELL), cy = Math.floor((y - BKE_Y) / CELL);
      if (cx < 0 || cx > 2 || cy < 0 || cy > 2) return -1;
      return cy * 3 + cx;
    }
    choose(i) {
      if (this.board[i]) { FL.Audio.sfx('nomana'); this.say('Daar ligt al iets. Niet aankomen.'); return; }
      this.place(i, 1);
    }
    afterGame() {
      this.inGameTalk = true;
      if (this.over === 'won') {
        FL.Audio.sfx('fairyOpen');
        this.talk([{ t: 'Drie op een rij?! Dat is... kiekeboe voor mij. Goed gespeeld. Kies maar iets uit mijn schort.', menu: [
          { label: '750 goud', go: () => { this.inGameTalk = false; this.leave('goud'); } },
          { label: 'Twee flessen en een volle maag', go: () => { this.inGameTalk = false; this.leave('flessen'); } }
        ] }]);
        return;
      }
      FL.Audio.sfx('fairyFail');
      this.blunder = Math.min(0.9, this.blunder + 0.12);
      const lines = this.over === 'lost'
        ? [{ t: 'DRIE OP EEN RIJ!! GEHAKTBAL KIEKEBOE!!', big: true }, { t: 'Nog een potje. Ik heb toch niks te doen tot het avondeten.' }]
        : [{ t: 'Gelijkspel. Net een gehaktbal zonder ei: zonde van de moeite. NOG EEN!' }];
      this.talk(lines, () => this.newGame());
    }
    openConfirm() {
      const items = [{ label: 'Verder spelen', action: () => { this.confirm = null; } }];
      if (this.o.test) items.push({ label: 'Terug naar het titelscherm', action: () => { this.result = 'test'; this.finish(); } });
      else items.push({ label: 'Weglopen (later terugkomen)', action: () => { FL.Audio.sfx('ghostPop'); this.result = 'weg'; this.finish(); } });
      this.confirm = new FL.UI.Menu(items, { onBack: () => { this.confirm = null; } });
    }
    updateGame(dt) {
      if (this.over) {
        this.endT += dt;
        if (this.endT > 1.4) this.afterGame();
        return;
      }
      if (this.confirm) { this.confirm.update(dt); return; }
      if (this.turn === 2) {
        this.botT -= dt;
        if (this.botT <= 0) this.place(this.botMove(), 2);
        return;
      }
      const cx = this.cursor % 3, cy = Math.floor(this.cursor / 3);
      const mv = (dx, dy) => { this.cursor = U.clamp(cy + dy, 0, 2) * 3 + U.clamp(cx + dx, 0, 2); FL.Audio.sfx('menuMove'); };
      if (I.pressed('left')) mv(-1, 0);
      if (I.pressed('right')) mv(1, 0);
      if (I.pressed('up')) mv(0, -1);
      if (I.pressed('down')) mv(0, 1);
      if (I.pressed('confirm') || I.pressed('attack')) { this.choose(this.cursor); return; }
      const ms = FL.Game.mouse;
      if (ms && ms.moved) {
        const c = this.cellAt(ms.x, ms.y);
        if (c >= 0) this.cursor = c;
        ms.moved = false;
      }
      const click = FL.Game.consumeClickAt && FL.Game.consumeClickAt();
      if (click) {
        const c = this.cellAt(click.x, click.y);
        if (c >= 0) { this.cursor = c; this.choose(c); return; }
      }
      if (I.pressed('back') || I.pressed('pause')) this.openConfirm();
    }
    // jouw teken: twee gekruiste frietjes
    drawFries(g, x, y) {
      for (const d of [1, -1]) {
        for (let i = -11; i <= 11; i++) {
          g.fillStyle = OUT; g.fillRect(x + i - 2, y + i * d - 2, 5, 5);
        }
      }
      for (const d of [1, -1]) {
        for (let i = -11; i <= 11; i++) {
          g.fillStyle = Math.abs(i) > 9 ? '#c98a1e' : '#f6c945'; g.fillRect(x + i - 1, y + i * d - 1, 3, 3);
          if (Math.abs(i) <= 9) { g.fillStyle = '#fff1a8'; g.fillRect(x + i - 1, y + i * d - 1, 1, 1); }
        }
      }
    }
    // zijn teken: een opengesneden gehaktbal met het ei erin (kiekeboe)
    drawBal(g, x, y, peek) {
      const disc = (r, col) => {
        g.fillStyle = col;
        for (let dy = -r; dy <= r; dy++) {
          const hw = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)));
          g.fillRect(x - hw, y + dy, hw * 2 + 1, 1);
        }
      };
      disc(15, OUT); disc(14, '#7a4a2a'); disc(12, '#9a6238');
      g.fillStyle = '#5e3c1b';
      for (const [dx, dy] of [[-9, -6], [8, -8], [10, 5], [-7, 9], [2, -12], [-12, 2]]) g.fillRect(x + dx, y + dy, 2, 2);
      disc(9, '#f3efe2'); disc(8, '#ffffff');
      disc(4, '#f6a820'); disc(3, '#f6c431');
      g.fillStyle = '#fff6c0'; g.fillRect(x - 2, y - 2, 2, 2);
      if (peek) {
        // het ei kijkt je aan
        g.fillStyle = OUT;
        g.fillRect(x - 2, y, 1, 2); g.fillRect(x + 1, y, 1, 2);
        g.fillRect(x - 1, y + 3, 2, 1);
      }
    }
    drawGame(g) {
      g.fillStyle = '#16101e';
      g.fillRect(0, 0, 480, 270);
      for (let y = 0; y < 270; y += 18) for (let x = (y / 18) % 2 ? 0 : 18; x < 480; x += 36) { g.fillStyle = '#1c1426'; g.fillRect(x, y, 18, 18); }
      D.text(g, 'BOTER, KAAS EN EIEREN', 240, 8, { color: '#ffd23f', align: 'center' });
      // een geruit tafelkleed als bord
      D.panel(g, BKE_X - 10, BKE_Y - 10, CELL * 3 + 20, CELL * 3 + 20, { fill: '#5a3a1e', border: '#2a1a0e', hi: '#8a5a30' });
      for (let i = 0; i < 9; i++) {
        const x = BKE_X + (i % 3) * CELL, y = BKE_Y + Math.floor(i / 3) * CELL;
        g.fillStyle = OUT; g.fillRect(x, y, CELL, CELL);
        g.fillStyle = i % 2 ? '#e8dcb8' : '#f3efe2'; g.fillRect(x + 1, y + 1, CELL - 2, CELL - 2);
        g.fillStyle = i % 2 ? '#d8402a' : '#e88a7a';
        for (let k = 5; k < CELL - 2; k += 10) { g.fillRect(x + k, y + 1, 1, CELL - 2); g.fillRect(x + 1, y + k, CELL - 2, 1); }
        if (this.win && this.win.includes(i) && Math.floor(this.t * 6) % 2) { g.fillStyle = 'rgba(255,210,63,0.55)'; g.fillRect(x + 1, y + 1, CELL - 2, CELL - 2); }
        if (this.board[i] === 1) this.drawFries(g, x + CELL / 2, y + CELL / 2);
        else if (this.board[i] === 2) this.drawBal(g, x + CELL / 2, y + CELL / 2, !!(this.win && this.win.includes(i) && this.over === 'lost'));
      }
      if (this.phase === 'game' && this.turn === 1 && !this.over && !this.confirm) {
        const x = BKE_X + (this.cursor % 3) * CELL, y = BKE_Y + Math.floor(this.cursor / 3) * CELL;
        g.fillStyle = Math.floor(this.t * 4) % 2 ? '#ffd23f' : '#fff6c0';
        g.fillRect(x, y, CELL, 2); g.fillRect(x, y + CELL - 2, CELL, 2);
        g.fillRect(x, y, 2, CELL); g.fillRect(x + CELL - 2, y, 2, CELL);
      }
      // zijkant
      const sx = 372, w = 102;
      D.panel(g, sx, 24, w, 214, { style: 'stone' });
      let st;
      if (this.over === 'won') st = ['DRIE OP EEN RIJ!', '#9fe07a'];
      else if (this.over === 'lost') st = ['Kiekeboe...', '#ff8a6a'];
      else if (this.over === 'draw') st = ['Gelijkspel', '#c9b98a'];
      else if (this.turn === 1) st = ['Jij bent aan zet', '#ffd23f'];
      else st = ['Hij denkt' + '...'.slice(0, 1 + Math.floor(this.t * 3) % 3), '#c8c4d0'];
      D.text(g, st[0], sx + w / 2, 30, { color: st[1], align: 'center' });
      D.text(g, 'Potje ' + this.games, sx + w / 2, 41, { color: '#8a8090', align: 'center', outline: false });
      D.rule(g, sx + 4, sx + w - 4, 54);
      ['Jij: de frietjes.', 'Hij: de gehaktbal', '(met ei).', '', 'Drie op een rij', 'wint. Verlies of', 'gelijkspel? Dan', 'speel je gewoon', 'nog een potje.'].forEach((ln, i) => {
        D.text(g, ln, sx + 6, 60 + i * 10, { color: '#c8c4d0', outline: false });
      });
      this.drawMan(g, 72, 236, 2);
      this.drawBubble(g, 6, 152, 150, false);
      if (this.menu) {
        const n = this.menu.items.length;
        D.dim(g, 0.5);
        D.panel(g, 110, 100, 260, n * 16 + 34, { style: 'stone' });
        D.text(g, 'KIES JE BELONING', 240, 108, { color: '#ffd23f', align: 'center' });
        this.menu.draw(g, 240, 126, { lh: 16 });
      } else if (this.phase === 'talk' && this.bubbleDone && Math.floor(this.t * 2) % 2) {
        D.text(g, 'Enter', 72, 244, { color: '#f3efe2', align: 'center' });
      }
      if (this.over && this.endT > 0.2 && this.phase === 'game') {
        const txt = this.over === 'won' ? 'GEWONNEN!' : this.over === 'lost' ? 'KIEKEBOE!' : 'GELIJKSPEL';
        D.text(g, txt, BKE_X + CELL * 1.5, BKE_Y + CELL * 1.5 - 8, { color: this.over === 'won' ? '#9fe07a' : '#ff8a6a', align: 'center', scale: 2, shadow: '#111118' });
      }
      if (this.confirm) {
        D.dim(g, 0.6);
        D.panel(g, 150, 100, 180, 56, { style: 'stone' });
        this.confirm.draw(g, 240, 112, { lh: 14 });
      }
      D.text(g, 'Pijltjes + Enter of klikken: zet   Esc: menu', 240, 260, { color: '#6a6070', align: 'center' });
    }
  }

  FL.Spelletjes = { ManPanel, Blackjack, Bke, handTotal, newDeck };
})(window.FL = window.FL || {});
