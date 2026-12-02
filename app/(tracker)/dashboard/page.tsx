import Link from "next/link";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { FormMessage } from "@/components/form-message";
import { StatCard } from "@/components/stat-card";
import { StatusChart } from "@/components/status-chart";
import { WeeklyChart } from "@/components/weekly-chart";
import { computeStats, toDateString, type StatsApplication, type StatsTask } from "@/lib/stats";
import { formatDate } from "@/lib/tracker";

type TaskRow = Omit<StatsTask, "company"> & { applications: { company: string } | null };

function TaskList({
  title,
  tasks,
  count,
  empty,
  locale,
  alert = false,
}: {
  title: string;
  tasks: StatsTask[];
  count: number;
  empty: string;
  locale: string;
  alert?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-medium">
        {title} <span className="text-muted-foreground tabular-nums">({count})</span>
      </h3>
      {tasks.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="flex flex-col divide-y rounded-lg border text-sm">
          {tasks.map((task) => (
            <li key={task.id}>
              <Link
                href={`/applications/${task.application_id}`}
                className="flex justify-between gap-3 px-3 py-2 hover:bg-muted/50"
              >
                <span className="truncate">
                  {task.title}
                  {task.company && <span className="text-muted-foreground"> · {task.company}</span>}
                </span>
                <span
                  className={
                    alert
                      ? "shrink-0 text-red-600 dark:text-red-400"
                      : "shrink-0 text-muted-foreground"
                  }
                >
                  {formatDate(task.due_date, locale)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

async function Dashboard() {
  const t = await getTranslations("dashboard");
  const locale = await getLocale();
  const supabase = await createClient();

  const [apps, tasks] = await Promise.all([
    supabase.from("applications").select("status, application_date"),
    supabase
      .from("tasks")
      .select("id, application_id, title, due_date, done, applications (company)"),
  ]);

  const error = apps.error ?? tasks.error;
  if (error) {
    return (
      <FormMessage state={{ status: "error", message: t("loadError", { message: error.message }) }} />
    );
  }

  const applications = (apps.data ?? []) as StatsApplication[];
  if (applications.length === 0) {
    return (
      <p className="text-muted-foreground">
        {t("empty")}{" "}
        <Link href="/applications" className="underline">
          {t("emptyAdd")}
        </Link>{" "}
        ·{" "}
        <Link href="/import" className="underline">
          {t("emptyImport")}
        </Link>
      </p>
    );
  }

  const taskRows = (tasks.data ?? []) as unknown as TaskRow[];
  const stats = computeStats(
    applications,
    taskRows.map(({ applications: app, ...task }) => ({ ...task, company: app?.company ?? null })),
    toDateString(new Date()),
  );

  const rate =
    stats.responseRate === null
      ? "—"
      : new Intl.NumberFormat(locale, { style: "percent" }).format(stats.responseRate);

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <StatCard label={t("total")} value={stats.total} />
        <StatCard label={t("active")} value={stats.active} hint={t("activeHint")} />
        <StatCard label={t("responseRate")} value={rate} hint={t("responseRateHint")} />
        <StatCard label={t("offers")} value={stats.offers} />
        <StatCard label={t("overdue")} value={stats.overdueCount} alert={stats.overdueCount > 0} />
        <StatCard label={t("upcoming")} value={stats.upcomingCount} hint={t("upcomingHint")} />
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">{t("byStatus")}</h2>
        <StatusChart data={stats.byStatus} total={stats.total} />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">{t("perWeek")}</h2>
        <WeeklyChart weeks={stats.weeks} />
        {stats.undated > 0 && (
          <p className="text-xs text-muted-foreground">{t("undated", { count: stats.undated })}</p>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">{t("tasksTitle")}</h2>
        <div className="grid md:grid-cols-2 gap-6">
          <TaskList
            title={t("overdue")}
            tasks={stats.overdue}
            count={stats.overdueCount}
            empty={t("noOverdue")}
            locale={locale}
            alert
          />
          <TaskList
            title={t("upcoming")}
            tasks={stats.upcoming}
            count={stats.upcomingCount}
            empty={t("noUpcoming")}
            locale={locale}
          />
        </div>
      </section>
    </>
  );
}

export default function DashboardPage() {
  const t = useTranslations("dashboard");
  const tCommon = useTranslations("common");
  return (
    <>
      <h1 className="text-2xl font-bold">{t("title")}</h1>
      <Suspense fallback={<p className="text-muted-foreground">{tCommon("loading")}</p>}>
        <Dashboard />
      </Suspense>
    </>
  );
}
