import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "./csv";

describe("CSV export", () => {
  it("quotes commas, quotes and line breaks", () => {
    expect(toCsv([["a,b", 'say "hi"', "line\nbreak"]])).toBe('"a,b","say ""hi""","line\nbreak"\r\n');
  });

  it("prevents spreadsheet formula execution even after whitespace", () => {
    for (const value of ["=1+1", " +SUM(A1)", "-2", "@test", "\tvalue"]) {
      expect(csvCell(value)).toBe(`"'${value}"`);
    }
    expect(csvCell("ordinary")).toBe('"ordinary"');
  });
});
