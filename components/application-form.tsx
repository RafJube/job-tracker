"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FormMessage } from "@/components/form-message";
import {
  STATUSES,
  initialFormState,
  type Application,
  type FormState,
} from "@/lib/tracker";
import { useTranslations } from "next-intl";

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  application?: Application;
  submitLabel: string;
};

export function ApplicationForm({ action, application, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const t = useTranslations("applicationForm");
  const tStatus = useTranslations("status");
  const tCommon = useTranslations("common");

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="company">{t("company")}</Label>
          <Input id="company" name="company" required defaultValue={application?.company} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="position">{t("position")}</Label>
          <Input id="position" name="position" required defaultValue={application?.position} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="status">{t("status")}</Label>
          {/* key: remount when the saved status changes, so React's post-submit
              form reset shows the saved value instead of the first one. */}
          <Select
            key={application?.status ?? "new"}
            id="status"
            name="status"
            defaultValue={application?.status ?? "applied"}
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {tStatus(status)}
              </option>
            ))}
          </Select>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="application_date">{t("applicationDate")}</Label>
          <Input
            id="application_date"
            name="application_date"
            type="date"
            defaultValue={application?.application_date ?? ""}
          />
        </div>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="notes">{t("notes")}</Label>
        <Textarea id="notes" name="notes" defaultValue={application?.notes ?? ""} />
      </div>
      <FormMessage state={state} />
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? tCommon("saving") : submitLabel}
      </Button>
    </form>
  );
}
