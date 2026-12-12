import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="auth-shell">
      <div className="auth-center" style={{ textAlign: "center", alignItems: "center" }}>
        <Link href="/" style={{ textDecoration: "none" }}>
          <Logo />
        </Link>
        <div className="card stack" style={{ width: "100%", alignItems: "center", padding: 32 }}>
          <span className="mono muted text-xs">404 · PAGE NOT FOUND</span>
          <h1 style={{ fontSize: 22 }}>This page doesn&apos;t exist</h1>
          <p className="muted text-sm" style={{ maxWidth: 320 }}>
            The link may be broken or the page may have moved. Head back to the homepage or sign in to your workspace.
          </p>
          <div className="row" style={{ gap: 10, marginTop: 6 }}>
            <Link href="/" className="btn sm">
              Go home
            </Link>
            <Link href="/login" className="btn secondary sm">
              Log in
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
