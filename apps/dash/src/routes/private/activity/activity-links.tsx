import { Link } from "@tanstack/react-router";

import { shortenUuid } from "@/components/fsui/fscommon";

import type { ActivityRow } from "./use-activity";

const LINK_CLASS = "hover:text-primary underline-offset-4 hover:underline";

export const actorLabel = (
  { actor_id, actor_type }: Pick<ActivityRow, "actor_id" | "actor_type">,
  names: Record<string, string>,
): string => {
  if (actor_type === "api_key" && actor_id) {
    return `API key ${names[actor_id] || shortenUuid(actor_id)}`;
  }
  if (actor_type && actor_type !== "user") return actor_type;
  if (!actor_id) return actor_type ?? "Unknown";
  return names[actor_id] || `user ${shortenUuid(actor_id)}`;
};

export const ActorLink = ({
  row,
  names,
}: {
  row: ActivityRow;
  names: Record<string, string>;
}) => {
  const label = actorLabel(row, names);
  const isUser = (row.actor_type ?? "user") === "user";
  if (row.actor_type === "api_key" && names[row.actor_id ?? ""]) {
    return (
      <Link
        to="/api-keys"
        className={LINK_CLASS}
        title={row.actor_id}
      >
        {label}
      </Link>
    );
  }
  // Without a name the user is deleted or may not be read.
  return isUser && row.actor_id && names[row.actor_id] ? (
    <Link
      to="/users/edit"
      search={{ id: row.actor_id }}
      className={LINK_CLASS}
    >
      {label}
    </Link>
  ) : (
    <span title={row.actor_id}>{label}</span>
  );
};

export const RecordLink = ({ row }: { row: ActivityRow }) => {
  const { action, record_id: id, schema_name: schemaName } = row;
  const label = (
    <span
      className="font-mono whitespace-nowrap"
      title={id}
    >
      {shortenUuid(id ?? "")}
    </span>
  );
  // These schemas have no page for one record.
  const hasPage = !["file", "permission", "session", "_api_key"].includes(
    schemaName ?? "",
  );
  if (!id || !schemaName || action === "delete" || !hasPage) return label;

  if (schemaName === "user" || schemaName === "role") {
    return (
      <Link
        to={schemaName === "user" ? "/users/edit" : "/roles/edit"}
        search={{ id }}
        className={LINK_CLASS}
      >
        {label}
      </Link>
    );
  }
  return (
    <Link
      to="/content/$schemaName/edit"
      params={{ schemaName }}
      search={{ id }}
      className={LINK_CLASS}
    >
      {label}
    </Link>
  );
};
