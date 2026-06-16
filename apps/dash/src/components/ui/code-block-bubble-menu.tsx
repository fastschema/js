import { CheckIcon, ChevronDownIcon } from "lucide-react";
import * as React from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/components/ui/utils";

import type { Editor } from "@tiptap/react";

interface CodeBlockBubbleMenuProps {
  editor: Editor;
}

// Popular programming languages
const LANGUAGES = [
  { value: "", label: "Plain text" },
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
  { value: "python", label: "Python" },
  { value: "java", label: "Java" },
  { value: "csharp", label: "C#" },
  { value: "cpp", label: "C++" },
  { value: "c", label: "C" },
  { value: "go", label: "Go" },
  { value: "rust", label: "Rust" },
  { value: "ruby", label: "Ruby" },
  { value: "php", label: "PHP" },
  { value: "swift", label: "Swift" },
  { value: "kotlin", label: "Kotlin" },
  { value: "scala", label: "Scala" },
  { value: "html", label: "HTML" },
  { value: "css", label: "CSS" },
  { value: "scss", label: "SCSS" },
  { value: "json", label: "JSON" },
  { value: "yaml", label: "YAML" },
  { value: "xml", label: "XML" },
  { value: "markdown", label: "Markdown" },
  { value: "sql", label: "SQL" },
  { value: "bash", label: "Bash" },
  { value: "shell", label: "Shell" },
  { value: "powershell", label: "PowerShell" },
  { value: "dockerfile", label: "Dockerfile" },
  { value: "graphql", label: "GraphQL" },
  { value: "jsx", label: "JSX" },
  { value: "tsx", label: "TSX" },
  { value: "vue", label: "Vue" },
  { value: "svelte", label: "Svelte" },
];

interface CodeBlockInfo {
  pos: number;
  language: string;
  rect: DOMRect;
}

export const CodeBlockBubbleMenu: React.FC<CodeBlockBubbleMenuProps> = ({
  editor,
}) => {
  const [open, setOpen] = React.useState(false);
  const [activeCodeBlock, setActiveCodeBlock] =
    React.useState<CodeBlockInfo | null>(null);

  // Update active code block when selection changes
  const updateActiveCodeBlock = React.useCallback(() => {
    if (!editor.isActive("codeBlock")) {
      setActiveCodeBlock(null);
      return;
    }

    const { state } = editor;
    const { from } = state.selection;

    // Find the code block node
    let codeBlockInfo: CodeBlockInfo | null = null;
    state.doc.nodesBetween(from, from, (node, pos) => {
      if (node.type.name === "codeBlock") {
        const dom = editor.view.nodeDOM(pos) as HTMLElement | null;
        if (dom) {
          codeBlockInfo = {
            pos,
            language: node.attrs.language || "",
            rect: dom.getBoundingClientRect(),
          };
        }
        return false;
      }
    });

    setActiveCodeBlock(codeBlockInfo);
  }, [editor]);

  React.useEffect(() => {
    updateActiveCodeBlock();

    editor.on("selectionUpdate", updateActiveCodeBlock);
    editor.on("update", updateActiveCodeBlock);

    // Update position on scroll
    window.addEventListener("scroll", updateActiveCodeBlock, true);

    return () => {
      editor.off("selectionUpdate", updateActiveCodeBlock);
      editor.off("update", updateActiveCodeBlock);
      window.removeEventListener("scroll", updateActiveCodeBlock, true);
    };
  }, [editor, updateActiveCodeBlock]);

  const currentLanguageLabel = React.useMemo(() => {
    if (!activeCodeBlock) return "Plain text";
    return (
      LANGUAGES.find((lang) => lang.value === activeCodeBlock.language)
        ?.label ||
      activeCodeBlock.language ||
      "Plain text"
    );
  }, [activeCodeBlock]);

  const handleLanguageChange = React.useCallback(
    (language: string) => {
      if (!activeCodeBlock) return;

      const { state } = editor;
      const node = state.doc.nodeAt(activeCodeBlock.pos);
      if (node && node.type.name === "codeBlock") {
        editor
          .chain()
          .focus()
          .command(({ tr }) => {
            tr.setNodeMarkup(activeCodeBlock.pos, undefined, {
              ...node.attrs,
              language,
            });
            return true;
          })
          .run();
      }
      setOpen(false);
    },
    [editor, activeCodeBlock],
  );

  if (!activeCodeBlock) {
    return null;
  }

  return createPortal(
    <div
      className="pointer-events-auto fixed z-50"
      style={{
        top: activeCodeBlock.rect.top + 8,
        left: activeCodeBlock.rect.right - 8,
        transform: "translateX(-100%)",
      }}
    >
      <Popover
        open={open}
        onOpenChange={setOpen}
      >
        <PopoverTrigger asChild>
          <Button
            variant="secondary"
            size="sm"
            role="combobox"
            type="button"
            aria-expanded={open}
            className="h-6 justify-between gap-1 px-2 text-xs shadow-sm"
          >
            {currentLanguageLabel}
            <ChevronDownIcon className="size-3 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[200px] p-0"
          align="end"
        >
          <Command>
            <CommandInput
              placeholder="Search language..."
              className="h-9"
            />
            <CommandList>
              <CommandEmpty>No language found.</CommandEmpty>
              <CommandGroup>
                {LANGUAGES.map((language) => (
                  <CommandItem
                    key={language.value}
                    value={language.label}
                    onSelect={() => handleLanguageChange(language.value)}
                  >
                    {language.label}
                    <CheckIcon
                      className={cn(
                        "ml-auto size-4",
                        activeCodeBlock.language === language.value
                          ? "opacity-100"
                          : "opacity-0",
                      )}
                    />
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>,
    document.body,
  );
};
