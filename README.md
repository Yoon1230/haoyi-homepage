# Haoyi Zhao · 赵豪宜

中国科学技术大学 · 我希望从事搜广推相关的算法工作，欢迎内推！

[英文主页](https://yoon1230.github.io/haoyi-homepage/) · [中文主页](https://yoon1230.github.io/haoyi-homepage/zh.html) · [深色预览](preview/dark.png) · [中文预览](preview/zh.png) · [手机预览](preview/mobile.png)

![英文首页预览](preview/home.png)

## 本地查看

直接用浏览器打开 `index.html` 或 `zh.html`。页面、字体、头像与论文图均保存在仓库内。论文与代码外链需要联网。

也可以在项目目录中运行 `node src/preview.mjs`，然后打开 [本地预览](http://127.0.0.1:4177/)。预览服务只监听本机。将更新推送到 `main` 分支后，GitHub Pages 会从仓库根目录自动发布。

## 更新内容

- 联系方式、双语简介、论文信息、作者顺序、摘要与配图路径在 [src/profile.mjs](src/profile.mjs)。
- 动态和教育经历在 [src/build.mjs](src/build.mjs)。论文数量与第一作者数量从论文列表生成。
- 修改上述文件后，运行 `node src/build.mjs` 重新生成两个 HTML 文件。请将生成结果与源文件一起提交。
- [style.css](style.css) 控制排版和配色，[app.js](app.js) 控制导航、筛选、图片查看器和引用复制，[signal.js](signal.js) 控制字符鲸、点击水波和指针跟随效果。
- [tests/site.cjs](tests/site.cjs) 使用 Playwright 检查中英文布局、链接、筛选、弹窗、复制、鼠标和触屏反馈。测试可在安装 Playwright 和 Chromium 后运行 `node tests/site.cjs`。可通过 `CHROME_BIN` 指定本机 Chrome 路径，也可设置 `SITE_BASE` 测试本地服务。
- 鼠标经过导航、动态、论文和教育经历时，高光会跟随指针。点击空白处会产生点阵水波。触屏滑动和选取正文不会触发水波。页脚可以暂停动画，页面也会读取系统的减弱动态效果设置。
- 点击页面两侧的字符鲸会触发加速和气泡。暂停动画后点击，只会出现静态气泡。浏览器标签页图标与主页头像共用 `assets/haoyi.jpg`。

## 内容与素材

- MorITS 和 PMSC 的作者名单及顺序均以作者提供的 OpenReview 截图为准。MorITS 的框架图来自论文原稿，PMSC 的框架图由作者提供。两项录用由作者确认。BibTeX 按现有资料生成，正式出版后可补充页码和 DOI。
- 旧论文、头像、教育经历与荣誉沿用原主页。
- 页面布局与交互参考 [Rongsheng Wang 的个人主页](https://w-r-s.github.io/)。动画及页面代码独立实现。
- 学校标识来自 [USTC](https://en.wikipedia.org/wiki/File:Logo_of_University_of_Science_and_Technology_of_China.svg) 与 [HFUT](https://en.wikipedia.org/wiki/File:Hefei_University_of_Technology_logo.png) 的校徽资料，权利归相应学校所有。
- [Inter 字体许可](assets/fonts/Inter-OFL.txt) · [Outfit 字体许可](assets/fonts/OFL.txt) · [Lucide 图标许可](assets/Lucide-LICENSE.txt)。GitHub 标志归 GitHub 所有。
