// Frietchinees Legacy — main.js
// Opstarten: instellingen laden, sprites bakken, schaal aan venster aanpassen,
// audio ontgrendelen bij de eerste toets/klik, en de GameManager starten.
(function (FL) {
  'use strict';

  // Schaal het 480x270-beeld op; bij voorkeur een heel getal zodat elke pixel even groot is.
  function fit() {
    const stage = document.getElementById('stage');
    const s = Math.min(window.innerWidth / 480, window.innerHeight / 270);
    const k = s >= 1 && s - Math.floor(s) < 0.2 ? Math.floor(s) : s;
    stage.style.width = Math.floor(480 * k) + 'px';
    stage.style.height = Math.floor(270 * k) + 'px';
  }

  function unlockAudio() {
    FL.Audio.init();
    FL.UI.applySettings();
    document.getElementById('boot').classList.add('hidden');
    if (FL.Audio.ctx && FL.Audio.ctx.state === 'running') padDone = true;
  }
  // Een controllerknop telt voor browsers niet als "klik": het geluid mag dan vaak nog niet aan.
  // We proberen het; lukt het niet, dan blijft er onderin een korte hint staan.
  let padDone = false;
  function padStart() {
    if (padDone) return;
    if (!FL.Audio.ctx) FL.UI.applySettings();
    FL.Audio.init();
    const boot = document.getElementById('boot');
    const ctx = FL.Audio.ctx;
    const check = () => {
      if (!ctx || ctx.state === 'running') { boot.classList.add('hidden'); padDone = true; }
      else { boot.textContent = 'Geen geluid? Klik één keer in het scherm of druk op een toets.'; boot.classList.remove('hidden'); }
    };
    setTimeout(check, 250);
  }

  window.addEventListener('load', () => {
    FL.Settings = FL.Save.loadSettings();
    FL.Audio.setVolumes(FL.Settings.music / 10, FL.Settings.sfx / 10, FL.Settings.amb / 10);
    FL.Audio.setRecorded(FL.Settings.recorded !== false);
    FL.Sprites.init();
    fit();
    window.addEventListener('resize', fit);
    document.addEventListener('fullscreenchange', fit);
    document.addEventListener('webkitfullscreenchange', fit);
    window.addEventListener('keydown', unlockAudio);
    FL.Input.onPad(padStart);
    // muispositie in schermpixels (480x270), voor klikbare knopjes en het schaakbord
    const toScreen = (e) => {
      const r = document.getElementById('stage').getBoundingClientRect();
      return { x: Math.floor(((e.clientX - r.left) / r.width) * 480), y: Math.floor(((e.clientY - r.top) / r.height) * 270) };
    };
    // oude browsers (Safari tot en met 12, op oude Macs) kennen geen pointer-events: dan de muis-events
    const PE = !!window.PointerEvent;
    window.addEventListener(PE ? 'pointerdown' : 'mousedown', (e) => {
      unlockAudio();
      FL.Input.usedMouse();
      FL.Game.clicked = true;
      FL.Game.clickAt = toScreen(e);
    });
    window.addEventListener(PE ? 'pointermove' : 'mousemove', (e) => {
      const p = toScreen(e);
      FL.Game.mouse = { x: p.x, y: p.y, moved: true };
    });
    FL.Game.init();
    if (FL.Kijk) FL.Kijk.init();
    // integratie-check (oplevering 8): open het spel met ?test in de adresbalk
    if (/[?&]test\b/.test(location.search)) {
      const s = document.createElement('script');
      s.src = 'js/test/integration.js?' + Date.now();
      document.body.appendChild(s);
    }
  });
})(window.FL = window.FL || {});
