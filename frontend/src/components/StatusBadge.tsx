import { cn } from "@/lib/utils";
import type { DocumentStatus } from "@/lib/api";

const styles: Record<DocumentStatus, string> = {
  READY: "bg-status-ready-bg text-status-ready",
  PROCESSING: "bg-status-processing-bg text-status-processing",
  FAILED: "bg-status-failed-bg text-status-failed",
};

export function StatusBadge({ status }: { status: DocumentStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium",
        styles[status],
      )}
    >
      {status}
    </span>
  );
}
