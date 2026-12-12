"use client";

import React, { useMemo, useState } from "react";

export function CraftArchitectureAdvisor() {
  const [domain, setDomain] = useState("rich");
  const [team, setTeam] = useState("medium");
  const [lifecycle, setLifecycle] = useState("long");
  const [scale, setScale] = useState("moderate");

  const rec = useMemo(() => {
    if (domain === "crud" && team === "small") {
      return {
        arch: "Monolithe en Couches Propre (Transaction Script / Active Record)",
        patterns: "Validation d'entrée, tests d'intégration sur DB réelle, migrations versionnées",
        risk: "Sur-ingénierie (YAGNI) si l'on introduit CQRS/DDD tactique sans invariants métier complexes",
        tone: "ok" as const,
        advice:
          "Ne payez pas la taxe d'indirection de la Clean Architecture ou des microservices pour un CRUD simple : gardez un monolithe clair, bien testé et facilement refactorisable si le domaine se complexifie.",
      };
    }
    if (team === "large" && scale === "high") {
      return {
        arch: "Monolithe Modulaire → Microservices ciblés par Bounded Context",
        patterns: "DDD Stratégique, Context Mapping (ACL), Outbox Pattern, Contract Testing (Pact), Observabilité distribuée",
        risk: "Monolithe distribué (couplage synchrone HTTP en cascade, transactions distribuées 2PC)",
        tone: "warn" as const,
        advice:
          "Commencez par découper strictement les Bounded Contexts en modules autonomes (bases logiques isolées) avant d'extraire uniquement les contextes ayant un besoin réel de déploiement ou de scalabilité indépendante.",
      };
    }
    if (domain === "rich" || lifecycle === "long") {
      return {
        arch: "Architecture Hexagonale (Ports & Adapters) + DDD Tactique",
        patterns: "Value Objects, Agrégats avec invariants, Ports entrants/sortants, Adapters testables via Testcontainers",
        risk: "Modèle de domaine anémique (getters/setters sans comportement) ou fuites d'annotations ORM dans le cœur métier",
        tone: "ok" as const,
        advice:
          "Isolez totalement votre logique métier des frameworks web et bases de données : les dépendances pointent exclusivement vers le domaine, permettant des tests unitaires instantanés et une évolution sérénissime sur 5–10 ans.",
      };
    }
    return {
      arch: "Monolithe Modulaire + Vertical Slices",
      patterns: "Séparation par fonctionnalité (Vertical Slice), interfaces internes explicites, tests de bout en bout par slice",
      risk: "Couplage caché via tables SQL partagées entre modules",
      tone: "ok" as const,
      advice:
        "Organisez le code par cas d'usage métier plutôt que par couches techniques horizontales, et verrouillez les frontières inter-modules par des tests d'architecture automatisés (ArchUnit / NetArchTest / dep-cruiser).",
    };
  }, [domain, team, lifecycle, scale]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Sélecteur d&apos;Architecture Logicielle &amp; Diagnostic de Couplage</h4>
      <p className="tool-desc">
        Choisissez l&apos;architecture adaptée à votre contexte réel sans tomber ni dans le <em>Big Ball of Mud</em> ni
        dans la sur-ingénierie prématurée.
      </p>

      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="arch-domain">Complexité des règles métier</label>
          <select id="arch-domain" value={domain} onChange={(e) => setDomain(e.target.value)}>
            <option value="crud">Simple (CRUD / formulaires / reporting)</option>
            <option value="moderate">Modérée (workflows et intégrations tierces)</option>
            <option value="rich">Riche (invariants financiers, tarification, conformité)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="arch-team">Taille d&apos;organisation</label>
          <select id="arch-team" value={team} onChange={(e) => setTeam(e.target.value)}>
            <option value="small">1 équipe (2 à 6 développeurs)</option>
            <option value="medium">2 à 4 équipes (7 à 25 développeurs)</option>
            <option value="large">5+ équipes autonomes (30+ développeurs)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="arch-life">Horizon de vie du produit</label>
          <select id="arch-life" value={lifecycle} onChange={(e) => setLifecycle(e.target.value)}>
            <option value="short">Prototype / MVP (&lt; 6 mois)</option>
            <option value="medium">Produit évolutif (1 à 3 ans)</option>
            <option value="long">Cœur métier critique (5+ ans)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="arch-scale">Contraintes de scalabilité &amp; déploiement</label>
          <select id="arch-scale" value={scale} onChange={(e) => setScale(e.target.value)}>
            <option value="moderate">Uniforme (scalabilité horizontale classique)</option>
            <option value="high">Hétérogène (pics extrêmes isolés, autonomie release)</option>
          </select>
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">Architecture Recommandée</span>
          <span className={`tool-metric-value ${rec.tone}`}>{rec.arch}</span>
        </div>
        <div>
          <span className="tool-metric-label">Patterns &amp; Pratiques Clés</span>
          <span className="tool-metric-value">{rec.patterns}</span>
        </div>
        <div>
          <span className="tool-metric-label">Anti-Pattern Principal à Éviter</span>
          <span className="tool-metric-value">{rec.risk}</span>
        </div>
        <div className="tool-recommendation">{rec.advice}</div>
      </div>
    </div>
  );
}

