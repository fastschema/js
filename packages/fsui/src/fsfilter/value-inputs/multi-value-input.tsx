import { X } from "lucide-react";
import { useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import type { KeyboardEvent } from "react";

export interface MultiValueInputProps {
  value?: (string | number)[];
  onChange?: (value: (string | number)[]) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  type?: "text" | "number";
}

export function MultiValueInput({
  value = [],
  onChange,
  placeholder = "Type and press Enter...",
  disabled = false,
  className,
  type = "text",
}: MultiValueInputProps) {
  const [inputValue, setInputValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && inputValue.trim()) {
      e.preventDefault();
      const newValue =
        type === "number" ? Number.parseFloat(inputValue) : inputValue.trim();

      if (type === "number" && Number.isNaN(newValue as number)) {
        return;
      }

      if (!value.includes(newValue)) {
        onChange?.([...value, newValue]);
      }
      setInputValue("");
    } else if (e.key === "Backspace" && !inputValue && value.length > 0) {
      onChange?.(value.slice(0, -1));
    }
  };

  const handleRemove = (index: number) => {
    const newValue = [...value];
    newValue.splice(index, 1);
    onChange?.(newValue);
  };

  return (
    <div
      className={cn(
        "border-input flex min-h-8 w-full flex-wrap items-center gap-1 rounded-md border bg-transparent px-2 py-1 text-sm shadow-xs",
        disabled && "cursor-not-allowed opacity-50",
        className,
      )}
      onClick={() => inputRef.current?.focus()}
    >
      {value.map((v, i) => (
        <Badge
          key={`${String(v)}-${String(i)}`}
          variant="secondary"
          className="gap-1 rounded-sm"
        >
          {v}
          {!disabled && (
            <button
              type="button"
              aria-label={`Remove ${v}`}
              className="cursor-pointer hover:opacity-75"
              onClick={(e) => {
                e.stopPropagation();
                handleRemove(i);
              }}
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </Badge>
      ))}
      <Input
        ref={inputRef}
        type={type}
        aria-label="Value"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={value.length === 0 ? placeholder : ""}
        disabled={disabled}
        className="h-6 min-w-[80px] flex-1 border-0 p-0 shadow-none focus-visible:ring-0"
      />
    </div>
  );
}
