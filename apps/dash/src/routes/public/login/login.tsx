import { createLazyRoute, getRouteApi } from "@tanstack/react-router";
import { toast } from "sonner";

import { NoDashboardAccessError } from "@/components/fsui/fspage-login/load-dashboard";
import { LoginPage as FsLoginPage } from "@/components/fsui/fspage-login/login";
import { DASH_BASE_PATH, safeRedirect } from "@/lib/dash-path";

export const LoginPage = () => {
  const loginLazyRoute = getRouteApi("/login");
  const search = loginLazyRoute.useSearch();
  const navigate = loginLazyRoute.useNavigate();

  return (
    <FsLoginPage
      cli={search.cli}
      onLoginSuccess={() => {
        toast.success("Login successful");
        navigate({ href: safeRedirect(search.redirect) });
      }}
      onLoginError={(error) => {
        if (error instanceof NoDashboardAccessError) {
          // Starting again shows the page that explains it.
          window.location.assign(`${DASH_BASE_PATH}/`);
          return;
        }
        if (error.message.includes("cli carrier")) {
          toast.error(
            "This login link has expired. Start the login in your terminal again.",
          );
          return;
        }
        toast.error(
          error.message.includes("invalid")
            ? "Invalid login details"
            : error.message || "Login failed",
        );
      }}
    />
  );
};

export const loginLazyRoute = createLazyRoute("/login")({
  component: LoginPage,
});
