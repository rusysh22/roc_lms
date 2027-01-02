import { isIP } from "node:net";

/** What the security page keeps an eye on. */
export const guardKinds = ["login", "limit", "ownerNew", "owner", "studio", "hook", "file", "cert", "probe"] as const;
export type GuardKind = (typeof guardKinds)[number];

/** The address without its last part: enough to see where something came from, not who it was. */
export function netOf(ip: string) {
  const v4 = ip.replace(/^::ffff:/i, "");
  if (isIP(v4) === 4) return `${v4.split(".").slice(0, 3).join(".")}.*`;
  if (isIP(ip) !== 6) return "";
  const [head, tail] = ip.toLowerCase().split("::");
  const left = head ? head.split(":") : [], right = tail ? tail.split(":") : [];
  const all = tail === undefined ? left : [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
  return `${all.slice(0, 3).map((x) => x.replace(/^0+(?=.)/, "")).join(":")}:*`;
}

/** Doors that only a scanner knocks on. This site has none of them. */
export const probeDoor = (path: string) => (/\.env/i.test(path) ? "env" : /\.git/i.test(path) ? "git" : /wp-|wordpress|xmlrpc/i.test(path) ? "wordpress" : /\.php/i.test(path) ? "php" : "other");

export type Level = "bad" | "wait";
export type FindingKey = "account" | "source" | "logins" | "ownerNew" | "studio" | "hook" | "cert" | "shared";
export type Finding = { key: FindingKey; level: Level; n: number };
/** Numbers of the last 24 hours, except shared accounts and new places of the owner, which look at 7 days. */
export type Facts = { logins: number; worstAccount: number; worstSource: number; ownerNew: number; studio: number; hook: number; worstCert: number; shared: number };
const rules: [FindingKey, keyof Facts, number, Level][] = [
  ["account", "worstAccount", 10, "bad"], ["source", "worstSource", 20, "bad"], ["ownerNew", "ownerNew", 1, "wait"], ["logins", "logins", 30, "wait"],
  ["studio", "studio", 3, "wait"], ["hook", "hook", 1, "wait"], ["cert", "worstCert", 30, "wait"], ["shared", "shared", 1, "wait"],
];
/** Turns counts into the few things worth looking at, the serious ones first. */
export const judge = (f: Facts): Finding[] => rules.filter(([, from, min]) => f[from] >= min).map(([key, from, , level]) => ({ key, level, n: f[from] }));
