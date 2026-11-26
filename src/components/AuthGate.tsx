"use client";

import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";
import { authClient, signIn, signUp } from "@/lib/account";
import { clearUser, useLocalUser } from "@/lib/session";
import { startSync } from "@/lib/sync";
import { Button, Segmented } from "./ui";

export function AuthGate({ children }: { children: ReactNode }) {
  const user = useLocalUser();
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    authClient
      .getSession()
      .then(({ data, error }) => {
        if (data?.user.id === userId) return startSync();
        if (!error || error.status === 401) {
          clearUser();
          location.replace("/");
        }
      })
      .catch(() => startSync());
  }, [userId]);

  if (user === undefined) return null;
  if (!user) return <SignIn />;
  return <>{children}</>;
}

function SignIn() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === "in") await signIn(email.trim(), password);
      else await signUp(name.trim(), email.trim(), password);
      location.replace("/");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const field =
    "h-13 w-full rounded-xl bg-surface px-4 text-[17px] outline-none ring-1 ring-line placeholder:text-muted/60 focus:ring-2 focus:ring-coral";

  return (
    <main className="flex min-h-dvh items-center px-4">
      <form onSubmit={submit} className="mx-auto w-full max-w-sm">
        <span className="flex h-16 w-16 items-center justify-center rounded-[18px] bg-coral">
          <Image src="/shark.png" alt="" width={44} height={37} priority />
        </span>
        <h1 className="mt-6 text-[32px] font-bold leading-tight tracking-tight">Chesshark</h1>
        <div className="mt-6">
          <Segmented
            value={mode}
            onChange={(v) => {
              setMode(v);
              setError(null);
            }}
            options={[
              { value: "in", label: "Sign in" },
              { value: "up", label: "New account" },
            ]}
          />
        </div>
        <div className="mt-4 space-y-3">
          {mode === "up" && (
            <input
              aria-label="Name"
              placeholder="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              required
              className={field}
            />
          )}
          <input
            aria-label="Email"
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            autoCapitalize="none"
            required
            className={field}
          />
          <input
            aria-label="Password"
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "in" ? "current-password" : "new-password"}
            minLength={6}
            required
            className={field}
          />
        </div>
        {error && <p className="mt-3 text-[14px] text-bad">{error}</p>}
        <Button type="submit" variant="primary" size="lg" className="mt-4 w-full" disabled={busy}>
          {busy ? "One moment..." : mode === "in" ? "Sign in" : "Create account"}
        </Button>
      </form>
    </main>
  );
}
