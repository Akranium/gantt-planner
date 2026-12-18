import { useSyncExternalStore } from "react"
import { parseRoute, type Route } from "../utils/route"

// Re-render whenever the "#" part of the address changes: by a link, the
// back button, or typing the address
function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange)
  return () => window.removeEventListener("hashchange", onChange)
}

export function useHashRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  return parseRoute(hash)
}
