import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";

// MAKUTANONI_ROUTE_SCROLL_V1

export default function ScrollToTop() {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant",
    });
  }, [pathname]);

  return null;
}
