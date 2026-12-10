// bartsperling.com — small, dependency-free behaviour for every page.
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const play = (v) => { if (!v) return; if (v.preload === 'none') v.preload = 'auto'; const p = v.play(); if (p) p.catch(() => {}); };
  const stop = (v) => { if (v) v.pause(); };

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
    const v = $('.side-cam video', portal);
    if (v && calm) v.pause();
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
      if (now - last < 30) return; // ~30 fps is plenty for slow lines
      t += (now - last || 16) / 1000; last = now;
      drawLines();
    };
    new ResizeObserver(() => { size(); drawLines(); }).observe(canvas);
    canvas.parentElement.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); m.x = e.clientX - r.left; m.y = e.clientY - r.top; m.tk = 1; });
    canvas.parentElement.addEventListener('pointerleave', () => { m.tk = 0; });
    document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden && !calm) raf = requestAnimationFrame(loop); });
    size();
    if (calm) drawLines(); else raf = requestAnimationFrame(loop);
  }

  // ─── Hover to play. On touch screens: play whatever is in view. ───
  const tiles = $$('[data-hover]');
  const on = (el) => { el.classList.add('is-live'); play($('video', el)); };
  const off = (el) => { el.classList.remove('is-live'); stop($('video', el)); };

  if (canHover) {
    tiles.forEach((el) => {
      el.addEventListener('pointerenter', () => on(el));
      el.addEventListener('pointerleave', () => off(el));
      el.addEventListener('focus', () => on(el));
      el.addEventListener('blur', () => off(el));
    });
  } else if (!calm && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => (e.isIntersecting ? on(e.target) : off(e.target))), { threshold: 0.6 });
    tiles.forEach((el) => io.observe(el));
  }

  // ─── Featured film: plays by itself while it is on screen ───
  if (!calm && 'IntersectionObserver' in window) {
    const auto = new IntersectionObserver((entries) => entries.forEach((e) => (e.isIntersecting ? on(e.target) : off(e.target))), { threshold: 0.35 });
    $$('[data-autoplay]').forEach((el) => {
      auto.observe(el);
      el.addEventListener('pointerleave', () => setTimeout(() => on(el), 0));
    });
  }

  // ─── Film viewer: YouTube (privacy-enhanced mode) only loads after a click ───
  const viewer = $('.viewer');
  if (viewer) {
    const frame = $('.viewer-frame', viewer);
    const close = () => { viewer.close(); };
    viewer.addEventListener('close', () => { frame.textContent = ''; });
    $('.viewer-close', viewer).addEventListener('click', close);
    viewer.addEventListener('click', (e) => { if (e.target === viewer) close(); });
    $$('.film[data-yt]').forEach((btn) => btn.addEventListener('click', () => {
      const id = btn.dataset.yt;
      if (!/^[\w-]{6,20}$/.test(id)) return;
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`;
      f.title = btn.dataset.title || 'Video';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.referrerPolicy = 'strict-origin-when-cross-origin';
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
})();
