import {
  canFlatten,
  generateId,
  hasValidValue,
  isFilterCondition,
  isFilterGroup,
} from "./utils";

import type {
  ExtendedFilterOperator,
  FieldOption,
  FilterCondition,
  FilterGroup,
  FilterState,
} from "./types";
import type { FastSchema } from "../fs";
import type { Filter, LogicalOperator, SchemaDefinition } from "../types";

/**
 * Create a new filter condition
 */
export function createFilterCondition(
  fieldPath = "",
  operator: ExtendedFilterOperator = "$eq",
  value: unknown = "",
): FilterCondition {
  return {
    id: generateId(),
    type: "condition",
    fieldPath,
    operator,
    value: value as FilterCondition["value"],
    enabled: true,
  };
}

/**
 * Create a new filter group
 */
export function createFilterGroup(
  logicalOperator: LogicalOperator = "$and",
  conditions: (FilterCondition | FilterGroup)[] = [],
): FilterGroup {
  return {
    id: generateId(),
    type: "group",
    logicalOperator,
    conditions: conditions.length > 0 ? conditions : [createFilterCondition()],
  };
}

/**
 * Create an empty filter state
 */
export function createEmptyFilterState(): FilterState {
  return {
    root: createFilterGroup("$and", []),
  };
}

/**
 * Build a single condition
 */
export const buildFilterCondition = (
  condition: FilterCondition,
): Filter | null => {
  const { fieldPath, operator, value } = condition;

  if (!fieldPath || !operator) {
    return null;
  }

  // Handle $null operator
  if (operator === "$null") {
    return { [fieldPath]: { $null: value === true || value === "true" } };
  }

  // Handle $between operator - convert to $gte and $lte
  if (operator === "$between") {
    if (Array.isArray(value) && value.length === 2) {
      const [from, to] = value;
      if (from !== undefined && to !== undefined) {
        // Format dates if needed
        const fromVal = from instanceof Date ? from.toISOString() : from;
        const toVal = to instanceof Date ? to.toISOString() : to;
        return {
          [fieldPath]: {
            $gte: fromVal,
            $lte: toVal,
          },
        };
      }
    }
    return null;
  }

  // No value for operators that require it
  if (value === undefined || value === null || value === "") {
    return null;
  }

  // Format date values
  let formattedValue = value;
  if (value instanceof Date) {
    formattedValue = value.toISOString();
  }

  // For $eq with primitive, use shorthand
  if (operator === "$eq") {
    return { [fieldPath]: formattedValue };
  }

  return {
    [fieldPath]: { [operator]: formattedValue },
  };
};

/**
 * Build a filter group
 */
export const buildFilterGroup = (group: FilterGroup): Filter => {
  const enabledConditions = group.conditions.filter((c) =>
    isFilterCondition(c) ? c.enabled && hasValidValue(c) : true,
  );

  if (enabledConditions.length === 0) {
    return {};
  }

  const builtConditions: Filter[] = [];

  for (const item of enabledConditions) {
    if (isFilterCondition(item)) {
      const built = buildFilterCondition(item);
      if (built && Object.keys(built).length > 0) {
        builtConditions.push(built);
      }
    } else if (isFilterGroup(item)) {
      const built = buildFilterGroup(item);
      if (Object.keys(built).length > 0) {
        builtConditions.push(built);
      }
    }
  }

  if (builtConditions.length === 0) {
    return {};
  }

  if (builtConditions.length === 1) {
    return builtConditions[0];
  }

  // For AND with all simple field conditions, flatten to a single object
  if (group.logicalOperator === "$and" && canFlatten(builtConditions)) {
    return Object.assign({}, ...builtConditions);
  }

  // Use logical operator
  return {
    [group.logicalOperator]: builtConditions,
  };
};

/**
 * Build FastSchema filter from UI state
 */
export const buildContentListFilter = (
  state: FilterState,
): Filter | undefined => {
  const { root } = state;

  if (root.conditions.length === 0) {
    return undefined;
  }

  const result = buildFilterGroup(root);
  return Object.keys(result).length > 0 ? result : undefined;
};

export const createFilterFieldOptions = ({
  fastschema,
  schemaDefinition,
  includeRelationFields,
}: {
  fastschema: FastSchema;
  schemaDefinition: SchemaDefinition;
  includeRelationFields?: boolean;
}) => {
  const options: FieldOption[] = [];

  // Add direct fields
  for (const field of schemaDefinition.fields) {
    if (field.is_system_field && field.filterable === false) {
      continue;
    }

    // Skip json/bytes fields as they can't be filtered effectively
    if (field.type === "json" || field.type === "bytes") {
      continue;
    }

    const isRelation = field.type === "relation" || field.type === "file";
    options.push({
      value: field.name,
      label: field.label || field.name,
      type: field.type,
      fieldDef: field,
      relationSchema: isRelation ? field.relation?.schema : undefined,
      isRelationField: isRelation,
      depth: 0,
    });

    // Add relation field's direct fields (e.g., categories.name)
    if (isRelation && includeRelationFields && field.relation?.schema) {
      const relationSchema = fastschema.schema(field.relation.schema);
      if (relationSchema) {
        const relationDef = relationSchema.definition();
        for (const relField of relationDef.fields) {
          // Only include simple filterable fields from relations
          if (
            relField.is_system_field ||
            relField.type === "relation" ||
            relField.type === "file" ||
            relField.type === "json" ||
            relField.type === "bytes"
          ) {
            continue;
          }

          options.push({
            value: `${field.name}.${relField.name}`,
            label: `${field.label || field.name} → ${relField.label || relField.name}`,
            type: relField.type,
            fieldDef: relField,
            relationSchema: field.relation.schema,
            isRelationField: true,
            depth: 1,
          });
        }
      }
    }
  }

  return options;
};
