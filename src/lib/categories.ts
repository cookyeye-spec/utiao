export interface Category {
  label: string;
  gloss: string;
  /** 要点和归档用的完整称呼。表格里 label 较短，避免在窄列里把词拆开。 */
  full?: string;
  keys: string[];
}

export const CHINA = "CHINA-mainland born";
export const ROW = "All Chargeability Areas Except Those Listed";

export const COUNTRIES: { key: string; label: string; extra: boolean }[] = [
  { key: CHINA, label: "中国大陆", extra: false },
  { key: "INDIA", label: "印度", extra: true },
  { key: "MEXICO", label: "墨西哥", extra: true },
  { key: "PHILIPPINES", label: "菲律宾", extra: true },
  { key: ROW, label: "其他国家", extra: false },
];

export const FAMILY: Category[] = [
  { label: "F1", gloss: "公民的未婚成年子女", keys: ["F1"] },
  { label: "F2A", gloss: "永久居民的配偶和未成年子女", keys: ["F2A"] },
  { label: "F2B", gloss: "永久居民的未婚成年子女", keys: ["F2B"] },
  { label: "F3", gloss: "公民的已婚子女", keys: ["F3"] },
  { label: "F4", gloss: "公民的兄弟姐妹", keys: ["F4"] },
];

export const EMPLOYMENT: Category[] = [
  { label: "EB-1", gloss: "杰出人才等", keys: ["1st"] },
  { label: "EB-2", gloss: "高学历或特殊能力", keys: ["2nd"] },
  { label: "EB-3", gloss: "熟练工人与专业人员", keys: ["3rd"] },
  { label: "EB-3 其他工人", gloss: "非熟练工人", keys: ["Other Workers"] },
  { label: "EB-4", gloss: "特殊移民", keys: ["4th"] },
  { label: "EB-4", gloss: "宗教工作者", full: "EB-4 宗教工作者", keys: ["Certain Religious Workers"] },
  {
    label: "EB-5 未预留",
    gloss: "",
    keys: [
      "5th Unreserved (including C5, T5, I5, R5, NU, RU)",
      "5th Unreserved (including C5, T5, I5, R5)",
    ],
  },
  {
    label: "EB-5 乡村",
    gloss: "预留 20%",
    full: "EB-5 预留 · 乡村",
    keys: [
      "5th Set Aside: Rural (20%, including NR, RR)",
      "5th Set Aside: (Rural: NR, RR - 20%)",
    ],
  },
  {
    label: "EB-5 高失业",
    gloss: "预留 10%",
    full: "EB-5 预留 · 高失业",
    keys: [
      "5th Set Aside: High Unemployment (10%, including NH, RH)",
      "5th Set Aside: (High Unemployment: NH, RH - 10%)",
    ],
  },
  {
    label: "EB-5 基建",
    gloss: "基础设施 · 2%",
    full: "EB-5 预留 · 基础设施",
    keys: [
      "5th Set Aside: Infrastructure (2%, including RI)",
      "5th Set Aside: (Infrastructure: RI - 2%)",
    ],
  },
];

export function categoriesFor(group: "employment" | "family"): Category[] {
  return group === "employment" ? EMPLOYMENT : FAMILY;
}

export function countryLabel(key: string): string {
  return COUNTRIES.find((country) => country.key === key)?.label ?? key;
}

export function categoryLabel(group: "employment" | "family", key: string): string {
  const found = categoriesFor(group).find((category) => category.keys.includes(key));
  return found?.full ?? found?.label ?? key;
}
