// Reading the text of a CSV file and sorting its rows into valid / invalid (TDD: written before the code).
import { describe, expect, it } from "vitest";
import { checkRows, missingColumns, parseCSVText, parseCSVRow, validateRow } from "@/lib/csv-import";

describe("parseCSVText", () => {
  it("reads rows keyed by the header row", () => {
    const result = parseCSVText("company,position,status\nDoctolib,Frontend Engineer,applied\n");

    expect(result).toEqual({
      ok: true,
      columns: ["company", "position", "status"],
      rows: [{ company: "Doctolib", position: "Frontend Engineer", status: "applied" }],
    });
  });

  it("normalizes headers: trimmed, lower case, spaces become underscores", () => {
    const result = parseCSVText(" Company ,Application Date\nAlan,2026-11-02\n");

    expect(result.ok && result.columns).toEqual(["company", "application_date"]);
    expect(result.ok && result.rows).toEqual([{ company: "Alan", application_date: "2026-11-02" }]);
  });

  it("handles quoted values with commas and line breaks", () => {
    const result = parseCSVText('company,notes\nBNP Paribas,"Referred by a colleague, follow up\nin two weeks"\n');

    expect(result.ok && result.rows[0].notes).toBe("Referred by a colleague, follow up\nin two weeks");
  });

  it("removes the byte order mark that Excel adds at the start of the file", () => {
    const result = parseCSVText("﻿company,position\nAlan,PM\n");

    expect(result.ok && result.columns).toEqual(["company", "position"]);
  });

  it("skips blank lines and lines with only empty cells", () => {
    const result = parseCSVText("company,position\n\nAlan,PM\n,\nQonto,Designer\n");

    expect(result.ok && result.rows).toHaveLength(2);
  });

  it("reports a file with no data rows", () => {
    expect(parseCSVText("company,position\n")).toEqual({ ok: false, error: "empty" });
    expect(parseCSVText("")).toEqual({ ok: false, error: "empty" });
  });
});

describe("missingColumns", () => {
  it("lists the required columns that are not in the file", () => {
    expect(missingColumns(["company", "notes"], ["company", "position", "status"])).toEqual([
      "position",
      "status",
    ]);
  });

  it("returns an empty list when every required column is present", () => {
    expect(missingColumns(["status", "company", "position"], ["company", "position"])).toEqual([]);
  });
});

describe("checkRows", () => {
  it("separates valid and invalid rows, with spreadsheet line numbers (header = line 1)", () => {
    const rows = [
      parseCSVRow({ company: "Alan", position: "PM", status: "applied" }),
      parseCSVRow({ company: "", position: "PM", status: "hired" }),
      parseCSVRow({ company: "Qonto", position: "Designer", status: "offered" }),
    ];

    const { valid, invalid } = checkRows(rows, validateRow);

    expect(valid.map((v) => [v.line, v.row.company])).toEqual([
      [2, "Alan"],
      [4, "Qonto"],
    ]);
    expect(invalid).toEqual([
      {
        line: 3,
        errors: [
          { field: "company", code: "required" },
          { field: "status", code: "invalid_status" },
        ],
      },
    ]);
  });

  it("returns two empty lists for no rows", () => {
    expect(checkRows([], validateRow)).toEqual({ valid: [], invalid: [] });
  });
});
