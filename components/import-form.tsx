"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormMessage } from "@/components/form-message";
import { initialFormState, type FormState } from "@/lib/tracker";
import { useTranslations } from "next-intl";

type Props = {
  id: string;
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  submitLabel: string;
};

export function ImportForm({ id, action, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const t = useTranslations("import");

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <div className="grid gap-2">
        <Label htmlFor={id}>{t("fileLabel")}</Label>
        <Input
          id={id}
          name="file"
          type="file"
          accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          required
        />
      </div>
      <FormMessage state={state} />
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? t("importing") : submitLabel}
      </Button>
    </form>
  );
}
