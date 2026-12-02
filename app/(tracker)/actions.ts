"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { STATUSES, type FormState, type Status } from "@/lib/tracker";
import {
  applicationKey,
  isDuplicate,
  isDuplicateTask,
  isTaskDone,
  parseCSVRow,
  parseTaskCSVRow,
  validateRow,
  validateTaskRow,
  type ApplicationIdentity,
  type ParsedApplication,
  type ParsedTask,
  type RawCSVRow,
  type TaskIdentity,
} from "@/lib/csv-import";

// Every message returned to the user is translated into the current language
// (see messages/<language>.json, sections "actions" and "csvImport").

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function getSupabaseAndUserId() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub ?? null;
  return { supabase, userId };
}

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function optionalText(formData: FormData, key: string) {
  const value = text(formData, key);
  return value === "" ? null : value;
}

function error(message: string): FormState {
  return { status: "error", message };
}

function success(message: string): FormState {
  return { status: "success", message };
}

// Returns the key of the "actions" message to show when the form is invalid.
function readApplication(formData: FormData) {
  const company = text(formData, "company");
  const position = text(formData, "position");
  const status = text(formData, "status") as Status;

  if (!company) return { ok: false, errorKey: "companyRequired" } as const;
  if (!position) return { ok: false, errorKey: "positionRequired" } as const;
  if (!STATUSES.includes(status)) return { ok: false, errorKey: "invalidStatus" } as const;

  return {
    ok: true,
    values: {
      company,
      position,
      status,
      application_date: optionalText(formData, "application_date"),
      notes: optionalText(formData, "notes"),
    },
  } as const;
}

function readTask(formData: FormData) {
  const title = text(formData, "title");
  if (!title) return { ok: false, errorKey: "titleRequired" } as const;
  return {
    ok: true,
    values: { title, due_date: optionalText(formData, "due_date") },
  } as const;
}

function revalidateTracker() {
  revalidatePath("/applications", "layout");
  revalidatePath("/tasks");
}

// ---------------------------------------------------------------------------
// Applications
// ---------------------------------------------------------------------------

export async function createApplication(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslations("actions");
  const parsed = readApplication(formData);
  if (!parsed.ok) return error(t(parsed.errorKey));

  const { supabase, userId } = await getSupabaseAndUserId();
  if (!userId) return error(t("notLoggedIn"));

  const { error: dbError } = await supabase
    .from("applications")
    .insert({ ...parsed.values, user_id: userId });

  if (dbError) return error(t("applicationSaveError", { message: dbError.message }));

  revalidateTracker();
  return success(t("applicationCreated", { company: parsed.values.company }));
}

export async function updateApplication(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslations("actions");
  const parsed = readApplication(formData);
  if (!parsed.ok) return error(t(parsed.errorKey));

  const { supabase, userId } = await getSupabaseAndUserId();
  if (!userId) return error(t("notLoggedIn"));

  const { data, error: dbError } = await supabase
    .from("applications")
    .update(parsed.values)
    .eq("id", id)
    .select("id");

  if (dbError) return error(t("applicationSaveError", { message: dbError.message }));
  if (!data?.length) return error(t("applicationNotFound"));

  revalidateTracker();
  return success(t("applicationSaved"));
}

export async function deleteApplication(id: string): Promise<FormState> {
  const t = await getTranslations("actions");
  const { supabase, userId } = await getSupabaseAndUserId();
  if (!userId) return error(t("notLoggedIn"));

  const { data, error: dbError } = await supabase
    .from("applications")
    .delete()
    .eq("id", id)
    .select("id");

  if (dbError) return error(t("applicationDeleteError", { message: dbError.message }));
  if (!data?.length) return error(t("applicationNotFound"));

  revalidateTracker();
  redirect("/applications?deleted=1");
}

