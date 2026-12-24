import type { Resource } from "fastschema";

export const isResourceGroup = (resource: Resource): boolean =>
  !!resource.group && !!resource.resources?.length;

/** The ID of a permission for the group and everything below it. */
export const groupPermission = (resource: Resource): string =>
  `${resource.id}.*`;

const matches = (resource: Resource, query: string) =>
  resource.id.toLowerCase().includes(query) ||
  resource.name.toLowerCase().includes(query);

/**
 * The resources that can still be assigned and match the search. A group that
 * matches itself keeps all of its resources.
 */
export const filterResources = (
  resources: Resource[],
  assigned: ReadonlySet<string>,
  search: string,
): Resource[] => {
  const query = search.trim().toLowerCase();

  return resources.flatMap((resource) => {
    if (!isResourceGroup(resource)) {
      const isShown =
        !assigned.has(resource.id) && (!query || matches(resource, query));
      return isShown ? [resource] : [];
    }
    if (assigned.has(groupPermission(resource))) return [];
    const children = filterResources(
      resource.resources ?? [],
      assigned,
      query && resource.id.toLowerCase().endsWith(query) ? "" : query,
    );
    return children.length > 0 ? [{ ...resource, resources: children }] : [];
  });
};
