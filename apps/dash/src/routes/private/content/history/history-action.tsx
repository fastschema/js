import { ArrowLeftIcon, HistoryIcon } from "lucide-react";
import { Fragment, useState } from "react";

import { useReturnFocus } from "@/components/fsui/fscommon/use-return-focus";
import { useContentFormHandle } from "@/components/fsui/fspage-content-form";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

import { HistoryList } from "./history-list";
import { RestorePanel } from "./restore-panel";
import { VersionDetail } from "./version-detail";

import type { ContentVersion, PKType, SchemaDefinition } from "fastschema";

export interface HistoryActionProps {
  schemaDef: SchemaDefinition;
  id: PKType;
  onRestored: () => void;
}

/** Opens the versions of the record, to compare them and to restore one. */
export const HistoryAction = ({
  schemaDef,
  id,
  onRestored,
}: HistoryActionProps) => {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<{
    version: ContentVersion;
    previous?: number;
  }>();
  const [isRestoring, setIsRestoring] = useState(false);
  const isDirty = useContentFormHandle()?.isDirty ?? false;
  const returnFocus = useReturnFocus(open);

  const back = () => {
    setSelected(undefined);
    setIsRestoring(false);
  };
  const number = selected?.version.number;

  return (
    <Fragment>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        onClick={() => {
          back();
          setOpen(true);
        }}
      >
        <HistoryIcon className="size-3.5" />
        <span className="sr-only @2xl/page-header:not-sr-only">History</span>
      </Button>
      <Sheet
        open={open}
        onOpenChange={setOpen}
      >
        <SheetContent
          className="w-full gap-3 p-4 sm:max-w-2xl"
          onCloseAutoFocus={returnFocus}
        >
          <SheetHeader className="p-0">
            <SheetTitle>
              {number
                ? isRestoring
                  ? `Restore version ${number}`
                  : `Version ${number}`
                : "History"}
            </SheetTitle>
            <SheetDescription>
              {number
                ? isRestoring
                  ? "Nothing is changed yet. These are the values that the record gets."
                  : "The old value is on the left and the new one on the right."
                : "The saved states of this record. Select one to see its changes."}
            </SheetDescription>
          </SheetHeader>
          {!selected || !number ? (
            <HistoryList
              schemaName={schemaDef.name}
              id={id}
              onSelect={(version, previous) =>
                setSelected({ version, previous })
              }
            />
          ) : isRestoring ? (
            <RestorePanel
              schemaDef={schemaDef}
              id={id}
              number={number}
              onCancel={() => setIsRestoring(false)}
              onRestored={() => {
                setOpen(false);
                onRestored();
              }}
            />
          ) : (
            <Fragment>
              <VersionDetail
                schemaDef={schemaDef}
                id={id}
                number={number}
                previous={selected.previous}
              />
              <div className="flex flex-wrap items-center justify-end gap-2">
                {isDirty && (
                  <p className="text-muted-foreground flex-1 text-sm">
                    Save or discard your changes before you restore a version.
                  </p>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={back}
                >
                  <ArrowLeftIcon className="size-3.5" />
                  All versions
                </Button>
                <Button
                  size="sm"
                  disabled={isDirty}
                  onClick={() => setIsRestoring(true)}
                >
                  Restore...
                </Button>
              </div>
            </Fragment>
          )}
        </SheetContent>
      </Sheet>
    </Fragment>
  );
};
