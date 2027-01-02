# 更新日志

Rackora 使用[语义化版本](https://semver.org/lang/zh-CN/)管理版本。每次发布必须同步更新
`package.json`、`theme.yaml` 和本文件，并使用对应的 `vX.Y.Z` Git 标签发布安装包。

## [0.14.2] - 2027-01-02

### 修复

- **章节锚点 `#` 复制路径修复**：`resolveShareUrl()` 改为基于 `window.location.href` 解析相对片段，修复点击文章标题 `#` 锚点时丢失文章路径、复制为首页地址的问题。
- **暗色模式打印样式修复**：提升 `@media print` 的色板重置选择器优先级至 `:root[data-color-scheme="dark"]` / `:root[data-color-scheme="auto"]`（`0,2,0`），并补齐 `--rack-signal`、`--rack-amber` 与 `--rack-amber-soft` 重置，彻底消除暗色模式下打印出现白底浅灰字或深色块的问题。
- **首页 `WebSite` 结构化数据修复**：移除指向不存在 `/search?keyword=...` 404 路由的 `SearchAction`，合并重复的 `WebSite` JSON-LD 声明。
- **移动端滚动锁定与阅读进度条层级修复**：在 `html:has(...)` 层同步锁定移动端导航抽屉、目录抽屉与图片灯箱打开时的视口滚动，解决 `html { overflow-x: clip; }` 导致背景仍可滚动的问题；将 `.reading-progress` 层级提升至 `z-index: 125`，避免被吸顶页头（`z-index: 120`）遮挡。
- **英文产品对比表与相关文章数量修复**：为 `productKeywords` 补齐 `price` / `buy` / `memory` / `disk` / `storage` / `traffic` / `bandwidth` 英文表头识别；修复旧文章相关推荐在当前篇不在最新 `N+1` 篇内时多输出 1 篇的问题。
- **无障碍、触控热区与视觉细节修复**：修复桌面端灯箱翻页按钮按下时丢掉 `translateY(-50%)` 向下跳动的问题；修复标准文章页单开目录且标题不足 2 个时右侧残留 280px 空白列的问题；将 `.code-toolbar` 改为 `min-height`，并将移动端灯箱控件、代码展开栏、错误页按钮与表格购买按钮热区统一提升至 `44px`；加深浅色模式 `--rack-signal` 至 `#b53830` 以满足 WCAG AA 对比度（`>= 4.5:1`）；为移动端目录抽屉 `<nav>` 补齐 `aria-label`，移除 `mailto:` 社交链接多余的 `target="_blank"`，并补齐关于页 OG 描述的 `site.subtitle` 回退。

### 安全与维护

- 服务端统计脚本（GA4 / Clarity / 百度统计）在 `layout.html` 改为使用 SpEL `matches` 正则校验，与 `settings.yaml` 格式规则完全一致。
- 清理移动端冗余 `.home-grid` 覆盖规则（避免覆盖 `.home-grid--single`）及未使用的 CSS 变量/选择器；移除 `release.yml` 中 `pnpm build` 后重复执行的 `pnpm test` 与 `pnpm test:budget`；修复 `scripts/validate-theme.mjs` 中过期的 `.article-sidebar` 正则断言并补齐本轮全部回归校验。

## [0.14.1] - 2026-12-27

### 修复

- 修复文章页（`post.html`）Microdata `publisher.logo` 仍输出相对路径、与 JSON-LD `Organization.logo` 绝对地址不一致的问题，统一复用绝对化的 `articleLogoAbs`。
- 修复正文图片灯箱（`src/js/post.ts`）对未声明 `width`/`height` 属性的懒加载小图标（`<= 48px`）在 `DOMContentLoaded` 阶段漏判的问题，图片加载完成或点击时自动剥离装饰性小图标并同步画廊计数与切换控件。
- 消除点击明暗配色切换按钮时页头、卡片与画布颜色过渡不同步的瞬时微差（`is-switching-theme`），并在首页侧栏标签排序完成前限制超长列表渲染高度，减少大站点首屏侧栏回流。
- 为通用错误页（`error/error.html`）的 `4xx` 场景补齐 `PluginSearchWidget` 站内搜索入口，与 `404` 页面保持一致；为页头与首页资料卡 Logo 图片补齐 `decoding="async"`。

### 维护

- 修复 `scripts/validate-theme.mjs` 在干净 CI 检出环境缺少已移出版本追踪的 `AGENTS.md` 时报错中断的问题，保留本地存在时的校验并继续强制检查 `CONTRIBUTING.md`。
- 在 `package.json` 中固定 `vite-plus` 版本范围（移除 `"latest"` 漂移风险），同步跟进 `highlight.js`、`@halo-dev/theme-package-cli`、`vite`、`yaml` 小版本更新；将 `.impeccable/` 加入 `.gitignore` 与 `vite.config.ts` 忽略列表，确保本地校验干净通过。
- 同步更新中英文 README（补全深色模式双 Logo 说明、应用市场更新指引与独立页 `SinglePage` 内容编辑字段说明）及 `DESIGN.md` 技能清单。

## [0.14.0] - 2026-12-09

### 新增

- **明暗模式双 Logo 支持（#2）**：在后台「外观」设置中为 1:1 方形 Logo 与 3:1 横向 Logo 分别新增可选的深色模式上传入口（`square_logo_dark` / `wide_logo_dark`），页头、首页资料卡与关于页在浅色、深色及跟随系统模式下由 CSS 自动切换，留空则自动沿用浅色主 Logo，打印模式下强制使用浅色 Logo。
- **首页侧边栏分类树形排序与层级开关（#3）**：首页侧边栏分类数据源切换为 `categoryFinder.listAsTree()`，严格遵循 Halo 后台文章分类的排序与父子层级；同时在「侧边栏」设置中新增「显示子分类」（`home_category_show_children`，默认开启）开关，可按需缩进展示子分类或仅展示一级分类。

## [0.13.1] - 2026-12-09

### 修复

- 修复移动端（`<= 720px`）下代码块复制按钮（`.code-copy`）与分页链接（`.pagination__link`）高度低于 `44px` 触控热区标准的问题，并补齐回归断言。
- 为首页（`index.html`）、文章页（`post.html`）、独立页（`page.html`）与关于页（`page_about.html`）补齐 `site.url ?: ''` 与 `permalink ?: '/'` 空安全保护，避免站点地址缺失时污染 JSON-LD / Microdata / 版权原文链接。
- 统一文章列表卡片（`post-card.html`）的更新时间保护逻辑，避免回溯发布时间时展示早于发布日期的更新日期。

### 维护

- 升级 GitHub Release 工作流（`release.yml`）中的 `actions/checkout@v7`、`actions/setup-node@v7` 与 `pnpm/action-setup@v6`，消除 Node 20 运行时弃用告警。
- 同步更新中英文 README 与插件兼容性文档的特性及结构化数据说明，并在 `.gitignore` 中忽略本地巡检目录 `reports/`。

## [0.13.0] - 2026-12-07

### 新增

- **长文章目录自动跟随滚动**：切换当前阅读章节时自动将激活目录项滚动至 `.article-sidebar` 可视区内（不干扰主页面滚动），并在移动端打开目录抽屉时将当前项居中滚动可见。
- **长代码块行数显示与折叠/展开**：代码块工具栏展示语言与行数（如 `BASH · 28 lines`），超过 24 行自动折叠并附渐变遮罩与「展开/收起」切换按钮，`@media print` 下自动全展开。
- **章节锚点一键复制**：点击正文 `h2`/`h3` 标题旁的 `#` 锚点时自动复制完整章节 URL 并通过 `role="status"` 播报结果。
- **404 站内搜索与灯箱原图增强**：404 页面在安装 `PluginSearchWidget` 时提供「站内搜索」入口；图片灯箱新增底部「查看原图」链接与加载失败提示，且加载失败后再次点开可重新加载重试；搜索快捷键提示在 macOS 下自动显示 `⌘K`。

### 修复

- 修复 `721px–1320px` 视口下 `.heading-anchor` 设为静态定位却保持 `opacity: 0` 导致标题左侧凭空缩进的占位错位问题（改为轻量常显 `opacity: 0.42`）。
- 修复 `initSiteUptime()` 在建站日期非法或晚于当前日期时仅删除 `<dd>` 而留下孤立 `<dt>` 的问题，现同步移除整个统计项容器。
- 修复图片灯箱切图重复绑定 `load`/`error` 监听器导致的潜在泄漏与失败后无法重试问题；无语言类名代码块不再被强行交由 `hljs` 按 `plaintext` 高亮。
- 移除页头搜索按钮内联 `onclick`，统一由 `main.ts` 绑定 `[data-search-toggle]` 点击监听以兼容严格 CSP；广告位筛选明确判断 `enabled == true`，分页与分享局部模板补齐 `site.url ?: ''` 空值保护。

### 性能优化

- 移除首页 `.home-heading` 从 `opacity: 0` 开始的入场动画，文章列表首张封面图（`postStat.index == 0`）改用 `loading="eager"` 与 `fetchpriority="high"` 以提升首屏 LCP。
- 为 `IBM Plex Sans` 字体声明补齐 Latin `unicode-range`，避免纯中文节点触发冗余字体匹配。

## [0.12.0] - 2026-12-03

### 新增

- 建立项目级设计系统文档 `DESIGN.md`（色板 Token、双字体排版、布局防线、克制动效与无障碍/打印规范），并在 `.agents/skills/` 中集成适配 Rackora 出版定位的精选设计 Skills（`hallmark`、`design-taste-frontend`、`better-typography`、`better-colors`、`better-layout`、`better-motion`、`better-accessibility`、`interface-review`、`diagram-design`）。

### 优化

- **出版级排版打磨**：在 `:root` 启用平滑字形渲染（`-webkit-font-smoothing: antialiased` / `-moz-osx-font-smoothing: grayscale`）；全站标题应用 `text-wrap: balance`，长文段落与摘要应用 `text-wrap: pretty`；统计数据、归档日期、文章元信息、分页页码、灯箱计数与价格列统一应用 `font-variant-numeric: tabular-nums`；链接下划线改用 `from-font` 位置与粗细；为正文 `<figure>` 内的内联 SVG 图表补充居中与圆角适配。
- **克制微交互与布局防线**：引入统一缓动曲线 `--rack-ease-out: cubic-bezier(0.2, 0, 0, 1)`，为全站高频按钮（页头图标、分享、分页、代码复制、目录开关、灯箱控件与返回顶部）补齐 `scale(0.96)` 按压触感，为移动端目录抽屉与图片灯箱补充轻量入场动画（严格服从 `prefers-reduced-motion: reduce`）；在 `html` 与 `body` 上启用 `overflow-x: clip`，防止横向溢出的同时完整保留 `position: sticky` 吸顶行为。

## [0.11.4] - 2026-12-02

### 修复

- **模板空值与配置防御**：为文章页/文档页的 `post.owner` 与 `post.content?.content`、独立页/关于页的 `singlePage.content?.content`、全站 8 个页面的 `site.seo?.description`、以及 `postFinder.cursor` / `commentFinder` / `postFinder` 返回值、`linksTitle`、`canonicalPath`、`postCount` 补齐空安全保护，避免作者缺失、空草稿或未初始化 SEO 配置触发模板空指针异常；将 `settings.yaml` 的 `rss_url` 改为文本输入，修复填写相对路径 `/rss.xml` 被 URL 校验拦截的问题。
- **SEO 与结构化数据**：首页 `WebSite` JSON-LD 仅在安装搜索插件时输出 `SearchAction`，`Organization.sameAs` 过滤非 `http(s)://` 链接；文章页/文档页 JSON-LD `datePublished` / `dateModified` 增加空值兜底，文章页 Microdata `BlogPosting` 的 `itemid`、`mainEntityOfPage` 与 `image` 对齐绝对 URL 消除实体分裂；普通独立页 `og:type` 修正为 `website`；清理社交账号、侧栏最新文章与相关文章的 SSR 空容器。
- **前端脚本容错与交互**：剪贴板复制 `copyText` 在 `navigator.clipboard.writeText` 被拒绝时自动回退至 `execCommand("copy")` 并用 `try/finally` 防临时节点残留；分享栏 `resolveShareUrl` 捕获畸形 URL 异常并支持多分享栏初始化；短文章不可滚动时不再错误高亮目录最后一项；表格列匹配支持 `colspan` / `rowspan`；返回顶部尊重 `prefers-reduced-motion`；搜索快捷键忽略 `isContentEditable` 并在灯箱打开时不触发；建站日期解析校验非法日期溢出；灯箱切图时避免慢网速下旧图与新说明错位。
- **无障碍、打印与响应式样式**：页头 Brand 链接 `aria-label` 包含站点名（WCAG 2.5.3），`<nav data-toc>` 补齐 `aria-label`，移动端目录抽屉新增焦点陷阱，代码块复制新增 `role="status"` 状态播报，页脚外链补齐 `noreferrer`；`@media print` 重置暗色模式 CSS 变量并修复代码块与宽表格打印裁切、隐藏 `.skip-link`；修复代码块焦点框被裁切及深色块对比度不足、窄屏标题与面包屑溢出、`--rack-header-height` 10px 偏移偏差、以及移动端 `.site-nav` 层叠与全宽展开问题。

### 优化

- 桌面端 sticky 侧边栏（`.home-sidebar` / `.article-sidebar`）增加视口最大高度与内部滚动，避免长目录超出视口无法触及。
- 移动端高频交互按钮（导航菜单、搜索、主题切换、目录开关、分享栏、返回顶部等）触控热区提升至 `44×44px`。

## [0.11.3] - 2026-12-01

### 修复

- 文章页（`post.html`）与文档页（`post_docs.html`）的 `article:published_time`、`article:modified_time` Open Graph 标签补充判空保护，避免草稿预览或时间字段缺失时输出空 `content`。
- 文章页侧边栏评论开关补齐 `post.stats?.comment` 空安全导航，并为侧边栏最新评论的 `comment.spec.owner?.displayName` 与 `comment.spec.content` 增加空值兜底；首页 `siteStats` 与 `Organization` JSON-LD 的 `sameAs` 社交链接投影、广告位 `theme.config.monetization?.enabled` 同步补齐空安全防御，避免空对象或旧配置触发模板空指针异常。
- 清理多处空容器渲染：文章卡片（`post-card.html`）无摘要时不再渲染空 `<p class="post-entry__excerpt">`；文章页与文档页在单篇站点无上下篇时不渲染空 `.post-navigation`；文章页无标签且关闭分享与复制链接时不渲染空 `.article-footer__meta`。

## [0.11.2] - 2026-11-27

### 修复

- 文章目录初始化（`initTableOfContents`）过滤空白或隐藏（`hidden`、`aria-hidden="true"`）的 `h2`/`h3` 标题，提取标题文案时排除 `.heading-anchor` 避免重复注入锚点；样式表同步隐藏空的 `.article-content h2:empty` / `h3:empty` / `h4:empty`。
- 代码块语言识别（`languageName`）同时检查 `code` 与 `pre` 的类名列表，兼容 `language-` / `lang-` 前缀与大小写差异，并补齐 `tsx`、`jsx`、`txt`、`plain`、`htm`、`svg`、`console`、`toml` 常见语言别名。
- 正文表格初始化（`initTables`）仅从首行表头（`table.tHead?.rows[0] || table.rows[0]`）提取列名，避免 `tbody` 中的行表头 `<th>` 导致列索引与样式标记错位。
- 图片灯箱（`initLightbox`）过滤无有效图片源、隐藏（`hidden` / `aria-hidden="true"`）、标注 `data-no-lightbox` 以及非 `<figure>` 内尺寸不超过 `48px` 的装饰性小图标，并在调用 `dialog.showModal()` 前判断 `!dialog.open` 防止重复打开异常。
- 预计阅读时间统计（`initReadingMetrics`）前先克隆正文并移除 `style`、`script`、`noscript`、`template` 节点，避免嵌入样式或脚本代码拉高读时估算。
- 主导航高亮路径归一化（`normalizePath`）安全调用 `decodeURIComponent`，修复中文路径编码差异导致的导航高亮失效，同时防御非法百分号编码异常。
- 首页热门标签排序（`initPopularTags`）对 `parseInt` 解析结果增加 `|| 0` 兜底，防止异常计数产生 `NaN` 干扰排序。
- 全局搜索快捷键（`initSearchShortcut`）排除 `altKey` 与 `shiftKey` 组合，避免误劫持 `Ctrl+Shift+K` / `Ctrl+Alt+K` 等浏览器或系统快捷键。

## [0.11.1] - 2026-11-26

### 修复

- 修复移动端点击导航按钮图标时，因按钮内 SVG 被替换脱离 DOM 导致外部点击监听误判并瞬间关闭菜单的问题，改用 `event.composedPath()` 判断点击路径；同时实现移动端主导航菜单与目录抽屉互斥，避免双浮层叠加或残留滚动锁定。
- 为文章页、文档页、文章卡片、归档时间线及版权声明中的发布时间渲染补充 `post.spec.publishTime != null` 判空保护，避免草稿预览或缺失发布时间时展示 `null`。
- 分页头部 `<link rel="prev">` 与 `<link rel="next">` 统一输出带协议前缀防御的绝对 URL，与 `canonical` 保持一致。
- 正文合作链接伪元素标签选择器收紧为 `a[rel~="sponsored"][data-sponsored-label]::after`，避免无脚本或首屏初始化前出现空白背景块。

### 优化

- 窄屏（`<= 720px`）下将多图灯箱上一张/下一张按钮移至视口底部左右两侧，并在灯箱打开时自动隐藏页面底部的目录与返回顶部浮动按钮，避免遮挡图片与按钮重叠。
- 将样式表中 13 处硬编码等宽字体栈统一收敛为 `var(--rack-font-mono)`，并补齐面包屑与分类精选卡片链接的悬停过渡反馈。

## [0.11.0] - 2026-11-24

### 新增

- 正文图片灯箱支持多图切换：当正文包含 2 张及以上可放大图片时，原生 `<dialog>` 灯箱自动提供「上一张 / 下一张」按钮、页码指示（如 `1 / 2`）以及键盘 `←` / `→` 方向键切换；单图文章保持极简不展示切换控件，关闭灯箱后焦点归还至当前查看的原图。

### 修复

- 首屏配色初始化内联脚本补充处理后台固定配置的 `light` / `dark` 模式，无本地缓存时同样立即同步 `<meta name="theme-color">`，消除移动端状态栏首屏闪烁。
- 统一 `seo-head.html`、`post.html`、`post_docs.html`、`page.html` 与 `page_about.html` 中 `canonical`、JSON-LD `@id`/`url` 与作者地址的协议前缀判断，防止永久链接已含完整域名时重复拼接产生双重域名。
- 文章页（`post.html`）正文 `dateModified` 对齐文档页的 `modifiedTime` 保护逻辑，避免修改时间早于发布时间时与 JSON-LD / OG 元数据不一致；底部版权声明中的「原文地址」改为展示完整绝对 URL。

### 优化

- 移动端目录抽屉补齐 `role="dialog"`、`aria-modal="true"` 与 `aria-label`，打开抽屉时自动将键盘焦点移入抽屉内；统一移动端目录按钮与返回顶部按钮高度。
- 打印与导出 PDF 样式（`@media print`）下将代码块切换为浅底深字与细边框并允许自动换行，改善技术文章打印可读性。

## [0.10.6] - 2026-11-24

### 修复

- 新增 `--rack-accent-contrast` 对比度令牌（浅色 `#ffffff`、深色 `#0a100e`），修复深色模式下 `.skip-link`、404/错误页 `.button--primary` 与产品比较表购买按钮对比度不足（由 2.83:1 提升至 6.79:1）以及悬停时被全局 `a:hover` 覆盖导致文字同色不可见的问题。
- 图片灯箱打开时通过 `body:has(dialog.image-lightbox[open])` 锁定背景页面滚动，关闭后自动将键盘焦点归还给触发放大的原图片元素。

### 优化

- 补齐分页按钮（`.pagination__link:hover`）与相邻文章卡片（`.post-navigation a:hover`）的悬停边框、浅强调背景与柔和过渡反馈，使全站交互体验一致。

## [0.10.5] - 2026-11-19

### 修复

- 文章系列目录（`initSeriesList`）支持非数字序号安全回退，并在同系列篇数超过显示上限时以当前文章为中心滑动窗口截断，避免读者正在阅读的章节被裁掉；同时改用 `replaceChildren` 单次更新 DOM。
- 调整文章页初始化顺序，先统计原始正文阅读时间再注入标题 `#` 锚点与代码块工具栏，避免非正文 UI 文案污染阅读时间估算。
- 首屏配色初始化内联脚本同步更新 `<meta name="theme-color">`，消除手动固定深浅模式时移动端状态栏的首屏闪烁。

### 优化

- 正文可放大图片补齐 `tabIndex = 0`、`role="button"`、`aria-label` 以及 `Enter` / `Space` 键盘触发支持，提升键盘与读屏用户的图片灯箱无障碍体验。

## [0.10.4] - 2026-11-17

### 修复

- 文章页与文档页的 `article:modified_time`、JSON-LD `dateModified` 及正文的更新时间判断补齐 `post.spec.publishTime == null` 判空保护，防止草稿或未设置发布时间时触发空指针异常；同时统一文档页更新时间的 `th:datetime` 与展示文案，并对文章统计数（`visit`、`comment`）增加空值兜底。
- 建站运行天数（`initSiteUptime`）改用 `Date.UTC` 对齐日历日期计算，避免跨时区访客在建站当天看不到运行天数。
- 主导航高亮匹配支持比对查询参数（`url.search`），防止多个同路径不同参数菜单项同时高亮；补充在平板/移动端点击导航外区域自动收起菜单。
- 打印样式补充隐藏 `.heading-anchor`、`.mobile-toc-panel` 与 `.image-lightbox`。

### 优化

- 手动切换或系统切换浅色/深色主题时同步更新 `<meta name="theme-color">`，保持移动端浏览器状态栏与当前页面背景一致。
- 首页热门标签排序改用 `replaceChildren` 单次更新 DOM，消除循环重排。
- 预计阅读时间改为统计正文实际 CJK 字符数与非 CJK 词数混合估算，提升中英文混排及技术长文的估算准确度。
- 代码块 `<pre>` 增加 `tabIndex = 0` 与 `role="region"`，支持键盘焦点横向滚动。

## [0.10.3] - 2026-11-10

### 修复

- 移动端打开目录抽屉（`body.toc-open`）时锁定底层页面滚动，避免滚动穿透；当视口拉宽至桌面端（`> 960px`）时自动收起抽屉遮罩，并在关闭抽屉时将键盘焦点归还给目录触发按钮。
- 代码块复制按钮补充连续点击定时器清理与失败状态自动恢复，避免快速点击时状态提前重置或复制失败后文案无法复原。
- 独立页面（`SinglePage`）补齐 `rackora_index_policy` 索引策略表单与 `noindex,follow` 输出，并统一归一化普通独立页与关于页 JSON-LD 中的 `isPartOf.url`。
- 文档模板（`post_docs.html`）补齐更新时间、核验日期与推广关系披露声明；当同分类仅含当前文档时隐藏冗余同分类列表，并在右侧栏无可见区块时自动折叠为单栏布局。

### 新增

- 正文图片灯箱支持展示 `<figcaption>` 或图片 `alt` 图注，并支持点击放大后的图片直接关闭灯箱。
- 启用搜索组件（`PluginSearchWidget`）时，支持使用 `Ctrl+K` / `Cmd+K` 快捷键唤起搜索框。

### 优化

- 目录滚动监听（Scroll Spy）缓存顶栏高度与目录链接集合，仅在当前激活章节变更时更新 DOM；返回顶部按钮增加 `requestAnimationFrame` 节流与状态缓存，显著降低滚动期间的样式计算与 DOM 操作开销。
- 正文图片自动补齐默认 `loading="lazy"` 与 `decoding="async"`，且仅在正文存在可放大图片时才向页面挂载灯箱 `<dialog>` 节点。
- 文章系列循环仅对匹配当前系列的文章读取 `rackora_series_order` 注解，减少非本系列文章的模板求值开销。

## [0.10.2] - 2026-11-09

### 修复

- 文章模型（`Post`）补充注册 `rackora_index_policy`（索引策略）元数据表单字段，使文章与文档页的 `noindex,follow` 策略可在 Halo 后台直接下拉选择。
- 统一文章页、文档模板、普通独立页和关于页的正文图片灯箱开关：全部跟随后台「文章 → 点击放大正文图片」设置，普通独立页不再遗漏灯箱，文档与关于页也不再在关闭设置后继续弹出灯箱。
- 文章系列目录在全站同系列公开文章不足 2 篇（仅含当前文章自身）时自动隐藏，避免底部出现单条仅指向当前页的系列列表。
- 修正「插件 → 显示友情链接入口」的后台说明，明确其控制 `/links` 页面适配与默认页脚导航中的友链入口。
- 补齐 `CHANGELOG.md` 底部缺失的历史版本标签链接定义。

## [0.10.1] - 2026-11-06

### 修复

- 文章页与文档页的 JSON-LD 内联表达式补上 `${}`，并把标签关键词从 `#strings.arrayJoin` 改为 `#strings.listJoin`。Halo 2.27 会把原先缺少 `${}` 的表达式当成模板错误，文章页因此返回 500。

## [0.10.0] - 2026-11-03

### 修复

- 顶部导航搜索按钮增加 `SearchWidget` 运行时防御，避免第三方搜索插件脚本尚未加载就绪时抛出未捕获错误。
- 分享栏链接生成增加协议前缀判断防御，避免文章永久链接已包含完整域名时重复拼接导致双重域名。
- 系列文章与相关文章增加空状态自愈清理，当分类下无其他文章或系列列表为空时不再残留多余的标题与空白区块。

### 新增

- 文章页与文档页的 Open Graph 元数据补齐 `article:author`、`article:section` 以及 `article:tag` 标签，提升社交平台分享卡片信息完整度。
- 文章页与文档页的 Schema.org 结构化数据（`BlogPosting` 与 `TechArticle`）补充 `keywords`（标签关键词）与 `articleSection`（主分类）语义字段。
- 文章与文档页支持文章级 `rackora_index_policy` 索引策略，设置为 `noindex` 时输出对应的 `noindex,follow` 标签。
- 首页 `WebSite` JSON-LD 结构化数据增加标准 `SearchAction` 声明，助力搜索引擎生成站内搜索框。

### 优化

- 启用 GA4、Microsoft Clarity 或百度统计时，在 `<head>` 中动态注入对应的 `preconnect` 与 `dns-prefetch`，减少第三方分析服务握手延迟。
- 作者页与关于页的图片补充 `decoding="async"`，避免首屏解码阻塞页面主线程渲染。

## [0.9.9] - 2026-10-29

### 修复

- 文章侧栏「最新评论」改为同时要求评论插件已启用（`haloCommentEnabled`）且当前文章已有公开评论；评论插件关闭或没有公开评论时不再调用 `commentFinder`，也不再渲染空侧栏区块。

### 优化

- 将官方 Comment Widget 的 `--halo-cw-*` 样式变量桥接到主题强调色与正文色（含深色模式、提交按钮对比色与评论内图片最大宽度），评论区视觉与 Rackora 配色一致。
- `docs/plugin-compatibility.md` 补充 Halo / Comment Widget 版本矩阵：主题仍声明 `>=2.20.0`，Comment Widget 3.4.0+ 需站点先升到 Halo `>=2.27.0`。

## [0.9.8] - 2026-10-16

### 修复

- 分类页的“精选内容”卡片和文章页的系列列表恢复显示。此前判断条件引用了同一元素上 `th:with` 定义的变量，而 Thymeleaf 会先执行 `th:if` 再执行 `th:with`，判断时变量尚未定义；变量定义已移到外层元素，构建检查会拦截同类写法。
- “外观 → 强调色”设置恢复生效。此前颜色变量写在 `<body>` 上，而主题在 `<html>` 上派生强调色，页面始终显示默认绿色；现在浅色模式直接使用所选颜色，深色模式自动提高亮度。以前改过强调色的站点，升级后会按当时所选的颜色显示。
- 安装包内中英文 README 的截图、Logo 和封面改为固定到对应版本标签的地址，仓库之后调整截图不会再让已发布安装包中的图片失效。

### 优化

- 主题清单声明 Halo 应用市场应用 ID（`store.halo.run/app-id`），便于 Console 识别已安装的 Rackora 并提示应用市场中的更新。
- “分析”分组的总开关说明补充数据流向，并指向 README 中的隐私说明。
- 清理重复的 CSS 规则，前台显示不变。

### 文档

- README 补充隐私说明：区分主题自身行为（不设置 Cookie，只在访客本机保存明暗模式选择）与第三方统计的数据处理，列出 GA4、Microsoft Clarity、百度统计的数据类别、浏览器存储、保存与删除方式和隐私政策链接。
- 代码高亮说明改为实际内置的 16 种语言，其他语言保持纯文本显示，不再使用“按需语言包”的说法。
- README 截图更新为中文默认界面，分为前台页面与后台设置两组，并加入应用市场封面。

## [0.9.7] - 2026-10-14

### 调整

- 新安装默认使用简体中文：“主题界面语言”默认简体中文，“网站语言”默认 `zh-CN`。已安装的站点保留原有设置；需要英文界面时，在“基础”中选择 English，并把网站语言改为 `en-US`。
- 主题详情中的描述恢复为英文。

## [0.9.6] - 2026-10-14

### 修复

- 中文界面统一使用“分类”称呼文章分类（分类索引、面包屑、空状态、文档模板侧栏、降级导航与页脚），与 Halo 后台一致，不再与“栏目”混用。
- 英文界面的计数在数量为 1 时使用单数，例如 `1 post`、`1 public post`、`1 view`、`1 comment`。
- 页脚 Halo 署名、首页资料卡的副标题回退文案和首页横幅的图片描述跟随主题界面语言，中文界面不再残留英文。
- 主题详情中的描述与自定义模板名称改为中文（模板名保留英文对照），与中文的主题设置一致；模板文件和已选择的模板不受影响。

### 优化

- “主题界面语言”与“网站语言”的设置说明补充：中文站点应同时把网站语言设为 `zh-CN`，避免中文正文输出英文 `lang`。

### 文档

- README 开头加入主题 Logo；界面预览补充手机端、分类与标签列表、独立页和 Console 主题详情，并收录全部设置分组截图。

## [0.9.5] - 2026-10-14

### 修复

- 归档页同一年份有多个月份时，第二个及之后的月份不再被挤进左侧年份列导致标题逐字竖排；年份标题在整年范围内保持吸顶。
- 分页只有“下一页”或“上一页”时，按钮保持在左右两端，页码始终居中。
- 文章只有“下一篇”时，卡片固定在右列并右对齐，不再落到“上一篇”的位置；没有相邻文章时不再留下空白导航区。
- 主导航不再把 `#` 占位链接、空链接和站外链接高亮为当前页。
- 桌面端二级菜单补齐父项与子菜单之间的悬停区域，鼠标下移时子菜单不再消失。
- 没有 Logo 的友情链接、没有图片的推广卡片不再把文字挤进图片列。
- 友情链接页、插件页和 Documentation 模板的眉题与标题补齐样式，与归档页标题保持一致。
- 首页侧栏英文统计的运行天数只显示数字，不再与 `Days` 标签重复并折成两行。
- 403、500 等非 404 错误不再回退到 Halo 默认错误页，改用带主题页头页脚的通用错误页；只有 4xx 显示错误说明，5xx 不向访客暴露服务端异常信息。
- 复制文章链接后按钮切换为对勾图标并更新提示，读屏器会播报“链接已复制”；复制失败时显示叉号与失败提示，连续点击不会被上一次的恢复计时提前还原。
- 浅色模式的次要文字、推广标签和代码注释颜色对比度提升到 WCAG AA（4.5:1）以上。

### 优化

- 图标渲染只处理新增的占位符，文章页加载、复制代码时不再把页面上已渲染的全部图标重复重建。
- 阅读进度条改为按动画帧更新并使用 `transform`，滚动时不再触发布局计算。
- 页面渐变背景改由固定定位的伪元素承载，滚动时无需重绘整页背景，iOS 上也不再被拉伸到整篇文章高度。
- 配色设为“跟随系统”时，系统切换明暗后配色按钮的图标与提示同步更新。
- 本地预览新增多年份多月份归档、友情链接页、错误页、二级菜单和无图推广卡片，验证脚本覆盖上述布局约束与配色对比度。

### 发布

- 安装包新增 `THIRD_PARTY_LICENSES.txt`，随包附带 IBM Plex Sans、Source Serif 4、Highlight.js 和 Lucide 的版权声明与许可证原文。
- 发布工作流接入 Halo 应用市场同步：配置仓库变量 `HALO_APP_ID` 与密钥 `HALO_PAT` 后，打标签发布会自动同步新版本；未配置时只发布 GitHub Release。
- 移除模板遗留的 CD 工作流：它使用占位应用 ID，且会因重复上传同名安装包而失败。

## [0.9.4] - 2026-09-18

### 修复

- 首页、栏目、标签、作者和归档的第 2 页及以后现在使用带页码的 canonical 与标题，并输出 `rel="prev"` / `rel="next"`，避免分页被收成首页重复内容。
- About 模板与页头、首页资料卡使用同一套方形 / 横向 Logo 回退，不再只读取 Halo 站点 Logo。
- Organization 结构化数据的 `@id` 统一为去掉尾斜杠的站点地址加 `#organization`，独立页不再因 `site.url` 是否带 `/` 拆成两个实体。
- 文章分享按钮在服务端直接输出各平台 URL，无脚本时不再落到页顶的 `#`。

## [0.9.3] - 2026-08-21

### 修复

- 首页中文界面的侧栏栏目标题由“内容栏目”调整为更简洁的“分类”，英文界面继续显示 `Categories`。

## [0.9.2] - 2026-08-21

### 文档

- 重写中文 README，按安装、Logo 上传、主题设置、插件边界和开发验证重新组织内容。
- 新增独立的 `README.en.md`，提供与中文文档对应的英文安装和配置说明。
- 明确 Logo 上传入口位于「主题设置 → 外观」，并区分前台 Logo 与 SEO 结构化数据使用的组织 Logo。

## [0.9.1] - 2026-08-21

### 修复

- 在「外观」设置中补充 `1:1` 方形 Logo 与 `3:1` 横向 Logo 的直接上传控件，用户选择展示方式后即可上传对应图片，不再依赖不明确的 Halo 站点 Logo 入口。
- 横向 Logo 未上传时回退为方形 Logo 与站点标题；方形 Logo 留空时继续兼容 Halo 站点 Logo 与主题默认图标。

## [0.9.0] - 2026-08-21

### 新增

- Logo 新增 `1:1` 方形图标加站点标题与 `3:1` 横向图片两种展示方式，横向模式适合使用已包含文字的 Logo。
- 页头与首页资料卡统一使用所选 Logo 模式；横向模式未上传站点 Logo 时自动回退到方形图标与站点标题。

## [0.8.1] - 2026-08-20

### 修复

- 修复体积预算检查在 ZIP 写入完成后执行的问题，超出预算时现在会清理不合规产物。
- 修复 legacy asset aliases 从完整代码改为轻量转发后可能导致浏览器缓存旧内容的问题，HTML 引用现在会添加版本号查询参数。

## [0.8.0] - 2026-08-20

### 新增

- 新增 Halo `templates/layout.html` 页面布局契约，插件前台页面可复用 Rackora 页头、页脚、配色和内容画布，不再回退到 Halo 默认布局。

### 优化

- 文章内容许可默认改为 `CC BY-NC-SA 4.0` 并预填 Creative Commons 说明地址；X、Facebook、LinkedIn、Reddit、Telegram、WhatsApp、微博、邮件和复制链接默认全部开启。
- 字体产物仅保留 WOFF2，旧模板哈希资源改用轻量 alias 转发稳定文件，并移除无引用的构建入口与安装包截图；增加 `400 KiB` ZIP 体积门禁。
- 本地构建时自动移除 `dist/` 中旧版本 ZIP，仅保留当前安装包；历史发布继续由 GitHub Release 保存。

## [0.7.7] - 2026-08-20

### 优化

- 首页侧栏统计改为单行等宽排列，并用轻量分隔线提升访问、文章、评论、分类和运行天数的扫读效率；窄屏同步收紧字号，避免较长数字挤出卡片。
- 全站紧凑、适中、宽松三档最大宽度分别放宽至 1040px、1240px 和 1440px，首页侧栏增至 340px，为正文和统计信息提供更舒展的横向空间。

## [0.7.6] - 2026-08-19

### 优化

- 统一主题后台设置分组为「基础、外观、侧边栏、文章、插件、SEO、分析、广告、备案」，将「样式」调整为「外观」、将「访问分析」精简为「分析」，并保持原有配置键与数据兼容。

## [0.7.5] - 2026-08-18

### 修复

- 修复中文章节锚点经过 URL 编码后无法与正文 ID 匹配的问题，桌面与移动目录现在会随阅读位置持续高亮唯一的当前章节，并在章节进入主要阅读区域时及时切换。
- 当前章节统一复用目录悬停时的浅绿色背景、绿色文字和左侧强调线；「最新文章」列表字号同步为目录字号。

## [0.7.4] - 2026-08-18

### 修复

- 修复主题升级期间移动端或首次访问可能只显示无样式 HTML 的问题：核心 CSS/JS 改用稳定文件名并附加版本缓存键，避免新包删除旧哈希文件后短暂出现资源 500。
- 首个迁移版本保留 `v0.7.0` 至 `v0.7.3` 的核心资源兼容别名，即使 Halo 暂时复用旧模板，也能继续加载完整样式和交互。

### 工程

- 本地预览、自动验证与性能预算改为围绕 `main.css`、`main.js`、`post.js` 三个正式入口检查，并验证旧资源别名与正式资源内容一致。

## [0.7.3] - 2026-08-18

### 修复

- 加强文章目录的当前章节标记：活动目录项现在使用浅主题绿色底色、细绿色内框和左侧强调线，并同时支持 `.is-active` 与 `aria-current="location"` 状态，在明暗模式下都能清楚辨认。
- 将悬停样式与当前章节样式分开，保证读者无需移动鼠标也能持续看到正文所处章节。

## [0.7.2] - 2026-08-18

### 修复

- 将文章目录改为稳定的 scroll spy：正文滚动时按实际阅读位置实时切换对应目录项，并同步桌面与移动目录的主题色高亮和 `aria-current`。
- 移除文章侧栏的固定高度、内部溢出和滚动条，避免正文与右侧导航出现两套滚动区域。

### 调整

- 桌面文章导航栏由 240px 加宽到 280px，长章节标题减少无意义换行。
- 侧栏改回简洁的文档导航风格，移除卡片表面、阴影、标题图标、文章序号和最新文章的额外当前态，只保留目录轨道与活动章节色彩。
- 扩展本地文章预览和自动验证，覆盖长目录滚动联动、移动目录同步、无独立滚动条及简洁样式约束。

## [0.7.1] - 2026-08-17

### 优化

- 重做文章侧栏的「本页目录」「最新文章」等模块标题，使用紧凑图标块、清晰分隔线和现代中性色表面。
- 将侧栏强调线改为目录内部的跟随轨道，强化当前章节的主题色指示条、浅色背景和字重，并补充 `aria-current` 语义。
- 最新文章增加 `01/02` 序号和当前文章状态，提升长标题列表的浏览效率；文档文章侧栏同步采用同一视觉体系。
- 更新本地文章预览和自动验证，覆盖侧栏标题、目录活动态、导航轨道、文章序号与明暗模式所需结构。

## [0.7.0] - 2026-08-17

### 新增

- 文章分享栏新增 Facebook、Reddit、WhatsApp 和邮件渠道，与 LinkedIn、Telegram、微博及复制链接统一配置。
- 新增根目录 `AGENTS.md`，并扩展贡献指南，将版本判断、测试、视觉验收、本地/远程 ZIP、发布监控与 SHA-256 核对固化为每次更新的完成门槛。

### 优化

- 将分享栏的 Twitter 鸟形图标与后台文案更新为 X，同时兼容旧版 `twitter` 配置值。
- 提升文章侧栏层级：增加轻量底色、强调边框与文字对比度，并同步适配明暗模式。
- 扩充文章本地预览夹具与自动验证，覆盖全部分享渠道、X 品牌标识和侧栏视觉结构。
- 收紧预提交任务范围，仅对可 lint 的脚本运行 `vp check`，避免纯模板或文档提交因无可 lint 文件误报失败。

## [0.6.10] - 2026-08-17

### 修复

- 修复文章封面上方的推广关系披露只显示空白色块：将注解值移至外层作用域，并仅在关系值有效时渲染披露栏。

## [0.6.9] - 2026-08-17

### 优化

- 调整后台设置菜单顺序：按使用频率排序（基础 → 样式 → 侧边栏 → 文章 → 插件 → SEO → 访问分析 → 广告 → 备案），将一次性配置的「备案」移至最后。

## [0.6.8] - 2026-08-17

### 修复

- 修复首页眉题/短句配置字段的 null 安全问题：在调用 `#strings.isEmpty()` 前先判断 null，避免 NullPointerException。
- 修复语言判断缺少 null-safe 导航：`theme.config.basic.ui_language` 改为 `theme.config.basic?.ui_language`。
- 优化性能：提取 `isZhCN` 变量，消除首页模板中 10+ 处重复的语言判断。
- 提升可读性：将首页 `th:with` 单行 500+ 字符表达式拆分为多行。
- 增强验证：验证脚本新增检查回退文案、null 安全逻辑和变量提取。
- 新增项目文档 `CLAUDE.md`，为 Claude Code 提供开发指引。

## [0.6.7] - 2026-08-16

### 新增

- 样式设置增加「首页眉题」「首页短句」可选文案；标题/副标题继续用 Halo 系统资料，大图继续用已有首页横幅（不为标题区再加背景图）。
- 标题区视觉收紧：短句区增加顶部分隔线，层次更清晰。

## [0.6.6] - 2026-08-16

### 修复

- 归档时间线去掉 `word-break: break-word`，避免长标题再次被压成单字竖排。
- 作者页 canonical / og:url 改为使用 `author.status.permalink`，不再手拼 `/authors/` 路径。
- 首页与文章 JSON-LD 的 logo / image 统一绝对化，并回退到主题标记图，避免空字符串或相对路径。
- 文章系列改为 `postFinder.listAll()` 全站匹配，不再只扫最早 100 篇。

### 调整

- 主题设置页签「首页」更名为「侧边栏」，字段文案改为启用首页侧栏 / 资料卡 / 侧栏标签数量。
- 同步 README 与页脚说明帮助文案，去掉已移除的页脚统计与「点赞」表述。

## [0.6.5] - 2026-08-16

### 调整

- 全站页面统一使用同一 shell 宽度（默认 1160px）；归档、友链、关于、文章等不再单独缩到 800px。
- 「正文内容宽度」改为「全站内容宽度」，紧凑/适中/宽松同步缩放整站画布。

## [0.6.4] - 2026-08-16

### 修复

- 恢复首页 Hero（站点标题、副标题与内容摘要），不再留下空白占位。
- 恢复侧栏资料卡 Logo、站点名与副标题；社交图标与轻量统计仍保留在同一卡片内。

## [0.6.3] - 2026-08-15

### 修复

- 归档时间线标题改用 `overflow-wrap: break-word`，避免 `anywhere` 把长标题列宽压成单字竖排。

### 调整

- 归档、友链、关于、栏目/标签、文章列表与分页统一到 `--rack-content` 内容宽，避免有的页 720、有的页 1040。

## [0.6.2] - 2026-08-15

### 调整

- 去掉首页重复的品牌 Hero（标题/副标题与顶栏重复），首页直接以「最新文章」为主内容。
- 侧栏资料卡不再重复 Logo 与站点名，仅保留「关注」社交入口。
- 站点统计并入侧栏轻量指标，去掉页脚统计与刺眼的绿色数字块；移除「页脚显示站点统计」开关。
- 页脚不再默认回退输出站点副标题，仅在填写页脚说明时显示。

## [0.6.1] - 2026-08-15

### 修复

- `BlogPosting` 与 `TechArticle` JSON-LD 现在内嵌完整 publisher 名称、网址和 Logo，避免只引用首页 Organization 导致文章页校验缺少 `publisher.name`。
- 首页 Organization Logo 改为 `ImageObject`，与文章页一致。

### 调整

- 文档将「时间因子 SEO」定性为迁站/旧主题留下的站点侧残留，而非 Rackora 依赖；明确不要植入主题，并给出停用与清缓存步骤。
- 清理 README 中对 Joe3 SEO 补丁与内部 P2 任务的过时表述。
- 文章与文档页补充 `article:published_time` / `article:modified_time`；共享 SEO head 增加 `og:locale`。
- 独立页输出 `WebPage` JSON-LD，关于页输出 `AboutPage`（不再依赖外部 SEO 插件把页面误标成 BlogPosting）。

## [0.6.0] - 2026-08-15

### 新增

- 文章社交一键分享：X、LinkedIn、Telegram、微博，可与复制链接组合开关。
- 文章系列元数据与正文系列目录，支持序号排序。
- 栏目/标签页面包屑；Documentation 模板增加同栏目导航。
- 样式设置支持正文宽度与正文字号。
- Source Serif 4 + IBM Plex Sans 字体组合，首页品牌层级与纸面氛围背景。
- 列表入场、目录激活与返回顶部等微动效。

### 调整

- 打印样式隐藏分享/目录控件，并为外链补充可读地址。
- Highlight.js 增加 SCSS 等别名；系列与相关文章空列表自动隐藏。

## [0.5.0] - 2026-08-15

### 新增

- About 与 Documentation 自定义模板，可在 Halo 后台为页面/文章单独选用。
- 主导航二级子菜单，桌面悬停展开，移动端内联展开。
- 移动端文章目录抽屉，桌面侧栏隐藏后仍可浏览章节。
- 正文图片轻量灯箱，可在主题设置中关闭。
- 文章复制链接、同栏目相关文章；无分类时回退到首个标签推荐。
- 社交图标扩展 LinkedIn、YouTube、Bilibili、Discord、Mastodon、微信等。
- Highlight.js 增加 Python、Go、Rust、Java、SQL、CSS 等常用语言。
- 页脚主题署名开关，以及导航当前页高亮。

### 修复

- 平板宽度下首页侧栏不再压在文章列表之前。
- 自定义强调色在深色模式下自动提亮，避免可读性下降。
- 友情链接页眉、页脚地区文案随界面语言切换。
- 404 页面输出 `noindex,follow`；作者页在有简介时仍显示文章数。

### 调整

- 后台分组对齐主流 Halo 主题：基础、样式、首页、文章、备案、SEO、访问分析、插件、广告。
- 站点统计并入「基础」；封面显示模式移入「样式」；旧 `content.*` / `stats.*` 配置继续回退兼容。
- 依赖字段增加条件显示；字体栈改为系统无衬线，不再引用未加载的 Inter。

## [0.4.2] - 2026-08-15

### 新增

- 可选择 Halo 页脚菜单，并在菜单缺失时安全回退到主题内置导航。
- 首页资料、栏目、标签与正文目录、最新文章的独立显示开关。
- ICP 备案号、公网安备号及各自跳转地址设置。
- 共享 SEO head：为首页、文章、独立页、归档、栏目、标签、作者和友情链接输出唯一绝对 canonical、Open Graph 与 Twitter Card。
- 正文页动态 `BlogPosting` JSON-LD，标题、摘要、作者、发布时间、更新时间和 URL 均来自当前文章。

### 修复

- 修复首次安装未保存配置时，页脚统计空值导致首页响应中断的问题。
- 修复升级配置缺少新侧栏字段时，首页侧栏或正文辅助区行为不一致的问题。
- 修复移动端侧栏信息先于文章列表出现，导致首篇内容需要滚动超过一屏的问题。
- 空 GA4、Clarity 和百度统计 ID 可以保持未启用状态并正常保存。

### 调整

- 手机首页顺序改为标题、最新文章、资料与统计，桌面和平板右侧栏位置保持不变。
- 更新主题截图、后台功能说明和 SEO 职责边界。

## [0.4.1] - 2026-08-14

### 调整

- 移除首页侧栏中与热门标签和页脚导航重复的归档、标签、友情链接快捷区，让侧栏在热门标签后自然结束，减少空白边框和重复入口。

## [0.4.0] - 2026-08-14

### 新增

- 主题界面默认英文，并提供单一后台选项切换简体中文；动态导航、代码复制、阅读时间与运行时间同步切换。
- 首页按文章数降序展示可配置数量的高频标签，标签汇总页继续展示完整列表。
- 正文底部作者、原文地址、发布日期与许可声明，许可名称和地址可在后台设置。
- 插件职责与精简指南，区分主题内置前端能力和必须保留的 Halo 服务插件。
- 首页与正文两套英文本地预览夹具，用于桌面、移动端和暗色模式验收。

### 调整

- 正文标题、行内代码和代码块采用更清晰的 Fuwari 启发式层级，同时保留 Rackora 的单色、低图片技术出版风格。
- 所有文章与标签页的标签名称移除 `#` 前缀。
- `site_language` 默认值调整为 `en-US`，与英文默认界面和结构化数据一致。

## [0.3.0] - 2026-08-14

### 新增

- 通用的 Rackora 默认 SVG 标志，并在 Halo 后台与站点 favicon 回退中使用主题内置资源。
- 网站语言、地区、RSS 地址、页脚说明、可选站点统计/运行时间和 Everett Labs 链接设置。
- 可选 GA4、Microsoft Clarity 与百度统计；默认关闭且只接受服务 ID，不接受任意脚本。
- Organization 站点实体、组织名称、Logo 和关于页面设置。
- Halo 官方链接管理插件的友情链接页面、分组导航和页脚入口。
- 正文侧栏最新文章，以及可选的当前文章最新评论。
- 标签触发的 GitHub Release 自动构建与版本一致性校验。

### 调整

- 主题介绍改为适用于独立出版、知识库和技术写作的英文通用描述。
- 首页站点实体补充社交账号，页头补充 RSS 自动发现及地区信号。
- 页脚增加主题项目、Everett Labs、RSS、友情链接和可选地区信息。
- 发布包固定文件顺序、时间与文本换行，确保 Windows 和 Linux 构建结果一致。

## [0.2.0] - 2026-08-13

### 新增

- 独立的 Halo 2.x 首页、文章、页面、归档、栏目、标签、作者和 404 模板。
- Fuwari 启发的极简双栏布局、轻卡片、暗色模式和低图片模式。
- 作者资料卡与可排序社交链接。
- 文章目录、阅读进度、代码高亮与复制、表格增强及评论、搜索插件适配。
- Google、Bing、百度站点验证，以及标签和归档索引策略。
- `WebSite`、`BlogPosting` 和 `BreadcrumbList` 结构化数据。
- 可排序的首页、侧栏和正文广告位，附带推广披露及安全链接属性。
- 文章 SEO 审核、推广关系、内容核验日期，标签索引策略和栏目精选文章字段。
- 主题校验、性能预算、本地预览和可重复构建的安装包脚本。

### 调整

- 移除三色装饰轨道，统一为单一强调色与克制的轻卡片视觉。
- 默认不展示文章封面和首页横幅，减少图片依赖。

## [0.1.0] - 2026-08-13

### 新增

- Rackora 首个可安装预览版本，包含基础 Halo 路由、极简布局和低图片模式。

[0.13.0]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.13.0
[0.12.0]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.12.0
[0.11.4]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.11.4
[0.11.3]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.11.3
[0.11.2]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.11.2
[0.11.1]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.11.1
[0.11.0]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.11.0
[0.10.6]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.10.6
[0.10.5]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.10.5
[0.10.4]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.10.4
[0.10.3]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.10.3
[0.10.2]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.10.2
[0.10.1]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.10.1
[0.10.0]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.10.0
[0.9.9]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.9.9
[0.9.8]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.9.8
[0.9.7]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.9.7
[0.9.6]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.9.6
[0.9.5]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.9.5
[0.9.4]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.9.4
[0.9.3]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.9.3
[0.9.2]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.9.2
[0.9.1]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.9.1
[0.9.0]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.9.0
[0.8.1]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.8.1
[0.8.0]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.8.0
[0.7.7]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.7.7
[0.7.6]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.7.6
[0.7.5]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.7.5
[0.7.4]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.7.4
[0.7.3]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.7.3
[0.7.2]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.7.2
[0.7.1]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.7.1
[0.7.0]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.7.0
[0.6.10]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.6.10
[0.6.9]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.6.9
[0.6.8]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.6.8
[0.6.7]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.6.7
[0.6.6]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.6.6
[0.6.5]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.6.5
[0.6.4]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.6.4
[0.6.3]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.6.3
[0.6.2]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.6.2
[0.6.1]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.6.1
[0.6.0]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.6.0
[0.5.0]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.5.0
[0.4.2]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.4.2
[0.4.1]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.4.1
[0.4.0]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.4.0
[0.3.0]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.3.0
[0.2.0]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.2.0
[0.1.0]: https://github.com/everett7623/halo-theme-rackora/releases/tag/v0.1.0
