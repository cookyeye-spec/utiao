import { categoriesFor, CHINA, COUNTRIES, categoryLabel, countryLabel } from "./categories";
import { monthLabel } from "./dates";

export interface Cell {
  raw: string;
  date: string | null;
}

export interface UscisChart {
  family: string;
  employment: string;
  source_url: string;
  note?: string | null;
  checked_at?: string;
  travel_state_gov_link_given_by_uscis?: string;
  uscis_page_last_updated?: string;
}

export interface Bulletin {
  month: string;
  source_url: string;
  fetched_at: string;
  source_file?: string;
  fetch_note?: string;
  uscis_filing_chart?: UscisChart | null;
  family: Record<string, Record<string, Record<string, Cell>>>;
  employment: Record<string, Record<string, Record<string, Cell>>>;
}

export interface ChangeCell {
  old_raw: string;
  new_raw: string;
  old_date: string | null;
  new_date: string | null;
  days: number | null;
  months_approx: number | null;
  status: string;
}

export interface ChangesFile {
  month: string;
  baseline?: string;
  summary?: Record<string, number>;
  changes: Record<string, Record<string, Record<string, Record<string, ChangeCell>>>>;
}

export interface LoadedMonth {
  id: string;
  bulletin: Bulletin;
  changes: ChangesFile | null;
  uscis: UscisChart | null;
}

export interface ViewCell {
  countryKey: string;
  extra: boolean;
  kind: "date" | "C" | "U" | "raw";
  text: string;
  dataValue: string;
  status: string | null;
  days: number | null;
  delta: string | null;
}

export interface ViewRow {
  label: string;
  gloss: string;
  categoryKey: string;
  cells: ViewCell[];
}

export interface TableModel {
  caption: string;
  rows: ViewRow[];
  countries: { key: string; label: string; extra: boolean }[];
}

export interface Highlight {
  text: string;
  status: string;
}

const KNOWN_COUNTRIES = new Set(COUNTRIES.map((country) => country.key));
const CHARTS = ["final_action", "dates_for_filing"] as const;
const GROUPS = ["employment", "family"] as const;

const bulletinFiles = import.meta.glob("../../data/bulletin-*.json", {
  eager: true,
  import: "default",
}) as Record<string, Bulletin>;

const changesFiles = import.meta.glob("../../data/changes-*.json", {
  eager: true,
  import: "default",
}) as Record<string, ChangesFile>;

const uscisFiles = import.meta.glob("../../data/uscis-filing-chart-*.json", {
  eager: true,
  import: "default",
}) as Record<string, UscisChart>;

function idFromFilename(path: string, prefix: string): string {
  const base = path.split("/").pop() ?? path;
  const match = base.match(new RegExp(`^${prefix}-(\\d{4}-\\d{2})\\.json$`));
  if (!match) throw new Error(`无法识别的数据文件名：${path}`);
  return match[1];
}

export function chartShort(value: string): "表A" | "表B" {
  if (value === "final_action") return "表A";
  if (value === "dates_for_filing") return "表B";
  throw new Error(`无法识别的表类型：${value}`);
}

export function chartLong(value: string): string {
  if (value === "final_action") return "最终裁定日（表A）";
  if (value === "dates_for_filing") return "递件日（表B）";
  throw new Error(`无法识别的表类型：${value}`);
}

function assertCell(cell: Cell, where: string) {
  if (!cell || typeof cell.raw !== "string" || cell.raw.length === 0) {
    throw new Error(`缺少 raw：${where}`);
  }
  if (cell.raw === "C" || cell.raw === "U") {
    if (cell.date !== null) throw new Error(`C/U 不应带日期：${where}`);
    return;
  }
  if (typeof cell.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(cell.date)) {
    throw new Error(`缺少 ISO 日期：${where}（raw ${cell.raw}）`);
  }
}

function validateBulletin(bulletin: Bulletin) {
  if (!bulletin.source_url) throw new Error(`${bulletin.month} 缺少 source_url`);
  if (!/^\d{4}-\d{2}-\d{2}/.test(bulletin.fetched_at ?? "")) {
    throw new Error(`${bulletin.month} 缺少 fetched_at`);
  }
  for (const group of GROUPS) {
    for (const chart of CHARTS) {
      const table = bulletin[group]?.[chart];
      if (!table) throw new Error(`${bulletin.month} 缺少 ${group}/${chart}`);
      for (const [category, countries] of Object.entries(table)) {
        for (const key of KNOWN_COUNTRIES) {
          if (!countries[key]) {
            throw new Error(`${bulletin.month} ${group}/${chart}/${category} 缺少 ${key}`);
          }
        }
        for (const [country, cell] of Object.entries(countries)) {
          assertCell(cell, `${bulletin.month} ${group}/${chart}/${category}/${country}`);
        }
      }
    }
  }
}

