"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { useProgress } from "@/lib/progress-store";
import { AppShell } from "./AppShell";

interface AuthGuardProps {
  children: React.ReactNode;
}

export function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { authChecked, user } = useProgress();

  const loginUrl = `/connexion?next=${encodeURIComponent(pathname || "/catalogue")}`;

  useEffect(() => {
    if (authChecked && !user) {
      router.replace(loginUrl);
    }
  }, [authChecked, user, loginUrl, router]);

  if (!authChecked) {
    return (
      <AppShell>
        <main className="page-shell">
          <div className="sheet-panel auth-gate-panel">
            <p className="auth-gate-status">Vérification de votre session...</p>
          </div>
        </main>
      </AppShell>
    );
  }

  if (!user) {
    return (
      <AppShell>
        <main className="page-shell">
          <div className="sheet-panel auth-gate-panel">
            <div className="auth-gate-box">
              <Lock size={22} strokeWidth={1.75} aria-hidden="true" />
              <h1 className="auth-gate-title">Connexion requise</h1>
              <p className="auth-gate-desc">
                Connectez-vous ou créez un compte pour accéder au catalogue des cours et enregistrer votre progression.
              </p>
              <div className="hero-actions">
                <Link href={loginUrl} className="btn btn-primary">
                  Se connecter
                </Link>
                <Link href="/" className="btn btn-ghost">
                  Retour à l&apos;accueil
                </Link>
              </div>
            </div>
          </div>
        </main>
      </AppShell>
    );
  }

  return <>{children}</>;
}
