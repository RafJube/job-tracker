"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { STATUSES, type FormState, type Status } from "@/lib/tracker";
import {
  applicationKey,
  readTableFile,
  validateApplications,
  validateTasks,
} from "@/lib/import";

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

const NOT_LOGGED_IN = error("You are not logged in. Please log in again.");

function readApplication(formData: FormData) {
  const company = text(formData, "company");
  const position = text(formData, "position");
  const status = text(formData, "status") as Status;

  if (!company) return { ok: false, error: "Company is required." } as const;
  if (!position) return { ok: false, error: "Position is required." } as const;
  if (!STATUSES.includes(status)) return { ok: false, error: "Please pick a valid status." } as const;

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
  if (!title) return { ok: false, error: "Title is required." } as const;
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
  const parsed = readApplication(formData);
  if (!parsed.ok) return error(parsed.error);

  const { supabase, userId } = await getSupabaseAndUserId();
  if (!userId) return NOT_LOGGED_IN;

  const { error: dbError } = await supabase
    .from("applications")
    .insert({ ...parsed.values, user_id: userId });

  if (dbError) return error(`Could not save the application: ${dbError.message}`);

  revalidateTracker();
  return success(`Application to ${parsed.values.company} saved.`);
}

export async function updateApplication(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = readApplication(formData);
  if (!parsed.ok) return error(parsed.error);

  const { supabase, userId } = await getSupabaseAndUserId();
  if (!userId) return NOT_LOGGED_IN;

  const { data, error: dbError } = await supabase
    .from("applications")
    .update(parsed.values)
    .eq("id", id)
    .select("id");

  if (dbError) return error(`Could not save the application: ${dbError.message}`);
  if (!data?.length) return error("Application not found.");

  revalidateTracker();
  return success("Application saved.");
}

export async function deleteApplication(id: string): Promise<FormState> {
  const { supabase, userId } = await getSupabaseAndUserId();
  if (!userId) return NOT_LOGGED_IN;

  const { data, error: dbError } = await supabase
    .from("applications")
    .delete()
    .eq("id", id)
    .select("id");

  if (dbError) return error(`Could not delete the application: ${dbError.message}`);
  if (!data?.length) return error("Application not found.");

  revalidateTracker();
  redirect("/applications?deleted=1");
}

export async function deleteApplications(ids: string[]): Promise<FormState> {
  if (ids.length === 0) return error("No applications selected.");

  const { supabase, userId } = await getSupabaseAndUserId();
  if (!userId) return NOT_LOGGED_IN;

  // RLS only lets the user delete their own rows; their tasks are deleted too.
  const { data, error: dbError } = await supabase
    .from("applications")
    .delete()
    .in("id", ids)
    .select("id");

  if (dbError) return error(`Could not delete the applications: ${dbError.message}`);

  const count = data?.length ?? 0;
  revalidateTracker();
  return success(`${count} application${count === 1 ? "" : "s"} deleted.`);
}

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------

export async function createTask(
  applicationId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = readTask(formData);
  if (!parsed.ok) return error(parsed.error);

  const { supabase, userId } = await getSupabaseAndUserId();
  if (!userId) return NOT_LOGGED_IN;

  const { error: dbError } = await supabase
    .from("tasks")
    .insert({ ...parsed.values, application_id: applicationId, user_id: userId });

  if (dbError) return error(`Could not save the task: ${dbError.message}`);

  revalidateTracker();
  return success(`Task "${parsed.values.title}" added.`);
}

export async function updateTask(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = readTask(formData);
  if (!parsed.ok) return error(parsed.error);

  const { supabase, userId } = await getSupabaseAndUserId();
  if (!userId) return NOT_LOGGED_IN;

  const { data, error: dbError } = await supabase
    .from("tasks")
    .update(parsed.values)
    .eq("id", id)
    .select("id");

  if (dbError) return error(`Could not save the task: ${dbError.message}`);
  if (!data?.length) return error("Task not found.");

  revalidateTracker();
  return success("Task saved.");
}

