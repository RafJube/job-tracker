import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { FormMessage } from "@/components/form-message";
import { CsvImport } from "@/components/csv-import";
import { SortBar } from "@/components/sort-bar";
import { parseSort, type SortDir } from "@/lib/sort";
import { TaskItem } from "@/components/task-item";
import type { Task } from "@/lib/tracker";

type SearchParams = Promise<{ sort?: string; dir?: string }>;

type TaskWithApplication = Task & {
  applications: { id: string; company: string; position: string } | null;
};

// labelKey refers to a message in the "tasks" section of messages/<language>.json.
const SORTS = {
  title: { labelKey: "sortTitle", column: "title" },
  due: { labelKey: "sortDue", column: "due_date" },
  created: { labelKey: "sortCreated", column: "created_at" },
  // Needs supabase/migrations/005_tasks_updated_at.sql.
  updated: { labelKey: "sortUpdated", column: "updated_at" },
} as const;
type SortKey = keyof typeof SORTS;
const SORT_KEYS = Object.keys(SORTS) as SortKey[];
// With no sort in the URL: closest due date first.
const DEFAULT_SORT = { key: "due", dir: "asc" } as const;

function TasksSortBar({ active, dir }: { active: SortKey; dir: SortDir }) {
  const t = useTranslations("tasks");
  return (
    <SortBar
      basePath="/tasks"
      options={SORT_KEYS.map((key) => ({ key, label: t(SORTS[key].labelKey) }))}
      active={active}
      dir={dir}
    />
  );
}

async function TasksList({ searchParams }: { searchParams: SearchParams }) {
  const t = await getTranslations("tasks");
  const { key: sortKey, dir } = parseSort(await searchParams, SORT_KEYS, DEFAULT_SORT);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select(
      "id, application_id, title, due_date, done, created_at, updated_at, applications (id, company, position)",
    )
    // Open tasks always come before done ones, then the chosen sort.
    .order("done")
    // Tasks without a due date stay at the end in both directions.
    .order(SORTS[sortKey].column, { ascending: dir === "asc", nullsFirst: false })
    // Tie-breaker so the order is stable.
    .order("created_at");

  if (error) {
    return (
      <FormMessage state={{ status: "error", message: t("loadError", { message: error.message }) }} />
    );
  }

  const tasks = (data ?? []) as unknown as TaskWithApplication[];

  if (tasks.length === 0) {
    return <p className="text-muted-foreground">{t("empty")}</p>;
  }

  return (
    <>
      <TasksSortBar active={sortKey} dir={dir} />
      <ul className="flex flex-col gap-2">
        {tasks.map(({ applications, ...task }) => (
          <TaskItem key={task.id} task={task} application={applications ?? undefined} />
        ))}
      </ul>
    </>
  );
}

export default function TasksPage({ searchParams }: { searchParams: SearchParams }) {
  const t = useTranslations("tasks");
  const tCommon = useTranslations("common");
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">{t("title")}</h1>
      <CsvImport kind="tasks" />
      <Suspense fallback={<p className="text-muted-foreground">{tCommon("loading")}</p>}>
        <TasksList searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
