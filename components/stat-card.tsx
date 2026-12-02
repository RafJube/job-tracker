import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  alert = false,
}: {
  label: string;
  value: string | number;
  hint?: string;
  /** Highlights the card (e.g. overdue tasks). */
  alert?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border bg-card p-4 flex flex-col gap-1",
        alert && "border-red-500/60 bg-red-500/5",
      )}
    >
      <span className="text-sm text-muted-foreground">{label}</span>
      <span
        className={cn(
          "text-3xl font-semibold tabular-nums",
          alert && "text-red-600 dark:text-red-400",
        )}
      >
        {value}
      </span>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
  );
}
