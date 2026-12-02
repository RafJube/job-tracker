import { useTranslations } from "next-intl";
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
  const t = useTranslations("import");

  // Column names stay in English in every language: they must match the file headers.
  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("intro")}</p>
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">{t("applicationsTitle")}</h2>
        <p className="text-sm text-muted-foreground">{t("columnsIntro")}</p>
        <Columns
          rows={[
            ["company", t("colRequired")],
            ["position", t("colRequired")],
            ["status", t("colStatus", { values: STATUSES.join(", ") })],
            ["application_date", t("colDate")],
            ["notes", t("colOptional")],
          ]}
        />
        <ImportForm
          id="applications-file"
          action={importApplications}
          submitLabel={t("importApplications")}
        />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">{t("tasksTitle")}</h2>
        <p className="text-sm text-muted-foreground">{t("columnsIntro")}</p>
        <Columns
          rows={[
            ["company", t("colCompanyTask")],
            ["position", t("colRequired")],
            ["title", t("colRequired")],
            ["due_date", t("colDate")],
            ["done", t("colDone")],
          ]}
        />
        <ImportForm id="tasks-file" action={importTasks} submitLabel={t("importTasks")} />
      </section>
    </>
  );
}
