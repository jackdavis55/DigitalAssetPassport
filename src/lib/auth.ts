import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { db } from "./db";
import { hashPassword, verifyPassword } from "./password";

export const passwordSignInEnabled = process.env.NODE_ENV !== "production" && process.env.DEMO_AUTH === "true";
const dummy = hashPassword("unavailable", "modulepass-signin");
const credentials = z.object({ email: z.email(), password: z.string().min(1).max(128) });
const attempts = new Map<string, { count: number; expires: number }>();

export const { handlers, auth, signIn, signOut } = NextAuth({
  pages: { signIn: "/login" },
  session: { strategy: "jwt", maxAge: 8 * 3600 },
  providers: [
    ...(passwordSignInEnabled ? [Credentials({
      credentials: { email: {}, password: {} },
      async authorize(input) {
        const parsed = credentials.safeParse(input);
        if (!parsed.success) return null;
        const email = parsed.data.email.toLowerCase();
        const now = Date.now();
        for (const [key, entry] of attempts) if (entry.expires <= now) attempts.delete(key);
        const entry = attempts.get(email) ?? { count: 0, expires: now + 60_000 };
        if (entry.count >= 8 || attempts.size >= 5000) return null;
        entry.count++;
        attempts.set(email, entry);
        const user = await db.user.findUnique({ where: { email } });
        if (!verifyPassword(parsed.data.password, user?.passwordHash ?? dummy) || !user?.passwordHash) return null;
        attempts.delete(email);
        return { id: user.id, email, name: user.name };
      },
    })] : []),
  ],
});
