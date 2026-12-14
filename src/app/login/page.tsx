import Link from "next/link";
import { Fingerprint } from "lucide-react";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { passwordSignInEnabled, signIn } from "@/lib/auth";
import { publicDemoEnabled } from "@/lib/public-demo";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next } = await searchParams;
  const destination = next?.match(/^\/passports\/[a-f0-9-]{36}$/) ? next : "/dashboard";
  if (publicDemoEnabled && !passwordSignInEnabled) redirect(destination);
  return <main className="login"><section className="panel">
    <Link href="/" className="brand"><Fingerprint aria-hidden="true"/> <span>AssetPassport</span></Link>
    <p className="eyebrow">NORTH GARE SMR · DEMONSTRATION DATA</p>
    <h1>Sign in to the workspace</h1>
    <p>Every asset. Every origin. Every event.</p>
    {error && <p role="alert">Sign-in failed. Check your credentials and try again.</p>}
    {publicDemoEnabled && <Link className="button" href={destination}>Try the demo</Link>}
    <form className="stack" action={async form => {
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
    </form>
    <small>Administrative evidence management for fictional assets.</small>
  </section></main>;
}
