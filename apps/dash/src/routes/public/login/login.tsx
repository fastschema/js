import { createLazyRoute, getRouteApi } from "@tanstack/react-router";
import { toast } from "sonner";

import { LoginPage as FsLoginPage } from "@/components/fsui/fspage-login/login";

export const LoginPage = () => {
  const loginLazyRoute = getRouteApi("/login");
  const search = loginLazyRoute.useSearch();
  const navigate = loginLazyRoute.useNavigate();

  return (
    <FsLoginPage
      cli={search.cli}
      apiBaseUrl={import.meta.env.VITE_BASE_API_URL}
      onRendered={({ authUser }) => {
        if (!authUser) {
          toast.info("Please login to continue");
        }
      }}
      onLoginSuccess={() => {
        toast.success("Login successful");
        navigate({ to: search.redirect || "/" });
      }}
      onLoginError={(error) => {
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
