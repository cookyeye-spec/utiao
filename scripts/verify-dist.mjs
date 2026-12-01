import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const dist = path.join(root, "dist");
const failures = [];

function fail(message) {
  failures.push(message);
}

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function read(file) {
  return readFileSync(file, "utf8");
}

function parseAttrs(source) {
  const attrs = {};
  const re = /([\w:-]+)="([^"]*)"/g;
  let match;
  while ((match = re.exec(source))) attrs[match[1]] = match[2];
  return attrs;
}

function cellsFrom(html) {
  const cells = [];
  const re = /<td\b([^>]*)>([\s\S]*?)<\/td>/g;
  let match;
  while ((match = re.exec(html))) {
    const attrs = parseAttrs(match[1]);
    if (!attrs["data-value"]) continue;
    const text = match[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    cells.push({ attrs, text });
  }
  return cells;
}

function lookup(bulletin, attrs) {
  return bulletin?.[attrs["data-group"]]?.[attrs["data-chart"]]?.[attrs["data-category"]]?.[
    attrs["data-country"]
  ];
}

function expectedValue(cell) {
  if (!cell) return null;
  return cell.date ?? cell.raw;
}

function datesIn(bulletin) {
  const set = new Set();
  const add = (value) => {
    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) set.add(value.slice(0, 10));
  };
  add(bulletin.fetched_at);
  for (const group of ["family", "employment"]) {
    for (const chart of ["final_action", "dates_for_filing"]) {
      for (const category of Object.values(bulletin[group][chart])) {
        for (const cell of Object.values(category)) add(cell.date);
      }
    }
  }
  return set;
}

const dec = JSON.parse(read("data/bulletin-2026-12.json"));
const nov = JSON.parse(read("data/bulletin-2026-11.json"));
const changes = JSON.parse(read("data/changes-2026-12.json"));
const spot = JSON.parse(read("data/spotcheck-2026-12.json"));

const files = walk(dist);
const htmlFiles = files.filter((file) => file.endsWith(".html"));
const textFiles = files.filter((file) => /\.(html|xml|txt|css|js|svg|json)$/.test(file));

const banned = [
  "dol-perm-proposed-rule",
  "eb5-fees-effective",
  "2026-11-late",
  "劳工部提议大改PERM",
  "7,615美元",
  "Schedule A",
];

for (const file of textFiles) {
  const text = read(file);
  for (const phrase of banned) {
    if (text.includes(phrase)) fail(`${path.relative(root, file)} 含有未发布稿件内容：${phrase}`);
  }
  if (text.includes("hreflang")) fail(`${path.relative(root, file)} 含有 hreflang`);
  if (text.includes("SearchAction")) fail(`${path.relative(root, file)} 含有 SearchAction`);
}

for (const name of [
  "content/news/2026-11-17-perm-proposed-rule.md",
  "content/news/2026-11-30-eb5-fees-effective.md",
  "content/news/2026-11-30-weekly-roundup.md",
]) {
  const text = read(name);
  if (!text.includes("draft: true")) fail(`${name} 应保持 draft: true`);
}

function routeOf(file) {
  const rel = path.relative(dist, file).split(path.sep).join("/");
  if (rel === "index.html") return "/";
  if (rel === "404.html") return "/404.html";
  if (rel.endsWith("/index.html")) return `/${rel.slice(0, -"index.html".length)}`;
  return `/${rel}`;
}

const routes = [];
for (const file of htmlFiles) {
  const html = read(file);
  const route = routeOf(file);
  routes.push(route);
  if (!html.includes('<html lang="zh-Hans"')) fail(`${route} 缺少 lang=zh-Hans`);
  const canonicals = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map((m) => m[1]);
  if (canonicals.length !== 1) fail(`${route} canonical 数量是 ${canonicals.length}`);
  const expected = `https://utiao.com${route}`;
  if (canonicals[0] !== expected) fail(`${route} canonical 是 ${canonicals[0]}，应为 ${expected}`);
  const noindex = html.includes('name="robots" content="noindex"');
  if (route === "/404.html" && !noindex) fail("404 缺少 noindex");
  if (route !== "/404.html" && noindex) fail(`${route} 不应 noindex`);
  const scripts = [...html.matchAll(/<script\b([^>]*)>/g)];
  for (const script of scripts) {
    const attrs = script[1];
    const ld = /type="application\/ld\+json"/.test(attrs);
    const src = /\ssrc=/.test(attrs);
    if (!ld && !src) fail(`${route} 有内联脚本`);
  }
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (blocks.length === 0) fail(`${route} 缺少 JSON-LD`);
  const parsed = [];
  for (const block of blocks) {
    try {
      parsed.push(JSON.parse(block[1]));
    } catch (error) {
      fail(`${route} JSON-LD 无法解析：${error.message}`);
    }
  }
  const types = new Set();
  for (const item of parsed) {
    if (item["@type"]) types.add(item["@type"]);
    for (const node of item["@graph"] ?? []) types.add(node["@type"]);
  }
  if (!types.has("Organization") || !types.has("WebSite")) fail(`${route} 缺少 Organization/WebSite`);
  if (route !== "/" && !types.has("BreadcrumbList")) fail(`${route} 缺少 BreadcrumbList`);
  if (route === "/" && types.has("BreadcrumbList")) fail("首页不应有 BreadcrumbList");
  if ((route === "/" || route.startsWith("/bulletin/20")) && !types.has("Dataset")) {
    fail(`${route} 缺少 Dataset`);
  }
  if (["/bulletin/", "/news/", "/news/weekly/", "/news/flash/"].includes(route) && !types.has("CollectionPage")) {
    fail(`${route} 缺少 CollectionPage`);
  }
}

