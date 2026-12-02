import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { FormMessage } from "@/components/form-message";
import { TaskItem } from "@/components/task-item";
import type { Task } from "@/lib/tracker";

type TaskWithApplication = Task & {
  applications: { id: string; company: string; position: string } | null;
};

async function TasksList() {
  const t = await getTranslations("tasks");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select(
      "id, application_id, title, due_date, done, created_at, applications (id, company, position)",
    )
    .order("done")
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("created_at");

  if (error) {
    return (
      <FormMessage state={{ status: "error", message: t("loadError", { message: error.message }) }} />
    );
  }

  const tasks = (data ?? []) as unknown as TaskWithApplication[];

  if (tasks.length === 0) {
    return (
      <p className="text-muted-foreground">
        {t("empty")}
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-2">
      {tasks.map(({ applications, ...task }) => (
        <TaskItem key={task.id} task={task} application={applications ?? undefined} />
      ))}
    </ul>
  );
}

export default function TasksPage() {
  const t = useTranslations("tasks");
  const tCommon = useTranslations("common");
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">{t("title")}</h1>
      <Suspense fallback={<p className="text-muted-foreground">{tCommon("loading")}</p>}>
        <TasksList />
      </Suspense>
    </section>
  );
}
