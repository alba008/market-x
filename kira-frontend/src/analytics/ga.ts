import ReactGA from "react-ga4";

type EventParams = Record<string, any>;

export function trackEvent(eventName: string, params: EventParams = {}) {
  try {
    // GA4 recommended way via gtag wrapper
    ReactGA.gtag("event", eventName, params);
  } catch {
    // ignore (adblock/dev)
  }
}

export function trackPageview(path: string) {
  try {
    ReactGA.send({ hitType: "pageview", page: path });
  } catch {
    // ignore (adblock/dev)
  }
}
