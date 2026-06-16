import { createContext, useContext } from "react";

import type { FastSchema } from "../fs";
import type { User } from "../types";

export interface FastSchemaContextType {
  fastschema: FastSchema;
  setAuthUser: (user: User) => void;
}

export const FastSchemaContext = createContext<FastSchemaContextType | null>(
  null,
);

export const useFastSchema = () => {
  const context = useContext(FastSchemaContext);
  if (context === null) {
    throw new Error("useFastSchema must be used within a FastSchemaProvider");
  }

  return context;
};
