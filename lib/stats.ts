import { STATUSES, type Status } from "@/lib/tracker";

export type StatsApplication = {
  status: Status;
  application_date: string | null;
};

export type StatsTask = {
  id: string;
  application_id: string;
  title: string;
  due_date: string | null;
  done: boolean;
  company: string | null;
};

export type WeekBucket = {
  /** Monday of the week, YYYY-MM-DD. */
  start: string;
  count: number;
};

export type Stats = {
  total: number;
  active: number;
  offers: number;
  /** Share of applications (excluding withdrawn) that got an answer, 0–1. null when nothing to divide. */
  responseRate: number | null;
  byStatus: { status: Status; count: number }[];
  weeks: WeekBucket[];
  /** Applications without an application_date (not shown in the weekly chart). */
  undated: number;
  overdue: StatsTask[];
  overdueCount: number;
  upcoming: StatsTask[];
  upcomingCount: number;
};

const DAY = 24 * 60 * 60 * 1000;
const WEEKS = 12;
const LIST_LIMIT = 5;

/** YYYY-MM-DD in UTC (dates are stored without time zone). */
export function toDateString(date: Date) {
  return date.toISOString().slice(0, 10);
}

function parseDate(value: string) {
  return new Date(`${value}T00:00:00Z`);
}

function mondayOf(date: Date) {
  const day = (date.getUTCDay() + 6) % 7; // Monday = 0
  return new Date(date.getTime() - day * DAY);
}

function byDueDate(a: StatsTask, b: StatsTask) {
  return (a.due_date ?? "").localeCompare(b.due_date ?? "");
}

/** `today` is a YYYY-MM-DD string. */
export function computeStats(
  applications: StatsApplication[],
  tasks: StatsTask[],
  today: string,
): Stats {
  const counts = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<Status, number>;
  for (const app of applications) counts[app.status] += 1;

  const total = applications.length;
  const answered = counts.interviewing + counts.offered + counts.rejected;
  const considered = total - counts.withdrawn;

  // Weekly buckets: the current week and the 11 before it.
  const currentMonday = mondayOf(parseDate(today));
  const weeks: WeekBucket[] = [];
  for (let i = WEEKS - 1; i >= 0; i--) {
    weeks.push({ start: toDateString(new Date(currentMonday.getTime() - i * 7 * DAY)), count: 0 });
  }
  const firstWeek = weeks[0].start;
  let undated = 0;
  for (const app of applications) {
    if (!app.application_date) {
      undated += 1;
      continue;
    }
    const week = toDateString(mondayOf(parseDate(app.application_date)));
    if (week < firstWeek) continue;
    const bucket = weeks.find((w) => w.start === week);
    if (bucket) bucket.count += 1;
  }

  // Open tasks: overdue (before today) and due in the next 7 days (today included).
  const weekAhead = toDateString(new Date(parseDate(today).getTime() + 7 * DAY));
  const open = tasks.filter((task) => !task.done && task.due_date);
  const overdue = open.filter((task) => task.due_date! < today).sort(byDueDate);
  const upcoming = open
    .filter((task) => task.due_date! >= today && task.due_date! < weekAhead)
    .sort(byDueDate);

  return {
    total,
    active: counts.applied + counts.interviewing,
    offers: counts.offered,
    responseRate: considered > 0 ? answered / considered : null,
    byStatus: STATUSES.map((status) => ({ status, count: counts[status] })),
    weeks,
    undated,
    overdue: overdue.slice(0, LIST_LIMIT),
    overdueCount: overdue.length,
    upcoming: upcoming.slice(0, LIST_LIMIT),
    upcomingCount: upcoming.length,
  };
}
