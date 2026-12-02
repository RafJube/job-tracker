"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DeleteButton } from "@/components/delete-button";
import { FormMessage } from "@/components/form-message";
import { TaskForm } from "@/components/task-form";
import { deleteTask, setTaskDone, updateTask } from "@/app/(tracker)/actions";
import { formatDate, formatTimestamp, initialFormState, type Task } from "@/lib/tracker";
import { cn } from "@/lib/utils";
import { useLocale, useTranslations } from "next-intl";

type Props = {
  task: Task;
  application?: { id: string; company: string; position: string };
};

export function TaskItem({ task, application }: Props) {
  const [editing, setEditing] = useState(false);
  const [toggleState, setToggleState] = useState(initialFormState);
  const [pending, startTransition] = useTransition();
  const t = useTranslations("task");
  const tCommon = useTranslations("common");
  const locale = useLocale();

  function toggle(done: boolean) {
    startTransition(async () => {
      const result = await setTaskDone(task.id, done);
      setToggleState(result.status === "error" ? result : initialFormState);
    });
  }

  return (
    <li className="flex flex-col gap-3 rounded-md border p-3">
      <div className="flex items-start gap-3">
        <Checkbox
          id={`done-${task.id}`}
          checked={task.done}
          disabled={pending}
          onCheckedChange={(checked) => toggle(checked === true)}
          className="mt-1"
          aria-label={t(task.done ? "markNotDone" : "markDone")}
        />
        <div className="flex-1">
          <label
            htmlFor={`done-${task.id}`}
            className={cn("font-medium", task.done && "line-through text-muted-foreground")}
          >
            {task.title}
          </label>
          <p className="text-sm text-muted-foreground">
            {t("due", { date: formatDate(task.due_date, locale) })}
            {application && (
              <>
                {" · "}
                <Link href={`/applications/${application.id}`} className="underline">
                  {application.company} — {application.position}
                </Link>
              </>
            )}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {t("createdOn", { date: formatTimestamp(task.created_at, locale) })}
            {task.updated_at && (
              <> · {t("updatedOn", { date: formatTimestamp(task.updated_at, locale) })}</>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setEditing((v) => !v)}>
            {editing ? tCommon("close") : tCommon("edit")}
          </Button>
          <DeleteButton
            action={deleteTask.bind(null, task.id)}
            confirmText={t("confirmDelete", { title: task.title })}
          />
        </div>
      </div>
      <FormMessage state={toggleState} />
      {editing && (
        <TaskForm
          action={updateTask.bind(null, task.id)}
          task={task}
          submitLabel={t("save")}
        />
      )}
    </li>
  );
}
