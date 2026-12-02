// CSV import utility (lib/csv-import.ts). Written first, TDD-style: these tests define the behaviour.
import { describe, expect, it } from "vitest";
import { isDuplicate, parseCSVRow, validateRow, type ParsedApplication } from "@/lib/csv-import";

// A valid row, as the parser should produce it. Tests override one field at a time.
function validRow(overrides: Partial<ParsedApplication> = {}): ParsedApplication {
  return {
    company: "Doctolib",
    position: "Frontend Engineer",
    status: "interviewing",
    application_date: "2026-11-02",
    notes: "Referred by Marie",
    ...overrides,
  };
}

describe("parseCSVRow", () => {
  it("maps a raw CSV row to an application object", () => {
    const raw = {
      company: "Doctolib",
      position: "Frontend Engineer",
      status: "interviewing",
      application_date: "2026-11-02",
      notes: "Referred by Marie",
    };

    expect(parseCSVRow(raw)).toEqual({
      company: "Doctolib",
      position: "Frontend Engineer",
      status: "interviewing",
      application_date: "2026-11-02",
      notes: "Referred by Marie",
    });
  });

  it("trims spaces around values", () => {
    const parsed = parseCSVRow({
      company: "  Doctolib ",
      position: " Frontend Engineer",
      status: " applied ",
      application_date: " 2026-11-02 ",
      notes: " Call back ",
    });

    expect(parsed).toEqual({
      company: "Doctolib",
      position: "Frontend Engineer",
      status: "applied",
      application_date: "2026-11-02",
      notes: "Call back",
    });
  });

  it("turns empty or missing optional fields into null", () => {
    const parsed = parseCSVRow({ company: "Doctolib", position: "Frontend Engineer", status: "applied" });

    expect(parsed.application_date).toBeNull();
    expect(parsed.notes).toBeNull();
  });

  it("ignores columns it does not know", () => {
    const parsed = parseCSVRow({
      company: "Doctolib",
      position: "Frontend Engineer",
      status: "applied",
      salary: "60000",
    });

    expect(parsed).not.toHaveProperty("salary");
  });
});

describe("validateRow", () => {
  it("returns no errors for a valid row", () => {
    expect(validateRow(validRow())).toEqual([]);
  });

  it("returns an error if company is missing", () => {
    expect(validateRow(validRow({ company: "" }))).toContainEqual({ field: "company", code: "required" });
  });

  it("returns an error if position is missing", () => {
    expect(validateRow(validRow({ position: "" }))).toContainEqual({ field: "position", code: "required" });
  });

  it("returns one error per missing field when both company and position are missing", () => {
    const errors = validateRow(validRow({ company: "", position: "" }));

    expect(errors).toHaveLength(2);
    expect(errors).toContainEqual({ field: "company", code: "required" });
    expect(errors).toContainEqual({ field: "position", code: "required" });
  });

  it.each(["applied", "interviewing", "offered", "rejected", "withdrawn"])(
    "accepts the status %s",
    (status) => {
      expect(validateRow(validRow({ status }))).toEqual([]);
    },
  );

  it.each(["hired", "pending", "", "Offer"])("returns an error for the status %j", (status) => {
    expect(validateRow(validRow({ status }))).toContainEqual({ field: "status", code: "invalid_status" });
  });

  it.each([
    ["not a date", "next week"],
    ["day/month/year format", "02/11/2026"],
    ["a day that does not exist", "2026-02-30"],
    ["a month that does not exist", "2026-13-01"],
  ])("returns an error if application_date is %s", (_label, application_date) => {
    expect(validateRow(validRow({ application_date }))).toContainEqual({
      field: "application_date",
      code: "invalid_date",
    });
  });

  it("accepts a row without application_date (the date is optional)", () => {
    expect(validateRow(validRow({ application_date: null }))).toEqual([]);
  });
});

describe("isDuplicate", () => {
  const existing = [
    { company: "Doctolib", position: "Frontend Engineer", application_date: "2026-11-02" },
    { company: "Alan", position: "Product Operations Manager", application_date: null },
  ];

  it("returns true when company + position + application_date match an existing record", () => {
    expect(isDuplicate(validRow(), existing)).toBe(true);
  });

  it("returns true for a match without application_date on both sides", () => {
    const row = validRow({ company: "Alan", position: "Product Operations Manager", application_date: null });

    expect(isDuplicate(row, existing)).toBe(true);
  });

  it("ignores case and extra spaces when comparing company and position", () => {
    const row = validRow({ company: "doctolib", position: "Frontend  engineer" });

    expect(isDuplicate(row, existing)).toBe(true);
  });

  it("returns false when no match exists", () => {
    expect(isDuplicate(validRow({ company: "Qonto" }), existing)).toBe(false);
  });

  it("returns false when only the application_date differs", () => {
    expect(isDuplicate(validRow({ application_date: "2026-11-03" }), existing)).toBe(false);
  });

  it("returns false when only the position differs", () => {
    expect(isDuplicate(validRow({ position: "Backend Engineer" }), existing)).toBe(false);
  });

  it("returns false when there are no existing records", () => {
    expect(isDuplicate(validRow(), [])).toBe(false);
  });
});
