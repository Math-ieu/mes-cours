"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Cpu,
  Layers,
  ShieldCheck,
  Terminal,
  UserCheck,
} from "lucide-react";
import { useProgress } from "@/lib/progress-store";
import { AppShell } from "./AppShell";

interface LandingPageProps {
  stats: {
    courseCount: number;
    lessonCount: number;
    quizCount: number;
    toolCount: number;
  };
}

const DISCIPLINES = [
  {
    icon: ShieldCheck,
    name: "Sécurité & GRC",
    courses: "Active Directory & Sécurité · AI Security & Red Teaming · AppSec & DevSecOps · CVE, CWE, CVSS & EPSS · Ethical Hacking · GRC, ISO 2700x & EBIOS · SOC & Blue Teaming",
    details:
      "Active Directory (Kerberos, ADCS ESC1–ESC8, BloodHound, Modèle en Tiers), Sécurité IA & Red Teaming LLM, AppSec/DevSecOps, vulnérabilités (CVE/CVSS v4.0/EPSS/SSVC), pentest, SOC/SIEM, ISO 27001, EBIOS RM, NIS2 et DORA.",
    image: "/images/courses/soc-blue-team.jpg",
  },
  {
    icon: Cpu,
    name: "Intelligence Artificielle",
    courses: "Agents IA & MCP · AI Engineer",
    details:
      "Du socle mathématique, ML classique, Deep Learning et LLM jusqu'aux systèmes agentiques en production : protocole MCP, Context Engineering, mémoire, Agentic RAG, exécution durable, Evals pass^k et FinOps.",
    image: "/images/courses/ai-engineer.jpg",
  },
  {
    icon: Layers,
    name: "Cloud & DevOps",
    courses: "Kubernetes · Observabilité & SRE · Réseaux & TCP/IP · Réseaux & Télécoms (Wi-Fi/4G/5G) · Systèmes & Commandes Linux · Terraform & OpenTofu",
    details:
      "Télécoms sans fil (Wi-Fi 6/6E/7, 4G LTE/EPC, 5G NR/5GC, MIMO, Slicing), Réseaux TCP/IP/BGP/TLS 1.3, Observabilité & SRE (OTel, PromQL, Chaos), Linux, Kubernetes CKS et Terraform IaC.",
    image: "/images/courses/kubernetes.jpg",
  },
  {
    icon: Terminal,
    name: "Développement & Algo",
    courses: "C# & .NET · Git & Clean Architecture · Structures de Données",
    details:
      "Git Internals (DAG, rebase, reflog, bisect), SOLID, DDD stratégique/tactique, Architecture Hexagonale, CQRS, TDD & métriques DORA, C#/.NET Core, complexité algorithmique Big-O, arbres, tables de hachage et graphes.",
    image: "/images/courses/structures-donnees.jpg",
  },
];

