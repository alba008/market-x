import { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { getAccess } from "../auth/tokens";

type ManagementAccess = {
  isManagement: boolean;
  loading: boolean;
};

function apiOrigin(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;

  return (configured || "http://127.0.0.1:8000")
    .replace(/\/api\/?$/, "")
    .replace(/\/$/, "");
}

export function useManagementAccess(): ManagementAccess {
  const { isAuthed, user } = useAuth();
  const [isManagement, setIsManagement] = useState(false);
  const [loading, setLoading] = useState(isAuthed);

  useEffect(() => {
    const controller = new AbortController();
    const token = getAccess();

    setIsManagement(false);

    if (!isAuthed || !token) {
      setLoading(false);
      return () => controller.abort();
    }

    setLoading(true);

    fetch(`${apiOrigin()}/api/opportunities/management/me/`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      cache: "no-store",
      credentials: "omit",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Management check failed: ${response.status}`);
        }

        const data: { is_management: boolean } = await response.json();

        if (!controller.signal.aborted) {
          setIsManagement(data.is_management === true);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setIsManagement(false);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [isAuthed, user?.id]);

  return { isManagement, loading };
}
