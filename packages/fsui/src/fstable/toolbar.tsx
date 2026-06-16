"use no memo";

// import { X } from "lucide-react";

// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";

// import { priorities, statuses } from "./data";
// import { FsTableFacetedFilter } from "./faceted-filter";
import { FsTableViewOptions } from "./view-options";

import type { Table } from "@tanstack/react-table";
import type { ReactNode } from "react";

interface FsTableToolbarProps<TData> {
  table: Table<TData>;
  actions?: {
    left?: ReactNode;
    right?: ReactNode;
  };
}

export function FsTableToolbar<TData>({
  table,
  actions,
}: FsTableToolbarProps<TData>) {
  // const isFiltered = table.getState().columnFilters.length > 0;

  return (
    <div className="flex items-center justify-between">
      {/* <div className="flex flex-1 items-center space-x-2">
        <Input
          placeholder="Filter tasks..."
          value={(table.getColumn("title")?.getFilterValue() as string) ?? ""}
          onChange={(event) =>
            table.getColumn("title")?.setFilterValue(event.target.value)
          }
          className="h-8 w-[150px] lg:w-[250px]"
        />
        {table.getColumn("status") && (
          <FsTableFacetedFilter
            column={table.getColumn("status")}
            title="Status"
            options={statuses}
          />
        )}
        {table.getColumn("priority") && (
          <FsTableFacetedFilter
            column={table.getColumn("priority")}
            title="Priority"
            options={priorities}
          />
        )}
        {isFiltered && (
          <Button
            variant="ghost"
            onClick={() => table.resetColumnFilters()}
            className="h-8 px-2 lg:px-3"
          >
            Reset
            <X />
          </Button>
        )}
      </div> */}
      <div className="flex w-full items-start justify-between gap-2">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          {actions?.left}
        </div>
        <div className="ml-auto flex items-center gap-2">
          {actions?.right}
          <FsTableViewOptions table={table} />
        </div>
      </div>
    </div>
  );
}
