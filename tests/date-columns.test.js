/* Airtable columns that were text holding a year-first date became real date columns (owner, 13 Dec 2026,
   after the 28 date columns turned European he still saw 2026-11-27 in nine text columns and chose real
   date columns). A real date never equals a text in a formula: {Date}="2026-12-13" finds nothing, so every
   formula on the call date reads DATESTR({Date}), which works on the text column and the date column alike.
   And a date column takes no empty text, so a converted column is cleared with null, never . */
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const files = dir => readdirSync(dir).flatMap(n => {
  const p = join(dir, n);
  if (n === "node_modules" || n.startsWith(".")) return [];
  return statSync(p).isDirectory() ? files(p) : /\.(m?js|jsx)$/.test(n) ? [p] : [];
});
const DIRS = ["api", "src"].filter(d => { try { return statSync(d).isDirectory(); } catch { return false; } });
const sources = DIRS.flatMap(files).map(p => [p, readFileSync(p, "utf8")]);

describe("the call date in formulas", () => {
  it("is read through DATESTR, never compared as it is", () => {
    const bad = sources.flatMap(([p, s]) => (s.match(/(?<!DATESTR\()\{Date\}\s*(?:=|>=|<=|>|<)\s*"(?!")/g) || []).map(m => `${p}: ${m}`));
    expect(bad).toEqual([]);
  });
  it("leaves an empty date out before a range on it", () => {
    const ranges = sources.flatMap(([p, s]) => (s.match(/[^,(]*DATESTR\(\{Date\}\)\s*(?:>=|<=|>|<)/g) || []).map(m => [p, s, m]));
    for (const [p, s] of ranges) expect(s, p).toMatch(/\{Date\}!="",DATESTR\(\{Date\}\)\s*(?:>=|<=|>|<)/);
  });
});

describe("the columns that became dates", () => {
  it("are cleared with null, never an empty text", () => {
    const re = /(?:\x27(?:Handled At|Reviewed At|Contact On|Ticketed At|Agreement Date|Submitted At)\x27|\bDate)\s*:\s*(?:\x27\x27|"")/g;
    const bad = sources.flatMap(([p, s]) => (s.match(re) || []).map(m => `${p}: ${m}`));
    expect(bad).toEqual([]);
  });
});
