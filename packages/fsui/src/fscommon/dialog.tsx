import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

import { useReturnFocus } from "./use-return-focus";

export interface FsDialogProps {
  title: ReactNode;
  description?: ReactNode;
  trigger?: ReactNode;
  children?: ReactNode;
  open?: boolean;
  actions?: {
    left?: ReactNode;
    right?: ReactNode;
  };
  hideFooter?: boolean;
  contentClassName?: string;
  hideCloseButton?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export const FsDialog = ({
  title,
  description,
  trigger,
  children,
  open: controlledOpen,
  actions,
  hideFooter,
  contentClassName,
  hideCloseButton,
  onOpenChange,
}: FsDialogProps) => {
  const isControlled = controlledOpen !== undefined;
  const [internalOpen, setInternalOpen] = useState<boolean>(false);
  const open = isControlled ? controlledOpen : internalOpen;
  const returnFocus = useReturnFocus(open);

  const handleOpenChange = (newOpen: boolean) => {
    if (!isControlled) {
      setInternalOpen(newOpen);
    }
    onOpenChange?.(newOpen);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
    >
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent
        showCloseButton={!hideCloseButton}
        className={cn(
          "flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 md:h-[540px] md:max-h-[min(540px,90vh)] md:max-w-[700px] lg:max-w-[800px]",
          contentClassName,
        )}
        onCloseAutoFocus={(event) => {
          returnFocus(event);
          document.body.style.pointerEvents = "";
        }}
      >
        <DialogHeader
          className={cn(
            "bg-sidebar shrink-0 gap-1.5 border-b p-3",
            description ? "" : "gap-0",
          )}
        >
          <DialogTitle>{title}</DialogTitle>
          {description ? (
            <DialogDescription>{description}</DialogDescription>
          ) : (
            <DialogDescription />
          )}
        </DialogHeader>
        <div className="flex flex-1 flex-col overflow-y-auto p-0">
          {children}
        </div>
        {!hideFooter && (
          <DialogFooter className="bg-sidebar justify-between border-t p-3 sm:justify-between">
            {actions?.left}
            <div className="ml-auto flex items-center justify-center gap-2">
              {actions?.right}
              <DialogClose asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="ml-auto cursor-pointer"
                >
                  Close
                </Button>
              </DialogClose>
            </div>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
};
