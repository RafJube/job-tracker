export const STATUSES = [
  "applied",
  "interviewing",
  "offered",
  "rejected",
  "withdrawn",
] as const;
export type Status = (typeof STATUSES)[number];

export type Application = {
  id: string;
  company: string;
  position: string;
  status: Status;
  application_date: string | null;
  notes: string | null;
  created_at: string;
};

export type Task = {
  id: string;
  application_id: string;
  title: string;
  due_date: string | null;
  done: boolean;
  created_at: string;
};

export type FormState = {
  status: "idle" | "success" | "error";
  message: string;
  /** Optional list shown under the message (e.g. import errors per row). */
  details?: string[];
};

export const initialFormState: FormState = { status: "idle", message: "" };

/** Formats a YYYY-MM-DD date for the given language, e.g. "5 déc. 2026" / "5 Dec 2026". */
export function formatDate(value: string | null, locale: string) {
  if (!value) return "—";
  // Dates are stored as YYYY-MM-DD; parse as UTC so the day never shifts.
  return new Date(`${value}T00:00:00Z`).toLocaleDateString(locale, {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