function countBulletinCells(bulletin: Bulletin): number {
  let count = 0;
  for (const group of GROUPS) {
    for (const chart of CHARTS) {
      for (const countries of Object.values(bulletin[group][chart])) {
        count += Object.keys(countries).length;
      }
    }
  }
  return count;
}

function countChangeCells(changes: ChangesFile): number {
  let count = 0;
  for (const group of Object.values(changes.changes ?? {})) {
    for (const chart of Object.values(group)) {
      for (const category of Object.values(chart)) count += Object.keys(category).length;
    }
  }
  return count;
}

function assertChangesAlign(bulletin: Bulletin, changes: ChangesFile) {
  const bulletinCount = countBulletinCells(bulletin);
  const changeCount = countChangeCells(changes);
  if (bulletinCount !== changeCount) {
    throw new Error(
      `${bulletin.month} 排期有 ${bulletinCount} 格，对比文件有 ${changeCount} 格`,
    );
  }
  const statusCounts: Record<string, number> = {};
  for (const group of GROUPS) {
    for (const chart of CHARTS) {
      for (const [category, countries] of Object.entries(bulletin[group][chart])) {
        for (const [country, cell] of Object.entries(countries)) {
          const change = changes.changes?.[group]?.[chart]?.[category]?.[country];
          const where = `${bulletin.month} ${group}/${chart}/${category}/${country}`;
          if (!change) throw new Error(`对比文件缺少 ${where}`);
          if (change.new_raw !== cell.raw || (change.new_date ?? null) !== (cell.date ?? null)) {
            throw new Error(`对比文件与排期不一致：${where}`);
          }
          statusCounts[change.status] = (statusCounts[change.status] ?? 0) + 1;
        }
      }
    }
  }
  for (const [status, count] of Object.entries(changes.summary ?? {})) {
    if (typeof count === "number" && statusCounts[status] !== count) {
      throw new Error(
        `${bulletin.month} summary.${status}=${count}，实际 ${statusCounts[status] ?? 0}`,
      );
    }
  }
}

function loadAll(): LoadedMonth[] {
  const changesByMonth = new Map<string, ChangesFile>();
  for (const [path, data] of Object.entries(changesFiles)) {
    const id = idFromFilename(path, "changes");
    if (data.month !== id) throw new Error(`${path} 的 month 是 ${data.month}`);
    changesByMonth.set(id, data);
  }
  const uscisByMonth = new Map<string, UscisChart>();
  for (const [path, data] of Object.entries(uscisFiles)) {
    uscisByMonth.set(idFromFilename(path, "uscis-filing-chart"), data);
  }

  const months: LoadedMonth[] = [];
  for (const [path, bulletin] of Object.entries(bulletinFiles)) {
    const id = idFromFilename(path, "bulletin");
    if (bulletin.month !== id) throw new Error(`${path} 的 month 是 ${bulletin.month}`);
    validateBulletin(bulletin);
    const changes = changesByMonth.get(id) ?? null;
    if (changes) assertChangesAlign(bulletin, changes);
    const standalone = uscisByMonth.get(id) ?? null;
    const embedded = bulletin.uscis_filing_chart ?? null;
    if (standalone && embedded) {
      if (standalone.family !== embedded.family || standalone.employment !== embedded.employment) {
        throw new Error(`${id} 的 USCIS 指定在两份文件里不一致`);
      }
    }
    const uscis = standalone ?? embedded;
    if (uscis) {
      chartShort(uscis.family);
      chartShort(uscis.employment);
      if (!uscis.source_url) throw new Error(`${id} 的 USCIS 链接缺失`);
    }
    months.push({ id, bulletin, changes, uscis });
  }
  months.sort((a, b) => a.id.localeCompare(b.id));
  if (months.length === 0) throw new Error("data/ 里没有 bulletin-YYYY-MM.json");
  return months;
}

let cache: LoadedMonth[] | null = null;

export function getMonths(): LoadedMonth[] {
  if (!cache) cache = loadAll();
  return cache;
}

export function latestMonth(): LoadedMonth {
  const months = getMonths();
  return months[months.length - 1];
}

export function getMonth(id: string): LoadedMonth {
  const found = getMonths().find((month) => month.id === id);
  if (!found) throw new Error(`没有 ${id} 的排期`);
  return found;
}

export function neighbors(id: string): { prev: LoadedMonth | null; next: LoadedMonth | null } {
  const months = getMonths();
  const index = months.findIndex((month) => month.id === id);
  return {
    prev: index > 0 ? months[index - 1] : null,
    next: index >= 0 && index < months.length - 1 ? months[index + 1] : null,
  };
}

