import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { ApplicationForm } from "@/components/application-form";
import { DeleteButton } from "@/components/delete-button";
import { FormMessage } from "@/components/form-message";
import { StatusBadge } from "@/components/status-badge";
import { TaskForm } from "@/components/task-form";
import { TaskItem } from "@/components/task-item";
import { createTask, deleteApplication, updateApplication } from "../../actions";
import type { Application, Task } from "@/lib/tracker";

type Params = Promise<{ id: string }>;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function ApplicationDetail({ params }: { params: Params }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();

  const t = await getTranslations("application");
  const supabase = await createClient();
  const [appResult, tasksResult] = await Promise.all([
    supabase
      .from("applications")
      .select("id, company, position, status, application_date, notes, created_at")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("tasks")
      .select("id, application_id, title, due_date, done, created_at, updated_at")
      .eq("application_id", id)
      .order("done")
      .order("due_date", { ascending: true, nullsFirst: false })
      .order("created_at"),
  ]);

  if (appResult.error) {
    return (
      <FormMessage
        state={{
          status: "error",
          message: t("loadError", { message: appResult.error.message }),
        }}
      />
    );
  }
  if (!appResult.data) notFound();

  const application = appResult.data as Application;
  const tasks = (tasksResult.data ?? []) as Task[];

  return (
    <>
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">
              {application.company} — {application.position}
            </h1>
            <StatusBadge status={application.status} />
          </div>
          <DeleteButton
            action={deleteApplication.bind(null, application.id)}
            confirmText={t("confirmDelete", { company: application.company })}
            label={t("delete")}
          />
        </div>
        <ApplicationForm
          action={updateApplication.bind(null, application.id)}
          application={application}
          submitLabel={t("save")}
        />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">{t("tasksTitle")}</h2>
        {tasksResult.error ? (
          <FormMessage
            state={{
              status: "error",
              message: t("tasksLoadError", { message: tasksResult.error.message }),
            }}
          />
        ) : tasks.length === 0 ? (
          <p className="text-muted-foreground">{t("noTasks")}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {tasks.map((task) => (
              <TaskItem key={task.id} task={task} />
            ))}
          </ul>
        )}
        <h3 className="font-semibold">{t("addTaskTitle")}</h3>
        <TaskForm action={createTask.bind(null, application.id)} submitLabel={t("addTaskSubmit")} />
      </section>
    </>
  );
}

export default function ApplicationPage({ params }: { params: Params }) {
  const t = useTranslations("application");
  const tCommon = useTranslations("common");
  return (
    <>
      <Link href="/applications" className="text-sm text-muted-foreground hover:underline">
        {t("back")}
      </Link>
      <Suspense fallback={<p className="text-muted-foreground">{tCommon("loading")}</p>}>
        <ApplicationDetail params={params} />
      </Suspense>
    </>
  );
}
