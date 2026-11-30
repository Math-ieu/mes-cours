"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Eye, EyeOff, LogIn, UserPlus } from "lucide-react";
import { useProgress } from "@/lib/progress-store";
import { AppShell } from "./AppShell";

type AuthTab = "login" | "register";

function sanitizeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/catalogue";
  }
  return raw;
}

export function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { authChecked, user, login, register } = useProgress();

  const initialMode: AuthTab = searchParams.get("mode") === "register" ? "register" : "login";
  const nextPath = sanitizeNextPath(searchParams.get("next"));

  const [mode, setMode] = useState<AuthTab>(initialMode);
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(searchParams.get("mode") === "register" ? "register" : "login");
  }, [searchParams]);

  useEffect(() => {
    if (authChecked && user) {
      router.replace(nextPath);
    }
  }, [authChecked, user, nextPath, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    const res =
      mode === "login"
        ? await login(username, password)
        : await register(username, displayName, password);

    setSubmitting(false);

    if (!res.ok) {
      setError(res.error ?? "Une erreur est survenue.");
      return;
    }
    router.replace(nextPath);
  };

  return (
    <AppShell>
      <main className="page-shell">
        <div className="auth-page-wrap">
          <section className="auth-card" aria-label="Authentification">
            <div className="auth-card-head">
              <h1 className="auth-card-title">
                {mode === "login" ? "Connexion à Mes Cours" : "Créer un compte"}
              </h1>
              <p className="auth-card-subtitle">
                {mode === "login"
                  ? "Accédez au catalogue complet et retrouvez votre progression enregistrée."
                  : "Créez votre profil en quelques secondes pour sauvegarder vos leçons, quiz et checklists."}
              </p>
            </div>

            <div className="auth-tabs" role="tablist" aria-label="Choix connexion ou inscription">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                className={`auth-tab-btn${mode === "login" ? " active" : ""}`}
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
              >
                <LogIn size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>Se connecter</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "register"}
                className={`auth-tab-btn${mode === "register" ? " active" : ""}`}
                onClick={() => {
                  setMode("register");
                  setError("");
                }}
              >
                <UserPlus size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>Créer un compte</span>
              </button>
            </div>

            <form className="auth-form" onSubmit={handleSubmit}>
              <div className="auth-field">
                <label htmlFor="auth-username" className="auth-label">
                  Identifiant (ou e-mail)
                </label>
                <input
                  id="auth-username"
                  type="text"
                  autoComplete="username"
                  required
                  minLength={3}
                  maxLength={64}
                  placeholder="ex. mathieu"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="auth-input"
                />
              </div>

              {mode === "register" && (
                <div className="auth-field">
                  <label htmlFor="auth-displayname" className="auth-label">
                    Prénom ou nom affiché <span className="auth-optional">(optionnel)</span>
                  </label>
                  <input
                    id="auth-displayname"
                    type="text"
                    autoComplete="name"
                    maxLength={64}
                    placeholder="ex. Mathieu"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="auth-input"
                  />
                </div>
              )}

              <div className="auth-field">
                <label htmlFor="auth-password" className="auth-label">
                  Mot de passe
                </label>
                <div className="auth-password-wrap">
                  <input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    required
                    minLength={4}
                    placeholder="Minimum 4 caractères"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="auth-input auth-password-input"
                  />
                  <button
                    type="button"
                    className="auth-eye-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                    aria-pressed={showPassword}
                    title={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                  >
                    {showPassword ? (
                      <EyeOff size={18} strokeWidth={1.75} aria-hidden="true" />
                    ) : (
                      <Eye size={18} strokeWidth={1.75} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div className="auth-error" role="alert">
                  {error}
                </div>
              )}

              <button type="submit" disabled={submitting} className="btn btn-primary auth-submit-btn">
                <span>
                  {submitting
                    ? "Traitement..."
                    : mode === "login"
                    ? "Accéder au catalogue"
                    : "Créer mon compte et continuer"}
                </span>
                <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </form>

            <div className="auth-card-foot">
              <Link href="/" className="auth-back-link">
                ← Retour à la page d&apos;accueil
              </Link>
            </div>
          </section>
        </div>
      </main>
    </AppShell>
  );
}
