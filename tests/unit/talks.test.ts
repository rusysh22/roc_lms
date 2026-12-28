import { describe, expect, it } from "vitest";
import { calendar, channelKind, fromField, gateOf, liveIn, phaseOf, runsOf, sortTalks, toField, until, youtubeId } from "@/lib/talks";

const now = new Date("2026-12-27T12:00:00Z");
const talk = (start: string, youtubeId = "", minutes = 60) => ({ start, youtubeId, minutes });

describe("webinars", () => {
  it("move from schedule to live to recording by themselves", () => {
    expect(phaseOf(talk("2026-12-27T12:00:01Z"), now)).toBe("soon");
    expect(phaseOf(talk("2026-12-27T11:30:00Z"), now)).toBe("live");
    expect(phaseOf(talk("2026-12-27T11:00:00Z"), now)).toBe("wait");
    expect(phaseOf(talk("2026-12-27T11:00:00Z", "x"), now)).toBe("video");
    expect(phaseOf(talk("", "x"), now)).toBe("video");
  });
  it("are listed nearest first, recordings newest first, waiting ones not at all", () => {
    const [far, near, old, fresh, plain, wait] = [talk("2027-01-05T00:00:00Z"), talk("2026-12-28T00:00:00Z"), talk("2026-10-01T00:00:00Z", "x"), talk("2026-12-01T00:00:00Z", "x"), talk("", "x"), talk("2026-12-26T00:00:00Z")];
    expect(sortTalks([far, wait, near, old, plain, fresh], now)).toEqual({ next: [near, far], videos: [fresh, old, plain] });
  });
  it("without a schedule count from the day they were added", () => {
    const [old, added] = [talk("2026-12-01T00:00:00Z", "x"), { ...talk("", "x"), added: "2026-12-20T00:00:00Z" }];
    expect(sortTalks([old, added], now).videos).toEqual([added, old]);
  });
  it("light up the menu only while they run", () => {
    const runs = runsOf([talk("2026-12-27T13:00:00Z"), talk("", "x"), talk("2026-12-01T00:00:00Z")], now.getTime());
    expect(runs).toHaveLength(1);
    expect([-1, 0, 59, 60].map((m) => liveIn(runs, Date.parse("2026-12-27T13:00:00Z") + m * 60_000))).toEqual([false, true, true, false]);
  });
  it("open only for the right people", () => {
    expect([gateOf("all", null), gateOf("member", null), gateOf("full", null)]).toEqual(["open", "sign-in", "sign-in"]);
    expect([gateOf("member", { full: false }), gateOf("full", { full: false }), gateOf("full", { full: true })]).toEqual(["open", "premium", "open"]);
  });
  it("count down and keep Jakarta time", () => {
    expect(until("2026-12-29T14:05:00Z", now.getTime())).toEqual({ days: 2, hours: 2, minutes: 5 });
    expect(until("2026-12-01T00:00:00Z", now.getTime())).toEqual({ days: 0, hours: 0, minutes: 0 });
    expect(fromField("2026-12-30T19:30")).toBe("2026-12-30T12:30:00.000Z");
    expect(toField("2026-12-30T12:30:00.000Z")).toBe("2026-12-30T19:30");
  });
  it("become a calendar entry with escaped text and short lines", () => {
    const file = calendar({ slug: "a", title: "Rumus, pivot; dan grafik", text: "é".repeat(90), start: "2026-12-30T12:30:00Z", minutes: 90, url: "https://excelhack.id/id/webinars/a", place: "https://zoom.us/j/1" }, now.getTime());
    expect(file).toContain("SUMMARY:Rumus\\, pivot\\; dan grafik\r\n");
    expect(file).toContain("DTSTART:20261230T123000Z\r\nDTEND:20261230T140000Z");
    for (const line of file.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });
});
describe("links", () => {
  it("say which place they lead to", () => {
    const seen = ["https://chat.whatsapp.com/a", "https://wa.me/62", "https://t.me/a", "https://discord.gg/a", "https://www.instagram.com/a", "https://x.com/a", "https://netflix.com", "https://t.me.evil.com", "bukan"].map(channelKind);
    expect(seen).toEqual(["whatsapp", "whatsapp", "telegram", "discord", "instagram", "x", "link", "link", "link"]);
  });
  it("give the code of a YouTube video", () => {
    for (const s of ["https://youtu.be/aqz-KE-bpKQ", "https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=3", "https://youtube.com/live/aqz-KE-bpKQ", "aqz-KE-bpKQ"]) expect(youtubeId(s)).toBe("aqz-KE-bpKQ");
    expect(youtubeId("https://vimeo.com/1")).toBe("");
  });
});
