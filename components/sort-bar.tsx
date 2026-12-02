import Link from "next/link";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useTranslations } from "next-intl";
import { nextSortDir, type SortDir } from "@/lib/sort";
import { cn } from "@/lib/utils";

/**
 * Sort buttons. First click on a sort: ascending. Clicking the active sort again flips the direction.
 * The active sort shows an arrow (↑ ascending, ↓ descending).
 */
export function SortBar<K extends string>({
  basePath,
  options,
  active,
  dir,
}: {
  basePath: string;
  options: { key: K; label: string }[];
  active: K;
  dir: SortDir;
}) {
  const t = useTranslations("sort");
  const Arrow = dir === "asc" ? ArrowUp : ArrowDown;

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-muted-foreground">{t("sortBy")}</span>
      {options.map(({ key, label }) => {
        const isActive = key === active;
        const nextDir = nextSortDir(isActive, dir);
        return (
          <Link
            key={key}
            href={`${basePath}?sort=${key}&dir=${nextDir}`}
            aria-current={isActive ? "true" : undefined}
            aria-label={isActive ? `${label}, ${t(dir === "asc" ? "sortedAsc" : "sortedDesc")}` : label}
            title={t(nextDir === "asc" ? "sortAscTitle" : "sortDescTitle")}
            className={cn(
              "inline-flex items-center gap-1 rounded-md border px-3 py-1",
              isActive ? "bg-foreground text-background" : "hover:bg-accent",
            )}
          >
            {label}
            {isActive && <Arrow className="h-3.5 w-3.5" aria-hidden />}
          </Link>
        );
      })}
    </div>
  );
}
