import { useLocale, useTranslations } from "next-intl";
import type { WeekBucket } from "@/lib/stats";

function shortDate(value: string, locale: string) {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString(locale, {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
  });
}

/** Vertical bars: applications per week (week starting Monday). */
export function WeeklyChart({ weeks }: { weeks: WeekBucket[] }) {
  const t = useTranslations("dashboard");
  const locale = useLocale();
  const max = Math.max(1, ...weeks.map((w) => w.count));

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end gap-[2px] h-40 border-b border-foreground/20">
        {weeks.map((week) => {
          const label = t("weekTooltip", {
            date: shortDate(week.start, locale),
            count: week.count,
          });
          return (
            <div
              key={week.start}
              className="group relative flex-1 h-full flex flex-col justify-end items-center"
              title={label}
              aria-label={label}
            >
              {week.count > 0 && (
                <span className="text-xs tabular-nums text-muted-foreground mb-1">{week.count}</span>
              )}
              <div
                className="w-full max-w-10 rounded-t bg-blue-600 dark:bg-blue-400 group-hover:opacity-80"
                style={{ height: `${(week.count / max) * 85}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="flex gap-[2px] text-[10px] text-muted-foreground">
        {weeks.map((week, i) => (
          <span key={week.start} className="flex-1 text-center">
            {i % 2 === 0 ? shortDate(week.start, locale) : ""}
          </span>
        ))}
      </div>
    </div>
  );
}
