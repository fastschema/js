import { UserMinus } from "lucide-react";
import { useState } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/fsui/fscommon";
import { Button } from "@/components/ui/button";

import type { User } from "fastschema";

export interface UserItemProps {
  user: User;
  onRemove?: (userId: number | string) => void;
}

const getInitials = (user: User): string => {
  const firstName = user.first_name || "";
  const lastName = user.last_name || "";
  const username = user.username || user.email || "";

  if (firstName || lastName) {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  }
  return username.substring(0, 2).toUpperCase();
};

const getDisplayName = (user: User): string => {
  if (user.first_name || user.last_name) {
    return `${user.first_name || ""} ${user.last_name || ""}`.trim();
  }
  return user.username || user.email;
};

// Color palette for avatar backgrounds
const avatarColors = [
  "bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400",
  "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400",
  "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400",
  "bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400",
  "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400",
  "bg-cyan-100 text-cyan-600 dark:bg-cyan-900/30 dark:text-cyan-400",
];

const getAvatarColor = (userId: number | string): string => {
  const id =
    typeof userId === "string" ? Number.parseInt(userId, 10) || 0 : userId;
  return avatarColors[id % avatarColors.length];
};

export const UserItem = ({ user, onRemove }: UserItemProps) => {
  const [confirming, setConfirming] = useState(false);
  const displayName = getDisplayName(user);
  const initials = getInitials(user);
  const avatarColor = getAvatarColor(user.id);

  return (
    <div className="hover:bg-muted/30 flex items-center justify-between gap-3 p-4 transition-colors">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar className="size-9">
          {user.provider_profile_image && (
            <AvatarImage
              src={user.provider_profile_image}
              alt={displayName}
            />
          )}
          <AvatarFallback className={avatarColor}>{initials}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate text-sm leading-tight font-medium">
            {displayName}
          </p>
          <p className="text-muted-foreground mt-1 truncate text-xs">
            {user.email}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {user.active !== false && (
          <Badge
            variant="secondary"
            className="hidden sm:inline-flex"
          >
            Active
          </Badge>
        )}
        {onRemove && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground hover:text-destructive"
            title="Remove from this role"
            aria-label={`Remove ${displayName} from this role`}
            onClick={() => setConfirming(true)}
          >
            <UserMinus className="size-4" />
          </Button>
        )}
        <ConfirmDialog
          open={confirming}
          onOpenChange={setConfirming}
          title={`Remove ${displayName} from this role?`}
          description="The user loses the permissions of this role at once."
          confirmLabel="Remove"
          onConfirm={() => onRemove?.(user.id)}
        />
      </div>
    </div>
  );
};