export function bulletinMeta(loaded: LoadedMonth): string {
  const parts = [`本站更新：${loaded.bulletin.fetched_at.slice(0, 10)}`];
  if (loaded.uscis) {
    parts.push(
      `USCIS 本月职业类用 ${chartShort(loaded.uscis.employment)}，亲属类用 ${chartShort(loaded.uscis.family)}`,
    );
  }
  return parts.join(" · ");
}

export function bulletinH1(id: string): string {
  return `${monthLabel(id)}美国移民排期（Visa Bulletin 中文版）`;
}

function valueOf(cell: Cell): { kind: ViewCell["kind"]; text: string; dataValue: string } {
  if (cell.raw === "C") return { kind: "C", text: "C", dataValue: "C" };
  if (cell.raw === "U") return { kind: "U", text: "U", dataValue: "U" };
  if (cell.date) return { kind: "date", text: cell.date, dataValue: cell.date };
  return { kind: "raw", text: cell.raw, dataValue: cell.raw };
}

/** 表格里的变化：用 status 和 days，不把 months_approx 折算成「X 个月」。 */
export function deltaText(status: string, days: number | null): string {
  if (status === "unchanged") return "— 不变";
  if (status === "advanced") return days == null ? "▲ 前进" : `▲ 前进 ${days} 天`;
  if (status === "retrogressed") return days == null ? "▼ 倒退" : `▼ 倒退 ${days} 天`;
  return "↔ 状态变化";
}

function columnsFor(
  table: Record<string, Record<string, Cell>>,
  categoryKeys: string[],
): { key: string; label: string; extra: boolean }[] {
  const present = new Set<string>();
  for (const key of categoryKeys) {
    for (const country of Object.keys(table[key] ?? {})) present.add(country);
  }
  const columns = COUNTRIES.filter((country) => present.has(country.key));
  for (const key of present) {
    if (!KNOWN_COUNTRIES.has(key)) columns.push({ key, label: key, extra: false });
  }
  return columns;
}

export function buildTable(
  loaded: LoadedMonth,
  group: "employment" | "family",
  chart: "final_action" | "dates_for_filing",
): TableModel {
  const table = loaded.bulletin[group][chart];
  const used = new Set<string>();
  const defs: { label: string; gloss: string; key: string }[] = [];
  for (const category of categoriesFor(group)) {
    const key = category.keys.find((candidate) => table[candidate]);
    if (!key) continue;
    used.add(key);
    defs.push({ label: category.label, gloss: category.gloss, key });
  }
  for (const key of Object.keys(table)) {
    if (!used.has(key)) defs.push({ label: key, gloss: "", key });
  }
  const countries = columnsFor(table, defs.map((row) => row.key));
  const rows: ViewRow[] = defs.map((row) => ({
    label: row.label,
    gloss: row.gloss,
    categoryKey: row.key,
    cells: countries.map((country) => {
      const cell = table[row.key]?.[country.key];
      if (!cell) {
        throw new Error(`缺少 ${loaded.id} ${group}/${chart}/${row.key}/${country.key}`);
      }
      const value = valueOf(cell);
      const change = loaded.changes?.changes?.[group]?.[chart]?.[row.key]?.[country.key] ?? null;
      return {
        countryKey: country.key,
        extra: country.extra,
        kind: value.kind,
        text: value.text,
        dataValue: value.dataValue,
        status: change?.status ?? null,
        days: change?.days ?? null,
        delta: change ? deltaText(change.status, change.days) : null,
      };
    }),
  }));
  const groupLabel = group === "employment" ? "职业移民" : "亲属移民";
  return {
    caption: `${monthLabel(loaded.id)}${groupLabel}${chartLong(chart)}`,
    rows,
    countries,
  };
}

interface FlatChange {
  group: "employment" | "family";
  chart: "final_action" | "dates_for_filing";
  categoryKey: string;
  countryKey: string;
  cell: ChangeCell;
}

function collectChanges(loaded: LoadedMonth): FlatChange[] {
  if (!loaded.changes) return [];
  const items: FlatChange[] = [];
  for (const group of GROUPS) {
    for (const chart of CHARTS) {
      const table = loaded.changes.changes?.[group]?.[chart] ?? {};
      for (const category of categoriesFor(group)) {
        const key = category.keys.find((candidate) => table[candidate]);
        if (!key) continue;
        for (const country of COUNTRIES) {
          const cell = table[key]?.[country.key];
          if (cell) items.push({ group, chart, categoryKey: key, countryKey: country.key, cell });
        }
      }
    }
  }
  return items;
}

