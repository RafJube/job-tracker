import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { ApplicationForm } from "@/components/application-form";
import { FormMessage } from "@/components/form-message";
import { ApplicationsList as SelectableApplicationsList } from "@/components/applications-list";
import { createApplication } from "../actions";
import { CsvImport } from "@/components/csv-import";
import { SortBar } from "@/components/sort-bar";
import { parseSort, type SortDir } from "@/lib/sort";
import type { Application } from "@/lib/tracker";

type SearchParams = Promise<{ deleted?: string; sort?: string; dir?: string }>;

// labelKey refers to a message in the "applications" section of messages/<language>.json.
const SORTS = {
  name: { labelKey: "sortName", column: "company" },
  created: { labelKey: "sortCreated", column: "created_at" },
  updated: { labelKey: "sortUpdated", column: "updated_at" },
} as const;
type SortKey = keyof typeof SORTS;
const SORT_KEYS = Object.keys(SORTS) as SortKey[];
// With no sort in the URL: newest applications first.
const DEFAULT_SORT = { key: "created", dir: "desc" } as const;

function ApplicationsSortBar({ active, dir }: { active: SortKey; dir: SortDir }) {
  const t = useTranslations("applications");
  return (
    <SortBar
      basePath="/applications"
      options={SORT_KEYS.map((key) => ({ key, label: t(SORTS[key].labelKey) }))}
      active={active}
      dir={dir}
    />
  );
}

async function DeletedNotice({ searchParams }: { searchParams: SearchParams }) {
  const { deleted } = await searchParams;
  if (!deleted) return null;
  const t = await getTranslations("applications");
  return <FormMessage state={{ status: "success", message: t("deleted") }} />;
}

async function SortedApplications({ searchParams }: { searchParams: SearchParams }) {
  const { key: sortKey, dir } = parseSort(await searchParams, SORT_KEYS, DEFAULT_SORT);
  const column = SORTS[sortKey].column;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("applications")
    .select("id, company, position, status, application_date, notes, created_at, updated_at")
    .order(column, { ascending: dir === "asc" })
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
      <ApplicationsSortBar active={sortKey} dir={dir} />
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
        <CsvImport kind="applications" />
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
