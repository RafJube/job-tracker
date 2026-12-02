"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/form-message";
import { initialFormState, type FormState } from "@/lib/tracker";
import { useTranslations } from "next-intl";

type Props = {
  action: () => Promise<FormState>;
  confirmText: string;
  label?: string;
};

export function DeleteButton({ action, confirmText, label }: Props) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const t = useTranslations("common");

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!window.confirm(confirmText)) event.preventDefault();
      }}
      className="flex flex-col gap-2"
    >
      <Button type="submit" variant="destructive" size="sm" disabled={pending}>
        {pending ? t("deleting") : (label ?? t("delete"))}
      </Button>
      {state.status === "error" && <FormMessage state={state} />}
    </form>
  );
}
