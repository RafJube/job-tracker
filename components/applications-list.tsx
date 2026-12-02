"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormMessage } from "@/components/form-message";
import { StatusBadge } from "@/components/status-badge";
import { deleteApplications } from "@/app/(tracker)/actions";
import { formatDate, formatTimestamp, initialFormState, type Application } from "@/lib/tracker";
import { useLocale, useTranslations } from "next-intl";

export function ApplicationsList({ applications }: { applications: Application[] }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [state, setState] = useState(initialFormState);
  const [pending, startTransition] = useTransition();
  const t = useTranslations("applications");
  const tCommon = useTranslations("common");
  const locale = useLocale();

  // Ignore ids that are no longer in the list (e.g. after a delete).
  const selectedIds = applications.filter((a) => selected.has(a.id)).map((a) => a.id);
  const allSelected = selectedIds.length === applications.length;
  const someSelected = selectedIds.length > 0 && !allSelected;

  function toggle(id: string, checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function toggleAll(checked: boolean) {
    setSelected(checked ? new Set(applications.map((a) => a.id)) : new Set());
  }

  function deleteSelected() {
    const count = selectedIds.length;
    if (!window.confirm(t("confirmBulkDelete", { count }))) return;

    startTransition(async () => {
      const result = await deleteApplications(selectedIds);
      setState(result);
      if (result.status === "success") setSelected(new Set());
    });
  }

  if (applications.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        <FormMessage state={state} />
        <p className="text-muted-foreground">{t("empty")}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <label className="flex items-center gap-2">
          <Checkbox
            checked={allSelected ? true : someSelected ? "indeterminate" : false}
            onCheckedChange={(checked) => toggleAll(checked === true)}
            aria-label={t("selectAllAria")}
          />
          {selectedIds.length > 0 ? t("selectedCount", { count: selectedIds.length }) : t("selectAll")}
        </label>
        <Button
          variant="destructive"
          size="sm"
          disabled={selectedIds.length === 0 || pending}
          onClick={deleteSelected}
        >
          {pending ? tCommon("deleting") : t("deleteSelected", { count: selectedIds.length })}
        </Button>
      </div>

      <FormMessage state={state} />

      <ul className="flex flex-col divide-y rounded-md border">
        {applications.map((app) => (
          <li key={app.id} className="flex items-center gap-3 pl-4 hover:bg-accent">
            <Checkbox
              checked={selected.has(app.id)}
              onCheckedChange={(checked) => toggle(app.id, checked === true)}
              aria-label={t("selectOneAria", { name: `${app.company} — ${app.position}` })}
            />
            <Link
              href={`/applications/${app.id}`}
              className="flex flex-1 flex-wrap items-center justify-between gap-3 py-4 pr-4"
            >
              <div>
                <p className="font-medium">{app.company}</p>
                <p className="text-sm text-muted-foreground">{app.position}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {t("createdOn", { date: formatTimestamp(app.created_at, locale) })}
                  {app.updated_at && (
                    <> · {t("updatedOn", { date: formatTimestamp(app.updated_at, locale) })}</>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-4 text-sm">
                <span className="text-muted-foreground">
                  {t("appliedOn", { date: formatDate(app.application_date, locale) })}
                </span>
                <StatusBadge status={app.status} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
