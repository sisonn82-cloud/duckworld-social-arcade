import { useSyncExternalStore } from "react";

import { isDuckClient } from "@/lib/client-gate";

const subscribe = () => () => {};

/** True inside the Duck Player desktop client. */
export function useIsDuckClient(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => isDuckClient(navigator.userAgent),
    () => false,
  );
}
