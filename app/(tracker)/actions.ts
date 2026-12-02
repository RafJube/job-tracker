"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { STATUSES, type FormState, type Status } from "@/lib/tracker";
import {
  applicationKey,
  readTableFile,
  validateApplications,
  validateTasks,
  type ImportTranslator,
} from "@/lib/import";

// Every message returned to the user is translated into the current language
// (see messages/<language>.json, sections "actions" and "importResult").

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
// Import (CSV / Excel). All or nothing: if any row is invalid, nothing is saved.
// ---------------------------------------------------------------------------

const MAX_LISTED_ERRORS = 20;

async function importTranslator() {
  const t = await getTranslations("importResult");
  return t as unknown as ImportTranslator;
}

function importErrors(errors: string[], t: ImportTranslator): FormState {
  const shown = errors.slice(0, MAX_LISTED_ERRORS);
  if (errors.length > shown.length) {
    shown.push(t("more", { count: errors.length - shown.length }));
  }
  return {
    status: "error",
    message: t("nothingImported", { count: errors.length }),
    details: shown,
  };
}

export async function importApplications(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await importTranslator();
  const tActions = await getTranslations("actions");

  const file = await readTableFile(formData.get("file") as File | null, t);
  if (!file.ok) return error(file.error);

  const { values, errors } = validateApplications(file.rows, t);
  if (errors.length) return importErrors(errors, t);

  const { supabase, userId } = await getSupabaseAndUserId();
  if (!userId) return error(tActions("notLoggedIn"));

  // One insert = one database statement, so either every row is saved or none.
  const { error: dbError } = await supabase
    .from("applications")
    .insert(values.map((v) => ({ ...v, user_id: userId })));

  if (dbError) return error(t("dbError", { message: dbError.message }));

  revalidateTracker();
  return success(t("applicationsImported", { count: values.length }));
}

export async function importTasks(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await importTranslator();
  const tActions = await getTranslations("actions");

  const file = await readTableFile(formData.get("file") as File | null, t);
  if (!file.ok) return error(file.error);

  const { values, errors } = validateTasks(file.rows, t);
  if (errors.length) return importErrors(errors, t);

  const { supabase, userId } = await getSupabaseAndUserId();
  if (!userId) return error(tActions("notLoggedIn"));

  // Match each task to one of the user's applications by company + position.
  const { data: applications, error: loadError } = await supabase
    .from("applications")
    .select("id, company, position");
  if (loadError) return error(t("loadApplicationsError", { message: loadError.message }));

  const idsByKey = new Map<string, string[]>();
  for (const app of applications ?? []) {
    const key = applicationKey(app.company, app.position);
    idsByKey.set(key, [...(idsByKey.get(key) ?? []), app.id]);
  }

  const matchErrors: string[] = [];
  const rows = values.flatMap((task) => {
    const ids = idsByKey.get(applicationKey(task.company, task.position)) ?? [];
    if (ids.length !== 1) {
      const application = `${task.company} — ${task.position}`;
      matchErrors.push(
        t(ids.length === 0 ? "noMatch" : "ambiguous", { line: task.line, application }),
      );
      return [];
    }
    return [
      {
        application_id: ids[0],
        user_id: userId,
        title: task.title,
        due_date: task.due_date,
        done: task.done,
      },
    ];
  });
  if (matchErrors.length) return importErrors(matchErrors, t);

  const { error: dbError } = await supabase.from("tasks").insert(rows);
  if (dbError) return error(t("dbError", { message: dbError.message }));

  revalidateTracker();
  return success(t("tasksImported", { count: rows.length }));
}
