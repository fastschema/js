import { toDownloadURL } from "fastschema";
import { useFastSchema } from "fastschema/react";
import { Download, ExternalLink, Link2 } from "lucide-react";
import { toast } from "sonner";

import { useCopyToClipboard } from "@/components/fsui/fscommon/use-copy-to-clipboard";
import { Button } from "@/components/ui/button";

import type { FsFile, PKType } from "fastschema";

/**
 * Opens, saves and copies the link to a private file. Every action asks for a
 * new link, because the one in the list can have expired.
 */
export function PrivateFileLinks({ file }: { file: FsFile }) {
  const { fastschema } = useFastSchema();
  const { copyToClipboard } = useCopyToClipboard({
    onCopy: () =>
      toast.success("The link is copied. It works for a short time"),
  });

  const withLink = async (
    action: (url: string) => void,
    cancel?: () => void,
  ) => {
    try {
      action(await fastschema.file().getURL(file.id as PKType));
    } catch (error) {
      cancel?.();
      toast.error(`The file could not be opened: ${(error as Error).message}`);
    }
  };

  const open = () => {
    // A browser blocks a tab that is opened after the request.
    const tab = window.open("", "_blank");
    if (!tab) {
      toast.error("The browser blocked the new tab");
      return;
    }
    tab.opener = null;
    void withLink(
      (url) => tab.location.replace(url),
      () => tab.close(),
    );
  };

  const buttonProps = {
    type: "button",
    size: "sm",
    variant: "ghost",
    className: "h-7",
  } as const;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between">
        <span className="text-muted-foreground">Private file</span>
        <span className="flex items-center gap-1">
          <Button
            {...buttonProps}
            onClick={open}
          >
            <ExternalLink />
            Open
          </Button>
          <Button
            {...buttonProps}
            onClick={() =>
              void withLink((url) => window.location.assign(toDownloadURL(url)))
            }
          >
            <Download />
            Download
          </Button>
          <Button
            {...buttonProps}
            onClick={() => void withLink(copyToClipboard)}
          >
            <Link2 />
            Copy link
          </Button>
        </span>
      </div>
      <p className="text-muted-foreground text-xs">
        Everybody who has a copied link can open the file until the link
        expires.
      </p>
    </div>
  );
}
