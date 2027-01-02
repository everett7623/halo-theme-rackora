import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import YAML from "yaml";

import "./check-sync-conflicts.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const requiredPages = [
  "index.html",
  "post.html",
  "page.html",
  "archives.html",
  "tags.html",
  "tag.html",
  "categories.html",
  "category.html",
  "author.html",
  "links.html",
  "error/404.html",
];

async function read(relativePath) {
  return readFile(path.join(root, relativePath), "utf8");
}

const [
  themeSource,
  settingsSource,
  annotationSource,
  layout,
  pageLayoutSource,
  seoHead,
  mainStyles,
  packageSource,
  changelog,
  readme,
  viteConfig,
  packageNormalizer,
] = await Promise.all([
  read("theme.yaml"),
  read("settings.yaml"),
  read("annotation-setting.yaml"),
  read("src/partials/layout.html"),
  read("src/layout.html"),
  read("src/partials/seo-head.html"),
  read("src/css/main.css"),
  read("package.json"),
  read("CHANGELOG.md"),
  read("README.md"),
  read("vite.config.ts"),
  read("scripts/normalize-theme-package.mjs"),
]);
const theme = YAML.parse(themeSource);
const settings = YAML.parse(settingsSource);
const packageManifest = JSON.parse(packageSource);
const annotations = YAML.parseAllDocuments(annotationSource).map((document) => document.toJSON());
const appearanceForm = settings?.spec?.forms?.find((form) => form.group === "appearance");
const logoModeSetting = appearanceForm?.formSchema?.find((field) => field.name === "logo_mode");
const squareLogoSetting = appearanceForm?.formSchema?.find((field) => field.name === "square_logo");
const wideLogoSetting = appearanceForm?.formSchema?.find((field) => field.name === "wide_logo");

