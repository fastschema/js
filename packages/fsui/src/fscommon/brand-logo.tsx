import { cn } from "@/lib/utils";

import { FastSchemaLogoIcon } from "./icons";
import { sanitizeSvg } from "./sanitize-svg";

// Renders a deployment's brand logo from a single string. The string may be:
//   - a URL or data-URI  -> <img src>
//   - an inline SVG       -> sanitized, then inlined
//   - empty               -> built-in FastSchema logo
export const BrandLogo = ({
  logo,
  className,
}: {
  logo?: string;
  className?: string;
}) => {
  const value = logo?.trim();

  if (!value) {
    return <FastSchemaLogoIcon className={className} />;
  }

  if (/^(data:|https?:\/\/|\/)/i.test(value)) {
    return (
      <img
        src={value}
        alt="Logo"
        className={className}
      />
    );
  }

  if (value.startsWith("<svg")) {
    const clean = sanitizeSvg(value);
    if (!clean) {
      return <FastSchemaLogoIcon className={className} />;
    }
    return (
      <span
        // An SVG with only a viewBox takes its size from the box around it.
        className={cn("block size-full [&>svg]:size-full", className)}
        // Inline SVG sanitized above (script/on*/external refs stripped).
        dangerouslySetInnerHTML={{ __html: clean }}
      />
    );
  }

  return <FastSchemaLogoIcon className={className} />;
};
