export const STATUSES = [
  "applied",
  "interviewing",
  "offered",
  "rejected",
  "withdrawn",
] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<Status, string> = {
  applied: "Applied",
  interviewing: "Interviewing",
  offered: "Offered",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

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

export function formatDate(value: string | null) {
  if (!value) return "—";
  // Dates are stored as YYYY-MM-DD; parse as UTC so the day never shifts.
  return new Date(`${value}T00:00:00Z`).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
