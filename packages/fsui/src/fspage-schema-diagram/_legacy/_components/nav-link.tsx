import { forwardRef } from "react";

interface NavLinkCompatProps {
  to: string;
  children: React.ReactNode;
}

const NavLink = forwardRef<HTMLAnchorElement, NavLinkCompatProps>(
  ({ to, children, ...props }, ref) => {
    return (
      <a
        ref={ref}
        href={to}
        {...props}
      >
        {children}
      </a>
    );
  },
);

NavLink.displayName = "NavLink";

export { NavLink };
