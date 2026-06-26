import { Link } from "@tanstack/react-router";
import {
  ChevronsUpDown,
  FilePlus2,
  FolderPlus,
  ShieldPlus,
  Upload,
} from "lucide-react";
import { useState } from "react";

import { getGlobalNavigateFunction } from "@/components/fsui/fscommon";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import type { DashboardStats } from "./use-dashboard-stats";

// Searchable dropdown to pick which content type to add a record to.
const AddContentCombobox = ({ schemas }: { schemas: string[] }) => {
  const [open, setOpen] = useState(false);
  const navigate = getGlobalNavigateFunction();

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
    >
      <PopoverTrigger asChild>
        <Button
          size="sm"
          variant="outline"
          role="combobox"
          aria-expanded={open}
        >
          <FilePlus2 />
          Add content
          <ChevronsUpDown className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-56 p-0"
        align="start"
      >
        <Command>
          <CommandInput
            placeholder="Search content type..."
            className="h-9"
          />
          <CommandList>
            <CommandEmpty>No content type found.</CommandEmpty>
            <CommandGroup>
              {schemas.map((schema) => (
                <CommandItem
                  key={schema}
                  value={schema}
                  className="cursor-pointer"
                  onSelect={() => {
                    setOpen(false);
                    navigate(`/content/${schema}/create`);
                  }}
                >
                  {schema}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

interface DashboardQuickActionsProps {
  stats: DashboardStats | null;
}

export const DashboardQuickActions = ({
  stats,
}: DashboardQuickActionsProps) => {
  // Defensive: older/mismatched APIs may omit contentCounts entirely.
  const contentSchemas = stats?.contentCounts?.map((c) => c.schema) ?? [];

  return (
    <Card className="gap-3 py-4">
      <CardHeader>
        <CardTitle className="text-sm font-medium">Quick actions</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          asChild
        >
          <Link to="/schemas/new">
            <FolderPlus />
            New schema
          </Link>
        </Button>

        {contentSchemas.length > 0 && (
          <AddContentCombobox schemas={contentSchemas} />
        )}

        <Button
          size="sm"
          variant="outline"
          asChild
        >
          <Link to="/files">
            <Upload />
            Upload file
          </Link>
        </Button>

        <Button
          size="sm"
          variant="outline"
          asChild
        >
          <Link to="/users/create">
            <ShieldPlus />
            Invite user
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
};
