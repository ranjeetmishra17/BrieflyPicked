"use client";

import Link from "next/link";
import { Logo } from "@/components/Logo";

export function AuthSplitLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <main className="auth-shell">
      <div className="auth-center">
        <div className="auth-header">
          <Link href="/" style={{ textDecoration: "none", display: "inline-flex" }}>
            <Logo />
          </Link>
          <h1 className="auth-title">{title}</h1>
          <p className="muted text-sm" style={{ margin: 0 }}>
            {subtitle}
          </p>
        </div>
        {children}
      </div>
    </main>
  );
}
