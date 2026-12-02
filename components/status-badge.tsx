import { Badge } from "@/components/ui/badge";
import { useTranslations } from "next-intl";
import type { Status } from "@/lib/tracker";

export function StatusBadge({ status }: { status: Status }) {
  const t = useTranslations("status");
  return <Badge variant="outline">{t(status)}</Badge>;
}
