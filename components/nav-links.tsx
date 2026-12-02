"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/dashboard", key: "dashboard" },
  { href: "/applications", key: "applications" },
  { href: "/tasks", key: "tasks" },
  { href: "/import", key: "import" },
] as const;

/** Navigation links; the current section (including sub-pages like /applications/[id]) is highlighted. */
export function NavLinks() {
  const pathname = usePathname();
  const t = useTranslations("nav");

  return (
    <>
      {LINKS.map(({ href, key }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-md px-2 py-1 transition-colors",
              active
                ? "bg-accent text-foreground font-semibold"
                : "text-muted-foreground hover:text-foreground hover:bg-accent/50",
            )}
          >
            {t(key)}
          </Link>
        );
      })}
    </>
  );
}
