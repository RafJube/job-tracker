"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormMessage } from "@/components/form-message";
import { initialFormState, type FormState, type Task } from "@/lib/tracker";

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  task?: Task;
  submitLabel: string;
};

export function TaskForm({ action, task, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const idPrefix = task?.id ?? "new-task";

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <div className="grid gap-2">
          <Label htmlFor={`${idPrefix}-title`}>Title</Label>
          <Input
            id={`${idPrefix}-title`}
            name="title"
            required
            defaultValue={task?.title}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor={`${idPrefix}-due`}>Due date</Label>
          <Input
            id={`${idPrefix}-due`}
            name="due_date"
            type="date"
            defaultValue={task?.due_date ?? ""}
          />
        </div>
      </div>
      <FormMessage state={state} />
      <Button type="submit" size="sm" disabled={pending} className="self-start">
        {pending ? "Saving..." : submitLabel}
      </Button>
    </form>
  );
}
