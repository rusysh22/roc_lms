import { describe, expect, it } from "vitest";
import { evaluateSheet, type Cells } from "../../src/lib/sheet/engine";
import { shiftFormula } from "../../src/lib/sheet/parser";
import { grade } from "../../src/lib/sheet/grade";

const data: Cells = {
  A1: "Kota", B1: "Jual", C1: "Tim",
  A2: "Bogor", B2: "10", C2: "x",
  A3: "Depok", B3: "20", C3: "y",
  A4: "Bogor", B4: "30", C4: "y",
  A5: "  rini   ayu ", B5: "teks", D1: "=1/0",
};
const run = (f: string, more: Cells = {}) =>
  evaluateSheet({ ...data, ...more, Z9: f })("Z9");

describe("engine", () => {
  it.each<[string, unknown]>([
    ["=1+2*3", 7],
    ["=(1+2)*3", 9],
    ["=-2^2", 4], // Excel applies unary minus before the power
    ["=2^3^2", 64], // and powers run left to right
    ["=10%*50", 5],
    ["=5>3", true],
    ['="a"&1+1', "a2"],
    ['="A"="a"', true],
    ["=SUM(B2:B5)", 60],
    ["=sum(b2;b3)", 30],
    ["=SUM(B:B)", 60],
    ["=AVERAGE(B2:B5)", 20],
    ["=COUNT(A1:B5)", 3],
    ["=COUNTA(A1:A6)", 5],
    ['=SUMIF(A2:A4,"bogor",B2:B4)', 40],
    ['=SUMIFS(B2:B4,A2:A4,"Bogor",C2:C4,"y")', 30],
    ['=COUNTIF(B2:B4,">=20")', 2],
    ['=COUNTIF(A2:A5,"*o*")', 3],
    ['=COUNTIF(B2:B4,">"&B2)', 2],
    ['=IF(B2>5,"ya",1/0)', "ya"],
    ['=IFERROR(D1,"aman")', "aman"],
    ['=IFS(B2>50,"A",B2>5,"B")', "B"],
    ['=VLOOKUP("Depok",A2:C4,2,FALSE)', 20],
    ["=VLOOKUP(25,B2:C4,2,TRUE)", "y"],
    ['=INDEX(B2:B4,MATCH("Depok",A2:A4,0))', 20],
    ['=XLOOKUP("Solo",A2:A4,B2:B4,"tidak ada")', "tidak ada"],
    ["=PROPER(TRIM(A5))", "Rini Ayu"],
    ['=MID("ABC-123",5,3)', "123"],
    ['=TEXTJOIN(", ",TRUE,A2:A3)', "Bogor, Depok"],
    ["=ROUND(2.345,2)", 2.35],
    ["=ROUND(-2.5,0)", -3],
    ["=ROUND(12345,-3)", 12000],
    ["=MOD(-1,3)", 2],
    ["=YEAR(DATE(2026,12,27))", 2026],
    ["=RANK(B3,B2:B4)", 2],
    ["=LARGE(B2:B4,1)", 30],
    ["=SUMPRODUCT(B2:B4,B2:B4)", 1400],
  ])("%s", (f, expected) => expect(run(f)).toEqual(expected));

  it.each([
    ["=1/0", "#DIV/0!"],
    ["=SUMM(1)", "#NAME?"],
    ["=constructor(1)", "#NAME?"],
    ["=SUM(1", "#ERROR!"],
    ["=Z9+1", "#CIRC!"],
    ['="a"+1', "#VALUE!"],
    ['=VLOOKUP("Solo",A2:B4,2,FALSE)', "#N/A"],
    ["=SUM(D1,1)", "#DIV/0!"],
  ])("%s gives %s", (f, code) => expect(run(f)).toEqual({ err: code }));

  it("shifts relative references only", () => {
    expect(shiftFormula("=B2*$F$1+C$2&\"A1\"", 0, 1)).toBe('=B3*$F$1+C$2&"A1"');
    expect(shiftFormula("=SUM(A1:A3)", 1, 0)).toBe("=SUM(B1:B3)");
    expect(shiftFormula("=A1", 0, -1)).toBe("=#REF!");
  });
});

describe("grade", () => {
  const ex = { cells: { A1: "1", A2: "2" }, solution: { A3: "=SUM(A1:A2)" }, requires: ["SUM"] };
  it("accepts an equivalent formula", () =>
    expect(grade(ex, { A3: "=SUM(A1,A2)" }).ok).toBe(true));
  it("rejects typed results and constant formulas", () => {
    expect(grade(ex, { A3: "3" }).cells[0].reason).toBe("static");
    expect(grade(ex, { A3: "=SUM(3)" }).cells[0].reason).toBe("static");
  });
  it("reports the missing function", () =>
    expect(grade(ex, { A3: "=A1+A2" })).toMatchObject({ ok: false, missing: ["SUM"] }));
  it("ignores edits to source cells", () =>
    expect(grade(ex, { A1: "5", A3: "=SUM(A1:A2)" }).cells[0].got).toBe(3));
});
