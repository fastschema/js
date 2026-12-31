import { shortenUuid } from "@/components/fsui/fscommon";
import { useApiKeyNames } from "@/hooks/use-api-key-names";
import { useUserNames } from "@/hooks/use-user-names";

import type { VersionActor } from "@/components/fsui/fspage-content-form";

/** Returns who has saved a version, in words. */
export const useActorLabel = (
  actors: VersionActor[],
): ((actor: VersionActor) => string) => {
  const users = useUserNames(
    actors
      .filter((actor) => actor.actor_type === "user")
      .map((actor) => actor.actor_id ?? undefined),
  );
  const keys = useApiKeyNames(
    actors.some((actor) => actor.actor_type === "api_key"),
  );

  return ({ actor_type, actor_id }) => {
    if (actor_type === "system") return "System";
    if (actor_type === "guest") return "Guest";
    const id = actor_id ?? "";
    if (actor_type === "api_key") {
      return `API key ${keys[id] || shortenUuid(id)}`;
    }
    // An empty name means that the server has no such user.
    if (users[id] === "") return "Deleted user";
    return users[id] || `User ${shortenUuid(id)}`;
  };
};
