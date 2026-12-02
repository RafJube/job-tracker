import { ImportForm } from "@/components/import-form";
import { importApplications, importTasks } from "../actions";
import { STATUSES } from "@/lib/tracker";

function Columns({ rows }: { rows: [string, string][] }) {
  return (
    <ul className="text-sm text-muted-foreground list-disc pl-5">
      {rows.map(([column, description]) => (
        <li key={column}>
          <code className="text-foreground">{column}</code> — {description}
        </li>
      ))}
    </ul>
  );
}

export default function ImportPage() {
  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">Import</h1>
        <p className="text-sm text-muted-foreground">
          Upload a .csv or .xlsx file with a header row (for Excel, the first sheet is used).
          If any row has a problem, nothing is imported and the problems are listed.
        </p>
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">Applications</h2>
        <Columns
          rows={[
            ["company", "required"],
            ["position", "required"],
            ["status", `one of ${STATUSES.join(", ")} (empty = applied)`],
            ["application_date", "YYYY-MM-DD, optional"],
            ["notes", "optional"],
          ]}
        />
        <ImportForm id="applications-file" action={importApplications} submitLabel="Import applications" />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">Tasks</h2>
        <Columns
          rows={[
            ["company", "required — with position, must match one of your applications"],
            ["position", "required"],
            ["title", "required"],
            ["due_date", "YYYY-MM-DD, optional"],
            ["done", "true/false, yes/no or 1/0 (empty = not done)"],
          ]}
        />
        <ImportForm id="tasks-file" action={importTasks} submitLabel="Import tasks" />
      </section>
    </>
  );
}
