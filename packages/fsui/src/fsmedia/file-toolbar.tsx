import { Grid3x3, Link2, List, Search, Upload } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import type { FileListViewMode, FileTypeFilter } from "fastschema";

const SEARCH_DELAY_MS = 300;

interface FileToolbarProps {
  search: string;
  onSearchChange: (search: string) => void;
  viewMode: FileListViewMode;
  onViewModeChange: (mode: FileListViewMode) => void;
  fileTypeFilter: FileTypeFilter;
  onFileTypeFilterChange: (filter: FileTypeFilter) => void;
  onUploadClick?: () => void;
  onAddURLClick?: () => void;
  sort?: string;
  onSortChange?: (sort: string) => void;
}

export function FileToolbar({
  search,
  onSearchChange,
  viewMode,
  onViewModeChange,
  fileTypeFilter,
  onFileTypeFilterChange,
  onUploadClick,
  onAddURLClick,
  sort,
  onSortChange,
}: FileToolbarProps) {
  const [searchText, setSearchText] = useState(search);

  // One request for a search, not one for each key.
  useEffect(() => {
    if (searchText === search) return;
    const timer = setTimeout(() => onSearchChange(searchText), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [onSearchChange, search, searchText]);

  return (
    <div className="flex flex-col gap-4 p-0 xl:flex-row xl:items-center">
      <div className="w-full xl:min-w-48 xl:flex-1">
        <div className="relative">
          <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            placeholder="Search for media..."
            name="search_media"
            aria-label="Search files"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>
      <div className="flex w-full flex-wrap items-center gap-4 xl:w-auto">
        <ToggleGroup
          type="single"
          value={fileTypeFilter}
          onValueChange={(value) => {
            if (value) {
              onFileTypeFilterChange(value as FileTypeFilter);
            }
          }}
          className="bg-muted flex h-10 w-full rounded-lg p-1 md:w-auto"
        >
          <ToggleGroupItem
            value="all"
            aria-label="All files"
            className="data-[state=on]:bg-background flex-1 md:flex-none"
            size="sm"
          >
            All
          </ToggleGroupItem>
          <ToggleGroupItem
            value="image"
            aria-label="Images"
            className="data-[state=on]:bg-background flex-1 md:flex-none"
            size="sm"
          >
            Images
          </ToggleGroupItem>
          <ToggleGroupItem
            value="video"
            aria-label="Videos"
            className="data-[state=on]:bg-background flex-1 md:flex-none"
            size="sm"
          >
            Videos
          </ToggleGroupItem>
          <ToggleGroupItem
            value="audio"
            aria-label="Audio"
            className="data-[state=on]:bg-background flex-1 md:flex-none"
            size="sm"
          >
            Audio
          </ToggleGroupItem>
          <ToggleGroupItem
            value="document"
            aria-label="Documents"
            className="data-[state=on]:bg-background flex-1 md:flex-none"
            size="sm"
          >
            Docs
          </ToggleGroupItem>
        </ToggleGroup>
        <div className="bg-muted flex gap-1 rounded-lg p-1">
          <Button
            variant={viewMode === "grid" ? "default" : "ghost"}
            size="icon-sm"
            className="size-8"
            aria-label="Grid view"
            aria-pressed={viewMode === "grid"}
            onClick={() => onViewModeChange("grid")}
          >
            <Grid3x3 className="size-4" />
          </Button>
          <Button
            variant={viewMode === "list" ? "default" : "ghost"}
            size="icon-sm"
            className="size-8"
            aria-label="List view"
            aria-pressed={viewMode === "list"}
            onClick={() => onViewModeChange("list")}
          >
            <List className="size-4" />
          </Button>
        </div>
        {onSortChange && (
          <Select
            value={sort}
            onValueChange={onSortChange}
          >
            <SelectTrigger
              className="w-[140px]"
              aria-label="Sort by"
            >
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="-id">Newest first</SelectItem>
              <SelectItem value="id">Oldest first</SelectItem>
              <SelectItem value="name">Name A-Z</SelectItem>
              <SelectItem value="-name">Name Z-A</SelectItem>
              <SelectItem value="size">Size (smallest)</SelectItem>
              <SelectItem value="-size">Size (largest)</SelectItem>
            </SelectContent>
          </Select>
        )}
        {onAddURLClick && (
          <Button
            onClick={onAddURLClick}
            size="sm"
            variant="outline"
          >
            <Link2 className="size-4" />
            From URL
          </Button>
        )}
        {onUploadClick && (
          <Button
            onClick={onUploadClick}
            size="sm"
          >
            <Upload className="size-4" />
            Upload
          </Button>
        )}
      </div>
    </div>
  );
}
