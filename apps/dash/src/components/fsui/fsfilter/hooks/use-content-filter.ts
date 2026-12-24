import {
  buildContentListFilter,
  countActiveFilters,
  createEmptyFilterState,
  createFilterCondition,
  createFilterGroup,
  createFilterFieldOptions,
  parseFilterToState,
  validateFilterState,
  type Filter,
  type FilterGroup,
  type SchemaDefinition,
} from "fastschema";
import { useFastSchema } from "fastschema/react";
import { useCallback, useMemo, useState } from "react";

export interface ContentFilterProps {
  schemaDefinition: SchemaDefinition;
  initialFilter?: Filter;
  includeRelationFields?: boolean;
  allowCustomFields?: boolean;
  onChange?: (filter: Filter | undefined) => void;
}

/** A row without a field is not filled in yet. That is not a mistake. */
const withoutEmptyRows = (group: FilterGroup): FilterGroup => ({
  ...group,
  conditions: group.conditions
    .filter((item) => item.type === "group" || item.fieldPath)
    .map((item) => (item.type === "group" ? withoutEmptyRows(item) : item)),
});

export const useContentFilter = ({
  schemaDefinition,
  includeRelationFields,
  initialFilter,
  onChange,
}: ContentFilterProps) => {
  const [isOpen, setOpen] = useState(false);
  const { fastschema } = useFastSchema();
  const fieldOptions = useMemo(() => {
    return createFilterFieldOptions({
      fastschema,
      schemaDefinition,
      includeRelationFields,
    });
  }, [schemaDefinition, fastschema, includeRelationFields]);

  // What the list is filtered by now. The caller owns it (the content list keeps
  // it in the URL), so the button always shows the filter of the list.
  const applied = useMemo(
    () =>
      initialFilter
        ? parseFilterToState(initialFilter, fieldOptions)
        : createEmptyFilterState(),
    [initialFilter, fieldOptions],
  );

  // The draft in the dialog. It starts from the applied filter on every opening.
  const [state, setState] = useState(applied);
  const [showErrors, setShowErrors] = useState(false);
  const setIsOpen = useCallback(
    (open: boolean) => {
      if (open) setState(applied);
      setShowErrors(false);
      setOpen(open);
    },
    [applied],
  );

  const errors = useMemo(
    () =>
      Object.fromEntries(
        validateFilterState(
          { root: withoutEmptyRows(state.root) },
          fieldOptions,
        ).map(({ id, message }) => [id, message]),
      ),
    [state, fieldOptions],
  );

  const addCondition = () => {
    setState({
      root: {
        ...state.root,
        conditions: [...state.root.conditions, createFilterCondition()],
      },
    });
  };

  const addGroup = () => {
    setState({
      root: {
        ...state.root,
        conditions: [
          ...state.root.conditions,
          createFilterGroup(
            state.root.logicalOperator === "$and" ? "$or" : "$and",
          ),
        ],
      },
    });
  };

  // Reset all filters
  const resetFilter = useCallback(() => {
    setState(createEmptyFilterState());
    onChange?.(undefined);
    setIsOpen(false);
  }, [setIsOpen, onChange]);

  // Apply filter (build and call onChange)
  const applyFilter = useCallback(() => {
    if (Object.keys(errors).length > 0) {
      setShowErrors(true);
      return;
    }
    const filter = buildContentListFilter(state);
    onChange?.(filter);
    setIsOpen(false);
  }, [state, errors, setIsOpen, onChange]);

  return {
    state,
    setState,
    addCondition,
    addGroup,
    resetFilter,
    buildContentListFilter,
    applyFilter,
    errors: showErrors ? errors : {},
    activeFilterCount: useMemo(() => countActiveFilters(applied), [applied]),
    canReset: countActiveFilters(applied) + countActiveFilters(state) > 0,
    fieldOptions,
    isOpen,
    setIsOpen,
  };
};
