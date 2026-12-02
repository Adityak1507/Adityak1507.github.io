(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  /* Tween a number from `from` to `to`, calling onUpdate with the current value.
     Returns a cancel function. */
  function tween(from, to, duration, delay, onUpdate) {
    let raf = 0;
    let start = 0;
    const timer = setTimeout(() => {
      const step = (now) => {
        if (!start) start = now;
        const t = Math.min((now - start) / duration, 1);
        onUpdate(from + (to - from) * easeOut(t));
        if (t < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, delay);
    return () => { clearTimeout(timer); cancelAnimationFrame(raf); };
  }

  /* ---------- Theme, with a circular reveal where supported ---------- */
  const toggle = $('#themeToggle');
  const syncToggle = () => {
    const dark = root.dataset.theme === 'dark';
    toggle.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  };
  if (toggle) {
    syncToggle();
    toggle.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      const apply = () => {
        root.dataset.theme = next;
        try { localStorage.setItem('theme', next); } catch (e) { /* storage unavailable */ }
        syncToggle();
      };
      if (!document.startViewTransition || reduced) { apply(); return; }
      const r = toggle.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      root.style.setProperty('--vt-x', x + 'px');
      root.style.setProperty('--vt-y', y + 'px');
      root.style.setProperty('--vt-r', radius + 'px');
      document.startViewTransition(apply);
    });
  }

  /* ---------- Header: rule and scroll progress ---------- */
  const header = $('#siteHeader');
  const progress = $('#scrollProgress');
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const max = root.scrollHeight - innerHeight;
      progress.style.setProperty('--p', max > 0 ? (scrollY / max).toFixed(4) : '0');
      header.classList.toggle('is-scrolled', scrollY > 8);
      ticking = false;
    });
  };
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll, { passive: true });

  /* ---------- Reveal on scroll ---------- */
  $$('[data-stagger]').forEach((group) => {
    Array.from(group.children).filter((c) => c.classList.contains('reveal'))
      .forEach((child, i) => child.style.setProperty('--i', i));
  });
  const revealEls = $$('.reveal');
  const reveal = (el) => el.classList.add('is-visible');
  if (reduced || !('IntersectionObserver' in window)) {
    revealEls.forEach(reveal);
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        reveal(entry.target);
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
    revealEls.forEach((el) => io.observe(el));
  }

  /* ---------- Numbers that count up when they come into view ---------- */
  const formatCount = (el, v) => {
    const d = el.dataset;
    const decimals = Number(d.decimals || 0);
    let s = v.toFixed(decimals);
    if ('sep' in d) s = Number(s).toLocaleString('en-US');
    return (d.prefix || '') + s + (d.suffix || '');
  };
  const counters = $$('[data-count]');
  if (!reduced && 'IntersectionObserver' in window) {
    counters.forEach((el) => { el.textContent = formatCount(el, 0); });
    const cio = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        cio.unobserve(el);
        tween(0, Number(el.dataset.count), 1400, 250, (v) => { el.textContent = formatCount(el, v); });
      });
    }, { threshold: 0.6 });
    counters.forEach((el) => cio.observe(el));
  }

  /* ---------- Request trace ----------
     Simulated spans for the adaptive inference gateway. Times in ms. */
  const SCENARIOS = {
    cold: {
      spans: [
        { op: 'gateway.normalize', detail: 'Canonicalise the request', start: 0, dur: 0.4 },
        { op: 'cache.exact', detail: 'Redis, SHA-256 key', start: 0.4, dur: 0.9, status: 'miss' },
        { op: 'cache.semantic', detail: 'FAISS, BGE-small, p(hit) 0.18', start: 1.3, dur: 6.1, status: 'miss' },
        { op: 'router.linucb', detail: 'Picks qwen2.5-7b-instruct', start: 7.4, dur: 0.3 },
        { op: 'vllm.replica-2', detail: 'Generate 212 tokens', start: 7.7, dur: 774, kind: 'model' },
        { op: 'cache.write', detail: 'Store for next time', start: 781.7, dur: 1.2 }
      ],
      summary: 'Generated by qwen2.5-7b-instruct on replica 2, then cached.'
    },
    exact: {
      spans: [
        { op: 'gateway.normalize', detail: 'Canonicalise the request', start: 0, dur: 0.4 },
        { op: 'cache.exact', detail: 'Redis, SHA-256 key', start: 0.4, dur: 0.7, status: 'hit', kind: 'hit' },
        { op: 'cache.semantic', detail: 'Not needed', skipped: true },
        { op: 'router.linucb', detail: 'Not needed', skipped: true },
        { op: 'vllm.replica', detail: 'No GPU time used', skipped: true },
        { op: 'cache.write', detail: 'Already cached', skipped: true }
      ],
      summary: 'Answered from the exact-match cache.'
    },
    semantic: {
      spans: [
        { op: 'gateway.normalize', detail: 'Canonicalise the request', start: 0, dur: 0.4 },
        { op: 'cache.exact', detail: 'Redis, SHA-256 key', start: 0.4, dur: 0.9, status: 'miss' },
        { op: 'cache.semantic', detail: 'FAISS, BGE-small, p(hit) 0.94', start: 1.3, dur: 6.3, status: 'hit', kind: 'hit' },
        { op: 'router.linucb', detail: 'Not needed', skipped: true },
        { op: 'vllm.replica', detail: 'No GPU time used', skipped: true },
        { op: 'cache.write', detail: 'Already cached', skipped: true }
      ],
      summary: 'Matched an earlier answer in the semantic cache.'
    }
  };
  const ORDER = ['cold', 'exact', 'semantic'];
  const HOLD = { cold: 5600, exact: 4200, semantic: 4400 };

  const list = $('#spans');
  const summary = $('#traceSummary');
  const panel = $('#tracePanel');
  const playBtn = $('#tracePlay');
  const progressBar = $('#traceProgress');
  const scenarioBtns = $$('.segmented [data-scenario]');
  const fmtMs = (ms) => (ms < 10 ? ms.toFixed(1) : String(Math.round(ms))) + ' ms';
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };

  let cancels = [];
  function render(key) {
    const s = SCENARIOS[key];
    cancels.forEach((c) => c());
    cancels = [];
    const total = s.spans.reduce((m, sp) => (sp.skipped ? m : Math.max(m, sp.start + sp.dur)), 0);

    list.classList.remove('is-played');
    list.textContent = '';

    s.spans.forEach((sp, i) => {
      const delay = i * 110;
      const li = make('li', sp.skipped ? 'span is-skipped' : 'span');
      li.setAttribute('aria-label', sp.skipped
        ? sp.op + ', skipped'
        : sp.op + ', ' + sp.detail + ', ' + fmtMs(sp.dur) + (sp.status ? ', ' + sp.status : ''));

      const name = make('div', 'span-name');
      name.append(make('span', 'span-op', sp.op), make('span', 'span-detail', sp.detail));

      const track = make('div', 'span-track');
      track.setAttribute('aria-hidden', 'true');
      const time = make('div', 'span-time');
      time.setAttribute('aria-hidden', 'true');
      time.style.setProperty('--d', delay + 'ms');

      if (sp.skipped) {
        time.append(make('span', 'status', 'skipped'));
      } else {
        const width = Math.max((sp.dur / total) * 100, 0.6);
        const left = Math.min((sp.start / total) * 100, 100 - width);
        const bar = make('span', 'span-bar' + (sp.kind ? ' kind-' + sp.kind : ''));
        bar.style.setProperty('--l', left + '%');
        bar.style.setProperty('--w', width + '%');
        bar.style.setProperty('--d', delay + 'ms');
        track.append(bar);

        const value = make('span', null, fmtMs(reduced ? sp.dur : 0));
        time.append(value);
        if (sp.status) time.append(make('span', 'status status-' + sp.status, sp.status));
        if (!reduced) cancels.push(tween(0, sp.dur, 520, delay, (v) => { value.textContent = fmtMs(v); }));
      }
      li.append(name, track, time);
      list.append(li);
    });

    summary.textContent = '';
    const strong = make('strong', null, fmtMs(reduced ? total : 0));
    summary.append(strong, document.createTextNode(' total. ' + s.summary));
    if (!reduced) {
      const done = (s.spans.filter((sp) => !sp.skipped).length - 1) * 110;
      cancels.push(tween(0, total, 600, done, (v) => { strong.textContent = fmtMs(v); }));
    }

    void list.offsetWidth; // restart the bar transitions on every replay
    requestAnimationFrame(() => list.classList.add('is-played'));
  }

  /* Autoplay: cycles through the scenarios, pauses on hover, focus, when the
     panel is off-screen or the tab is hidden, and stops once someone picks one. */
  let current = 'cold';
  let autoplay = !reduced && typeof progressBar.animate === 'function';
  let hovering = false;
  let offscreen = false;
  let progressAnim = null;

  const syncPause = () => {
    if (!progressAnim) return;
    if (hovering || offscreen || document.hidden) progressAnim.pause();
    else progressAnim.play();
  };
  function runProgress() {
    if (progressAnim) { progressAnim.cancel(); progressAnim = null; }
    if (!autoplay) return;
    progressAnim = progressBar.animate(
      [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
      { duration: HOLD[current], easing: 'linear', fill: 'forwards' }
    );
    progressAnim.onfinish = () => select(ORDER[(ORDER.indexOf(current) + 1) % ORDER.length]);
    syncPause();
  }
  function select(key) {
    current = key;
    scenarioBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.scenario === key)));
    render(key);
    runProgress();
  }
  function setAutoplay(on) {
    autoplay = on;
    playBtn.classList.toggle('is-paused', !on);
    playBtn.setAttribute('aria-label', on ? 'Pause the demo' : 'Play the demo');
    runProgress();
  }

  if (list) {
    scenarioBtns.forEach((btn) => btn.addEventListener('click', () => {
      if (autoplay) setAutoplay(false);
      select(btn.dataset.scenario);
    }));
    if (autoplay) {
      playBtn.hidden = false;
      playBtn.addEventListener('click', () => setAutoplay(!autoplay));
      panel.addEventListener('mouseenter', () => { hovering = true; syncPause(); });
      panel.addEventListener('mouseleave', () => { hovering = false; syncPause(); });
      panel.addEventListener('focusin', () => { hovering = true; syncPause(); });
      panel.addEventListener('focusout', (e) => {
        if (!panel.contains(e.relatedTarget)) { hovering = false; syncPause(); }
      });
      document.addEventListener('visibilitychange', syncPause);
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => { offscreen = !entry.isIntersecting; syncPause(); })
          .observe(panel);
      }
    }
    // Let the panel settle in before the first request plays.
    setTimeout(() => select('cold'), reduced ? 0 : 700);

    $$('[data-replay]').forEach((a) => a.addEventListener('click', () => {
      setTimeout(() => select('cold'), reduced ? 0 : 600);
    }));
  }

  /* ---------- Hero background: requests moving along a faint grid ---------- */
  (function heroCanvas() {
    const canvas = $('#heroCanvas');
    if (!canvas || reduced || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const grid = document.createElement('canvas');
    const gctx = grid.getContext('2d');
    const GAP = 44;
    let w = 0, h = 0, dpr = 1, cols = 0, rows = 0;
    let packets = [];
    let accent = [118, 159, 205];
    let running = false, raf = 0, last = 0;

    const parseColor = (str) => {
      const m = str.trim().match(/^#([0-9a-f]{6})$/i);
      if (!m) return [118, 159, 205];
      const n = parseInt(m[1], 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    };
    const rgba = (a) => `rgba(${accent[0]},${accent[1]},${accent[2]},${a})`;

    function paintGrid() {
      const cs = getComputedStyle(root);
      accent = parseColor(cs.getPropertyValue('--brand'));
      grid.width = canvas.width;
      grid.height = canvas.height;
      gctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gctx.clearRect(0, 0, w, h);
      gctx.fillStyle = cs.getPropertyValue('--rule-strong').trim();
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) gctx.fillRect(i * GAP - 0.75, j * GAP - 0.75, 1.5, 1.5);
      }
    }
    function spawn(anywhere) {
      const horiz = Math.random() < 0.65;
      const dir = Math.random() < 0.8 ? 1 : -1;
      const p = { horiz, dir, speed: 60 + Math.random() * 120, len: 50 + Math.random() * 100 };
      const extent = horiz ? w : h;
      if (horiz) p.y = GAP * Math.floor(Math.random() * rows);
      else p.x = GAP * Math.floor(Math.random() * cols);
      p.pos = anywhere ? Math.random() * extent : (dir > 0 ? -p.len : extent + p.len);
      return p;
    }
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / GAP) + 1;
      rows = Math.ceil(h / GAP) + 1;
      const count = Math.max(10, Math.min(26, Math.round((w * h) / 24000)));
      packets = Array.from({ length: count }, () => spawn(true));
      paintGrid();
    }
    function frame(now) {
      const dt = Math.min((now - (last || now)) / 1000, 0.05);
      last = now;
      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = 0.6;
      ctx.drawImage(grid, 0, 0, w, h);
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1.5;
      for (let k = 0; k < packets.length; k++) {
        const p = packets[k];
        p.pos += p.dir * p.speed * dt;
        const head = p.pos;
        const tail = p.pos - p.dir * p.len;
        const x1 = p.horiz ? tail : p.x, y1 = p.horiz ? p.y : tail;
        const x2 = p.horiz ? head : p.x, y2 = p.horiz ? p.y : head;
        const g = ctx.createLinearGradient(x1, y1, x2, y2);
        g.addColorStop(0, rgba(0));
        g.addColorStop(1, rgba(0.72));
        ctx.strokeStyle = g;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.fillStyle = rgba(0.85);
        ctx.fillRect(x2 - 1.5, y2 - 1.5, 3, 3);
        const extent = p.horiz ? w : h;
        if ((p.dir > 0 && tail > extent) || (p.dir < 0 && tail < 0)) packets[k] = spawn(false);
      }
      raf = requestAnimationFrame(frame);
    }
    const start = () => { if (!running) { running = true; last = 0; raf = requestAnimationFrame(frame); } };
    const stop = () => { running = false; cancelAnimationFrame(raf); };

    resize();
    canvas.classList.add('is-ready');
    let visible = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; (visible && !document.hidden) ? start() : stop(); })
      .observe(canvas.parentElement);
    document.addEventListener('visibilitychange', () => { (visible && !document.hidden) ? start() : stop(); });
    let rt = 0;
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 150); }, { passive: true });
    new MutationObserver(paintGrid).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  })();

  /* ---------- Skills: show where each one is used ---------- */
  (function skills() {
    const chips = $$('button.chip[data-skill]');
    const evidence = $('#evidence');
    const title = $('#evidenceTitle');
    const out = $('#evidenceList');
    if (!chips.length || !evidence) return;

    const index = {};
    $$('[data-skills]').forEach((el) => {
      el.dataset.skills.split(/\s+/).forEach((s) => { (index[s] = index[s] || []).push(el); });
    });

    const close = () => { evidence.classList.remove('is-open'); };
    const open = (chip, places) => {
      const name = chip.firstChild.textContent.trim();
      title.innerHTML = '';
      const strong = make('strong', null, name);
      title.append(strong, document.createTextNode(
        ' shows up in ' + places.length + (places.length === 1 ? ' place' : ' places') + ' on this page:'));
      out.textContent = '';
      places.forEach((el, i) => {
        const li = make('li');
        const a = make('a', null, el.dataset.label);
        a.href = '#' + el.id;
        a.addEventListener('click', (e) => {
          e.preventDefault();
          el.classList.add('is-visible');
          el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
          el.classList.remove('is-flash');
          void el.offsetWidth;
          el.classList.add('is-flash');
          el.addEventListener('animationend', () => el.classList.remove('is-flash'), { once: true });
        });
        li.append(a);
        out.append(li);
        if (!reduced && a.animate) {
          a.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
            { duration: 360, delay: i * 50, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'backwards' });
        }
      });
      evidence.classList.add('is-open');
    };

    chips.forEach((chip) => {
      const places = index[chip.dataset.skill] || [];
      if (!places.length) return;
      chip.setAttribute('aria-pressed', 'false');
      chip.setAttribute('aria-controls', 'evidence');
      const count = make('span', 'chip-count', String(places.length));
      count.setAttribute('aria-hidden', 'true');
      chip.append(count);
      chip.addEventListener('click', () => {
        const wasOn = chip.getAttribute('aria-pressed') === 'true';
        chips.forEach((c) => c.setAttribute('aria-pressed', 'false'));
        if (wasOn) { close(); return; }
        chip.setAttribute('aria-pressed', 'true');
        open(chip, places);
      });
    });
  })();

  /* ---------- Live data from GitHub ----------
     Cached for 15 minutes so repeat visits stay well inside the API's
     unauthenticated rate limit. Anything that fails stays hidden. */
  (function github() {
    const USER = 'Adityak1507';
    const TTL = 15 * 60 * 1000;
    const rtf = typeof Intl !== 'undefined' && Intl.RelativeTimeFormat
      ? new Intl.RelativeTimeFormat('en', { numeric: 'auto' }) : null;
    const UNITS = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
    const ago = (iso) => {
      const secs = (new Date(iso).getTime() - Date.now()) / 1000;
      if (!rtf) return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      for (const [unit, size] of UNITS) {
        if (Math.abs(secs) >= size) return rtf.format(Math.round(secs / size), unit);
      }
      return 'just now';
    };
    const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

    async function gh(path, slim) {
      const key = 'gh:' + path;
      try {
        const cached = JSON.parse(localStorage.getItem(key) || 'null');
        if (cached && Date.now() - cached.t < TTL) return cached.d;
      } catch (e) { /* storage unavailable */ }
      const res = await fetch('https://api.github.com' + path, { headers: { Accept: 'application/vnd.github+json' } });
      if (!res.ok) throw new Error('GitHub ' + res.status);
      const data = slim(await res.json());
      try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), d: data })); } catch (e) { /* ignore */ }
      return data;
    }

    function load() {
      $$('.gh-meta[data-repo]').forEach((el) => {
        gh('/repos/' + USER + '/' + el.dataset.repo, (d) => ({ stars: d.stargazers_count, pushed: d.pushed_at }))
          .then((d) => {
            const parts = [];
            if (d.stars > 0) parts.push(d.stars + (d.stars === 1 ? ' star' : ' stars'));
            parts.push('updated ' + ago(d.pushed));
            el.textContent = cap(parts.join(', '));
            el.hidden = false;
          })
          .catch(() => {});
      });

      const row = $('#ghLatestRow');
      const link = $('#ghLatest');
      if (row && link) {
        gh('/users/' + USER + '/events/public?per_page=30',
          (events) => events.filter((e) => e.type === 'PushEvent').slice(0, 1)
            .map((e) => ({ repo: e.repo.name, at: e.created_at })))
          .then((pushes) => {
            if (!pushes.length) return;
            const p = pushes[0];
            // Only worth showing when it is recent.
            if (Date.now() - new Date(p.at).getTime() > 30 * 86400000) return;
            link.textContent = p.repo.split('/')[1] + ', ' + ago(p.at);
            link.href = 'https://github.com/' + p.repo;
            row.hidden = false;
          })
          .catch(() => {});
      }
    }
    if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 2000 });
    else setTimeout(load, 1200);
  })();

  /* ---------- Copy email ---------- */
  const copyBtn = $('#copyEmail');
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      const email = copyBtn.dataset.email;
      const done = (ok) => {
        copyBtn.textContent = ok ? 'Copied' : 'Copy failed';
        setTimeout(() => { copyBtn.textContent = 'Copy'; }, 2000);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(email).then(() => done(true), () => done(false));
      } else {
        const input = document.createElement('input');
        input.value = email;
        document.body.append(input);
        input.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch (e) { /* unsupported */ }
        input.remove();
        done(ok);
      }
    });
  }

  /* ---------- Current section in the nav ---------- */
  const navLinks = $$('.site-nav a[href^="#"]');
  if ('IntersectionObserver' in window && navLinks.length) {
    const byId = {};
    navLinks.forEach((a) => { byId[a.getAttribute('href').slice(1)] = a; });
    const nio = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) => a.removeAttribute('aria-current'));
        const link = byId[entry.target.id];
        if (link) link.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach((s) => nio.observe(s));
  }

  /* ---------- Year ---------- */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
})();