export function CraftGitRecoveryAssistant() {
  const [scenario, setScenario] = useState("wrong-branch");
  const [pushed, setPushed] = useState("local");

  const guide = useMemo(() => {
    const map: Record<
      string,
      {
        localCmd: string;
        sharedCmd: string;
        dag: string;
        guard: string;
        tone: "ok" | "warn" | "danger";
      }
    > = {
      "wrong-branch": {
        localCmd: "git branch feat/correct && git reset --hard HEAD~1 && git switch feat/correct",
        sharedCmd: "git switch -c feat/correct && git push -u origin feat/correct && git switch main && git revert HEAD",
        dag: "Crée un nouveau pointeur de branche sur le commit existant puis recule (local) ou annule par commit inverse (partagé).",
        guard: "Ne réécrivez jamais l'historique d'une branche partagée (main) : utilisez git revert.",
        tone: "ok",
      },
      "bad-rebase": {
        localCmd: "git reflog -n 10  # repérer HEAD@{n} avant rebase ; git reset --hard HEAD@{n}",
        sharedCmd: "git reflog -n 10 && git reset --hard ORIG_HEAD && git push --force-with-lease",
        dag: "Les anciens commits restent intacts dans .git/objects jusqu'au garbage collection (gc.reflogExpire = 90j).",
        guard: "Toujours préférer --force-with-lease --force-if-includes à --force pour ne jamais écraser le travail d'un collègue.",
        tone: "warn",
      },
      "secret-leak": {
        localCmd: "git reset --soft HEAD~1 && git restore --staged .env  # puis révoquer le secret par prudence",
        sharedCmd: "1) RÉVOQUER immédiatement le secret  2) git filter-repo --path .env --invert-paths  3) force-push + rotation",
        dag: "Un commit ultérieur qui supprime le fichier laisse le blob du secret lisible dans l'historique DAG.",
        guard: "Règle absolue : un secret poussé sur un dépôt distant doit être considéré compromis et révoqué immédiatement, même après réécriture d'historique.",
        tone: "danger",
      },
      "find-bug": {
        localCmd: "git bisect start HEAD v2.1.0 && git bisect run npm test  # puis git bisect reset",
        sharedCmd: "git bisect start HEAD v2.1.0 && git bisect run ./scripts/repro_bug.sh",
        dag: "Recherche dichotomique dans le DAG en O(log2 N) commits (~10 étapes pour 1 024 commits).",
        guard: "Le script de bisect doit renvoyer 0 (good), 1..124 (bad) ou 125 (skip si le build casse pour une autre raison).",
        tone: "ok",
      },
      "hotfix-urgent": {
        localCmd: "git worktree add ../hotfix-prod main  # travail parallèle propre sans toucher au WIP courant",
        sharedCmd: "git worktree add ../hotfix-prod origin/main -b hotfix/inc-42 && (cd ../hotfix-prod && ...)",
        dag: "Partage la même base d'objets .git/objects tout en offrant un répertoire de travail et un index indépendants.",
        guard: "Plus propre et sûr que git stash pop en pleine crise : vos builds/IDE locaux sur la feature branch restent intacts.",
        tone: "ok",
      },
      "amend-history": {
        localCmd: "git commit --fixup=<SHA> && git rebase -i --autosquash main",
        sharedCmd: "git commit --fixup=<SHA> && git rebase -i --autosquash origin/main && git push --force-with-lease",
        dag: "Réécrit proprement les commits locaux en fusionnant les correctifs dans les commits logiques ciblés avant review.",
        guard: "Réservé aux branches de feature personnelles avant fusion sur main (jamais sur main/release).",
        tone: "ok",
      },
    };

    const entry = map[scenario] ?? map["wrong-branch"];
    return {
      cmd: pushed === "local" ? entry.localCmd : entry.sharedCmd,
      dag: entry.dag,
      guard: entry.guard,
      tone: pushed === "shared" && scenario === "secret-leak" ? ("danger" as const) : entry.tone,
    };
  }, [scenario, pushed]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Assistant Chirurgie Git &amp; Sauvetage d&apos;Historique DAG</h4>
      <p className="tool-desc">
        Sélectionnez votre situation d&apos;urgence Git et l&apos;état de publication de la branche pour obtenir la
        commande sûre exacte, son effet sur le graphe d&apos;objets (DAG) et le garde-fou essentiel.
      </p>

      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="git-scenario">Situation Git rencontrée</label>
          <select id="git-scenario" value={scenario} onChange={(e) => setScenario(e.target.value)}>
            <option value="wrong-branch">Commit réalisé sur la mauvaise branche (main)</option>
            <option value="bad-rebase">Rebase ou reset --hard raté à annuler</option>
            <option value="secret-leak">Clé API / fichier .env commité par erreur</option>
            <option value="find-bug">Régression cachée dans les 500 derniers commits</option>
            <option value="hotfix-urgent">Hotfix urgent alors que le working tree est sale</option>
            <option value="amend-history">Nettoyer des commits de review avant merge</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="git-pushed">État de la branche</label>
          <select id="git-pushed" value={pushed} onChange={(e) => setPushed(e.target.value)}>
            <option value="local">Local uniquement (non poussé)</option>
            <option value="shared">Déjà poussé sur dépôt distant / partagé</option>
          </select>
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">Commande Recommandée</span>
          <span className={`tool-metric-value ${guide.tone}`} style={{ fontFamily: "var(--font-mono)", fontSize: "0.9rem" }}>
            {guide.cmd}
          </span>
        </div>
        <div>
          <span className="tool-metric-label">Effet sur le Graphe Git (DAG)</span>
          <span className="tool-metric-value">{guide.dag}</span>
        </div>
        <div className="tool-recommendation">{guide.guard}</div>
      </div>
    </div>
  );
}
