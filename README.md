# 油条网

美国移民排期中文站，域名 [utiao.com](https://utiao.com)。本仓库是纯静态站：构建时读取 `data/*.json` 和 `content/news/*.md`，生成 HTML，部署到 Cloudflare Pages，没有服务端运行时。

全站简体中文，`lang="zh-Hans"`，不输出 hreflang。页面里的排期日期只来自 JSON 的 `date` 字段（或 C / U 的 `raw`），构建脚本会核对，对不上就失败。

## Cloudflare Pages

| 项 | 值 |
|---|---|
| 构建命令 | `npm run build` |
| 输出目录 | `dist` |
| Node | 22（见根目录 `.node-version`） |
| 框架 | Astro 7 |

`npm run build` 会先 `astro build`，再跑 `scripts/verify-dist.mjs`。核对失败时不要部署。

本地预览：`npm run build && npm run preview`。

## 域名跳转

`www.utiao.com` 和 `http://` 到 `https://utiao.com` 的 301 **不在这个仓库里**。DNS 目前在新网；等域名放到 Cloudflare 之后，用一条区域重定向规则（Redirect Rule）完成，路径和查询字符串保持不变：

- `http://utiao.com/*` → `https://utiao.com/${1}` 301
- `http://www.utiao.com/*` → `https://utiao.com/${1}` 301
- `https://www.utiao.com/*` → `https://utiao.com/${1}` 301

在 DNS 还留在新网时，这条规则不会生效，需要等区域接入 Cloudflare，或暂时在新网做同等跳转。

同主机、缺结尾斜杠的地址（例如 `/bulletin/2026-12` → `/bulletin/2026-12/`）由构建生成的 `dist/_redirects` 做 301。`public/_headers` 提供安全响应头和缓存。

## 加上下一个月

1. 放入 `data/bulletin-YYYY-MM.json`。沿用现有字段：`month`、`published_date`（`YYYY-MM-DD` 或 `null`）、`source_url`、`fetched_at`、`family`、`employment`。页面用 `published_date` 写「官方发布」；为 `null` 时不写。不要手改日期。
2. 如果有和上一月的对比，放入 `data/changes-YYYY-MM.json`。每一格要有 `text_zh`（例如「前进 1 个月」「不变」）。页面原样显示这句，不自己换算。`new_raw` / `new_date` 必须和当月 bulletin 相同。
3. 如果 USCIS 已指定当月用哪张表，放入 `data/uscis-filing-chart-YYYY-MM.json`（`family`、`employment` 取 `final_action` 或 `dates_for_filing`，并带 `source_url`）。没有这份文件时，用 bulletin 里的 `uscis_filing_chart`。两份都没有，页面就不写 USCIS 那一句。
4. 运行 `npm run build`。首页会自动改到最新的 `YYYY-MM`。

`data/spotcheck-2026-12.json` 是对照记录，不会变成页面。

## 新闻

稿件放在 `content/news/`。`draft: true` 的文章不会生成页面，也不会进列表、sitemap 或构建结果。改成 `draft: false` 之后：

- `type: weekly` → `/news/weekly/<slug>/`
- `type: flash` → `/news/flash/<slug>/`

`slug` 用 front matter 里的值。周报如果是 ISO 周，写成 `2026-w49` 这种形式。

## 偏好

站名以外的默认值都在 [`src/config/site.mjs`](src/config/site.mjs)。国家列已定：手机和平板默认中国大陆 + 其他国家，桌面（≥1024px）默认 5 国，中国大陆列浅底高亮。统计 token 为空时不插入脚本。

## 这一版没有做

走势页、经验文章、RSS、标签页、按月 OG 图。导航里的「历史走势」「经验」标了即将推出，避免链到不存在的地址。
