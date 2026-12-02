// CSV import of tasks (TDD: written before the code).
// Each task row names its application by company + position.
import { describe, expect, it } from "vitest";
import {
  isDuplicateTask,
  isTaskDone,
  parseTaskCSVRow,
  validateTaskRow,
  type ParsedTask,
} from "@/lib/csv-import";

function validTask(overrides: Partial<ParsedTask> = {}): ParsedTask {
  return {
    company: "Doctolib",
    position: "Frontend Engineer",
    title: "Prepare React questions",
    due_date: "2026-12-04",
    done: "false",
    ...overrides,
  };
}

describe("parseTaskCSVRow", () => {
  it("maps a raw CSV row to a task object", () => {
    const raw = {
      company: "Doctolib",
      position: "Frontend Engineer",
      title: "Prepare React questions",
      due_date: "2026-12-04",
      done: "false",
    };

    expect(parseTaskCSVRow(raw)).toEqual(raw);
  });

  it("trims spaces, and turns an empty due date into null and an empty done into an empty string", () => {
    const parsed = parseTaskCSVRow({ company: " Doctolib ", position: "Frontend Engineer ", title: " Call ", due_date: " " });

    expect(parsed).toEqual({
      company: "Doctolib",
      position: "Frontend Engineer",
      title: "Call",
      due_date: null,
      done: "",
    });
  });

  it("ignores columns it does not know", () => {
    const parsed = parseTaskCSVRow({ company: "Alan", position: "PM", title: "Call", priority: "high" });

    expect(parsed).not.toHaveProperty("priority");
  });
});

describe("validateTaskRow", () => {
  it("returns no errors for a valid row", () => {
    expect(validateTaskRow(validTask())).toEqual([]);
  });

  it.each(["company", "position", "title"] as const)("returns an error if %s is missing", (field) => {
    expect(validateTaskRow(validTask({ [field]: "" }))).toContainEqual({ field, code: "required" });
  });

  it("accepts a task without due date", () => {
    expect(validateTaskRow(validTask({ due_date: null }))).toEqual([]);
  });

  it.each(["tomorrow", "04/12/2026", "2026-02-30"])("returns an error for the due date %j", (due_date) => {
    expect(validateTaskRow(validTask({ due_date }))).toContainEqual({ field: "due_date", code: "invalid_date" });
  });

  it.each(["", "true", "false", "yes", "no", "1", "0", "TRUE", "Yes"])("accepts done = %j", (done) => {
    expect(validateTaskRow(validTask({ done }))).toEqual([]);
  });

  it.each(["maybe", "done", "2"])("returns an error for done = %j", (done) => {
    expect(validateTaskRow(validTask({ done }))).toContainEqual({ field: "done", code: "invalid_done" });
  });
});

describe("isTaskDone", () => {
  it.each(["true", "yes", "1", "TRUE", "Yes"])("is true for %j", (done) => {
    expect(isTaskDone(validTask({ done }))).toBe(true);
  });

  it.each(["", "false", "no", "0"])("is false for %j", (done) => {
    expect(isTaskDone(validTask({ done }))).toBe(false);
  });
});

describe("isDuplicateTask", () => {
  const existing = [
    { company: "Doctolib", position: "Frontend Engineer", title: "Prepare React questions", due_date: "2026-12-04" },
    { company: "Alan", position: "PM", title: "Call recruiter", due_date: null },
  ];

  it("returns true when application, title and due date match an existing task", () => {
    expect(isDuplicateTask(validTask(), existing)).toBe(true);
  });

  it("ignores case and extra spaces in company, position and title", () => {
    const row = validTask({ company: "doctolib", position: "Frontend  Engineer", title: "prepare react questions " });

    expect(isDuplicateTask(row, existing)).toBe(true);
  });

  it("matches tasks without due date on both sides", () => {
    const row = validTask({ company: "Alan", position: "PM", title: "Call recruiter", due_date: null });

    expect(isDuplicateTask(row, existing)).toBe(true);
  });

  it("returns false when the same title belongs to another application", () => {
    expect(isDuplicateTask(validTask({ company: "Qonto" }), existing)).toBe(false);
  });

  it("returns false when only the due date differs", () => {
    expect(isDuplicateTask(validTask({ due_date: "2026-12-05" }), existing)).toBe(false);
  });

  it("returns false when there are no existing tasks", () => {
    expect(isDuplicateTask(validTask(), [])).toBe(false);
  });
});
