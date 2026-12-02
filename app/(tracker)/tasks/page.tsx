import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { FormMessage } from "@/components/form-message";
import { TaskItem } from "@/components/task-item";
import type { Task } from "@/lib/tracker";

type TaskWithApplication = Task & {
  applications: { id: string; company: string; position: string } | null;
};

async function TasksList() {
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
      <FormMessage state={{ status: "error", message: `Could not load tasks: ${error.message}` }} />
    );
  }

  const tasks = (data ?? []) as unknown as TaskWithApplication[];

  if (tasks.length === 0) {
    return (
      <p className="text-muted-foreground">
        No tasks yet. Open an application to add a task to it.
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
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">Tasks</h1>
      <Suspense fallback={<p className="text-muted-foreground">Loading...</p>}>
        <TasksList />
      </Suspense>
    </section>
  );
}
