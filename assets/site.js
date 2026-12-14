// bartsperling.com — small, dependency-free behaviour for every page.
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const play = (v) => { if (!v) return; if (v.preload === 'none') v.preload = 'auto'; const p = v.play(); if (p) p.catch(() => {}); };
  const stop = (v) => { if (v) v.pause(); };

  // Show a tile's video only once it really plays; until then the cropped still shows.
  $$('.media video').forEach((v) => v.addEventListener('playing', () => v.classList.add('on'), { once: true }));

  // ─── Portal: the camera pane plays the three category clips one after another ───
  $$('video[data-playlist]').forEach((v) => {
    const list = v.dataset.playlist.split(',');
    let i = 0;
    v.addEventListener('ended', () => {
      i = (i + 1) % list.length;
      v.poster = `/media/poster/${list[i]}.jpg`;
      v.src = `/media/video/${list[i]}.mp4`;
      play(v);
    });
  });

  // ─── Portal: the diagonal follows the side you point at ───
  const portal = $('.portal');
  if (portal) {
    $$('[data-side]', portal).forEach((s) => {
      s.addEventListener('pointerenter', () => { portal.dataset.focus = s.dataset.side; });
      s.addEventListener('focus', () => { portal.dataset.focus = s.dataset.side; });
    });
    portal.addEventListener('pointerleave', () => { delete portal.dataset.focus; });
    // The busy footage only plays in the 'video' look; then slowed down, so the landing stays calm.
    const v = $('.side-cam video', portal);
    if (v && portal.dataset.look === 'video' && !calm) { v.defaultPlaybackRate = v.playbackRate = 0.5; play(v); }
  }

  // ─── Portal, AI side: fine gold lines drawn live, bending around the pointer ───
  const canvas = $('canvas.lines');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, t = 0, last = 0, raf = 0;
    const m = { x: -1e4, y: -1e4, k: 0, tk: 0 };
    const size = () => {
      const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      w = r.width; h = r.height; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    const drawLines = () => {
      ctx.clearRect(0, 0, w, h);
      const n = Math.max(24, Math.round(h / 13)), gap = h / n, amp = gap * 0.9;
      m.k += (m.tk - m.k) * 0.06;
      const live = portal && portal.dataset.focus === 'ai';
      for (let i = 0; i < n; i++) {
        const y0 = (i + 0.5) * gap;
        ctx.beginPath();
        for (let x = 0; x <= w + 8; x += 8) {
          const wave = Math.sin(x * 0.0055 + t * 0.35 + i * 0.31) * 0.6 + Math.sin(x * 0.012 - t * 0.22 + i * 0.13) * 0.4;
          const dx = x - m.x, dy = y0 - m.y;
          const bump = Math.exp(-(dx * dx + dy * dy) / (2 * 120 * 120)) * 70 * m.k;
          const y = y0 + wave * amp - bump;
          x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        const g = i % 6 === 0;
        ctx.strokeStyle = g ? `rgba(232,161,0,${live ? 0.85 : 0.5})` : `rgba(236,232,225,${live ? 0.32 : 0.16})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    };
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      // every screen frame: smooth on 60 and 120 Hz screens
      t += Math.min(0.05, (now - last) / 1000 || 1 / 60); last = now;
      drawLines();
    };
    new ResizeObserver(() => { size(); drawLines(); }).observe(canvas);
    canvas.parentElement.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); m.x = e.clientX - r.left; m.y = e.clientY - r.top; m.tk = 1; });
    canvas.parentElement.addEventListener('pointerleave', () => { m.tk = 0; });
    document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden && !calm) raf = requestAnimationFrame(loop); });
    size();
    if (calm) drawLines(); else raf = requestAnimationFrame(loop);
  }

  // ─── Portal, camera side: a viewfinder drawn over the footage. A grid of autofocus
  //     points, a focus box that tracks the pointer (and hunts on its own when idle),
  //     and thirds lines. ───
  const vf = $('canvas.viewfinder');
  if (vf) {
    const ctx = vf.getContext('2d');
    let w = 0, h = 0, t = 0, last = 0, raf = 0;
    const m = { x: -1e4, y: -1e4, k: 0, tk: 0 };
    const box = { x: 0, y: 0, s: 90 };
    let cur = 0.5;
    const size = () => {
      const r = vf.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      w = r.width; h = r.height; vf.width = Math.round(w * d); vf.height = Math.round(h * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      box.x = w * 0.3; box.y = h * 0.5;
    };
    const corners = (x, y, s, len) => {
      const a = s / 2;
      ctx.beginPath();
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        ctx.moveTo(x + sx * a, y + sy * a + -sy * len);
        ctx.lineTo(x + sx * a, y + sy * a);
        ctx.lineTo(x + sx * a + -sx * len, y + sy * a);
      }
      ctx.stroke();
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      m.k += (m.tk - m.k) * 0.08;
      const live = portal && portal.dataset.focus === 'cam';
      // Width of the camera half as drawn now (the split moves), so the pattern stays inside it.
      // Width of the camera half right now: the split moves with the pointer (see site.css).
      const f = { cam: 0.58, ai: 0.42, 'go-cam': 1.1, 'go-ai': 0 }[portal.dataset.focus] ?? 0.5;
      cur += (f - cur) * 0.08;
      const vw = w * cur + 40;
      // Where the focus box wants to be: the pointer, or a slow hunt around the frame.
      const hx = vw * (0.42 + Math.sin(t * 0.23) * 0.22), hy = h * (0.5 + Math.sin(t * 0.31 + 1) * 0.22);
      const tx = m.k > 0.5 ? m.x : hx, ty = m.k > 0.5 ? m.y : hy;
      box.x += (tx - box.x) * 0.12; box.y += (ty - box.y) * 0.12;
      // Autofocus grid.
      const g = Math.max(44, Math.min(70, h / 13));
      for (let y = g * 0.75; y < h - g * 0.4; y += g) {
        for (let x = g * 0.9; x < vw + g; x += g) {
          const d = Math.hypot(x - box.x, y - box.y);
          const near = Math.max(0, 1 - d / 150);
          ctx.strokeStyle = near > 0.05 ? `rgba(232,161,0,${0.25 + near * 0.75})` : `rgba(236,232,225,${live ? 0.3 : 0.2})`;
          ctx.lineWidth = 1;
          corners(x, y, 12 + near * 8, 4);
        }
      }
      // Thirds.
      ctx.strokeStyle = `rgba(236,232,225,${live ? 0.16 : 0.1})`;
      ctx.beginPath();
      for (const f of [1 / 3, 2 / 3]) { ctx.moveTo(vw * f, 0); ctx.lineTo(vw * f, h); ctx.moveTo(0, h * f); ctx.lineTo(vw, h * f); }
      ctx.stroke();
      // Focus box: locks (shrinks, turns solid gold) when it has caught up.
      const lag = Math.hypot(tx - box.x, ty - box.y);
      const lock = Math.max(0, 1 - lag / 40);
      box.s += (90 - lock * 26 - box.s) * 0.15;
      ctx.strokeStyle = `rgba(232,161,0,${0.55 + lock * 0.45})`;
      ctx.lineWidth = 1.5;
      corners(box.x, box.y, box.s, 18);
      ctx.beginPath(); ctx.moveTo(box.x - 5, box.y); ctx.lineTo(box.x + 5, box.y); ctx.moveTo(box.x, box.y - 5); ctx.lineTo(box.x, box.y + 5); ctx.stroke();
    };
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      // every screen frame: smooth on 60 and 120 Hz screens
      t += Math.min(0.05, (now - last) / 1000 || 1 / 60); last = now;
      draw();
    };
    new ResizeObserver(() => { size(); draw(); }).observe(vf);
    vf.parentElement.addEventListener('pointermove', (e) => { const r = vf.getBoundingClientRect(); m.x = e.clientX - r.left; m.y = e.clientY - r.top; m.tk = 1; });
    vf.parentElement.addEventListener('pointerleave', () => { m.tk = 0; });
    document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden && !calm) raf = requestAnimationFrame(loop); });
    size();
    if (calm) draw(); else raf = requestAnimationFrame(loop);
  }

  // ─── v9: no stills. Every tile's video loads and plays by itself while it is in view, and fades in
  // once it really plays (see the block at the end). Hover / being in view only brings the colour. ───
  const tiles = $$('[data-hover]');
  const on = (el) => el.classList.add('is-live');
  const off = (el) => el.classList.remove('is-live');
  if (canHover) {
    tiles.forEach((el) => {
      el.addEventListener('pointerenter', () => on(el));
      el.addEventListener('pointerleave', () => off(el));
      el.addEventListener('focus', () => on(el));
      el.addEventListener('blur', () => off(el));
    });
  } else if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => (e.isIntersecting ? on(e.target) : off(e.target))), { threshold: 0.6 });
    tiles.forEach((el) => io.observe(el));
  }

  // ─── Film viewer: YouTube (privacy-enhanced mode) only loads after a click ───
  const viewer = $('.viewer');
  if (viewer) {
    const frame = $('.viewer-frame', viewer);
    const close = () => { viewer.close(); };
    viewer.addEventListener('close', () => { frame.textContent = ''; frame.style.aspectRatio = frame.style.width = frame.style.marginInline = ''; });
    $('.viewer-close', viewer).addEventListener('click', close);
    viewer.addEventListener('click', (e) => { if (e.target === viewer) close(); });
    $$('.film[data-yt], .film[data-src]').forEach((btn) => btn.addEventListener('click', () => {
      const id = btn.dataset.yt, src = btn.dataset.src;
      let f;
      if (src && /^\/media\/full\/[\w-]+\.mp4(\?v=\d+)?$/.test(src)) {
        // Self-hosted film (no YouTube version): plays from the site itself, loaded only on click.
        f = document.createElement('video');
        f.src = src; f.controls = true; f.autoplay = true; f.playsInline = true; f.preload = 'auto';
        f.title = btn.dataset.title || 'Video';
        f.addEventListener('loadedmetadata', () => {
          const r = f.videoWidth / f.videoHeight;
          if (!r || r >= 16 / 9) return;
          // Taller than 16:9 (portrait socials): fit the frame to the film, within the screen height.
          frame.style.aspectRatio = `${f.videoWidth} / ${f.videoHeight}`;
          frame.style.width = `min(100%, calc(80vh * ${r.toFixed(4)}))`;
          frame.style.marginInline = 'auto';
        });
      } else if (id && /^[\w-]{6,20}$/.test(id)) {
        f = document.createElement('iframe');
        f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`;
        f.title = btn.dataset.title || 'Video';
        f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        f.referrerPolicy = 'strict-origin-when-cross-origin';
      } else return;
      frame.replaceChildren(f);
      $('.viewer-title', viewer).textContent = btn.dataset.title || '';
      stop($('video', btn));
      viewer.showModal();
    }));
  }

  // ─── AI: project sheet ───
  const sheet = $('.sheet');
  const dataEl = $('#ai-data');
  if (sheet && dataEl) {
    const items = JSON.parse(dataEl.textContent);
    const body = $('.sheet-body', sheet);
    const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
    const open = (id) => {
      const p = items.find((x) => x.id === id);
      if (!p) return;
      body.replaceChildren();
      if (p.cover) { const img = el('img'); img.src = p.cover; img.alt = ''; body.append(img); }
      const meta = el('div', 'sheet-meta');
      meta.append(el('span', null, p.statusLabel), el('span', null, p.datum.replace('-', ' / ')));
      body.append(meta, el('h2', null, p.titel), el('p', null, p.uitleg));
      if (p.punten && p.punten.length) { const ul = el('ul'); p.punten.forEach((t) => ul.append(el('li', null, t))); body.append(ul); }
      const acts = el('div', 'sheet-actions');
      if (p.speel) { const a = el('a', 'btn is-solid', 'Speel in je browser'); a.href = p.speel; acts.append(a); }
      if (acts.children.length) body.append(acts);
      else body.append(el('p', 'sheet-note', p.status === 'vitrine' ? 'Dit is een programma voor op mijn eigen pc. Hier staat het als vitrine.' : 'Deze komt binnenkort online.'));
      sheet.showModal();
      sheet.scrollTop = 0;
    };
    $$('.proj, .row').forEach((b) => b.addEventListener('click', () => open(b.dataset.id)));
    $('.sheet-close', sheet).addEventListener('click', () => sheet.close());
    sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
  }

  // ─── Contact: build the address in the browser, so simple scrapers see no plain e-mail ───
  $$('.js-mail').forEach((a) => {
    const addr = `${a.dataset.u}@${a.dataset.d}`;
    a.textContent = addr;
    a.href = `mailto:${addr}`;
  });
  $$('.js-tel').forEach((a) => { a.href = `tel:+${a.dataset.n}`; });

  // ─── Page transitions: a slanted dark wipe with a gold edge sweeps over the page
  //     before leaving; the next page starts covered and the wipe slides off. From the
  //     portal, the chosen side first floods the whole screen. ───
  const root = document.documentElement;
  const internal = (a) =>
    a && a.href && a.origin === location.origin && !a.hasAttribute('download') && a.target !== '_blank' &&
    !a.getAttribute('href').startsWith('#') && !/^\/speel\//.test(a.pathname) && a.pathname !== location.pathname;
  document.addEventListener('click', (e) => {
    if (calm || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a');
    if (!internal(a)) return;
    e.preventDefault();
    const go = () => { location.href = a.href; };
    const side = portal && a.closest('[data-side]');
    if (side) {
      portal.dataset.focus = 'go-' + side.dataset.side;
      setTimeout(go, 620);
    } else {
      root.classList.add('is-leaving');
      setTimeout(go, 480);
    }
  });
  // Coming back with the back button restores a frozen page: clear the leaving state.
  addEventListener('pageshow', (e) => { if (e.persisted) { root.classList.remove('is-leaving'); if (portal) delete portal.dataset.focus; } });
})();

