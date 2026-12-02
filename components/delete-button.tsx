"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/form-message";
import { initialFormState, type FormState } from "@/lib/tracker";

type Props = {
  action: () => Promise<FormState>;
  confirmText: string;
  label?: string;
};

export function DeleteButton({ action, confirmText, label = "Delete" }: Props) {
  const [state, formAction, pending] = useActionState(action, initialFormState);

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!window.confirm(confirmText)) event.preventDefault();
      }}
      className="flex flex-col gap-2"
    >
      <Button type="submit" variant="destructive" size="sm" disabled={pending}>
        {pending ? "Deleting..." : label}
      </Button>
      {state.status === "error" && <FormMessage state={state} />}
    </form>
  );
}
