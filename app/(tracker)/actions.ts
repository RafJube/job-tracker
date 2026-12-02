"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { STATUSES, type FormState, type Status } from "@/lib/tracker";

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
      applied_on: optionalText(formData, "applied_on"),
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
