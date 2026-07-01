import type { ComponentType } from "react";

/**
 * Placeholder for schema-level settings groups (Database, Advanced) that are
 * planned but not built yet. Renders a disabled empty-state instead of dead
 * text so the concept stays visible without implying it is functional.
 */
export const ComingSoonPanel = ({
  title,
  icon: Icon,
  description,
}: {
  title: string;
  icon?: ComponentType<{ className?: string }>;
  description?: string;
}) => {
  return (
    <div className="bg-muted/40 text-muted-foreground flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-8 text-center">
      {Icon && <Icon className="size-6 opacity-60" />}
      <div className="text-foreground text-sm font-medium">{title}</div>
      <p className="max-w-xs text-xs">
        {description ?? "These settings are coming soon."}
      </p>
    </div>
  );
};
