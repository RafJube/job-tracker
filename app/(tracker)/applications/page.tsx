import Link from "next/link";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { ApplicationForm } from "@/components/application-form";
import { FormMessage } from "@/components/form-message";
import { ApplicationsList as SelectableApplicationsList } from "@/components/applications-list";
import { createApplication } from "../actions";
import type { Application } from "@/lib/tracker";
import { cn } from "@/lib/utils";

type SearchParams = Promise<{ deleted?: string; sort?: string }>;

// labelKey refers to a message in the "applications" section of messages/<language>.json.
const SORTS = {
  name: { labelKey: "sortName", column: "company", ascending: true },
  created: { labelKey: "sortCreated", column: "created_at", ascending: false },
  updated: { labelKey: "sortUpdated", column: "updated_at", ascending: false },
} as const;
type SortKey = keyof typeof SORTS;
const DEFAULT_SORT: SortKey = "created";

function toSortKey(value: string | undefined): SortKey {
  return value && value in SORTS ? (value as SortKey) : DEFAULT_SORT;
}

function SortBar({ active }: { active: SortKey }) {
  const t = useTranslations("applications");
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-muted-foreground">{t("sortBy")}</span>
      {(Object.keys(SORTS) as SortKey[]).map((key) => (
        <Link
          key={key}
          href={`/applications?sort=${key}`}
          aria-current={key === active ? "true" : undefined}
          className={cn(
            "rounded-md border px-3 py-1",
            key === active ? "bg-foreground text-background" : "hover:bg-accent",
          )}
        >
          {t(SORTS[key].labelKey)}
        </Link>
      ))}
    </div>
  );
}

async function DeletedNotice({ searchParams }: { searchParams: SearchParams }) {
  const { deleted } = await searchParams;
  if (!deleted) return null;
  const t = await getTranslations("applications");
  return <FormMessage state={{ status: "success", message: t("deleted") }} />;
}

async function SortedApplications({ searchParams }: { searchParams: SearchParams }) {
  const sortKey = toSortKey((await searchParams).sort);
  const sort = SORTS[sortKey];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("applications")
    .select("id, company, position, status, application_date, notes, created_at")
    .order(sort.column, { ascending: sort.ascending })
    // Tie-breakers so the order is stable.
    .order("position", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    const t = await getTranslations("applications");
    return (
      <FormMessage
        state={{ status: "error", message: t("loadError", { message: error.message }) }}
      />
    );
  }

  const applications = (data ?? []) as Application[];

  return (
    <>
      <SortBar active={sortKey} />
      <SelectableApplicationsList applications={applications} />
    </>
  );
}

export default function ApplicationsPage({ searchParams }: { searchParams: SearchParams }) {
  const t = useTranslations("applications");
  const tCommon = useTranslations("common");

  return (
    <>
      <section className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold">{t("title")}</h1>
        <Suspense>
          <DeletedNotice searchParams={searchParams} />
        </Suspense>
        <Suspense fallback={<p className="text-muted-foreground">{tCommon("loading")}</p>}>
          <SortedApplications searchParams={searchParams} />
        </Suspense>
      </section>
      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">{t("addTitle")}</h2>
        <ApplicationForm action={createApplication} submitLabel={t("addSubmit")} />
      </section>
    </>
  );
}
