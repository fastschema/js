import type { ReactNode } from "react";

interface MessagePageProps {
  title: string;
  text: string;
  detail?: string;
  actions?: ReactNode;
}

/** Tells why there is no page to show, and offers a way on. */
export const MessagePage = ({
  title,
  text,
  detail,
  actions,
}: MessagePageProps) => (
  <div
    role="alert"
    className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-6 text-center"
  >
    <h2 className="text-xl font-semibold">{title}</h2>
    <p className="text-muted-foreground max-w-md text-sm">{text}</p>
    {detail && (
      <p className="bg-muted max-w-full rounded-md px-3 py-2 text-sm break-words">
        {detail}
      </p>
    )}
    {actions && (
      <div className="flex flex-wrap justify-center gap-2">{actions}</div>
    )}
  </div>
);