function checkPage(route, bulletin, changesFile) {
  const file =
    route === "/"
      ? path.join(dist, "index.html")
      : path.join(dist, route.slice(1), "index.html");
  const html = read(file);
  const cells = cellsFrom(html);
  if (cells.length !== 150) fail(`${route} 有 ${cells.length} 个排期格，应为 150`);
  if (!html.includes('data-chart="final_action"') || !html.includes('data-chart="dates_for_filing"')) {
    fail(`${route} 的表A/表B没有同时写进 HTML`);
  }
  if (!html.includes('data-country="INDIA"') || !html.includes("col-extra")) {
    fail(`${route} 展开国家的格子不在首屏 HTML 里`);
  }
  const allowed = datesIn(bulletin);
  for (const found of html.matchAll(/\d{4}-\d{2}-\d{2}/g)) {
    if (!allowed.has(found[0])) fail(`${route} 出现数据文件里没有的日期 ${found[0]}`);
  }
  for (const cell of cells) {
    const source = lookup(bulletin, cell.attrs);
    const expected = expectedValue(source);
    if (!source) {
      fail(`${route} 无法在 JSON 中找到 ${cell.attrs["data-category"]} / ${cell.attrs["data-country"]}`);
      continue;
    }
    if (cell.attrs["data-value"] !== expected) {
      fail(`${route} ${cell.attrs["data-category"]} 显示 ${cell.attrs["data-value"]}，JSON 是 ${expected}`);
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(expected) && !cell.text.includes(expected)) {
      fail(`${route} 可见文字没有原样写出 ${expected}`);
    }
    if (expected === "C" && !cell.text.includes("C 当前")) fail(`${route} C 徽标不对`);
    if (expected === "U" && !cell.text.includes("U 不可用")) fail(`${route} U 徽标不对`);
    if (!changesFile) {
      if (cell.attrs["data-status"]) fail(`${route} 在没有对比文件时写了变化`);
      continue;
    }
    const change =
      changesFile.changes?.[cell.attrs["data-group"]]?.[cell.attrs["data-chart"]]?.[
        cell.attrs["data-category"]
      ]?.[cell.attrs["data-country"]];
    if (!change) {
      fail(`${route} 缺少对比 ${cell.attrs["data-category"]}`);
      continue;
    }
    if (cell.attrs["data-status"] !== change.status) {
      fail(`${route} 状态 ${cell.attrs["data-status"]} ≠ ${change.status}`);
    }
    if (change.days == null) {
      if (cell.attrs["data-days"] != null) fail(`${route} 多写了天数`);
    } else if (cell.attrs["data-days"] !== String(change.days)) {
      fail(`${route} 天数 ${cell.attrs["data-days"]} ≠ ${change.days}`);
    }
    if (change.status === "unchanged" && !cell.text.includes("不变")) fail(`${route} 未写「不变」`);
    if (change.status === "advanced") {
      if (!cell.text.includes("▲") || !cell.text.includes("前进")) fail(`${route} 前进标记不对`);
      if (change.days != null && !cell.text.includes(String(change.days))) {
        fail(`${route} 没有原样写出 ${change.days} 天`);
      }
    }
    if (change.status === "retrogressed" && (!cell.text.includes("▼") || !cell.text.includes("倒退"))) {
      fail(`${route} 倒退标记不对`);
    }
    if (cell.text.includes("个月")) fail(`${route} 把天数折成了「个月」`);
  }
  if (html.includes("前进") && /前进\s*\d+\s*个月/.test(html)) {
    fail(`${route} 出现自行折算的「前进 N 个月」`);
  }
  return cells;
}

