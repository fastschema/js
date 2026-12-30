import { createPrimaryKeyFilter, getVersionConflict } from "fastschema";
import { useFastSchema } from "fastschema/react";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import type { DeleteOptions, PKType } from "fastschema";

export interface UseContentDeleteOptions {
  schemaName: string;
  /** Called after the server confirms a delete, so the caller can refetch. */
  onDeleted?: () => void;
}

export const useContentDelete = ({
  schemaName,
  onDeleted,
}: UseContentDeleteOptions) => {
  const { fastschema } = useFastSchema();
  const [isDeleting, setIsDeleting] = useState(false);

  const deleteRecord = useCallback(
    async (id: PKType, label?: string, options?: DeleteOptions) => {
      const schema = fastschema.schema(schemaName, { strict: true });
      if (!schema) {
        return false;
      }

      setIsDeleting(true);
      try {
        await schema.delete(id, options);
        toast.success(`Deleted ${label ?? id}`);
        onDeleted?.();
        return true;
      } catch (error) {
        toast.error(
          getVersionConflict(error)
            ? "Someone else has changed this record. Load the page again before you delete it."
            : `Failed to delete: ${(error as Error).message}`,
        );
        return false;
      } finally {
        setIsDeleting(false);
      }
    },
    [fastschema, schemaName, onDeleted],
  );

  const deleteRecords = useCallback(
    async (ids: PKType[]) => {
      if (ids.length === 0) {
        return false;
      }

      const schema = fastschema.schema(schemaName, { strict: true });
      if (!schema) {
        return false;
      }

      const primaryField = schema.definition().primary_field ?? "id";
      setIsDeleting(true);
      try {
        // Scoped to the ticked primary keys. Reusing the list's active filter
        // here would delete matching rows on pages the user never saw.
        const deleted = await schema.bulkDelete(
          createPrimaryKeyFilter(primaryField, ids),
        );

        if (deleted < ids.length) {
          // The server may refuse individual records, so a smaller count is not
          // an error but it is also not the success the user asked for.
          toast.warning(
            `Deleted ${deleted} of ${ids.length} records. ${ids.length - deleted} were not removed.`,
          );
        } else {
          toast.success(`Deleted ${deleted} records`);
        }

        onDeleted?.();
        return true;
      } catch (error) {
        toast.error(`Failed to delete: ${(error as Error).message}`);
        return false;
      } finally {
        setIsDeleting(false);
      }
    },
    [fastschema, schemaName, onDeleted],
  );

  return { deleteRecord, deleteRecords, isDeleting };
};
