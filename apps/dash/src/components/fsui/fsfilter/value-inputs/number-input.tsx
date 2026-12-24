import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface NumberInputProps {
  value?: number | string;
  onChange?: (value: number | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  label?: string;
  min?: number;
  max?: number;
  step?: number;
  allowFloat?: boolean;
}

export function NumberInput({
  value,
  onChange,
  placeholder = "Enter number...",
  disabled = false,
  className,
  label = "Value",
  min,
  max,
  step = 1,
  allowFloat = true,
}: NumberInputProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;

    if (inputValue === "" || inputValue === "-") {
      onChange?.(undefined);
      return;
    }

    const parsed = allowFloat
      ? Number.parseFloat(inputValue)
      : Number.parseInt(inputValue, 10);

    if (!Number.isNaN(parsed)) {
      onChange?.(parsed);
    }
  };

  return (
    <Input
      type="number"
      aria-label={label}
      value={value ?? ""}
      onChange={handleChange}
      placeholder={placeholder}
      disabled={disabled}
      className={cn("h-8", className)}
      min={min}
      max={max}
      step={step}
    />
  );
}

export interface NumberRangeInputProps {
  value?: [number | undefined, number | undefined];
  onChange?: (value: [number | undefined, number | undefined]) => void;
  placeholder?: [string, string];
  disabled?: boolean;
  className?: string;
  allowFloat?: boolean;
}

export function NumberRangeInput({
  value,
  onChange,
  placeholder = ["From", "To"],
  disabled = false,
  className,
  allowFloat = true,
}: NumberRangeInputProps) {
  const [from, to] = value ?? [undefined, undefined];

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <NumberInput
        value={from}
        onChange={(v) => onChange?.([v, to])}
        placeholder={placeholder[0]}
        label={placeholder[0]}
        disabled={disabled}
        allowFloat={allowFloat}
        className="flex-1"
      />
      <span className="text-muted-foreground text-sm">to</span>
      <NumberInput
        value={to}
        onChange={(v) => onChange?.([from, v])}
        placeholder={placeholder[1]}
        label={placeholder[1]}
        disabled={disabled}
        allowFloat={allowFloat}
        className="flex-1"
      />
    </div>
  );
}
