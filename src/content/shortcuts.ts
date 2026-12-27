import type { L } from "./types";

/**
 * Shortcuts for Excel on Windows, sorted by purpose. The keys themselves live in shortcut-keys.ts, which only the server reads.
 * "+" means together, "," means one after another. `solo` ones belong to the browser, so they are listed but not trained.
 */
export type Shortcut = { keys: string; what: L; solo?: true };
export const shortcutGroups = ["formula", "move", "select", "edit", "format", "data", "ribbon", "file"] as const;
export type ShortcutGroup = (typeof shortcutGroups)[number];

export const groupNames: Record<ShortcutGroup, { title: L; about: L }> = {
  formula: { title: { id: "Rumus", en: "Formulas" }, about: { id: "Menulis dan memeriksa rumus", en: "Write and check formulas" } },
  move: { title: { id: "Pindah cepat", en: "Move fast" }, about: { id: "Melompat di lembar yang besar", en: "Jump around large sheets" } },
  select: { title: { id: "Memilih", en: "Select" }, about: { id: "Blok data tanpa mouse", en: "Mark data without a mouse" } },
  edit: { title: { id: "Mengisi dan mengubah", en: "Fill and edit" }, about: { id: "Salin, tempel, dan isi", en: "Copy, paste, and fill" } },
  format: { title: { id: "Format", en: "Format" }, about: { id: "Rapikan angka dan sel", en: "Tidy numbers and cells" } },
  data: { title: { id: "Data, Pivot, grafik", en: "Data, Pivot, charts" }, about: { id: "Tabel, filter, dan grafik", en: "Tables, filters, and charts" } },
  ribbon: { title: { id: "Jurus Alt", en: "Alt moves" }, about: { id: "Tekan satu per satu, bukan bersamaan", en: "Press one by one, not together" } },
  file: { title: { id: "Berkas dan jendela", en: "Files and windows" }, about: { id: "Simpan, cetak, dan sheet baru", en: "Save, print, and new sheets" } },
};
/** What the browser gets. A locked row has no keys, because they were never sent. */
export type ShortcutRow = Omit<Shortcut, "keys"> & { keys: string | null };
export const isGroup = (v: string): v is ShortcutGroup => (shortcutGroups as readonly string[]).includes(v);
/** Several keys together make one step, a ribbon path has many steps. */
export const stepsOf = (keys: string) => keys.split(", ").map((step) => step.split(" + "));

const codes: Record<string, string> = { "=": "Equal", "-": "Minus", ";": "Semicolon", "`": "Backquote", "↓": "ArrowDown", "↑": "ArrowUp", "→": "ArrowRight", "←": "ArrowLeft", Space: "Space", Enter: "Enter", Home: "Home", End: "End", PageDown: "PageDown", PageUp: "PageUp" };
const codeOf = (key: string) => codes[key] ?? (/^[A-Z]$/.test(key) ? `Key${key}` : /^\d$/.test(key) ? `Digit${key}` : key);
type Press = { code: string; key: string; ctrlKey: boolean; shiftKey: boolean; altKey: boolean; metaKey: boolean };
export const isModifier = (key: string) => ["Control", "Shift", "Alt", "Meta", "AltGraph"].includes(key);
/** Does this key press complete the step? Letters also match by name, for other keyboard layouts. */
export function hits(step: string[], e: Press) {
  const main = step.at(-1)!;
  if (main === "Alt") return e.key === "Alt";
  const has = (k: string) => step.length > 1 && step.includes(k);
  if ((e.ctrlKey || e.metaKey) !== has("Ctrl") || e.shiftKey !== has("Shift") || e.altKey !== has("Alt")) return false;
  return e.code === codeOf(main) || (/^[A-Z]$/.test(main) && e.key.toUpperCase() === main) || (e.code === `Numpad${{ Enter: "Enter", "-": "Subtract" }[main] ?? "?"}`);
}
