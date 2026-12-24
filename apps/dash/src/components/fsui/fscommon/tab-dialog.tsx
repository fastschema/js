
import { useEffect, useState, type ComponentType } from "react";

import { cn } from "@/lib/utils";

import { FsDialog, type FsDialogProps } from "./dialog";

export type TabDialogItem = {
  name: string;
  icon?: ComponentType<{ className?: string }>;
  Component: ComponentType;
};

export interface TabDialogProps extends FsDialogProps {
  tabs: TabDialogItem[];
  /** Opens this tab. Pass a new object to open the same tab again. */
  requestedTab?: { name: string };
}

export const TabDialog = ({
  title,
  description,
  tabs,
  trigger,
  children,
  open: defaultOpen,
  onOpenChange,
  actions,
  requestedTab,
}: TabDialogProps) => {
  const [open, setOpen] = useState<boolean>(!!defaultOpen);
  const [activeTab, setActiveTab] = useState(tabs?.[0]?.name);
  const ActiveComponent =
    tabs.find((item) => item.name === activeTab)?.Component ?? (() => <div />);

  // Sync internal state with controlled open prop
  useEffect(() => {
    setOpen(!!defaultOpen);
  }, [defaultOpen]);

  useEffect(() => {
    if (requestedTab) setActiveTab(requestedTab.name);
  }, [requestedTab]);

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    onOpenChange?.(newOpen);
  };

  return (
    <FsDialog
      trigger={trigger}
      title={title}
      description={description}
      open={open}
      onOpenChange={handleOpenChange}
      actions={actions}
    >
      <div className="flex min-h-0 flex-1">
        <aside className="bg-sidebar hidden w-48 shrink-0 flex-col overflow-y-auto border-r md:flex">
          <nav className="flex flex-col gap-1 p-1">
            {tabs.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.name}
                  onClick={() => setActiveTab(item.name)}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    activeTab === item.name
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "hover:bg-sidebar-accent/50 text-sidebar-foreground",
                  )}
                  type="button"
                >
                  {Icon && <Icon className="h-4 w-4" />}
                  <span>{item.name}</span>
                </button>
              );
            })}
          </nav>
        </aside>
        <main className="flex min-h-0 flex-1 flex-col">
          <div className="flex flex-1 flex-col overflow-y-auto p-4">
            <ActiveComponent />
          </div>
          {children}
        </main>
      </div>
    </FsDialog>
  );
};
