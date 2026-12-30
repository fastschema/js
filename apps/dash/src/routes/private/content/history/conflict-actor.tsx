import { useMemo } from "react";

import { useActorLabel } from "./use-actor-label";

import type { VersionActor } from "@/components/fsui/fspage-content-form";

/** The name of who has saved the version that is in the way of an update. */
export const ConflictActor = ({ actor }: { actor: VersionActor }) => {
  const actors = useMemo(() => [actor], [actor]);
  return <strong>{useActorLabel(actors)(actor)}</strong>;
};
