import { tokenize } from "./parser";

/** Which part of an address stays put when the formula is copied. */
export type Lock = "both" | "row" | "col" | "free";
const order: Lock[] = ["free", "both", "row", "col"];
const stateOf = (ref: string): Lock => (/^\$[A-Z]+\$/i.test(ref) ? "both" : /^\$/.test(ref) ? "col" : ref.includes("$") ? "row" : "free");
const write = (ref: string, lock: Lock) => {
  const [, c, r] = /^\$?([A-Z]+)\$?(\d+)$/i.exec(ref)!;
  return `${lock === "both" || lock === "col" ? "$" : ""}${c.toUpperCase()}${lock === "both" || lock === "row" ? "$" : ""}${r}`;
};
/** What F4 does in Excel: moves the address at the caret to its next lock. A range changes as one. */
export function cycleLock(text: string, caret: number) {
  if (!text.startsWith("=")) return null;
  const toks = tokenize(text.slice(1), true);
  for (let i = 0; i < toks.length; i++) {
    if (toks[i].t !== "ref" || !/\d$/.test(toks[i].s)) continue;
    const pair = toks[i + 1]?.s === ":" && toks[i + 2]?.t === "ref" ? toks[i + 2] : null;
    const [from, to] = [toks[i].from + 1, (pair ?? toks[i]).to + 1];
    if (caret >= from && caret <= to) {
      const lock = order[(order.indexOf(stateOf(toks[i].s)) + 1) % order.length];
      const ref = [toks[i], pair].filter((t) => t !== null).map((t) => write(t.s, lock)).join(":");
      return { text: text.slice(0, from) + ref + text.slice(to), from, to: from + ref.length, ref, lock };
    }
    if (pair) i += 2;
  }
  return null;
}
