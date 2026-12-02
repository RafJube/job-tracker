import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { ApplicationForm } from "@/components/application-form";
import { FormMessage } from "@/components/form-message";
import { ApplicationsList as SelectableApplicationsList } from "@/components/applications-list";
import { createApplication } from "../actions";
import type { Application } from "@/lib/tracker";
import { cn } from "@/lib/utils";

type SearchParams = Promise<{ deleted?: string; sort?: string }>;

const SORTS = {
  name: { label: "Name (A–Z)", column: "company", ascending: true },
  created: { label: "Created (newest)", column: "created_at", ascending: false },
  updated: { label: "Updated (newest)", column: "updated_at", ascending: false },
} as const;
type SortKey = keyof typeof SORTS;
const DEFAULT_SORT: SortKey = "created";

function toSortKey(value: string | undefined): SortKey {
  return value && value in SORTS ? (value as SortKey) : DEFAULT_SORT;
}

function SortBar({ active }: { active: SortKey }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-muted-foreground">Sort by:</span>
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
          {SORTS[key].label}
        </Link>
      ))}
    </div>
  );
}

async function DeletedNotice({ searchParams }: { searchParams: SearchParams }) {
  const { deleted } = await searchParams;
  if (!deleted) return null;
  return <FormMessage state={{ status: "success", message: "Application deleted." }} />;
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
    return (
      <FormMessage
        state={{ status: "error", message: `Could not load applications: ${error.message}` }}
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
  return (
    <>
      <section className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold">Applications</h1>
        <Suspense>
          <DeletedNotice searchParams={searchParams} />
        </Suspense>
        <Suspense fallback={<p className="text-muted-foreground">Loading...</p>}>
          <SortedApplications searchParams={searchParams} />
        </Suspense>
      </section>
      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">Add an application</h2>
        <ApplicationForm action={createApplication} submitLabel="Add application" />
      </section>
    </>
  );
}
