import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, ".preview");
const builtAssets = path.join(root, "templates", "assets");
const assetNames = await readdir(builtAssets);
const { version } = JSON.parse(await readFile(path.join(root, "package.json"), "utf8"));
const cssName = "main.css";
const mainName = "main.js";
const postName = "post.js";
const wideLogoSource = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="100" viewBox="0 0 300 100"><rect width="100" height="100" rx="18" fill="#08775b"/><path d="M27 24h31c16 0 26 9 26 23 0 10-5 17-14 21l17 8-7 14-28-15H43v15H27zm16 15v21h15c7 0 10-4 10-11 0-6-4-10-11-10z" fill="white"/><text x="118" y="65" fill="#17211d" font-family="Arial,sans-serif" font-size="38" font-weight="700">Rackora</text></svg>',
)}`;

if (![cssName, mainName, postName].every((name) => assetNames.includes(name))) {
  throw new Error("Built assets are missing; run pnpm build-only before creating the preview");
}

await rm(output, { recursive: true, force: true });
await mkdir(path.join(output, "assets"), { recursive: true });
await cp(builtAssets, path.join(output, "assets"), { recursive: true });
// 构建后的 CSS 按 Halo 的主题资源路径引用字体，预览里同样提供这条路径，避免字体 404 回退。
await cp(builtAssets, path.join(output, "themes", "theme-rackora", "assets"), { recursive: true });

const posts = [
  {
    category: "Infrastructure",
    date: "2026-07-29",
    title: "A practical framework for reviewing infrastructure services",
    excerpt:
      "A repeatable approach to documenting performance, pricing, constraints, and verification dates.",
    views: 128,
  },
  {
    category: "Engineering",
    date: "2026-04-18",
    title: "Building a reliable content workflow around Halo 2.x",
    excerpt: "From editorial structure to backups and release checks, with fewer moving parts.",
    views: 92,
  },
  {
    category: "Guides",
    date: "2026-04-10",
    title: "Deploy, verify, and restore a small independent publication",
    excerpt:
      "Environment constraints, expected outputs, functional checks, and a tested rollback path.",
    views: 76,
  },
  {
    category: "Notes",
    date: "2026-03-28",
    title: "What we are testing and updating this quarter",
    excerpt: "A short record of current samples, review cadence, and maintenance priorities.",
    views: 42,
  },
];

const postMarkup = posts
  .map(
    (post) => `
      <li class="post-entry">
        <div class="post-entry__body">
          <div class="post-entry__eyebrow">
            <a class="category-link" href="#">${post.category}</a>
            <time datetime="${post.date}">${post.date}</time>
          </div>
          <h2 class="post-entry__title"><a href="/post.html">${post.title}</a></h2>
          ${post.excerpt ? `<p class="post-entry__excerpt">${post.excerpt}</p>` : ""}
          <div class="post-entry__meta"><span>${post.views} views</span><span>0 comments</span><span>Updated 08-13</span></div>
        </div>
      </li>`,
  )
  .join("");

const squareLogoDarkSource = `data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#edf0ee"/><path d="M18 18h18c7 0 11 4 11 10 0 5-3 8-8 9l9 11h-8l-8-10h-6v10h-8V18zm8 7v8h9c3 0 5-1 5-4s-2-4-5-4h-9z" fill="#08775b"/></svg>')}`;

