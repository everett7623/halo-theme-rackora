# Rackora Design System (`DESIGN.md`)

> 权威设计系统文档。所有面向前台 UI、排版、配色、动效与无障碍的迭代必须优先遵守本文档，并与 `.agents/skills/` 中的设计技能（`hallmark`、`design-taste-frontend`、`better-typography`、`better-colors`、`better-layout`、`better-motion`、`better-accessibility`、`interface-review`、`diagram-design`）协同执行。

---

## 1. 设计定位与审美红线（Visual Philosophy）

- **定位**：安静、克制、低图片依赖的独立出版与技术写作表面（Editorial / Technical Publication）。内容永远是绝对主角，导航与辅助面板保持低噪、高可读。
- **反 AI 模板味底线**：
  - 严禁蓝紫霓虹渐变、发光描边、赛博科技风、玻璃拟态大卡片或装饰性几何背景。
  - 严禁卡片嵌套卡片、emoji 充当 UI 图标、伪造数据或装饰性状态圆点。
  - 严禁 `transition: all`，严禁对 `width` / `height` / `top` / `left` 做布局动画。
  - 所有颜色、字体、圆角与层级必须通过 `:root` Token 派生，避免散落硬编码字面量。
  - 严格遵守性能预算：CSS `<= 48 KiB` gzip、JS `<= 120 KiB` gzip、安装包 `<= 400 KiB`。

---

## 2. 色彩系统（Color Tokens）

默认采用带微弱青灰底色的纸张中性色体系，辅以可由后台 `--rack-accent-user` 动态派生的森林绿强调色。

| 语义角色  | Token                | 浅色模式（Light）                     | 深色模式（Dark）          | 用途说明                     |
| :-------- | :------------------- | :------------------------------------ | :------------------------ | :--------------------------- |
| 主墨色    | `--rack-ink`         | `#171a18`                             | `#edf0ee`                 | 标题、正文、核心数值         |
| 次墨色    | `--rack-ink-soft`    | `#414643`                             | `#c2c7c4`                 | 导语、导航、摘要、正文字段   |
| 辅助灰    | `--rack-muted`       | `#686e6a`                             | `#969c98`                 | 元信息、时间戳、注释、图标   |
| 纸张画布  | `--rack-paper`       | `#f4f6f4`                             | `#111312`                 | 页面底色                     |
| 卡片表面  | `--rack-surface`     | `#ffffff`                             | `#181b19`                 | 资料卡、信息卡片、弹出面板   |
| 细分割线  | `--rack-line`        | `#e1e5e2`                             | `#2b302d`                 | 常规边框与分隔线             |
| 强分割线  | `--rack-line-strong` | `#c8ceca`                             | `#454b47`                 | 悬停边界、目录左线、控件边框 |
| 品牌强调  | `--rack-accent`      | `var(--rack-accent-user)` (`#08775b`) | `color-mix(..., #9dffd8)` | 链接、激活态、进度条、按钮   |
| 警示/价格 | `--rack-signal`      | `#c64840`                             | `#ef7e75`                 | 价格强调、错误反馈           |
| 提示/披露 | `--rack-amber`       | `#9a5d12`                             | `#e4a651`                 | 关系披露、提示框             |
| 代码块底  | `--rack-code`        | `#111a17`                             | `#0a100e`                 | 代码块深色背景               |

> 暗色模式由 `:root[data-color-scheme="dark"]` 与 `@media (prefers-color-scheme: dark)` 下的 `:root[data-color-scheme="auto"]` 双轨同步，打印模式 `@media print` 强制重置为白底黑字。

---

## 3. 排版系统（Typography）

- **双字体对比配对**：
  - 展示/标题：`--rack-font-display`（`Source Serif 4` + 中文衬线回退），用于页面 H1 与出版级标题。
  - 正文/UI：`--rack-font-sans`（`IBM Plex Sans` + `PingFang SC` / `Microsoft YaHei`），用于长文阅读与界面控件。
  - 等宽代码：`--rack-font-mono`，用于代码块、内联代码、计数器与时间刻度。
- **字形与换行规则（源自 `better-typography`）**：
  - 根节点开启 `-webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; font-synthesis: none; text-rendering: optimizeLegibility;`。
  - 标题（`h1`、`h2`、`h3`、`.article-title`、`.post-entry__title`）使用 `text-wrap: balance` 与紧凑负字距（`-0.015em` ~ `-0.02em`），防止末行孤字。
  - 长文段落（`.article-content p`、`.article-deck`、`.post-entry__excerpt`）使用 `text-wrap: pretty`，改善行尾排版均衡。
  - 统计数字、阅读时间、归档日期、分页页码、灯箱计数与价格列统一使用 `font-variant-numeric: tabular-nums`，杜绝数字跳动与错位。
  - 链接下划线遵循 `text-underline-position: from-font; text-decoration-thickness: from-font; text-underline-offset: 3px;`。

---

## 4. 布局与响应式（Layout & Overflow）

- **容器宽度**：由 `--rack-wide` 控制（默认 `1240px`，后台支持 `1040px` / `1240px` / `1440px` 三档），大屏下仅增长外侧留白，不拉伸正文阅读行宽。
- **横向溢出防线**：`html` 与 `body` 使用 `overflow-x: clip`（避免 `overflow-x: hidden` 破坏 `position: sticky`）。所有 Grid 列使用 `minmax(0, 1fr)`，标题与面包屑均带断行/截断保护。
- **吸顶与滚动**：`--rack-header-height: 62px` 全局统一；桌面端 `.home-sidebar` 与 `.article-sidebar` 使用 `position: sticky` + 视口 `max-height` + `overflow-y: auto` + `overscroll-behavior: contain`。
- **触控热区**：`<= 720px` 移动端下所有高频交互按钮（导航、搜索、配色、目录、分享、返回顶部）尺寸不低于 `44×44px`。

---

## 5. 微交互与动效规范（Motion）

遵循 `better-motion` 的克制原则——仅在状态反馈与空间定向有信息价值时动效，不加装饰性动画：

- **统一缓动曲线**：交互状态变化使用 `--rack-ease-out: cubic-bezier(0.2, 0, 0, 1)`，杜绝弹性回弹（bounce = 0）。
- **按压触感（Press Feedback）**：可点击图标按钮、分页链接、分享按钮、移动端目录按钮与代码复制按钮在 `:active:not(:disabled)` 状态下按压缩放 `scale(0.96)`（`120ms`），提供清晰物理确认。
- **时长随体量分级**：
  - 高频微控件（按钮、链接色变、按压）：`120ms–160ms`
  - 下拉菜单 / 浮层显隐：`180ms–220ms`
  - 抽屉 / 卡片入场：`240ms–320ms`
- **无障碍降级**：所有动效必须服从 `@media (prefers-reduced-motion: reduce)`，JS 平滑滚动同步检测该媒体查询。

---

## 6. 无障碍与打印底线（Accessibility & Print）

- 全站交互元素具备高对比度 `:focus-visible`（浅色表面使用主题强调色，深色代码块与灯箱内使用 `#79dcb9` 高亮内/外框）。
- 每个页面严格保证唯一 `<h1>`；所有 `<nav>` 与 `<aside>` landmark 具备明确 `aria-label`；模态抽屉与灯箱具备焦点管理与 `ESC` 关闭；剪贴板复制通过 `role="status"` 播报结果。
- `@media print` 强制隐藏导航/浮层/广告/评论，重置暗色变量并允许长代码与表格自由分页断行。
