import type { ReactNode } from "react";

interface MessagePageProps {
  title: string;
  text: string;
  detail?: string;
  actions?: ReactNode;
  /** "h1" for a page without the layout, which has a heading of its own. */
  heading?: "h1" | "h2";
}

/** Tells why there is no page to show, and offers a way on. */
export const MessagePage = ({
  title,
  text,
  detail,
  actions,
  heading: Heading = "h2",
}: MessagePageProps) => (
  <div
    role="alert"
    className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-6 text-center"
  >
    <Heading className="text-xl font-semibold">{title}</Heading>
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
