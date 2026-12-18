import { profile as me, papers } from './profile.mjs';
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
const zen =
  '<svg class="wavelet" viewBox="0 0 96 24" aria-hidden="true">' +
  [3, 5, 8, 5, 12, 18, 10, 6, 15, 22, 14, 8, 16, 11, 4, 9, 5, 12, 18, 10, 5, 8, 4, 2]
    .map(
      (h, i) => `<rect x="${4 * i}" y="${12 - h / 2}" width="2" height="${h}" rx="1" style="--i:${i}"/>`,
    )
    .join('') +
  '</svg>';

function render(lang) {
  const zh = lang === 'zh';
  const l = (en, cn) => (zh ? cn : en);
  const labels = {
    close: l('Close', '关闭'),
    next: l('Next', '下一页'),
    prev: l('Previous', '上一页'),
    pause: l('Pause', '暂停'),
    play: l('Play', '播放'),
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
    intro: l('Meet me', '认识我'),
    email: l('Email', '电子邮箱'),
  };
  const top = l('Back to top', '返回顶部');
  const nav = [
    ['about', l('About', '关于')],
    ['research', l('Research', '研究')],
    ['education', l('Education', '教育')],
    ['projects', l('Projects', '项目')],
  ];
  const uni = (slug, en, cn) =>
    ext(
      me[slug],
      `<span class="school-first"><img class="seal" alt="" src="assets/${slug}.${slug === 'ustc' ? 'svg' : 'png'}">${l(en, cn).split(' ')[0]}</span>${zh ? '' : ' ' + en.split(' ').slice(1).join(' ')}`,
    );
  const ustc = uni('ustc', 'University of Science and Technology of China', '中国科学技术大学');
  const hfut = uni('hfut', 'Hefei University of Technology', '合肥工业大学');
  const socials = [
    ['mailto:' + me.email, 'Mail', labels.email],
    [me.github, 'Github', 'GitHub'],
    [me.review, 'BookOpen', 'OpenReview'],
    [me.dblp, 'LibraryBig', 'DBLP'],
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
        'I started my master’s at the Institute of Advanced Technology, <strong>USTC</strong>.',
        '进入<strong>中国科学技术大学</strong>先进技术研究院攻读硕士学位。',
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
  const projects = [
    [
      'tfns',
      'TFNS',
      l('Forecasting multivariate time series under changing conditions.', '非平稳多变量时间序列预测。'),
    ],
    [
      'evturm',
      'EvTurM',
      l(
        'Restoring video distorted by atmospheric turbulence.',
        '使用事件相机复原受大气湍流影响的视频。',
      ),
    ],
    [
      'evtsr',
      'EvTSR',
      l('Reconstructing scene text from frames and events.', '融合图像与事件流，恢复场景文字。'),
    ],
  ];
  const slides = [
    [
      me[lang],
      l(
        'I’m a master’s student in Computer Technology at USTC in Hefei, China. I study how signals change over time.',
        '我在合肥的中国科学技术大学攻读计算机技术硕士学位，研究随时间变化的信号。',
      ),
      'assets/haoyi.jpg',
      l('Hefei, China', '中国 · 合肥'),
    ],
    [
      l('Between observations', '观测之间'),
      l(
        'What can the gaps between measurements tell us? In MorITS, the schedule of observations helps determine how a model reads the data.',
        '两次测量之间的空白能告诉我们什么？在 MorITS 中，我们让观测时刻和缺失模式共同决定模型如何处理数据。',
      ),
      'irregular',
      'MorITS · ICLR 2027',
    ],
    [
      l('Changing rhythms', '变化的节律'),
      l(
        'In PMSC and TFNS, we study how recurring patterns interact with less predictable changes in a signal.',
        '在 PMSC 和 TFNS 中，我们研究重复出现的规律和更难预测的信号变化如何相互作用。',
      ),
      'periodic',
      'PMSC · AAAI 2027  /  TFNS · NeurIPS 2026',
    ],
    [
      l('Beyond the frame', '帧与帧之间'),
      l(
        'Before time series, I worked with event cameras. They capture rapid changes in brightness that help restore distorted video and blurred text.',
        '本科期间，我用事件相机记录亮度的快速变化，恢复受湍流干扰的视频和模糊的文字。',
      ),
      'events',
      'EvTSR · AAAI 2026  /  EvTurM · IEEE SPL',
    ],
  ];
  const ctrl = (id, ic, txt) =>
    `<button id="${id}" class="circle" aria-label="${txt}" title="${txt}">${icon(ic)}</button>`;
  const close = `<button class="circle dismiss" aria-label="${labels.close}" title="${labels.close}">${icon('X')}</button>`;
  const description = l(
    'Haoyi Zhao is a master’s student at USTC studying time series forecasting and event-based vision.',
    '赵豪宜，中国科学技术大学先进技术研究院硕士研究生，研究时间序列预测与事件视觉。',
  );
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
  <link rel="icon" href="assets/mark.svg" type="image/svg+xml">
  <link rel="alternate" hreflang="en" href="./index.html">
  <link rel="alternate" hreflang="zh" href="./zh.html">
  <link rel="stylesheet" href="style.css">
  <script>try{document.documentElement.dataset.theme=localStorage.getItem('hz-theme')||'light'}catch{}</script>
  <script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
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
      knowsAbout: ['Time series forecasting', 'Event-based vision'],
      subjectOf: papers.map((p) => ({ '@type': 'ScholarlyArticle', name: p.title, url: forum(p) })),
    },
  })}</script>
  <script defer src="app.js"></script>
  <script defer src="signal.js"></script>
