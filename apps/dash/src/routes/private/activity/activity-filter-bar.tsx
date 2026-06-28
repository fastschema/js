import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { ActivityFilters } from "./use-activity";

const ANY_ACTION = "__any__";

export const ActivityFilterBar = ({
  value,
  onApply,
}: {
  value: ActivityFilters;
  onApply: (filters: ActivityFilters) => void;
}) => {
  const [draft, setDraft] = useState<ActivityFilters>(value);

  const update = (patch: Partial<ActivityFilters>) =>
    setDraft((prev) => ({ ...prev, ...patch }));

  const clear = () => {
    const empty: ActivityFilters = {};
    setDraft(empty);
    onApply(empty);
  };

  return (
    <div className="flex flex-wrap items-end gap-2">
      <div className="grid gap-1">
        <label className="text-muted-foreground text-xs">Schema</label>
        <Input
          className="h-8 w-40"
          placeholder="e.g. user"
          value={draft.schema ?? ""}
          onChange={(e) => update({ schema: e.target.value })}
        />
      </div>

      <div className="grid gap-1">
        <label className="text-muted-foreground text-xs">Action</label>
        <Select
          value={draft.action || ANY_ACTION}
          onValueChange={(v) =>
            update({ action: v === ANY_ACTION ? undefined : v })
          }
        >
          <SelectTrigger className="h-8 w-32">
            <SelectValue placeholder="Any" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY_ACTION}>Any</SelectItem>
            <SelectItem value="create">create</SelectItem>
            <SelectItem value="update">update</SelectItem>
            <SelectItem value="delete">delete</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-1">
        <label className="text-muted-foreground text-xs">Actor ID</label>
        <Input
          className="h-8 w-48"
          placeholder="user id"
          value={draft.actor ?? ""}
          onChange={(e) => update({ actor: e.target.value })}
        />
      </div>

      <div className="grid gap-1">
        <label className="text-muted-foreground text-xs">From</label>
        <Input
          type="date"
          className="h-8 w-40"
          value={draft.from ?? ""}
          onChange={(e) => update({ from: e.target.value })}
        />
      </div>

      <div className="grid gap-1">
        <label className="text-muted-foreground text-xs">To</label>
        <Input
          type="date"
          className="h-8 w-40"
          value={draft.to ?? ""}
          onChange={(e) => update({ to: e.target.value })}
        />
      </div>

      <div className="flex gap-2">
        <Button
          size="sm"
          onClick={() => onApply(draft)}
        >
          Apply
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={clear}
        >
          Clear
        </Button>
      </div>
    </div>
  );
};
