import Link from "next/link";
import { Fingerprint } from "lucide-react";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { passwordSignInEnabled, publicDemoEnabled, signIn } from "@/lib/auth";
import { enterDemo } from "../demo-action";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next } = await searchParams;
  const destination = next?.match(/^\/passports\/[a-f0-9-]{36}$/) ? next : "/dashboard";
  const guestOnly = publicDemoEnabled && !passwordSignInEnabled;
  return <main className="login"><section className="panel">
    <Link href="/" className="brand"><Fingerprint aria-hidden="true"/> <span>AssetPassport</span></Link>
    <p className="eyebrow">NORTH GARE SMR · DEMONSTRATION DATA</p>
    <h1>{guestOnly ? "Explore the North Gare demo" : "Sign in to the workspace"}</h1>
    <p>Every asset. Every origin. Every event.</p>
    {error && <p role="alert">{error === "demo" ? "The demo is currently unavailable." : "Sign-in failed. Check your credentials and try again."}</p>}
    {publicDemoEnabled && <form action={enterDemo.bind(null, destination)}>
      <button className="primary">Try the demo</button>
    </form>}
    {!guestOnly && <form className="stack" action={async form => {
      "use server";
      try {
        await signIn("credentials", { email: form.get("email"), password: form.get("password"), redirectTo: destination });
      } catch (cause) {
        if (!(cause instanceof AuthError)) throw cause;
        redirect("/login?error=credentials&next=" + encodeURIComponent(destination));
      }
    }}>
      <label>Email<input name="email" type="email" autoComplete="username" required /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
      <button className="primary">Sign in</button>
    </form>}
    <small>Administrative evidence management for fictional assets.</small>
  </section></main>;
}
