"use client";
import { useSyncExternalStore } from "react";

const noop = () => () => {};
/** false during SSR and hydration, true afterwards: for client-only state such as the persisted bag. */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}
