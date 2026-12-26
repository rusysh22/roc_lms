/** The learner's ninja: one string such as "ink.green.calm.fx.tan.forest.none". */
export const parts = {
  mask: ["ink", "forest", "blue", "red", "plum", "snow"],
  band: ["green", "amber", "red", "blue", "snow", "ink"],
  eyes: ["calm", "sharp", "happy", "wink", "cyber"],
  emblem: ["equals", "fx", "sum", "hash", "dollar", "percent"],
  skin: ["light", "tan", "brown", "deep"],
  bg: ["forest", "green", "blue", "amber", "red", "teal"],
  gear: ["none", "shuriken", "scroll", "katana", "headset", "crown"],
} as const;
export type Part = keyof typeof parts;
export type NinjaLook = { [K in Part]: (typeof parts)[K][number] };
export const partNames = Object.keys(parts) as Part[];
export const emblems: Record<NinjaLook["emblem"], string> = { equals: "=", fx: "fx", sum: "\u03a3", hash: "#", dollar: "$", percent: "%" };
/** Better gear is earned by levelling up. */
export const gearLevel: Record<NinjaLook["gear"], number> = { none: 1, shuriken: 1, scroll: 2, katana: 3, headset: 4, crown: 6 };
export const rankLevels = [1, 2, 4, 6, 9, 13];
export const rankAt = (level: number) => rankLevels.findLastIndex((n) => level >= n);

export const packNinja = (n: NinjaLook) => partNames.map((p) => n[p]).join(".");
export function parseNinja(text: string | null | undefined): NinjaLook | null {
  const list = text?.split(".") ?? [];
  if (list.length !== partNames.length || !partNames.every((p, i) => (parts[p] as readonly string[]).includes(list[i]))) return null;
  return Object.fromEntries(partNames.map((p, i) => [p, list[i]])) as NinjaLook;
}
/** Everyone has a ninja from the first day, always the same one for the same account. */
export function defaultNinja(seed: string): NinjaLook {
  let h = 7;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const look = Object.fromEntries(partNames.map((p) => {
    h = (h * 1103515245 + 12345) >>> 0;
    return [p, parts[p][(h >>> 8) % parts[p].length]];
  })) as NinjaLook;
  return fix({ ...look, gear: "none" });
}
/** A mask and a band in the same colour would hide each other. */
export const fix = (n: NinjaLook): NinjaLook => ((n.mask as string) === n.band ? { ...n, band: n.band === "amber" ? "snow" : "amber" } : n);
export const ninjaOf = (user: { id: string; avatar: string | null }) => parseNinja(user.avatar) ?? defaultNinja(user.id);
