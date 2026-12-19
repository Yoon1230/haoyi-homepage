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
  let paused = html.hasAttribute('data-still');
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
  const lap = 2.7;
  const whales = [...document.querySelectorAll('.whale')].map((button, index) => {
    const w = { button, index, start: -Infinity, beats: 0, bubbles: [] };
    button.addEventListener('click', () => {
      if (!paused && time - w.start < lap) return;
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
  // The body axis points from the head to the tail. Follow the opposite of
  // the path tangent, banking a little ahead of each turn.
  function swim(w, margin) {
    const { button, index } = w;
    const elapsed = time - w.start;
    const dashing = !paused && elapsed < lap;
    const t = dashing ? elapsed / lap : 0;
    const rush = t * t * (3 - 2 * t);
    if (!paused && !dashing && Number.isFinite(w.start)) {
      w.beats += 4 * PI;
      w.start = -Infinity;
    }
    const side = index ? 1 : -1;
    const theta = time * (index ? 0.209 : 0.18) - (index ? 0.89 : 0.67) + 2 * PI * rush;
    const size =
      (mobile ? min(148, margin * 0.92) : min(299, margin * 0.93, H * 0.4)) * (index ? 0.89 : 1);
    const across = min(size * 0.215, margin * 0.18);
    const rise = mobile ? min(54, 108 - size * 0.49) : min(H * 0.274, (H - size) * 0.435);
    const pivot = mobile ? 184 - scrollY : H * 0.505;
    const steer = 1.14 + min(1.55, (rise / max(1, across)) * 0.26);
    // Pull into the middle of the margin on turns so the tail clears links and text.
    const stride = cos(theta);
    const bank = stride * stride;
    const scale = 0.94 + 0.06 * bank;
    const length = size * scale;
    const angle = Math.atan2(-side * steer * stride, side * sin(theta));
    const cx =
      (index ? W - margin / 2 : margin / 2) +
      side * across * stride * (0.5 + 0.5 * bank) +
      mouseX * min(13, margin * 0.05) * bank;
    const cy = pivot + side * rise * sin(theta) + mouseY * min(12, margin * 0.05);
    const phase = time * (index ? 1.18 : 1.28) + 1.65 * index + w.beats + 4 * PI * rush;
    const light = html.dataset.theme === 'dark' ? 0.89 : 0.75;
    const hover = button.matches(':hover,:focus-visible') && !paused;
    const opacity = light * (mobile ? 0.8 : 1) * (hover ? 1.28 : 1) * (1 + 0.35 * sin(PI * t));
    Object.assign(w, { cx, cy, length, angle });
    const width = min(margin * 0.58, max(42, size * 0.44)),
      height = max(35, size * 1.05);
    button.hidden = false;
    button.style.width = width + 'px';
    button.style.height = height + 'px';
    button.style.transform = `translate(${cx - width / 2}px, ${cy - height / 2}px) rotate(${angle - PI / 2}rad) scale(${scale})`;
    button.toggleAttribute('data-swimming', dashing);
    whale(cx, cy, length, angle, phase, min(1, opacity));
    splash(w, elapsed);
  }

  // One overlay for the pointer, and short-lived rings for intentional clicks.
  // Touch drags and text selection never emit water particles.
  const fine = matchMedia('(any-hover: hover) and (any-pointer: fine) and (forced-colors: none)');
  const highContrast = matchMedia('(forced-colors: active)');
  const ring = document.createElement('div');
  ring.className = 'pointer-ring';
  ring.setAttribute('aria-hidden', 'true');
  ring.hidden = true;
  document.body.append(ring);
  const waves = [];
  let lit = null,
    pointerFrame = 0;
  function clearPointer() {
    cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
    ring.hidden = true;
    lit?.removeAttribute('data-lit');
    lit = null;
  }
  function reflect(e) {
    pointerFrame = 0;
    if (paused || e.buttons || e.target.closest('dialog') || !e.target.isConnected) {
      clearPointer();
      return;
    }
    const next = e.target.closest('.glass,.paper,#news-items li,.school');
    if (next !== lit) {
      lit?.removeAttribute('data-lit');
      lit = next;
    }
    if (lit) {
      const rect = lit.getBoundingClientRect();
      lit.style.setProperty('--mx', e.clientX - rect.left + 'px');
      lit.style.setProperty('--my', e.clientY - rect.top + 'px');
      lit.setAttribute('data-lit', '');
    }
    const link = e.target.closest('button:enabled,a[href]');
    const reading = e.target.closest('p,h1,h2,h3,time,.authors,#news-items li,pre,textarea,input');
    ring.hidden = !!(!link && reading);
    ring.classList.toggle('over-control', !!link);
    ring.style.translate = e.clientX + 'px ' + e.clientY + 'px';
  }
  function ripple(e) {
    if (
      paused ||
      e.button !== 0 ||
      e.target.closest('dialog,#motion') ||
      document.querySelector('dialog[open]') ||
      highContrast.matches
    )
      return;
    const action = e.target.closest('a,button');
    if (
      !action &&
      (e.target.closest('p,h1,h2,h3,.authors,pre,input,textarea') ||
        getSelection()?.isCollapsed === false)
    )
      return;
    const x = e.clientX,
      y = e.clientY;
    const ping = document.createElement('i');
    ping.className = 'tap-wave';
    ping.setAttribute('aria-hidden', 'true');
    ping.style.translate = x + 'px ' + y + 'px';
    document.body.append(ping);
    const remove = () => ping.remove();
    ping.addEventListener('animationend', remove, { once: true });
    ping.addEventListener('animationcancel', remove, { once: true });
    if (!ping.getAnimations().length) remove();
    if (!action) {
      if (waves.length === 4) waves.shift();
      waves.push({ x, y, start: time });
    }
  }
  function drawWaves() {
    for (let i = waves.length - 1; i >= 0; i--) {
      const { x, y, start } = waves[i];
      const f = (time - start) / 0.92;
      if (f >= 1) {
        waves.splice(i, 1);
        continue;
      }
      const r = (mobile ? 66 : 86) * sqrt(f);
      ctx.globalAlpha = 0.72 * (1 - f) ** 2;
      for (let j = 0; j < 24; j++) {
        const a = (j * PI) / 12;
        ctx.beginPath();
        ctx.arc(x + r * cos(a), y + 0.65 * r * sin(a), j % 3 ? 1.15 : 2, 0, 2 * PI);
        if (j % 3) ctx.fill();
        else ctx.stroke();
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
    if ((!mobile && pad >= 34) || (mobile && scrollY < 305)) {
      const margin = mobile ? (W - 196) / 2 : pad;
      for (const w of whales) swim(w, margin);
    } else {
      for (const w of whales) w.button.hidden = true;
    }
    drawWaves();
    ctx.globalAlpha = 1;
  }
  function resize() {
    clearPointer();
    waves.length = 0;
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
    // Reserve full-rate drawing for short interactions.
    const active = waves.length || whales.some((w) => time - w.start < lap);
    if (now - prev >= 1000 / (active ? 60 : 30) - 1) {
      if (prev) time += min(90, now - prev) / 1000;
      prev = now;
      draw();
    }
    frame = requestAnimationFrame(run);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    clearPointer();
    waves.length = 0;
    document.querySelectorAll('.tap-wave').forEach((el) => el.remove());
    if (paused) {
      html.removeAttribute('data-intro');
      document
        .getAnimations()
        .filter((a) => a.id === 'filter')
        .forEach((a) => a.cancel());
    }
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
    try {
      paused ||= localStorage.getItem('hz-still') === 'yes';
    } catch {}
    refresh();
  });
  addEventListener('resize', resize, { passive: true });
  addEventListener(
    'scroll',
    () => {
      clearPointer();
      waves.length = 0;
      if (mobile && paused) draw();
    },
    { passive: true },
  );
  addEventListener(
    'pointermove',
    (e) => {
      if (!paused && e.pointerType === 'mouse' && fine.matches) {
        cancelAnimationFrame(pointerFrame);
        pointerFrame = requestAnimationFrame(() => reflect(e));
        mouseX = e.clientX / W - 0.5;
        mouseY = e.clientY / H - 0.5;
      }
    },
    { passive: true },
  );
  let pointerType;
  document.addEventListener(
    'pointerdown',
    (e) => {
      clearPointer();
      pointerType = e.pointerType;
      if (pointerType === 'mouse') ripple(e);
    },
    { passive: true },
  );
  document.addEventListener('pointerleave', clearPointer);
  document.addEventListener('pointercancel', clearPointer);
  // Waiting for a tap on touch screens prevents ripples while scrolling.
  document.addEventListener(
    'click',
    (e) => {
      if (e.detail > 0 && (e.pointerType || pointerType) !== 'mouse') ripple(e);
    },
    { passive: true },
  );
  addEventListener('blur', clearPointer);
  fine.addEventListener('change', clearPointer);
  document.addEventListener('visibilitychange', refresh);
  new MutationObserver(() => {
    buildAtlas();
    draw();
  }).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
  buildAtlas();
  resize();
  refresh();
})();
