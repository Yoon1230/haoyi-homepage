(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const html = document.documentElement;
  const { sin, cos, PI, max, min, abs, sqrt } = Math;

  const canvas = $('#field'),
    ctx = canvas.getContext('2d');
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
        p.y * cr -
        z * sr +
        0.065 * bend * bend * sin(phase * 0.8 - 3 * u) +
        0.009 * cos(phase + 2 * u);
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
  // Hit targets follow the actual body, leaving the rest of the canvas transparent to clicks.
  const whales = [...document.querySelectorAll('.whale')].map((button, index) => {
    const w = { button, index, start: -Infinity, beats: 0, bubbles: [] };
    button.addEventListener('click', () => {
      if (!paused && time - w.start < 2.7) return;
      const { cx, cy, angle, length } = w;
      const x = cx - 0.31 * cos(angle) * length,
        y = cy - 0.31 * sin(angle) * length;
      const count = mobile ? 12 : 22;
      w.bubbles = Array.from({ length: count }, (_, i) => ({
        x: x + (rand() - 0.5) * length * 0.3,
        y: y + (rand() - 0.5) * length * 0.22 + (mobile ? scrollY : 0),
        age: rand() * 0.37,
        radius: (0.008 + 0.019 * rand()) * length + 0.8,
        speed: 0.34 + rand() * 0.52,
        drift: (rand() - 0.5) * 0.96,
        wobble: i * 3.84,
      }));
      w.start = time;
      if (paused) {
        // A stationary splash for visitors who have disabled motion.
        draw();
        clearTimeout(w.reset);
        w.reset = setTimeout(() => {
          w.bubbles = [];
          w.start = -Infinity;
          draw();
        }, 900);
      }
    });
    return w;
  });
  function splash(w, elapsed) {
    if (!w.bubbles.length) return;
    if (elapsed > 1.9) {
      w.bubbles = [];
      return;
    }
    const length = w.length;
    ctx.save();
    for (const p of w.bubbles) {
      const t = p.age + (paused ? 0.16 : elapsed);
      if (t >= 1.9) continue;
      const r = p.radius * (0.78 + 0.44 * t);
      const x = p.x + length * (p.drift * t + 0.034 * sin(t * 6 + p.wobble));
      const y = p.y - length * p.speed * t * 0.65 - (mobile ? scrollY : 0);
      ctx.globalAlpha = 0.85 * (1 - t / 1.9);
      ctx.lineWidth = mobile ? 0.9 : 1.25;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x - r * 0.28, y - r * 0.32, max(0.55, r * 0.18), 0, 2 * PI);
      ctx.fill();
    }
    ctx.restore();
  }
  function swim(w, cx, cy, length, angle, phase, opacity) {
    const { button, index } = w;
    const elapsed = time - w.start;
    const dashing = !paused && elapsed < 2.7;
    if (!paused && !dashing && Number.isFinite(w.start)) {
      w.beats += 4 * PI;
      w.start = -Infinity;
    }
    phase += w.beats;
    const sign = index ? 1 : -1;
    if (dashing) {
      // One continuous lap, accelerating into a dive and gliding back from the far edge.
      const t = elapsed / 2.7;
      const u = t * t * (3 - 2 * t);
      const beat = sin(PI * t);
      const top = mobile ? 73 - scrollY : 0;
      const bottom = mobile ? 294 - scrollY : H;
      const above = top - length * 0.62;
      const lap = bottom - top + length * 1.24;
      cy = above + ((cy - above + sign * u * lap + lap) % lap);
      cx += sign * sin(2 * PI * u) * length * 0.135;
      angle += beat * (PI / 2 + PI * index - angle + 0.15 * cos(2 * PI * u));
      phase += 4 * PI * u;
      opacity = min(1, opacity * (1 + beat * 0.6));
    }
    const hovered = button.matches(':hover,:focus-visible');
    if (hovered && !paused) opacity = min(1, opacity * 1.32);
    Object.assign(w, { cx, cy, length, angle });
    const width = min(mobile ? W : pad * 0.85, max(42, length * 0.44)),
      height = length * 1.05;
    button.hidden = false;
    button.style.width = width + 'px';
    button.style.height = height + 'px';
    button.style.transform =
      'translate(' +
      (cx - width / 2) +
      'px,' +
      (cy - height / 2) +
      'px) rotate(' +
      (angle - PI / 2) +
      'rad)';
    button.toggleAttribute('data-swimming', dashing);
    if (mobile && dashing) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 73 - scrollY, W, 221);
      ctx.clip();
    }
    whale(cx, cy, length, angle, phase, opacity);
    if (mobile && dashing) ctx.restore();
    splash(w, elapsed);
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
    if ((!mobile && pad >= 34) || (mobile && scrollY < 305)) {
      const L = mobile
        ? min(148, (W - 200) * 0.54)
        : min(299, (pad < 70 ? 1.38 : 1.08) * pad, H * 0.41);
      const px = mobile ? (W - 196) * 0.245 : pad * 0.48;
      const offset = mobile ? 4 : min(18, pad * 0.065);
      const side = mobile ? 1.21 : pad < 70 ? 1.38 : 1.11;
      const drift = sin(time * 0.217) * offset + mouseX * offset * 0.42;
      const light = (dark ? 0.89 : 0.75) * (mobile ? 0.78 : 1);
      swim(
        whales[0],
        px + drift,
        (mobile ? 175 - scrollY : H * 0.435) + offset * 2.6 * sin(time * 0.174 + 0.27) + mouseY * 8,
        L,
        side + 0.09 * cos(time * 0.265),
        time * 1.28,
        light,
      );
      swim(
        whales[1],
        W - px + drift * 0.68,
        (mobile ? 182 - scrollY : H * 0.325) + offset * 2.35 * cos(time * 0.157 + 0.8) + mouseY * 6,
        L * 0.88,
        PI + side + 0.14 * sin(time * 0.22),
        time * 1.18 + 1.65,
        light * 0.95,
      );
    } else {
      for (const w of whales) w.button.hidden = true;
    }
    ctx.globalAlpha = 1;
  }
  function resize() {
    for (const w of whales) {
      w.bubbles = [];
      w.start = -Infinity;
    }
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
    for (const w of whales) {
      w.bubbles = [];
      w.start = -Infinity;
      clearTimeout(w.reset);
    }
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
