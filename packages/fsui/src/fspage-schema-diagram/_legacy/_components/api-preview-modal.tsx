import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

import type { SchemaFile } from "../schema";
import type React from "react";

interface APIPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schemas: SchemaFile[];
}

interface APIEndpoint {
  method: "GET" | "POST" | "PUT" | "DELETE";
  path: string;
  description: string;
}

const methodColors: Record<string, string> = {
  GET: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  POST: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  PUT: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  DELETE: "bg-red-500/10 text-red-600 border-red-500/20",
};

export const APIPreviewModal: React.FC<APIPreviewModalProps> = ({
  open,
  onOpenChange,
  schemas,
}) => {
  const generateEndpoints = (schema: SchemaFile): APIEndpoint[] => {
    const name = schema.schema.name;
    const namespace = schema.schema.namespace;

    return [
      {
        method: "GET",
        path: `/api/${namespace}`,
        description: `List all ${name}s with pagination`,
      },
      {
        method: "GET",
        path: `/api/${namespace}/:id`,
        description: `Get a single ${name} by ID`,
      },
      {
        method: "POST",
        path: `/api/${namespace}`,
        description: `Create a new ${name}`,
      },
      {
        method: "PUT",
        path: `/api/${namespace}/:id`,
        description: `Update an existing ${name}`,
      },
      {
        method: "DELETE",
        path: `/api/${namespace}/:id`,
        description: `Delete a ${name}`,
      },
    ];
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogContent className="max-h-[80vh] max-w-2xl">
        <DialogHeader>
          <DialogTitle>Generated API Endpoints</DialogTitle>
        </DialogHeader>

        <ScrollArea className="h-[60vh] pr-4">
          <div className="space-y-6">
            {schemas.map((schema) => (
              <div
                key={schema.schema.name}
                className="space-y-3"
              >
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-semibold capitalize">
                    {schema.schema.name}
                  </h3>
                  <Badge
                    variant="outline"
                    className="font-mono text-xs"
                  >
                    {schema.schema.namespace}
                  </Badge>
                </div>

                <div className="space-y-2">
                  {generateEndpoints(schema).map((endpoint) => (
                    <div
                      key={endpoint.path}
                      className="bg-muted/50 border-border flex items-start gap-3 rounded-lg border p-3"
                    >
                      <Badge
                        variant="outline"
                        className={`min-w-[60px] justify-center font-mono text-xs font-semibold ${methodColors[endpoint.method]}`}
                      >
                        {endpoint.method}
                      </Badge>
                      <div className="min-w-0 flex-1">
                        <code className="text-foreground font-mono text-sm">
                          {endpoint.path}
                        </code>
                        <p className="text-muted-foreground mt-1 text-xs">
                          {endpoint.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {schemas.length === 0 && (
              <div className="text-muted-foreground py-8 text-center">
                No schemas available. Generate a schema first to see the API
                endpoints.
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