export async function deleteApplications(ids: string[]): Promise<FormState> {
  const t = await getTranslations("actions");
  if (ids.length === 0) return error(t("noneSelected"));

  const { supabase, userId } = await getSupabaseAndUserId();
  if (!userId) return error(t("notLoggedIn"));

  // RLS only lets the user delete their own rows; their tasks are deleted too.
  const { data, error: dbError } = await supabase
    .from("applications")
    .delete()
    .in("id", ids)
    .select("id");

  if (dbError) return error(t("applicationsDeleteError", { message: dbError.message }));

  revalidateTracker();
  return success(t("applicationsDeleted", { count: data?.length ?? 0 }));
}

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------

export async function createTask(
  applicationId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslations("actions");
  const parsed = readTask(formData);
  if (!parsed.ok) return error(t(parsed.errorKey));

  const { supabase, userId } = await getSupabaseAndUserId();
  if (!userId) return error(t("notLoggedIn"));

  const { error: dbError } = await supabase
    .from("tasks")
    .insert({ ...parsed.values, application_id: applicationId, user_id: userId });

  if (dbError) return error(t("taskSaveError", { message: dbError.message }));

  revalidateTracker();
  return success(t("taskAdded", { title: parsed.values.title }));
}

export async function updateTask(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslations("actions");
  const parsed = readTask(formData);
  if (!parsed.ok) return error(t(parsed.errorKey));

  const { supabase, userId } = await getSupabaseAndUserId();
  if (!userId) return error(t("notLoggedIn"));

  const { data, error: dbError } = await supabase
    .from("tasks")
    .update(parsed.values)
    .eq("id", id)
    .select("id");

  if (dbError) return error(t("taskSaveError", { message: dbError.message }));
  if (!data?.length) return error(t("taskNotFound"));

  revalidateTracker();
  return success(t("taskSaved"));
}

export async function setTaskDone(id: string, done: boolean): Promise<FormState> {
  const t = await getTranslations("actions");
  const { supabase, userId } = await getSupabaseAndUserId();
  if (!userId) return error(t("notLoggedIn"));

  const { data, error: dbError } = await supabase
    .from("tasks")
    .update({ done })
    .eq("id", id)
    .select("id");

  if (dbError) return error(t("taskUpdateError", { message: dbError.message }));
  if (!data?.length) return error(t("taskNotFound"));

  revalidateTracker();
  return success(t(done ? "taskDone" : "taskNotDone"));
}

export async function deleteTask(id: string): Promise<FormState> {
  const t = await getTranslations("actions");
  const { supabase, userId } = await getSupabaseAndUserId();
  if (!userId) return error(t("notLoggedIn"));

  const { data, error: dbError } = await supabase
    .from("tasks")
    .delete()
    .eq("id", id)
    .select("id");

  if (dbError) return error(t("taskDeleteError", { message: dbError.message }));
  if (!data?.length) return error(t("taskNotFound"));

  revalidateTracker();
  return success(t("taskDeleted"));
}

// ---------------------------------------------------------------------------
// CSV import. The browser reads and checks the file to show a preview, then sends
// the valid rows here. Everything is checked again: data from the browser is never trusted.
// ---------------------------------------------------------------------------

/** Most rows accepted in one import (the browser checks it too). */
const MAX_IMPORT_ROWS = 500;

export type CSVImportResult =
  | {
      ok: true;
      imported: number;
      /** Already in the database, or twice in the file. */
      duplicates: number;
      /** Tasks whose application (company + position) was not found, or found more than once. */
      unmatched: number;
      /** Rows that failed the checks on the server. */
      invalid: number;
    }
  | { ok: false; message: string };

// Rows come from the browser: keep only text values, so the parsers below can trust their input.
function toRawRows(rows: unknown): RawCSVRow[] | null {
  if (!Array.isArray(rows) || rows.length > MAX_IMPORT_ROWS) return null;
  return rows.map((row) => {
    const raw: RawCSVRow = {};
    if (row && typeof row === "object") {
      for (const [key, value] of Object.entries(row)) {
        if (typeof value === "string") raw[key] = value;
      }
    }
    return raw;
  });
}

