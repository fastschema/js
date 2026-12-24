import { useContentList, useFastSchema } from "fastschema/react";
import { Plus, Search, UserPlus } from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AlertError, Loading } from "@/components/fsui/fscommon";
import { FsDialog } from "@/components/fsui/fscommon/dialog";
import {
  RelationPickerList,
  type RelationPickerListRef,
} from "@/components/fsui/fspage-content-list/relation-picker-list";

import { useRoleEditContext } from "../context";

import { UserItem } from "./user-item";

import type { Entity, Filter, FilterObject, User } from "fastschema";

export const AssignedRoleUsers = () => {
  const { initialData } = useRoleEditContext();
  const { fastschema } = useFastSchema();
  const roleId = initialData?.id;

  const [searchQuery, setSearchQuery] = useState("");
  const [pagination, setPagination] = useState({ page: 1, limit: 5 });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [attachableUsers, setAttachableUsers] = useState<Entity[]>([]);
  const [isMutating, setIsMutating] = useState(false);
  const availableUsersRef = useRef<RelationPickerListRef>(null);

  const connectedFilter = useMemo<Filter>(() => {
    const filter: Filter = {};
    if (roleId) {
      filter["roles"] = {
        $eq: roleId,
      };
    }
    if (searchQuery) {
      filter.$or = [
        { username: { $like: `%${searchQuery}%` } },
        { email: { $like: `%${searchQuery}%` } },
        { first_name: { $like: `%${searchQuery}%` } },
        { last_name: { $like: `%${searchQuery}%` } },
      ];
    }
    return filter;
  }, [roleId, searchQuery]);

  const availableUsersFilter = useMemo<Filter>(() => {
    if (!roleId) return {} as FilterObject;
    return {
      "roles.id": {
        $neq: roleId,
      },
    };
  }, [roleId]);

  const {
    result,
    isLoading,
    isFetching,
    error: listError,
    reFetch,
  } = useContentList({
    schemaName: "user",
    filter: connectedFilter,
    page: pagination.page,
    limit: pagination.limit,
  });

  const users = (result?.items || []) as User[];
  const totalUsers = result?.total || 0;
  const totalPages = result?.last_page || 1;

  const handleRemoveUser = useCallback(
    async (userId: number | string) => {
      if (!roleId) return;

      setIsMutating(true);
      try {
        const roleSchema = fastschema.schema("role");
        await roleSchema?.update(roleId, {
          users: {
            $clear: [{ id: userId as number }],
          },
        });
        reFetch();
        toast.success("User detached successfully");
      } catch (error) {
        toast.error(`Failed to detach user: ${(error as Error).message}`);
      } finally {
        setIsMutating(false);
      }
    },
    [roleId, fastschema, reFetch],
  );

  const handleAttachUsers = useCallback(async () => {
    if (!roleId || attachableUsers.length === 0) return;

    setIsMutating(true);
    try {
      const roleSchema = fastschema.schema("role");
      await roleSchema?.update(roleId, {
        users: {
          $add: attachableUsers.map((u) => ({ id: u.id as number })),
        },
      });
      setAttachableUsers([]);
      setDialogOpen(false);
      reFetch();
      toast.success(`Successfully attached ${attachableUsers.length} user(s)`);
    } catch (error) {
      toast.error(`Failed to attach users: ${(error as Error).message}`);
    } finally {
      setIsMutating(false);
    }
  }, [roleId, attachableUsers, fastschema, reFetch]);

  const handleDialogClose = useCallback(() => {
    setDialogOpen(false);
    setAttachableUsers([]);
  }, []);

  if (!roleId) {
    return (
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">
            Assigned Users
          </h2>
          <p className="text-muted-foreground text-sm">
            Manage users who are directly assigned to this role.
          </p>
        </div>
        <Card className="p-0">
          <CardContent className="p-8 text-center">
            <div className="text-muted-foreground p-8 text-center">
              Save the role first to attach users.
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">Assigned Users</h2>
        <p className="text-muted-foreground text-sm">
          Manage users who are directly assigned to this role.
        </p>
      </div>

      <Card className="p-0">
        <CardContent className="p-0">
          {/* Search and Add User Header */}
          <div className="border-border bg-muted/20 flex flex-col gap-3 border-b p-4 sm:flex-row">
            <div className="relative flex-1">
              <Search className="text-muted-foreground absolute top-2.5 left-3 size-4" />
              <Input
                type="text"
                name="search_assigned_users"
                placeholder="Search assigned users..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPagination((prev) => ({ ...prev, page: 1 }));
                }}
                className="pl-10"
              />
            </div>
            <FsDialog
              open={dialogOpen}
              onOpenChange={(val) => {
                setDialogOpen(val);
                if (!val) {
                  handleDialogClose();
                }
              }}
              hideFooter
              trigger={
                <Button
                  type="button"
                  className="gap-2"
                  size="sm"
                >
                  <Plus className="size-4" />
                  Add User
                </Button>
              }
              title="Add Users to Role"
            >
              <div className="flex h-[400px] flex-col">
                <RelationPickerList
                  ref={availableUsersRef}
                  schemaName="user"
                  label={<div className="font-medium">Available Users</div>}
                  multiSelection={true}
                  initialFilter={availableUsersFilter}
                  onSelectionChange={setAttachableUsers}
                  actions={
                    <Button
                      size="sm"
                      className="gap-2"
                      onClick={handleAttachUsers}
                      disabled={attachableUsers.length === 0 || isMutating}
                    >
                      <UserPlus className="size-4" />
                      Attach ({attachableUsers.length})
                    </Button>
                  }
                />
              </div>
            </FsDialog>
          </div>

          <div className={isFetching ? "pointer-events-none opacity-50" : ""}>
            {listError ? (
              <div className="p-4">
                <AlertError
                  title="The users of this role could not be loaded"
                  error={listError}
                />
              </div>
            ) : isLoading ? (
              <div className="p-8">
                <Loading />
              </div>
            ) : users.length === 0 ? (
              <div className="text-muted-foreground p-8 text-center">
                No users assigned to this role.
              </div>
            ) : (
              <ScrollArea
                // Otherwise the content grows with a long name and pushes the
                // button out of the card.
                className="max-h-[300px] [&>[data-slot=scroll-area-viewport]>div]:block!"
              >
                <div className="divide-border divide-y">
                  {users.map((user) => (
                    <UserItem
                      key={user.id}
                      user={user}
                      onRemove={handleRemoveUser}
                    />
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>

          {totalUsers > 0 && (
            <div className="bg-muted/5 border-border flex items-center justify-between border-t p-3">
              <span className="text-muted-foreground text-xs">
                Showing {users.length} of {totalUsers} users
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pagination.page <= 1}
                  onClick={() =>
                    setPagination((prev) => ({ ...prev, page: prev.page - 1 }))
                  }
                >
                  Previous
                </Button>
                <span className="text-muted-foreground text-xs">
                  Page {pagination.page} of {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pagination.page >= totalPages}
                  onClick={() =>
                    setPagination((prev) => ({ ...prev, page: prev.page + 1 }))
                  }
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
};
