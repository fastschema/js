import { ArrowRight, CheckCircle2, Circle, X } from "lucide-react";
import { useState } from "react";

import { getGlobalNavigateFunction } from "@/components/fsui/fscommon";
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
  // Where the step takes the user when clicked (incomplete steps only).
  url: string;
}

const buildSteps = (stats: DashboardStats): ChecklistStep[] => {
  // Defensive: older/mismatched APIs may omit contentCounts entirely.
  const contentCounts = stats.contentCounts ?? [];
  const firstSchema = contentCounts[0]?.schema;

  return [
    {
      label: "Create your first content schema",
      done: contentCounts.length > 0,
      url: "/schemas/new",
    },
    {
      label: "Add your first content record",
      done: stats.totalContent > 0,
      url: firstSchema ? `/content/${firstSchema}/create` : "/schemas/new",
    },
    {
      label: "Invite a teammate",
      done: stats.totalUsers > 1,
      url: "/users/create",
    },
  ];
};

export const DashboardGettingStarted = ({
  stats,
}: DashboardGettingStartedProps) => {
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem(DISMISS_KEY) === "1",
  );
  const navigate = getGlobalNavigateFunction();

  if (!stats || dismissed) return null;

  const steps = buildSteps(stats);
  // Once everything is done there is nothing left to guide; hide it.
  if (steps.every((step) => step.done)) return null;

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  };

  return (
    <Card className="gap-3 py-4">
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
      <CardContent className="grid gap-1">
        {steps.map((step) =>
          step.done ? (
            <div
              key={step.label}
              className="text-muted-foreground flex items-center gap-2 px-2 py-1.5 text-sm"
            >
              <CheckCircle2 className="size-4 shrink-0 text-green-600" />
              <span className="line-through">{step.label}</span>
            </div>
          ) : (
            // Incomplete steps are actionable: clicking navigates to the task.
            <button
              key={step.label}
              type="button"
              onClick={() => navigate(step.url)}
              className="hover:bg-muted flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm"
            >
              <Circle className="text-muted-foreground size-4 shrink-0" />
              <span>{step.label}</span>
              <ArrowRight className="text-muted-foreground ml-auto size-4" />
            </button>
          ),
        )}
      </CardContent>
    </Card>
  );
};
