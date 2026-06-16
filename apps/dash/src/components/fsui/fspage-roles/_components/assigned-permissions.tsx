import { PlusCircleIcon, Search } from "lucide-react";
import { useCallback, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

import { useRoleEditContext } from "../context";

import { PermissionItem } from "./permission-item";
import { ResourcePicker } from "./resource-picker";

export const AssignedRolePermissions = () => {
  const {
    permissions,
    addPermission,
    removePermission,
    updatePermissionModifier,
    togglePermissionExpanded,
  } = useRoleEditContext();

  const [searchQuery, setSearchQuery] = useState("");
  const filteredPermissions = permissions.filter((p) =>
    p.resource.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const assignedResourceIds = permissions.map((p) => p.resource);
  const handleAddPermissions = useCallback(
    (resourceIds: string[]) => {
      for (const id of resourceIds) addPermission(id);
    },
    [addPermission],
  );

  return (
    <div className="flex h-full flex-col lg:col-span-5">
      <Card className="bg-sidebar flex h-full max-h-screen flex-col lg:sticky lg:top-6">
        <div className="z-10 rounded-t-xl px-6">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Permissions</h2>
            <div className="flex items-center gap-2">
              <Badge
                variant="outline"
                className="bg-primary/10 text-primary border-0"
              >
                {permissions.length} Assigned
              </Badge>
              <ResourcePicker
                selectedResources={assignedResourceIds}
                onSelect={handleAddPermissions}
                trigger={
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    className="gap-1"
                  >
                    <PlusCircleIcon className="size-4" />
                  </Button>
                }
              />
            </div>
          </div>
          <p className="text-muted-foreground text-sm">
            Assign granular capabilities to this role.
          </p>

          {permissions.length > 3 && (
            <div className="relative mt-3">
              <Search className="text-muted-foreground absolute top-2.5 left-3 size-4" />
              <Input
                type="text"
                placeholder="Search assigned permissions..."
                name="search_assigned_permissions"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          )}
        </div>

        <CardContent className="flex-1 overflow-hidden p-0">
          <ScrollArea className="h-full">
            <div className="space-y-3 px-6">
              {filteredPermissions.length === 0 ? (
                <div className="text-muted-foreground py-8 text-center">
                  {permissions.length === 0
                    ? "No permissions assigned yet."
                    : "No permissions match your search."}
                </div>
              ) : (
                filteredPermissions.map((permission) => (
                  <PermissionItem
                    key={permission.resource}
                    permission={permission}
                    onToggleExpand={togglePermissionExpanded}
                    onRemove={removePermission}
                    onModifierChange={updatePermissionModifier}
                  />
                ))
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
};