function untilText(cell: ChangeCell): string {
  if (cell.new_date) return cell.new_date;
  if (cell.new_raw === "C") return "C（当前）";
  if (cell.new_raw === "U") return "U（不可用）";
  return cell.new_raw;
}

function formatHighlight(item: FlatChange): string {
  const phrase =
    item.cell.status === "unchanged"
      ? "不变"
      : item.cell.status === "advanced"
        ? item.cell.days == null
          ? "前进"
          : `前进 ${item.cell.days} 天`
        : item.cell.status === "retrogressed"
          ? item.cell.days == null
            ? "倒退"
            : `倒退 ${item.cell.days} 天`
          : "状态变化";
  const arrow =
    item.cell.status === "advanced" ? "▲" : item.cell.status === "retrogressed" ? "▼" : item.cell.status === "unchanged" ? "—" : "↔";
  return `${categoryLabel(item.group, item.categoryKey)} ${countryLabel(item.countryKey)} ${chartShort(item.chart)} ${arrow} ${phrase}，至 ${untilText(item.cell)}`;
}

export function highlightsFor(loaded: LoadedMonth): Highlight[] {
  if (!loaded.changes) {
    return [{ text: "与上月的对比还没有数据，表内只列本月数字。", status: "missing" }];
  }
  const moved = collectChanges(loaded).filter((item) => item.cell.status !== "unchanged");
  if (moved.length === 0) {
    return [{ text: "本月中国大陆各类别排期均未变动。", status: "unchanged" }];
  }
  const sorted = [...moved].sort(
    (a, b) => Math.abs(b.cell.days ?? -1) - Math.abs(a.cell.days ?? -1),
  );
  const picked: FlatChange[] = [];
  const push = (item: FlatChange | undefined) => {
    if (!item || picked.includes(item)) return;
    picked.push(item);
  };
  push(sorted[0]);
  const china = sorted.filter((item) => item.countryKey === CHINA);
  push(china.find((item) => item.group === "employment") ?? china[0]);
  for (const item of sorted) {
    if (picked.length >= 3) break;
    push(item);
  }
  return picked.slice(0, 3).map((item) => ({
    text: formatHighlight(item),
    status: item.cell.status,
  }));
}

function cellText(cell: Cell | undefined): string {
  if (!cell) return "（数据缺失）";
  if (cell.raw === "C") return "C（当前）";
  if (cell.raw === "U") return "U（不可用）";
  return cell.date ?? cell.raw;
}

function shortChange(change: ChangeCell | null): string {
  if (!change) return "";
  if (change.status === "unchanged") return "（不变）";
  if (change.status === "advanced") {
    return change.days == null ? "（前进）" : `（前进 ${change.days} 天）`;
  }
  if (change.status === "retrogressed") {
    return change.days == null ? "（倒退）" : `（倒退 ${change.days} 天）`;
  }
  return "（状态变化）";
}

export function archiveBlurb(loaded: LoadedMonth): string {
  const eb2 = loaded.bulletin.employment.final_action["2nd"]?.[CHINA];
  const eb3 = loaded.bulletin.employment.final_action["3rd"]?.[CHINA];
  const change2 = loaded.changes?.changes.employment?.final_action?.["2nd"]?.[CHINA] ?? null;
  const change3 = loaded.changes?.changes.employment?.final_action?.["3rd"]?.[CHINA] ?? null;
  return `中国大陆 EB-2 表A ${cellText(eb2)}${shortChange(change2)}，EB-3 表A ${cellText(eb3)}${shortChange(change3)}`;
}

export function homeDescription(loaded: LoadedMonth): string {
  const label = monthLabel(loaded.id);
  return `${label}美国移民排期表：职业移民 EB-1 至 EB-5、亲属移民 F1–F4 的最终裁定日（表A）与递件日（表B），中国大陆与其他国家分列，附与上月对比。`;
}

export function monthDescription(loaded: LoadedMonth): string {
  const points = highlightsFor(loaded)
    .slice(0, 2)
    .map((item) => item.text)
    .join("；");
  const tail = `查看 ${monthLabel(loaded.id)} EB、F 类别表A/表B 完整排期和变化。`;
  return points ? `${points}。${tail}` : tail;
}

export function groupedByYear(months: LoadedMonth[]): { year: string; months: LoadedMonth[] }[] {
  const desc = [...months].sort((a, b) => b.id.localeCompare(a.id));
  const groups: { year: string; months: LoadedMonth[] }[] = [];
  for (const month of desc) {
    const year = month.id.slice(0, 4);
    const last = groups[groups.length - 1];
    if (!last || last.year !== year) groups.push({ year, months: [month] });
    else last.months.push(month);
  }
  return groups;
}
