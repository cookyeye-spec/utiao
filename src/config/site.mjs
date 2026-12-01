/**
 * 油条网站点偏好。
 * 设计规格 v1.1 里除站名以外、当时还没拍板的项目，都按推荐默认值写在这里。
 * 要改默认表、默认国家、配色、联系邮箱或统计，只改这个文件。
 */
export const site = {
  name: "油条网",
  fullName: "油条网 · 美国移民排期中文站",
  logoText: "油条网",
  // 顶栏小字。长名称用 fullName。
  tagline: "美国移民排期中文站",
  domainLabel: "utiao",
  slogan: "每月排期，一条一条讲清楚。",
  url: "https://utiao.com",
  lang: "zh-Hans",
  ogLocale: "zh_CN",
  email: "hello@utiao.com",
  byline: "油条网",
  disclaimer:
    "本站数据整理自美国国务院 Visa Bulletin，以官方原文为准。本站内容不构成法律建议。",
  aboutDescription:
    "油条网是美国移民排期中文站，把美国国务院每月签证排期（Visa Bulletin）的最终裁定日和递件日整理成中文表格，供查阅。数据以官方原文为准，不构成法律建议。",

  // 首页就是本月排期总览，不做门户式首页。
  homepage: "current-month",
  // 默认打开最终裁定日（表A），不跟随 USCIS 当月指定自动切换。
  defaultChart: "final",
  // 已定：手机、平板两列（中国大陆 + 其他国家，可展开）；桌面 ≥1024 默认 5 国，中国大陆列高亮。
  countries: {
    phone: "compact",
    tablet: "compact",
    desktop: "all",
  },
  // 表格里的日期用 ISO：2021-01-01。
  tableDateFormat: "iso",
  // 只做简体，不输出 hreflang。
  hreflang: false,
  // 周报：周一至周日为一期，下周一早上（美西时间）发布。这里只作说明，站点不排程。
  weeklyCadence: "周一至周日为一期，下周一早上（美西时间）发布",
  // 历史数据希望从 2015 年 10 月补起。没有 JSON 的月份不会生成页面。
  historyStart: "2015-10",
  // 无 cookie 统计。token 为空时不插入脚本。接入 Cloudflare Web Analytics 后把 token 填上，
  // 并在 public/_headers 的 script-src 里放行 https://static.cloudflareinsights.com。
  analytics: {
    provider: "cloudflare-web-analytics",
    token: "",
  },
  ads: false,
  newsletter: false,
  comments: false,
  searchConsoles: ["google-search-console", "bing-webmaster"],
  social: false,
  newsPageSize: 20,

  colors: {
    primary: "#0F5E6E",
    primarySoft: "#E6F1F3",
    text: "#1F2933",
    muted: "#5F6B76",
    border: "#E3E7EB",
    bg: "#FFFFFF",
    bgSoft: "#F7F9FA",
    advance: "#1E8E3E",
    // #1E8E3E 白底对比度 4.21:1，不够 WCAG AA 的 4.5:1。小字和徽标用 advanceInk（4.53:1）。
    advanceInk: "#1D883C",
    retrogress: "#C5221F",
    // 规格里的「不变」灰 #8A949E 白底只有 3.08:1。小字改用 muted（#5F6B76，5.45:1）。
    unchanged: "#8A949E",
    flash: "#B45309",
  },
};