export async function setTaskDone(id: string, done: boolean): Promise<FormState> {
  const { supabase, userId } = await getSupabaseAndUserId();
  if (!userId) return NOT_LOGGED_IN;

  const { data, error: dbError } = await supabase
    .from("tasks")
    .update({ done })
    .eq("id", id)
    .select("id");

  if (dbError) return error(`Could not update the task: ${dbError.message}`);
  if (!data?.length) return error("Task not found.");

  revalidateTracker();
  return success(done ? "Task marked as done." : "Task marked as not done.");
}

export async function deleteTask(id: string): Promise<FormState> {
  const { supabase, userId } = await getSupabaseAndUserId();
  if (!userId) return NOT_LOGGED_IN;

  const { data, error: dbError } = await supabase
    .from("tasks")
    .delete()
    .eq("id", id)
    .select("id");

  if (dbError) return error(`Could not delete the task: ${dbError.message}`);
  if (!data?.length) return error("Task not found.");

  revalidateTracker();
  return success("Task deleted.");
}

// ---------------------------------------------------------------------------
// Import (CSV / Excel). All or nothing: if any row is invalid, nothing is saved.
// ---------------------------------------------------------------------------

const MAX_LISTED_ERRORS = 20;

function importErrors(errors: string[]): FormState {
  const shown = errors.slice(0, MAX_LISTED_ERRORS);
  if (errors.length > shown.length) shown.push(`…and ${errors.length - shown.length} more.`);
  return {
    status: "error",
    message: `Nothing was imported. Fix ${errors.length === 1 ? "this problem" : "these problems"} and try again:`,
    details: shown,
  };
}

export async function importApplications(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const file = await readTableFile(formData.get("file") as File | null);
  if (!file.ok) return error(file.error);

  const { values, errors } = validateApplications(file.rows);
  if (errors.length) return importErrors(errors);

  const { supabase, userId } = await getSupabaseAndUserId();
  if (!userId) return NOT_LOGGED_IN;

  // One insert = one database statement, so either every row is saved or none.
  const { error: dbError } = await supabase
    .from("applications")
    .insert(values.map((v) => ({ ...v, user_id: userId })));

  if (dbError) return error(`Nothing was imported: ${dbError.message}`);

  revalidateTracker();
  return success(
    `${values.length} application${values.length === 1 ? "" : "s"} imported.`,
  );
}

export async function importTasks(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const file = await readTableFile(formData.get("file") as File | null);
  if (!file.ok) return error(file.error);

  const { values, errors } = validateTasks(file.rows);
  if (errors.length) return importErrors(errors);

  const { supabase, userId } = await getSupabaseAndUserId();
  if (!userId) return NOT_LOGGED_IN;

  // Match each task to one of the user's applications by company + position.
  const { data: applications, error: loadError } = await supabase
    .from("applications")
    .select("id, company, position");
  if (loadError) return error(`Could not load your applications: ${loadError.message}`);

  const idsByKey = new Map<string, string[]>();
  for (const app of applications ?? []) {
    const key = applicationKey(app.company, app.position);
    idsByKey.set(key, [...(idsByKey.get(key) ?? []), app.id]);
  }

  const matchErrors: string[] = [];
  const rows = values.flatMap((task) => {
    const ids = idsByKey.get(applicationKey(task.company, task.position)) ?? [];
    if (ids.length !== 1) {
      matchErrors.push(
        ids.length === 0
          ? `Row ${task.line}: no application "${task.company} — ${task.position}" found. Import or create it first.`
          : `Row ${task.line}: several applications match "${task.company} — ${task.position}".`,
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
  if (matchErrors.length) return importErrors(matchErrors);

  const { error: dbError } = await supabase.from("tasks").insert(rows);
  if (dbError) return error(`Nothing was imported: ${dbError.message}`);

  revalidateTracker();
  return success(`${rows.length} task${rows.length === 1 ? "" : "s"} imported.`);
}
