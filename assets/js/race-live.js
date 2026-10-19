// Broadcast-style live race window under the hero: the 2026 grid as team-coloured dots on a
// track map, a live timing tower, and fastest-lap banners. Entirely simulated; not real data.
(() => {
  const svg = document.querySelector('.race-map');
  if (!svg) return;
  const NS = 'http://www.w3.org/2000/svg';
  const stream = document.getElementById('stream');
  const stage = document.getElementById('mapStage');
  const path = document.getElementById('trackPath');
  const rowsEl = document.getElementById('ltRows');
  const lapEl = document.getElementById('lapCount');
  const banner = document.getElementById('flBanner');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Approximate team colours as used on F1 timing graphics (Audi/Cadillac lightened to read on the dark screen)
  const TEAMS = {
    MCL: '#ff8000', FER: '#e8002d', MER: '#27f4d2', RBR: '#3671c6', AMR: '#229971', ALP: '#0093cc',
    WIL: '#64c4ff', RB: '#6692ff', HAA: '#b6babd', AUD: '#8c99a3', CAD: '#ffffff',
  };
  const DRIVERS = [
    ['NOR', 'MCL'], ['PIA', 'MCL'], ['LEC', 'FER'], ['HAM', 'FER'], ['RUS', 'MER'], ['ANT', 'MER'],
    ['VER', 'RBR'], ['HAD', 'RBR'], ['ALO', 'AMR'], ['STR', 'AMR'], ['GAS', 'ALP'], ['COL', 'ALP'],
    ['ALB', 'WIL'], ['SAI', 'WIL'], ['LAW', 'RB'], ['LIN', 'RB'], ['OCO', 'HAA'], ['BEA', 'HAA'],
    ['HUL', 'AUD'], ['BOR', 'AUD'], ['PER', 'CAD'], ['BOT', 'CAD'],
  ];

  const TOTAL_LAPS = 57;
  const LAP_SECONDS = 16;  // how long a lap takes on screen
  const REAL_LAP = 92;     // how long a lap "reads" on the timing tower
  const TIME_SCALE = REAL_LAP / LAP_SECONDS;
  const ROW_H = 22;

  const L = path.getTotalLength();
  const V = L / LAP_SECONDS;
  svg.style.setProperty('--len', Math.ceil(L)); // exact length for the draw-in animation
  const START = L * 0.12; // start/finish line position along the path

  // Point on the track at distance s, plus the unit normal for lateral offsets
  const at = (s) => {
    const d = ((s % L) + L) % L;
    const p = path.getPointAtLength(d);
    const q = path.getPointAtLength((d + 2) % L);
    const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    return { x: p.x, y: p.y, nx: -(q.y - p.y) / len, ny: (q.x - p.x) / len };
  };

  // Chequered start/finish line across the track
  const sl = at(START);
  const startG = document.getElementById('startLine');
  ['start-bg', 'start-fg'].forEach((cls) => {
    const line = document.createElementNS(NS, 'line');
    line.setAttribute('class', cls);
    line.setAttribute('x1', sl.x - sl.nx * 9); line.setAttribute('y1', sl.y - sl.ny * 9);
    line.setAttribute('x2', sl.x + sl.nx * 9); line.setAttribute('y2', sl.y + sl.ny * 9);
    startG.appendChild(line);
  });

  // ---------- Cars ----------
  const carsG = document.getElementById('cars');
  const cars = DRIVERS.map(([code, team]) => {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'car');
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('r', '10');
    c.setAttribute('fill', TEAMS[team]);
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', '13'); t.setAttribute('y', '-10');
    t.textContent = code;
    g.append(c, t);
    carsG.appendChild(g);

    const row = document.createElement('li');
    row.innerHTML = `<span class="lt-pos"></span><i style="background:${TEAMS[team]}"></i><b>${code}</b><span class="lt-gap"></span>`;
    row.addEventListener('pointerenter', () => g.classList.add('focus'));
    row.addEventListener('pointerleave', () => g.classList.remove('focus'));
    rowsEl.appendChild(row);

    return {
      code, team, g, row,
      posEl: row.querySelector('.lt-pos'), gapEl: row.querySelector('.lt-gap'),
      pace: 0, wobble: 0, wobbleRate: 0, react: 0,
      dist: 0, lane: 0, completed: -1, lapStart: 0, idx: -1,
    };
  });

  let raceTime = 0;
  let launched = false;
  let finished = false;
  let bestLap = Infinity;
  let order = cars.slice();

  // Fresh race: random car performance, grid roughly by pace, cars lined up behind the line
  const setupRace = () => {
    cars.forEach((c) => {
      c.pace = 1 + (Math.random() - 0.5) * 0.03;          // +/-1.5% car performance
      c.wobble = Math.random() * Math.PI * 2;              // tyre/traffic variation phase
      c.wobbleRate = 0.12 + Math.random() * 0.22;
      c.react = Math.random() * 0.35;                      // launch reaction time
    });
    const grid = cars.slice().sort((a, b) => (b.pace + Math.random() * 0.012) - (a.pace + Math.random() * 0.012));
    grid.forEach((c, i) => {
      c.dist = START - 10 - i * 13;
      c.lane = i % 2 ? 4.5 : -4.5;
      c.completed = -1;
      c.lapStart = 0;
    });
    raceTime = 0;
    finished = false;
    bestLap = Infinity;
  };

  const showBanner = (text, cls) => {
    banner.textContent = text;
    banner.className = `fl-banner show ${cls || ''}`;
    clearTimeout(showBanner.t);
    showBanner.t = setTimeout(() => banner.classList.remove('show'), 3200);
  };
  const fmtLap = (sec) => {
    const m = Math.floor(sec / 60);
    return `${m}:${(sec - m * 60).toFixed(3).padStart(6, '0')}`;
  };

  // ---------- Simulation step ----------
  const step = (dt) => {
    if (launched && !finished) raceTime += dt;
    for (const c of cars) {
      if (!launched || finished) break;
      const launch = Math.min(Math.max((raceTime - c.react) / 1.8, 0), 1);
      const ease = launch * (2 - launch);
      const v = V * c.pace * (1 + 0.012 * Math.sin(raceTime * c.wobbleRate + c.wobble)) * ease;
      c.dist += v * dt;

      const completed = Math.floor((c.dist - START) / L);
      if (completed > c.completed) {
        if (c.completed >= 0) {
          const lap = (raceTime - c.lapStart) * TIME_SCALE;
          if (lap < bestLap) {
            bestLap = lap;
            showBanner(`FASTEST LAP · ${c.code} · ${fmtLap(lap)}`);
          }
        }
        c.completed = completed;
        c.lapStart = raceTime;
      }
    }
  };

  // ---------- Render ----------
  let gapTimer = 0;
  const render = (dt) => {
    for (const c of cars) {
      const p = at(c.dist);
      c.g.setAttribute('transform', `translate(${(p.x + p.nx * c.lane).toFixed(1)} ${(p.y + p.ny * c.lane).toFixed(1)})`);
    }

    order = cars.slice().sort((a, b) => b.dist - a.dist);
    const leader = order[0];
    const lap = Math.min(Math.max(leader.completed + 1, 1), TOTAL_LAPS);
    lapEl.textContent = `LAP ${lap}/${TOTAL_LAPS}`;

    order.forEach((c, i) => {
      if (c.idx !== i) {
        c.idx = i;
        c.row.style.transform = `translateY(${i * ROW_H}px)`;
        c.posEl.textContent = i + 1;
      }
      // leader on top of the pile; label the podium and the Ferraris
      c.g.classList.toggle('labeled', i < 3 || c.team === 'FER');
    });
    // keep the front-runners drawn above the rest
    for (let i = order.length - 1; i >= 0; i--) carsG.appendChild(order[i].g);

    // gaps change too fast to read every frame
    gapTimer -= dt;
    if (gapTimer <= 0) {
      gapTimer = 0.5;
      order.forEach((c, i) => {
        if (i === 0) { c.gapEl.textContent = 'LEADER'; return; }
        const diff = order[i - 1].dist - c.dist;
        c.gapEl.textContent = diff >= L ? '+1 LAP' : `+${((diff / V) * TIME_SCALE).toFixed(3)}`;
      });
    }

    if (!finished && leader.completed >= TOTAL_LAPS) {
      finished = true;
      showBanner(`CHEQUERED FLAG · ${leader.code} WINS`, 'flag');
      setTimeout(() => { setupRace(); launched = true; }, 5000);
    }
  };

  // ---------- Camera ----------
  // The window leans back and straightens as it scrolls up into view (Apple-style),
  // and both the window and the map follow the mouse a little.
  let mx = 0, my = 0, smx = 0, smy = 0;
  window.addEventListener('pointermove', (e) => {
    mx = (e.clientX / window.innerWidth) * 2 - 1;
    my = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });
  const camera = () => {
    smx += (mx - smx) * 0.06;
    smy += (my - smy) * 0.06;
    const top = stream.getBoundingClientRect().top;
    const q = Math.min(Math.max(1 - (top - window.innerHeight * 0.25) / (window.innerHeight * 0.6), 0), 1);
    stream.style.setProperty('--sx', `${((1 - q) * 22 - smy * 2).toFixed(2)}deg`);
    stream.style.setProperty('--sy', `${(smx * 3).toFixed(2)}deg`);
    stream.style.setProperty('--ss', (0.92 + q * 0.08).toFixed(3));
    stage.style.setProperty('--tilt', `${(32 + smy * 5).toFixed(2)}deg`);
    stage.style.setProperty('--rz', `${(smx * -3).toFixed(2)}deg`);
  };

  setupRace();

  if (reduceMotion) {
    // a still frame from mid-race
    cars.forEach((c, i) => { c.dist = START + L * 0.85 - i * L * 0.035; c.completed = 23; });
    render(1);
    return;
  }

  const launch = () => { launched = true; };
  if (window.__lightsOut) launch();
  else window.addEventListener('lightsout', launch, { once: true });

  // ---------- Loop (only while the stream is on screen) ----------
  let running = false, last = 0, raf = 0;
  const tick = (now) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    step(dt);
    render(dt);
    camera();
    if (running) raf = requestAnimationFrame(tick);
  };
  new IntersectionObserver((entries) => {
    const vis = entries[0].isIntersecting;
    if (vis && !running) {
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    } else if (!vis && running) {
      running = false;
      cancelAnimationFrame(raf);
    }
  }).observe(stream);
})();