export async function importApplicationsCSV(rows: ParsedApplication[]): Promise<CSVImportResult> {
  const t = await getTranslations("csvImport");
  const raw = toRawRows(rows);
  if (!raw) return { ok: false, message: t("tooManyRows", { max: MAX_IMPORT_ROWS }) };

  const { supabase, userId } = await getSupabaseAndUserId();
  if (!userId) return { ok: false, message: (await getTranslations("actions"))("notLoggedIn") };

  const { data: existing, error: loadError } = await supabase
    .from("applications")
    .select("company, position, application_date");
  if (loadError) return { ok: false, message: t("saveError", { message: loadError.message }) };

  const known: ApplicationIdentity[] = existing ?? [];
  const toInsert: (ParsedApplication & { user_id: string })[] = [];
  let duplicates = 0;
  let invalid = 0;

  for (const row of raw.map(parseCSVRow)) {
    if (validateRow(row).length) invalid += 1;
    else if (isDuplicate(row, known)) duplicates += 1;
    else {
      toInsert.push({ ...row, user_id: userId });
      known.push(row); // the same application twice in the file is a duplicate too
    }
  }

  if (toInsert.length) {
    // One insert = one database statement: either every row is saved or none.
    const { error: dbError } = await supabase.from("applications").insert(toInsert);
    if (dbError) return { ok: false, message: t("saveError", { message: dbError.message }) };
    revalidateTracker();
  }

  return { ok: true, imported: toInsert.length, duplicates, unmatched: 0, invalid };
}

type ExistingTask = {
  title: string;
  due_date: string | null;
  applications: { company: string; position: string } | null;
};

export async function importTasksCSV(rows: ParsedTask[]): Promise<CSVImportResult> {
  const t = await getTranslations("csvImport");
  const raw = toRawRows(rows);
  if (!raw) return { ok: false, message: t("tooManyRows", { max: MAX_IMPORT_ROWS }) };

  const { supabase, userId } = await getSupabaseAndUserId();
  if (!userId) return { ok: false, message: (await getTranslations("actions"))("notLoggedIn") };

  const [applications, tasks] = await Promise.all([
    supabase.from("applications").select("id, company, position"),
    supabase.from("tasks").select("title, due_date, applications (company, position)"),
  ]);
  const loadError = applications.error ?? tasks.error;
  if (loadError) return { ok: false, message: t("saveError", { message: loadError.message }) };

  // Each task is attached to the one application with the same company + position.
  const idsByKey = new Map<string, string[]>();
  for (const app of applications.data ?? []) {
    const key = applicationKey(app.company, app.position);
    idsByKey.set(key, [...(idsByKey.get(key) ?? []), app.id]);
  }

  const known: TaskIdentity[] = ((tasks.data ?? []) as unknown as ExistingTask[]).map((task) => ({
    company: task.applications?.company ?? "",
    position: task.applications?.position ?? "",
    title: task.title,
    due_date: task.due_date,
  }));

  const toInsert: { application_id: string; user_id: string; title: string; due_date: string | null; done: boolean }[] =
    [];
  let duplicates = 0;
  let unmatched = 0;
  let invalid = 0;

  for (const row of raw.map(parseTaskCSVRow)) {
    const ids = idsByKey.get(applicationKey(row.company, row.position)) ?? [];
    if (validateTaskRow(row).length) invalid += 1;
    else if (ids.length !== 1) unmatched += 1;
    else if (isDuplicateTask(row, known)) duplicates += 1;
    else {
      toInsert.push({
        application_id: ids[0],
        user_id: userId,
        title: row.title,
        due_date: row.due_date,
        done: isTaskDone(row),
      });
      known.push(row);
    }
  }

  if (toInsert.length) {
    const { error: dbError } = await supabase.from("tasks").insert(toInsert);
    if (dbError) return { ok: false, message: t("saveError", { message: dbError.message }) };
    revalidateTracker();
  }

  return { ok: true, imported: toInsert.length, duplicates, unmatched, invalid };
}
