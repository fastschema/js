import { useFastSchema } from "fastschema/react";
import { useState, type FormEvent } from "react";

import { isUuid } from "@/components/fsui/fscommon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { ActivityFilters } from "./activity-filters";
import type { User } from "fastschema";

const ANY_ACTION = "__any__";
const ANY_ACTOR = "__any__";
const ACTOR_TYPES = {
  user: "User",
  api_key: "API key",
  guest: "Guest",
  system: "System",
};
const LABEL_CLASS = "text-muted-foreground text-xs font-normal";

export const ActivityFilterBar = ({
  value,
  actorName,
  onApply,
}: {
  value: ActivityFilters;
  /** The name of the user or API key in value.actor, once it is known. */
  actorName?: string;
  onApply: (filters: ActivityFilters) => void;
}) => {
  const { fastschema } = useFastSchema();
  const [draft, setDraft] = useState<ActivityFilters>(value);
  const [actorError, setActorError] = useState<string>();

  const update = (patch: Partial<ActivityFilters>) =>
    setDraft((prev) => ({ ...prev, ...patch }));

  // The server filters by ID, and people know the name.
  const findActor = async (text: string): Promise<string | undefined> => {
    const { items } = await fastschema.schema("user").get<User>({
      select: ["id"],
      filter: { $or: [{ username: text }, { email: text }] },
      limit: 1,
    });
    return items[0] && String(items[0].id);
  };

  const apply = async (event: FormEvent) => {
    event.preventDefault();
    setActorError(undefined);
    const text = draft.actor?.trim();
    if (!text || isUuid(text)) {
      onApply({ ...draft, actor: text });
      return;
    }
    if (draft.actor_type === "api_key") {
      setActorError("Enter the ID of the API key");
      return;
    }
    try {
      const actor = await findActor(text);
      if (actor) {
        onApply({ ...draft, actor });
      } else {
        setActorError("No user has this name or email");
      }
    } catch {
      setActorError("Users cannot be searched. Enter the ID");
    }
  };

  const clear = () => {
    setDraft({});
    setActorError(undefined);
    onApply({});
  };

  // The name replaces the ID that comes from the URL.
  const actorText =
    draft.actor && draft.actor === value.actor && actorName
      ? actorName
      : (draft.actor ?? "");

  return (
    <form
      className="flex flex-wrap items-start gap-2"
      onSubmit={apply}
    >
      <div className="grid gap-1">
        <Label
          htmlFor="activity-schema"
          className={LABEL_CLASS}
        >
          Schema
        </Label>
        <Input
          id="activity-schema"
          className="h-8 w-32"
          placeholder="e.g. user"
          value={draft.schema ?? ""}
          onChange={(e) => update({ schema: e.target.value })}
        />
      </div>

      <div className="grid gap-1">
        <Label
          htmlFor="activity-action"
          className={LABEL_CLASS}
        >
          Action
        </Label>
        <Select
          value={draft.action || ANY_ACTION}
          onValueChange={(v) =>
            update({ action: v === ANY_ACTION ? undefined : v })
          }
        >
          <SelectTrigger
            id="activity-action"
            size="sm"
            className="w-28"
          >
            <SelectValue placeholder="Any" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY_ACTION}>Any</SelectItem>
            <SelectItem value="create">create</SelectItem>
            <SelectItem value="update">update</SelectItem>
            <SelectItem value="delete">delete</SelectItem>
            <SelectItem value="restore">restore</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-1">
        <Label
          htmlFor="activity-actor-type"
          className={LABEL_CLASS}
        >
          Done by
        </Label>
        <Select
          value={draft.actor_type || ANY_ACTOR}
          onValueChange={(v) =>
            update({ actor_type: v === ANY_ACTOR ? undefined : v })
          }
        >
          <SelectTrigger
            id="activity-actor-type"
            size="sm"
            className="w-28"
          >
            <SelectValue placeholder="Any" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY_ACTOR}>Any</SelectItem>
            {Object.entries(ACTOR_TYPES).map(([type, label]) => (
              <SelectItem
                key={type}
                value={type}
              >
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-1">
        <Label
          htmlFor="activity-actor"
          className={LABEL_CLASS}
        >
          User
        </Label>
        <Input
          id="activity-actor"
          className="h-8 w-44"
          placeholder="Username, email or ID"
          value={actorText}
          onChange={(e) => update({ actor: e.target.value })}
          aria-invalid={!!actorError}
          aria-describedby={actorError ? "activity-actor-error" : undefined}
        />
        {actorError && (
          <p
            id="activity-actor-error"
            role="alert"
            className="text-destructive max-w-44 text-xs"
          >
            {actorError}
          </p>
        )}
      </div>

      <div className="grid gap-1">
        <Label
          htmlFor="activity-from"
          className={LABEL_CLASS}
        >
          From
        </Label>
        <Input
          id="activity-from"
          type="date"
          className="h-8 w-36"
          value={draft.from ?? ""}
          onChange={(e) => update({ from: e.target.value })}
        />
      </div>

      <div className="grid gap-1">
        <Label
          htmlFor="activity-to"
          className={LABEL_CLASS}
        >
          To
        </Label>
        <Input
          id="activity-to"
          type="date"
          className="h-8 w-36"
          value={draft.to ?? ""}
          onChange={(e) => update({ to: e.target.value })}
        />
      </div>

      {/* Level with the inputs, below the line of the labels. */}
      <div className="flex gap-2 self-end sm:mt-5 sm:self-start">
        <Button
          size="sm"
          type="submit"
        >
          Apply
        </Button>
        <Button
          size="sm"
          type="button"
          variant="outline"
          onClick={clear}
        >
          Clear
        </Button>
      </div>
    </form>
  );
};
