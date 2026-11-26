"use client";

import { createAuthClient } from "better-auth/react";
import { clearUser, writeUser } from "./session";
import { pushNow } from "./sync";

export const authClient = createAuthClient();

export async function signIn(email: string, password: string) {
  const { data, error } = await authClient.signIn.email({ email, password });
  if (error || !data) throw new Error(error?.message ?? "Sign in failed.");
  writeUser(data.user);
}

export async function signUp(name: string, email: string, password: string) {
  const { data, error } = await authClient.signUp.email({ name, email, password });
  if (error || !data) throw new Error(error?.message ?? "Could not create the account.");
  writeUser(data.user);
}

export async function signOut() {
  await pushNow();
  await authClient.signOut().catch(() => {});
  clearUser();
  location.replace("/");
}

/** Binds a chess.com name to this account. Fails if another account owns it. */
export async function claimChessCom(username: string): Promise<void> {
  let res: Response;
  try {
    res = await fetch("/api/claim", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username }),
    });
  } catch {
    throw new Error("You need to be online to set your chess.com name.");
  }
  if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Could not save the name.");
}
