import { LayoutGrid, ListChecks, Search, SquarePen } from "lucide-react";
import { Fragment, useState } from "react";

import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { useSchemaEditForm } from "../context";
import { SchemaEditField } from "../field";
import { SchemaFormLayoutControl } from "../view-settings/form-view-selector";
import { SchemaListViewControl } from "../view-settings/list-view-selector";

import { SchemaFieldsTab } from "./fields";
import { SchemaFormViewSettings } from "./form";
import { SchemaListViewSettings } from "./list";

import type { SchemaDefinition } from "fastschema";

type TabKey = "fields" | "form" | "list";

const PANEL_CLASS =
  "focus-visible:ring-ring rounded-md pt-6 focus-visible:ring-2";

export const SchemaEditContent = ({
  schemaDefinition: _schemaDefinition,
}: {
  schemaDefinition: SchemaDefinition;
}) => {
  const form = useSchemaEditForm();
  const [tab, setTab] = useState<TabKey>("fields");
  const [filter, setFilter] = useState("");

  return (
    <Fragment>
      <Tabs
        value={tab}
        onValueChange={(v) => setTab(v as TabKey)}
        className="gap-0"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
          <TabsList>
            <TabsTrigger
              value="fields"
              className="cursor-pointer px-3"
            >
              <LayoutGrid />
              Fields
            </TabsTrigger>
            <TabsTrigger
              value="form"
              className="cursor-pointer px-3"
            >
              <SquarePen />
              Form View
            </TabsTrigger>
            <TabsTrigger
              value="list"
              className="cursor-pointer px-3"
            >
              <ListChecks />
              List View
            </TabsTrigger>
          </TabsList>

          {tab === "fields" && (
            <div className="relative w-full sm:w-[190px]">
              <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" />
              <Input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filter fields..."
                className="h-9 pl-8"
                aria-label="Filter fields"
              />
            </div>
          )}
          {tab === "form" && <SchemaFormLayoutControl />}
          {tab === "list" && <SchemaListViewControl />}
        </div>

        {/* Keep the fields array's onChange listeners active regardless of tab */}
        <form.Field
          name="fields"
          mode="array"
          children={(f) => {
            const isInvalid = !f.state.meta.isValid;
            return isInvalid ? (
              <Field
                data-invalid={isInvalid}
                className="mt-5"
              >
                <FieldError errors={f.state.meta.errors} />
              </Field>
            ) : null;
          }}
        />

        <TabsContent
          value="fields"
          className={PANEL_CLASS}
        >
          <SchemaFieldsTab filter={filter} />
        </TabsContent>

        <TabsContent
          value="form"
          className={PANEL_CLASS}
        >
          <form.Subscribe
            selector={(state) => ({
              activeView: state.values?.settings?.form?.active_view,
            })}
            children={(selected) => (
              <Fragment key={selected?.activeView}>
                {/* Mount the selected view settings field so its onChange listeners are active */}
                <form.Field name={`settings.form.views.${selected?.activeView}`}>
                  {() => null}
                </form.Field>
                <SchemaFormViewSettings
                  key={selected?.activeView}
                  activeView={selected?.activeView}
                />
              </Fragment>
            )}
          />
        </TabsContent>

        <TabsContent
          value="list"
          className={PANEL_CLASS}
        >
          <form.Subscribe
            selector={(state) => ({
              activeView: state.values?.settings?.list?.active_view,
            })}
            children={(selected) => (
              <Fragment key={selected?.activeView}>
                {/* Mount the selected view settings field so its onChange listeners are active */}
                <form.Field name={`settings.list.views.${selected?.activeView}`}>
                  {() => null}
                </form.Field>
                <SchemaListViewSettings
                  key={selected?.activeView}
                  activeView={selected?.activeView}
                />
              </Fragment>
            )}
          />
        </TabsContent>
      </Tabs>

      <SchemaEditField schemaForm={form} />
    </Fragment>
  );
};
