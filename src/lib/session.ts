"use client";

import { useMemo, useSyncExternalStore } from "react";

export type LocalUser = { id: string; name: string; email: string };

const KEY = "chesshark.user";

function parse(raw: string | null): LocalUser | null {
  try {
    return JSON.parse(raw ?? "null") as LocalUser | null;
  } catch {
    return null;
  }
}

export function readUser(): LocalUser | null {
  if (typeof window === "undefined") return null;
  return parse(localStorage.getItem(KEY));
}

const noSubscribe = () => () => {};

/** The signed-in account, or undefined while rendering on the server. */
export function useLocalUser(): LocalUser | null | undefined {
  const raw = useSyncExternalStore<string | null | undefined>(
    noSubscribe,
    () => localStorage.getItem(KEY),
    () => undefined,
  );
  return useMemo(() => (raw === undefined ? undefined : parse(raw)), [raw]);
}

export function writeUser(u: LocalUser) {
  localStorage.setItem(KEY, JSON.stringify({ id: u.id, name: u.name, email: u.email }));
}

export function clearUser() {
  localStorage.removeItem(KEY);
}
