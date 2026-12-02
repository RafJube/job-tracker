import { Badge } from "@/components/ui/badge";
import { STATUS_LABELS, type Status } from "@/lib/tracker";

export function StatusBadge({ status }: { status: Status }) {
  return <Badge variant="outline">{STATUS_LABELS[status] ?? status}</Badge>;
}
