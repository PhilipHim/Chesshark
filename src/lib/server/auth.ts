import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { getPool } from "./pool";

export const auth = betterAuth({
  database: getPool(),
  emailAndPassword: { enabled: true, minPasswordLength: 6, autoSignIn: true },
  session: {
    expiresIn: 60 * 60 * 24 * 90,
    updateAge: 60 * 60 * 24,
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  trustedOrigins: ["https://chesshark.vercel.app", "https://chesser-nine.vercel.app", "http://localhost:3100"],
  plugins: [nextCookies()],
});

export async function requireUserId(): Promise<string | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user.id ?? null;
}
