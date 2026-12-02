"use client";

import { useRef, useState, useTransition } from "react";
import { Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/form-message";
import { StatusBadge } from "@/components/status-badge";
import {
  importApplicationsCSV,
  importTasksCSV,
  type CSVImportResult,
} from "@/app/(tracker)/actions";
import {
  checkRows,
  isTaskDone,
  missingColumns,
  parseCSVRow,
  parseCSVText,
  parseTaskCSVRow,
  validateRow,
  validateTaskRow,
  type ParsedApplication,
  type ParsedTask,
  type TaskValidationError,
  type ValidationError,
} from "@/lib/csv-import";
import { STATUSES, type FormState, type Status } from "@/lib/tracker";

const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_ROWS = 500;

type Kind = "applications" | "tasks";
type RowError = ValidationError | TaskValidationError;

type Preview =
  | { kind: "applications"; file: string; valid: { line: number; row: ParsedApplication }[]; invalid: { line: number; errors: RowError[] }[] }
  | { kind: "tasks"; file: string; valid: { line: number; row: ParsedTask }[]; invalid: { line: number; errors: RowError[] }[] };

// Column names stay in English in every language: they must match the file headers.
const COLUMNS: Record<Kind, { required: string[]; all: string[] }> = {
  applications: {
    required: ["company", "position", "status"],
    all: ["company", "position", "status", "application_date", "notes"],
  },
  tasks: {
    required: ["company", "position", "title"],
    all: ["company", "position", "title", "due_date", "done"],
  },
};

/**
 * "Import a CSV" button for the Applications or Tasks page.
 * The file is read and checked in the browser to show a preview; nothing is saved until
 * the user confirms. The server then checks the rows again, skips duplicates and saves the rest.
 */
export function CsvImport({ kind }: { kind: Kind }) {
  const t = useTranslations("csvImport");
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [message, setMessage] = useState<FormState | null>(null);
  const [pending, startTransition] = useTransition();

  function reset() {
    setPreview(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function readFile(file: File) {
    setMessage(null);
    setPreview(null);

    if (!file.name.toLowerCase().endsWith(".csv")) return fail(t("notCsv"));
    if (file.size > MAX_FILE_BYTES) return fail(t("fileTooLarge"));

    const parsed = parseCSVText(await file.text());
    if (!parsed.ok) return fail(t(parsed.error));

    const missing = missingColumns(parsed.columns, COLUMNS[kind].required);
    if (missing.length) return fail(t("missingColumns", { columns: missing.join(", ") }));
    if (parsed.rows.length > MAX_ROWS) return fail(t("tooManyRows", { max: MAX_ROWS }));

    if (kind === "applications") {
      const checked = checkRows(parsed.rows.map(parseCSVRow), validateRow);
      setPreview({ kind, file: file.name, ...checked });
    } else {
      const checked = checkRows(parsed.rows.map(parseTaskCSVRow), validateTaskRow);
      setPreview({ kind, file: file.name, ...checked });
    }
  }

  function fail(text: string) {
    setMessage({ status: "error", message: text });
    reset();
  }

  function confirmImport() {
    if (!preview) return;
    const rejectedInBrowser = preview.invalid.length;

    startTransition(async () => {
      const result: CSVImportResult =
        preview.kind === "applications"
          ? await importApplicationsCSV(preview.valid.map((v) => v.row))
          : await importTasksCSV(preview.valid.map((v) => v.row));

      if (!result.ok) {
        setMessage({ status: "error", message: result.message });
        return;
      }
      const invalid = result.invalid + rejectedInBrowser;
      const skipped = invalid + result.duplicates + result.unmatched;
      const details = [
        invalid > 0 && t("skippedInvalid", { count: invalid }),
        result.duplicates > 0 && t("skippedDuplicates", { count: result.duplicates }),
        result.unmatched > 0 && t("skippedUnmatched", { count: result.unmatched }),
      ].filter((d): d is string => Boolean(d));

      setMessage({
        status: result.imported > 0 ? "success" : "error",
        message: t("summary", { imported: result.imported, skipped }),
        details,
      });
      reset();
    });
  }

  function describe(error: RowError) {
    if (error.code === "invalid_status") return t("errors.invalid_status", { values: STATUSES.join(", ") });
    return t(`errors.${error.code}`, { field: error.field });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={pending}>
          <Upload className="h-4 w-4" aria-hidden />
          {t("button")}
        </Button>
        <span className="text-xs text-muted-foreground">
          {t("columns", { columns: COLUMNS[kind].all.join(", ") })}
        </span>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          aria-label={t("button")}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void readFile(file);
          }}
        />
      </div>

      {message && <FormMessage state={message} />}

      {preview && (
        <div className="flex flex-col gap-3 rounded-md border p-4">
          <div>
            <h3 className="font-semibold">{t("previewTitle", { file: preview.file })}</h3>
            <p className="text-sm text-muted-foreground">
              {t("previewCounts", { valid: preview.valid.length, invalid: preview.invalid.length })}
            </p>
          </div>

          {preview.valid.length > 0 ? (
            <div className="max-h-80 overflow-auto rounded-md border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left sticky top-0">
                  <tr>
                    <th className="px-3 py-2 font-medium text-muted-foreground">{t("line")}</th>
                    {COLUMNS[kind].all.map((column) => (
                      <th key={column} className="px-3 py-2 font-medium">
                        <code>{column}</code>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {preview.kind === "applications"
                    ? preview.valid.map(({ line, row }) => (
                        <tr key={line}>
                          <td className="px-3 py-2 text-muted-foreground tabular-nums">{line}</td>
                          <td className="px-3 py-2">{row.company}</td>
                          <td className="px-3 py-2">{row.position}</td>
                          <td className="px-3 py-2">
                            <StatusBadge status={row.status as Status} />
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap">{row.application_date ?? "—"}</td>
                          <td className="px-3 py-2 max-w-xs truncate" title={row.notes ?? undefined}>
                            {row.notes ?? "—"}
                          </td>
                        </tr>
                      ))
                    : preview.valid.map(({ line, row }) => (
                        <tr key={line}>
                          <td className="px-3 py-2 text-muted-foreground tabular-nums">{line}</td>
                          <td className="px-3 py-2">{row.company}</td>
                          <td className="px-3 py-2">{row.position}</td>
                          <td className="px-3 py-2">{row.title}</td>
                          <td className="px-3 py-2 whitespace-nowrap">{row.due_date ?? "—"}</td>
                          <td className="px-3 py-2">{isTaskDone(row) ? t("yes") : t("no")}</td>
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm">{t("noValidRows")}</p>
          )}

          {preview.invalid.length > 0 && (
            <div className="text-sm">
              <p className="font-medium text-red-600 dark:text-red-400">{t("invalidTitle")}</p>
              <ul className="list-disc pl-5 text-muted-foreground">
                {preview.invalid.map(({ line, errors }) => (
                  <li key={line}>{t("invalidRow", { line, problems: errors.map(describe).join(" ; ") })}</li>
                ))}
              </ul>
            </div>
          )}

          <p className="text-xs text-muted-foreground">
            {t(kind === "tasks" ? "tasksNote" : "applicationsNote")}
          </p>

          <div className="flex gap-2">
            <Button onClick={confirmImport} disabled={pending || preview.valid.length === 0}>
              {pending ? t("importing") : t("confirm", { count: preview.valid.length })}
            </Button>
            <Button variant="outline" onClick={reset} disabled={pending}>
              {t("cancel")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
