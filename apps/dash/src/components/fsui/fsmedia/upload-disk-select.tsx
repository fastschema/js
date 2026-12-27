import { useId } from "react";

import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { FsFileDisks } from "fastschema";

export const DEFAULT_DISK = "";
// An item of the select can not have an empty value.
const DEFAULT_VALUE = "default:";

interface UploadDiskSelectProps {
  disks: FsFileDisks;
  value: string;
  onChange: (disk: string) => void;
  disabled?: boolean;
}

/** Selects if new files are private, and the disk if there is more than one. */
export function UploadDiskSelect({
  disks,
  value,
  onChange,
  disabled,
}: UploadDiskSelectProps) {
  const id = useId();
  const isPrivate = value !== DEFAULT_DISK || disks.default_private;

  return (
    <div className="mt-3 flex flex-col items-center gap-1">
      <div className="flex items-center gap-2">
        <Label
          htmlFor={id}
          className="text-xs"
        >
          Upload as
        </Label>
        <Select
          value={value || DEFAULT_VALUE}
          onValueChange={(next) =>
            onChange(next === DEFAULT_VALUE ? DEFAULT_DISK : next)
          }
          disabled={disabled}
        >
          <SelectTrigger
            id={id}
            size="sm"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {disks.default_allowed && (
              <SelectItem value={DEFAULT_VALUE}>
                {disks.default_private ? "Private (default)" : "Public"}
              </SelectItem>
            )}
            {disks.private.map((disk) => (
              <SelectItem
                key={disk}
                value={disk}
              >
                {disks.private.length === 1 && !disks.default_private
                  ? "Private"
                  : `Private: ${disk}`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {isPrivate && (
        <p className="text-muted-foreground text-xs">
          Only people who may read the file in FastSchema can open it.
        </p>
      )}
    </div>
  );
}