export function LandingPage({ stats }: LandingPageProps) {
  const { authChecked, user } = useProgress();

  const primaryHref = user ? "/catalogue" : "/connexion?mode=register&next=%2Fcatalogue";
  const secondaryHref = user ? "/progression" : "/connexion?next=%2Fcatalogue";

  return (
    <AppShell>
      <main className="home-main">
        {/* Band 1: Full-bleed Hero */}
        <section className="home-hero-band" aria-label="Présentation de Mes Cours">
          <div className="home-container home-hero-grid">
            <div className="home-hero-copy">
              <p className="home-eyebrow">Plateforme d&apos;apprentissage unifiée</p>
              <h1 className="home-hero-title">
                Maîtrisez l&apos;ingénierie logicielle, la sécurité et le cloud dans un seul espace d&apos;étude.
              </h1>
              <p className="home-hero-lead">
                <strong>Mes Cours</strong> réunit {stats.courseCount} parcours techniques complets avec cours structurés, schémas vectoriels, quiz corrigés, simulateurs interactifs et sauvegarde automatique de votre progression sur votre compte.
              </p>

              <div className="home-hero-actions">
                {authChecked && user ? (
                  <>
                    <Link href="/catalogue" className="btn btn-primary home-cta-lg">
                      <span>Accéder au catalogue</span>
                      <ArrowRight size={17} strokeWidth={1.75} aria-hidden="true" />
                    </Link>
                    <Link href="/progression" className="btn home-cta-lg">
                      <span>Mon tableau de progression</span>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link href={primaryHref} className="btn btn-primary home-cta-lg">
                      <span>Créer un compte et commencer</span>
                      <ArrowRight size={17} strokeWidth={1.75} aria-hidden="true" />
                    </Link>
                    <Link href={secondaryHref} className="btn home-cta-lg">
                      <span>Se connecter</span>
                    </Link>
                  </>
                )}
              </div>

              <p className="home-hero-note">
                {user
                  ? `Connecté en tant que ${user.displayName} — votre avancement est synchronisé automatiquement.`
                  : `L'accès complet au catalogue des ${stats.courseCount} cours s'ouvre après connexion afin de sauvegarder votre progression.`}
              </p>
            </div>

            <div className="home-hero-showcase" aria-hidden="true">
              <div className="home-showcase-lead">
                <img
                  src="/images/courses/appsec-devsecops.jpg"
                  alt=""
                  className="home-showcase-img"
                />
                <div className="home-showcase-caption">
                  <span>Sécurité &amp; GRC</span>
                  <span className="mono-num">5 parcours</span>
                </div>
              </div>

              <div className="home-showcase-pair">
                <div className="home-showcase-mini">
                  <img
                    src="/images/courses/ai-engineer.jpg"
                    alt=""
                    className="home-showcase-img"
                  />
                  <div className="home-showcase-caption">
                    <span>IA &amp; Cloud</span>
                    <span className="mono-num">4 parcours</span>
                  </div>
                </div>
                <div className="home-showcase-mini">
                  <img
                    src="/images/courses/csharp-dotnet.jpg"
                    alt=""
                    className="home-showcase-img"
                  />
                  <div className="home-showcase-caption">
                    <span>Développement &amp; Algo</span>
                    <span className="mono-num">2 parcours</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Band 2: Editorial Key Metrics Strip */}
        <section className="home-metrics-band" aria-label="Chiffres clés de la plateforme">
          <div className="home-container home-metrics-grid">
            <div className="home-metric">
              <span className="home-metric-value">{stats.courseCount}</span>
              <span className="home-metric-label">Parcours complets</span>
              <span className="home-metric-sub">Du socle aux architectures avancées</span>
            </div>
            <div className="home-metric">
              <span className="home-metric-value">{stats.lessonCount}</span>
              <span className="home-metric-label">Leçons détaillées</span>
              <span className="home-metric-sub">Code, formules et schémas vectoriels</span>
            </div>
            <div className="home-metric">
              <span className="home-metric-value">{stats.quizCount}</span>
              <span className="home-metric-label">Questions de quiz</span>
              <span className="home-metric-sub">Corrigées et commentées par module</span>
            </div>
            <div className="home-metric">
              <span className="home-metric-value">{stats.toolCount}</span>
              <span className="home-metric-label">Simulateurs intégrés</span>
              <span className="home-metric-sub">Calculateurs et outils interactifs</span>
            </div>
          </div>
        </section>

        {/* Band 3: Method / 3 Steps */}
        <section className="home-method-band" aria-label="Fonctionnement de la plateforme">
          <div className="home-container">
            <div className="home-section-header">
              <p className="home-eyebrow">Méthode de travail</p>
              <h2 className="home-section-title">Conçu pour lire en profondeur et retenir durablement</h2>
              <p className="home-section-desc">
                Une interface éditoriale épurée qui remplace les onglets dispersés par un environnement d&apos;étude cohérent.
              </p>
            </div>

            <div className="home-steps-grid">
              <article className="home-step">
                <div className="home-step-top">
                  <span className="home-step-num">01</span>
                  <BookOpenCheck size={20} strokeWidth={1.75} className="home-step-icon" aria-hidden="true" />
                </div>
                <h3 className="home-step-title">Étudiez au calme</h3>
                <p className="home-step-desc">
                  Des pages larges, une typographie confortable en mode clair ou sombre, des diagrammes SVG nets et des blocs de code prêts à copier.
                </p>
              </article>

              <article className="home-step">
                <div className="home-step-top">
                  <span className="home-step-num">02</span>
                  <CheckCircle2 size={20} strokeWidth={1.75} className="home-step-icon" aria-hidden="true" />
                </div>
                <h3 className="home-step-title">Pratiquez et mesurez</h3>
                <p className="home-step-desc">
                  Chaque module inclut des quiz notés, des checklists de mise en conformité et des simulateurs techniques (CVSS, EBIOS RM, HPA, Big-O).
                </p>
              </article>

              <article className="home-step">
                <div className="home-step-top">
                  <span className="home-step-num">03</span>
                  <UserCheck size={20} strokeWidth={1.75} className="home-step-icon" aria-hidden="true" />
                </div>
                <h3 className="home-step-title">Sauvegardez votre avancée</h3>
                <p className="home-step-desc">
                  Votre compte conserve le détail de chaque leçon terminée, vos réponses aux quiz et la dernière page ouverte pour reprendre en un clic.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Band 4: Disciplines Showcase */}
        <section className="home-disciplines-band" aria-label="Domaines couverts">
          <div className="home-container">
            <div className="home-section-header">
              <p className="home-eyebrow">Programme de formation</p>
              <h2 className="home-section-title">Quatre pôles d&apos;expertise, du code au cloud sécurisé</h2>
              <p className="home-section-desc">
                Explorez les grands thèmes ci-dessous, puis connectez-vous pour ouvrir le catalogue en mode liste ou cartes illustrées.
              </p>
            </div>

            <div className="home-domain-list">
              {DISCIPLINES.map((item) => {
                const Icon = item.icon;
                return (
                  <article key={item.name} className="home-domain-row">
                    <div className="home-domain-thumb">
                      <img src={item.image} alt="" className="home-domain-img" loading="lazy" />
                    </div>
                    <div className="home-domain-body">
                      <div className="home-domain-kicker">
                        <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
                        <span>{item.name}</span>
                      </div>
                      <h3 className="home-domain-courses">{item.courses}</h3>
                      <p className="home-domain-desc">{item.details}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Band 5: High-contrast Editorial CTA Band */}
        <section className="home-cta-band" aria-label="Accès à la plateforme">
          <div className="home-container home-cta-inner">
            <div>
              <p className="home-cta-eyebrow">Espace personnel</p>
              <h2 className="home-cta-title">
                {user
                  ? "Votre espace est prêt. Continuez votre parcours."
                  : "Prêt à accéder au catalogue complet des cours ?"}
              </h2>
              <p className="home-cta-desc">
                {user
                  ? `Retrouvez l'ensemble des ${stats.courseCount} parcours en vue liste ou cartes illustrées et suivez vos scores par module.`
                  : `Créez votre identifiant en quelques secondes pour débloquer les ${stats.courseCount} cours et enregistrer durablement votre progression.`}
              </p>
            </div>

            <div className="home-cta-actions">
              <Link
                href={user ? "/catalogue" : "/connexion?next=%2Fcatalogue"}
                className="btn btn-primary home-cta-lg"
              >
                <span>{user ? "Ouvrir le catalogue" : "Se connecter au catalogue"}</span>
                <ArrowRight size={17} strokeWidth={1.75} aria-hidden="true" />
              </Link>
              {!user && (
                <Link
                  href="/connexion?mode=register&next=%2Fcatalogue"
                  className="btn home-cta-dark-ghost home-cta-lg"
                >
                  <span>Créer un compte</span>
                </Link>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div className="landing-footer-grid">
            <div>
              <h3 className="landing-footer-brand">Mes Cours</h3>
              <p className="landing-footer-text">
                Plateforme unifiée de formation approfondie en ingénierie logicielle, cybersécurité, systèmes distribués, cloud et intelligence artificielle.
              </p>
            </div>

            <div>
              <h4 className="landing-footer-heading">Navigation</h4>
              <ul className="landing-footer-links">
                <li><Link href="/">Accueil</Link></li>
                <li><Link href={user ? "/catalogue" : "/connexion?next=%2Fcatalogue"}>Catalogue des cours</Link></li>
                <li><Link href={user ? "/progression" : "/connexion?next=%2Fprogression"}>Tableau de progression</Link></li>
                {!user && <li><Link href="/connexion">Connexion / Inscription</Link></li>}
              </ul>
            </div>

            <div>
              <h4 className="landing-footer-heading">Contenu de la plateforme</h4>
              <p className="landing-footer-text mono-num">
                {stats.courseCount} parcours · {stats.lessonCount} leçons · {stats.quizCount} questions · {stats.toolCount} simulateurs
              </p>
              <p className="landing-footer-text">
                Progression enregistrée automatiquement sur votre compte utilisateur.
              </p>
            </div>
          </div>

          <div className="landing-footer-bottom">
            <span>Mes Cours — Environnement d&apos;étude unifié</span>
            <span className="mono-num">Mode clair &amp; sombre · Suivi synchronisé</span>
          </div>
        </div>
      </footer>
    </AppShell>
  );
}
