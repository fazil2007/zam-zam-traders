import { useEffect } from "react";

// Cancel pending reads when navigating away, including Strict Mode remounts.
export function useInitialLoad(load) {
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);
}
