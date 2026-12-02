// Reading and validating CSV / Excel files for the import page.
// Used only on the server (from the import server actions).

import Papa from "papaparse";
import { readSheet } from "read-excel-file/universal";
import { STATUSES, type Status } from "@/lib/tracker";

export const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_ROWS = 500;

type RawRow = Record<string, string>;

export type ReadResult = { ok: true; rows: RawRow[] } | { ok: false; error: string };

// "Application Date" -> "application_date"
function normalizeHeader(header: unknown) {
  return String(header ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");
}

function cellToString(value: unknown): string {
  if (value === null || value === undefined) return "";
  // Excel date cells arrive as Date objects at UTC midnight.
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).trim();
}

function toRows(table: unknown[][]): RawRow[] {
  const [headerRow, ...dataRows] = table;
  const headers = (headerRow ?? []).map(normalizeHeader);
  return dataRows
    .map((cells) => {
      const row: RawRow = {};
      headers.forEach((header, i) => {
        if (header) row[header] = cellToString(cells[i]);
      });
      return row;
    })
    .filter((row) => Object.values(row).some((v) => v !== "")); // skip blank lines
}

/** Reads a .csv or .xlsx file into rows keyed by (normalized) header. */
export async function readTableFile(file: File | null): Promise<ReadResult> {
  if (!file || file.size === 0) return { ok: false, error: "Please choose a file." };
  if (file.size > MAX_FILE_BYTES) return { ok: false, error: "The file is larger than 2 MB." };

  const name = file.name.toLowerCase();
  let table: unknown[][];

  try {
    if (name.endsWith(".csv")) {
      const text = (await file.text()).replace(/^﻿/, ""); // strip Excel's BOM
      const parsed = Papa.parse<string[]>(text, { skipEmptyLines: true });
      if (parsed.errors.length > 0) {
        const first = parsed.errors[0];
        const line = first.row !== undefined ? ` (line ${first.row + 1})` : "";
        return { ok: false, error: `The CSV file could not be read${line}: ${first.message}` };
      }
      table = parsed.data;
    } else if (name.endsWith(".xlsx")) {
      table = await readSheet(await file.arrayBuffer());
    } else {
      return { ok: false, error: "Only .csv and .xlsx files are supported." };
    }
  } catch {
    return { ok: false, error: "The file could not be read. Is it a valid .csv or .xlsx file?" };
  }

  const rows = toRows(table);
  if (rows.length === 0) return { ok: false, error: "The file has no data rows." };
  if (rows.length > MAX_ROWS) {
    return { ok: false, error: `The file has ${rows.length} rows; the maximum is ${MAX_ROWS}.` };
  }
  return { ok: true, rows };
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

// Row numbers in messages match the spreadsheet: row 1 is the header.
const lineOf = (index: number) => index + 2;

function missingColumns(rows: RawRow[], required: string[]) {
  const present = new Set(rows.flatMap((row) => Object.keys(row)));
  return required.filter((column) => !present.has(column));
}

function parseDate(value: string): string | null | undefined {
  if (value === "") return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return undefined;
  return value;
}

function parseDone(value: string): boolean | undefined {
  const v = value.toLowerCase();
  if (["", "false", "no", "0"].includes(v)) return false;
  if (["true", "yes", "1"].includes(v)) return true;
  return undefined;
}

export type ApplicationRow = {
  company: string;
  position: string;
  status: Status;
  application_date: string | null;
  notes: string | null;
};

export type TaskRow = {
  company: string;
  position: string;
  title: string;
  due_date: string | null;
  done: boolean;
  line: number;
};

export type Validated<T> = { values: T[]; errors: string[] };

export function validateApplications(rows: RawRow[]): Validated<ApplicationRow> {
  const missing = missingColumns(rows, ["company", "position"]);
  if (missing.length) return { values: [], errors: [`Missing column(s): ${missing.join(", ")}.`] };

  const values: ApplicationRow[] = [];
  const errors: string[] = [];

  rows.forEach((row, i) => {
    const line = lineOf(i);
    const rowErrors: string[] = [];
    const company = row.company ?? "";
    const position = row.position ?? "";
    const status = ((row.status ?? "").toLowerCase() || "applied") as Status;
    const applicationDate = parseDate(row.application_date ?? "");

    if (!company) rowErrors.push("company is required");
    if (!position) rowErrors.push("position is required");
    if (!STATUSES.includes(status)) {
      rowErrors.push(`status "${row.status}" is not one of ${STATUSES.join(", ")}`);
    }
    if (applicationDate === undefined) {
      rowErrors.push(`application_date "${row.application_date}" must be YYYY-MM-DD`);
    }

    if (rowErrors.length) {
      errors.push(`Row ${line}: ${rowErrors.join("; ")}.`);
    } else {
      values.push({
        company,
        position,
        status,
        application_date: applicationDate ?? null,
        notes: row.notes ? row.notes : null,
      });
    }
  });

  return { values, errors };
}

export function validateTasks(rows: RawRow[]): Validated<TaskRow> {
  const missing = missingColumns(rows, ["company", "position", "title"]);
  if (missing.length) return { values: [], errors: [`Missing column(s): ${missing.join(", ")}.`] };

  const values: TaskRow[] = [];
  const errors: string[] = [];

  rows.forEach((row, i) => {
    const line = lineOf(i);
    const rowErrors: string[] = [];
    const company = row.company ?? "";
    const position = row.position ?? "";
    const title = row.title ?? "";
    const dueDate = parseDate(row.due_date ?? "");
    const done = parseDone(row.done ?? "");

    if (!company) rowErrors.push("company is required");
    if (!position) rowErrors.push("position is required");
    if (!title) rowErrors.push("title is required");
    if (dueDate === undefined) rowErrors.push(`due_date "${row.due_date}" must be YYYY-MM-DD`);
    if (done === undefined) rowErrors.push(`done "${row.done}" must be true/false, yes/no or 1/0`);

    if (rowErrors.length) {
      errors.push(`Row ${line}: ${rowErrors.join("; ")}.`);
    } else {
      values.push({ company, position, title, due_date: dueDate ?? null, done: done ?? false, line });
    }
  });

  return { values, errors };
}

/** Key used to match a task row to an application: case- and space-insensitive. */
export function applicationKey(company: string, position: string) {
  const norm = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();
  return `${norm(company)}|${norm(position)}`;
}
