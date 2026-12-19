import { profile as me, biography, papers } from './profile.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));

const icons = JSON.parse(readFileSync('src/icons.json', 'utf8'));
const icon = (name) => {
  if (!icons[name]) throw new Error(name);
  return `<svg aria-hidden="true" class="icon ${name}" viewBox="0 0 24 24">${icons[name]}</svg>`;
};
const ext = (url, text, cls = '') =>
  `<a href="${url}" target="_blank" rel="noopener noreferrer" class="${cls}">${text}</a>`;
const forum = (p) =>
  p.forum ? 'https://openreview.net/forum?id=' + p.forum : 'https://doi.org/' + p.doi;
const figure = (p) => 'assets/figures/' + p.figure;
const paperPDF = (p) => p.pdf || 'https://openreview.net/pdf?id=' + p.forum;
const citation = (p) => {
  const year = p.venue.slice(-4);
  const fields = {
    title: '{' + p.title + '}',
    author: p.authors.join(' and '),
    booktitle: p.book,
    journal: p.journal,
    volume: p.volume,
    number: p.number,
    pages: p.pages,
    year,
    doi: p.doi,
    url: forum(p),
  };
  return (
    '@' +
    (p.book ? 'inproceedings' : 'article') +
    '{' +
    p.authors[0].split(' ').at(-1).toLowerCase() +
    year +
    p.key +
    ',\n' +
    Object.entries(fields)
      .filter(([, v]) => v)
      .map(([k, v]) => '  ' + k + ' = {' + v + '}')
      .join(',\n') +
    '\n}'
  );
};
function render(lang) {
  const zh = lang === 'zh';
  const l = (en, cn) => (zh ? cn : en);
  const labels = {
    close: l('Close', '关闭'),
    light: l('Light mode', '浅色模式'),
    dark: l('Dark mode', '深色模式'),
    copy: l('Copy email', '复制邮箱'),
    copyName: l('Copy Chinese name', '复制中文名'),
    copied: l('Copied', '已复制'),
    failed: l('Select and copy the text', '请选择并复制文字'),
    reduce: l('Pause motion', '暂停动画'),
    resume: l('Play motion', '播放动画'),
    news: l('All news', '全部动态'),
    less: l('Show less', '收起动态'),
    email: l('Email', '电子邮箱'),
  };
  const top = l('Back to top', '返回顶部');
  const nav = [
    ['about', l('About', '关于')],
    ['research', l('Research', '研究')],
    ['education', l('Education', '教育')],
  ];
  const uni = (slug, name) =>
    ext(
      me[slug],
      `<span class="school-first"><img class="seal" alt="" src="assets/${slug}.${slug === 'ustc' ? 'svg' : 'png'}">${name.split(' ')[0]}</span>${zh ? '' : ' ' + name.split(' ').slice(1).join(' ')}`,
    );
  const ustc = l('University of Science and Technology of China', '中国科学技术大学');
  const hfut = l('Hefei University of Technology', '合肥工业大学');
  const bio = biography[lang];
  const referral = l('I’d appreciate a referral', '欢迎内推');
  const formatBio = (text) => {
    let formatted = text.replace(ustc, uni('ustc', ustc)).replace(hfut, uni('hfut', hfut));
    for (const phrase of [
      l('September 2026', '2026 年 9 月'),
      l('search, advertising, and recommendation systems', '搜广推'),
      l('2022 to 2026', '2022 至 2026 年'),
    ]) {
      formatted = formatted.replace(phrase, `<strong>${phrase}</strong>`);
    }
    formatted = formatted.replace(
      referral,
      `<a class="referral" href="mailto:${me.email}">${referral}</a>`,
    );
    return `<p>${formatted}</p>`;
  };
  const socials = [
    ['mailto:' + me.email, 'Mail', labels.email],
    [me.github, 'Github', 'GitHub'],
    [me.review, 'BookOpen', 'OpenReview'],
  ];
  const byId = (id) => papers.find((p) => p.key === id);
  const jump = (id) => `<a class="paper-jump" href="#${id}">${byId(id).name}</a>`;
  const news = [
    [
      '2026-12',
      'Dec',
      l(
        `Our paper ${jump('morits')} was accepted at <strong>ICLR 2027</strong>.`,
        `论文 ${jump('morits')} 被 <strong>ICLR 2027</strong> 接收。`,
      ),
    ],
    [
      '2026-11',
      'Nov',
      l(
        `Our paper ${jump('pmsc')} was accepted at <strong>AAAI 2027</strong>.`,
        `论文 ${jump('pmsc')} 被 <strong>AAAI 2027</strong> 接收。`,
      ),
    ],
    [
      '2026-09',
      'Sep',
      l(
        `Our paper ${jump('tfns')} was accepted at <strong>NeurIPS 2026</strong>. ${ext(byId('tfns').code, 'Code ' + icon('ArrowUpRight'))}`,
        `论文 ${jump('tfns')} 被 <strong>NeurIPS 2026</strong> 接收。${ext(byId('tfns').code, '代码 ' + icon('ArrowUpRight'))}`,
      ),
    ],
    [
      '2026-09',
      'Sep',
      l(
        'I started my master’s in Computer Technology at <strong>USTC</strong>.',
        '进入<strong>中国科学技术大学</strong>攻读计算机技术硕士学位。',
      ),
    ],
    [
      '2026-06',
      'Jun',
      l(
        'I graduated from <strong>Hefei University of Technology</strong>.',
        '从<strong>合肥工业大学</strong>本科毕业。',
      ),
    ],
    [
      '2026-03',
      'Mar',
      l(
        `${jump('evtsr')} appeared in the <strong>AAAI 2026</strong> proceedings.`,
        `论文 ${jump('evtsr')} 发表于 <strong>AAAI 2026</strong>。`,
      ),
    ],
    [
      '2025-12',
      'Dec',
      l(
        `${jump('evturm')} was published online in <strong>IEEE Signal Processing Letters</strong>.`,
        `论文 ${jump('evturm')} 在线发表于 <strong>IEEE Signal Processing Letters</strong>。`,
      ),
    ],
  ];
  const filters = [
    ['all', l('All', '全部')],
    ['time', l('Time Series', '时间序列')],
    ['vision', l('Event-based Vision', '事件视觉')],
    ['first', l('First Author', '第一作者')],
  ];
  const tags = (p) => ['all', p.category, ...(p.authors[0] === me.en ? ['first'] : [])];
  const article = (p) => `
    <article class="paper" id="${p.key}" data-tags="${tags(p).join(' ')}">
      <button class="diagram" aria-label="${l('Enlarge figure', '放大图片')} · ${p.name}" data-figure="${p.key}" aria-haspopup="dialog">
        <img src="${figure(p)}" loading="lazy" alt="${p.name} ${l('architecture', '框架图')}">
        <span>${icon('Expand')}</span>
      </button>
      <div class="paper-info">
        <h3>${ext(forum(p), p.title)} <span class="venue">${p.venue}</span></h3>
        <p class="authors">${p.authors.map((a) => (a === me.en ? '<b><img class="byline-avatar" src="assets/haoyi.jpg" width="16" height="16" alt="">' + a + '</b>' : a)).join(', ')}</p>
        <div class="resources">
          ${ext(paperPDF(p), icon('FileText') + 'PDF')}
          ${p.forum ? ext(forum(p), icon('BookOpen') + 'OpenReview') : ''}
          ${p.code ? ext(p.code, icon('Github') + l('Code', '代码')) : ''}
          ${p.doi ? ext('https://doi.org/' + p.doi, icon('ArrowUpRight') + 'DOI') : ''}
          <button class="bib" data-bib="${p.key}" aria-haspopup="dialog">${icon('Quote')}BibTeX</button>
        </div>
        <p class="summary">${p[lang]}</p>
        <template class="citation">${citation(p)}</template>
      </div>
    </article>`;
  const ctrl = (id, ic, txt) =>
    `<button id="${id}" class="circle" aria-label="${txt}" title="${txt}">${icon(ic)}</button>`;
  const close = `<button class="circle dismiss" aria-label="${labels.close}" title="${labels.close}">${icon('X')}</button>`;
  const site = 'https://yoon1230.github.io/haoyi-homepage/';
  const canonical = zh ? site + 'zh.html' : site;
  const description = `${me[lang]} · USTC · ${bio[0]}`;
  return `<!doctype html>
<html lang="${l('en', 'zh-CN')}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${me[lang]} · ${zh ? me.en : me.zh} | USTC</title>
  <meta name="description" content="${description}">
  <meta name="author" content="Haoyi Zhao">
  <meta property="og:title" content="Haoyi Zhao · 赵豪宜">
  <meta property="og:description" content="${description}">
  <meta property="og:type" content="profile">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${site}assets/haoyi.jpg">
  <link rel="canonical" href="${canonical}">
  <link rel="icon" href="assets/haoyi.jpg" type="image/jpeg">
  <link rel="alternate" hreflang="en" href="${site}">
  <link rel="alternate" hreflang="zh" href="${site}zh.html">
  <link rel="stylesheet" href="style.css">
  <script>
    (() => {
      const root = document.documentElement;
      let still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      try {
        root.dataset.theme = localStorage.getItem('hz-theme') || 'light';
        still ||= localStorage.getItem('hz-still') === 'yes';
      } catch {}
      root.toggleAttribute('data-still', still);
      if (!still && (!location.hash || location.hash === '#about')) root.setAttribute('data-intro', '');
    })();
  </script>
  <script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: canonical,
    mainEntity: {
      '@type': 'Person',
      name: me.en,
      alternateName: me.zh,
      affiliation: {
        '@type': 'CollegeOrUniversity',
        name: 'University of Science and Technology of China',
      },
      alumniOf: { '@type': 'CollegeOrUniversity', name: 'Hefei University of Technology' },
      sameAs: [me.github, me.review],
      description: bio[0],
      subjectOf: papers.map((p) => ({ '@type': 'ScholarlyArticle', name: p.title, url: forum(p) })),
    },
  })}</script>
  <script defer src="app.js"></script>
  <script defer src="signal.js"></script>
</head>
<body>
  <a class="skip" href="#about">${l('Skip to content', '跳转到正文')}</a>
  <canvas id="field" aria-hidden="true"></canvas>
  <button class="whale" hidden aria-label="${l('Make the left whale dive', '让左边的鲸鱼加速游动')}"></button>
  <button class="whale" hidden aria-label="${l('Make the right whale dive', '让右边的鲸鱼加速游动')}"></button>
  <div class="scroll-meter" aria-hidden="true"></div>
  <header>
    <nav class="glass" aria-label="${l('Page sections', '页面导航')}">
      ${nav.map(([id, name], i) => `<a href="#${id}" ${i === 0 ? 'aria-current="location"' : ''}>${name}</a>`).join('')}
    </nav>
    <div class="preferences glass">
      <a class="language" href="${l('zh', 'index')}.html" lang="${l('zh-CN', 'en')}" aria-label="${l('中文版', 'English')}" title="${l('中文版', 'English')}">${l('中', 'EN')}</a>
      <button id="theme" aria-label="${labels.dark}">${icon('Moon')}${icon('Sun')}</button>
    </div>
  </header>
  <main>
    <section id="about" aria-labelledby="name">
      <div class="profile">
        <div class="photo">
          <div id="portrait"><img src="assets/haoyi.jpg" fetchpriority="high" alt="${me[lang]}" width="924" height="924"></div>
          <div class="social">
            ${socials.map(([href, ic, title]) => `<a href="${href}" target="_blank" rel="noopener noreferrer" aria-label="${title}" data-tip="${title}">${icon(ic)}</a>`).join('')}
          </div>
        </div>
        <div class="address"><a href="mailto:${me.email}">${me.email}</a><button id="copy-mail" title="${labels.copy}" aria-label="${labels.copy}">${icon('Copy')}${icon('Check')}</button></div>
        <div class="badges">
          <a href="#research" data-category="all"><span>${icon('BookOpen')}${l('Papers', '论文')}</span><b>${papers.length}</b></a>
          <a href="#research" data-category="first"><span>${icon('GraduationCap')}${l('First author', '第一作者')}</span><b>${papers.filter((p) => p.authors[0] === me.en).length}</b></a>
        </div>
      </div>
      <div class="bio">
        <h1 id="name"><span>Haoyi Zhao</span><span lang="zh-CN">赵豪宜</span><button id="copy-name" title="${labels.copyName}" aria-label="${labels.copyName}">${icon('Copy')}${icon('Check')}</button></h1>
        ${bio.map(formatBio).join('\n        ')}
      </div>
    </section>

    <section id="news">
      <div class="section-head"><h2>${l('News', '近期动态')}<i class="live" aria-hidden="true"></i></h2>
      <button id="toggle-news" aria-controls="news-items" aria-expanded="false" class="subtle"><span>${labels.news}</span> ${icon('ChevronDown')}</button></div>
      <ul id="news-items">
        ${news.map(([date, month, item], i) => `<li ${i >= 4 ? 'hidden' : ''}><time datetime="${date}">${zh ? date.replace('-', '.') : month + ' ' + date.slice(0, 4)}</time><div>${item}</div></li>`).join('\n        ')}
      </ul>
    </section>

    <section id="research">
      <div class="section-head"><h2>${l('Publications', '学术论文')}</h2>
        ${ext(me.review, icon('BookOpen') + 'OpenReview ' + icon('ArrowUpRight'), 'subtle')}</div>
      <div class="filter-strip">
        <div class="filters glass" aria-label="${l('Filter publications', '筛选论文')}" role="group">
          ${filters.map(([key, name]) => `<button data-filter="${key}" aria-pressed="${key === 'all'}">${name}<sup>${papers.filter((p) => tags(p).includes(key)).length}</sup></button>`).join('')}
        </div>
      </div>
      <div id="papers">${papers.map(article).join('\n')}</div>
    </section>

    <section id="education">
      <div class="section-head"><h2>${l('Education', '教育经历')}</h2></div>
      <div class="school">
        <img src="assets/ustc.svg" alt="">
        <div><h3>${ext(me.ustc, ustc)}</h3>
        <p>${l('Master’s in Computer Technology', '计算机技术硕士研究生')}</p></div>
        <time>${l('Sep 2026 – Present', '2026.09 – 至今')}</time>
      </div>
      <div class="school">
        <img src="assets/hfut.png" alt="">
        <div><h3>${ext(me.hfut, hfut)}</h3>
        <p>${l('Bachelor’s in Computer Science and Technology', '计算机科学与技术本科')}</p>
        <p class="awards">${l('National Scholarship · First-class University Scholarship', '国家奖学金 · 校一等奖学金')}</p></div>
        <time>${l('Sep 2022 – Jun 2026', '2022.09 – 2026.06')}</time>
      </div>
    </section>
  </main>

  <footer><span>© 2026 ${me[lang]}</span>
    <button id="motion">${icon('AudioLines')} <span>${labels.reduce}</span></button>
    <a href="#about">${top} ${icon('ArrowUp')}</a>
  </footer>
  <dialog id="viewer" aria-labelledby="fig-name">
    <div class="bar"><h3 id="fig-name"></h3>${ctrl('minus', 'ZoomOut', l('Zoom out', '缩小'))}${ctrl('plus', 'ZoomIn', l('Zoom in', '放大'))}${close}</div>
    <div class="viewport"><img alt=""></div>
  </dialog>
  <dialog id="cite" aria-labelledby="bib-name">
    <div class="bar"><h3 id="bib-name">BibTeX</h3>${close}</div><pre></pre>
    <button id="copy-bib" class="solid">${icon('Copy')}${icon('Check')}<span>${l('Copy BibTeX', '复制 BibTeX')}</span></button>
  </dialog>
  <div id="status" role="status"></div>
  <script id="labels" type="application/json">${JSON.stringify(labels)}</script>
</body>
</html>
`;
}
for (const [lang, file] of [
  ['en', 'index.html'],
  ['zh', 'zh.html'],
])
  writeFileSync(file, render(lang).replace(/[ \t]+$/gm, ''));
