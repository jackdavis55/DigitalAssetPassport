"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { auth, publicDemoEnabled, signIn } from "@/lib/auth";

export async function enterDemo(next: string) {
  const destination = /^\/passports\/[a-f0-9-]{36}$/.test(next) ? next : "/dashboard";
  if (!publicDemoEnabled) redirect("/login");
  if ((await auth())?.user) redirect(destination);
  try {
    await signIn("demo-guest", { redirectTo: destination });
  } catch (error) {
    if (!(error instanceof AuthError)) throw error;
    redirect("/login?error=demo&next=" + encodeURIComponent(destination));
  }
}
