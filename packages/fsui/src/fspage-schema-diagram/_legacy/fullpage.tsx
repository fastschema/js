import { useCallback, useState } from "react";
import { toast } from "sonner";

import { ChatPanel } from "./_components/chat-panel";
import { ERDiagramPanel } from "./_components/er-diagram-panel";
import { SchemaEditorModal } from "./_components/schema-editor-modal";
import { generateSchema, validateSchema } from "./mock";

import type { ChatAction, ChatMessage, SchemaFile } from "./schema";

export function SchemasFullPageDiagram() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [schemas, setSchemas] = useState<SchemaFile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [currentPrompt, setCurrentPrompt] = useState("");

  const addMessage = useCallback(
    (
      role: ChatMessage["role"],
      content: string,
      type?: ChatMessage["type"],
      actions?: ChatAction[],
    ) => {
      const message: ChatMessage = {
        id: Date.now().toString(),
        role,
        content,
        timestamp: new Date(),
        type,
        actions,
      };
      setMessages((prev) => [...prev, message]);
      return message;
    },
    [],
  );

  const handleSendMessage = useCallback(
    async (message: string) => {
      // Add user message
      addMessage("user", message);
      setCurrentPrompt(message);
      setIsLoading(true);

      try {
        // Call mock service
        const result = await generateSchema(message);

        if (result.success) {
          // Success case
          setSchemas(result.schemas || []);
          addMessage(
            "assistant",
            result.message || "Schema generated successfully!",
            "success",
            [
              {
                id: "1",
                label: "Edit Schema",
                variant: "secondary",
                action: "edit",
              },
            ],
          );
        } else {
          // Error case with options
          setSchemas(result.schemas || []);

          const errorMessages =
            result.errors
              ?.map(
                (e) =>
                  `• ${e.file}${e.field ? ` (${e.field})` : ""}: ${e.message}`,
              )
              .join("\n") || "";

          addMessage(
            "assistant",
            `${result.message}\n\n${errorMessages}`,
            "error",
            [
              {
                id: "1",
                label: "Provide More Details",
                variant: "primary",
                action: "refine",
              },
              {
                id: "2",
                label: "Edit Manually",
                variant: "secondary",
                action: "edit",
              },
            ],
          );
        }
      } catch {
        addMessage(
          "assistant",
          "An error occurred while generating the schema. Please try again.",
          "error",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [addMessage],
  );

  const handleAction = useCallback(
    async (action: string) => {
      if (action === "edit") {
        setShowEditor(true);
      } else if (action === "refine") {
        // Add refinement details to prompt
        const refinedPrompt = `${currentPrompt} Each user can have multiple posts and comments. Each post belongs to one category. Each comment is associated with a post and a user.`;

        addMessage(
          "user",
          "Each user can have multiple posts and comments. Each post belongs to one category. Each comment is associated with a post and a user.",
        );
        setIsLoading(true);

        try {
          const result = await generateSchema(refinedPrompt);

          if (result.success) {
            setSchemas(result.schemas || []);
            addMessage(
              "assistant",
              result.message ||
                "Schema generated successfully! The ER diagram has been updated.",
              "success",
              [
                {
                  id: "1",
                  label: "Edit Schema",
                  variant: "secondary",
                  action: "edit",
                },
              ],
            );
          } else {
            setSchemas(result.schemas || []);

            const errorMessages =
              result.errors
                ?.map(
                  (e) =>
                    `• ${e.file}${e.field ? ` (${e.field})` : ""}: ${e.message}`,
                )
                .join("\n") || "";

            addMessage(
              "assistant",
              `${result.message}\n\n${errorMessages}`,
              "error",
              [
                {
                  id: "1",
                  label: "Provide More Details",
                  variant: "primary",
                  action: "refine",
                },
                {
                  id: "2",
                  label: "Edit Manually",
                  variant: "secondary",
                  action: "edit",
                },
              ],
            );
          }
        } catch {
          addMessage(
            "assistant",
            "An error occurred. Please try again.",
            "error",
          );
        } finally {
          setIsLoading(false);
        }
      }
    },
    [currentPrompt, addMessage],
  );

  const handleSaveSchemas = useCallback(
    async (updatedSchemas: SchemaFile[]) => {
      setIsLoading(true);
      addMessage("assistant", "Validating your schema changes...", "text");

      try {
        const result = await validateSchema(updatedSchemas);

        if (result.success) {
          setSchemas(updatedSchemas);
          addMessage(
            "assistant",
            "Schema validated and updated successfully! The ER diagram has been refreshed.",
            "success",
          );
        } else {
          const errorMessages =
            result.errors
              ?.map(
                (e) =>
                  `• ${e.file}${e.field ? ` (${e.field})` : ""}: ${e.message}`,
              )
              .join("\n") || "";

          addMessage(
            "assistant",
            `Validation failed:\n\n${errorMessages}`,
            "error",
            [
              {
                id: "1",
                label: "Edit Again",
                variant: "secondary",
                action: "edit",
              },
            ],
          );
        }
      } catch {
        addMessage(
          "assistant",
          "An error occurred during validation.",
          "error",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [addMessage],
  );

  const handleUpdateSchemas = useCallback((updatedSchemas: SchemaFile[]) => {
    setSchemas(updatedSchemas);
  }, []);

  const handleExport = useCallback(() => {
    if (schemas.length === 0) {
      toast("No schema to export. Generate a schema first before exporting.");
      return;
    }

    // Create a zip-like download with all schema files
    const exportData = {
      schemas: schemas.reduce(
        (acc, file) => {
          acc[file.filename] = file.schema;
          return acc;
        },
        {} as Record<string, unknown>,
      ),
      exportedAt: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "schema-export.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast("Schema exported");
  }, [schemas]);

  return (
    <div className="flex h-screen w-full overflow-hidden">
      {/* Left Panel - Chat */}
      <div className="w-full max-w-[420px] min-w-[320px] flex-shrink-0">
        <ChatPanel
          messages={messages}
          onSendMessage={handleSendMessage}
          onAction={handleAction}
          isLoading={isLoading}
          schemas={schemas}
        />
      </div>

      {/* Right Panel - ER Diagram */}
      <ERDiagramPanel
        schemas={schemas}
        onUpdateSchemas={handleUpdateSchemas}
        onExport={handleExport}
      />

      {/* Schema Editor Modal */}
      <SchemaEditorModal
        open={showEditor}
        onOpenChange={setShowEditor}
        schemas={schemas}
        onSave={handleSaveSchemas}
      />
    </div>
  );
}