const homeCells = checkPage("/", dec, changes);
const monthCells = checkPage("/bulletin/2026-12/", dec, changes);
checkPage("/bulletin/2026-11/", nov, null);

const homeMap = new Map(homeCells.map((cell) => [JSON.stringify(cell.attrs), cell.attrs["data-value"]]));
for (const cell of monthCells) {
  const key = JSON.stringify(cell.attrs);
  if (homeMap.get(key) !== cell.attrs["data-value"]) {
    fail(`首页和 12 月页不一致：${cell.attrs["data-category"]} ${cell.attrs["data-country"]}`);
  }
}

for (const row of spot) {
  const match = row.cell.match(/^(\d{4}-\d{2}) (.+)$/);
  const bulletin = match[1] === "2026-12" ? dec : nov;
  const parts = match[2].split("/");
  const country = parts.at(-1);
  const category = parts.slice(2, -1).join("/");
  const cell = bulletin[parts[0]][parts[1]][category][country];
  if (cell.raw !== row.json) fail(`spotcheck ${row.cell} raw ${cell.raw} ≠ ${row.json}`);
}

const samples = [
  ["employment", "final_action", "2nd", "CHINA-mainland born"],
  ["employment", "final_action", "3rd", "CHINA-mainland born"],
  ["employment", "final_action", "1st", "CHINA-mainland born"],
  ["employment", "final_action", "5th Unreserved (including C5, T5, I5, R5, NU, RU)", "CHINA-mainland born"],
  ["employment", "final_action", "1st", "All Chargeability Areas Except Those Listed"],
  ["employment", "dates_for_filing", "3rd", "INDIA"],
  ["employment", "final_action", "Other Workers", "MEXICO"],
  ["family", "final_action", "F1", "CHINA-mainland born"],
  ["family", "final_action", "F2A", "CHINA-mainland born"],
  ["family", "final_action", "F4", "INDIA"],
  ["family", "dates_for_filing", "F2A", "CHINA-mainland born"],
  ["family", "final_action", "F4", "All Chargeability Areas Except Those Listed"],
];

console.log("CELL CHECK（首页和 /bulletin/2026-12/ 相同）");
for (const [group, chart, category, country] of samples) {
  const cell = dec[group][chart][category][country];
  const shown = cell.date ?? cell.raw;
  const found = monthCells.find(
    (item) =>
      item.attrs["data-group"] === group &&
      item.attrs["data-chart"] === chart &&
      item.attrs["data-category"] === category &&
      item.attrs["data-country"] === country,
  );
  const change = changes.changes[group][chart][category][country];
  if (!found || found.attrs["data-value"] !== shown) {
    fail(`抽查失败 ${category}/${country}`);
  }
  console.log(
    `${group}/${chart}/${category}/${country} | raw ${cell.raw} | date ${cell.date ?? "null"} | HTML ${found?.attrs["data-value"]} | ${found?.text} | status ${change.status} days ${change.days}`,
  );
}

const robots = read(path.join(dist, "robots.txt")).replace(/\n$/, "");
const expectedRobots = "User-agent: *\nAllow: /\nSitemap: https://utiao.com/sitemap.xml";
if (robots !== expectedRobots) fail(`robots.txt 不符合规格：\n${robots}`);

const sitemap = read(path.join(dist, "sitemap.xml"));
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const htmlLocs = routes
  .filter((route) => route !== "/404.html")
  .map((route) => `https://utiao.com${route}`)
  .sort();
const got = [...locs].sort();
if (JSON.stringify(got) !== JSON.stringify(htmlLocs)) {
  fail(`sitemap 和页面不一致\n页面 ${htmlLocs.join(" ")}\nsitemap ${got.join(" ")}`);
}
if (locs.some((loc) => !loc.endsWith("/") && !loc.endsWith(".xml"))) fail("sitemap 有未加斜杠的地址");
if (sitemap.includes("dol-perm") || sitemap.includes("eb5-fees") || sitemap.includes("2026-11-late")) {
  fail("sitemap 含有草稿");
}

for (const asset of ["favicon.ico", "icon.svg", "apple-touch-icon.png", "logo-512.png", "og-default.png", "_redirects", "_headers"]) {
  if (!files.some((file) => file.endsWith(asset))) fail(`dist 缺少 ${asset}`);
}

if (failures.length) {
  console.error(`\n${failures.length} 项核对失败：`);
  for (const message of failures) console.error(`- ${message}`);
  process.exit(1);
}
console.log(`核对通过：${htmlFiles.length} 个 HTML，排期格与 JSON 一致，草稿未进入 dist。`);