function header(logoMode = "square") {
  const isWide = logoMode === "wide";
  const brandMarkup = isWide
    ? `<img class="brand-mark" width="108" height="36" src="${wideLogoSource}" alt="Rackora" />`
    : `<img class="brand-mark brand-mark--light" width="34" height="34" src="/assets/images/rackora-mark.svg" alt="" /><img class="brand-mark brand-mark--dark" width="34" height="34" src="${squareLogoDarkSource}" alt="" />
        <span class="brand-copy"><strong>Rackora</strong><small>Independent publishing with clarity and care.</small></span>`;

  return `
  <header class="site-header site-header--compact" data-preview-header>
    <div class="shell header-inner">
      <a class="brand brand--${isWide ? "wide" : "square"}" href="/" aria-label="Rackora - Back to home">
        ${brandMarkup}
      </a>
      <button class="icon-button nav-toggle" type="button" aria-label="Open navigation" aria-controls="primary-nav" aria-expanded="false" data-nav-toggle><i data-lucide="menu"></i></button>
      <nav id="primary-nav" class="site-nav" aria-label="Primary navigation" data-site-nav>
        <ul><li><a href="/">Home</a></li><li><a href="#">Infrastructure</a></li><li><a href="#">Reviews</a></li><li class="has-children"><a href="#">Guides</a><ul class="submenu"><li><a href="/archives.html">Deployment</a></li><li><a href="/links.html">Operations</a></li></ul></li><li><a href="#">Notes</a></li><li><a href="/about.html">About</a></li></ul>
      </nav>
      <div class="header-actions"><button class="icon-button" type="button" title="Search" aria-label="Search"><i data-lucide="search"></i></button><button class="icon-button" type="button" title="Toggle color scheme" aria-label="Toggle color scheme" data-theme-toggle><i data-lucide="moon"></i></button></div>
    </div>
  </header>`;
}

const footer = `
  <footer class="site-footer"><div class="shell footer-inner"><div><strong>Rackora</strong></div><nav><a href="#">Archives</a><a href="#">Categories</a><a href="#">Tags</a><a href="#">Links</a><a href="#">RSS</a></nav><small>Powered by Halo · Rackora · Everett Labs · Region SG</small><p class="footer-compliance"><a href="#">Example ICP 00000000</a><a href="#">Public security 00000000000000</a></p></div></footer>
  <button class="back-to-top" type="button" aria-label="Back to top" data-back-to-top><i data-lucide="chevron-up"></i></button>`;

function page(title, body, scripts = "", logoMode = "square") {
  return `<!doctype html>
<html lang="en-US" data-color-scheme="light" data-ui-language="en" class="color-scheme-light" style="--rack-accent-user:#08775b">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#f4f6f4" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#111312" media="(prefers-color-scheme: dark)" />
    <title>${title}</title>
    <link rel="stylesheet" href="/assets/${cssName}?v=${version}" />
    <style>[data-preview-header] { position: relative; }</style>
    <script type="module" src="/assets/${mainName}?v=${version}"></script>
    ${scripts}
  </head>
  <body>
    <a class="skip-link" href="#main-content">Skip to content</a>
    ${header(logoMode)}
    <main id="main-content" class="site-main"><div class="shell">${body}</div></main>
    ${footer}
  </body>
</html>`;
}

