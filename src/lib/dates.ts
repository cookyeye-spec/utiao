export function asDateString(value: string | Date | undefined | null): string | null {
  if (value == null) return null;
  if (typeof value === "string") return value;
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) return null;
  const year = value.getUTCFullYear();
  const month = String(value.getUTCMonth() + 1).padStart(2, "0");
  const day = String(value.getUTCDate()).padStart(2, "0");
  if (
    value.getUTCHours() === 0 &&
    value.getUTCMinutes() === 0 &&
    value.getUTCSeconds() === 0 &&
    value.getUTCMilliseconds() === 0
  ) {
    return `${year}-${month}-${day}`;
  }
  return value.toISOString();
}

export function monthLabel(yearMonth: string): string {
  const match = yearMonth.match(/^(\d{4})-(\d{2})$/);
  if (!match) return yearMonth;
  return `${match[1]}年${Number(match[2])}月`;
}

export function isoDay(value: string | undefined | null): string | null {
  if (!value) return null;
  const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : null;
}

/** 正文日期。没有时间就不补钟点，也不补 PT。 */
export function chineseDate(value: string | null | undefined): string {
  if (!value) return "";
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);
  if (!match) return value;
  let text = `${match[1]}年${Number(match[2])}月${Number(match[3])}日`;
  if (match[4]) {
    text += ` ${match[4]}:${match[5]}`;
    if (value.includes("-08:00") || value.includes("-07:00")) text += " PT";
  }
  return text;
}

export function shortRange(start: string | null, end: string | null): string | null {
  if (!start || !end) return null;
  const a = start.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const b = end.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!a || !b) return null;
  return `${Number(a[2])}.${Number(a[3])}–${Number(b[2])}.${Number(b[3])}`;
}

export function weekLabel(slug: string, start: string | null, end: string | null): string {
  const range = shortRange(start, end);
  const iso = slug.match(/^(\d{4})-w(\d{2})$/i);
  if (iso) {
    const week = Number(iso[2]);
    return range ? `第${week}周（${range}）` : `第${week}周`;
  }
  return range ?? slug;
}
