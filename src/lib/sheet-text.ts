import type { Cells, Formats } from "./sheet/engine";

/** Lists and tables written as plain lines, so they fit in one cell of a workbook. Reading undoes writing. */
export const writeMap = (map: Record<string, string> | undefined) => Object.entries(map ?? {}).map(([k, v]) => `${k}: ${v}`).join("\n");
/** "B6: =SUM(B2:B5)" per line. Returns the first line that cannot be read. */
export function readMap(text: string): { map: Record<string, string>; bad?: string } {
  const map: Record<string, string> = {};
  for (const raw of lines(text)) {
    const m = /^([A-Za-z][A-Za-z0-9]*)\s*:\s?(.*)$/.exec(raw);
    if (!m) return { map, bad: raw };
    map[m[1]] = m[2];
  }
  return { map };
}
/** The same for cell addresses, which may be typed in lower case. */
export function readCells(text: string): { map: Cells; bad?: string } {
  const { map, bad } = readMap(text);
  const wrong = Object.keys(map).find((k) => !/^[A-Za-z][1-9]\d{0,2}$/.test(k));
  return { map: Object.fromEntries(Object.entries(map).map(([k, v]) => [k.toUpperCase(), v])), bad: bad ?? (wrong && `${wrong}: ${map[wrong]}`) };
}
export const readFormats = (text: string) => readCells(text) as { map: Formats; bad?: string };
export const lines = (text: string) => text.split(/\r?\n/).filter((l) => l.trim() !== "");
/** ya, yes, true, x, and 1 mean yes. Empty and anything else mean no. */
export const readYes = (text: string) => /^(ya|y|yes|true|x|1|benar)$/i.test(text.trim());