function home(logoMode = "square") {
  const isWide = logoMode === "wide";
  const profileBrandMarkup = isWide
    ? `<img class="profile-panel__mark" width="192" height="64" src="${wideLogoSource}" alt="Rackora" />`
    : `<img class="profile-panel__mark brand-mark--light" width="64" height="64" src="/assets/images/rackora-mark.svg" alt="Rackora" /><img class="profile-panel__mark brand-mark--dark" width="64" height="64" src="${squareLogoDarkSource}" alt="Rackora" />
        <div class="profile-panel__copy"><h2>Rackora</h2><p>Independent publishing with clarity and care.</p></div>`;

  return `
  <div class="home-grid">
    <section class="home-heading" aria-labelledby="home-title">
      <p class="home-heading__brand">Independent publishing</p>
      <h1 id="home-title">Rackora</h1>
      <p>A quiet, content-first theme for independent publishing.</p>
      <div class="home-heading__meta"><span>31 posts</span><span>Written for clarity and longevity</span></div>
    </section>
    <section class="content-section" aria-labelledby="latest-title">
      <header class="section-heading"><h2 id="latest-title">Latest posts</h2><a class="text-link" href="#">View archives</a></header>
      <ul class="post-list post-list--cards">${postMarkup}</ul>
      <nav class="pagination" aria-label="Pagination"><span class="pagination__status">1 / 4</span><a class="pagination__link" href="/page/2" rel="next"><span>Next</span><i data-lucide="arrow-right"></i></a></nav>
    </section>
    <aside class="home-sidebar" aria-label="Site information">
      <section class="profile-panel profile-panel--split${isWide ? " profile-panel--wide-logo" : ""}">
        ${profileBrandMarkup}
        <nav class="profile-socials" aria-label="Social profiles"><a href="#" title="GitHub" aria-label="GitHub"><i data-lucide="github" aria-hidden="true"></i></a><a href="#" title="Telegram" aria-label="Telegram"><i data-lucide="send" aria-hidden="true"></i></a><a href="#" title="RSS" aria-label="RSS"><i data-lucide="rss" aria-hidden="true"></i></a><a href="#" title="Website" aria-label="Website"><i data-lucide="globe" aria-hidden="true"></i></a></nav>
        <dl class="profile-stats"><div><dt>Visits</dt><dd>12,840</dd></div><div><dt>Posts</dt><dd>318</dd></div><div><dt>Comments</dt><dd>4,206</dd></div><div><dt>Categories</dt><dd>26</dd></div><div><dt>Days</dt><dd data-site-launch="2026-03-01" data-site-launch-compact>--</dd></div></dl>
      </section>
      <section class="sidebar-panel"><header><h2>Categories</h2><a href="#">All</a></header><ul><li><a href="#"><span>Infrastructure</span><small>16</small></a><ul class="sidebar-panel__children"><li><a href="#"><span>Linux</span><small>9</small></a></li><li><a href="#"><span>Networking</span><small>7</small></a></li></ul></li><li><a href="#"><span>Reviews</span><small>9</small></a></li><li><a href="#"><span>Guides</span><small>3</small></a><ul class="sidebar-panel__children"><li><a href="#"><span>Deployment</span><small>3</small></a></li></ul></li><li><a href="#"><span>Notes</span><small>3</small></a></li></ul></section>
      <section class="sidebar-panel sidebar-panel--tags"><header><h2>Tags</h2><a href="#">All</a></header><ul class="sidebar-tag-list" data-popular-tags data-tag-limit="8"><li data-tag-count="4"><a href="#">Halo</a></li><li data-tag-count="13"><a href="#">Performance</a></li><li data-tag-count="8"><a href="#">Linux</a></li><li data-tag-count="17"><a href="#">Infrastructure</a></li><li data-tag-count="6"><a href="#">Security</a></li><li data-tag-count="11"><a href="#">Networking</a></li><li data-tag-count="3"><a href="#">Writing</a></li><li data-tag-count="9"><a href="#">Automation</a></li><li data-tag-count="2"><a href="#">Design</a></li></ul></section>
    </aside>
  </div>`;
}

const previewShareTitle = "Designing a calmer technical publication";
const previewShareUrl = "https://example.com/post.html";
const encodedShareUrl = encodeURIComponent(previewShareUrl);
const encodedShareTitle = encodeURIComponent(previewShareTitle);
const encodedShareMessage = `${encodedShareTitle}%0A${encodedShareUrl}`;

