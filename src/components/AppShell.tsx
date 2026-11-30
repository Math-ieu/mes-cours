"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BookOpen, LogIn, LogOut, Menu, Moon, Search, Sun, User } from "lucide-react";
import { useProgress } from "@/lib/progress-store";
import { SearchModal } from "./SearchModal";

interface AppShellProps {
  children: React.ReactNode;
  showMenuToggle?: boolean;
  onToggleMenu?: () => void;
  menuOpen?: boolean;
}

export function AppShell({
  children,
  showMenuToggle = false,
  onToggleMenu,
  menuOpen = false,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { authChecked, user, logout, theme, toggleTheme } = useProgress();
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (user) {
          setSearchOpen((prev) => !prev);
        } else {
          router.push("/connexion?next=%2Fcatalogue");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router, user]);

  const handleLogout = async () => {
    await logout(pathname !== "/" ? "/" : undefined);
  };

  const catalogHref = user ? "/catalogue" : "/connexion?next=%2Fcatalogue";
  const progressHref = user ? "/progression" : "/connexion?next=%2Fprogression";

  return (
    <>
      <header className="masthead">
        <div className="masthead-inner">
          <div className="masthead-left">
            {showMenuToggle && (
              <button
                type="button"
                className="btn btn-ghost menu-toggle"
                onClick={onToggleMenu}
                aria-label="Ouvrir le sommaire du cours"
                aria-expanded={menuOpen}
              >
                <Menu size={17} strokeWidth={1.75} aria-hidden="true" />
              </button>
            )}
            <Link href="/" className="brand-link">
              <span className="brand-mark" aria-hidden="true">
                <BookOpen size={15} strokeWidth={1.85} />
              </span>
              <span>Mes Cours</span>
            </Link>
            <nav className="masthead-nav" aria-label="Navigation principale">
              <Link
                href="/"
                className={`nav-link${pathname === "/" ? " active" : ""}`}
              >
                Accueil
              </Link>
              <Link
                href={catalogHref}
                className={`nav-link${pathname === "/catalogue" || pathname.startsWith("/cours") ? " active" : ""}`}
              >
                Catalogue
              </Link>
              <Link
                href={progressHref}
                className={`nav-link${pathname === "/progression" ? " active" : ""}`}
              >
                Progression
              </Link>
            </nav>
          </div>

          <div className="masthead-actions">
            {user && (
              <button
                type="button"
                className="btn"
                onClick={() => setSearchOpen(true)}
                aria-label="Rechercher dans tous les cours"
              >
                <Search size={15} strokeWidth={1.75} aria-hidden="true" />
                <span className="search-btn-label">Rechercher</span>
                <span className="kbd-hint">Ctrl K</span>
              </button>
            )}

            <button
              type="button"
              className="btn btn-ghost"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Passer au thème clair" : "Passer au thème sombre"}
              title={theme === "dark" ? "Passer au thème clair" : "Passer au thème sombre"}
            >
              {theme === "dark" ? (
                <Sun size={16} strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Moon size={16} strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>

            {authChecked &&
              (user ? (
                <div className="user-session-group">
                  <span className="user-pill" title={`Connecté en tant que ${user.username}`}>
                    <User size={14} strokeWidth={1.75} aria-hidden="true" />
                    <span className="user-pill-name">{user.displayName}</span>
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={handleLogout}
                    aria-label="Se déconnecter"
                    title="Se déconnecter"
                  >
                    <LogOut size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span className="logout-label">Déconnexion</span>
                  </button>
                </div>
              ) : (
                <Link href="/connexion" className="btn btn-primary">
                  <LogIn size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>Connexion</span>
                </Link>
              ))}
          </div>
        </div>
      </header>

      {children}

      {user && <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />}
    </>
  );
}
