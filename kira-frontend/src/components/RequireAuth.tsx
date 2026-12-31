// MAKUTANONI_REQUIRE_AUTH_V1

import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function RequireAuth({
  children,
}: {
  children: ReactNode;
}) {
  const { isAuthed } = useAuth();
  const location = useLocation();

  if (!isAuthed) {
    const next =
      location.pathname +
      location.search +
      location.hash;

    return (
      <Navigate
        to={"/login?next=" + encodeURIComponent(next)}
        replace
      />
    );
  }

  return <>{children}</>;
}
