import { describe, expect, it } from "vitest";
import { cycleLock } from "@/lib/sheet/lock";

describe("cycleLock", () => {
  it("walks through every lock like F4 in Excel", () => {
    let [text, at] = ["=B4*b1", 6];
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      const r = cycleLock(text, at)!;
      [text, at] = [r.text, r.to];
      seen.push(`${r.text} ${r.lock}`);
    }
    expect(seen).toEqual(["=B4*$B$1 both", "=B4*B$1 row", "=B4*$B1 col", "=B4*B1 free"]);
  });
  it("changes a range as one and keeps the rest", () => {
    expect(cycleLock('=SUMIF(A2:A9,"B1",C2:C9)', 9)).toMatchObject({ text: '=SUMIF($A$2:$A$9,"B1",C2:C9)', from: 7, to: 16 });
    expect(cycleLock('=SUMIF(A2:A9,"B1",C2:C9)', 20)?.text).toBe('=SUMIF(A2:A9,"B1",$C$2:$C$9)');
  });
  it("does nothing away from an address", () => {
    expect(cycleLock("=SUM(", 5)).toBeNull();
    expect(cycleLock('="B1"', 3)).toBeNull();
    expect(cycleLock("B1", 1)).toBeNull();
  });
});