assert.equal(theme?.metadata?.name, "theme-rackora", "theme ID must match the folder name");
assert.equal(
  theme?.metadata?.annotations?.["store.halo.run/app-id"],
  "app-bflwdcgw",
  "theme.yaml must keep the Halo App Store app ID so installed copies receive store updates",
);
assert.equal(
  theme?.spec?.settingName,
  settings?.metadata?.name,
  "theme settingName must match settings metadata.name",
);
assert.equal(theme?.spec?.configMapName, "theme-rackora-configMap");
assert.match(theme?.spec?.requires ?? "", /^>=2\./, "theme must declare a Halo 2.x requirement");
assert.equal(
  theme?.spec?.version,
  packageManifest?.version,
  "theme.yaml and package.json versions must stay in sync",
);
assert.match(
  packageManifest?.scripts?.build ?? "",
  /pnpm test && pnpm test:budget && theme-package/,
  "release builds must validate before packaging",
);
assert.equal(
  packageManifest?.scripts?.["prebuild-only"],
  "node scripts/check-sync-conflicts.mjs",
  "source conflicts must be rejected before Vite builds",
);
assert.match(
  changelog,
  new RegExp(`^## \\[${packageManifest.version.replaceAll(".", "\\.")}\\]`, "m"),
  "CHANGELOG.md must contain the current release version",
);
assert.match(
  readme,
  new RegExp("Current release: `v" + packageManifest.version.replaceAll(".", "\\.") + "`"),
  "README.md must identify the current release version",
);
assert.match(
  viteConfig,
  /canonicalScriptSources[\s\S]*?assets\/main\.js[\s\S]*?src\/js\/main\.ts[\s\S]*?assets\/post\.js[\s\S]*?src\/js\/post\.ts/,
  "theme JavaScript bundles must map to stable filenames by source module",
);
assert.match(
  viteConfig,
  /fileName:\s*["']assets\/main\.css["'][\s\S]*?source:\s*stylesheet\.source/,
  "the primary theme stylesheet must be copied to a stable filename",
);
assert.match(
  viteConfig,
  /canonicalName\}\?v=\$\{themeVersion\}/,
  "stable theme assets must carry the release version as a cache key",
);
assert.match(layout, /\{\{layoutFragment\}\}/, "the shared shell must accept a layout fragment");
assert.match(
  pageLayoutSource,
  /layoutFragment='th:fragment="html \(head, content\)"'/,
  "the page layout source must declare Halo's html(head, content) contract",
);
assert.match(pageLayoutSource, /th:replace=["']\$\{head\}["']/);
assert.match(pageLayoutSource, /th:replace=["']\$\{content\}["']/);
assert.match(
  packageNormalizer,
  /const maxReleaseBytes = 400 \* 1024/,
  "release packages must enforce the 400 KiB budget",
);
assert.doesNotMatch(
  packageNormalizer,
  /["']screenshot\.png["']/,
  "the repository screenshot must not inflate install packages",
);
assert.doesNotMatch(
  readme,
  /页脚统计默认关闭|访问、点赞、评论/,
  "README must not document removed footer stats or likes in home stats",
);
assert.match(
  settingsSource,
  /name: footer_note[\s\S]*?help: 留空则不显示说明/,
  "footer note help must match layout behavior",
);
assert.equal(logoModeSetting?.value, "square", "square logo mode must remain the default");
assert.deepEqual(
  logoModeSetting?.options?.map((option) => option.value),
  ["square", "wide"],
  "theme settings must offer square and wide logo modes",
);
for (const [label, field, mode] of [
  ["square", squareLogoSetting, "square"],
  ["wide", wideLogoSetting, "wide"],
]) {
  assert.equal(field?.$formkit, "attachment", `${label} logos need a visible upload control`);
  assert.deepEqual(field?.accepts, ["image/*"], `${label} logos must accept image files only`);
  assert.equal(field?.key, field?.name, `${label} conditional uploads need a stable FormKit key`);
  assert.equal(
    field?.if,
    `$get(logo_mode).value === '${mode}'`,
    `${label} upload visibility must follow the selected logo mode`,
  );
}
assert.match(
  layout,
  /squareLogo = \$\{theme\.config\.appearance\?\.square_logo\}[\s\S]*?wideLogo = \$\{theme\.config\.appearance\?\.wide_logo\}[\s\S]*?logo_mode == 'wide'[\s\S]*?not #strings\.isEmpty\(wideLogo\)[\s\S]*?brandLogo = \$\{useWideLogo \? wideLogo/,
  "the header must use the logo uploaded for the selected mode",
);
assert.match(layout, /brand-copy["'][^>]*th:unless="\$\{useWideLogo\}"/);
assert.match(
  await read(".github/workflows/release.yml"),
  /extract-changelog\.mjs/,
  "GitHub releases must publish CHANGELOG notes instead of bare generate-notes",
);
assert.doesNotMatch(
  await read(".github/workflows/release.yml"),
  /--generate-notes/,
  "do not ship releases with only auto-generated commit compare notes",
);
assert.match(
  await read("docs/plugin-compatibility.md"),
  /Site leftovers|plugin-time-factor/,
  "plugin docs must treat Time Factor as a site leftover, not a theme dependency",
);

assert.match(
  await read("README.en.md"),
  new RegExp("Current release: `v" + packageManifest.version.replaceAll(".", "\\.") + "`"),
  "README.en.md must identify the current release version",
);
const screenshotFiles = (await readdir(path.join(root, "docs", "screenshots"))).filter((name) =>
  name.endsWith(".png"),
);
assert.ok(screenshotFiles.length >= 4, "docs/screenshots must keep the README preview images");
// 安装包里的 README 会长期留存：图片必须是绝对地址并固定到当前发布标签，main 上改名或删除截图不会让旧安装包失效。
const readmeAssetPrefix = `https://raw.githubusercontent.com/everett7623/halo-theme-rackora/v${packageManifest.version}/`;
for (const readmeName of ["README.md", "README.en.md"]) {
  const readmeSource = await read(readmeName);
  const imageSources = [
    ...readmeSource.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g),
    ...readmeSource.matchAll(/!\[[^\]]*\]\(([^)\s]+)/g),
  ].map((match) => match[1]);
  const assets = imageSources.map((source) => {
    assert.ok(
      source.startsWith(readmeAssetPrefix),
      `${readmeName} images must use ${readmeAssetPrefix}; relative or main-branch links break in older install packages: ${source}`,
    );
    return source.slice(readmeAssetPrefix.length);
  });
  assert.doesNotMatch(
    readmeSource,
    /按需语言包|on-demand language/i,
    `${readmeName} must describe the Highlight.js languages bundled in src/js/post.ts`,
  );
  for (const policy of [
    "https://policies.google.com/privacy",
    "https://privacy.microsoft.com/privacystatement",
    "https://tongji.baidu.com/web/help/article?id=330&type=0",
  ]) {
    assert.ok(
      readmeSource.includes(policy),
      `${readmeName} must link the privacy policy of every optional analytics service: ${policy}`,
    );
  }
  assert.ok(
    assets.includes("public/assets/images/rackora-mark.svg"),
    `${readmeName} must open with the theme logo`,
  );
  for (const asset of assets) {
    await access(path.join(root, asset)).catch(() =>
      assert.fail(`${readmeName} references a missing file: ${asset}`),
    );
  }
  for (const screenshot of screenshotFiles) {
    assert.ok(
      assets.includes(`docs/screenshots/${screenshot}`),
      `${readmeName} must show docs/screenshots/${screenshot} or the file should be removed`,
    );
  }
}
const publicFiles = (
  await readdir(path.join(root, "public"), { recursive: true, withFileTypes: true })
)
  .filter((entry) => entry.isFile())
  .map((entry) =>
    path.relative(path.join(root, "public"), path.join(entry.parentPath, entry.name)),
  );
assert.deepEqual(
  publicFiles.map((file) => file.replaceAll("\\", "/")),
  ["assets/images/rackora-mark.svg"],
  "public/ is copied into every install package; keep screenshots and store assets in docs/ or dist/",
);
assert.match(layout, /<html\b[^>]*xmlns:th=/, "layout must declare the Thymeleaf namespace");
// :root 用 --rack-accent-user 派生强调色；变量写在 <body> 上不会回流到 :root，后台强调色设置会失效。
assert.match(
  layout,
  /<html\b[^>]*th:style="\|--rack-accent-user: \$\{theme\.config\.appearance\.accent_color/,
  "the accent color setting must be applied on <html> so :root derives --rack-accent from it",
);
assert.doesNotMatch(
  layout,
  /<body\b[^>]*--rack-accent-user/,
  "do not set --rack-accent-user on <body>; :root-derived accent tokens ignore it",
);
assert.match(layout, /menuFinder\.getPrimary\(\)/, "layout must render the primary Halo menu");
assert.match(
  layout,
  /th:rel="\$\{item\.spec\.target\?\.value == '_blank' \? 'noopener noreferrer' : null\}"/,
  "new-window menu links must prevent opener access",
);
assert.match(layout, /<halo:footer\s*\/>/, "layout must expose the Halo footer extension point");
assert.doesNotMatch(
  layout,
  /<meta\s+name=["']description["']/i,
  "Halo injects standard description metadata",
);
assert.match(seoHead, /<link\s+rel=["']canonical["']/i, "theme pages need a self canonical");
assert.match(seoHead, /property=["']og:url["']/i, "theme pages need an Open Graph URL");
assert.match(seoHead, /property=["']og:locale["']/i, "theme pages need an Open Graph locale");
assert.match(seoHead, /name=["']twitter:card["']/i, "theme pages need Twitter card metadata");
assert.match(
  seoHead,
  /canonicalPath = \$\{\(\{\{path\}\}\)\}/,
  "SEO props must remain valid Thymeleaf expressions after Vite expansion",
);

for (const page of requiredPages) {
  const source = await read(`src/${page}`);
  const h1Count = source.match(/<h1\b/gi)?.length ?? 0;
  assert.equal(h1Count, 1, `${page} must contain exactly one page-level H1`);
  assert.match(
    source,
    /<include\s+src=["']layout\.html["']>/,
    `${page} must use the shared layout`,
  );
  if (page !== "error/404.html") {
    assert.match(
      source,
      /<include\s+src=["']seo-head\.html["']/,
      `${page} must use the shared SEO head`,
    );
  }
}

const post = await read("src/post.html");
const postDocs = await read("src/post_docs.html");
const singlePage = await read("src/page.html");
const aboutPage = await read("src/page_about.html");
const home = await read("src/index.html");
const archives = await read("src/archives.html");
const tags = await read("src/tags.html");
const tagPage = await read("src/tag.html");
const adSlot = await read("src/partials/ad-slot.html");
const shareBar = await read("src/partials/share-bar.html");
const mainScript = await read("src/js/main.ts");
const postScript = await read("src/js/post.ts");
const previewScript = await read("scripts/create-preview.mjs");
const agentInstructions = await read("AGENTS.md").catch((error) => {
  if (error?.code === "ENOENT") return null;
  throw error;
});
const contributing = await read("CONTRIBUTING.md");
assert.match(post, /kind=["']Post["']/, "post comments must target Post");
assert.match(singlePage, /kind=["']SinglePage["']/, "page comments must target SinglePage");
assert.match(post, /post\.owner\.permalink/, "posts must link to their Halo author page");
assert.match(post, /rel=["']author["']/, "post author links must expose author semantics");
assert.match(
  post,
  /itemtype=["']https:\/\/schema\.org\/BlogPosting["']/,
  "posts need BlogPosting schema",
);
assert.match(
  post,
  /itemtype=["']https:\/\/schema\.org\/BreadcrumbList["']/,
  "posts need breadcrumb schema",
);
for (const [label, source] of [
  ["post", post],
  ["documentation post", postDocs],
]) {
  assert.match(
    source,
    /["']publisher["']\s*:\s*\{[\s\S]*?["']@type["']\s*:\s*["']Organization["'][\s\S]*?["']name["']\s*:[\s\S]*?theme\.config\.seo\.organization_name/,
    `${label} JSON-LD must embed the publisher organization name`,
  );
  assert.match(
    source,
    /["']logo["']\s*:\s*\{[\s\S]*?["']@type["']\s*:\s*["']ImageObject["'][\s\S]*?logoAbs/,
    `${label} JSON-LD must embed an absolutized publisher logo`,
  );
  assert.match(
    source,
    /property=["']article:published_time["']/,
    `${label} pages need Open Graph article published time`,
  );
  assert.match(
    source,
    /property=["']article:modified_time["']/,
    `${label} pages need Open Graph article modified time`,
  );
  assert.match(
    source,
    /property=["']article:author["']/,
    `${label} pages need Open Graph article author`,
  );
  assert.match(
    source,
    /property=["']article:section["']/,
    `${label} pages need Open Graph article section`,
  );
  assert.match(
    source,
    /property=["']article:tag["']/,
    `${label} pages need Open Graph article tag`,
  );
  assert.match(source, /["']keywords["']\s*:/, `${label} JSON-LD must declare keywords`);
  assert.match(
    source,
    /["']articleSection["']\s*:/,
    `${label} JSON-LD must declare articleSection`,
  );
  assert.match(
    source,
    /"keywords": \/\*\[\[\$\{not #lists\.isEmpty\(post\.tags\) \? #strings\.listJoin\(post\.tags\.!\[spec\.displayName\], ', '\) : ''\}\]\]\*\//,
    `${label} JSON-LD keywords must inline a tag list with \${} and listJoin`,
  );
  assert.match(
    source,
    /"articleSection": \/\*\[\[\$\{not #lists\.isEmpty\(post\.categories\) \? post\.categories\[0\]\.spec\.displayName : ''\}\]\]\*\//,
    `${label} JSON-LD articleSection must be an inlined expression`,
  );
  assert.doesNotMatch(
    source,
    /\/\*\[\[not\b/,
    `${label} must not inline a bare Thymeleaf expression; Halo 2.27 renders it as HTTP 500`,
  );
  assert.doesNotMatch(
    source,
    /#strings\.arrayJoin\(post\.tags/,
    `${label} must join tag names with listJoin because the projection is a List`,
  );
}
assert.match(
  post,
  /rackora_affiliate_relation/,
  "posts must render the configured relationship disclosure",
);
assert.match(
  mainScript,
  /function setButtonIcon\(/,
  "icon buttons must preserve their button element",
);
assert.doesNotMatch(
  mainScript,
  /toggle\.dataset\.lucide\s*=/,
  "data-lucide on a button makes Lucide replace the interactive element",
);
assert.match(home, /theme\.config\.basic\.socials/, "home profile must render configured socials");
assert.match(home, /siteStatsFinder\.getStats\(\)/, "home must render native site stats");
assert.match(home, /profile-stats/, "home must expose compact profile stats");
assert.match(
  home,
  /th:if="\$\{showHomeStats\}"[\s\S]*?siteStatsFinder\.getStats\(\)/,
  "home must query stats only when the sidebar stats block is enabled",
);
assert.match(home, /\? '标签' : 'Tags'/, "home sidebar must use the concise tag heading");
assert.doesNotMatch(home, /常用标签|Popular tags/, "home must not use the old tag heading");
assert.doesNotMatch(home, /site-stats-grid|站点统计/, "home must not keep the old stats card");
assert.match(
  home,
  /<th:block\s+th:if="\$\{showHomeTags\}"\s*>\s*<th:block th:with="homeTags = \$\{tagFinder\.listAll\(\)\}">/,
  "home must not query tags when sidebar tags are disabled",
);
assert.match(
  archives,
  /post\.categories\[0\]\.status\.permalink/,
  "archives must link each post's primary category",
);
assert.match(
  mainStyles,
  /\.timeline-entry__title\s*\{[\s\S]*?overflow-wrap:\s*break-word/,
  "archive titles must use break-word so long titles do not collapse the grid column",
);
assert.doesNotMatch(
  mainStyles,
  /\.timeline-entry__title\s*\{[^}]*overflow-wrap:\s*anywhere/,
  "overflow-wrap:anywhere shrinks archive title columns to one character",
);
assert.doesNotMatch(
  mainStyles,
  /\.timeline-entry__title\s*\{[^}]*word-break:\s*break-word/,
  "word-break:break-word behaves like anywhere for min-content and can collapse title columns",
);
assert.match(
  archives,
  /<h2 th:text="\$\{archive\.year\}">[\s\S]*?<div class="timeline-year__months">\s*<div class="timeline-month" th:each="month : \$\{archive\.months\}">/,
  "archive months must share one grid cell so later months never fall into the year column",
);
assert.match(
  mainStyles,
  /\.timeline-year__months\s*\{[^}]*min-width:\s*0/,
  "the archive month column must be allowed to shrink with long titles",
);
assert.match(
  previewScript,
  /month: 10[\s\S]*?month: 9[\s\S]*?year: 2025[\s\S]*?timeline-year__months/,
  "archive preview must exercise several months and years",
);
assert.match(
  archives,
  /rel="prev"[\s\S]*rel="next"/,
  "archive pagination needs prev/next relations",
);
assert.match(
  mainStyles,
  /\.pagination__link\[rel="prev"\]\s*\{[^}]*grid-column:\s*1/,
  "previous-page links must stay in the left pagination column",
);
assert.match(
  mainStyles,
  /\.pagination__link\[rel="next"\]\s*\{[^}]*grid-column:\s*3[^}]*justify-self:\s*end/,
  "next-page links must stay right-aligned even on the first page",
);
assert.match(
  mainStyles,
  /\.pagination__status\s*\{[^}]*grid-column:\s*2/,
  "the page counter must stay centered when one direction is missing",
);
for (const source of [post, postDocs]) {
  assert.match(
    source,
    /class="post-navigation__next"\s+th:if="\$\{cursor\.hasNext\(\)\}"/,
    "next-post links need a stable hook for right-column placement",
  );
}
assert.match(
  mainStyles,
  /\.post-navigation__next\s*\{[^}]*grid-column:\s*2[^}]*text-align:\s*right/,
  "a lone next-post link must not move into the previous-post column",
);
assert.match(
  mainStyles,
  /@media \(max-width: 720px\)[\s\S]*?\.post-navigation__next\s*\{[^}]*grid-column:\s*auto/,
  "stacked mobile post navigation must not create an implicit second column",
);
assert.match(
  mainStyles,
  /\.site-nav \.submenu::before\s*\{[^}]*top:\s*-8px/,
  "desktop submenus need a hover bridge across the gap below the parent item",
);
for (const [selector, label] of [
  ["\\.friend-grid > li > a", "friend links"],
  ["\\.ad-card a", "sponsored cards"],
]) {
  assert.match(
    mainStyles,
    new RegExp(
      `${selector}:not\\(:has\\(img\\)\\)\\s*\\{[^}]*grid-template-columns:\\s*minmax\\(0, 1fr\\) auto`,
    ),
    `${label} without an image must not squeeze text into the image column`,
  );
}
assert.match(
  mainStyles,
  /\.home-heading__brand,\s*\.eyebrow\s*\{/,
  "plugin and documentation eyebrows must share the home eyebrow style",
);
assert.match(
  mainStyles,
  /\.archive-heading h1,\s*\.author-heading h1,\s*\.page-heading h1\s*\{/,
  "plugin page headings must use the shared display heading style",
);
assert.doesNotMatch(
  mainStyles,
  /background-attachment:\s*fixed/,
  "the page backdrop must use a fixed layer instead of a fixed body background",
);
assert.match(
  mainStyles,
  /\.shell\s*\{[\s\S]*?var\(--rack-wide\)/,
  "all pages share the same shell canvas width",
);
assert.match(mainStyles, /--rack-wide:\s*1240px/, "comfortable shell width must be 1240px");
assert.match(
  mainStyles,
  /html\.content-width-narrow\s*\{[^}]*--rack-wide:\s*1040px/,
  "narrow shell width must be 1040px",
);
assert.match(
  mainStyles,
  /html\.content-width-wide\s*\{[^}]*--rack-wide:\s*1440px/,
  "wide shell width must be 1440px",
);
assert.match(
  mainStyles,
  /\.home-grid\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)\s+340px/,
  "home sidebar must use the wider 340px column",
);
assert.match(
  mainStyles,
  /\.profile-stats\s*\{[^}]*grid-auto-flow:\s*column[^}]*grid-auto-columns:\s*minmax\(0,\s*1fr\)/,
  "profile stats must keep every available metric on one row",
);
assert.doesNotMatch(
  mainStyles,
  /\.timeline\s*\{[^}]*max-width:\s*var\(--rack-content\)/,
  "archives must not shrink below the shared shell width",
);
assert.doesNotMatch(
  mainStyles,
  /\.page-heading\s*\{[^}]*max-width:\s*var\(--rack-content\)/,
  "links heading must not shrink below the shared shell width",
);
assert.doesNotMatch(
  mainStyles,
  /\.article--page[^}]*max-width:\s*var\(--rack-content\)/,
  "about/page templates must not shrink below the shared shell width",
);
assert.doesNotMatch(
  home,
  /sidebar-shortcuts/,
  "home must not duplicate footer navigation in the sidebar",
);
assert.match(mainScript, /\bGithub\b/, "social icons must be registered with Lucide");
assert.match(mainScript, /querySelectorAll<HTMLElement>\("\[data-site-launch\]"\)/);
assert.match(mainScript, /data-site-launch-compact/);

const basicForm = settings?.spec?.forms?.find((form) => form.group === "basic");
assert.equal(
  basicForm?.formSchema?.find((field) => field.name === "ui_language")?.value,
  "zh-CN",
  "theme UI must default to Simplified Chinese",
);
assert.equal(
  basicForm?.formSchema?.find((field) => field.name === "site_language")?.value,
  "zh-CN",
  "HTML and structured data language must match the Simplified Chinese default",
);
const socials = basicForm?.formSchema?.find((field) => field.name === "socials");
assert.equal(socials?.$formkit, "array", "socials must use Halo's sortable array input");
assert.equal(
  basicForm?.formSchema?.find((field) => field.name === "show_footer_menu")?.value,
  true,
);
assert.equal(
  basicForm?.formSchema?.find((field) => field.name === "footer_menu")?.$formkit,
  "menuSelect",
  "footer navigation must use Halo's menu selector",
);

const homeForm = settings?.spec?.forms?.find((form) => form.group === "home");
const postForm = settings?.spec?.forms?.find((form) => form.group === "post");
const imageMode = appearanceForm?.formSchema?.find((field) => field.name === "image_mode");
assert.equal(imageMode?.value, "none", "article covers must default to low-image mode");
assert.equal(homeForm?.formSchema?.find((field) => field.name === "show_home_tags")?.value, true);
assert.equal(homeForm?.formSchema?.find((field) => field.name === "home_tag_count")?.value, 10);
for (const fieldName of ["show_home_profile", "show_home_categories"]) {
  assert.equal(
    homeForm?.formSchema?.find((field) => field.name === fieldName)?.value,
    true,
    `${fieldName} must default to visible`,
  );
}
for (const fieldName of [
  "show_post_toc",
  "show_post_latest",
  "show_share_link",
  "show_share_bar",
  "show_related_posts",
  "show_series",
]) {
  assert.equal(
    postForm?.formSchema?.find((field) => field.name === fieldName)?.value,
    true,
    `${fieldName} must default to visible`,
  );
}
assert.equal(
  postForm?.formSchema?.find((field) => field.name === "show_post_license")?.value,
  true,
);
assert.equal(
  postForm?.formSchema?.find((field) => field.name === "show_image_lightbox")?.value,
  true,
);
const shareTargetsField = postForm?.formSchema?.find((field) => field.name === "share_targets");
assert.deepEqual(shareTargetsField?.value, [
  "twitter",
  "facebook",
  "linkedin",
  "reddit",
  "telegram",
  "whatsapp",
  "weibo",
  "email",
]);
assert.match(shareTargetsField?.help ?? "", /默认全部开启/);
assert.equal(
  appearanceForm?.formSchema?.find((field) => field.name === "content_width")?.value,
  "comfortable",
);
assert.equal(appearanceForm?.formSchema?.find((field) => field.name === "font_scale")?.value, "md");
assert.equal(
  postForm?.formSchema?.find((field) => field.name === "license_name")?.value,
  "CC BY-NC-SA 4.0",
);
assert.equal(
  postForm?.formSchema?.find((field) => field.name === "license_url")?.value,
  "https://creativecommons.org/licenses/by-nc-sa/4.0/",
);
assert.ok(annotationSource.includes("rackora_series"));
assert.match(mainStyles, /Source Serif 4|source-serif-4|--rack-font-display/);
assert.match(mainStyles, /IBM Plex Sans|ibm-plex-sans|--rack-font-sans/);
assert.match(mainStyles, /@keyframes rack-rise/);
assert.deepEqual(
  settings?.spec?.forms?.map(({ group, label }) => ({ group, label })),
  [
    { group: "basic", label: "基础" },
    { group: "appearance", label: "外观" },
    { group: "home", label: "侧边栏" },
    { group: "post", label: "文章" },
    { group: "integrations", label: "插件" },
    { group: "seo", label: "SEO" },
    { group: "analytics", label: "分析" },
    { group: "monetization", label: "广告" },
    { group: "compliance", label: "备案" },
  ],
  "theme settings groups and labels must match the Console navigation",
);
assert.ok(appearanceForm?.formSchema?.find((field) => field.name === "banner_image"));
assert.ok(appearanceForm?.formSchema?.find((field) => field.name === "home_eyebrow"));
assert.ok(appearanceForm?.formSchema?.find((field) => field.name === "home_tagline"));
assert.match(home, /home_eyebrow|homeEyebrowText/, "home heading eyebrow must be configurable");
assert.match(home, /home_tagline|homeTaglineText/, "home heading tagline must be configurable");
assert.match(
  home,
  /独立出版|Independent publishing/,
  "home must contain eyebrow fallback text for both languages",
);
assert.match(
  home,
  /清晰表达，长期可读|Written for clarity and longevity/,
  "home must contain tagline fallback text for both languages",
);
assert.match(
  home,
  /homeEyebrow != null and not #strings\.isEmpty\(homeEyebrow\)/,
  "home eyebrow must check null before isEmpty to avoid NullPointerException",
);
assert.match(
  home,
  /homeTagline != null and not #strings\.isEmpty\(homeTagline\)/,
  "home tagline must check null before isEmpty to avoid NullPointerException",
);
assert.match(
  home,
  /isZhCN = \$\{theme\.config\.basic\?\.ui_language == 'zh-CN'\}/,
  "home must use null-safe navigation for ui_language and extract to isZhCN variable",
);
assert.equal(basicForm?.formSchema?.find((field) => field.name === "show_home_stats")?.value, true);
const siteLaunchDate = basicForm?.formSchema?.find((field) => field.name === "site_launch_date");
assert.equal(
  basicForm?.formSchema?.find((field) => field.name === "show_footer_stats"),
  undefined,
  "footer stats must be removed to avoid duplicating the home sidebar",
);
assert.equal(siteLaunchDate?.$formkit, "date", "site launch date must use the native date input");
assert.equal(
  siteLaunchDate?.validation,
  undefined,
  "native date input must not duplicate validation",
);
const complianceForm = settings?.spec?.forms?.find((form) => form.group === "compliance");
assert.equal(
  complianceForm?.formSchema?.find((field) => field.name === "icp_url")?.value,
  "https://beian.miit.gov.cn/",
);
assert.ok(complianceForm?.formSchema?.find((field) => field.name === "public_security_number"));
assert.ok(complianceForm?.formSchema?.find((field) => field.name === "public_security_url"));
const seoForm = settings?.spec?.forms?.find((form) => form.group === "seo");
assert.equal(seoForm?.formSchema?.find((field) => field.name === "noindex_tags")?.value, true);
assert.equal(seoForm?.formSchema?.find((field) => field.name === "noindex_archives")?.value, true);
assert.ok(seoForm?.formSchema?.find((field) => field.name === "google_verification"));
assert.ok(seoForm?.formSchema?.find((field) => field.name === "bing_verification"));
assert.ok(seoForm?.formSchema?.find((field) => field.name === "baidu_verification"));
assert.ok(seoForm?.formSchema?.find((field) => field.name === "organization_name"));
assert.ok(seoForm?.formSchema?.find((field) => field.name === "organization_logo"));

const analyticsForm = settings?.spec?.forms?.find((form) => form.group === "analytics");
assert.equal(analyticsForm?.formSchema?.find((field) => field.name === "enabled")?.value, false);
assert.equal(
  analyticsForm?.formSchema?.find((field) => field.name === "ga4_id")?.validation,
  "matches:/^G-[A-Z0-9]+$/",
);
assert.equal(
  analyticsForm?.formSchema?.find((field) => field.name === "clarity_id")?.validation,
  "matches:/^[A-Za-z0-9]+$/",
);
assert.equal(
  analyticsForm?.formSchema?.find((field) => field.name === "baidu_analytics_id")?.validation,
  "matches:/^[a-fA-F0-9]{32}$/",
);
for (const fieldName of ["ga4_id", "clarity_id", "baidu_analytics_id"]) {
  const validation = analyticsForm?.formSchema?.find(
    (field) => field.name === fieldName,
  )?.validation;
  assert.ok(
    !validation?.includes("|"),
    `${fieldName} validation must not contain FormKit rule separators`,
  );
}

const integrationsForm = settings?.spec?.forms?.find((form) => form.group === "integrations");
const showLinksField = integrationsForm?.formSchema?.find((field) => field.name === "show_links");
assert.ok(showLinksField);
assert.doesNotMatch(
  showLinksField?.help ?? "",
  /首页/,
  "show_links help must not claim it controls a removed home entry",
);

const monetizationForm = settings?.spec?.forms?.find((form) => form.group === "monetization");
assert.equal(monetizationForm?.formSchema?.find((field) => field.name === "enabled")?.value, false);
const ads = monetizationForm?.formSchema?.find((field) => field.name === "ads");
assert.equal(ads?.$formkit, "array", "ads must use Halo's sortable array input");
assert.ok(
  ads?.children?.some((field) => field.name === "url"),
  "each ad needs a target URL",
);
assert.ok(
  ads?.children?.some((field) => field.name === "position"),
  "each ad needs a position",
);

assert.deepEqual(
  annotations.map((setting) => setting.spec.targetRef.kind),
  ["Post", "Tag", "Category", "SinglePage"],
  "content governance fields must be attached to their Halo models",
);
const postAnnotations = annotations.find((setting) => setting.spec.targetRef.kind === "Post");
assert.ok(
  postAnnotations?.spec?.formSchema?.some((field) => field.name === "rackora_index_policy"),
  "Post annotation settings must expose rackora_index_policy so editors can toggle noindex in Console",
);
const pageAnnotations = annotations.find((setting) => setting.spec.targetRef.kind === "SinglePage");
assert.ok(
  pageAnnotations?.spec?.formSchema?.some((field) => field.name === "rackora_index_policy"),
  "SinglePage annotation settings must expose rackora_index_policy so editors can toggle noindex in Console",
);
assert.ok(annotationSource.includes("rackora_primary_keyword"));
assert.ok(annotationSource.includes("rackora_index_policy"));
assert.ok(annotationSource.includes("rackora_featured_post"));

const sourceFiles = await readdir(path.join(root, "src"), { recursive: true, withFileTypes: true });
for (const entry of sourceFiles) {
  if (!entry.isFile() || !entry.name.endsWith(".html")) continue;
  const source = await read(path.relative(root, path.join(entry.parentPath, entry.name)));
  assert.doesNotMatch(source, /localhost(?::\d+)?/i, `${entry.name} contains a localhost URL`);
}

const sourceMarkup = await Promise.all(
  sourceFiles
    .filter((entry) => entry.isFile() && entry.name.endsWith(".html"))
    .map((entry) => read(path.relative(root, path.join(entry.parentPath, entry.name)))),
);
assert.doesNotMatch(
  sourceMarkup.join("\n"),
  /rack-rail/,
  "decorative color rails must stay removed",
);
assert.doesNotMatch(
  [sourceMarkup.join("\n"), settingsSource, annotationSource, themeSource].join("\n"),
  /栏目/,
  "Chinese copy must call categories 分类, matching the Halo Console",
);
assert.doesNotMatch(
  sourceMarkup.join("\n"),
  /\+ ' (?:posts|views|comments|public posts|related posts)'/,
  "English counts must switch to the singular form for 1",
);
assert.doesNotMatch(
  mainScript,
  /\$\{days\} days`/,
  "English day counts must switch to the singular",
);
assert.match(
  layout,
  /'由 Halo 驱动' : 'Powered by Halo'/,
  "the footer credit must follow the theme UI language",
);
assert.match(
  home,
  /site\.subtitle \?: \(isZhCN \? '[^']+' : 'Independent publishing with clarity and care\.'\)/,
  "the profile subtitle fallback must follow the theme UI language",
);
for (const template of [
  ...(theme?.spec?.customTemplates?.page ?? []),
  ...(theme?.spec?.customTemplates?.post ?? []),
]) {
  assert.match(
    `${template.name} ${template.description}`,
    /[一-鿿]/,
    `custom template ${template.file} must use Chinese labels in the Console`,
  );
}
// Thymeleaf 先执行 th:if / th:unless，再执行 th:with；同一元素上的判断不能引用本元素定义的变量。
for (const entry of sourceFiles) {
  if (!entry.isFile() || !entry.name.endsWith(".html")) continue;
  const relativePath = path
    .relative(root, path.join(entry.parentPath, entry.name))
    .replaceAll("\\", "/");
  const source = await read(relativePath);
  for (const tag of source.matchAll(
    /<[a-zA-Z][\w:-]*(?:\s+[^\s=>"']+(?:\s*=\s*(?:"[^"]*"|'[^']*'))?)*\s*\/?>/g,
  )) {
    const declared = [
      ...(tag[0].match(/th:with="([^"]*)"/)?.[1] ?? "").matchAll(/(?:^|,)\s*([A-Za-z_]\w*)\s*=/g),
    ].map((match) => match[1]);
    for (const [, condition] of tag[0].matchAll(/th:(?:if|unless)="([^"]*)"/g)) {
      const early = declared.filter((name) =>
        new RegExp(`(?<![\\w.])${name}(?!\\w)`).test(condition),
      );
      assert.deepEqual(
        early,
        [],
        `${relativePath}:${source.slice(0, tag.index).split("\n").length} th:if runs before th:with on the same element`,
      );
    }
  }
}
assert.doesNotMatch(
  sourceMarkup.join("\n"),
  /post\.tags[^\n]*(?:pillar|hub)|(?:pillar|hub)[^\n]*post\.tags/i,
  "the theme must not infer Pillar or Hub roles from tags",
);
assert.doesNotMatch(sourceMarkup.join("\n"), /data-code-copy|data-sponsored-label/);
assert.match(home, /position=["']home_top["']/, "home must expose a top ad slot");
assert.match(home, /position=["']home_sidebar["']/, "home must expose a sidebar ad slot");
assert.match(post, /position=["']post_before["']/, "posts must expose a pre-content ad slot");
assert.match(post, /position=["']post_after["']/, "posts must expose a post-content ad slot");
assert.match(adSlot, /theme\.config\.monetization\.ads/, "ad slots must render configured ads");
assert.match(adSlot, /sponsored nofollow noopener noreferrer/, "ads need safe link attributes");
assert.doesNotMatch(settingsSource, /\$formkit:\s*code[\s\S]*广告/i, "ads must not accept scripts");
assert.match(
  layout,
  /PluginFeed/,
  "layout must expose RSS discovery when the feed plugin is available",
);
assert.match(
  layout,
  /googletagmanager\.com\/gtag/,
  "layout must support GA4 when explicitly enabled",
);
assert.match(layout, /hm\.baidu\.com\/hm\.js/, "layout must support Baidu Analytics when enabled");
assert.match(layout, /everettlabs\.dev/, "footer must credit Everett Labs");
assert.match(
  layout,
  /menuFinder\.getByName\(theme\.config\.basic\.footer_menu\)/,
  "footer must render a selected Halo menu",
);
assert.match(layout, /footerMenu\?\.menuItems/, "missing footer menus must fall back safely");
assert.match(layout, /footer-compliance/, "footer must expose optional filing information");
assert.match(layout, /theme\.config\.compliance\?\.icp_number/);
assert.match(layout, /theme\.config\.compliance\?\.public_security_number/);
assert.match(mainStyles, /\.footer-compliance\s*\{/);
assert.match(mainStyles, /\.article-layout--single\s*\{/);
assert.match(
  mainStyles,
  /@media \(max-width: 960px\)[\s\S]*?\.home-grid\s*\{[\s\S]*?"heading"[\s\S]*?"content"[\s\S]*?"sidebar"/,
  "tablet home layout must keep posts ahead of secondary sidebar panels",
);
assert.doesNotMatch(
  mainStyles,
  /@media \(max-width: 720px\)[\s\S]*?\.home-grid\s*\{/,
  "mobile media query must not re-declare .home-grid and override .home-grid--single from max-width: 960px",
);
assert.doesNotMatch(
  layout,
  /footer-stats|show_footer_stats|siteStatsFinder\.getStats\(\)/,
  "footer must not repeat site stats",
);
assert.match(layout, /item\.children/, "primary navigation must support nested menus");
for (const [label, source] of [
  ["post", post],
  ["documentation post", postDocs],
  ["single page", singlePage],
  ["about page", aboutPage],
]) {
  assert.match(
    source,
    /data-image-lightbox=\$\{/,
    `${label} must bind lightbox to the theme setting`,
  );
  assert.doesNotMatch(
    source,
    /data-image-lightbox=["']true["']/,
    `${label} must not hardcode lightbox enabled when the setting can turn it off`,
  );
}
assert.match(postScript, /function initMobileToc\(/, "posts need a mobile table of contents");
assert.match(postScript, /function initLightbox\(/, "posts need a lightweight image lightbox");
assert.match(
  postScript,
  /image-lightbox__caption/,
  "lightbox must render figure or alt captions when available",
);
assert.match(
  postScript,
  /window\.clearTimeout\(codeCopyTimers\.get\(button\)\)/,
  "code copy feedback must clear pending timers on rapid clicks",
);
assert.match(
  mainScript,
  /function initSearchShortcut\(/,
  "search toggle must support the Ctrl+K / Cmd+K shortcut",
);
assert.match(
  mainStyles,
  /html:has\(body\.nav-open\),\s*html:has\(body\.toc-open\),[\s\S]*?body\.nav-open,\s*body\.toc-open\s*\{[^}]*overflow:\s*hidden/,
  "mobile nav and TOC drawers must lock viewport scroll on html as well as body",
);
assert.match(
  mainStyles,
  /\.article-layout:not\(:has\(\.article-sidebar__section:not\(\[hidden\]\)\)\)/,
  "article and documentation layouts must collapse to a single column when the sidebar has no visible sections",
);
for (const [label, source] of [
  ["single page", singlePage],
  ["about page", aboutPage],
]) {
  assert.match(
    source,
    /noindex,follow[\s\S]*?rackora_index_policy/,
    `${label} must honor rackora_index_policy noindex`,
  );
  assert.match(
    source,
    /"isPartOf":\s*\{[\s\S]*?"url":\s*\/\*\[\[\$\{siteBase \+ '\/'\}\]\]\*\//,
    `${label} JSON-LD isPartOf.url must use normalized siteBase`,
  );
}
assert.match(
  postDocs,
  /rackora_affiliate_relation/,
  "documentation posts must render configured relationship disclosures",
);
assert.match(
  postDocs,
  /rackora_verified_at/,
  "documentation posts must render verification dates when present",
);
assert.match(
  mainScript,
  /function syncThemeColorMeta\(/,
  "theme-color meta must stay synchronized when switching color schemes",
);
assert.match(
  mainScript,
  /function parseCalendarDateUtc\(/,
  "site uptime must parse calendar dates in UTC so cross-timezone visitors never lose day 1",
);
assert.match(
  mainScript,
  /list\.replaceChildren\(\.\.\.sorted\)/,
  "popular tags sorting should replace children in one DOM operation",
);
assert.match(
  postScript,
  /function estimateReadingMinutes\(/,
  "reading time should estimate mixed CJK and non-CJK content accurately",
);
assert.match(postScript, /pre\.tabIndex = 0/, "scrollable code blocks must be keyboard focusable");
assert.match(
  mainStyles,
  /@media print\s*\{[\s\S]*?\.mobile-toc-panel[\s\S]*?\.heading-anchor/,
  "print styles must hide interactive anchors and overlays",
);
assert.match(
  post,
  /post\.spec\.publishTime == null or post\.status\.lastModifyTime\.isAfter\(post\.spec\.publishTime\)/,
  "post modified date check must guard against null publishTime",
);
assert.match(
  postDocs,
  /post\.spec\.publishTime == null or post\.status\.lastModifyTime\.isAfter\(post\.spec\.publishTime\)/,
  "documentation post modified date check must guard against null publishTime",
);
assert.match(
  postScript,
  /function parseSeriesOrder\(/,
  "series order parsing must safely handle non-numeric values without NaN",
);
assert.match(
  postScript,
  /ordered\.replaceChildren\(\.\.\.sorted\.slice\(start, start \+ limit\)\)/,
  "series list truncation must keep the current post in view and replace children once",
);
assert.match(
  postScript,
  /initReadingMetrics\(content\);\s*initTableOfContents\(content\);/,
  "reading time must be measured before TOC anchors and code toolbars are injected",
);
assert.match(
  postScript,
  /img\.tabIndex = 0;[\s\S]*?img\.setAttribute\("role", "button"\)/,
  "zoomable article images must be keyboard accessible",
);
assert.match(
  layout,
  /const themeColor = scheme === "dark" \? "#111312" : "#f4f6f4"[\s\S]*?syncThemeColor\(savedScheme\)/,
  "inline scheme bootstrap must synchronize theme-color before main.js loads",
);
assert.match(
  mainStyles,
  /--rack-accent-contrast:\s*#ffffff[\s\S]*?:root\[data-color-scheme="dark"\][\s\S]*?--rack-accent-contrast:\s*#0a100e[\s\S]*?@media \(prefers-color-scheme: dark\)[\s\S]*?--rack-accent-contrast:\s*#0a100e/,
  "accent contrast token must stay light-on-dark in light mode and dark-on-light in dark mode",
);
assert.match(
  mainStyles,
  /\.button--primary:hover\s*\{[^}]*color:\s*var\(--rack-accent-contrast\)/,
  "primary button hover must preserve contrast color instead of inheriting green a:hover text",
);
assert.match(
  mainStyles,
  /\.skip-link:hover,[\s\S]*?color:\s*var\(--rack-accent-contrast\)/,
  "skip-link hover must preserve contrast color",
);
assert.match(
  mainStyles,
  /html:has\(dialog\.image-lightbox\[open\]\),\s*body:has\(dialog\.image-lightbox\[open\]\)\s*\{[^}]*overflow:\s*hidden/,
  "open image lightbox must lock viewport scroll on html as well as body",
);
assert.match(
  postScript,
  /dialog\.addEventListener\("close",\s*\(\)\s*=>\s*\{\s*lastTrigger\?\.focus\(\)/,
  "closing image lightbox must restore focus to the trigger image",
);
assert.match(
  postScript,
  /if \(items\.length < 2\)/,
  "series lists with fewer than two posts must be removed instead of showing only the current post",
);
assert.match(
  mainStyles,
  /\.series-posts:not\(:has\(li \+ li\)\)/,
  "CSS must hide series containers that do not have at least two items",
);
assert.match(themeSource, /customTemplates:/, "theme must declare custom templates");
assert.match(themeSource, /page_about\.html/, "theme must provide an About page template");
assert.match(themeSource, /post_docs\.html/, "theme must provide a Documentation post template");
assert.match(home, /site_launch_date/, "home sidebar stats must keep launch date compatibility");
assert.match(home, /data-site-launch-compact/, "home sidebar must support optional site uptime");
assert.match(layout, /site\.favicon/, "the bundled mark must be available as a favicon fallback");

const linksPage = await read("src/links.html");
assert.match(
  linksPage,
  /th:each="link : \$\{links\}"/,
  "links page must use PluginLinks variables",
);
assert.match(linksPage, /rel="friend noopener noreferrer"/, "friend links need safe attributes");
assert.match(post, /postFinder\.list\(/, "post sidebar must provide an article list");
assert.match(post, /commentFinder\.list\(/, "post sidebar must support recent comments");
assert.match(
  post,
  /showPostComments = \$\{haloCommentEnabled and \(post\.stats\?\.comment != null and post\.stats\.comment > 0\)/,
  "sidebar recent comments must require the comment plugin and existing public comments",
);
assert.match(
  post,
  /th:if="\$\{showPostComments\}"[\s\S]*?commentFinder\.list\([\s\S]*?th:if="\$\{not #lists\.isEmpty\(sidebarComments\?\.items\)\}"/,
  "sidebar recent comments must hide when the comment list is empty",
);
assert.match(
  mainStyles,
  /--halo-cw-primary-1-color:\s*var\(--rack-accent\)/,
  "comment widget primary color must follow Rackora accent",
);
assert.match(
  mainStyles,
  /--halo-cw-primary-contrast-color:/,
  "comment widget must set primary contrast for submit buttons",
);
assert.match(
  mainStyles,
  /--halo-cw-content-img-max-width:/,
  "comment widget must limit embedded image width",
);
assert.match(
  mainStyles,
  /:root\[data-color-scheme="dark"\][\s\S]*?--halo-cw-primary-1-color:/,
  "comment widget colors must adapt in dark mode",
);
assert.match(
  post,
  /<script\s+type=["']application\/ld\+json["'][^>]*>[\s\S]*?["']@type["']:\s*["']BlogPosting["'][\s\S]*?post\.spec\.title[\s\S]*?<\/script>/,
  "post pages need dynamic BlogPosting JSON-LD",
);
assert.match(
  singlePage,
  /<script\s+type=["']application\/ld\+json["'][^>]*>[\s\S]*?["']@type["']:\s*["']WebPage["'][\s\S]*?singlePage\.spec\.title[\s\S]*?<\/script>/,
  "single pages need WebPage JSON-LD without depending on SEO plugins",
);
assert.match(
  home,
  /["']@type["']:\s*["']Organization["'][\s\S]*?["']logo["']\s*:\s*\{[\s\S]*?["']@type["']:\s*["']ImageObject["']/,
  "home Organization JSON-LD must use ImageObject for logo",
);
assert.doesNotMatch(
  home,
  /["']@type["']:\s*["']SearchAction["']|\/search\?keyword=/,
  "home WebSite JSON-LD must not emit a SearchAction targeting a non-existent /search route",
);
assert.match(
  layout,
  /rel=["']preconnect["']/,
  "layout must preconnect analytics origins when enabled",
);
assert.match(
  postScript,
  /function initRelatedPosts\(/,
  "posts need client-side cleanup for empty related posts",
);
assert.match(
  post,
  /lastModifyTime\.isAfter\(post\.spec\.publishTime\)/,
  "BlogPosting dateModified must not precede datePublished",
);
assert.match(post, /show_post_toc != null \? theme\.config\.post\.show_post_toc/);
assert.match(post, /show_post_latest != null \? theme\.config\.post\.show_post_latest/);
assert.match(post, /article-layout--single/, "an empty post sidebar must collapse to one column");
assert.match(home, /show_home_profile != null \? theme\.config\.home\.show_home_profile/);
assert.match(
  home,
  /show_home_sidebar != null \? theme\.config\.home\.show_home_sidebar/,
  "missing upgraded config must keep the home sidebar visible",
);
assert.match(
  post,
  /theme\.config\.content\?\.show_post_comments == true/,
  "missing upgraded config must keep recent comments disabled safely",
);
assert.match(
  home,
  /showHomeCategories[\s\S]*?homeCategories = \$\{categoryFinder\.listAsTree\(\)\}/,
  "home categories must only be queried as a tree when their panel is enabled",
);
assert.match(
  home,
  /isZhCNSidebar \? '分类' : 'Categories'/,
  "home category panel must use the concise Chinese label",
);
assert.match(home, /class=["']home-heading["']/, "home must keep the brand hero section");
assert.match(home, /id=["']home-title["']/, "home hero must expose the site title as H1");
assert.match(home, /profile-panel__mark/, "home sidebar must keep the site logo");
assert.match(home, /profile-panel__copy/, "home sidebar must keep the site title and subtitle");
assert.match(
  home,
  /squareLogo = \$\{theme\.config\.appearance\?\.square_logo\}[\s\S]*?wideLogo = \$\{theme\.config\.appearance\?\.wide_logo\}[\s\S]*?profileLogo = \$\{useWideLogo \? wideLogo[\s\S]*?profile-panel--wide-logo[\s\S]*?th:unless="\$\{useWideLogo\}"/,
  "home profile must use the selected logo presentation",
);
assert.match(
  mainStyles,
  /\.brand--wide \.brand-mark\s*\{[^}]*width:\s*108px[^}]*height:\s*36px[^}]*object-fit:\s*contain/,
  "header wide logos must keep a stable 3:1 box",
);
assert.match(
  mainStyles,
  /\.profile-panel--wide-logo \.profile-panel__mark\s*\{[^}]*width:\s*192px[^}]*height:\s*64px[^}]*object-fit:\s*contain/,
  "profile wide logos must keep a stable 3:1 box",
);
assert.match(
  mainStyles,
  /\.about-heading--wide-logo \.about-heading__mark\s*\{[^}]*width:\s*192px[^}]*height:\s*64px[^}]*object-fit:\s*contain/,
  "about wide logos must keep a stable 3:1 box",
);
assert.match(home, /profile-stats/, "home stats belong in the compact sidebar profile");
assert.match(home, /siteStatsFinder\.getStats\(\)/, "home sidebar must use native Halo stats");
assert.match(previewScript, /<dd>12,840<\/dd>/, "home preview must exercise long stat values");
assert.match(previewScript, /logo-wide\.html/, "preview must exercise the 3:1 logo mode");
assert.match(
  previewScript,
  /layout-contract\.html[\s\S]*Layout contract - Rackora/,
  "local preview must exercise a contract-aware plugin page",
);
assert.match(home, /tagFinder\.listAll\(\)/, "home must query tags through Halo Tag Finder");
assert.match(home, /data-popular-tags/, "home must expose sortable popular tags");
assert.match(mainScript, /function initPopularTags\(/, "home tags must be sorted by post count");
assert.match(
  mainScript,
  /function initActiveNavigation\(/,
  "primary navigation must mark the current page",
);
assert.match(
  mainScript,
  /rawHref !== "" && !rawHref\.startsWith\("#"\) && url\.origin === window\.location\.origin/,
  "placeholder (#) and external menu links must never be marked as the current page",
);
assert.match(
  mainScript,
  /createIcons\(\{ icons \}\);[\s\S]*?removeAttribute\("data-lucide"\)/,
  "rendered icons must drop their marker so later renders do not rebuild every SVG",
);
assert.match(
  mainScript,
  /matchMedia\("\(prefers-color-scheme: dark\)"\)\.addEventListener\("change", update\)/,
  "the color toggle must follow system scheme changes in auto mode",
);
assert.match(
  postScript,
  /progress\.style\.transform = `scaleX\(\$\{ratio\}\)`/,
  "reading progress must animate with transform instead of layout-triggering width",
);
assert.match(
  postScript,
  /window\.requestAnimationFrame\(update\)/,
  "reading progress updates must be animation-frame throttled",
);
assert.match(previewScript, /links\.html/, "preview must exercise the links page");
assert.match(
  previewScript,
  /friend-grid[\s\S]*?<li><a href="#" rel="friend noopener noreferrer"><span>/,
  "links preview must include a friend link without a logo",
);
assert.match(
  previewScript,
  /class="ad-card"><a [^>]*><span class="ad-card__body">/,
  "article preview must include a sponsored card without an image",
);
assert.match(shareBar, /data-share-link/, "posts must expose a copy-link control");
assert.match(shareBar, /data-share-bar|data-share=/, "posts must expose social share controls");
assert.match(shareBar, /share-bar__x-mark[^>]*>X</, "X sharing must use current branding");
assert.doesNotMatch(shareBar, /data-lucide=["']twitter["']/, "do not show the legacy bird icon");
assert.doesNotMatch(
  shareBar,
  /href=["']#["']/,
  "share destinations must be rendered on the server",
);
assert.match(
  shareBar,
  /#uris\.escapeQueryParam/,
  "share URLs must be query-encoded without JavaScript",
);
assert.match(
  shareBar,
  /x\.com\/intent\/tweet/,
  "X share links must include a real endpoint before JavaScript runs",
);
for (const target of [
  "x",
  "facebook",
  "linkedin",
  "reddit",
  "telegram",
  "whatsapp",
  "weibo",
  "email",
]) {
  assert.match(
    shareBar,
    new RegExp(`data-share=["']${target}["']`),
    `missing ${target} share control`,
  );
  assert.match(postScript, new RegExp(`\\b${target}:`), `missing ${target} share URL`);
}
assert.match(previewScript, /data-share=["']x["']/, "article preview must exercise the share bar");
assert.match(
  previewScript,
  /x\.com\/intent\/tweet/,
  "article preview share links must have real destinations",
);
assert.match(previewScript, /about-heading/, "preview must exercise the About logo heading");
assert.match(
  mainStyles,
  /\.article-layout\s*\{[\s\S]*?grid-template-columns:\s*minmax\(0, 1fr\) 280px/,
  "desktop articles must reserve a readable 280px navigation column",
);
const articleSidebarRule = mainStyles.match(/^\.article-sidebar\s*\{([^}]*)\}/m)?.[1] ?? "";
assert.match(
  articleSidebarRule,
  /max-height:[\s\S]*?overflow-y:\s*auto/,
  "the sticky article sidebar must remain scrollable within the viewport",
);
assert.match(
  mainStyles,
  /\.article-sidebar__section\s*\{[\s\S]*?min-width:\s*0/,
  "article sidebar sections must remain flat and width-safe",
);
assert.doesNotMatch(
  mainStyles,
  /\.article-sidebar__section\s*\{[^}]*?(?:background|box-shadow|border-radius):/,
  "article sidebar sections must not regress into decorated cards",
);
assert.match(
  mainStyles,
  /\.article-sidebar nav\s*\{[\s\S]*?border-left:\s*1px solid var\(--rack-line-strong\)/,
  "article table of contents must expose a visible navigation rail",
);
assert.match(
  mainStyles,
  /\.article-sidebar \[data-toc\] a:hover,[\s\S]*?a\.is-active,[\s\S]*?aria-current=["']location["'][\s\S]*?background:\s*var\(--rack-accent-soft\)[\s\S]*?border-left-color:\s*var\(--rack-accent\)/,
  "the current table-of-contents item must retain the hover accent treatment",
);
assert.match(
  mainStyles,
  /\.article-sidebar__posts a\s*\{[^}]*font-size:\s*0\.8rem/,
  "latest-post links must use the same font size as table-of-contents links",
);
for (const source of [post, postDocs]) {
  assert.match(source, /article-sidebar__heading/, "sidebar sections need structured headings");
  assert.doesNotMatch(source, /article-sidebar__heading-icon/, "sidebar headings must stay simple");
}
assert.match(
  postScript,
  /function initTableOfContents\([\s\S]*?getBoundingClientRect\(\)\.top/,
  "table-of-contents state must follow the article's actual scroll position",
);
assert.match(
  postScript,
  /window\.addEventListener\("scroll", scheduleActiveHeading, \{ passive: true \}\)/,
  "scroll spy must update while the article scrolls",
);
assert.match(
  postScript,
  /window\.requestAnimationFrame\(updateActiveHeading\)/,
  "scroll spy updates must be animation-frame throttled",
);
assert.doesNotMatch(
  postScript,
  /new IntersectionObserver/,
  "scroll spy must not depend on a narrow intersection band",
);
assert.match(
  postScript,
  /\[data-toc\] a, \[data-mobile-toc\] nav a/,
  "scroll spy must synchronize desktop and mobile table-of-contents links",
);
assert.match(
  postScript,
  /link\.getAttribute\("href"\) === `#\$\{targetId\}`/,
  "scroll spy must compare raw fragment attributes so Unicode heading IDs stay active",
);
assert.doesNotMatch(
  postScript,
  /link\.hash === `#\$\{targetId\}`/,
  "scroll spy must not compare encoded URL hashes with raw Unicode heading IDs",
);
assert.match(
  postScript,
  /window\.innerHeight \* 0\.48, 520/,
  "scroll spy must switch when a heading enters the main reading area",
);
assert.match(
  postScript,
  /section\.closest<HTMLElement>\("\.article-sidebar"\)[\s\S]*?sidebar\.after\(toggle\)/,
  "mobile table of contents must mount outside the hidden desktop sidebar",
);
assert.match(
  postScript,
  /aria-current["'], ["']location/,
  "active TOC links need location semantics",
);
assert.match(
  previewScript,
  /Operational maintenance[\s\S]*?Release checks[\s\S]*?Closing notes/,
  "article preview must contain enough sections to exercise scroll spy",
);
assert.match(
  previewScript,
  /第五步：读懂端口、流量和限速条件/,
  "article preview must exercise Unicode heading IDs",
);
assert.match(
  previewScript,
  /legacy-upgrade\.html[\s\S]*?main-zTR4KUqa\.css[\s\S]*?main-yc4NlTUX\.js[\s\S]*?post-Br0gHPGa\.js/,
  "the preview must exercise a stale pre-stable-assets article template",
);
assert.doesNotMatch(
  previewScript,
  /article-sidebar__heading-icon/,
  "preview sidebar must stay flat",
);
assert.doesNotMatch(
  mainStyles,
  /counter\(sidebar-post/,
  "latest posts must not show decorative counters",
);
assert.doesNotMatch(mainScript, /\bClock3\b/, "unused sidebar decoration icons must be removed");
for (const requiredStep of [
  "pnpm check",
  "pnpm build",
  "Release theme",
  "SHA-256",
  "origin/main",
]) {
  if (agentInstructions !== null) {
    assert.ok(
      agentInstructions.includes(requiredStep),
      `AGENTS.md is missing release step: ${requiredStep}`,
    );
  }
  assert.ok(
    contributing.includes(requiredStep),
    `CONTRIBUTING.md is missing release step: ${requiredStep}`,
  );
}
assert.match(post, /share-bar\.html/, "posts must include the share bar partial");
assert.match(post, /related-posts/, "posts must expose related articles by category");
assert.match(post, /series-posts|rackora_series/, "posts must support series grouping");
assert.match(
  post,
  /postFinder\.listAll\(\)/,
  "series discovery must scan all published posts, not only the earliest page",
);
assert.match(
  await read("src/author.html"),
  /author\.status\.permalink/,
  "author SEO must use the Halo permalink, not a reconstructed /authors/ path",
);
assert.match(
  await read("src/author.html"),
  /pagination-head\.html/,
  "author list pages must advertise previous and next relations",
);
assert.match(
  home,
  /pagination-head\.html/,
  "home list pages must advertise previous and next relations",
);
assert.match(
  home,
  /posts\.page > 1 \? '\/page\/' \+ posts\.page/,
  "home canonical must include the Halo page path after page 1",
);
assert.match(
  await read("src/category.html"),
  /category\.status\.permalink[\s\S]*?\/page\/' \+ posts\.page/,
  "category canonical must keep the Halo permalink and append /page/N",
);
assert.match(
  await read("src/partials/pagination.html"),
  /rel=["']prev["'][\s\S]*rel=["']next["']/,
  "pagination links must expose prev/next relations",
);
assert.match(
  aboutPage,
  /squareLogo = \$\{theme\.config\.appearance\?\.square_logo\}[\s\S]*?brandLogo = \$\{useWideLogo \? wideLogo/,
  "the About template must use the same logo fallback as the header",
);
assert.doesNotMatch(
  `${singlePage}\n${aboutPage}`,
  /site\.url \+ '#organization'/,
  "Organization @id must not concatenate a possibly slash-terminated site.url",
);
assert.match(
  singlePage,
  /siteUrl = \$\{site\.url \?: ''\},siteBase = \$\{#strings\.endsWith\(siteUrl, '\/'\)[\s\S]*?#organization/,
  "single pages must normalize Organization @id with null-safe siteBase",
);
assert.match(
  post,
  /articleSiteBase = \$\{#strings\.endsWith\(articleSiteUrl, '\/'\)[\s\S]*?itemid=\$\{articleSiteBase \+ '#organization'\}/,
  "BlogPosting microdata publisher id must reuse the null-safe normalized articleSiteBase",
);
assert.match(
  await read("src/category.html"),
  /pagination-head\.html/,
  "category list pages must advertise previous and next relations",
);
assert.match(
  await read("src/tag.html"),
  /pagination-head\.html/,
  "tag list pages must advertise previous and next relations",
);
assert.match(
  archives,
  /pagination-head\.html/,
  "archive list pages must advertise previous and next relations",
);
assert.match(post, /\bimageAbs\b/, "BlogPosting JSON-LD must compute an absolutized image URL");
assert.ok(
  post.includes('"image": /*[[${imageAbs}]]*/'),
  "BlogPosting JSON-LD image must use the absolutized URL",
);
assert.match(home, /\blogoAbs\b/, "Organization JSON-LD must compute an absolutized logo URL");
assert.ok(
  home.includes('"url": /*[[${logoAbs}]]*/'),
  "Organization JSON-LD logo must use the absolutized URL",
);
assert.match(postScript, /function initShareBar\(/, "share targets must be wired in post script");
assert.match(postScript, /function initSeriesList\(/, "series lists must be sorted client-side");
assert.match(
  await read("src/category.html"),
  /archive-breadcrumbs/,
  "category pages need breadcrumbs",
);
assert.match(await read("src/tag.html"), /archive-breadcrumbs/, "tag pages need breadcrumbs");
assert.match(
  post,
  /class=["']article-license["']/,
  "posts must render the author and license notice",
);
assert.match(postScript, /function uiText\(/, "dynamic post controls must follow the UI language");
assert.doesNotMatch(
  tags,
  /\|#\$\{tag\.spec\.displayName\}\|/,
  "tag index must not prefix labels with #",
);
assert.doesNotMatch(
  tagPage,
  /\|#\$\{tag\.spec\.displayName\}\|/,
  "tag pages must not prefix labels with #",
);
assert.doesNotMatch(
  post,
  /\|#\$\{tag\.spec\.displayName\}\|/,
  "post tags must not prefix labels with #",
);

function contrastRatio(foreground, background) {
  const luminance = (hex) => {
    const [red, green, blue] = hex.match(/[0-9a-f]{2}/gi).map((part) => {
      const channel = Number.parseInt(part, 16) / 255;
      return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}
const colorBlocks = {
  light: mainStyles.match(/:root\s*\{([^}]*)\}/)?.[1] ?? "",
  dark: mainStyles.match(/:root\[data-color-scheme="dark"\]\s*\{([^}]*)\}/)?.[1] ?? "",
};
const colorToken = (block, name) => {
  const value = block.match(new RegExp(`--rack-${name}:\\s*#([0-9a-f]{6})\\b`, "i"))?.[1];
  assert.ok(value, `--rack-${name} must be a six-digit hex color for contrast checks`);
  return value;
};
for (const [scheme, block] of Object.entries(colorBlocks)) {
  for (const [text, background] of [
    ["muted", "paper"],
    ["muted", "surface"],
    ["ink-soft", "paper"],
    ["signal", "paper"],
    ["amber", "amber-soft"],
  ]) {
    const ratio = contrastRatio(colorToken(block, text), colorToken(block, background));
    assert.ok(
      ratio >= 4.5,
      `${scheme} --rack-${text} on --rack-${background} must meet WCAG AA (${ratio.toFixed(2)})`,
    );
  }
}
const codeCommentColor = mainStyles.match(
  /\.hljs-comment,\s*\.hljs-quote\s*\{[^}]*color:\s*#([0-9a-f]{6})/i,
)?.[1];
assert.ok(
  codeCommentColor && contrastRatio(codeCommentColor, colorToken(colorBlocks.light, "code")) >= 4.5,
  "code comments must meet WCAG AA on the code background",
);

const errorFallback = await read("src/error/error.html");
assert.match(
  errorFallback,
  /<include\s+src=["']layout\.html["']>/,
  "error fallback must use the layout",
);
assert.equal(errorFallback.match(/<h1\b/gi)?.length ?? 0, 1, "error fallback needs exactly one H1");
assert.match(
  errorFallback,
  /name="robots" content="noindex,follow"/,
  "error pages must not be indexed",
);
assert.match(
  errorFallback,
  /showDetail = \$\{isClientError and not #strings\.isEmpty\(error\?\.detail\)\}[\s\S]*?th:if="\$\{showDetail\}" th:text="\$\{error\.detail\}"/,
  "only 4xx details may reach visitors; 5xx details can expose server internals",
);
assert.doesNotMatch(
  sourceMarkup.join("\n") + postScript + mainScript,
  /TODO\(你来实现\)/,
  "contribution placeholders must be resolved before release",
);
assert.match(
  postScript,
  /function showShareLinkFeedback\([\s\S]*?window\.clearTimeout\(shareFeedbackTimers\.get\(button\)\)[\s\S]*?setShareLinkIcon\(button, copied \? "check" : "x"\)/,
  "copy-link feedback must reset pending timers and swap to a success or failure icon",
);
assert.match(
  postScript,
  /status\.setAttribute\("role", "status"\)/,
  "copy-link results must be announced through a status live region",
);
assert.match(
  packageNormalizer,
  /name: "THIRD_PARTY_LICENSES\.txt"/,
  "release packages must ship bundled font, icon, and highlighter license texts",
);
for (const dependency of Object.keys(packageManifest.dependencies ?? {})) {
  assert.ok(
    packageNormalizer.includes(`"${dependency}"`),
    `${dependency} is redistributed and must be listed in THIRD_PARTY_LICENSES.txt`,
  );
}
const releaseWorkflow = await read(".github/workflows/release.yml");
assert.match(
  releaseWorkflow,
  /id: appstore[\s\S]*?HALO_PAT: \$\{\{ secrets\.HALO_PAT \}\}[\s\S]*?if: steps\.appstore\.outputs\.enabled == 'true'\s+uses: halo-sigs\/reusable-workflows\/app-store-release-action@[0-9a-f]{40} # v5/,
  "App Store sync must stay opt-in until the app ID and token are configured",
);
assert.match(
  releaseWorkflow,
  /release-id: \$\{\{ steps\.release\.outputs\.id \}\}/,
  "App Store sync must reference the GitHub release created in the same run",
);
assert.match(
  releaseWorkflow,
  /uses: actions\/checkout@\S+\s+with:\s+(?:#[^\n]*\s+)*persist-credentials: false/,
  "the release job must not leave its write token in .git/config for dependency scripts",
);
for (const step of releaseWorkflow.split(/\n\s*- name: /).slice(1)) {
  const action = step.match(/uses:\s*([^@\s]+)@(\S+)/);
  if (!action || action[1].startsWith("actions/") || !/secrets\./.test(step)) continue;
  assert.match(
    action[2],
    /^[0-9a-f]{40}$/,
    `${action[1]} receives secrets and must be pinned to a reviewed commit SHA`,
  );
}
for (const workflowName of await readdir(path.join(root, ".github", "workflows"))) {
  const workflow = await read(`.github/workflows/${workflowName}`);
  assert.doesNotMatch(
    workflow,
    /app-id:\s*app-foo|theme-cd\.yaml/,
    `${workflowName} must not keep template placeholders or re-upload release assets`,
  );
}

await read("public/assets/images/rackora-mark.svg");
const builtThemeMark = await read("templates/assets/images/rackora-mark.svg");
assert.match(builtThemeMark, /<svg\b/, "the built theme must contain the default mark asset");
const builtIndex = await read("templates/index.html");
const builtPost = await read("templates/post.html");
const builtLayout = await read("templates/layout.html");
const assetVersion = packageManifest.version.replaceAll(".", "\\.");
assert.match(
  builtLayout,
  /th:fragment=["']html \(head, content\)["']/,
  "the built theme must satisfy Halo's page layout contract",
);
assert.match(builtLayout, /th:replace=["']\$\{head\}["']/);
assert.match(builtLayout, /th:replace=["']\$\{content\}["']/);
assert.match(builtLayout, /class=["'][^"']*site-header/);
assert.match(builtLayout, /class=["'][^"']*site-footer/);
assert.match(
  builtIndex,
  new RegExp(`/assets/main\\.js\\?v=${assetVersion}`),
  "built pages must version the stable main script",
);
assert.match(
  builtIndex,
  new RegExp(`/assets/main\\.css\\?v=${assetVersion}`),
  "built pages must version the stable stylesheet",
);
assert.match(
  builtPost,
  new RegExp(`/assets/post\\.js\\?v=${assetVersion}`),
  "built article pages must version the stable post script",
);
for (const source of [builtIndex, builtPost]) {
  assert.doesNotMatch(
    source,
    /\/assets\/(?:main|post)-[^/"']+\.(?:css|js)/,
    "built templates must not depend on disposable hashed theme entry assets",
  );
}
await Promise.all([
  read("templates/assets/main.css"),
  read("templates/assets/main.js"),
  read("templates/assets/post.js"),
]);
const legacyAssetAliases = [
  ["main-C94QBGj4.css", "main.css"],
  ["main-jGzUTz-A.js", "main.js"],
  ["post-Df6TdZI-.js", "post.js"],
  ["main-Wmud_qCD.css", "main.css"],
  ["main-BlOEJXrT.js", "main.js"],
  ["post-BjpWceAN.js", "post.js"],
  ["main-zTR4KUqa.css", "main.css"],
  ["main-yc4NlTUX.js", "main.js"],
  ["post-Br0gHPGa.js", "post.js"],
  ["main-BC4DLRCu.css", "main.css"],
  ["main-BBWn-Rvk.js", "main.js"],
];
const builtAssets = (
  await readdir(path.join(root, "templates", "assets"), {
    withFileTypes: true,
  })
)
  .filter((entry) => entry.isFile())
  .map((entry) => entry.name);
assert.deepEqual(
  builtAssets.filter((name) => name.endsWith(".woff")),
  [],
  "modern release packages must not duplicate WOFF2 fonts with legacy WOFF files",
);
assert.equal(
  builtAssets.filter((name) => name.endsWith(".woff2")).length,
  7,
  "the theme must include the seven configured WOFF2 font subsets",
);
const allowedLegacyNames = new Set(legacyAssetAliases.map(([legacyName]) => legacyName));
assert.deepEqual(
  builtAssets.filter(
    (name) => /^(?:main|post)-[^/]+\.(?:css|js)$/.test(name) && !allowedLegacyNames.has(name),
  ),
  [],
  "disposable hashed entry assets must be removed after stable files are emitted",
);
for (const [legacyName, canonicalName] of legacyAssetAliases) {
  const expectedAlias = legacyName.endsWith(".css")
    ? `@import url("./${canonicalName}?v=${packageManifest.version}");\n`
    : `import "./${canonicalName}?v=${packageManifest.version}";\n`;
  assert.equal(
    await read(`templates/assets/${legacyName}`),
    expectedAlias,
    `${legacyName} must forward upgraded pages to ${canonicalName}`,
  );
}
assert.match(
  layout,
  /configuredScheme = document\.documentElement\.dataset\.colorScheme;[\s\S]*?syncThemeColor\(configuredScheme\)/,
  "first-paint theme script must sync theme-color when a fixed light/dark scheme is configured",
);
assert.match(
  await read("src/partials/seo-head.html"),
  /#strings\.startsWith\(canonicalPath, 'https:\/\/'\) or #strings\.startsWith\(canonicalPath, 'http:\/\/'\)/,
  "seo-head canonical URL must guard against already-absolute permalinks",
);
assert.match(
  post,
  /th:with="modifiedTime = \$\{\(post\.spec\.publishTime == null or post\.status\.lastModifyTime\.isAfter\(post\.spec\.publishTime\)\) \? post\.status\.lastModifyTime : post\.spec\.publishTime\}"/,
  "post page dateModified must match JSON-LD modifiedTime calculation",
);
assert.match(
  post,
  /licensePath = \$\{post\.status\.permalink \?: '\/'\},licensePermalink = \$\{\(#strings\.startsWith\(licensePath, 'https:\/\/'\) or #strings\.startsWith\(licensePath, 'http:\/\/'\)\) \? licensePath : siteBase \+/,
  "post license block must display a null-safe absolute permalink URL",
);
assert.match(
  postScript,
  /panel\.setAttribute\("role", "dialog"\);[\s\S]*?panel\.setAttribute\("aria-modal", "true"\);/,
  "mobile TOC drawer must expose dialog semantics",
);
assert.match(
  postScript,
  /data-lightbox-prev[\s\S]*?data-lightbox-next[\s\S]*?ArrowLeft[\s\S]*?ArrowRight/,
  "multi-image lightbox must support button and arrow-key navigation",
);
assert.match(
  mainStyles,
  /\.image-lightbox__nav[\s\S]*?\.image-lightbox__counter|image-lightbox__counter[\s\S]*?\.image-lightbox__nav/,
  "lightbox gallery navigation and counter styles must be present",
);
assert.match(
  mainStyles,
  /@media print\s*\{[\s\S]*?\.article-content pre\s*\{[\s\S]*?background:\s*#fff !important;/,
  "print styles must switch code blocks to light background with dark text",
);
assert.match(
  await read("src/partials/pagination-head.html"),
  /#strings\.startsWith\(\{\{collection\}\}\.prevUrl, 'https:\/\/'\)[\s\S]*?#strings\.startsWith\(\{\{collection\}\}\.nextUrl, 'https:\/\/'\)/,
  "pagination head prev/next links must normalize to absolute URLs",
);
assert.match(
  post,
  /itemprop="datePublished"\s+th:if="\$\{post\.spec\.publishTime != null\}"/,
  "post publish time must guard against null publishTime",
);
assert.match(
  mainScript,
  /rackora:overlay-open[\s\S]*?detail\?\.source !== "nav"/,
  "mobile navigation must stay mutually exclusive with other mobile overlays",
);
assert.match(
  postScript,
  /rackora:overlay-open[\s\S]*?detail\?\.source !== "toc"/,
  "mobile TOC drawer must stay mutually exclusive with mobile navigation",
);
assert.match(
  mainStyles,
  /\.article-content a\[rel~="sponsored"\]\[data-sponsored-label\]::after/,
  "sponsored link badge must only render when data-sponsored-label is present",
);
assert.doesNotMatch(
  mainStyles,
  /font-family:\s*ui-monospace,\s*SFMono-Regular,\s*Consolas,\s*monospace;/,
  "monospace declarations should reuse --rack-font-mono",
);
assert.match(
  mainScript,
  /event\.composedPath\(\)[\s\S]*?!path\.includes\(navigation\) && !path\.includes\(toggle\)/,
  "mobile navigation outside-click handler must use composedPath() so swapping the toggle icon does not immediately close the menu",
);
assert.match(
  postScript,
  /function headingLabel\([\s\S]*?\.heading-anchor[\s\S]*?function initTableOfContents\([\s\S]*?heading\.hidden \|\| heading\.getAttribute\("aria-hidden"\) === "true"[\s\S]*?if \(!heading\.querySelector\("\.heading-anchor"\)\)/,
  "TOC initialization must skip empty or hidden headings and exclude existing heading anchors without duplicate injection",
);
assert.match(
  mainStyles,
  /\.article-content h2:empty,\s*\.article-content h3:empty,\s*\.article-content h4:empty\s*\{\s*display:\s*none;\s*\}/,
  "empty article headings must be hidden via CSS",
);
assert.match(
  postScript,
  /function languageName\(code:\s*HTMLElement,\s*pre\?:\s*HTMLElement \| null\)[\s\S]*?code\.classList[\s\S]*?pre\.classList[\s\S]*?language\|lang[\s\S]*?\.toLowerCase\(\)/,
  "languageName must inspect both code and pre classList with case-insensitive language-/lang- prefixes",
);
for (const [alias, target] of [
  ["tsx", "typescript"],
  ["jsx", "javascript"],
  ["txt", "plaintext"],
  ["plain", "plaintext"],
  ["htm", "xml"],
  ["svg", "xml"],
  ["console", "bash"],
  ["toml", "ini"],
]) {
  assert.match(
    postScript,
    new RegExp(`\\b${alias}:\\s*"${target}"`),
    `languageAliases must map ${alias} to ${target}`,
  );
}
assert.match(
  postScript,
  /const headerRow = table\.tHead\?\.rows\[0\] \|\| table\.rows\[0\];/,
  "initTables must read column headers only from the first header row to avoid tbody row-header misalignment",
);
assert.match(
  postScript,
  /function isSmallDecorativeImage\([\s\S]*?img\.closest\("figure"\)[\s\S]*?<= 48 && height <= 48/,
  "initLightbox must ignore small <=48px decorative images outside figure elements",
);
assert.match(
  postScript,
  /function isZoomableImage\([\s\S]*?getAttribute\("src"\)[\s\S]*?aria-hidden[\s\S]*?data-no-lightbox[\s\S]*?isSmallDecorativeImage\(img\)/,
  "initLightbox must filter empty-src, hidden, aria-hidden, data-no-lightbox, and small decorative images",
);
assert.match(
  postScript,
  /if \(!dialog\.open\) dialog\.showModal\(\);/,
  "initLightbox must guard dialog.showModal() with !dialog.open",
);
assert.match(
  postScript,
  /function extractReadableText\([\s\S]*?content\.cloneNode\(true\)[\s\S]*?style, script, noscript, template/,
  "initReadingMetrics must clone article content and strip style/script/noscript/template before estimating reading time",
);
assert.match(
  mainScript,
  /function normalizePath\([\s\S]*?try\s*\{[\s\S]*?decodeURIComponent\(pathname\)/,
  "normalizePath must safely decodeURIComponent for encoded Unicode navigation paths",
);
assert.match(
  mainScript,
  /Number\.parseInt\(right\.dataset\.tagCount \|\| "0", 10\) \|\| 0[\s\S]*?Number\.parseInt\(left\.dataset\.tagCount \|\| "0", 10\) \|\| 0/,
  "initPopularTags sorting must guard parseInt results with || 0 against NaN",
);
assert.match(
  mainScript,
  /!\(event\.ctrlKey \|\| event\.metaKey\) \|\|\s*event\.altKey \|\|\s*event\.shiftKey \|\|\s*event\.key\.toLowerCase\(\) !== "k"/,
  "initSearchShortcut must ignore altKey and shiftKey combinations",
);
for (const [label, source] of [
  ["post", post],
  ["documentation post", postDocs],
]) {
  assert.match(
    source,
    /property="article:published_time"\s+th:if="\$\{post\.spec\.publishTime != null\}"/,
    `${label} article:published_time must guard against null publishTime`,
  );
  assert.match(
    source,
    /property="article:modified_time"\s+th:if="\$\{post\.status\.lastModifyTime != null or post\.spec\.publishTime != null\}"/,
    `${label} article:modified_time must guard against both timestamps being null`,
  );
  assert.match(
    source,
    /<th:block th:with="cursor = \$\{postFinder\.cursor\(post\.metadata\.name\)\}">[\s\S]*?th:if="\$\{cursor != null and \(cursor\.hasPrevious\(\) or cursor\.hasNext\(\)\)\}"/,
    `${label} must bind cursor and guard against null before checking hasPrevious/hasNext`,
  );
  assert.match(
    source,
    /property="article:author"[\s\S]*?th:if="\$\{post\.owner != null and not #strings\.isEmpty\(post\.owner\.displayName\)\}"/,
    `${label} article:author must guard against null post.owner`,
  );
  assert.match(
    source,
    /th:utext="\$\{post\.content\?\.content\}"/,
    `${label} must use null-safe navigation on post.content`,
  );
  assert.match(
    source,
    /<nav[\s\S]*?data-toc[\s\S]*?aria-label=/,
    `${label} TOC landmark must have an accessible label`,
  );
}
assert.match(
  post,
  /post\.stats\?\.comment != null and post\.stats\.comment > 0/,
  "post sidebar comment guard must use null-safe navigation on post.stats",
);
assert.match(
  post,
  /class="article-footer__meta"\s+th:if="\$\{not #lists\.isEmpty\(post\.tags\) or showShareBar or showShareLink\}"/,
  "post footer meta wrapper must be omitted when tags and share actions are all absent",
);
assert.match(
  post,
  /comment\.spec\.owner\?\.displayName \?:/,
  "sidebar recent comments must guard against null comment owner",
);
assert.match(
  post,
  /comment\.spec\.content \?: ''/,
  "sidebar recent comments must guard against null comment content",
);
assert.match(
  await read("src/partials/post-card.html"),
  /class="post-entry__excerpt"\s+th:if="\$\{not #strings\.isEmpty\(post\.status\.excerpt\)\}"/,
  "post cards must omit empty excerpt paragraphs",
);
assert.match(
  home,
  /not #lists\.isEmpty\(theme\.config\.basic\.socials\) \? theme\.config\.basic\.socials\.\?\[not #strings\.isEmpty\(url\) and \(#strings\.startsWith\(url, 'https:\/\/'\) or #strings\.startsWith\(url, 'http:\/\/'\)\)\]\.!\[url\] : \{\}/,
  "Organization JSON-LD sameAs must guard against null/empty socials and filter to http(s) URLs",
);
assert.match(
  home,
  /siteStats\?\.visit \?: 0[\s\S]*?siteStats\?\.post \?: 0[\s\S]*?siteStats\?\.comment \?: 0[\s\S]*?siteStats\?\.category \?: 0/,
  "home profile stats must use null-safe navigation on siteStats",
);
assert.match(
  adSlot,
  /theme\.config\.monetization\?\.enabled/,
  "ad-slot must use null-safe navigation on theme.config.monetization",
);
assert.match(
  settingsSource,
  /\$formkit: text\s+name: rss_url/,
  "rss_url setting must use text input so relative paths like /rss.xml pass validation",
);
assert.match(
  seoHead,
  /#strings\.isEmpty\(canonicalPath\) \? \(canonicalBase \+ '\/'\)/,
  "seo-head must guard against null or empty canonicalPath",
);
assert.match(
  layout,
  /aria-label=\$\{site\.title \+ \(theme\.config\.basic\.ui_language == 'zh-CN' \? ' - 返回首页' : ' - Back to home'\)\}/,
  "brand link accessible name must include visible site title (WCAG 2.5.3)",
);
assert.match(
  singlePage,
  /type="website"/,
  "generic single pages should use og:type website to match WebPage JSON-LD",
);
assert.match(
  singlePage,
  /th:utext="\$\{singlePage\.content\?\.content\}"/,
  "single page must use null-safe navigation on singlePage.content",
);
assert.match(
  aboutPage,
  /th:utext="\$\{singlePage\.content\?\.content\}"/,
  "about page must use null-safe navigation on singlePage.content",
);
for (const pageName of [
  "src/index.html",
  "src/archives.html",
  "src/author.html",
  "src/categories.html",
  "src/category.html",
  "src/links.html",
  "src/tag.html",
  "src/tags.html",
]) {
  assert.doesNotMatch(
    await read(pageName),
    /site\.seo\.description/,
    `${pageName} must use null-safe site.seo?.description`,
  );
}
assert.match(
  mainScript,
  /prefers-reduced-motion: reduce[\s\S]*?behavior: reducedMotion \? "auto" : "smooth"/,
  "back-to-top must respect prefers-reduced-motion",
);
assert.match(
  mainScript,
  /document\.querySelector\("dialog\[open\]"\)/,
  "search shortcut must not trigger while a modal dialog is open",
);
assert.match(
  mainScript,
  /check\.getUTCFullYear\(\) !== year/,
  "parseCalendarDateUtc must reject overflow dates like Feb 31",
);
assert.match(
  postScript,
  /window\.scrollY > 0 &&[\s\S]*?scrollHeight > window\.innerHeight \+ 2/,
  "TOC bottom highlight must not activate on unscrollable short articles",
);
assert.match(
  postScript,
  /try\s*\{\s*await navigator\.clipboard\.writeText\(value\);\s*return;\s*\}\s*catch/,
  "copyText must fall back to execCommand when navigator.clipboard.writeText rejects",
);
assert.match(
  postScript,
  /data-code-copy-status[\s\S]*?role["'],\s*["']status["']/,
  "code copy actions must announce status via a live region",
);
assert.match(
  postScript,
  /function resolveShareUrl\(/,
  "share controls must safely parse URLs without throwing",
);
assert.match(
  mainStyles,
  /@media print\s*\{\s*:root,\s*:root\[data-color-scheme="dark"\],\s*:root\[data-color-scheme="auto"\]\s*\{[\s\S]*?--rack-ink:\s*#000000[\s\S]*?--rack-signal:\s*#000000[\s\S]*?--rack-amber:\s*#000000/,
  "print styles must match dark-mode :root specificity (0,2,0) and reset all color tokens for readable output",
);
assert.match(
  mainStyles,
  /\.code-block pre:focus-visible\s*\{[\s\S]*?outline-offset:\s*-2px/,
  "scrollable code blocks must keep focus rings visible inside overflow:hidden containers",
);
assert.match(
  await read("DESIGN.md"),
  /# Rackora Design System/,
  "DESIGN.md must document the Rackora design system",
);
assert.match(
  mainStyles,
  /--rack-ease-out:\s*cubic-bezier\(0\.2,\s*0,\s*0,\s*1\)/,
  "theme styles must define the shared --rack-ease-out motion curve token",
);
assert.match(
  mainStyles,
  /html\s*\{[\s\S]*?overflow-x:\s*clip[\s\S]*?\}\s*body\s*\{[\s\S]*?overflow-x:\s*clip/,
  "html and body must use overflow-x: clip to prevent horizontal overflow without breaking sticky positioning",
);
assert.match(
  mainStyles,
  /text-wrap:\s*balance[\s\S]*?text-wrap:\s*pretty[\s\S]*?font-variant-numeric:\s*tabular-nums/,
  "typography rules must enforce balanced headings, pretty paragraphs, and tabular figures",
);
assert.match(
  mainStyles,
  /transform:\s*scale\(0\.96\)/,
  "interactive buttons must expose subtle press scale feedback",
);
assert.doesNotMatch(
  layout,
  /data-search-toggle[\s\S]*?onclick=/,
  "search toggle must bind click listeners in main.ts instead of inline onclick for CSP safety",
);
assert.match(
  await read("src/error/404.html"),
  /pluginFinder\.available\('PluginSearchWidget'\)[\s\S]*?data-search-toggle/,
  "404 page should offer a site search button when PluginSearchWidget is available",
);
assert.match(
  await read("src/partials/post-card.html"),
  /th:loading="\$\{postStat\.index == 0 \? 'eager' : 'lazy'\}"/,
  "first post card cover image must load eagerly for better LCP",
);
assert.match(
  adSlot,
  /enabled == true and position ==/,
  "ad-slot filter must explicitly compare enabled == true to prevent null boolean issues",
);
assert.match(
  mainScript,
  /target\.closest\("div"\) \|\| target\)\.remove\(\)/,
  "initSiteUptime must remove the entire stat wrapper when launch date is invalid",
);
assert.match(
  postScript,
  /function scrollTocLinkIntoSidebar\(/,
  "long article TOC must auto-scroll the active item into view within .article-sidebar",
);
assert.match(
  postScript,
  /CODE_COLLAPSE_THRESHOLD[\s\S]*?code-expand/,
  "long code blocks must support collapse and expand toggle",
);
assert.match(
  postScript,
  /image-lightbox__source[\s\S]*?image-lightbox__error/,
  "lightbox must provide an original image link and load error notice",
);
assert.match(
  mainStyles,
  /@media \(max-width:\s*1320px\)\s*\{[\s\S]*?\.heading-anchor\s*\{[\s\S]*?opacity:\s*0\.42/,
  "static heading anchors under 1320px must remain subtly visible instead of leaving an invisible indent",
);
assert.match(
  mainStyles,
  /@media \(max-width:\s*720px\)\s*\{[\s\S]*?\.code-copy\s*\{[\s\S]*?min-height:\s*44px/,
  "mobile code copy button must meet 44px minimum touch target height",
);
assert.match(
  mainStyles,
  /@media \(max-width:\s*720px\)\s*\{[\s\S]*?\.pagination__link\s*\{[\s\S]*?min-height:\s*44px/,
  "mobile pagination links must meet 44px minimum touch target height",
);
for (const file of ["src/index.html", "src/post.html", "src/page.html", "src/page_about.html"]) {
  const source = await read(file);
  assert.doesNotMatch(
    source,
    /#strings\.endsWith\(site\.url,/,
    `${file} must guard site.url with ?: '' before calling #strings.endsWith`,
  );
}
assert.match(
  await read("src/post.html"),
  /licensePath = \$\{post\.status\.permalink \?: '\/'\}/,
  "post.html license permalink must guard null permalink",
);
assert.match(
  await read("src/partials/post-card.html"),
  /modifiedTime = \$\{\(post\.spec\.publishTime == null or post\.status\.lastModifyTime\.isAfter\(post\.spec\.publishTime\)\)/,
  "post-card.html must guard lastModifyTime against predating publishTime",
);
for (const [name, mode] of [
  ["square_logo_dark", "square"],
  ["wide_logo_dark", "wide"],
]) {
  const field = settings.spec.forms
    .find((form) => form.group === "appearance")
    ?.formSchema.find((item) => item.name === name);
  assert.equal(field?.$formkit, "attachment", `${name} must use an attachment uploader`);
  assert.deepEqual(field?.accepts, ["image/*"], `${name} must accept image files only`);
  assert.equal(
    field?.if,
    `$get(logo_mode).value === '${mode}'`,
    `${name} must only show under ${mode} logo mode`,
  );
}
const homeCategoryShowChildren = settings.spec.forms
  .find((form) => form.group === "home")
  ?.formSchema.find((item) => item.name === "home_category_show_children");
assert.equal(
  homeCategoryShowChildren?.$formkit,
  "switch",
  "home_category_show_children must be a switch in home sidebar settings",
);
assert.equal(
  homeCategoryShowChildren?.value,
  true,
  "home_category_show_children should default to true",
);
for (const file of ["src/partials/layout.html", "src/index.html", "src/page_about.html"]) {
  const source = await read(file);
  assert.match(
    source,
    /square_logo_dark[\s\S]*?wide_logo_dark[\s\S]*?brand-mark--light[\s\S]*?brand-mark--dark/,
    `${file} must render optional dark-mode logo variants`,
  );
}
assert.match(
  home,
  /categoryFinder\.listAsTree\(\)[\s\S]*?showHomeCategoryChildren and not #lists\.isEmpty\(category\.children\)[\s\S]*?sidebar-panel__children/,
  "homepage sidebar categories must use categoryFinder.listAsTree() with optional child hierarchy",
);
assert.match(
  mainStyles,
  /\.brand-mark--dark\s*\{\s*display:\s*none;[\s\S]*?:root\[data-color-scheme="dark"\] \.brand-mark--light\s*\{\s*display:\s*none;/,
  "main.css must swap light and dark logos via CSS color scheme tokens",
);
assert.match(
  mainStyles,
  /\.sidebar-panel \.sidebar-panel__children\s*\{/,
  "main.css must style nested homepage sidebar category lists",
);
assert.match(
  post,
  /articleLogoAbs = \$\{\(#strings\.startsWith\(articleLogoRaw[\s\S]*?<link itemprop="url" th:href="\$\{articleLogoAbs\}" \/>/,
  "post Microdata publisher logo must use the absolutized articleLogoAbs URL to match JSON-LD",
);
assert.match(
  postScript,
  /detachZoomableImage[\s\S]*?addEventListener\(\s*"load"[\s\S]*?isSmallDecorativeImage\(img\)/,
  "lightbox must re-evaluate lazy-loaded decorative images on load and detach small icons",
);
assert.match(
  mainScript,
  /is-switching-theme[\s\S]*?requestAnimationFrame/,
  "theme scheme toggle must suppress asynchronous transition flashes during switch",
);
assert.match(
  mainStyles,
  /html\.is-switching-theme[\s\S]*?transition:\s*none !important/,
  "main.css must disable transitions while html.is-switching-theme is active",
);
assert.match(
  mainScript,
  /popularTagsReady = "true"/,
  "initPopularTags must mark the list ready after sorting and slicing",
);
assert.match(
  mainStyles,
  /\.sidebar-tag-list\[data-popular-tags\]:not\(\[data-popular-tags-ready\]\) > li:nth-child\(n \+ 17\)\s*\{\s*display:\s*none;/,
  "main.css must cap pre-hydration sidebar tag overflow on large sites",
);
assert.match(
  errorFallback,
  /isClientError and pluginFinder\.available\('PluginSearchWidget'\)[\s\S]*?data-search-toggle/,
  "4xx error fallback should expose the site search trigger when PluginSearchWidget is available",
);
assert.notEqual(
  packageManifest?.devDependencies?.["vite-plus"],
  "latest",
  "vite-plus must be pinned to a semver range rather than latest",
);
assert.match(
  viteConfig,
  /ignorePatterns:\s*\[[^\]]*\.impeccable/,
  "vite.config.ts must ignore local .impeccable cache files",
);
assert.match(
  postScript,
  /function resolveShareUrl\(rawUrl:\s*string\):\s*string\s*\{\s*try\s*\{\s*return new URL\(rawUrl,\s*window\.location\.href\)\.href;/,
  "resolveShareUrl must resolve #fragments against window.location.href rather than window.location.origin",
);
assert.match(
  mainStyles,
  /\.reading-progress\s*\{[^}]*z-index:\s*125/,
  "reading progress bar must stack above the sticky site header (z-index: 120)",
);
assert.match(
  mainStyles,
  /\.code-toolbar\s*\{[^}]*min-height:\s*38px/,
  "code toolbar must use min-height so 44px mobile copy buttons are never clipped",
);
assert.match(
  postScript,
  /productKeywords\s*=\s*\[[\s\S]*?"price"[\s\S]*?"buy"/,
  "product comparison table detection must recognize English price and buy columns",
);
assert.match(
  post,
  /containsCurrent = \$\{#lists\.contains\(relatedPosts\.items\.!\[metadata\.name\], post\.metadata\.name\)\}[\s\S]*?containsCurrent or iter\.index < relatedPostCount/,
  "related posts must cap output to relatedPostCount even when the current post is not in the newest N+1 items",
);
assert.match(
  mainStyles,
  /\.image-lightbox__nav:active\s*\{\s*transform:\s*translateY\(-50%\) scale\(0\.96\);/,
  "desktop lightbox navigation press state must preserve translateY(-50%)",
);
assert.match(
  mainStyles,
  /@media \(max-width:\s*720px\)[\s\S]*?\.image-lightbox__close,\s*\.image-lightbox__nav,[\s\S]*?width:\s*44px;\s*height:\s*44px;[\s\S]*?\.code-toolbar,\s*\.code-expand,\s*\.button,\s*\.article-content \.product-table td\[data-column="购买"\] a\s*\{\s*min-height:\s*44px;/,
  "mobile lightbox, code toolbar/expand, CTA buttons, and product buy links must meet 44px touch targets",
);
assert.match(
  layout,
  /ga4_id \?: ''\) matches '\^G-\[A-Z0-9\]\+\$'[\s\S]*?clarity_id \?: ''\) matches '\^\[A-Za-z0-9\]\+\$'[\s\S]*?baidu_analytics_id \?: ''\) matches '\^\[a-fA-F0-9\]\{32\}\$'/,
  "layout analytics guards must validate ID formats server-side with SpEL matches",
);
for (const file of ["src/index.html", "src/page_about.html"]) {
  assert.match(
    await read(file),
    /th:target="\$\{#strings\.startsWith\(social\.url, 'mailto:'\) \? null : '_blank'\}"/,
    `${file} must not force target=_blank on mailto: social links`,
  );
}
assert.match(
  postScript,
  /<nav aria-label="\$\{uiText\("Table of contents", "本页目录"\)\}"><\/nav>/,
  "mobile TOC dialog navigation landmark must have an aria-label",
);
assert.match(
  aboutPage,
  /description="singlePage\.status\.excerpt \?: site\.subtitle"/,
  "about page SEO description must fall back to site.subtitle to match AboutPage JSON-LD",
);
console.log(
  `Theme validation passed: ${requiredPages.length} routes, config, SEO, and extensions.`,
);
