import { CircleAlertIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

import type { StandardSchemaV1Issue } from "@tanstack/react-form";

export type FormError = Record<string, StandardSchemaV1Issue[]> | undefined;

export const FormErrors = ({ errors }: { errors: FormError[] }) => {
  const validErrors = errors.filter(
    (error): error is Record<string, StandardSchemaV1Issue[]> =>
      error !== undefined && error !== null && Object.keys(error).length > 0,
  );

  if (validErrors.length === 0) {
    return null;
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="destructive"
          size="icon-sm"
          className="cursor-pointer"
        >
          <CircleAlertIcon />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Form Errors</DialogTitle>
          <DialogDescription>
            The form contains the following errors:
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[300px]">
          <div className="space-y-4 pr-4">
            {validErrors.map((errorRecord) => {
              const recordKey = Object.keys(errorRecord).sort().join("-");
              return (
                <div
                  key={recordKey}
                  className="space-y-2"
                >
                  {Object.entries(errorRecord).map(([field, issues]) => (
                    <div
                      key={field}
                      className="space-y-1"
                    >
                      <p className="text-sm font-medium capitalize">
                        {field.replace(/_/g, " ")}
                      </p>
                      <ul className="text-destructive list-disc space-y-1 pl-4 text-sm">
                        {issues.map((issue) => (
                          <li
                            key={`${field}-${issue.path?.join(".") ?? ""}-${issue.message}`}
                          >
                            {issue.message}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
