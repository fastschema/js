import { Settings, Save, Info, Database } from "lucide-react";
import { Fragment } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardTitle, CardDescription } from "@/components/ui/card";
import { TabDialog } from "@/components/fsui/fscommon/tab-dialog";

import { useSchemaEditForm } from "./context";
import { SchemaEditSettings } from "./settings";

import type { SchemaDefinition } from "fastschema";

const settingsTabs = [
  {
    name: "Common",
    icon: Info,
    Component: SchemaEditSettings,
  },
  {
    name: "Database",
    icon: Database,
    Component: () => <div>Database Settings</div>,
  },
  {
    name: "Advanced",
    icon: Settings,
    Component: () => <div>Advanced Settings</div>,
  },
];

export const SchemaEditHeader = ({
  schemaDefinition: _schemaDefinition,
}: {
  schemaDefinition: SchemaDefinition;
}) => {
  const form = useSchemaEditForm();

  return (
    <Fragment>
      <form.Subscribe
        selector={(state) => ({
          name: state.values.name,
          namespace: state.values.namespace,
          primary_field: state.values.primary_field,
          label_field: state.values.label_field,
          is_system_schema: state.values.is_system_schema,
          disable_timestamp: state.values.disable_timestamp,
        })}
        children={(values) => {
          return (
            <div className="grid gap-3 lg:flex lg:items-center lg:gap-2">
              <div className="grid flex-1 gap-1">
                <CardTitle>
                  <div className="text-2xl">
                    Schema: {values.name || "No Name"}
                  </div>
                </CardTitle>
                <CardDescription className="gap-2">
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge>
                      {values.is_system_schema
                        ? "System Schema"
                        : "User Schema"}
                    </Badge>
                    <Badge variant="secondary">
                      {values.disable_timestamp
                        ? "No Timestamps"
                        : "Timestamps"}
                    </Badge>
                    <div className="flex flex-wrap gap-3">
                      <div className="text-muted-foreground hidden text-sm lg:inline">
                        Namespace:&nbsp;
                        <span className="font-medium">
                          {values.namespace || "No Namespace"}
                        </span>
                      </div>
                      {values.primary_field && (
                        <div className="text-muted-foreground hidden text-sm lg:inline">
                          Primary Field:&nbsp;
                          <span className="font-medium">
                            {values.primary_field}
                          </span>
                        </div>
                      )}
                      <div className="text-muted-foreground hidden text-sm lg:inline">
                        Label Field:&nbsp;
                        <span className="font-medium">
                          {values.label_field || "No Label"}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2 lg:hidden">
                    <div className="text-muted-foreground text-sm">
                      Namespace:&nbsp;
                      <span className="font-medium">
                        {values.namespace || "No Namespace"}
                      </span>
                    </div>
                    {values.primary_field && (
                      <div className="text-muted-foreground text-sm">
                        Primary Field:&nbsp;
                        <span className="font-medium">
                          {values.primary_field}
                        </span>
                      </div>
                    )}
                    <div className="text-muted-foreground text-sm">
                      Label Field:&nbsp;
                      <span className="font-medium">
                        {values.label_field || "No Label"}
                      </span>
                    </div>
                  </div>
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <TabDialog
                  title="Schema Settings"
                  description="Manage your schema settings and preferences."
                  tabs={settingsTabs}
                  trigger={
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="hover:bg-secondary/60 cursor-pointer border"
                    >
                      <Settings className="mr-1 size-3" />
                      Edit
                    </Button>
                  }
                />
                <Button
                  type="submit"
                  size="sm"
                  className="cursor-pointer"
                >
                  <Save className="mr-1 size-3" />
                  Save
                </Button>
              </div>
            </div>
          );
        }}
      />
    </Fragment>
  );
};
