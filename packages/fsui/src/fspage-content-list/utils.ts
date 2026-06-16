export const schemaError = (schemaName: string, error?: Error) => {
  return error || new Error(`Schema not found: ${schemaName ?? "unknown"}`);
};
