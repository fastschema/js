import { useState } from "react";

import { ERDiagramPanel } from "./er-diagram-panel";
import { validSchemas } from "./mock";
import { SchemaEditorModal } from "./schema-editor-modal";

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
