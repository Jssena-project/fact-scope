import { useSyncExternalStore } from "react"

const QUERY = "(min-width: 640px)"

function subscribe(callback: () => void) {
  const mql = window.matchMedia(QUERY)
  mql.addEventListener("change", callback)
  return () => mql.removeEventListener("change", callback)
}

// true di layar lebar (laptop/PC), false di HP. Di server dianggap false supaya tidak mismatch saat hidrasi.
export default function useDesktop() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  )
}
