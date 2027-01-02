import { describe, expect, it } from "vitest";
import { guardKinds, judge, netOf, probeDoor } from "@/lib/guard";
import { heatOf, leadQuery, nextLeadSort, readLeadFilters, scoreOf, signalKeys, signals } from "@/lib/leads";
import { campaignLink, channelName, deviceKind, isBot, originOf, pageOf, readOrigin, readRange } from "@/lib/traffic";

const home = "excelhackacademy.com";
const source = (ref: string) => originOf({ ref }, home).source;
describe("where a visit came from", () => {
  it("believes the link first, then the paid click, then the last page", () => {
    expect(originOf({ source: "IG", medium: "Story", campaign: "Promo Januari!", ref: "https://www.google.com/" }, home)).toEqual({ source: "instagram", medium: "story", campaign: "promo-januari" });
    expect(originOf({ click: "gclid", ref: "https://www.instagram.com/" }, home)).toEqual({ source: "google", medium: "ads", campaign: "" });
    expect(source("https://l.instagram.com/?u=x")).toBe("instagram");
    expect(source("https://www.google.co.id/")).toBe("google");
    expect(source("https://t.co/abc")).toBe("x");
    expect(source("https://www.kampus.ac.id/blog")).toBe("kampus.ac.id");
  });
  it("counts our own pages, signing in with Google, and odd addresses as direct", () => {
    for (const ref of ["", `https://${home}/id`, "https://accounts.google.com/signin", "not an address"]) expect(source(ref), ref).toBe("direct");
  });
  it("is not fooled by lookalikes", () => expect(source("https://notgoogle.com/")).toBe("notgoogle.com"));
  it("makes a link that it can read back", () => {
    const url = new URL(campaignLink("https://x.test", "/id/pricing", { source: "tiktok", medium: "post", campaign: "Pivot Gratis" }));
    expect(url.href).toBe("https://x.test/id/pricing?utm_source=tiktok&utm_medium=post&utm_campaign=pivot-gratis");
    const q = url.searchParams;
    expect(originOf({ source: q.get("utm_source")!, medium: q.get("utm_medium")!, campaign: q.get("utm_campaign")! }, home)).toEqual({ source: "tiktok", medium: "post", campaign: "pivot-gratis" });
  });
  it("reads only a whole origin from the database, and names it", () => {
    expect(readOrigin(null)).toBeNull();
    expect(readOrigin({ medium: "ads" })).toBeNull();
    expect(readOrigin({ source: "google", medium: 3 })).toEqual({ source: "google", medium: "", campaign: "" });
    expect([channelName("tiktok", {}), channelName("google", {}), channelName("kampus.ac.id", {}), channelName("direct", { direct: "Langsung" })]).toEqual(["TikTok", "Google", "kampus.ac.id", "Langsung"]);
  });
});
describe("what was opened", () => {
  const known = (section: string, slug: string) => section === "courses" && slug === "dasar";
  it("drops the language, private parts, and made-up addresses", () => {
    expect(pageOf("/id", known)).toBe("/");
    expect(pageOf("/en/courses/dasar?x=1", known)).toBe("/courses/dasar");
    expect(pageOf("/id/courses/palsu", known)).toBe("/courses");
    expect(pageOf("/id/certificate/EH-123", known)).toBe("/certificate");
    expect(pageOf("/id/orders/EH99", known)).toBe("/orders");
    for (const p of ["/id/admin/analytics", "/id/apa-saja", "/api/me", "x"]) expect(pageOf(p, known), p).toBeNull();
  });
  it("tells robots and devices apart", () => {
    const phone = "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36";
    expect([isBot(""), isBot("Googlebot/2.1"), isBot("curl/8"), isBot(phone)]).toEqual([true, true, true, false]);
    expect([deviceKind(phone), deviceKind("Mozilla/5.0 (iPad; CPU OS 17)"), deviceKind("Mozilla/5.0 (Linux; Android 14; SM-X710)"), deviceKind("Mozilla/5.0 (Windows NT 10.0)")]).toEqual(["phone", "tablet", "tablet", "computer"]);
  });
  it("reads only the ranges it offers", () => expect([readRange("7"), readRange("90"), readRange("999"), readRange(["7"]), readRange(undefined)]).toEqual([7, 90, 30, 30, 30]));
});
describe("leads", () => {
  it("score from 0 to 100", () => {
    expect(Object.values(signals).reduce((a, b) => a + b, 0)).toBe(100);
    expect(scoreOf(Object.fromEntries(signalKeys.map((k) => [k, true])))).toBe(100);
    expect([heatOf(scoreOf({})), heatOf(scoreOf({ active: true })), heatOf(scoreOf({ waiting: true, active: true }))]).toEqual(["cool", "warm", "hot"]);
  });
  it("filters survive the address and fall back when odd", () => {
    const start = readLeadFilters({});
    expect(leadQuery(start)).toBe("");
    expect(readLeadFilters({ heat: "x", stage: "' OR 1=1", source: "a b", contact: "no", sort: "email", page: "0", size: "9999" })).toEqual(start);
    const f = readLeadFilters({ q: "a & b", heat: "hot", stage: "contacted", source: "kampus.ac.id", contact: "yes", sort: "last", dir: "asc", page: "2", size: "25" });
    expect(readLeadFilters(Object.fromEntries(new URLSearchParams(leadQuery(f))))).toEqual(f);
    expect(nextLeadSort(f, "last")).toEqual({ sort: "last", dir: "desc", page: 1 });
  });
});
describe("security", () => {
  it("never shows a whole address", () => {
    expect([netOf("203.0.113.77"), netOf("::ffff:203.0.113.77"), netOf("2001:db8:0:1::5"), netOf("::1"), netOf("x")]).toEqual(["203.0.113.*", "203.0.113.*", "2001:db8:0:*", "0:0:0:*", ""]);
  });
  it("names the door a scanner tried", () => expect(["/wp-login.php", "/.env.local", "/.git/config", "/shell.php", "/cgi-bin/x"].map(probeDoor)).toEqual(["wordpress", "env", "git", "php", "other"]));
  it("stays quiet on a normal day and puts the serious things first", () => {
    const calm = { logins: 4, worstAccount: 2, worstSource: 3, ownerNew: 0, studio: 1, hook: 0, worstCert: 2, shared: 0 };
    expect(judge(calm)).toEqual([]);
    expect(judge({ ...calm, logins: 40, worstAccount: 25, hook: 1 })).toEqual([{ key: "account", level: "bad", n: 25 }, { key: "logins", level: "wait", n: 40 }, { key: "hook", level: "wait", n: 1 }]);
    expect(guardKinds).toContain("probe");
  });
});
