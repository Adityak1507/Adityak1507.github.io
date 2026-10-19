(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const rand = (min, max) => min + Math.random() * (max - min);

  // ---------- Footer year ----------
  document.getElementById('year').textContent = new Date().getFullYear();

  // ---------- Nav: blur on scroll, mobile menu ----------
  const nav = document.getElementById('nav');
  const menuBtn = document.getElementById('menuBtn');
  const navLinks = document.getElementById('navLinks');
  menuBtn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(open));
  });
  navLinks.addEventListener('click', (e) => {
    if (e.target.tagName === 'A') {
      nav.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
    }
  });

  // ---------- Ambient background: glow follows the mouse ----------
  const bgFx = document.getElementById('bgFx');
  if (!reduceMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let cx = 0, cy = 0, glowQueued = false;
    window.addEventListener('pointermove', (e) => {
      cx = e.clientX; cy = e.clientY;
      if (glowQueued) return;
      glowQueued = true;
      requestAnimationFrame(() => {
        bgFx.style.setProperty('--cx', `${cx}px`);
        bgFx.style.setProperty('--cy', `${cy}px`);
        bgFx.classList.add('has-cursor');
        glowQueued = false;
      });
    }, { passive: true });
    document.addEventListener('pointerleave', () => bgFx.classList.remove('has-cursor'));
  }

  // ---------- Scroll-driven effects (car progress, hero fade, nav state) ----------
  const rpCar = document.querySelector('.rp-car');
  const hero = document.querySelector('.hero');
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? y / max : 0;
    // stop just before the chequered flag
    const travel = window.innerWidth - rpCar.getBoundingClientRect().width - 30;
    rpCar.style.setProperty('--x', `${(progress * travel).toFixed(1)}px`);
    nav.classList.toggle('scrolled', y > 10);
    if (!reduceMotion) bgFx.style.setProperty('--s', y.toFixed(0));
    if (!reduceMotion) {
      const p = Math.min(Math.max(y / (hero.offsetHeight * 0.8), 0), 1);
      hero.style.setProperty('--p', p.toFixed(3));
    }
    ticking = false;
  };
  const requestTick = () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  };
  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', requestTick);
  onScroll();

  // ---------- Active nav link ----------
  const links = [...navLinks.querySelectorAll('a')];
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${entry.target.id}`));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((a) => {
    const target = document.querySelector(a.getAttribute('href'));
    if (target) sectionObserver.observe(target);
  });

  // ---------- Counters ----------
  const formatNum = (n, decimals, sep) => {
    const s = n.toFixed(decimals);
    return sep ? Number(s).toLocaleString('en-US', { minimumFractionDigits: decimals }) : s;
  };
  const animateCount = (el) => {
    const end = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const sep = el.dataset.sep === 'true';
    if (reduceMotion) { el.textContent = formatNum(end, decimals, sep); return; }
    const duration = 1600;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 4);
      el.textContent = formatNum(end * eased, decimals, sep);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  // ---------- Reveal on scroll (with stagger) ----------
  document.querySelectorAll('.tower, .bento, .projects, .skills').forEach((group) => {
    [...group.children].forEach((child, i) => child.style.setProperty('--d', `${i * 0.08}s`));
  });
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      entry.target.querySelectorAll('[data-count]').forEach(animateCount);
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

  // ---------- Typewriter helpers ----------
  const typeInto = async (el, text, speed) => {
    for (let i = 1; i <= text.length; i++) {
      el.textContent = text.slice(0, i);
      // slight jitter feels like real keystrokes
      await sleep(speed + Math.random() * speed * 0.6);
    }
  };
  const eraseFrom = async (el, speed) => {
    while (el.textContent.length) {
      el.textContent = el.textContent.slice(0, -1);
      await sleep(speed);
    }
  };

  // ---------- Hero: start lights → lights out → type name → rotating word ----------
  const words = ['RAG pipelines.', 'AI agents.', 'LLM evals.', 'inference gateways.', 'FastAPI backends.'];
  const lights = document.getElementById('lights');
  const title = document.getElementById('typeTitle');
  const rot = document.getElementById('rotWord');
  rot.textContent = words[0];

  // Tell the 3D car to launch (flag covers the case where hero3d loads late)
  const lightsOut = () => {
    window.__lightsOut = true;
    window.dispatchEvent(new Event('lightsout'));
  };

  if (reduceMotion) {
    lights.classList.add('out');
    lightsOut();
  } else {
    (async () => {
      const full = title.textContent;
      const titleCaret = document.createElement('span');
      titleCaret.className = 'caret';
      title.textContent = '';
      title.after(titleCaret);
      const rotCaret = rot.nextElementSibling;
      rotCaret.style.visibility = 'hidden';
      rot.textContent = '';

      const bulbs = [...lights.children];
      await sleep(500);
      for (const b of bulbs) { b.classList.add('on'); await sleep(420); }
      await sleep(rand(400, 900)); // the random hold, like a real start
      bulbs.forEach((b) => b.classList.remove('on'));
      lights.classList.add('out');
      lightsOut();

      await typeInto(title, full, 75);
      await sleep(450);
      titleCaret.remove();
      rotCaret.style.visibility = '';

      let i = 0;
      for (;;) {
        await typeInto(rot, words[i], 60);
        await sleep(1800);
        await eraseFrom(rot, 32);
        await sleep(280);
        i = (i + 1) % words.length;
      }
    })();
  }

  // ---------- 3D skills sphere ----------
  const sphere = document.getElementById('sphere');
  if (sphere) {
    const tags = [
      'Python', 'FastAPI', 'LangGraph', 'LangChain', 'MCP', 'RAG', 'pgvector', 'FAISS',
      'Redis', 'Docker', 'Ollama', 'PostgreSQL', 'Embeddings', 'AI Agents', 'LLM Evals',
      'Prompt Eng.', 'asyncio', 'Pydantic', 'SQLAlchemy', 'pytest', 'React', 'TypeScript',
      'SQL', 'C++', 'Numba', 'Pandas', 'ChromaDB', 'AWS S3', 'GitHub Actions', 'OAuth 2.0',
      'Copilot Studio', 'Power Automate', 'Entra ID', 'Semantic Cache', 'LLM Routing',
    ];
    // Spread points evenly over the sphere (Fibonacci lattice)
    const nodes = tags.map((t, i) => {
      const el = document.createElement('span');
      el.textContent = t;
      sphere.appendChild(el);
      const y = 1 - (i / (tags.length - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const phi = i * Math.PI * (3 - Math.sqrt(5));
      return { el, x: Math.cos(phi) * r, y, z: Math.sin(phi) * r };
    });

    const BASE_X = reduceMotion ? 0 : 0.0018;
    const BASE_Y = reduceMotion ? 0 : 0.0042;
    let vx = BASE_X, vy = BASE_Y;
    let dragging = false, lx = 0, ly = 0, visible = false, rafId = 0;

    const rotate = (ax, ay) => {
      const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay);
      for (const n of nodes) {
        const y1 = n.y * cx - n.z * sx;
        const z1 = n.y * sx + n.z * cx;
        const x2 = n.x * cy + z1 * sy;
        n.z = -n.x * sy + z1 * cy;
        n.x = x2;
        n.y = y1;
      }
    };
    const draw = () => {
      const R = sphere.clientWidth * 0.4;
      for (const n of nodes) {
        const depth = (n.z + 1) / 2; // 0 = back, 1 = front
        n.el.style.transform = `translate(-50%, -50%) translate3d(${(n.x * R).toFixed(1)}px, ${(n.y * R).toFixed(1)}px, 0) scale(${(0.55 + depth * 0.6).toFixed(3)})`;
        n.el.style.opacity = (0.15 + depth * 0.85).toFixed(2);
        n.el.style.zIndex = String(Math.round(depth * 100));
        n.el.style.filter = depth < 0.35 ? `blur(${((0.35 - depth) * 4).toFixed(1)}px)` : 'none';
      }
    };
    const loop = () => {
      rafId = 0;
      if (!dragging) {
        vx += (BASE_X - vx) * 0.03;
        vy += (BASE_Y - vy) * 0.03;
      }
      rotate(vx, vy);
      draw();
      if (dragging) { vx *= 0.6; vy *= 0.6; }
      const moving = Math.abs(vx) + Math.abs(vy) > 0.0002;
      if (visible && (moving || dragging)) rafId = requestAnimationFrame(loop);
    };
    const kick = () => { if (!rafId) rafId = requestAnimationFrame(loop); };

    sphere.addEventListener('pointerdown', (e) => {
      dragging = true;
      lx = e.clientX; ly = e.clientY;
      sphere.setPointerCapture(e.pointerId);
      kick();
    });
    sphere.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      vy = (e.clientX - lx) * 0.006;
      vx = -(e.clientY - ly) * 0.006;
      lx = e.clientX; ly = e.clientY;
      kick();
    });
    const release = () => { dragging = false; kick(); };
    sphere.addEventListener('pointerup', release);
    sphere.addEventListener('pointercancel', release);

    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible) kick();
    }).observe(sphere);
    window.addEventListener('resize', draw);
    draw();
  }

  // ---------- Spotlight + 3D tilt cards ----------
  const canTilt = !reduceMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  document.querySelectorAll('.spotlight, .skill-group').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
      // don't fight the reveal animation
      if (!canTilt || (card.classList.contains('reveal') && !card.classList.contains('in'))) return;
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      const max = card.classList.contains('project') ? 4 : 8;
      card.style.transition = 'transform 0.12s ease-out, box-shadow 0.5s';
      card.style.transform = `perspective(900px) rotateX(${(-py * max).toFixed(2)}deg) rotateY(${(px * max).toFixed(2)}deg) translateY(-4px)`;
    });
    card.addEventListener('pointerleave', () => {
      if (!card.style.transform) return;
      card.style.transition = 'transform 0.7s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.5s';
      card.style.transform = '';
      setTimeout(() => { if (!card.matches(':hover')) card.style.transition = ''; }, 750);
    });
  });

  // ---------- Project filter ----------
  const filters = [...document.querySelectorAll('.filter')];
  const projects = [...document.querySelectorAll('.project')];
  filters.forEach((btn) => {
    btn.addEventListener('click', () => {
      const f = btn.dataset.filter;
      filters.forEach((b) => {
        const on = b === btn;
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', String(on));
      });
      projects.forEach((p) => {
        const show = f === 'all' || p.dataset.tags.split(' ').includes(f);
        if (show) {
          p.classList.remove('hidden');
          p.classList.add('in');
          requestAnimationFrame(() => p.classList.remove('fading'));
        } else {
          p.classList.add('fading');
          setTimeout(() => { if (p.classList.contains('fading')) p.classList.add('hidden'); }, reduceMotion ? 0 : 300);
        }
      });
    });
  });

  // ---------- Pit wall: request race ----------
  // Illustrative only: lane odds and latencies are simulated, not measured.
  const LANES = {
    exact:    { odds: 0.3, ms: [2, 6],      run: [700, 900],   label: 'EXACT' },
    semantic: { odds: 0.3, ms: [14, 38],    run: [1300, 1600], label: 'SEMAN' },
    full:     { odds: 0.4, ms: [620, 1850], run: [2600, 3600], label: 'LLM' },
  };
  const board = document.getElementById('board');
  const statReq = document.getElementById('statReq');
  const statHit = document.getElementById('statHit');
  let reqCount = 0;
  let hitCount = 0;
  let best = Infinity;

  const pickLane = () => {
    const r = Math.random();
    if (r < LANES.exact.odds) return 'exact';
    if (r < LANES.exact.odds + LANES.semantic.odds) return 'semantic';
    return 'full';
  };

  const logResult = (id, lane, ms) => {
    const empty = board.querySelector('.board-empty');
    if (empty) empty.remove();
    let cls = lane === 'full' ? 'yellow' : 'green';
    if (ms < best) { best = ms; cls = 'purple'; }
    const li = document.createElement('li');
    li.className = cls;
    const time = ms >= 100 ? `${(ms / 1000).toFixed(3)}s` : `${ms.toFixed(1)}ms`;
    li.innerHTML = `<span>#${id}</span><span>${LANES[lane].label}</span><span class="b-time">${time}</span>`;
    board.prepend(li);
    while (board.children.length > 7) board.lastElementChild.remove();
  };

  const sendRequest = () => {
    const id = ++reqCount;
    const lane = pickLane();
    const cfg = LANES[lane];
    const ms = rand(cfg.ms[0], cfg.ms[1]);
    if (lane !== 'full') hitCount++;
    statReq.textContent = reqCount;

    const trackEl = document.querySelector(`.lane[data-lane="${lane}"] .lane-track`);
    const car = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    car.setAttribute('class', 'race-car');
    car.innerHTML = '<use href="#car"/>';
    trackEl.appendChild(car);

    const finish = () => {
      logResult(id, lane, ms);
      statHit.textContent = `${Math.round((hitCount / reqCount) * 100)}%`;
      car.classList.add('done');
      setTimeout(() => car.remove(), 450);
    };

    if (reduceMotion) { finish(); return; }
    const runMs = rand(cfg.run[0], cfg.run[1]);
    car.style.transitionDuration = `${runMs}ms`;
    car.getBoundingClientRect(); // commit start position before moving
    car.style.left = 'calc(100% - 58px)';
    setTimeout(finish, runMs);
  };

  document.getElementById('sendOne').addEventListener('click', sendRequest);
  document.getElementById('sendBurst').addEventListener('click', async () => {
    for (let i = 0; i < 5; i++) { sendRequest(); await sleep(rand(120, 260)); }
  });

  // Run a few laps on its own the first time the race comes into view
  const raceObserver = new IntersectionObserver(async (entries) => {
    if (!entries[0].isIntersecting) return;
    raceObserver.disconnect();
    await sleep(600);
    for (let i = 0; i < 3; i++) { sendRequest(); await sleep(rand(500, 900)); }
  }, { threshold: 0.4 });
  raceObserver.observe(document.getElementById('race'));

  // ---------- Pit wall: terminal ----------
  const termOut = document.getElementById('termOut');
  const termForm = document.getElementById('termForm');
  const termInput = document.getElementById('termInput');
  const history = [];
  let histIdx = 0;
  let busy = false;

  const apiJson = JSON.stringify({
    name: 'Aditya Kakade',
    role: 'AI Engineer Intern @ Zycus Infotech',
    focus: ['LLM systems', 'RAG', 'AI agents', 'backend APIs'],
    stack: ['Python', 'FastAPI', 'LangGraph', 'pgvector', 'Redis', 'FAISS', 'Docker'],
    education: 'Integrated M.Tech in AI, VIT Bhopal (2027)',
    open_to: ['AI Engineer', 'Backend Engineer'],
    off_track: 'Formula 1',
    status: 200,
  }, null, 2);

  // Each command returns lines; a line is [className, text] or plain text.
  const COMMANDS = {
    help: () => [
      'Available commands:',
      ...[
        ['whoami', 'who is this?'],
        ['experience', 'where I work'],
        ['projects', 'what I have built'],
        ['skills', 'the toolkit'],
        ['curl api/aditya', 'me, as JSON'],
        ['contact', 'how to reach me'],
        ['resume', 'download the PDF'],
        ['f1', 'off the track'],
        ['clear', 'clean the screen'],
      ].flatMap(([c, d]) => [['key', `\n  ${c.padEnd(17)}`], d]),
    ],
    whoami: () => [
      ['hl', 'Aditya Kakade'], ' — AI Engineer Intern @ Zycus Infotech, Mumbai.',
      '\nIntegrated M.Tech in Artificial Intelligence, VIT Bhopal (2027).',
      '\nI build LLM systems and the backends that keep them fast.',
    ],
    experience: () => [
      ['hl', 'Zycus Infotech'], ' · AI Engineer Intern · Jun 2026 – Present',
      '\n  › User Hub    access gateway for 100+ products (FastAPI, OAuth 2.0)',
      '\n  › Zyra        Teams IT chatbot, 8 M365 admin workflows',
      '\n  › NL query    LangGraph agent with MCP tools',
      '\n  › ITIS        FastAPI + Docker issue portal, 35% faster resolution',
    ],
    projects: () => [
      ['hl', 'LLM Strategy Agent'], '      92% eval pass rate (gpt-oss-120b, 39 cases)',
      '\n', ['hl', 'MedRAG'], '                  98.0% top-1 retrieval on PubMedQA',
      '\n', ['hl', 'Adaptive LLM Gateway'], '    two-tier exact + semantic cache (thesis)',
      '\n', ['muted', 'Scroll up to S2 for details.'],
    ],
    skills: () => [
      ['key', 'lang   '], 'Python, SQL, C++, TypeScript',
      '\n', ['key', 'ai     '], 'LangChain, LangGraph, MCP, RAG, embeddings, evals',
      '\n', ['key', 'backend'], ' FastAPI, asyncio, Pydantic, SQLAlchemy, pytest',
      '\n', ['key', 'infra  '], 'PostgreSQL/pgvector, Redis, FAISS, Docker, GitHub Actions',
    ],
    'curl api/aditya': () => [['muted', 'HTTP/1.1 200 OK\ncontent-type: application/json\n\n'], apiJson],
    contact: () => [
      ['key', 'email    '], 'adityaakakade@gmail.com',
      '\n', ['key', 'linkedin '], 'linkedin.com/in/adityaakakade',
      '\n', ['key', 'github   '], 'github.com/Adityak1507',
      '\n', ['key', 'leetcode '], 'leetcode.com/u/m4chine07',
    ],
    resume: () => {
      const a = document.createElement('a');
      a.href = 'assets/Aditya_Kakade_Resume.pdf';
      a.download = '';
      a.click();
      return ['Downloading résumé… ', ['key', 'done.']];
    },
    f1: () => [
      ['hl', 'Lights out and away we go.'],
      '\nF1 is a backend problem at 300 km/h: telemetry in, decisions out,',
      '\nand every millisecond accounted for. That is how I like to build.',
    ],
    sudo: () => [['muted', 'Permission denied. Nice try, though.']],
    ls: () => ['experience/  projects/  skills/  resume.pdf  pit_wall.sh'],
  };
  COMMANDS.curl = COMMANDS['curl api/aditya'];
  COMMANDS['curl api'] = COMMANDS['curl api/aditya'];

  const writeLines = async (parts, fast) => {
    const block = document.createElement('div');
    termOut.appendChild(block);
    for (const part of parts) {
      const [cls, text] = Array.isArray(part) ? part : ['', part];
      const span = document.createElement('span');
      if (cls) span.className = cls;
      block.appendChild(span);
      if (fast || reduceMotion) { span.textContent = text; continue; }
      // type in small chunks so long output stays snappy
      for (let i = 0; i < text.length; i += 3) {
        span.textContent = text.slice(0, i + 3);
        termOut.scrollTop = termOut.scrollHeight;
        await sleep(8);
      }
    }
    termOut.scrollTop = termOut.scrollHeight;
  };

  const run = async (raw) => {
    const cmd = raw.trim().toLowerCase().replace(/\s+/g, ' ');
    if (!cmd || busy) return;
    busy = true;
    history.push(cmd);
    histIdx = history.length;
    const echo = document.createElement('div');
    echo.className = 'cmd';
    echo.textContent = cmd;
    termOut.appendChild(echo);
    if (cmd === 'clear') {
      termOut.innerHTML = '';
    } else if (COMMANDS[cmd]) {
      await writeLines(COMMANDS[cmd](), cmd.startsWith('curl'));
    } else {
      await writeLines([['muted', `command not found: ${cmd.slice(0, 40)} — try `], ['key', 'help']]);
    }
    termOut.scrollTop = termOut.scrollHeight;
    busy = false;
  };

  termForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = termInput.value;
    termInput.value = '';
    run(v);
  });
  termInput.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' && histIdx > 0) { termInput.value = history[--histIdx]; e.preventDefault(); }
    if (e.key === 'ArrowDown') { histIdx = Math.min(histIdx + 1, history.length); termInput.value = history[histIdx] || ''; e.preventDefault(); }
  });
  document.querySelectorAll('.term-chips button').forEach((b) => b.addEventListener('click', () => run(b.dataset.cmd)));
  document.getElementById('terminal').addEventListener('click', (e) => {
    if (!e.target.closest('button') && window.getSelection().isCollapsed) termInput.focus({ preventScroll: true });
  });

  // Greet once the terminal is on screen
  const termObserver = new IntersectionObserver((entries) => {
    if (!entries[0].isIntersecting) return;
    termObserver.disconnect();
    writeLines([['muted', 'Pit wall radio connected. '], 'Type ', ['key', 'help'], ' or tap a command below.']);
  }, { threshold: 0.4 });
  termObserver.observe(document.getElementById('terminal'));

  // ---------- Copy email ----------
  const toast = document.getElementById('toast');
  let toastTimer;
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2000);
  };
  document.getElementById('copyEmail').addEventListener('click', async (e) => {
    const email = e.currentTarget.dataset.email;
    try {
      await navigator.clipboard.writeText(email);
      showToast('Email copied to clipboard');
    } catch (err) {
      showToast(email);
    }
  });
})();
