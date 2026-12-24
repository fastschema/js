import "./styles.css";

import { createRouter, RouterProvider } from "@tanstack/react-router";
import { FastSchema } from "fastschema";
import { ThemeProvider } from "next-themes";
import { StrictMode } from "react";
import ReactDOM from "react-dom/client";

import { initializeFieldRenderers } from "@/components/fsui/fspage-content-form/fields-v2";
import { RouteError, RouteNotFound } from "@/components/route-messages";
import {
  notifySessionExpired,
  SessionExpiredDialog,
} from "@/components/session-expired-dialog";

import { appBaseUrl } from "./lib/api-base-url";
import { DASH_BASE_PATH } from "./lib/dash-path";
import reportWebVitals from "./lib/report-web-vitals";
import { routeTree } from "./routes/_routes";

const fastschema = new FastSchema(appBaseUrl, {
  authUseXAuthTokenHeader: true,
  onAuthExpired: notifySessionExpired,
});

initializeFieldRenderers();

export const router = createRouter({
  basepath: DASH_BASE_PATH,
  routeTree,
  context: {
    fastschema,
  },
  defaultPreload: "intent",
  defaultErrorComponent: RouteError,
  defaultNotFoundComponent: RouteNotFound,
  scrollRestoration: true,
  defaultStructuralSharing: true,
  defaultPreloadStaleTime: 0,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

const rootElement = document.getElementById("app");
if (rootElement && !rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <StrictMode>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        <RouterProvider
          router={router}
          context={{ fastschema }}
        />
        <SessionExpiredDialog />
      </ThemeProvider>
    </StrictMode>,
  );
}

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
