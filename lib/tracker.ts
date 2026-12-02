export const STATUSES = [
  "applied",
  "interviewing",
  "offered",
  "rejected",
  "withdrawn",
] as const;
export type Status = (typeof STATUSES)[number];

/**
 * One color per status, used by the status badge and the dashboard chart.
 * badge: tinted background + readable text in light and dark mode. bar: solid fill for charts.
 */
export const STATUS_COLORS: Record<Status, { badge: string; bar: string }> = {
  applied: {
    badge: "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300",
    bar: "bg-blue-500",
  },
  interviewing: {
    badge: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300",
    bar: "bg-amber-500",
  },
  offered: {
    badge: "border-green-200 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-950 dark:text-green-300",
    bar: "bg-green-500",
  },
  rejected: {
    badge: "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300",
    bar: "bg-red-500",
  },
  withdrawn: {
    badge: "border-zinc-200 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
    bar: "bg-zinc-400",
  },
};

export type Application = {
  id: string;
  company: string;
  position: string;
  status: Status;
  application_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at?: string;
};

export type Task = {
  id: string;
  application_id: string;
  title: string;
  due_date: string | null;
  done: boolean;
  created_at: string;
  updated_at?: string;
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

/** Formats a timestamp (created_at, updated_at) as a date, using its UTC day like formatDate. */
export function formatTimestamp(value: string | null | undefined, locale: string) {
  return formatDate(value ? value.slice(0, 10) : null, locale);
}
