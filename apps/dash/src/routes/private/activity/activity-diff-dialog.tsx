import { Time } from "@/components/fsui/fscommon";
import { useReturnFocus } from "@/components/fsui/fscommon/use-return-focus";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { shortenUuid } from "@/lib/utils";

import { ActionBadge } from "./activity-action-badge";

import type { ActivityRow } from "./use-activity";

// An update change entry: { old, new }. Create/delete entries are bare values.
interface UpdateChange {
  old: unknown;
  new: unknown;
}

const isUpdateChange = (v: unknown): v is UpdateChange =>
  typeof v === "object" &&
  v !== null &&
  "old" in (v as object) &&
  "new" in (v as object);

const renderValue = (value: unknown): string => {
  if (value === null || value === undefined) return "—";
  if (typeof value === "string") return value;
  return JSON.stringify(value);
};

const parseChanges = (raw?: string): Record<string, unknown> => {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
};

export const ActivityDiffDialog = ({
  row,
  open,
  onOpenChange,
}: {
  row: ActivityRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const returnFocus = useReturnFocus(open);
  const changes = parseChanges(row?.changes);
  const entries = Object.entries(changes);

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogContent
        className="sm:max-w-2xl"
        onCloseAutoFocus={returnFocus}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {row && <ActionBadge action={row.action} />}
            <span
              className="font-mono text-sm"
              title={row?.record_id ?? undefined}
            >
              {row?.schema_name}
              {row?.record_id ? ` · ${shortenUuid(row.record_id)}` : ""}
            </span>
          </DialogTitle>
          <DialogDescription>
            <Time
              value={row?.created_at}
              format="datetime"
            />
            {row?.actor_type ? ` · ${row.actor_type}` : ""}
            {row?.actor_id ? ` (${row.actor_id})` : ""}
          </DialogDescription>
        </DialogHeader>

        <div
          role="region"
          aria-label="Changes"
          // The keyboard can only scroll what has the focus.
          tabIndex={0}
          className="focus-visible:ring-ring max-h-[60vh] overflow-y-auto rounded-md outline-none focus-visible:ring-2"
        >
          {entries.length === 0 ? (
            <p className="text-muted-foreground text-sm">No field changes.</p>
          ) : (
            <div className="space-y-2">
              {entries.map(([field, value]) => (
                <div
                  key={field}
                  className="rounded-md border p-2 text-sm"
                >
                  <div className="text-muted-foreground mb-1 font-mono text-xs">
                    {field}
                  </div>
                  {isUpdateChange(value) ? (
                    <div className="grid grid-cols-2 gap-2">
                      <div className="break-all text-red-600 dark:text-red-400">
                        <span className="text-muted-foreground mr-1 select-none">
                          −
                        </span>
                        {renderValue(value.old)}
                      </div>
                      <div className="break-all text-green-600 dark:text-green-400">
                        <span className="text-muted-foreground mr-1 select-none">
                          +
                        </span>
                        {renderValue(value.new)}
                      </div>
                    </div>
                  ) : (
                    <div className="break-all">{renderValue(value)}</div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