</head>
<body>
  <a class="skip" href="#about">${l('Skip to content', '跳转到正文')}</a>
  <canvas id="field" aria-hidden="true"></canvas>
  <div class="scroll-meter" aria-hidden="true"></div>
  <header>
    <a href="#about" class="mark" aria-label="${top}"><canvas id="knot" width="144" height="144" aria-hidden="true"></canvas></a>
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
        <button id="meet" aria-haspopup="dialog"><span>${icon('Play')}</span>${labels.intro}${zen}<time>0:24</time></button>
      </div>
      <div class="bio">
        <h1 id="name"><span>Haoyi Zhao</span><span lang="zh-CN">赵豪宜</span><button id="copy-name" title="${labels.copyName}" aria-label="${labels.copyName}">${icon('Copy')}${icon('Check')}</button></h1>
        ${
          zh
            ? `<p>我目前在${ustc}先进技术研究院攻读计算机技术硕士学位，主要研究<strong>时间序列预测</strong>。</p>
        <p>两次测量间隔的长短，能告诉我们什么？当信号的节律发生变化，哪些规律还能用来预测未来？围绕这两个问题，我近期的工作包括 ${jump('morits')}、${jump('pmsc')} 和 ${jump('tfns')}。</p>
        <p>我本科毕业于${hfut}计算机科学与技术专业。本科期间，我主要研究<strong>事件视觉</strong>，用事件相机复原受大气湍流干扰的视频，让运动中模糊的文字重新变得清晰。</p>`
            : `<p>I’m studying for a master’s degree in Computer Technology at the Institute of Advanced Technology, ${ustc} (USTC).</p>
        <p>My research focuses on <strong>time series forecasting</strong>. I study how to make predictions when observations are irregular or a signal’s rhythm changes. My recent work includes ${jump('morits')}, ${jump('pmsc')} and ${jump('tfns')}.</p>
        <p>I earned my bachelor’s degree in Computer Science at ${hfut}, where I worked on <strong>event-based vision</strong>. I used event cameras to restore video distorted by atmospheric turbulence and to make blurred text readable.</p>`
        }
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
      <div class="filters glass" aria-label="${l('Filter publications', '筛选论文')}" role="group">
        ${filters.map(([key, name]) => `<button data-filter="${key}" aria-pressed="${key === 'all'}">${name}<sup>${papers.filter((p) => tags(p).includes(key)).length}</sup></button>`).join('')}
      </div>
      <div id="papers">${papers.map(article).join('\n')}</div>
    </section>

    <section id="education">
      <div class="section-head"><h2>${l('Education', '教育经历')}</h2></div>
      <div class="school">
        <img src="assets/ustc.svg" alt="">
        <div><h3>${ext(me.ustc, l('University of Science and Technology of China', '中国科学技术大学'))}</h3>
        <p>${l('Master’s in Computer Technology · Institute of Advanced Technology', '先进技术研究院 · 计算机技术硕士研究生')}</p></div>
        <time>${l('Sep 2026 – Present', '2026.09 – 至今')}</time>
      </div>
      <div class="school">
        <img src="assets/hfut.png" alt="">
        <div><h3>${ext(me.hfut, l('Hefei University of Technology', '合肥工业大学'))}</h3>
        <p>${l('Bachelor’s in Computer Science and Technology', '计算机科学与技术本科')}</p>
        <p class="awards">${l('National Scholarship · First-class University Scholarship', '国家奖学金 · 校一等奖学金')}</p></div>
        <time>${l('Sep 2022 – Jun 2026', '2022.09 – 2026.06')}</time>
      </div>
    </section>

    <section id="projects">
      <div class="section-head"><h2>${l('Open Source', '开源项目')}</h2>${ext(me.github, icon('Github') + 'GitHub ' + icon('ArrowUpRight'), 'subtle')}</div>
      ${projects
        .map(
          ([
            key,
            name,
            desc,
          ]) => `<a class="project" href="${byId(key).code}" target="_blank" rel="noopener noreferrer">
        <span class="project-graphic" data-plot="${key}"></span><strong>${name}</strong><span>${desc}</span>${icon('ArrowUpRight')}</a>`,
        )
        .join('')}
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
  <dialog id="story" aria-label="${labels.intro}">
    <div class="segments">${slides.map(() => '<i></i>').join('')}</div>
    <div class="bar"><strong>${labels.intro}</strong><span class="counter"></span>${close}</div>
    ${slides
      .map(
        ([title, body, media, meta]) => `<section class="slide" hidden>
      ${media.includes('.') ? `<img alt="${me[lang]}" src="${media}">` : `<div data-plot="${media}"></div>`}
      <div class="eyebrow">${meta}</div><h2>${title}</h2><p>${body}</p>
    </section>`,
      )
      .join('')}
    <div class="story-controls">
      ${ctrl('prev', 'ArrowLeft', labels.prev)}<button id="pause" class="circle" aria-label="${labels.pause}">${icon('Pause')}${icon('Play')}${icon('RotateCcw')}</button>${ctrl('next', 'ArrowRight', labels.next)}
    </div>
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
