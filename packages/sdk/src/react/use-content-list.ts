import { useEffect, useState } from "react";

import { isRelationField } from "../helpers";

import { useFastSchema } from "./use-fastschema";

import type { Entity, ListOptions, Pagination } from "../types";

/**
 * How many related records a list loads with each record. A relation with this
 * many records can have more.
 */
export const RELATION_PREVIEW_LIMIT = 3;

export const useContentList = <T extends Entity>(
  props: ListOptions & { schemaName: string; dummy?: boolean },
) => {
  const { fastschema } = useFastSchema();
  const [refreshId, setRefreshId] = useState(0);
  const [content, setContent] = useState<{
    error?: Error;
    result?: Pagination<T>;
    key?: string;
  }>({});
  const { schemaName, dummy, ...rest } = props;
  const currentKey = `${schemaName}-${JSON.stringify(props)}`;
  const fetchKey = `${currentKey}-${refreshId}`;
  const isFetching = content.key !== fetchKey;
  const isLoading = isFetching && !content.result;

  useEffect(() => {
    if (dummy) return;
    let cancelled = false;
    const schema = fastschema.schema(schemaName);
    if (!schema) {
      setContent({
        error: new Error(`Schema not found: ${schemaName}`),
        key: fetchKey,
      });
      return;
    }

    const { select, selectOptions } = (() => {
      if (props.select) {
        return {
          select: props.select,
          selectOptions: {},
        };
      }

      const _select = [];
      const _selectOptions: ListOptions["selectOptions"] = {};
      const definition = schema.definition();
      for (const field of definition.fields) {
        if (isRelationField(field)) {
          const { selectableCols } = fastschema.relationInfo(field);
          if (selectableCols.length > 0) {
            _select.push(...selectableCols);
            _selectOptions[field.name] = { limit: RELATION_PREVIEW_LIMIT };
          }
        }
      }
      return { select: _select, selectOptions: _selectOptions };
    })();

    (async () => {
      try {
        const rs = await schema.get<T>({
          ...rest,
          select,
          selectOptions,
        });
        if (!cancelled) {
          setContent({
            result: rs,
            key: fetchKey,
          });
        }
      } catch (error) {
        if (!cancelled) {
          setContent({
            error: error instanceof Error ? error : new Error(String(error)),
            key: fetchKey,
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchKey]);

  return {
    error: content?.error,
    result: content?.result,
    isLoading, // initial load
    isFetching, // subsequent loads
    reFetch: () => setRefreshId((v) => v + 1),
  };
};
