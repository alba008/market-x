// MAKUTANONI_SESSION_LIFECYCLE_V1
import "@fontsource-variable/inter";
import React from "react";
import ReactDOM from "react-dom/client";
import { CssBaseline, ThemeProvider } from "@mui/material";
import { Provider as UrqlProvider } from "urql";
import { BrowserRouter } from "react-router-dom";

import { kiraTheme } from "./theme";
import { createUrqlClient } from "./lib/urqlClient";
import {
  getSessionIdentity,
  subscribeToSession,
} from "./auth/tokens";
import { AuthProvider } from "./contexts/AuthContext";
import App from "./App";
import SessionLifecycle from "./components/SessionLifecycle";
import ScrollToTop from "./components/ScrollToTop";
import ReactGA from "react-ga4";
import RouteTracker from "./analytics/RouteTracker";

// MAKUTANONI_SESSION_AWARE_PROVIDER_V1

function SessionGraphQLProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const sessionIdentity = React.useSyncExternalStore(
    subscribeToSession,
    getSessionIdentity
  );

  const client = React.useMemo(
    () => createUrqlClient(sessionIdentity),
    [sessionIdentity]
  );

  return (
    <UrqlProvider key={sessionIdentity} value={client}>
      {children}
    </UrqlProvider>
  );
}

ReactGA.initialize("G-HXRKEMJ60G");

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <SessionGraphQLProvider>
      <ThemeProvider theme={kiraTheme}>
        <CssBaseline />
        <BrowserRouter>
          <ScrollToTop />
          <RouteTracker />
          <AuthProvider>
            <SessionLifecycle>
              <App />
            </SessionLifecycle>
          </AuthProvider>
        </BrowserRouter>
      </ThemeProvider>
    </SessionGraphQLProvider>
  </React.StrictMode>
);
