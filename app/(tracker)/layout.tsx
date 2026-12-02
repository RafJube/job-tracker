import Link from "next/link";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { AuthButton } from "@/components/auth-button";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { NavLinks } from "@/components/nav-links";
import { ThemeSwitcher } from "@/components/theme-switcher";

export default function TrackerLayout({ children }: { children: React.ReactNode }) {
  const t = useTranslations("nav");

  return (
    <main className="min-h-screen flex flex-col items-center">
      <nav className="w-full flex justify-center border-b border-b-foreground/10 h-16">
        <div className="w-full max-w-5xl flex justify-between items-center p-3 px-5 text-sm">
          <div className="flex gap-1 items-center">
            <Link href="/dashboard" className="font-semibold mr-4">
              {t("brand")}
            </Link>
            <NavLinks />
          </div>
          <div className="flex items-center gap-4">
            <ThemeSwitcher />
            <LocaleSwitcher />
            <Suspense>
              <AuthButton />
            </Suspense>
          </div>
        </div>
      </nav>
      <div className="flex-1 w-full max-w-5xl p-5 flex flex-col gap-10">{children}</div>
    </main>
  );
}
