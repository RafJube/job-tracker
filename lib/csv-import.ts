// CSV import utility: reads CSV text, turns rows into applications or tasks, checks them,
// and spots duplicates. Pure functions only (no file access, no database), so the same code
// runs in the browser (preview) and on the server (import).
// Tests: lib/csv-import.test.ts, lib/csv-import-file.test.ts, lib/csv-import-tasks.test.ts.

import Papa from "papaparse";
import { STATUSES } from "@/lib/tracker";

/** A CSV row keyed by column name (e.g. what a CSV parser returns with a header row). */
export type RawCSVRow = Record<string, string | undefined>;

/** An application read from a CSV row. status is still unchecked: see validateRow. */
export type ParsedApplication = {
  company: string;
  position: string;
  status: string;
  application_date: string | null;
  notes: string | null;
};

export type ValidationError = {
  field: "company" | "position" | "status" | "application_date";
  code: "required" | "invalid_status" | "invalid_date";
};

/** The fields used to recognise the same application twice. */
export type ApplicationIdentity = Pick<ParsedApplication, "company" | "position" | "application_date">;

function clean(value: string | undefined): string {
  return (value ?? "").trim();
}

function cleanOrNull(value: string | undefined): string | null {
  return clean(value) || null;
}

/** Maps a raw CSV row to an application. Unknown columns are ignored. */
export function parseCSVRow(raw: RawCSVRow): ParsedApplication {
  return {
    company: clean(raw.company),
    position: clean(raw.position),
    status: clean(raw.status),
    application_date: cleanOrNull(raw.application_date),
    notes: cleanOrNull(raw.notes),
  };
}

/** True for an existing calendar day written YYYY-MM-DD (rejects 2026-02-30). */
function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** Returns every problem in the row; an empty list means the row is valid. */
export function validateRow(row: ParsedApplication): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!row.company) errors.push({ field: "company", code: "required" });
  if (!row.position) errors.push({ field: "position", code: "required" });
  if (!(STATUSES as readonly string[]).includes(row.status)) {
    errors.push({ field: "status", code: "invalid_status" });
  }
  if (row.application_date !== null && !isValidDate(row.application_date)) {
    errors.push({ field: "application_date", code: "invalid_date" });
  }

  return errors;
}

// "  Société  Générale " -> "société générale"
function normalize(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

/** True when an existing record has the same company, position and application date. */
export function isDuplicate(row: ApplicationIdentity, existing: ApplicationIdentity[]): boolean {
  const company = normalize(row.company);
  const position = normalize(row.position);

  return existing.some(
    (record) =>
      normalize(record.company) === company &&
      normalize(record.position) === position &&
      record.application_date === row.application_date,
  );
}

// ---------------------------------------------------------------------------
// Reading a CSV file
// ---------------------------------------------------------------------------

export type CSVTextResult =
  | { ok: true; columns: string[]; rows: RawCSVRow[] }
  | { ok: false; error: "empty" | "unreadable" };

// " Application Date " -> "application_date"
function normalizeHeader(header: string): string {
  return header.trim().toLowerCase().replace(/\s+/g, "_");
}

/** Reads CSV text (with a header row) into rows keyed by normalized column name. */
export function parseCSVText(text: string): CSVTextResult {
  const parsed = Papa.parse<string[]>(text.replace(/^\uFEFF/, ""), { skipEmptyLines: true });
  if (parsed.errors.some((e) => e.type === "Quotes")) return { ok: false, error: "unreadable" };

  const [header = [], ...lines] = parsed.data;
  const columns = header.map(normalizeHeader);
  const rows = lines
    .filter((cells) => cells.some((cell) => cell.trim() !== ""))
    .map((cells) => {
      const row: RawCSVRow = {};
      columns.forEach((column, i) => {
        if (column) row[column] = cells[i] ?? "";
      });
      return row;
    });

  if (rows.length === 0) return { ok: false, error: "empty" };
  return { ok: true, columns, rows };
}

/** Required columns that are not in the file. */
export function missingColumns(columns: string[], required: string[]): string[] {
  return required.filter((column) => !columns.includes(column));
}

/**
 * Splits parsed rows into valid and invalid ones.
 * line is the row number in the spreadsheet: the header is line 1, so the first row is line 2.
 */
export function checkRows<T, E>(
  rows: T[],
  validate: (row: T) => E[],
): { valid: { line: number; row: T }[]; invalid: { line: number; errors: E[] }[] } {
  const valid: { line: number; row: T }[] = [];
  const invalid: { line: number; errors: E[] }[] = [];

  rows.forEach((row, index) => {
    const line = index + 2;
    const errors = validate(row);
    if (errors.length) invalid.push({ line, errors });
    else valid.push({ line, row });
  });

  return { valid, invalid };
}

// ---------------------------------------------------------------------------
// Tasks: each row names its application by company + position.
// ---------------------------------------------------------------------------

/** A task read from a CSV row. done is kept as written: see validateTaskRow and isTaskDone. */
export type ParsedTask = {
  company: string;
  position: string;
  title: string;
  due_date: string | null;
  done: string;
};

export type TaskValidationError = {
  field: "company" | "position" | "title" | "due_date" | "done";
  code: "required" | "invalid_date" | "invalid_done";
};

export type TaskIdentity = Pick<ParsedTask, "company" | "position" | "title" | "due_date">;

const DONE_VALUES = ["true", "yes", "1"];
const NOT_DONE_VALUES = ["", "false", "no", "0"];

/** Maps a raw CSV row to a task. Unknown columns are ignored. */
export function parseTaskCSVRow(raw: RawCSVRow): ParsedTask {
  return {
    company: clean(raw.company),
    position: clean(raw.position),
    title: clean(raw.title),
    due_date: cleanOrNull(raw.due_date),
    done: clean(raw.done),
  };
}

/** Returns every problem in the row; an empty list means the row is valid. */
export function validateTaskRow(row: ParsedTask): TaskValidationError[] {
  const errors: TaskValidationError[] = [];

  if (!row.company) errors.push({ field: "company", code: "required" });
  if (!row.position) errors.push({ field: "position", code: "required" });
  if (!row.title) errors.push({ field: "title", code: "required" });
  if (row.due_date !== null && !isValidDate(row.due_date)) {
    errors.push({ field: "due_date", code: "invalid_date" });
  }
  const done = row.done.toLowerCase();
  if (!DONE_VALUES.includes(done) && !NOT_DONE_VALUES.includes(done)) {
    errors.push({ field: "done", code: "invalid_done" });
  }

  return errors;
}

/** true / yes / 1 (any case) → done. Use on validated rows. */
export function isTaskDone(row: ParsedTask): boolean {
  return DONE_VALUES.includes(row.done.toLowerCase());
}

/** Key used to match a task row to an application: case- and space-insensitive. */
export function applicationKey(company: string, position: string): string {
  return `${normalize(company)}|${normalize(position)}`;
}

/** True when the same application already has a task with this title and due date. */
export function isDuplicateTask(row: TaskIdentity, existing: TaskIdentity[]): boolean {
  const key = applicationKey(row.company, row.position);
  const title = normalize(row.title);

  return existing.some(
    (task) =>
      applicationKey(task.company, task.position) === key &&
      normalize(task.title) === title &&
      task.due_date === row.due_date,
  );
}