const article = `
  <div class="reading-progress" aria-hidden="true"><span data-reading-progress></span></div>
  <div class="article-layout">
    <article class="article" data-article>
      <header class="article-header">
        <nav class="breadcrumbs" aria-label="Breadcrumb"><span><a href="/">Home</a></span><span>/</span><span><a href="#">Guides</a></span><span>/</span><span>Article</span></nav>
        <h1 class="article-title">Designing a calmer technical publication</h1>
        <p class="article-deck">A practical guide to hierarchy, code presentation, content licensing, and useful navigation.</p>
        <div class="article-meta"><span><a class="article-author" href="#">Everett Labs</a></span><time>Published 2026-08-14</time><span data-reading-time>Calculating reading time</span><span>128 views</span></div>
      </header>
      <div id="article-content" class="article-content" data-article-content data-image-lightbox="true">
        <style>.preview-reading-noise { /* ${"ignore-style-tokens ".repeat(120)} */ }</style>
        <p>A minimal theme should help the reader understand structure without turning every section into a decorative object. Rackora uses a single accent color, restrained surfaces, and <code>semantic HTML</code>.</p>
        <figure><img src="/assets/images/rackora-mark.svg" alt="Rackora editorial mark" width="64" height="64" /><figcaption>Rackora editorial mark — click to preview lightbox and caption</figcaption></figure>
        <h2></h2>
        <h2 hidden>Hidden draft heading</h2>
        <h2 id="content-hierarchy">Content hierarchy</h2>
        <p>Headings now use a quiet accent marker inspired by Fuwari's clarity while keeping Rackora's technical publishing tone.</p>
        <blockquote><p>Good interface hierarchy remains visible even when images are removed.</p></blockquote>
        <h3>Keep the system small</h3>
        <p>The theme relies on Halo for content, comments, search, and feeds, while Rackora emits route-aware canonical and social metadata.</p>
        <pre class="lang-YAML"><code>theme:
  uiLanguage: en
  imageMode: none
  popularTags: 10</code></pre>
        <h2>Structured technical content</h2>
        <p>Tables remain readable on small screens and code blocks expose their language and a copy action.</p>
        <table><thead><tr><th>Plan</th><th>CPU</th><th>Price</th><th>Buy</th></tr></thead><tbody><tr><th scope="row">Starter</th><td>2 vCPU</td><td>$5/mo</td><td><a href="#">Order</a></td></tr><tr><th scope="row">Standard</th><td>4 vCPU</td><td>$12/mo</td><td><a href="#">Order</a></td></tr></tbody></table>
        <h3>Verification details</h3>
        <p>Every release records its expected behavior, generated package, and a small set of browser checks. <img src="/assets/images/rackora-mark.svg" alt="" width="24" height="24" style="display:inline-block;vertical-align:middle;" /> <img src="data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2224%22%20height%3D%2224%22%20viewBox%3D%220%200%2024%2024%22%3E%3Crect%20width%3D%2224%22%20height%3D%2224%22%20rx%3D%226%22%20fill%3D%22%2308775b%22%2F%3E%3C%2Fsvg%3E" alt="" style="display:inline-block;vertical-align:middle;" /> Inline decorative icons and <img src="/assets/images/rackora-mark.svg" alt="Opt-out image" width="64" height="64" data-no-lightbox hidden /> opt-out images stay out of the lightbox.</p>
        <figure><img src="${wideLogoSource}" alt="Rackora wide wordmark preview" width="192" height="64" /><figcaption>Rackora wide wordmark — use arrow keys or buttons to switch images in the lightbox</figcaption></figure>
        <h2>Operational maintenance</h2>
        <p>Routine maintenance keeps dependencies, backups, and publishing workflows predictable.</p>
        <h3>Release checks</h3>
        <p>Build output, route validation, and responsive behavior are checked before a package is published.</p>
        <pre><code class="language-bash">${Array.from({ length: 28 }, (_, index) => `# Step ${index + 1}: verify theme build artifact ${index + 1}`).join("\n")}</code></pre>
        <h2>第五步：读懂端口、流量和限速条件</h2>
        <p>A Unicode heading verifies that reading-position highlighting follows the visible section instead of relying on an encoded URL hash.</p>
        <h2>Publish with context</h2>
        <p>Each post closes with its permanent URL, author, publication date, and declared license.</p>
        <h2>Closing notes</h2>
        <p>A calm reading interface keeps navigation available without competing with the article itself.</p>
      </div>
      <section class="ad-slot" aria-label="Sponsored content"><p class="ad-disclosure">The site may earn a commission from promotional links without affecting editorial judgment or your price.</p><ul class="ad-list"><li class="ad-card"><a href="#" rel="sponsored nofollow noopener noreferrer"><span class="ad-card__body"><small>Sponsored</small><strong>Text-only partner offer</strong><span>Ads without an image keep the arrow on the right edge.</span></span><i data-lucide="external-link" aria-hidden="true"></i></a></li></ul></section>
      <footer class="article-footer">
        <div class="article-footer__meta">
          <div class="article-tags" role="group" aria-label="Post tags"><a href="#">Halo</a><a href="#">Design</a><a href="#">Publishing</a></div>
          <nav class="share-bar" aria-label="Share this post" data-share-title="${previewShareTitle}" data-share-url="${previewShareUrl}" data-share-bar>
            <span class="share-bar__label">Share</span>
            <a class="share-bar__button" href="https://x.com/intent/tweet?url=${encodedShareUrl}&text=${encodedShareTitle}" data-share="x" target="_blank" rel="noopener noreferrer" aria-label="Share on X" title="Share on X"><span class="share-bar__x-mark" aria-hidden="true">X</span></a>
            <a class="share-bar__button" href="https://www.facebook.com/sharer/sharer.php?u=${encodedShareUrl}" data-share="facebook" target="_blank" rel="noopener noreferrer" aria-label="Share on Facebook" title="Share on Facebook"><i data-lucide="facebook" aria-hidden="true"></i></a>
            <a class="share-bar__button" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodedShareUrl}" data-share="linkedin" target="_blank" rel="noopener noreferrer" aria-label="Share on LinkedIn" title="Share on LinkedIn"><i data-lucide="linkedin" aria-hidden="true"></i></a>
            <a class="share-bar__button" href="https://www.reddit.com/submit?url=${encodedShareUrl}&title=${encodedShareTitle}" data-share="reddit" target="_blank" rel="noopener noreferrer" aria-label="Share on Reddit" title="Share on Reddit"><i data-lucide="messages-square" aria-hidden="true"></i></a>
            <a class="share-bar__button" href="https://t.me/share/url?url=${encodedShareUrl}&text=${encodedShareTitle}" data-share="telegram" target="_blank" rel="noopener noreferrer" aria-label="Share on Telegram" title="Share on Telegram"><i data-lucide="send" aria-hidden="true"></i></a>
            <a class="share-bar__button" href="https://api.whatsapp.com/send?text=${encodedShareMessage}" data-share="whatsapp" target="_blank" rel="noopener noreferrer" aria-label="Share on WhatsApp" title="Share on WhatsApp"><i data-lucide="message-circle" aria-hidden="true"></i></a>
            <a class="share-bar__button" href="https://service.weibo.com/share/share.php?url=${encodedShareUrl}&title=${encodedShareTitle}" data-share="weibo" target="_blank" rel="noopener noreferrer" aria-label="Share on Weibo" title="Share on Weibo"><i data-lucide="globe" aria-hidden="true"></i></a>
            <a class="share-bar__button" href="mailto:?subject=${encodedShareTitle}&body=${encodedShareMessage}" data-share="email" aria-label="Share by email" title="Share by email"><i data-lucide="mail" aria-hidden="true"></i></a>
            <button class="share-bar__button" type="button" data-share-link data-share-url="${previewShareUrl}" aria-label="Copy post link" title="Copy post link"><i data-lucide="copy" aria-hidden="true"></i></button>
          </nav>
        </div>
        <aside class="series-posts" aria-label="Series" data-series-limit="6" data-series-list><h2><span>Series</span><span>Calm publishing</span></h2><ol><li data-series-order="3"><a href="#">Verification notes for independent sites</a></li><li data-series-order="1"><a href="#">Building a reliable content workflow around Halo 2.x</a></li><li class="is-current" data-series-order="2"><a href="/post.html" aria-current="page">Designing a calmer technical publication</a></li></ol></aside>
        <aside class="article-license" aria-label="Author and copyright notice"><div class="article-license__lead"><strong>Designing a calmer technical publication</strong><a href="/post.html">http://127.0.0.1:4173/post.html</a></div><dl><div><dt>Author</dt><dd>Everett Labs</dd></div><div><dt>Published</dt><dd>2026-08-14</dd></div><div><dt>License</dt><dd><a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a></dd></div></dl><span class="article-license__mark" aria-hidden="true">©</span></aside>
        <nav class="post-navigation" aria-label="Adjacent posts"><a href="#"><span>Previous</span><strong>Building a reliable content workflow</strong></a><a class="post-navigation__next" href="#"><span>Next</span><strong>Verification notes for independent sites</strong></a></nav>
      </footer>
    </article>
    <aside class="article-sidebar" aria-label="Post navigation">
      <section class="article-sidebar__section" data-toc-container hidden><header class="article-sidebar__heading"><h2>On this page</h2></header><nav data-toc aria-label="Table of contents"></nav></section>
      <section class="article-sidebar__section"><header class="article-sidebar__heading"><h2>Latest posts</h2></header><ol class="article-sidebar__posts"><li><a href="/post.html">A practical framework for infrastructure reviews</a></li><li><a href="#">Building a reliable content workflow</a></li><li><a href="#">Deploy and restore a small publication</a></li></ol></section>
    </aside>
  </div>`;

// 归档必须覆盖多年份、多月份：第二个月份曾被 grid 自动排进年份列，长标题被挤成逐字竖排。
const archiveYears = [
  {
    year: 2026,
    months: [
      {
        month: 10,
        posts: [
          { category: posts[0].category, date: "2026-10-14", title: posts[0].title },
          { category: posts[1].category, date: "2026-10-08", title: posts[1].title },
        ],
      },
      {
        month: 9,
        posts: [
          {
            category: "评测",
            date: "2026-09-30",
            title: "UpCloud 与 Vultr 高频 VPS 对比：新加坡与东京机房延迟、价格和带宽实测",
          },
          { category: "", date: "2026-09-12", title: posts[2].title },
        ],
      },
    ],
  },
  {
    year: 2025,
    months: [
      {
        month: 12,
        posts: [{ category: posts[3].category, date: "2025-12-28", title: posts[3].title }],
      },
    ],
  },
];

function archiveRow(post) {
  const category = post.category
    ? `<a class="timeline-entry__category" href="#">${post.category}</a>`
    : `<span class="timeline-entry__category timeline-entry__category--empty">Uncategorized</span>`;
  return `
          <li class="timeline-entry">
            <time class="timeline-entry__date" datetime="${post.date}">${post.date.slice(5)}</time>
            <a class="timeline-entry__title" href="/post.html">${post.title}</a>
            ${category}
          </li>`;
}

const archiveMarkup = archiveYears
  .map(
    ({ year, months }) => `
    <section class="timeline-year">
      <h2>${year}</h2>
      <div class="timeline-year__months">${months
        .map(
          ({ month, posts: monthPosts }) => `
        <div class="timeline-month">
          <h3>Month ${month}</h3>
          <ol>${monthPosts.map(archiveRow).join("")}</ol>
        </div>`,
        )
        .join("")}
      </div>
    </section>`,
  )
  .join("");

const archives = `
  <header class="archive-heading">
    <h1>Archives</h1>
    <p>31 public posts, organized by publish date.</p>
  </header>
  <div class="timeline">${archiveMarkup}</div>
  <nav class="pagination" aria-label="Archive pagination"><span class="pagination__status">1 / 3</span><a class="pagination__link" href="#" rel="next"><span>Next</span><i data-lucide="arrow-right"></i></a></nav>`;

// 分类精选卡片与文章系列列表曾因 th:if 先于 th:with 执行而从未渲染，夹具覆盖这两处以核对样式。
const category = `
  <header class="archive-heading">
    <nav class="breadcrumbs archive-breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="#">Categories</a><span aria-hidden="true">/</span><span aria-current="page">Infrastructure</span></nav>
    <h1>Infrastructure</h1>
    <p>Hosting, networking, and operations notes for small independent sites.</p>
  </header>
  <aside class="featured-entry"><small>Featured</small><a href="/post.html">${posts[0].title}</a></aside>
  <ul class="post-list">${postMarkup}</ul>
  <nav class="pagination" aria-label="Pagination"><span class="pagination__status">1 / 2</span><a class="pagination__link" href="#" rel="next"><span>Next</span><i data-lucide="arrow-right"></i></a></nav>`;

const links = `
  <header class="page-heading">
    <p class="eyebrow">Connections</p>
    <h1>Links</h1>
    <p>Independent sites and creators worth following.</p>
  </header>
  <nav class="link-groups" aria-label="Link groups"><a class="is-active" href="#">All</a><a href="#">Friends</a><a href="#">Tools</a></nav>
  <ul class="friend-grid">
    <li><a href="#" rel="friend noopener noreferrer"><img src="/assets/images/rackora-mark.svg" alt="Rackora" width="44" height="44" /><span><strong>Rackora</strong><small>A content-first Halo theme.</small></span><i data-lucide="external-link" aria-hidden="true"></i></a></li>
    <li><a href="#" rel="friend noopener noreferrer"><span><strong>没有 Logo 的友情链接</strong><small>名称不能被挤进头像列。</small></span><i data-lucide="external-link" aria-hidden="true"></i></a></li>
  </ul>`;

const layoutContract = `
  <section class="page-heading" aria-labelledby="plugin-page-title">
    <p class="eyebrow">Plugin page</p>
    <h1 id="plugin-page-title">Layout contract preview</h1>
    <p>This content is rendered inside Rackora's shared header, canvas, color scheme, and footer.</p>
  </section>`;

function about(logoMode = "square") {
  const isWide = logoMode === "wide";
  const mark = isWide
    ? `<img class="about-heading__mark" width="192" height="64" src="${wideLogoSource}" alt="Rackora" />`
    : `<img class="about-heading__mark brand-mark--light" width="88" height="88" src="/assets/images/rackora-mark.svg" alt="Rackora" decoding="async" /><img class="about-heading__mark brand-mark--dark" width="88" height="88" src="${squareLogoDarkSource}" alt="Rackora" decoding="async" />`;

  return `
  <article class="article article--page article--about">
    <header class="about-heading${isWide ? " about-heading--wide-logo" : ""}">
      ${mark}
      <div>
        <h1 class="article-title">About</h1>
        <p class="article-deck">Independent publishing with clarity and care.</p>
      </div>
    </header>
    <div class="article-content" data-article-content>
      <p>About uses the same square and wide logo fallback as the header and homepage profile.</p>
    </div>
  </article>`;
}

await writeFile(path.join(output, "index.html"), page("Rackora preview", home()));
await writeFile(
  path.join(output, "logo-wide.html"),
  page("Rackora wide logo preview", home("wide"), "", "wide"),
);
await writeFile(path.join(output, "about.html"), page("About - Rackora", about()));
await writeFile(
  path.join(output, "about-wide.html"),
  page("About wide logo - Rackora", about("wide"), "", "wide"),
);
await writeFile(path.join(output, "archives.html"), page("Archives - Rackora", archives));
await writeFile(path.join(output, "category.html"), page("Infrastructure - Rackora", category));
await writeFile(path.join(output, "links.html"), page("Links - Rackora", links));
await writeFile(
  path.join(output, "error.html"),
  page(
    "500 - Rackora",
    `
  <section class="error-page">
    <p class="error-code">500</p>
    <h1>Something went wrong</h1>
    <p>The server could not complete the request. Please try again later.</p>
    <div class="error-actions"><a class="button button--primary" href="/">Back home</a><a class="button" href="/archives.html">Browse archives</a></div>
  </section>`,
  ),
);
await writeFile(
  path.join(output, "layout-contract.html"),
  page("Layout contract - Rackora", layoutContract),
);
const articlePage = page(
  "Designing a calmer technical publication - Rackora",
  article,
  `<script type="module" src="/assets/${postName}?v=${version}"></script>`,
);
await writeFile(path.join(output, "post.html"), articlePage);
await writeFile(
  path.join(output, "legacy-upgrade.html"),
  articlePage
    .replace(`/assets/${cssName}?v=${version}`, "/assets/main-zTR4KUqa.css")
    .replace(`/assets/${mainName}?v=${version}`, "/assets/main-yc4NlTUX.js")
    .replace(`/assets/${postName}?v=${version}`, "/assets/post-Br0gHPGa.js"),
);
console.log(`Preview generated at ${output}`);
