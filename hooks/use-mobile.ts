import * as React from "react"

const MOBILE_BREAKPOINT = 768

// useSyncExternalStore (not useState+useEffect) — the React-recommended way to subscribe
// to external, mutable state like window size: no effect-triggered setState, no extra
// render-after-mount, and getServerSnapshot makes it SSR-safe without a hydration mismatch.
function subscribe(callback: () => void) {
  const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
  mql.addEventListener("change", callback)
  return () => mql.removeEventListener("change", callback)
}

function getSnapshot() {
  return window.innerWidth < MOBILE_BREAKPOINT
}

function getServerSnapshot() {
  return false
}

export function useIsMobile() {
  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
