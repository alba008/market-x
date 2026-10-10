import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { trackPageview } from "./ga";

export default function RouteTracker() {
  const loc = useLocation();

  useEffect(() => {
    trackPageview(loc.pathname + loc.search);
  }, [loc.pathname, loc.search]);

  return null;
}
