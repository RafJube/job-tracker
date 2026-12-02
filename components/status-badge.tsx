import { Badge } from "@/components/ui/badge";
import { useTranslations } from "next-intl";
import { STATUS_COLORS, type Status } from "@/lib/tracker";
import { cn } from "@/lib/utils";

export function StatusBadge({ status }: { status: Status }) {
  const t = useTranslations("status");
  return (
    <Badge variant="outline" className={cn("whitespace-nowrap", STATUS_COLORS[status].badge)}>
      {t(status)}
    </Badge>
  );
}
