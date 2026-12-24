import { createContext, useContext } from "react";

export const EditLinkContext = createContext<(schemaName: string) => string>(
  () => "",
);

export const useEditLink = () => useContext(EditLinkContext);
