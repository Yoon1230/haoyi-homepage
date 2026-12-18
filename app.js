(() => {
  'use strict';
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const all = (selector, parent = document) => [...parent.querySelectorAll(selector)];
  const words = JSON.parse($('#labels').textContent);
  const html = document.documentElement;
  const store = (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch {}
  };
  const label = (button, title) => {
    button.title = title;
    button.setAttribute('aria-label', title);
  };

  function theme(mode) {
    html.dataset.theme = mode;
    label($('#theme'), mode === 'dark' ? words.light : words.dark);
  }
  theme(html.dataset.theme === 'dark' ? 'dark' : 'light');
  $('#theme').onclick = () => {
    theme(html.dataset.theme === 'dark' ? 'light' : 'dark');
    store('hz-theme', html.dataset.theme);
  };

  const links = all('nav a');
  const sections = links.map((a) => $(a.hash));
  const language = $('.language');
  let selected = 0;
  let lock = null;
  let queued = false;
  function indicator(item) {
    const parent = item.parentElement;
    parent.style.setProperty('--pill-x', item.offsetLeft + 'px');
    parent.style.setProperty('--pill-w', item.offsetWidth + 'px');
    parent.classList.add('ready');
  }
  function updatePosition() {
    queued = false;
    const end = html.scrollHeight - innerHeight;
    const y = Math.max(0, Math.min(end, scrollY));
    $('.scroll-meter').style.transform = 'scaleX(' + (end ? y / end : 0) + ')';
    let active = sections.findLastIndex((s) => s.getBoundingClientRect().top <= 135);
    if (end - y < 3) active = sections.length - 1;
    if (lock !== null && end - y < 3) active = lock;
    selected = Math.max(0, active);
    links.forEach((a, i) => {
      if (i === selected) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
    indicator(links[selected]);
    language.hash = selected ? links[selected].hash : '';
  }
  function scheduleUpdate() {
    if (!queued) requestAnimationFrame(updatePosition);
    queued = true;
  }
  for (const event of ['scroll', 'resize', 'pageshow'])
    addEventListener(event, scheduleUpdate, { passive: true });
  for (const event of ['wheel', 'touchstart', 'keydown'])
    addEventListener(
      event,
      () => {
        lock = null;
      },
      { passive: true },
    );
  links.forEach((a, i) => {
    a.onclick = () => {
      lock = i;
      scheduleUpdate();
    };
  });
  updatePosition();

  const news = $('#toggle-news');
  news.onclick = () => {
    const open = news.getAttribute('aria-expanded') === 'true';
    all('#news-items li')
      .slice(4)
      .forEach((li) => {
        li.hidden = open;
      });
    news.setAttribute('aria-expanded', String(!open));
    $('span', news).textContent = open ? words.news : words.less;
    scheduleUpdate();
  };
  const papers = all('.paper');
  const refreshPills = () => {
    indicator(links[selected]);
    indicator($('[data-filter][aria-pressed=true]'));
  };
  document.fonts.ready.then(refreshPills);
  addEventListener('resize', refreshPills);

  function filter(category) {
    all('[data-filter]').forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.filter === category)),
    );
    indicator($('[data-filter][aria-pressed=true]'));
    papers.forEach((p) => {
      p.hidden = !p.dataset.tags.split(' ').includes(category);
    });
    scheduleUpdate();
  }
  all('[data-filter]').forEach((button) => {
    button.onclick = () => filter(button.dataset.filter);
  });
  all('[data-category]').forEach((a) => {
    a.onclick = () => filter(a.dataset.category);
  });
  function revealPaper(hash) {
    const match = papers.find((p) => '#' + p.id === hash);
    if (match?.hidden) {
      filter('all');
      match.scrollIntoView();
    }
    if (match) language.hash = hash;
  }
  all('.paper-jump').forEach((a) => a.addEventListener('click', () => revealPaper(a.hash)));
  addEventListener('hashchange', () => revealPaper(location.hash));

  let messageTimer;
  async function copy(text, button, fallback) {
    let done = false;
    try {
      await navigator.clipboard.writeText(text);
      done = true;
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.cssText = 'position:fixed;top:0;opacity:0';
      (button.closest('dialog') || document.body).append(area);
      area.select();
      try {
        done = document.execCommand('copy');
      } catch {}
      area.remove();
      button.focus({ preventScroll: true });
    }
    if (!done) {
      const range = document.createRange();
      range.selectNodeContents(fallback);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
    }
    const response = done ? words.copied : words.failed;
    button.classList.toggle('success', done);
    const textLabel = $('span', button);
    if (textLabel) {
      textLabel.dataset.initial ||= textLabel.textContent;
      textLabel.textContent = response;
    } else {
      $('#status').textContent = response;
      $('#status').classList.add('show');
      clearTimeout(messageTimer);
      messageTimer = setTimeout(() => $('#status').classList.remove('show'), 1650);
    }
    clearTimeout(button.returnTimer);
    button.returnTimer = setTimeout(() => {
      button.classList.remove('success');
      if (textLabel) textLabel.textContent = textLabel.dataset.initial;
    }, 1650);
  }
  $('#copy-name').onclick = (e) =>
    copy($('#name [lang]').textContent, e.currentTarget, $('#name [lang]'));
  $('#copy-mail').onclick = (e) => copy($('.address a').textContent, e.currentTarget, $('.address a'));
  all('dialog').forEach((dialog) => {
    $('.dismiss', dialog).onclick = () => dialog.close();
    dialog.addEventListener('click', (e) => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        dialog.close();
    });
  });
  all('.bib').forEach((button) => {
    button.onclick = () => {
      $('#cite pre').textContent = $('.citation', button.closest('.paper')).content.textContent;
      $('#cite').showModal();
    };
  });
  $('#copy-bib').onclick = (e) => copy($('#cite pre').textContent, e.currentTarget, $('#cite pre'));

  const viewer = $('#viewer');
  const viewport = $('.viewport');
  const image = $('.viewport img');
  let zoom = 1;
  function resizeFigure(scale) {
    const cx = (viewport.scrollLeft + viewport.clientWidth / 2) / (viewport.scrollWidth || 1);
    const cy = (viewport.scrollTop + viewport.clientHeight / 2) / (viewport.scrollHeight || 1);
    zoom = Math.max(1, Math.min(5, scale));
    image.style.width = 100 * zoom + '%';
    viewport.classList.toggle('zoomed', zoom > 1);
    $('#minus').disabled = zoom === 1;
    $('#plus').disabled = zoom === 5;
    viewport.scrollLeft = cx * viewport.scrollWidth - viewport.clientWidth / 2;
    viewport.scrollTop = cy * viewport.scrollHeight - viewport.clientHeight / 2;
  }
  $('.viewport img').onclick = () => resizeFigure(zoom === 1 ? 2 : 1);
  $('#plus').onclick = () => resizeFigure(zoom + 1);
  $('#minus').onclick = () => resizeFigure(zoom - 1);
  all('.diagram').forEach((button) => {
    button.onclick = () => {
      const thumb = $('img', button);
      image.src = thumb.src;
      image.alt = thumb.alt;
      $('#fig-name').textContent = thumb.alt;
      viewer.showModal();
      resizeFigure(1);
    };
  });
  viewer.addEventListener('keydown', (e) => {
    if (e.key === '+' || e.key === '=') resizeFigure(zoom + 1);
    if (e.key === '-') resizeFigure(zoom - 1);
  });

  // Each slide has its own six-second reading interval. Stop on the final slide.
  const story = $('#story');
  const slides = all('.slide');
  const segments = all('.segments i');
  const pause = $('#pause');
  const duration = 6000;
  let current = 0,
    elapsed = 0,
    last = 0,
    frame = 0,
    playing = false;
  function progress() {
    segments.forEach((node, i) =>
      node.style.setProperty('--done', i < current ? 1 : i === current ? elapsed / duration : 0),
    );
  }
  function slide(i) {
    current = Math.min(slides.length - 1, Math.max(0, i));
    slides.forEach((node, j) => {
      node.hidden = j !== current;
    });
    $('.counter').textContent = current + 1 + ' / ' + slides.length;
    $('#prev').disabled = current === 0;
    $('#next').disabled = current === slides.length - 1;
    pause.classList.remove('ended');
    elapsed = 0;
    progress();
  }
  function tick(now) {
    elapsed += Math.max(0, now - last);
    last = now;
    if (elapsed >= duration) {
      if (current === slides.length - 1) {
        elapsed = duration;
        progress();
        play(false);
        pause.classList.add('ended');
        return;
      }
      slide(current + 1);
    }
    progress();
    frame = requestAnimationFrame(tick);
  }
  function play(value) {
    playing = value;
    cancelAnimationFrame(frame);
    if (playing) {
      if (elapsed >= duration) slide(0);
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
    pause.classList.toggle('paused', !playing);
    label(pause, playing ? words.pause : words.play);
    story.classList.toggle('paused', !playing);
  }
  $('#meet').onclick = () => {
    story.showModal();
    slide(0);
    play(!html.hasAttribute('data-still') && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  };
  pause.onclick = () => play(!playing);
  $('#next').onclick = () => slide(current + 1);
  $('#prev').onclick = () => slide(current - 1);
  story.onclose = () => play(false);
  story.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') $('#prev').click();
    if (e.key === 'ArrowRight') $('#next').click();
    if (e.code === 'Space') {
      e.preventDefault();
      pause.click();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && story.open) play(false);
  });
})();
