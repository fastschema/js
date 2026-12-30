import { Badge } from "@/components/ui/badge";

// Color-codes the mutation kind so the feed scans quickly.
const ACTION_VARIANT: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  create: "default",
  update: "secondary",
  restore: "secondary",
  delete: "destructive",
};

export const ActionBadge = ({ action }: { action?: string }) => {
  const variant = (action && ACTION_VARIANT[action]) || "outline";
  return <Badge variant={variant}>{action ?? "unknown"}</Badge>;
};