// v9: tiles start empty. A video loads when its tile comes near the screen, plays while it is in view
// (paused off screen, so only what you see uses the processor) and fades in once it plays. With
// reduced motion it does not play; its first frame fades in instead.
(() => {
  const vids = [...document.querySelectorAll('.media video')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  vids.forEach((v) => {
    v.addEventListener('playing', () => v.classList.add('on'), { once: true });
    if (calm) v.addEventListener('loadeddata', () => v.classList.add('on'), { once: true });
  });
  if (!('IntersectionObserver' in window)) return;
  const near = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    near.unobserve(e.target);
    if (e.target.preload === 'none') e.target.preload = 'auto';
  }), { rootMargin: '800px 0px' });
  vids.forEach((v) => near.observe(v));
  if (calm) return;
  const seen = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target;
    if (e.isIntersecting) { const p = v.play(); if (p) p.catch(() => {}); } else v.pause();
  }), { threshold: 0.15 });
  vids.forEach((v) => seen.observe(v));
})();

// Contact easter egg: hold the portrait for 3 seconds (mouse, finger or space bar) and it does
// Gangnam Style. A gold bar fills while you hold; let go early and nothing happens. The clip
// starts and ends on the photo itself, so it slips back to the still when it is done.
(() => {
  const fig = document.querySelector('.portrait[data-dance]');
  if (!fig) return;
  const vid = fig.querySelector('video');
  const HOLD = 3000;
  let timer = 0, dancing = false;
  const warm = () => { if (vid.preload === 'none') { vid.preload = 'auto'; vid.load(); } };
  const dance = () => {
    fig.classList.remove('is-holding');
    dancing = true;
    vid.currentTime = 0;
    const p = vid.play();
    if (p) p.catch(() => { dancing = false; });
    fig.classList.add('is-dancing');
  };
  const start = () => { if (dancing) return; warm(); fig.classList.add('is-holding'); clearTimeout(timer); timer = setTimeout(dance, HOLD); };
  const cancel = () => { clearTimeout(timer); fig.classList.remove('is-holding'); };
  vid.addEventListener('ended', () => { fig.classList.remove('is-dancing'); dancing = false; });
  fig.addEventListener('pointerenter', warm);
  fig.addEventListener('pointerdown', (e) => { if (e.button === 0) start(); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => fig.addEventListener(t, cancel));
  fig.addEventListener('contextmenu', (e) => e.preventDefault());
  fig.addEventListener('dragstart', (e) => e.preventDefault());
  fig.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); } });
  fig.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') cancel(); });
  fig.addEventListener('blur', cancel);
})();
