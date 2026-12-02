import { LocaleSwitcher } from "@/components/locale-switcher";

// Adds the language picker to the login, sign-up and password pages.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      <div className="absolute right-4 top-4">
        <LocaleSwitcher />
      </div>
      {children}
    </div>
  );
}
