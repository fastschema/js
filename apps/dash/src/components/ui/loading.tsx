import { cn } from "@/components/ui/utils";

export const Loading = ({
  size = "medium",
  opacity = 100,
  text = "Loading...",
}: {
  size?: "small" | "medium" | "large";
  opacity?: number;
  text?: string;
}) => {
  const sizeClasses = {
    small: "h-6 w-6 border-2",
    medium: "h-12 w-12",
    large: "h-16 w-16",
  };
  return (
    <div
      className={cn(
        "bg-background absolute inset-0 z-50 flex items-center justify-center",
        `opacity-${opacity}`,
      )}
    >
      <div
        className={cn(
          "flex animate-pulse flex-col items-center space-y-4",
          size === "small" && "space-y-2",
        )}
      >
        <div
          className={cn(
            "border-primary relative h-12 w-12 animate-spin rounded-full border-4 border-t-transparent",
            sizeClasses[size],
          )}
        />
        <p className={cn("text-primary", size === "small" && "text-sm")}>
          {text}
        </p>
      </div>
    </div>
  );
};
