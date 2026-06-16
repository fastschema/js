import { useState } from "react";

import { ERDiagramPanel } from "./_components/er-diagram-panel";
import { SchemaEditorModal } from "./_components/schema-editor-modal";
import { validSchemas } from "./mock";

export function SchemasDiagram() {
  const [showEditor, setShowEditor] = useState(false);

  return (
    <div className="flex h-full w-full overflow-hidden">
      <ERDiagramPanel
        schemas={validSchemas}
        onUpdateSchemas={undefined}
        onExport={undefined}
      />

      <SchemaEditorModal
        open={showEditor}
        onOpenChange={setShowEditor}
        schemas={validSchemas}
        onSave={undefined}
      />
    </div>
  );
}
