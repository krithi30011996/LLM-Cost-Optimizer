"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

interface UseLocalStorageResult<T> {
  value: T;
  setValue: (updater: T | ((prev: T) => T)) => void;
  resetValue: () => void;
  isHydrated: boolean;
}

const emptySubscribe = () => () => {};

/**
 * SSR-safe localStorage hook using useSyncExternalStore for hydration detection
 * and runtime validation so stale or malformed payloads fall back cleanly.
 */
export function useLocalStorage<T>(
  key: string,
  defaultValue: T,
  validate?: (raw: unknown) => raw is T
): UseLocalStorageResult<T> {
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const handleStorage = (event: StorageEvent) => {
        if (event.key === null || event.key === key) {
          onStoreChange();
        }
      };
      const customEventName = `tokenwise-storage:${key}`;
      window.addEventListener("storage", handleStorage);
      window.addEventListener(customEventName, onStoreChange);
      return () => {
        window.removeEventListener("storage", handleStorage);
        window.removeEventListener(customEventName, onStoreChange);
      };
    },
    [key]
  );

  // Cache raw string -> parsed value so getSnapshot returns a stable reference
  // when the underlying localStorage string has not changed.
  const rawSnapshot = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    () => null
  );

  const value = useMemo(() => {
    if (rawSnapshot === null) {
      return defaultValue;
    }
    try {
      const parsed: unknown = JSON.parse(rawSnapshot);
      if (!validate || validate(parsed)) {
        return parsed as T;
      }
    } catch {
      // Ignore malformed stored JSON and fall back to defaultValue
    }
    return defaultValue;
  }, [rawSnapshot, defaultValue, validate]);

  const setValue = useCallback(
    (updater: T | ((prev: T) => T)) => {
      let current = defaultValue;
      try {
        const raw = window.localStorage.getItem(key);
        if (raw !== null) {
          const parsed: unknown = JSON.parse(raw);
          if (!validate || validate(parsed)) {
            current = parsed as T;
          }
        }
      } catch {
        current = defaultValue;
      }

      const next =
        typeof updater === "function"
          ? (updater as (prev: T) => T)(current)
          : updater;

      try {
        window.localStorage.setItem(key, JSON.stringify(next));
        window.dispatchEvent(new Event(`tokenwise-storage:${key}`));
      } catch {
        // Ignore quota or private-mode errors
      }
    },
    [defaultValue, key, validate]
  );

  const resetValue = useCallback(() => {
    try {
      window.localStorage.removeItem(key);
      window.dispatchEvent(new Event(`tokenwise-storage:${key}`));
    } catch {
      // Ignore storage errors
    }
  }, [key]);

  return { value, setValue, resetValue, isHydrated };
}
