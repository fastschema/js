import { Lock } from "lucide-react";

import { cn } from "@/lib/utils";

/** Marks a private file on its preview. */
export function PrivateMark({ className }: { className?: string }) {
  return (
    <span
      title="Private file"
      className={cn(
        "bg-background/90 text-foreground absolute top-2 left-2 flex size-5 items-center justify-center rounded-full shadow",
        className,
      )}
    >
      <Lock className="size-3" />
      <span className="sr-only">Private file</span>
    </span>
  );
}
