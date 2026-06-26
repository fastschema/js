import { CheckCircle2, Circle, X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import type { DashboardStats } from "./use-dashboard-stats";

const DISMISS_KEY = "dash:getting-started:dismissed";

interface DashboardGettingStartedProps {
  stats: DashboardStats | null;
}

interface ChecklistStep {
  label: string;
  done: boolean;
}

const buildSteps = (stats: DashboardStats): ChecklistStep[] => [
  { label: "Create your first content schema", done: stats.contentCounts.length > 0 },
  { label: "Add your first content record", done: stats.totalContent > 0 },
  { label: "Invite a teammate", done: stats.totalUsers > 1 },
];

export const DashboardGettingStarted = ({
  stats,
}: DashboardGettingStartedProps) => {
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem(DISMISS_KEY) === "1",
  );

  if (!stats || dismissed) return null;

  const steps = buildSteps(stats);
  // Once everything is done there is nothing left to guide; hide it.
  if (steps.every((step) => step.done)) return null;

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-medium">Getting started</CardTitle>
        <Button
          size="icon"
          variant="ghost"
          className="h-7 w-7"
          onClick={dismiss}
          aria-label="Dismiss getting started"
        >
          <X className="size-4" />
        </Button>
      </CardHeader>
      <CardContent className="grid gap-2">
        {steps.map((step) => (
          <div
            key={step.label}
            className="flex items-center gap-2 text-sm"
          >
            {step.done ? (
              <CheckCircle2 className="size-4 text-green-600" />
            ) : (
              <Circle className="text-muted-foreground size-4" />
            )}
            <span className={step.done ? "text-muted-foreground line-through" : ""}>
              {step.label}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};
