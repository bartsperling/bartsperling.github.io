// Frietchinees Legacy — engine/audio.js
// Web Audio met twee lagen:
//  - echte opnames (oplevering 7): effecten, muziek per bioom en sfeerlussen van Freesound via Openverse
//    (CC0 / CC BY, zie data/audio-data.js en tools/audio/), ingebakken als base64-mp3 en eenmalig gedecodeerd;
//  - de procedurele synth-SFX en de chiptune-sequencer als terugval (en als keuze: Opties > Geluidsstijl).
(function (FL) {
  'use strict';

  const A = { ctx: null, ready: false, musicVol: 0.6, sfxVol: 0.8, ambVol: 0.6, nostalgic: false, recorded: true };
  let master, musicBus, sfxBus, ambBus, filter, comp, noiseBuf;
  const lastPlayed = {};

  A.init = function () {
    if (A.ctx) {
      if (A.ctx.state === 'suspended') A.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    A.ctx = new AC();
    const c = A.ctx;
    master = c.createGain();
    master.gain.value = 0.9;
    filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 20000;
    filter.Q.value = 0.7;
    comp = c.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.ratio.value = 4;
    musicBus = c.createGain();
    sfxBus = c.createGain();
    ambBus = c.createGain();
    musicBus.connect(master);
    sfxBus.connect(master);
    ambBus.connect(master);
    master.connect(filter);
    filter.connect(comp);
    comp.connect(c.destination);

    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    A.ready = true;
    A.applyVolumes();
    A.setNostalgic(A.nostalgic);
    Samples.decodeAll();
    if (Music.pending) {
      const p = Music.pending;
      Music.pending = null;
      Music.play(p);
    }
  };

  // Samen spelen (v1.3): het spelgeluid als spoor voor de stroom naar meespelers op afstand.
  A.captureTrack = function () {
    if (!A.ctx || !A.ctx.createMediaStreamDestination) return null;
    if (!A.streamDest) {
      A.streamDest = A.ctx.createMediaStreamDestination();
      comp.connect(A.streamDest);
    }
    return A.streamDest.stream.getAudioTracks()[0] || null;
  };

  A.setVolumes = function (music, sfx, amb) {
    A.musicVol = music;
    A.sfxVol = sfx;
    if (amb != null) A.ambVol = amb;
    A.applyVolumes();
  };
  A.applyVolumes = function () {
    if (!A.ready) return;
    const t = A.ctx.currentTime;
    musicBus.gain.setTargetAtTime(A.musicVol * 0.55, t, 0.05);
    sfxBus.gain.setTargetAtTime(A.sfxVol * 0.9, t, 0.05);
    ambBus.gain.setTargetAtTime(A.ambVol * 0.8, t, 0.05);
  };
  // Echte opnames of de chiptune-synth (Opties > Geluidsstijl). Wisselt de lopende muziek meteen om.
  A.setRecorded = function (on) {
    if (A.recorded === !!on) return;
    A.recorded = !!on;
    const cur = Music.current || Music.pending;
    if (cur) { Music.stop(); Music.play(cur); }
    Amb.stop(0.2);
    if (wantAmb && A.recorded) Amb.play(wantAmb);
  };
  // Gefilterde "oude radio"-audio voor de NOSTALGIC-trait.
  A.setNostalgic = function (on) {
    A.nostalgic = on;
    if (!A.ready) return;
    filter.frequency.setTargetAtTime(on ? 1900 : 20000, A.ctx.currentTime, 0.1);
    filter.Q.value = on ? 2.2 : 0.7;
  };

  // ---------- synth-bouwstenen ----------
  function tone(o) {
    const c = A.ctx;
    const t = o.at != null ? o.at : c.currentTime + (o.delay || 0);
    const osc = c.createOscillator();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(Math.max(1, o.f0), t);
    if (o.f1 && o.f1 !== o.f0) {
      if (o.curve === 'lin') osc.frequency.linearRampToValueAtTime(Math.max(1, o.f1), t + o.dur);
      else osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f1), t + o.dur);
    }
    if (o.detune) osc.detune.value = o.detune;
    const g = c.createGain();
    const v = Math.max(0.0002, o.vol || 0.2);
    const at = o.attack || 0.004;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + at);
    if (o.sustain) g.gain.setValueAtTime(v, t + Math.max(at, o.dur - o.sustain));
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    let last = osc;
    if (o.vib) {
      const lfo = c.createOscillator();
      const lg = c.createGain();
      lfo.frequency.value = o.vib.rate || 6;
      lg.gain.value = o.vib.depth || 10;
      lfo.connect(lg);
      lg.connect(osc.frequency);
      lfo.start(t);
      lfo.stop(t + o.dur + 0.05);
    }
    if (o.lp) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = o.lp;
      last.connect(f);
      last = f;
    }
    last.connect(g);
    g.connect(o.bus || sfxBus);
    osc.start(t);
    osc.stop(t + o.dur + 0.05);
  }

  function noise(o) {
    const c = A.ctx;
    const t = o.at != null ? o.at : c.currentTime + (o.delay || 0);
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = o.type || 'lowpass';
    f.frequency.setValueAtTime(o.f0 || 2000, t);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + o.dur);
    f.Q.value = o.q || 1;
    const g = c.createGain();
    const v = Math.max(0.0002, o.vol || 0.2);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (o.attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    if (o.trem) {
      const lfo = c.createOscillator();
      const lg = c.createGain();
      lfo.frequency.value = o.trem;
      lg.gain.value = v * 0.8;
      lfo.connect(lg);
      lg.connect(g.gain);
      lfo.start(t);
      lfo.stop(t + o.dur + 0.05);
    }
    src.connect(f);
    f.connect(g);
    g.connect(o.bus || sfxBus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + o.dur + 0.05);
  }

  // ---------- SFX-recepten ----------
  const SFX = {
    jump() { tone({ type: 'square', f0: 280, f1: 620, dur: 0.12, vol: 0.12 }); },
    djump() {
      tone({ type: 'square', f0: 420, f1: 940, dur: 0.12, vol: 0.11 });
      tone({ type: 'triangle', f0: 840, f1: 1300, dur: 0.1, vol: 0.08, delay: 0.03 });
    },
    land() { noise({ type: 'lowpass', f0: 700, f1: 150, dur: 0.08, vol: 0.22 }); },
    dash() {
      noise({ type: 'bandpass', f0: 1600, f1: 300, dur: 0.2, vol: 0.28, q: 1.4 });
      tone({ type: 'sawtooth', f0: 180, f1: 90, dur: 0.12, vol: 0.05 });
    },
    slash() {
      noise({ type: 'highpass', f0: 3200, f1: 900, dur: 0.12, vol: 0.2 });
      tone({ type: 'sawtooth', f0: 260, f1: 120, dur: 0.08, vol: 0.05 });
    },
    downslash() {
      noise({ type: 'bandpass', f0: 2400, f1: 500, dur: 0.12, vol: 0.2, q: 1.2 });
    },
    hit() {
      tone({ type: 'square', f0: 190, f1: 55, dur: 0.1, vol: 0.22 });
      noise({ type: 'lowpass', f0: 2600, f1: 400, dur: 0.06, vol: 0.18 });
    },
    crit() {
      SFX.hit();
      tone({ type: 'square', f0: 900, f1: 1500, dur: 0.12, vol: 0.12, delay: 0.02 });
      tone({ type: 'triangle', f0: 1500, f1: 2200, dur: 0.1, vol: 0.08, delay: 0.06 });
    },
    pogo() {
      tone({ type: 'square', f0: 480, f1: 1050, dur: 0.1, vol: 0.15 });
      tone({ type: 'triangle', f0: 1000, f1: 1600, dur: 0.09, vol: 0.09, delay: 0.02 });
    },
    hurt() {
      tone({ type: 'sawtooth', f0: 320, f1: 80, dur: 0.25, vol: 0.22 });
      noise({ type: 'lowpass', f0: 1800, f1: 200, dur: 0.18, vol: 0.18 });
    },
    death() {
      tone({ type: 'sawtooth', f0: 420, f1: 40, dur: 1.3, vol: 0.25 });
      tone({ type: 'square', f0: 210, f1: 30, dur: 1.3, vol: 0.12, delay: 0.12 });
      noise({ type: 'lowpass', f0: 900, f1: 80, dur: 1.0, vol: 0.15, delay: 0.1 });
    },
    coin() {
      tone({ type: 'square', f0: 988, dur: 0.06, vol: 0.09 });
      tone({ type: 'square', f0: 1319, dur: 0.16, vol: 0.09, delay: 0.06 });
    },
    menuMove() { tone({ type: 'square', f0: 660, dur: 0.045, vol: 0.07 }); },
    menuSelect() {
      tone({ type: 'square', f0: 880, f1: 1320, dur: 0.1, vol: 0.1 });
      tone({ type: 'triangle', f0: 1320, dur: 0.12, vol: 0.06, delay: 0.06 });
    },
    menuBack() { tone({ type: 'square', f0: 520, f1: 300, dur: 0.1, vol: 0.08 }); },
    nomana() {
      tone({ type: 'square', f0: 210, dur: 0.08, vol: 0.1 });
      tone({ type: 'square', f0: 150, dur: 0.12, vol: 0.1, delay: 0.09 });
    },
    fountain() {
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ type: 'triangle', f0: f, dur: 0.3, vol: 0.09, delay: i * 0.07 }));
      noise({ type: 'bandpass', f0: 3000, f1: 1500, dur: 0.6, vol: 0.06, q: 2 });
    },
    enemyDie() {
      tone({ type: 'square', f0: 520, f1: 90, dur: 0.22, vol: 0.14 });
      noise({ type: 'lowpass', f0: 2400, f1: 200, dur: 0.25, vol: 0.2 });
      tone({ type: 'triangle', f0: 1200, f1: 1800, dur: 0.08, vol: 0.06, delay: 0.12 });
    },
    blob() {
      tone({ type: 'sine', f0: 140, f1: 320, dur: 0.12, vol: 0.16, vib: { rate: 30, depth: 25 } });
      noise({ type: 'lowpass', f0: 600, f1: 200, dur: 0.08, vol: 0.08 });
    },
    bat() {
      for (let i = 0; i < 3; i++) tone({ type: 'square', f0: 2400 - i * 200, f1: 1600, dur: 0.03, vol: 0.04, delay: i * 0.05 });
    },
    guard() {
      tone({ type: 'sawtooth', f0: 110, f1: 70, dur: 0.3, vol: 0.12, lp: 900 });
      noise({ type: 'bandpass', f0: 600, dur: 0.15, vol: 0.06, q: 3 });
    },
    crash() {
      noise({ type: 'bandpass', f0: 1600, f1: 300, dur: 0.25, vol: 0.28, q: 0.8 });
      tone({ type: 'square', f0: 180, f1: 60, dur: 0.15, vol: 0.12 });
      for (let i = 0; i < 3; i++) noise({ type: 'highpass', f0: 3000, dur: 0.04, vol: 0.1, delay: 0.06 + i * 0.05 });
    },
    chest() {
      noise({ type: 'lowpass', f0: 900, f1: 300, dur: 0.15, vol: 0.18 });
      [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'square', f0: f, dur: 0.12, vol: 0.08, delay: 0.1 + i * 0.07 }));
      tone({ type: 'triangle', f0: 1568, dur: 0.35, vol: 0.07, delay: 0.38 });
    },
    clink() {
      tone({ type: 'square', f0: 1760, dur: 0.04, vol: 0.06 });
      tone({ type: 'triangle', f0: 2637, dur: 0.08, vol: 0.05, delay: 0.03 });
    },
    pickup() {
      [660, 880, 1320].forEach((f, i) => tone({ type: 'square', f0: f, dur: 0.07, vol: 0.08, delay: i * 0.05 }));
    },
    page() {
      noise({ type: 'bandpass', f0: 3500, f1: 1800, dur: 0.18, vol: 0.12, q: 1.5 });
      noise({ type: 'bandpass', f0: 2500, f1: 1200, dur: 0.12, vol: 0.08, q: 1.5, delay: 0.12 });
    },
    door() {
      noise({ type: 'lowpass', f0: 500, f1: 120, dur: 0.22, vol: 0.18 });
      tone({ type: 'sawtooth', f0: 90, f1: 60, dur: 0.18, vol: 0.06, lp: 600 });
    },
    teleport() {
      tone({ type: 'sine', f0: 220, f1: 1320, dur: 0.55, vol: 0.12, vib: { rate: 18, depth: 30 } });
      tone({ type: 'triangle', f0: 660, f1: 1980, dur: 0.4, vol: 0.06, delay: 0.12 });
      noise({ type: 'bandpass', f0: 2400, f1: 5200, dur: 0.5, vol: 0.05, q: 3 });
    },
    warp() {
      noise({ type: 'bandpass', f0: 600, f1: 3000, dur: 0.45, vol: 0.12, q: 2 });
      [392, 523, 659, 784].forEach((f, i) => tone({ type: 'triangle', f0: f, dur: 0.12, vol: 0.07, delay: i * 0.05 }));
    },
    bossDoor() {
      tone({ type: 'sawtooth', f0: 55, f1: 45, dur: 0.8, vol: 0.1, lp: 400 });
      noise({ type: 'lowpass', f0: 300, f1: 80, dur: 0.7, vol: 0.16 });
      tone({ type: 'triangle', f0: 110, f1: 104, dur: 1.0, vol: 0.07, delay: 0.15 });
    },
    talk() { tone({ type: 'square', f0: 300 + Math.random() * 200, dur: 0.035, vol: 0.04 }); },
    // v1.2: de dikke ruft van Patat Jap (lang, laag en ratelend, met een piepje op het eind) en een korte
    ruft() {
      tone({ type: 'sawtooth', f0: 96, f1: 46, dur: 2.0, vol: 0.3, lp: 520, vib: { rate: 34, depth: 22 } });
      tone({ type: 'square', f0: 72, f1: 38, dur: 1.8, vol: 0.15, lp: 380, vib: { rate: 27, depth: 16 }, delay: 0.05 });
      noise({ type: 'lowpass', f0: 560, f1: 140, dur: 2.0, vol: 0.32, trem: 31 });
      tone({ type: 'sawtooth', f0: 150, f1: 230, dur: 0.22, vol: 0.14, lp: 800, delay: 1.95 });
    },
    ruftje() {
      tone({ type: 'sawtooth', f0: 110, f1: 60, dur: 0.5, vol: 0.24, lp: 520, vib: { rate: 36, depth: 20 } });
      noise({ type: 'lowpass', f0: 520, f1: 160, dur: 0.5, vol: 0.24, trem: 33 });
    },
    // het dansje van de grootste fan van Yair en Marissa: een vrolijk deuntje van bijna twee tellen
    dansje() {
      const mel = [523, 659, 784, 659, 880, 784, 659, 784, 1047, 784, 880, 1047];
      mel.forEach((f, i) => {
        tone({ type: 'square', f0: f, dur: 0.11, vol: 0.07, delay: i * 0.16 });
        tone({ type: 'triangle', f0: f / 2, dur: 0.13, vol: 0.06, delay: i * 0.16 });
      });
      for (let i = 0; i < 6; i++) noise({ type: 'highpass', f0: 7000, dur: 0.03, vol: 0.05, delay: 0.16 + i * 0.32 });
    },
    hap() {
      noise({ type: 'bandpass', f0: 1800, f1: 500, dur: 0.12, vol: 0.3, q: 1.2 });
      tone({ type: 'square', f0: 220, f1: 90, dur: 0.1, vol: 0.16 });
      for (let i = 0; i < 3; i++) noise({ type: 'highpass', f0: 3200, dur: 0.05, vol: 0.14, delay: 0.16 + i * 0.13 });
    },
    bark() {
      tone({ type: 'sawtooth', f0: 520, f1: 260, dur: 0.09, vol: 0.12, lp: 1800 });
      tone({ type: 'sawtooth', f0: 560, f1: 280, dur: 0.09, vol: 0.12, lp: 1800, delay: 0.14 });
    },
    splat() { noise({ type: 'lowpass', f0: 1200, f1: 200, dur: 0.1, vol: 0.18 }); },
    shoot() {
      tone({ type: 'square', f0: 160, f1: 70, dur: 0.14, vol: 0.12 });
      noise({ type: 'lowpass', f0: 900, f1: 200, dur: 0.1, vol: 0.14 });
    },
    block() {
      tone({ type: 'square', f0: 1200, dur: 0.05, vol: 0.08 });
      tone({ type: 'square', f0: 1700, dur: 0.07, vol: 0.06, delay: 0.04 });
    },
    break() {
      noise({ type: 'lowpass', f0: 3000, f1: 200, dur: 0.35, vol: 0.3 });
      tone({ type: 'square', f0: 140, f1: 40, dur: 0.3, vol: 0.15 });
    },
    thunder() {
      noise({ type: 'lowpass', f0: 400, f1: 60, dur: 2.2, vol: 0.35, attack: 0.02 });
      noise({ type: 'lowpass', f0: 1800, f1: 200, dur: 0.5, vol: 0.2 });
    },
    banner() {
      tone({ type: 'triangle', f0: 392, dur: 0.18, vol: 0.08 });
      tone({ type: 'triangle', f0: 523, dur: 0.3, vol: 0.08, delay: 0.12 });
    },
    // ----- spreuken -----
    spell_frietwerpmes() {
      noise({ type: 'highpass', f0: 4000, f1: 1500, dur: 0.08, vol: 0.12 });
      tone({ type: 'sawtooth', f0: 1300, f1: 400, dur: 0.1, vol: 0.07 });
    },
    spell_bamischijf() {
      tone({ type: 'triangle', f0: 200, f1: 560, dur: 0.28, vol: 0.14, vib: { rate: 18, depth: 30 } });
      noise({ type: 'bandpass', f0: 900, dur: 0.2, vol: 0.08, q: 3 });
    },
    spell_sambalcirkel() {
      // Sissend frituurgeluid.
      noise({ type: 'highpass', f0: 5000, f1: 2500, dur: 0.7, vol: 0.16, trem: 23 });
      tone({ type: 'sawtooth', f0: 110, f1: 220, dur: 0.3, vol: 0.06 });
    },
    spell_bitterbalboemerang() {
      tone({ type: 'sine', f0: 300, f1: 720, dur: 0.35, vol: 0.14, vib: { rate: 12, depth: 40 } });
    },
    spell_breakdancezaag() {
      tone({ type: 'sawtooth', f0: 140, f1: 320, dur: 0.45, vol: 0.08, vib: { rate: 20, depth: 20 } });
      noise({ type: 'bandpass', f0: 1800, dur: 0.4, vol: 0.08, q: 4, trem: 16 });
    },
    spell_flesdoppenstorm() {
      for (let i = 0; i < 9; i++) {
        tone({ type: 'square', f0: 1800 + Math.random() * 1400, dur: 0.035, vol: 0.06, delay: i * 0.045 });
      }
    },
    spell_koudfrituurvet() {
      tone({ type: 'sine', f0: 1400, f1: 180, dur: 0.9, vol: 0.18 });
      tone({ type: 'triangle', f0: 2100, f1: 600, dur: 0.6, vol: 0.06, delay: 0.05 });
      noise({ type: 'highpass', f0: 6000, f1: 2000, dur: 0.8, vol: 0.08 });
    },
    spell_mayowaaier() {
      for (let i = 0; i < 5; i++) tone({ type: 'square', f0: 640 - i * 40, f1: 300, dur: 0.07, vol: 0.07, delay: i * 0.03 });
    },
    spell_sambalvuur() {
      noise({ type: 'bandpass', f0: 900, f1: 300, dur: 0.22, vol: 0.2, q: 0.8 });
      tone({ type: 'sawtooth', f0: 160, f1: 70, dur: 0.18, vol: 0.07 });
    },

    // ----- klasse-talenten (oplevering 3) -----
    shieldUp() {
      tone({ type: 'square', f0: 520, f1: 760, dur: 0.06, vol: 0.08 });
      noise({ type: 'highpass', f0: 5000, dur: 0.05, vol: 0.06 });
    },
    shieldBlock() {
      // een dikke "BONK" op een pannendeksel
      tone({ type: 'triangle', f0: 880, f1: 620, dur: 0.35, vol: 0.18, vib: { rate: 30, depth: 12 } });
      tone({ type: 'square', f0: 220, f1: 110, dur: 0.08, vol: 0.12 });
      noise({ type: 'highpass', f0: 6000, f1: 3000, dur: 0.12, vol: 0.1 });
    },
    shout() {
      // LEKKEL!!: twee rauwe brullen met een lage dreun
      tone({ type: 'sawtooth', f0: 180, f1: 330, dur: 0.18, vol: 0.2, lp: 1600 });
      tone({ type: 'sawtooth', f0: 330, f1: 150, dur: 0.4, vol: 0.2, delay: 0.16, lp: 1400, vib: { rate: 22, depth: 25 } });
      tone({ type: 'sine', f0: 90, f1: 40, dur: 0.5, vol: 0.28 });
      noise({ type: 'lowpass', f0: 1200, f1: 100, dur: 0.6, vol: 0.2 });
    },
    mistOn() {
      noise({ type: 'bandpass', f0: 600, f1: 2400, dur: 0.4, vol: 0.14, q: 2 });
      tone({ type: 'sine', f0: 700, f1: 300, dur: 0.35, vol: 0.06 });
    },
    mistOff() {
      noise({ type: 'bandpass', f0: 2400, f1: 600, dur: 0.25, vol: 0.12, q: 2 });
      tone({ type: 'sine', f0: 300, f1: 700, dur: 0.2, vol: 0.06 });
    },
    wokflits() {
      noise({ type: 'highpass', f0: 7000, f1: 1500, dur: 0.14, vol: 0.18 });
      tone({ type: 'square', f0: 1500, f1: 200, dur: 0.12, vol: 0.07 });
    },
    lamp() {
      tone({ type: 'square', f0: 1200, dur: 0.03, vol: 0.06 });
      tone({ type: 'square', f0: 900, dur: 0.03, vol: 0.05, delay: 0.04 });
    },
    convert() {
      for (let i = 0; i < 6; i++) tone({ type: 'sine', f0: 300 + i * 120, dur: 0.08, vol: 0.07, delay: i * 0.04 });
      noise({ type: 'bandpass', f0: 3000, dur: 0.3, vol: 0.06, q: 6 });
    },
    lichGrow() {
      tone({ type: 'triangle', f0: 440, f1: 660, dur: 0.12, vol: 0.06 });
    },
    flame() {
      noise({ type: 'bandpass', f0: 700, f1: 400, dur: 0.12, vol: 0.12, q: 0.7 });
    },
    cheddar() {
      tone({ type: 'sawtooth', f0: 260, f1: 520, dur: 0.2, vol: 0.1, vib: { rate: 16, depth: 20 } });
      noise({ type: 'bandpass', f0: 1100, f1: 500, dur: 0.3, vol: 0.12, q: 1.5 });
    },
    corgi() {
      tone({ type: 'square', f0: 900, f1: 1300, dur: 0.06, vol: 0.07 });
      tone({ type: 'square', f0: 1000, f1: 1400, dur: 0.06, vol: 0.07, delay: 0.09 });
    },

    // ----- traits -----
    fart() {
      // Bamigas (IBS): een lage, borrelende pruttel
      tone({ type: 'sawtooth', f0: 95, f1: 55, dur: 0.45, vol: 0.18, lp: 420, vib: { rate: 34, depth: 22 } });
      noise({ type: 'lowpass', f0: 420, f1: 120, dur: 0.4, vol: 0.14, trem: 28 });
    },
    bleep() {
      // censuurpiep voor COPROLALIA
      tone({ type: 'sine', f0: 1000, dur: 0.32, vol: 0.12 });
    },
    ghost() {
      tone({ type: 'sine', f0: 420, f1: 300, dur: 0.8, vol: 0.06, vib: { rate: 6, depth: 30 } });
      tone({ type: 'sine', f0: 630, f1: 460, dur: 0.8, vol: 0.04, vib: { rate: 5, depth: 30 } });
    },
    ghostPop() {
      noise({ type: 'bandpass', f0: 1800, f1: 4000, dur: 0.18, vol: 0.1, q: 3 });
      tone({ type: 'sine', f0: 900, f1: 1800, dur: 0.15, vol: 0.06 });
    },

    // ----- stamboom -----
    heirPick() {
      [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'square', f0: f, dur: 0.14, vol: 0.08, delay: i * 0.08 }));
      tone({ type: 'triangle', f0: 262, dur: 0.5, vol: 0.08, delay: 0.24 });
    },
    pageTurn() {
      noise({ type: 'bandpass', f0: 2600, f1: 1200, dur: 0.12, vol: 0.08, q: 1.2 });
    },

    // ----- vijanden van oplevering 4 -----
    stink() {
      noise({ type: 'lowpass', f0: 500, f1: 180, dur: 0.35, vol: 0.12, trem: 22 });
      tone({ type: 'sawtooth', f0: 90, f1: 70, dur: 0.3, vol: 0.05 });
    },
    stinkThrow() { tone({ type: 'square', f0: 160, f1: 120, dur: 0.18, vol: 0.06, trem: 14 }); },
    drip() {
      tone({ type: 'sine', f0: 1400, f1: 700, dur: 0.08, vol: 0.12 });
      tone({ type: 'sine', f0: 1800, f1: 900, dur: 0.06, vol: 0.08, delay: 0.1 });
    },
    splatBig() {
      noise({ type: 'lowpass', f0: 1600, f1: 120, dur: 0.25, vol: 0.28 });
      tone({ type: 'sine', f0: 220, f1: 60, dur: 0.18, vol: 0.14 });
    },
    mimic() {
      tone({ type: 'sawtooth', f0: 140, f1: 60, dur: 0.35, vol: 0.18 });
      noise({ type: 'bandpass', f0: 900, f1: 300, dur: 0.3, vol: 0.18, q: 2 });
      tone({ type: 'square', f0: 500, f1: 180, dur: 0.12, vol: 0.08, delay: 0.05 });
    },
    mimicChomp() {
      noise({ type: 'highpass', f0: 2400, f1: 1200, dur: 0.05, vol: 0.14 });
      tone({ type: 'square', f0: 260, f1: 140, dur: 0.06, vol: 0.08 });
    },
    pepper() {
      tone({ type: 'square', f0: 700, f1: 1300, dur: 0.08, vol: 0.08 });
      tone({ type: 'square', f0: 900, f1: 1500, dur: 0.08, vol: 0.08, delay: 0.09 });
    },
    hiss() { noise({ type: 'highpass', f0: 5000, f1: 3000, dur: 0.45, vol: 0.14 }); },
    boom() {
      noise({ type: 'lowpass', f0: 2400, f1: 60, dur: 0.6, vol: 0.4 });
      tone({ type: 'sine', f0: 120, f1: 30, dur: 0.5, vol: 0.3 });
      tone({ type: 'sawtooth', f0: 90, f1: 40, dur: 0.3, vol: 0.12 });
    },
    caw() {
      tone({ type: 'sawtooth', f0: 900, f1: 600, dur: 0.12, vol: 0.1, lp: 2400 });
      tone({ type: 'sawtooth', f0: 820, f1: 520, dur: 0.14, vol: 0.09, delay: 0.14, lp: 2400 });
    },
    golemRaise() {
      tone({ type: 'sawtooth', f0: 60, f1: 120, dur: 0.6, vol: 0.12, lp: 600 });
      noise({ type: 'lowpass', f0: 300, f1: 700, dur: 0.6, vol: 0.08 });
    },
    golemSlam() {
      noise({ type: 'lowpass', f0: 1200, f1: 40, dur: 0.7, vol: 0.45 });
      tone({ type: 'sine', f0: 90, f1: 28, dur: 0.6, vol: 0.35 });
    },
    // ----- eindbazen (oplevering 6) -----
    bossRoar() {
      tone({ type: 'sawtooth', f0: 70, f1: 140, dur: 0.35, vol: 0.18, lp: 900, vib: { rate: 18, depth: 20 } });
      tone({ type: 'sawtooth', f0: 140, f1: 55, dur: 0.8, vol: 0.2, delay: 0.3, lp: 800, vib: { rate: 26, depth: 30 } });
      noise({ type: 'lowpass', f0: 900, f1: 80, dur: 1.0, vol: 0.25 });
    },
    bossIntro() {
      tone({ type: 'square', f0: 110, dur: 0.25, vol: 0.12, lp: 1200 });
      tone({ type: 'square', f0: 104, dur: 0.25, vol: 0.12, lp: 1200, delay: 0.28 });
      tone({ type: 'square', f0: 98, dur: 0.9, vol: 0.14, lp: 1200, delay: 0.56, vib: { rate: 6, depth: 4 } });
      noise({ type: 'lowpass', f0: 600, f1: 60, dur: 1.4, vol: 0.18 });
    },
    bossWin() {
      const notes = [523, 659, 784, 1047, 784, 1047];
      notes.forEach((f, i) => tone({ type: 'square', f0: f, dur: i === notes.length - 1 ? 0.6 : 0.12, vol: 0.09, delay: i * 0.12, lp: 3200 }));
      tone({ type: 'triangle', f0: 131, dur: 1.2, vol: 0.2 });
    },
    schaakZet() {
      tone({ type: 'triangle', f0: 520, f1: 380, dur: 0.05, vol: 0.14 });
      noise({ type: 'bandpass', f0: 1800, f1: 1200, dur: 0.04, vol: 0.12, q: 3 });
    },
    mannetje() { tone({ type: 'square', f0: 900 + Math.random() * 300, dur: 0.035, vol: 0.05, lp: 3000 }); },
    saltShake() { noise({ type: 'highpass', f0: 6000, f1: 4000, dur: 0.5, vol: 0.07, trem: 30 }); },
    saltShot() {
      noise({ type: 'highpass', f0: 4000, f1: 2000, dur: 0.12, vol: 0.12 });
      tone({ type: 'square', f0: 600, f1: 300, dur: 0.06, vol: 0.06 });
    },

    // ----- vallen -----
    vorkWarn() { noise({ type: 'bandpass', f0: 3200, f1: 2800, dur: 0.3, vol: 0.08, q: 4, trem: 40 }); },
    vorkUp() {
      noise({ type: 'highpass', f0: 3600, f1: 1800, dur: 0.12, vol: 0.18 });
      tone({ type: 'square', f0: 1200, f1: 1600, dur: 0.06, vol: 0.06 });
    },
    clink() { tone({ type: 'triangle', f0: 1900, f1: 1500, dur: 0.07, vol: 0.06 }); },
    bubble() {
      for (let i = 0; i < 4; i++) tone({ type: 'sine', f0: 300 + i * 90, f1: 600 + i * 90, dur: 0.06, vol: 0.06, delay: i * 0.1 });
    },
    vetSpray() {
      noise({ type: 'bandpass', f0: 1800, f1: 900, dur: 0.9, vol: 0.18, q: 0.8 });
      noise({ type: 'highpass', f0: 5000, f1: 3000, dur: 0.9, vol: 0.06 });
    },

    // ----- uitdagingskisten en runen -----
    fairyHum() {
      tone({ type: 'triangle', f0: 523, dur: 0.18, vol: 0.06 });
      tone({ type: 'triangle', f0: 784, dur: 0.18, vol: 0.06, delay: 0.12 });
      tone({ type: 'triangle', f0: 1047, dur: 0.25, vol: 0.05, delay: 0.24 });
    },
    fairyUnlock() {
      [659, 831, 988, 1319].forEach((f, i) => tone({ type: 'square', f0: f, dur: 0.1, vol: 0.06, delay: i * 0.06 }));
    },
    fairyOpen() {
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ type: 'triangle', f0: f, dur: 0.22, vol: 0.09, delay: i * 0.07 }));
      noise({ type: 'highpass', f0: 6000, f1: 9000, dur: 0.6, vol: 0.05, delay: 0.1 });
    },
    fairyFail() {
      [392, 330, 262, 196].forEach((f, i) => tone({ type: 'square', f0: f, dur: 0.18, vol: 0.08, delay: i * 0.12 }));
      noise({ type: 'lowpass', f0: 800, f1: 100, dur: 0.4, vol: 0.12, delay: 0.4 });
    },
    portretWake() {
      // krakende lijst, en een fluisterend akkoord van verkeerde tonen
      noise({ type: 'bandpass', f0: 300, f1: 900, dur: 0.5, vol: 0.12, q: 4 });
      [233, 247, 349].forEach((f, i) => tone({ type: 'triangle', f0: f, f1: f * 0.97, dur: 0.7, vol: 0.05, delay: 0.1 + i * 0.05 }));
    },
    portretCharge() {
      tone({ type: 'sawtooth', f0: 180, f1: 520, dur: 0.35, vol: 0.08 });
      noise({ type: 'highpass', f0: 2000, f1: 5000, dur: 0.3, vol: 0.06 });
    },
    buy() {
      // kassa van Snackbar Lekkel
      tone({ type: 'square', f0: 1320, dur: 0.06, vol: 0.07 });
      tone({ type: 'square', f0: 1760, dur: 0.1, vol: 0.07, delay: 0.07 });
      noise({ type: 'highpass', f0: 5000, f1: 7000, dur: 0.15, vol: 0.05, delay: 0.05 });
    },
    build() {
      // hamerslagen en een triomfantelijk akkoord: het landgoed groeit
      for (let i = 0; i < 3; i++) noise({ type: 'bandpass', f0: 1400, f1: 600, dur: 0.06, vol: 0.16, q: 3, delay: i * 0.11 });
      [392, 494, 587, 784].forEach((f, i) => tone({ type: 'triangle', f0: f, dur: 0.3, vol: 0.07, delay: 0.34 + i * 0.05 }));
    },
    toll() {
      for (let i = 0; i < 6; i++) tone({ type: 'square', f0: 1800 + (i % 3) * 240, dur: 0.04, vol: 0.05, delay: i * 0.05 });
      tone({ type: 'sawtooth', f0: 110, f1: 70, dur: 0.6, vol: 0.12, delay: 0.32 });
    },
    rune() {
      tone({ type: 'sine', f0: 880, f1: 1760, dur: 0.5, vol: 0.08, delay: 0.3 });
      tone({ type: 'triangle', f0: 1320, dur: 0.6, vol: 0.06, delay: 0.45 });
    }
  };

  // ---------- echte opnames ----------
  // Per spelgeluid hoe hard en hoe gevarieerd de opname klinkt (rate = toonhoogte, var = willekeurige variatie).
  const SAMPLE_MIX = {
    hit: { vol: 0.75, var: 0.08 }, crit: { vol: 0.95, var: 0.05 }, slash: { vol: 0.55, var: 0.1 }, downslash: { vol: 0.55, rate: 0.85, var: 0.06 },
    wokflits: { vol: 0.6, rate: 1.2 }, hurt: { vol: 0.8, var: 0.06 }, land: { vol: 0.45, var: 0.1 }, dash: { vol: 0.55, var: 0.08 },
    coin: { vol: 0.42, var: 0.12 }, toll: { vol: 0.8 }, buy: { vol: 0.7 }, chest: { vol: 0.75 }, door: { vol: 0.6, var: 0.06 },
    bossDoor: { vol: 0.95 }, break: { vol: 0.75, var: 0.08 }, crash: { vol: 0.8, var: 0.06 }, boom: { vol: 0.95, var: 0.05 },
    enemyDie: { vol: 0.7, var: 0.1 }, splat: { vol: 0.6, var: 0.12 }, splatBig: { vol: 0.8, var: 0.06 }, blob: { vol: 0.45, var: 0.15 },
    drip: { vol: 0.5, var: 0.15 }, bat: { vol: 0.5, var: 0.08 }, bark: { vol: 0.7, var: 0.08 }, corgi: { vol: 0.65, rate: 1.15, var: 0.08 },
    cheddar: { vol: 0.75, rate: 0.95 }, caw: { vol: 0.6, var: 0.08 }, fart: { vol: 0.8, var: 0.1 }, flame: { vol: 0.7, var: 0.08 },
    hiss: { vol: 0.55 }, vetSpray: { vol: 0.65, rate: 1.1 }, thunder: { vol: 0.9 }, teleport: { vol: 0.65 }, warp: { vol: 0.6, rate: 1.15 },
    pickup: { vol: 0.6 }, page: { vol: 0.6, var: 0.06 }, pageTurn: { vol: 0.55, var: 0.06 }, bossRoar: { vol: 1.0, var: 0.06 },
    golemSlam: { vol: 0.95, var: 0.05 }, saltShake: { vol: 0.6 }, block: { vol: 0.7, var: 0.06 }, shieldBlock: { vol: 0.85, rate: 0.9 },
    guard: { vol: 0.55, var: 0.08 }, schaakZet: { vol: 0.8, var: 0.08 }, ghostPop: { vol: 0.7 }, mimicChomp: { vol: 0.8, var: 0.06 },
    build: { vol: 0.75 }, rune: { vol: 0.65 }, shoot: { vol: 0.5, var: 0.12 }, bubble: { vol: 0.55, var: 0.1 }, banner: { vol: 0.55 },
    portretWake: { vol: 0.85 }, ghost: { vol: 0.6, var: 0.08 }, golemRaise: { vol: 0.8 }, vorkUp: { vol: 0.6, var: 0.08 }
  };
  const b64 = (s) => {
    const bin = atob(s), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u.buffer;
  };
  const Samples = {
    sfx: {}, music: {}, amb: {}, started: false,
    decodeAll() {
      const D = FL.AudioData;
      if (this.started || !D || !A.ctx) return;
      this.started = true;
      const dec = (str, done) => {
        try { A.ctx.decodeAudioData(b64(str), done, () => {}); } catch (e) { /* kapotte opname: synth blijft */ }
      };
      for (const k in D.sfx) dec(D.sfx[k], (buf) => { this.sfx[k] = buf; });
      for (const k in D.amb) dec(D.amb[k], (buf) => { this.amb[k] = buf; if (Amb.want === k && !Amb.src) Amb.play(k); });
      for (const k in D.music) dec(D.music[k], (buf) => { this.music[k] = buf; if (Music.waiting === k) { Music.waiting = null; Music.current = null; Music.play(k); } });
    },
    has(name) { return A.recorded && !!(FL.AudioData && FL.AudioData.map[name] && this.sfx[FL.AudioData.map[name]]); },
    play(name) {
      const buf = this.sfx[FL.AudioData.map[name]];
      const m = SAMPLE_MIX[name] || {};
      const c = A.ctx;
      const src = c.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = (m.rate || 1) * (1 + (Math.random() * 2 - 1) * (m.var || 0.04)) * (A.nostalgic ? 0.94 : 1);
      const g = c.createGain();
      g.gain.value = m.vol == null ? 0.7 : m.vol;
      src.connect(g);
      g.connect(sfxBus);
      src.start();
    }
  };
  A.samplesReady = () => Object.keys(Samples.sfx).length;

  A.sfx = function (name) {
    if (!A.ready || A.sfxVol <= 0) return;
    const now = A.ctx.currentTime;
    if (lastPlayed[name] && now - lastPlayed[name] < 0.03) return;
    lastPlayed[name] = now;
    if (Samples.has(name)) { Samples.play(name); return; }
    const f = SFX[name];
    if (f) f();
  };
  A.hasSfx = (name) => !!SFX[name];

  // ---------- sfeerlussen per gebied (wind in het slot, golven bij de fjord, druppels in de gevangenis ...) ----------
  const Amb = {
    want: null, cur: null, src: null, gain: null,
    play(name) {
      this.want = name;
      if (!A.ready || !A.recorded) return;
      if (this.cur === name && this.src) return;
      const buf = Samples.amb[name];
      this.stop(1.2);
      this.want = name;
      if (!buf) return;
      const c = A.ctx, t = c.currentTime;
      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(1, t + 1.5);
      src.connect(g);
      g.connect(ambBus);
      src.start(t, Math.random() * buf.duration);
      this.src = src;
      this.gain = g;
      this.cur = name;
    },
    stop(fade) {
      if (this.src) {
        const c = A.ctx, t = c.currentTime, s = this.src, g = this.gain;
        g.gain.cancelScheduledValues(t);
        g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (fade || 0.6));
        s.stop(t + (fade || 0.6) + 0.05);
      }
      this.src = null;
      this.gain = null;
      this.cur = null;
      this.want = null;
    }
  };
  let wantAmb = null;   // welke sfeer er hoort te klinken (ook als hij nog decodeert of de chiptune-stijl aan staat)
  A.playAmbience = (name) => { wantAmb = name || null; if (!name) Amb.stop(1.2); else Amb.play(name); };
  A.stopAmbience = () => { wantAmb = null; Amb.stop(0.8); };
  A.ambience = () => Amb.cur;

  // ---------- muziek-sequencer ----------
  const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  function freq(n) {
    const m = /^([A-G][#b]?)(-?\d)$/.exec(n);
    if (!m) return 0;
    const midi = (parseInt(m[2], 10) + 1) * 12 + NOTE[m[1]];
    return 440 * Math.pow(2, (midi - 69) / 12);
  }
  function parse(str) {
    const tok = str.trim().split(/\s+/);
    const ev = [];
    for (let i = 0; i < tok.length; i++) {
      const t = tok[i];
      if (t === '.' || t === '-') { ev.push(null); continue; }
      let len = 1;
      while (tok[i + len] === '-') len++;
      ev.push({ n: t, len });
    }
    return ev;
  }

  // Tracks: elk kanaal loopt zijn eigen patroonlengte (16-den).
  const TRACKS = {
    title: {
      bpm: 84,
      channels: [
        { inst: 'triangle', vol: 0.05, pat: 'A3 C4 E4 A4 E4 C4 A3 C4 E4 A4 E4 C4 A3 C4 E4 C4 F3 A3 C4 F4 C4 A3 F3 A3 C4 F4 C4 A3 F3 A3 C4 A3 C4 E4 G4 C5 G4 E4 C4 E4 G4 C5 G4 E4 C4 E4 G4 E4 G3 B3 D4 G4 D4 B3 G3 B3 D4 G4 D4 B3 E4 D4 B3 G3' },
        { inst: 'triangle', vol: 0.15, pat: 'A2 - - - - - - - A2 - - - E2 - - - F2 - - - - - - - F2 - - - C3 - - - C3 - - - - - - - C3 - - - G2 - - - G2 - - - - - - - G2 - - - B2 - - -' },
        { inst: 'square', vol: 0.028, lp: 2600, pat: 'E5 - - - - - - - D5 - - - C5 - - - C5 - - - - - - - A4 - - - - - - - E5 - - - G5 - - - - - - - E5 - - - D5 - - - - - - - B4 - - - - - - -' },
        { inst: 'drums', vol: 0.5, pat: 'k . . . . . . . h . . . k . h .' }
      ]
    },
    castle: {
      bpm: 116,
      channels: [
        { inst: 'square', vol: 0.05, lp: 1500, pat: 'D2 . D3 D2 . D3 D2 D3 D2 . D3 D2 . D3 C3 D3 Bb1 . Bb2 Bb1 . Bb2 Bb1 Bb2 Bb1 . Bb2 Bb1 . Bb2 A2 Bb2 G1 . G2 G1 . G2 G1 G2 G1 . G2 G1 . G2 F2 G2 A1 . A2 A1 . A2 A1 A2 A1 . A2 A1 C#3 - E3 -' },
        { inst: 'square', vol: 0.035, lp: 2800, pat: 'D5 - - - A4 - - - D5 - E5 - F5 - - - E5 - D5 - C5 - - - Bb4 - - - - - - - G4 - - - Bb4 - D5 - G5 - - - F5 - E5 - E5 - - - C#5 - - - A4 - - - - - - -' },
        { inst: 'triangle', vol: 0.03, pat: 'F4 A4 D5 A4 F4 A4 D5 A4 F4 A4 D5 A4 F4 A4 D5 A4 F4 Bb4 D5 Bb4 F4 Bb4 D5 Bb4 F4 Bb4 D5 Bb4 F4 Bb4 D5 Bb4 D4 G4 Bb4 G4 D4 G4 Bb4 G4 D4 G4 Bb4 G4 D4 G4 Bb4 G4 E4 A4 C#5 A4 E4 A4 C#5 A4 E4 A4 C#5 A4 E4 G4 A4 C#5' },
        { inst: 'drums', vol: 0.5, pat: 'k . h . s . h k k . h . s . h h' }
      ]
    },
    death: {
      bpm: 66,
      channels: [
        { inst: 'triangle', vol: 0.08, pat: 'A4 - - - C5 - - - E5 - - - D5 - - - C5 - - - B4 - - - A4 - - - - - - - F4 - - - A4 - - - C5 - - - B4 - - - G#4 - - - - - - - - - - - - - - -' },
        { inst: 'triangle', vol: 0.13, pat: 'A2 - - - - - - - - - - - - - - - F2 - - - - - - - - - - - - - - - D2 - - - - - - - - - - - - - - - E2 - - - - - - - - - - - - - - -' },
        { inst: 'square', vol: 0.018, lp: 1400, pat: 'E4 . . . . . . . . . . . . . . . C4 . . . . . . . . . . . . . . . F4 . . . . . . . . . . . . . . . E4 . . . . . . . G#3 . . . . . . .' }
      ]
    }
  };
  // De Frietofjord: zeemanslied in A-dorisch met accordeon-arpeggio's.
  TRACKS.fjord = {
    bpm: 104,
    channels: [
      { inst: 'triangle', vol: 0.14, pat: 'A2 - - - E3 - - - A2 - - - E3 - - - F2 - - - C3 - - - G2 - - - D3 - - - A2 - - - E3 - - - C3 - - - G2 - - - D3 - - - A2 - - - E2 - - - E3 - - -' },
      { inst: 'square', vol: 0.03, lp: 2200, pat: 'A4 - - C5 E5 - D5 - C5 - B4 - A4 - - - F4 - A4 - C5 - B4 A4 G4 - - - B4 - D5 - E5 - - - A4 - C5 - E5 - G5 - F5 - E5 D5 C5 - - - B4 - - - A4 - - - - - - -' },
      { inst: 'triangle', vol: 0.03, pat: 'A3 C4 E4 C4 A3 C4 E4 C4 F3 A3 C4 A3 G3 B3 D4 B3' },
      { inst: 'drums', vol: 0.45, pat: 'k . . h s . k . k . h . s . h .' }
    ]
  };
  // De Frituurpsychose-Tempel: E-frygisch, arpeggio's van 24 tegen een bas van 32 stappen.
  TRACKS.tempel = {
    bpm: 92,
    channels: [
      { inst: 'square', vol: 0.05, lp: 900, pat: 'E2 - - E2 F2 - - - E2 - - E2 G2 - F2 - E2 - - E2 F2 - - - D2 - - - C2 - D2 -' },
      { inst: 'triangle', vol: 0.035, pat: 'E4 G4 B4 E5 B4 G4 F4 A4 C5 F5 C5 A4 E4 G#4 B4 E5 B4 G#4 D4 F4 A4 D5 A4 F4' },
      { inst: 'sine', vol: 0.05, pat: 'B4 - - - C5 - - - B4 - A4 - G#4 - - - - - - - F4 - - - E4 - F4 - G#4 - - - - - - - - - - -' },
      { inst: 'drums', vol: 0.4, pat: 'k . . h . . s . k . h . . s . h' }
    ]
  };
  // De Frikandellengevangenis: traag C-mineur met druppels en een verre deurklap.
  TRACKS.gevangenis = {
    bpm: 72,
    channels: [
      { inst: 'triangle', vol: 0.15, pat: 'C2 - - - - - - - - - - - G1 - - - Ab1 - - - - - - - - - - - G1 - - -' },
      { inst: 'square', vol: 0.02, lp: 1800, pat: 'G5 . . . . . . . . . Eb5 . . . . . . . . . . . . . D5 . . . . . . . . . . . . . . . C6 . . . . . . . . . . . .' },
      { inst: 'triangle', vol: 0.06, pat: 'C4 - - - Eb4 - - - D4 - - - - - - - B3 - - - C4 - - - G3 - - - - - - - Ab3 - - - G3 - - - F3 - - - Eb3 - - - D3 - - - - - - - B2 - - - - - - -' },
      { inst: 'drums', vol: 0.5, pat: 'k . . . . . . . . . o . . . . . k . . . . . . . . . . . . . h .' }
    ]
  };
  // Het voorhof van Snackbar Lekkel: een vrolijke frituurmars in G-majeur (de rust voor het kasteel).
  TRACKS.manor = {
    bpm: 108,
    channels: [
      { inst: 'triangle', vol: 0.14, pat: 'G2 - - - D3 - - - G2 - - - D3 - - - C3 - - - G2 - - - D3 - - - A2 - - - G2 - - - D3 - - - E2 - - - B2 - - - C3 - - - D3 - - - G2 - - - D2 - - -' },
      { inst: 'square', vol: 0.032, lp: 2400, pat: 'B4 - D5 - G5 - - - F#5 - E5 - D5 - - - C5 - E5 - A5 - G5 - F#5 - - - - - - - B4 - D5 - G5 - - - A5 - B5 - G5 - - - E5 - C5 - A4 - F#5 - G5 - - - - - - -' },
      { inst: 'triangle', vol: 0.03, pat: 'G4 B4 D5 B4 G4 B4 D5 B4 C5 E5 G5 E5 D5 F#5 A5 F#5' },
      { inst: 'drums', vol: 0.42, pat: 'k . h . s . h . k k h . s . h h' }
    ]
  };
  // Baasgevecht van de Vettige Vier: opgejaagde D-mineur met dubbele bas.
  TRACKS.boss = {
    bpm: 148,
    channels: [
      { inst: 'square', vol: 0.055, lp: 1300, pat: 'D2 D2 D3 D2 D2 D3 D2 C3 D2 D2 D3 D2 F2 F3 E2 E3 Bb1 Bb1 Bb2 Bb1 Bb1 Bb2 Bb1 A2 C2 C2 C3 C2 C#2 C#3 E2 C#3' },
      { inst: 'square', vol: 0.035, lp: 3000, pat: 'D5 - - - A4 - D5 - F5 - E5 - D5 - C#5 - D5 - - - - - - - A5 - G5 - F5 - E5 - F5 - - - D5 - - - Bb4 - - - C5 - D5 - E5 - - - C#5 - - - A4 - - - - - - -' },
      { inst: 'triangle', vol: 0.03, pat: 'D4 F4 A4 D5 A4 F4 D4 F4 Bb3 D4 F4 Bb4 C4 E4 G4 C#5' },
      { inst: 'drums', vol: 0.55, pat: 'k . h k s . h . k k h . s . h s' }
    ]
  };
  // De bunker van Patat Jap: duistere mars in C-mineur, steeds dreigender.
  TRACKS.finale = {
    bpm: 132,
    channels: [
      { inst: 'sawtooth', vol: 0.04, lp: 900, pat: 'C2 . C2 C2 . C2 Eb2 . C2 . C2 C2 . C2 G1 . Ab1 . Ab1 Ab1 . Ab1 G1 . Ab1 . Ab1 Ab1 . Bb1 B1 .' },
      { inst: 'square', vol: 0.035, lp: 2600, pat: 'C5 - - - Eb5 - - - G5 - - - F5 - Eb5 - D5 - - - - - - - B4 - - - - - - - C5 - - - Eb5 - - - Ab5 - - - G5 - F5 - Eb5 - D5 - Eb5 - D5 - B4 - - - - - - - -' },
      { inst: 'triangle', vol: 0.035, pat: 'C4 Eb4 G4 C5 G4 Eb4 C4 Eb4 Ab3 C4 Eb4 Ab4 G3 B3 D4 G4' },
      { inst: 'drums', vol: 0.55, pat: 'k . k . s . h k k . k h s . s s' }
    ]
  };
  // Aftiteling: een triomfantelijke versie van het titellied in C-majeur.
  TRACKS.credits = {
    bpm: 96,
    channels: [
      { inst: 'triangle', vol: 0.15, pat: 'C3 - - - G2 - - - A2 - - - E2 - - - F2 - - - C3 - - - F2 - - - G2 - - -' },
      { inst: 'square', vol: 0.03, lp: 2800, pat: 'E5 - - - G5 - - - C6 - - - B5 - A5 - A5 - - - G5 - - - - - - - E5 - - - F5 - - - A5 - - - G5 - - - E5 - C5 - D5 - - - - - - - - - - - - - - -' },
      { inst: 'triangle', vol: 0.03, pat: 'C4 E4 G4 E4 G3 B3 D4 B3 A3 C4 E4 C4 E3 G3 B3 G3 F3 A3 C4 A3 C4 E4 G4 E4 F3 A3 C4 A3 G3 B3 D4 B3' },
      { inst: 'drums', vol: 0.4, pat: 'k . h . s . h . k . h k s . h .' }
    ]
  };
  for (const k in TRACKS) for (const ch of TRACKS[k].channels) ch.ev = parse(ch.pat);

  function drum(kind, t, vol) {
    if (kind === 'k') {
      tone({ type: 'sine', f0: 150, f1: 42, dur: 0.16, vol: 0.5 * vol, at: t, bus: musicBus });
    } else if (kind === 's') {
      noise({ type: 'highpass', f0: 1800, dur: 0.12, vol: 0.22 * vol, at: t, bus: musicBus });
      tone({ type: 'triangle', f0: 210, f1: 140, dur: 0.06, vol: 0.15 * vol, at: t, bus: musicBus });
    } else if (kind === 'h') {
      noise({ type: 'highpass', f0: 8000, dur: 0.03, vol: 0.08 * vol, at: t, bus: musicBus });
    } else if (kind === 'o') {
      noise({ type: 'highpass', f0: 7000, dur: 0.14, vol: 0.07 * vol, at: t, bus: musicBus });
    }
  }

  const Music = {
    current: null,
    pending: null,
    waiting: null,
    timer: null,
    src: null,
    srcGain: null,
    step: 0,
    nextTime: 0,
    play(name) {
      if (!TRACKS[name] && !(FL.AudioData && FL.AudioData.music[name])) return;
      if (!A.ready) { this.pending = name; return; }
      if (this.current === name && (this.timer || this.src)) return;
      this.stop();
      // echte opname: als lus afspelen (wacht even als hij nog gedecodeerd wordt)
      if (A.recorded && FL.AudioData && FL.AudioData.music[name]) {
        const buf = Samples.music[name];
        if (!buf) { this.waiting = name; this.current = name; return; }
        const c = A.ctx, t = c.currentTime;
        musicBus.gain.cancelScheduledValues(t);
        musicBus.gain.setValueAtTime(A.musicVol * 0.55, t);
        const src = c.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.9, t + 0.8);
        src.connect(g);
        g.connect(musicBus);
        src.start(t + 0.05);
        this.src = src;
        this.srcGain = g;
        this.current = name;
        return;
      }
      if (!TRACKS[name]) return;
      this.current = name;
      this.step = 0;
      this.nextTime = A.ctx.currentTime + 0.08;
      musicBus.gain.cancelScheduledValues(A.ctx.currentTime);
      musicBus.gain.setValueAtTime(A.musicVol * 0.55, A.ctx.currentTime);
      this.timer = setInterval(() => this.tick(), 25);
    },
    stop() {
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
      if (this.src) {
        const t = A.ctx.currentTime, s = this.src, g = this.srcGain;
        g.gain.cancelScheduledValues(t);
        g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
        s.stop(t + 0.55);
      }
      this.src = null;
      this.srcGain = null;
      this.waiting = null;
      this.current = null;
      this.pending = null;
    },
    tick() {
      const tr = TRACKS[this.current];
      if (!tr || !A.ready) return;
      const stepDur = 60 / tr.bpm / 4;
      const now = A.ctx.currentTime;
      if (this.nextTime < now - 0.25) this.nextTime = now + 0.05;
      while (this.nextTime < now + 0.12) {
        for (const ch of tr.channels) {
          const e = ch.ev[this.step % ch.ev.length];
          if (!e) continue;
          if (ch.inst === 'drums') {
            for (const k of e.n) drum(k, this.nextTime, ch.vol);
          } else {
            const f = freq(e.n);
            if (f > 0) {
              tone({ type: ch.inst, f0: f, dur: e.len * stepDur * 0.92, vol: ch.vol, at: this.nextTime,
                bus: musicBus, attack: 0.008, sustain: e.len > 1 ? e.len * stepDur * 0.5 : 0, lp: ch.lp });
            }
          }
        }
        this.nextTime += stepDur;
        this.step++;
      }
    }
  };

  A.Music = Music;
  // Elk muzieknummer hoort bij een plek; die plek bepaalt de sfeerlus. Baasmuziek laat de sfeer van het bioom staan.
  const MUSIC_AMB = {
    castle: 'mayonaiseslot', fjord: 'frietofjord', tempel: 'tempel', gevangenis: 'gevangenis', manor: 'manor',
    finale: 'bunker', title: null, death: null, credits: null
  };
  A.playMusic = (name) => {
    Music.play(name);
    if (name in MUSIC_AMB) A.playAmbience(MUSIC_AMB[name]);
  };
  A.stopMusic = () => Music.stop();
  A.TRACKS = TRACKS;

  FL.Audio = A;
})(window.FL = window.FL || {});
