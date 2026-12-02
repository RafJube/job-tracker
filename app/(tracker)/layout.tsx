import Link from "next/link";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { AuthButton } from "@/components/auth-button";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { ThemeSwitcher } from "@/components/theme-switcher";

export default function TrackerLayout({ children }: { children: React.ReactNode }) {
  const t = useTranslations("nav");

  return (
    <main className="min-h-screen flex flex-col items-center">
      <nav className="w-full flex justify-center border-b border-b-foreground/10 h-16">
        <div className="w-full max-w-5xl flex justify-between items-center p-3 px-5 text-sm">
          <div className="flex gap-6 items-center">
            <Link href="/applications" className="font-semibold">
              {t("brand")}
            </Link>
            <Link href="/applications" className="hover:underline">
              {t("applications")}
            </Link>
            <Link href="/tasks" className="hover:underline">
              {t("tasks")}
            </Link>
            <Link href="/import" className="hover:underline">
              {t("import")}
            </Link>
          </div>
          <div className="flex items-center gap-4">
            <LocaleSwitcher />
            <Suspense>
              <AuthButton />
            </Suspense>
          </div>
        </div>
      </nav>
      <div className="flex-1 w-full max-w-5xl p-5 flex flex-col gap-10">{children}</div>
      <footer className="w-full flex items-center justify-center border-t text-xs py-6">
        <ThemeSwitcher />
      </footer>
    </main>
  );
}
