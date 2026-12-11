// Frietchinees Legacy — core/draw.js
// Pixel-UI-hulpjes op het 480x270-raster: bitmap-tekst (met outline/schaduw/schaal),
// panelen in kasteelstijl, balken, iconen. Alle coördinaten zijn hele pixels.
(function (FL) {
  'use strict';
  const OUT = '#111118';
  const D = { OUT };

  // Hook voor tekst-transformaties (de DYSLEXIA-trait husselt hier later letters).
  D.textTransform = (s) => s;

  // o: { color, align:'left'|'center'|'right', baseline:'top'|'middle'|'bottom',
  //      outline: true|false|kleur, shadow: kleur|null, alpha, scale, raw }
  D.text = (g, str, x, y, o) => {
    o = o || {};
    const PF = FL.PixFont;
    let s = String(str);
    if (FL.Input && FL.Input.padMode()) s = FL.Input.padText(s);
    if (!o.raw) s = D.textTransform(s);
    if (!s.length) return 0;
    const scale = o.scale || 1;
    const outline = o.outline === false ? null : (typeof o.outline === 'string' ? o.outline : OUT);
    const img = PF.render(s, o.color || '#f3efe2', { outline, shadow: o.shadow || null });
    const pad = img.pad || 0;
    const w = (img.width - (o.shadow ? 1 : 0) - pad * 2) * scale;
    let dx = Math.round(x), dy = Math.round(y);
    if (o.align === 'center') dx -= Math.floor(w / 2);
    else if (o.align === 'right') dx -= w;
    if (o.baseline === 'middle') dy -= Math.floor((7 * scale) / 2);
    else if (o.baseline === 'bottom') dy -= 7 * scale;
    dx -= pad * scale;
    dy -= pad * scale;
    const a = o.alpha;
    if (a != null) {
      if (a <= 0.02) return w;
      g.save();
      g.globalAlpha *= Math.round(a * 8) / 8;
    }
    g.drawImage(img, dx, dy, img.width * scale, img.height * scale);
    if (a != null) g.restore();
    return w;
  };

  D.measure = (str, scale) => FL.PixFont.measure(D.textTransform(String(str))) * (scale || 1);

  D.wrap = (text, maxW, scale) => {
    const words = String(text).split(/\s+/);
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (D.measure(test, scale) > maxW && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  };

  // Paneel in kasteelstijl: donkere vulling, outline, goudbruine rand met afgeschuinde hoeken.
  // o: { fill, border, hi, alpha, style:'dark'|'stone'|'paper' }
  // UI-thema's per bioom (oplevering 7): panelen, menu's en dialogen kleuren mee met de plek waar je bent.
  // De run zet D.theme tijdens het tekenen; buiten een run is het null (het klassieke bruin-goud).
  D.theme = null;
  D.THEMES = {
    frietofjord: { fill: 'rgba(10,22,32,0.93)', border: '#4a7a90', hi: '#8ad0ff', inner: '#1e3446' },
    tempel: { fill: 'rgba(30,8,26,0.93)', border: '#a04a80', hi: '#ff9ad5', inner: '#3a1430' },
    gevangenis: { fill: 'rgba(14,10,14,0.94)', border: '#7a4a2a', hi: '#ff9a3a', inner: '#241a20' },
    bunker: { fill: 'rgba(14,12,24,0.94)', border: '#6a4aa0', hi: '#c8a0ff', inner: '#241a36' }
  };
  D.panel = (g, x, y, w, h, o) => {
    o = o || {};
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    const styles = {
      dark: { fill: 'rgba(22,15,28,0.93)', border: '#9a7440', hi: '#d8b46a', inner: '#33243a' },
      stone: { fill: 'rgba(46,38,58,0.95)', border: '#6a5e80', hi: '#948aa8', inner: '#3a3048' },
      paper: { fill: '#e8dcb8', border: '#8a6a3a', hi: '#fff4d0', inner: '#c8b88a' }
    };
    const base = !o.style && D.theme && D.THEMES[D.theme] ? D.THEMES[D.theme] : styles[o.style || 'dark'];
    const st = Object.assign({}, base, o);
    g.save();
    if (o.alpha != null) g.globalAlpha *= o.alpha;
    g.fillStyle = OUT;
    g.fillRect(x + 1, y, w - 2, h);
    g.fillRect(x, y + 1, w, h - 2);
    g.fillStyle = st.border;
    g.fillRect(x + 2, y + 1, w - 4, h - 2);
    g.fillRect(x + 1, y + 2, w - 2, h - 4);
    g.fillStyle = st.inner;
    g.fillRect(x + 2, y + 2, w - 4, 1);
    g.fillRect(x + 2, y + h - 3, w - 4, 1);
    g.fillRect(x + 2, y + 3, 1, h - 6);
    g.fillRect(x + w - 3, y + 3, 1, h - 6);
    g.fillStyle = OUT;
    g.fillRect(x + 3, y + 3, w - 6, h - 6);
    g.fillStyle = st.fill;
    g.fillRect(x + 3, y + 3, w - 6, h - 6);
    g.fillStyle = st.hi;
    g.fillRect(x + 3, y + 1, w - 6, 1);
    g.fillRect(x + 1, y + 3, 1, h - 6);
    // klinknageltjes in de hoeken
    g.fillStyle = st.hi;
    g.fillRect(x + 2, y + 2, 1, 1);
    g.fillRect(x + w - 3, y + 2, 1, 1);
    g.fillRect(x + 2, y + h - 3, 1, 1);
    g.fillRect(x + w - 3, y + h - 3, 1, 1);
    g.restore();
  };

  // Balk met outline, "ghost" (recent verloren HP) en glans-rij.
  D.bar = (g, x, y, w, h, frac, color, o) => {
    o = o || {};
    frac = Math.max(0, Math.min(1, frac));
    x = Math.round(x); y = Math.round(y);
    g.fillStyle = OUT;
    g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle = o.back || '#2a1d26';
    g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(x, y, w, 1);
    if (o.ghost != null && o.ghost > frac) {
      g.fillStyle = o.ghostColor || '#f5e6c0';
      g.fillRect(x, y, Math.round(w * Math.min(1, o.ghost)), h);
    }
    const fw = Math.round(w * frac);
    if (fw > 0) {
      g.fillStyle = color;
      g.fillRect(x, y, fw, h);
      g.fillStyle = FL.Pix.shade(color, 0.35);
      g.fillRect(x, y, fw, 1);
      g.fillStyle = FL.Pix.shade(color, -0.35);
      g.fillRect(x, y + h - 1, fw, 1);
      g.fillStyle = FL.Pix.shade(color, -0.2);
      g.fillRect(x + fw - 1, y, 1, h);
    }
  };

  // Munt-icoon (geanimeerd) op pixelpositie (midden).
  D.coin = (g, x, y, t, big) => {
    const fr = FL.Sprites.coinFrames(big);
    const spr = fr[Math.floor((t || 0) * 8) % fr.length];
    FL.Pix.drawP(g, spr, x, y);
  };

  // Schermvullende overlay.
  D.dim = (g, alpha, color) => {
    g.fillStyle = color || '#06040a';
    g.save();
    g.globalAlpha = alpha;
    g.fillRect(0, 0, FL.Game.W, FL.Game.H);
    g.restore();
  };

  // Gestippelde scheidslijn.
  D.rule = (g, x0, x1, y, color) => {
    g.fillStyle = color || '#9a7440';
    for (let x = x0; x <= x1; x += 2) g.fillRect(x, y, 1, 1);
  };

  FL.Draw = D;
})(window.FL = window.FL || {});
