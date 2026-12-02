import { useTranslations } from "next-intl";
import { STATUS_COLORS, type Status } from "@/lib/tracker";

/** Horizontal bars: one row per status, with the count and share written out. */
export function StatusChart({
  data,
  total,
}: {
  data: { status: Status; count: number }[];
  total: number;
}) {
  const t = useTranslations("status");
  const max = Math.max(1, ...data.map((d) => d.count));

  return (
    <ul className="flex flex-col gap-3">
      {data.map(({ status, count }) => {
        const share = total > 0 ? Math.round((count / total) * 100) : 0;
        return (
          <li
            key={status}
            className="grid grid-cols-[8rem_1fr_5rem] items-center gap-3 text-sm"
            title={`${t(status)} — ${count} (${share}%)`}
          >
            <span>{t(status)}</span>
            <div className="h-3 rounded-r bg-muted/60">
              <div
                className={`h-3 rounded-r ${STATUS_COLORS[status].bar}`}
                style={{ width: `${(count / max) * 100}%` }}
              />
            </div>
            <span className="text-right tabular-nums text-muted-foreground">
              {count} · {share}%
            </span>
          </li>
        );
      })}
    </ul>
  );
}
