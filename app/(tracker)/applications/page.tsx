import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { ApplicationForm } from "@/components/application-form";
import { FormMessage } from "@/components/form-message";
import { StatusBadge } from "@/components/status-badge";
import { createApplication } from "../actions";
import { formatDate, type Application } from "@/lib/tracker";

type SearchParams = Promise<{ deleted?: string }>;

async function DeletedNotice({ searchParams }: { searchParams: SearchParams }) {
  const { deleted } = await searchParams;
  if (!deleted) return null;
  return <FormMessage state={{ status: "success", message: "Application deleted." }} />;
}

async function ApplicationsList() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("applications")
    .select("id, company, position, status, applied_on, notes, created_at")
    .order("applied_on", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <FormMessage
        state={{ status: "error", message: `Could not load applications: ${error.message}` }}
      />
    );
  }

  const applications = (data ?? []) as Application[];

  if (applications.length === 0) {
    return <p className="text-muted-foreground">No applications yet. Add your first one below.</p>;
  }

  return (
    <ul className="flex flex-col divide-y rounded-md border">
      {applications.map((app) => (
        <li key={app.id}>
          <Link
            href={`/applications/${app.id}`}
            className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-accent"
          >
            <div>
              <p className="font-medium">{app.company}</p>
              <p className="text-sm text-muted-foreground">{app.position}</p>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <span className="text-muted-foreground">Applied {formatDate(app.applied_on)}</span>
              <StatusBadge status={app.status} />
            </div>
          </Link>
        </li>
      ))}
    </ul>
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
          <ApplicationsList />
        </Suspense>
      </section>
      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">Add an application</h2>
        <ApplicationForm action={createApplication} submitLabel="Add application" />
      </section>
    </>
  );
}
