import type { FormState } from "@/lib/tracker";
import { cn } from "@/lib/utils";

export function FormMessage({ state }: { state: FormState }) {
  if (state.status === "idle" || !state.message) return null;

  return (
    <div
      role={state.status === "error" ? "alert" : "status"}
      className={cn(
        "rounded-md px-3 py-2 text-sm",
        state.status === "success"
          ? "bg-green-500/10 text-green-700 dark:text-green-400"
          : "bg-red-500/10 text-red-700 dark:text-red-400",
      )}
    >
      {state.message}
      {state.details && state.details.length > 0 && (
        <ul className="mt-2 list-disc pl-5">
          {state.details.map((detail, i) => (
            <li key={i}>{detail}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
