import Link from "next/link";
import { Suspense } from "react";
import { AuthButton } from "@/components/auth-button";
import { ThemeSwitcher } from "@/components/theme-switcher";

export default function TrackerLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen flex flex-col items-center">
      <nav className="w-full flex justify-center border-b border-b-foreground/10 h-16">
        <div className="w-full max-w-5xl flex justify-between items-center p-3 px-5 text-sm">
          <div className="flex gap-6 items-center">
            <Link href="/applications" className="font-semibold">
              Job Tracker
            </Link>
            <Link href="/applications" className="hover:underline">
              Applications
            </Link>
            <Link href="/tasks" className="hover:underline">
              Tasks
            </Link>
            <Link href="/import" className="hover:underline">
              Import
            </Link>
          </div>
          <Suspense>
            <AuthButton />
          </Suspense>
        </div>
      </nav>
      <div className="flex-1 w-full max-w-5xl p-5 flex flex-col gap-10">{children}</div>
      <footer className="w-full flex items-center justify-center border-t text-xs py-6">
        <ThemeSwitcher />
      </footer>
    </main>
  );
}
