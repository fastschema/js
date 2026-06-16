import Editor from "@monaco-editor/react";
import { ChevronLeft, ChevronRight, Save, FileJson } from "lucide-react";
import React, { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

import type { SchemaFile } from "../schema";

interface SchemaEditorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schemas: SchemaFile[];
  onSave?: (schemas: SchemaFile[]) => void;
}

export const SchemaEditorModal: React.FC<SchemaEditorModalProps> = ({
  open,
  onOpenChange,
  schemas,
  onSave,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [editedSchemas, setEditedSchemas] = useState<SchemaFile[]>(schemas);
  const [parseErrors, setParseErrors] = useState<Record<number, string>>({});

  React.useEffect(() => {
    setEditedSchemas(schemas);
    setActiveIndex(0);
    setParseErrors({});
  }, [schemas, open]);

  const handleEditorChange = (value: string | undefined, index: number) => {
    if (value === undefined) return;

    try {
      const parsed = JSON.parse(value);
      const newSchemas = [...editedSchemas];
      newSchemas[index] = {
        ...newSchemas[index],
        schema: parsed,
      };
      setEditedSchemas(newSchemas);

      // Clear parse error for this file
      const newErrors = { ...parseErrors };
      // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
      delete newErrors[index];
      setParseErrors(newErrors);
    } catch (error) {
      // Track parse error
      setParseErrors((prev) => ({
        ...prev,
        [index]: (error as Error).message,
      }));
    }
  };

  const handleSave = () => {
    if (Object.keys(parseErrors).length === 0) {
      onSave?.(editedSchemas);
      onOpenChange(false);
    }
  };

  const activeSchema = editedSchemas[activeIndex];
  const hasErrors = Object.keys(parseErrors).length > 0;

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogContent className="flex h-[80vh] max-w-4xl flex-col p-0">
        <DialogHeader className="border-border border-b px-6 py-4">
          <DialogTitle className="flex items-center gap-2">
            <FileJson className="text-info h-5 w-5" />
            Edit Schema Files
          </DialogTitle>
        </DialogHeader>

        {/* File tabs */}
        <div className="border-border bg-muted/50 flex items-center gap-1 overflow-x-auto border-b px-4 py-2">
          {editedSchemas.map((file, index) => (
            <button
              key={file.filename}
              onClick={() => setActiveIndex(index)}
              className={cn(
                "flex items-center gap-2 rounded-md px-3 py-1.5 font-mono text-sm transition-colors",
                index === activeIndex
                  ? "bg-background text-foreground border-border border shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-background/50",
                parseErrors[index] && "text-destructive",
              )}
            >
              {file.filename}
              {parseErrors[index] && (
                <span className="bg-destructive h-2 w-2 rounded-full" />
              )}
            </button>
          ))}
        </div>

        {/* Editor */}
        <div className="flex-1 overflow-hidden">
          {activeSchema && (
            <Editor
              height="100%"
              defaultLanguage="json"
              value={JSON.stringify(activeSchema.schema, null, 2)}
              onChange={(value) => handleEditorChange(value, activeIndex)}
              theme="vs-light"
              options={{
                minimap: { enabled: false },
                fontSize: 13,
                fontFamily: "'JetBrains Mono', monospace",
                lineNumbers: "on",
                scrollBeyondLastLine: false,
                automaticLayout: true,
                tabSize: 2,
                wordWrap: "on",
              }}
            />
          )}
        </div>

        {/* Error display */}
        {parseErrors[activeIndex] && (
          <div className="bg-destructive/10 border-destructive/20 text-destructive border-t px-4 py-2 text-sm">
            Parse error: {parseErrors[activeIndex]}
          </div>
        )}

        <DialogFooter className="border-border border-t px-6 py-4">
          <div className="mr-auto flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setActiveIndex(Math.max(0, activeIndex - 1))}
              disabled={activeIndex === 0}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-muted-foreground text-sm">
              {activeIndex + 1} / {editedSchemas.length}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setActiveIndex(
                  Math.min(editedSchemas.length - 1, activeIndex + 1),
                )
              }
              disabled={activeIndex === editedSchemas.length - 1}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={hasErrors}
          >
            <Save className="mr-2 h-4 w-4" />
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
