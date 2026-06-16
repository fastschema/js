import { AssignedRolePermissions } from "./_components/assigned-permissions";
import { AssignedRoleUsers } from "./_components/assigned-users";
import { RoleGlobalRuleField } from "./_components/global-rule-field";
import { RoleFields } from "./_components/role-fields";
import { RoleEditProvider } from "./context";

import type { Role, RoleCreateValues } from "fastschema";

export interface RoleEditPageProps {
  initialData?: Role;
  onSubmit?: (data: RoleCreateValues) => Promise<void> | void;
}

export const RoleEditPage = ({ initialData, onSubmit }: RoleEditPageProps) => {
  const handleSubmit = async (data: RoleCreateValues) => {
    await onSubmit?.(data);
  };

  return (
    <RoleEditProvider
      initialData={initialData}
      onSubmit={handleSubmit}
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-7">
          <RoleFields />
          <AssignedRoleUsers />
          <RoleGlobalRuleField />
        </div>
        <AssignedRolePermissions />
      </div>
    </RoleEditProvider>
  );
};
