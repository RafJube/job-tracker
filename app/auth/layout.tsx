import { LocaleSwitcher } from "@/components/locale-switcher";
import { ThemeSwitcher } from "@/components/theme-switcher";

// Adds the theme and language pickers to the login, sign-up and password pages.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      <div className="absolute right-4 top-4 flex items-center gap-2">
        <ThemeSwitcher />
        <LocaleSwitcher />
      </div>
      {children}
    </div>
  );
}
