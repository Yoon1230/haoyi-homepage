(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const html = document.documentElement;
  const { sin, cos, PI, max, min, abs, sqrt } = Math;

  // Small, illustrative signal diagrams for the research tour and project links.
  for (const box of document.querySelectorAll('[data-plot]')) {
    const kind = box.dataset.plot;
    const wide = box.closest('.slide');
    let drawing = '';
    const point = (x, y, r, opacity) =>
      `<circle cx="${x}" cy="${y}" r="${r}" opacity="${opacity}" fill="currentColor"/>`;
    const events = /events|evturm/.test(kind);
    if (kind === 'evtsr') {
      const bitmap = [
        '11110100011111',
        '10000100010010',
        '11100100010010',
        '10000010100010',
        '11110001000010',
      ];
      bitmap.forEach((line, y) =>
        [...line].forEach((bit, x) => {
          if (bit === '1') drawing += point(18 + x * 28, 22 + y * 28, 10, 0.93);
          else if ((x + y) % 3 === 0) drawing += point(18 + x * 28, 22 + y * 28, 4, 0.29);
        }),
      );
      box.innerHTML = `<svg aria-hidden="true" viewBox="0 0 400 155">${drawing}</svg>`;
      continue;
    }
    for (let row = 0; row < 3; row++) {
      const base = 30 + 47 * row;
      const data = [];
      for (let i = 0; i <= 100; i++) {
        const x = 10 + 3.8 * i,
          k = i * 0.22;
        const y =
          base + 13 * sin(k + row * 0.7) + 5 * cos(k * 2.3 + row) + (row - 1) * sin(k * 0.35) * 6;
        data.push(`${x},${y}`);
        if (i % 8 === 0) drawing += point(x, base, wide ? 1 : 2, 0.2);
        const sample = events
          ? i % 2
          : kind === 'irregular'
            ? (i * i + 7 * row * i + row) % 17 < 4
            : i % 9 === 0;
        if (sample) drawing += point(x, y, wide ? 3 : 5, 0.86 - row * 0.15);
        if (events) {
          drawing += point(x, y + 13 * sin(i * 7.53), wide ? 1.4 : 4, 0.55);
          drawing += point(x, y - 9 * cos(i * 5.3), wide ? 1.6 : 4, 0.4);
        }
      }
      if (!events)
        drawing += `<polyline points="${data.join(' ')}" stroke="currentColor" stroke-width="${wide ? 1.6 : 6}" fill="none" opacity="${kind === 'irregular' ? 0.28 : 0.95 - row * 0.23}"/>`;
    }
    box.innerHTML = `<svg aria-hidden="true" viewBox="0 0 400 155">${drawing}</svg>`;
  }

  const canvas = $('#field'),
    ctx = canvas.getContext('2d');
  const logo = $('#knot'),
    ink = logo.getContext('2d');
  const control = $('#motion'),
    labels = JSON.parse($('#labels').textContent);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches;
  try {
    paused ||= localStorage.getItem('hz-still') === 'yes';
  } catch {}
  let W,
    H,
    pad,
    mobile,
    dpr,
    time = 0,
    frame = 0,
    prev = 0,
    mouseX = 0,
    mouseY = 0;
  let seed = 319;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const glyphs = [
    '0',
    '1',
    '·',
    '+',
    ':',
    '⁕',
    '∿',
    '≡',
    '∴',
    '2',
    '∗',
    '~',
    '∑',
    '·',
    '･',
    '+',
    '∵',
    '•',
  ];
  const pick = () => glyphs[Math.floor(rand() * glyphs.length)];
  const particles = Array.from({ length: 215 }, () => ({
    x: rand(),
    y: rand(),
    depth: rand(),
    a: rand() * PI * 2,
  }));
  // Local coordinates run from the rostrum to the notch of the flukes.
  // Sample rings on an elliptical body, paired flippers and swept flukes.
  const skin = [];
  function sample(x, y, z, alpha, region = 'body', g = pick()) {
    skin.push({ x, y, z, alpha, region, g });
  }
  const profile = [
    [0, 0.011, 0.008],
    [0.023, 0.056, 0.036],
    [0.07, 0.089, 0.066],
    [0.16, 0.112, 0.096],
    [0.27, 0.118, 0.107],
    [0.38, 0.108, 0.105],
    [0.53, 0.083, 0.083],
    [0.68, 0.052, 0.057],
    [0.8, 0.032, 0.038],
    [0.9, 0.018, 0.024],
    [0.94, 0.016, 0.015],
  ];
  for (let row = 0; row < 52; row++) {
    const x = row * 0.0183;
    const i = profile.findIndex((p) => p[0] > x);
    const [x0, b0, h0] = profile[i - 1],
      [x1, b1, h1] = profile[i];
    const f = (x - x0) / (x1 - x0),
      b = b0 + (b1 - b0) * f,
      h = h0 + (h1 - h0) * f;
    const n = Math.ceil((PI * b) / 0.016);
    for (let j = 0; j <= n; j++) {
      const a = PI * (j / n - 0.5);
      const y = b * sin(a),
        z = h * cos(a);
      sample(
        x,
        y,
        z,
        0.28 + 0.33 * cos(a) + 0.23 * rand(),
        'body',
        j % 4 === 0 && row < 24 ? '∶' : pick(),
      );
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 16; i++) {
      const u = i / 16,
        spread = 0.05 * sqrt(1 - u) * (0.68 + 0.65 * sin(PI * u));
      for (let s = -spread; s < spread; s += 0.017) {
        sample(
          0.31 + 0.284 * u + s,
          side * (0.085 + 0.15 * u + 0.012 * sin(PI * u)),
          -0.012 + u * 0.035,
          0.46 + rand() * 0.35,
          'flipper',
        );
      }
    }
    for (let i = 0; i < 13; i++) {
      const u = i / 12,
        start = 0.849 + 0.177 * u ** 1.8,
        end = 0.974 + 0.032 * sin(PI * u) + 0.062 * u ** 4;
      for (let x = start; x < end; x += 0.016)
        sample(x, side * (0.008 + 0.166 * u), 0.012 * sin(PI * u), 0.45 + rand() * 0.42, 'tail');
    }
  }
  // Atlas of tiny math symbols. Rendering from a cached atlas keeps animation light.
  let atlas;
  function buildAtlas() {
    atlas = document.createElement('canvas');
    atlas.width = glyphs.length * 34;
    atlas.height = 34;
    const a = atlas.getContext('2d');
    a.fillStyle = html.dataset.theme === 'dark' ? '#8acdec' : '#3581ac';
    a.font = '500 26px Menlo, monospace';
    a.textAlign = 'center';
    a.textBaseline = 'middle';
    glyphs.forEach((g, i) => a.fillText(g, 17 + i * 34, 17));
    skin.forEach((p) => {
      p.tile = max(0, glyphs.indexOf(p.g)) * 34;
    });
  }
  function whale(cx, cy, length, angle, phase, opacity) {
    const roll = 0.37 * sin(phase * 0.43) + 0.12;
    const sr = sin(roll),
      cr = cos(roll);
    const sway = sin(phase);
    const co = cos(angle),
      si = sin(angle);
    const size = max(3.4, length * 0.029);
    for (const p of skin) {
      const u = p.x;
      const bend = max(0, (u - 0.28) / 0.75);
      const z =
        p.z +
        bend * bend * 0.143 * sin(phase * 1.24 - 3.8 * u) +
        (p.region === 'flipper' ? (0.036 * sin(phase * 1.12) * abs(p.y)) / 0.24 : 0);
      const x = u - 0.49 - 0.035 * bend * bend * (1 + 0.6 * sway) - z * 0.14;
      const y =
        p.y * cr - z * sr + 0.065 * bend * bend * sin(phase * 0.8 - 3 * u) + 0.009 * cos(phase + 2 * u);
      const px = cx + length * (co * x - si * y),
        py = cy + length * (si * x + co * y);
      ctx.globalAlpha =
        opacity * p.alpha * (p.region === 'body' ? 0.91 + 0.09 * sin(time + u * 13) : 0.92);
      ctx.drawImage(atlas, p.tile, 0, 34, 34, px - size / 2, py - size / 2, size, size);
    }
    // Air bubbles rising just above the head.
    for (let i = 0; i < 8; i++) {
      const a = (time * 0.043 + i * 0.127) % 1;
      const x = cx - 0.36 * co * length + length * (0.073 * sin(i * 6.8 + phase * 0.52) + 0.05 * a);
      const y = cy - 0.38 * si * length - a * length * 0.45;
      ctx.globalAlpha = 0.46 * opacity * sin(a * PI);
      ctx.beginPath();
      ctx.arc(x, y, 0.85 + (i % 4) * 0.43, 0, PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // A rotating trefoil rendered as a band of sampled points.
  function drawKnot() {
    ink.clearRect(0, 0, 144, 144);
    ink.fillStyle = html.dataset.theme === 'dark' ? '#d8eaf4' : '#0b2536';
    const a = 0.66 + 0.29 * sin(time * 0.44),
      b = time * 0.26;
    for (let i = 0; i < 122; i++) {
      const t = (i / 122) * PI * 2;
      for (let j = 0; j < 6; j++) {
        const f = j / 5 - 0.5;
        const radius = 1.9 + cos(t * 3) * 0.86 + f * 0.77;
        const x = radius * cos(2 * t + b),
          y = radius * sin(t * 2 + b),
          z = sin(t * 3) * 1.08 + f * 0.73;
        const depth = sin(a) * y + cos(a) * z;
        const scale = 19.2 + depth * 0.75;
        ink.globalAlpha = 0.61 + depth * 0.14;
        ink.fillRect(71 + scale * x, 71 + scale * (y * cos(a) - z * sin(a)), 2.65, 2.65);
      }
    }
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    const dark = html.dataset.theme === 'dark';
    ctx.fillStyle = ctx.strokeStyle = dark ? '#84c7ed' : '#3886b6';
    ctx.lineWidth = 0.8;
    for (const p of particles) {
      const x = p.x * W + sin(p.a + time * 0.18) * 9 + mouseX * p.depth * 8;
      const y = ((((p.y * H - time * (1 + p.depth * 3)) % H) + H) % H) + mouseY * p.depth * 6;
      const onText = mobile ? y > 287 || abs(x - W / 2) < 113 : min(x, W - x) > pad - 6;
      const strength = onText ? 0.045 : 0.38;
      ctx.globalAlpha = strength * (0.62 + 0.34 * sin(time * 0.52 + p.a)) * (0.45 + p.depth * 0.55);
      const radius = 0.46 + p.depth * 0.96;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, 2 * PI);
      if (p.depth > 0.81) ctx.stroke();
      else ctx.fill();
    }
    if (pad > 70 || (mobile && scrollY < 305)) {
      const L = mobile ? min(148, (W - 200) * 0.54) : min(299, 1.08 * pad, H * 0.41);
      const px = mobile ? (W - 196) * 0.245 : pad * 0.466;
      const offset = mobile ? 4 : min(18, pad * 0.065);
      const side = mobile ? 1.21 : 1.11;
      const drift = sin(time * 0.217) * offset + mouseX * offset * 0.42;
      const light = (dark ? 0.89 : 0.75) * (mobile ? 0.78 : 1);
      whale(
        px + drift,
        (mobile ? 175 - scrollY : H * 0.435) + offset * 2.6 * sin(time * 0.174 + 0.27) + mouseY * 8,
        L,
        side + 0.09 * cos(time * 0.265),
        time * 1.28,
        light,
      );
      whale(
        W - px + drift * 0.68,
        (mobile ? 182 - scrollY : H * 0.325) + offset * 2.35 * cos(time * 0.157 + 0.8) + mouseY * 6,
        L * 0.88,
        PI + side + 0.14 * sin(time * 0.22),
        time * 1.18 + 1.65,
        light * 0.95,
      );
    }
    ctx.globalAlpha = 1;
    drawKnot();
  }
  function resize() {
    W = html.clientWidth;
    H = innerHeight;
    dpr = min(devicePixelRatio, 2);
    mobile = W <= 730;
    pad = (W - $('main').clientWidth) / 2;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingQuality = 'medium';
    draw();
  }
  function run(now) {
    if (now - prev > 1000 / 24) {
      if (prev) time += min(90, now - prev) / 1000;
      prev = now;
      draw();
    }
    frame = requestAnimationFrame(run);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    html.toggleAttribute('data-still', paused);
    control.querySelector('span').textContent = paused ? labels.resume : labels.reduce;
    control.setAttribute('aria-pressed', String(paused));
    prev = 0;
    if (!document.hidden && !paused) frame = requestAnimationFrame(run);
    else draw();
  }
  control.onclick = () => {
    paused = !paused;
    try {
      localStorage.setItem('hz-still', paused ? 'yes' : 'no');
    } catch {}
    refresh();
  };
  reduced.addEventListener('change', () => {
    paused = reduced.matches;
    refresh();
  });
  addEventListener('resize', resize, { passive: true });
  addEventListener(
    'scroll',
    () => {
      if (mobile && paused) draw();
    },
    { passive: true },
  );
  addEventListener(
    'pointermove',
    (e) => {
      if (!paused && e.pointerType === 'mouse') {
        mouseX = e.clientX / W - 0.5;
        mouseY = e.clientY / H - 0.5;
      }
    },
    { passive: true },
  );
  document.addEventListener('visibilitychange', refresh);
  new MutationObserver(() => {
    buildAtlas();
    draw();
  }).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
  buildAtlas();
  resize();
  refresh();
})();
