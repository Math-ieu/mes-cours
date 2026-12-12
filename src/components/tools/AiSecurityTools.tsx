"use client";

import React, { useMemo, useState } from "react";

export function AiSecAgentRiskCalculator() {
  const [autonomy, setAutonomy] = useState("write");
  const [untrusted, setUntrusted] = useState("external");
  const [sandbox, setSandbox] = useState("container");
  const [hitl, setHitl] = useState("partial");
  const [tokens, setTokens] = useState("scoped");

  const assessment = useMemo(() => {
    const scoreAutonomy: Record<string, number> = {
      readonly: 1,
      write: 3,
      exec: 5,
      admin: 6,
    };
    const scoreUntrusted: Record<string, number> = {
      none: 0,
      internal: 2,
      external: 4,
      multiagent: 5,
    };
    const scoreSandbox: Record<string, number> = {
      microvm: 0,
      container: 2,
      host: 5,
    };
    const scoreHitl: Record<string, number> = {
      strict: 0,
      partial: 2,
      none: 4,
    };
    const scoreTokens: Record<string, number> = {
      ephemeral: 0,
      scoped: 2,
      broad: 5,
    };

    const raw =
      (scoreAutonomy[autonomy] ?? 3) +
      (scoreUntrusted[untrusted] ?? 3) +
      (scoreSandbox[sandbox] ?? 2) +
      (scoreHitl[hitl] ?? 2) +
      (scoreTokens[tokens] ?? 2);

    // Lethal Trifecta check: untrusted data + sensitive/broad access + external/write action
    const lethalTrifecta =
      (untrusted === "external" || untrusted === "multiagent") &&
      (autonomy === "write" || autonomy === "exec" || autonomy === "admin") &&
      hitl === "none";

    const score100 = Math.min(100, Math.round((raw / 25) * 100));

    let level = "Faible";
    let blast = "Limité (lecture isolée)";
    let tone: "ok" | "warn" | "danger" = "ok";
    let rec =
      "Posture maîtrisée : maintenez la journalisation complète des appels d'outils, le filtrage de sortie et des évaluations Red Team périodiques.";

    if (lethalTrifecta || score100 >= 70) {
      level = lethalTrifecta ? "Critique (Lethal Trifecta)" : "Critique";
      blast = "Compromission système / Exfiltration autonome";
      tone = "danger";
      rec =
        "BLOCAGE DÉPLOIEMENT : présence de la « Lethal Trifecta » (données non fiables + actions destructives/exécutables + absence de validation humaine). Imposez un HITL cryptographique sur toute action mutante, isolez l'exécution en MicroVM (Firecracker/gVisor) et passez sur des tokens OAuth éphémères à scope minimal.";
    } else if (score100 >= 45) {
      level = "Élevé";
      blast = "Modification non autorisée ou fuite de données";
      tone = "warn";
      rec =
        "Durcissement requis avant production : appliquez le principe de moindre autonomie (OWASP LLM06), vérifiez les schémas JSON stricts côté serveur et épinglez les manifests d'outils MCP par hash SHA-256.";
    } else if (score100 >= 25) {
      level = "Modéré";
      blast = "Impact contenu dans le périmètre applicatif";
      tone = "warn";
      rec =
        "Acceptable avec contrôles compensatoires : ajoutez des quotas tokens/coût stricts, des filtres egress réseau et une revue humaine pour les opérations sensibles.";
    }

    return { score100, level, blast, tone, rec };
  }, [autonomy, untrusted, sandbox, hitl, tokens]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Évaluateur de Risque Agentique &amp; Excessive Agency (OWASP LLM06)</h4>
      <p className="tool-desc">
        Modélisez le rayon d&apos;impact d&apos;un agent IA connecté à des outils (API, SQL, Shell, MCP) en croisant
        son autonomie, son exposition aux données non fiables, son isolation, le contrôle humain (HITL) et la portée de
        ses identifiants.
      </p>

      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="aisec-autonomy">Niveau d&apos;autonomie des outils</label>
          <select id="aisec-autonomy" value={autonomy} onChange={(e) => setAutonomy(e.target.value)}>
            <option value="readonly">Lecture seule (GET / RAG)</option>
            <option value="write">Écriture API / E-mail / DB</option>
            <option value="exec">Exécution de code / Shell / CI</option>
            <option value="admin">Admin Cloud / IAM / Paiements</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="aisec-untrusted">Exposition aux données non fiables</label>
          <select id="aisec-untrusted" value={untrusted} onChange={(e) => setUntrusted(e.target.value)}>
            <option value="none">Aucune (corpus interne vérifié)</option>
            <option value="internal">Documents internes multi-utilisateurs</option>
            <option value="external">Web, e-mails, PDF ou PR externes</option>
            <option value="multiagent">Chaîne multi-agents + serveurs MCP tiers</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="aisec-sandbox">Isolation d&apos;exécution (Sandbox)</label>
          <select id="aisec-sandbox" value={sandbox} onChange={(e) => setSandbox(e.target.value)}>
            <option value="microvm">MicroVM dédiée (Firecracker / Kata) + sans egress</option>
            <option value="container">Conteneur standard non-root</option>
            <option value="host">Processus hôte direct (sans isolation)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="aisec-hitl">Validation Humaine (HITL)</label>
          <select id="aisec-hitl" value={hitl} onChange={(e) => setHitl(e.target.value)}>
            <option value="strict">Systématique avant toute action mutante</option>
            <option value="partial">Uniquement sur seuil / actions critiques</option>
            <option value="none">Aucune (exécution 100 % autonome)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="aisec-tokens">Gestion des identifiants / Tokens</label>
          <select id="aisec-tokens" value={tokens} onChange={(e) => setTokens(e.target.value)}>
            <option value="ephemeral">Tokens OAuth éphémères par tâche (least privilege)</option>
            <option value="scoped">Compte de service restreint au projet</option>
            <option value="broad">Clé API statique / Token administrateur partagé</option>
          </select>
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">Score de Risque Agentique</span>
          <span className={`tool-metric-value ${assessment.tone}`}>{assessment.score100} / 100</span>
        </div>
        <div>
          <span className="tool-metric-label">Niveau de Criticité</span>
          <span className={`tool-metric-value ${assessment.tone}`}>{assessment.level}</span>
        </div>
        <div>
          <span className="tool-metric-label">Rayon d&apos;Impact (Blast Radius)</span>
          <span className="tool-metric-value">{assessment.blast}</span>
        </div>
        <div className="tool-recommendation">{assessment.rec}</div>
      </div>
    </div>
  );
}

export function AiSecAiActClassifier() {
  const [domain, setDomain] = useState("hr");
  const [modelType, setModelType] = useState("gpai");
  const [interaction, setInteraction] = useState("chatbot");

  const result = useMemo(() => {
    if (domain === "prohibited") {
      return {
        tier: "Risque Inacceptable (Interdit — Art. 5)",
        penalty: "Jusqu'à 35 M€ ou 7 % du CA mondial",
        controls: "Interdiction absolue de mise sur le marché UE",
        tone: "danger" as const,
        rec: "Système prohibé par l'Article 5 de l'EU AI Act (notation sociale, manipulation subliminale, reconnaissance émotionnelle au travail/école, scraping facial non ciblé). Arrêt immédiat du cas d'usage requis.",
      };
    }
    if (domain === "hr" || domain === "credit" || domain === "infra") {
      return {
        tier: "Haut Risque (Annexe III — Art. 6)",
        penalty: "Jusqu'à 15 M€ ou 3 % du CA mondial",
        controls: "Système de gestion des risques, gouvernance données, documentation Annexe IV, logs, HITL, évaluation de conformité CE",
        tone: "danger" as const,
        rec: `Système classé Haut Risque (Annexe III). Alignez votre programme sur ISO/IEC 42001 + NIST AI RMF (Govern/Map/Measure/Manage), imposez une supervision humaine effective, une évaluation Red Team documentée et l'enregistrement dans la base UE.`,
      };
    }
    if (modelType === "gpai-sys") {
      return {
        tier: "GPAI à Risque Systémique (Art. 51 — > 10^25 FLOPs)",
        penalty: "Jusqu'à 15 M€ ou 3 % du CA mondial",
        controls: "Tests adversariaux obligatoires, notification d'incidents graves au Bureau IA, cybersécurité renforcée des poids",
        tone: "warn" as const,
        rec: "Modèle d'usage général à risque systémique : obligation d'évaluations Red Team indépendantes (CBRN, cyber-offensif, autonomie), protection physique/logique des poids et résumé des données d'entraînement.",
      };
    }
    if (interaction === "chatbot" || interaction === "synthetic" || modelType === "gpai") {
      return {
        tier: "Risque Limité / Transparence (Art. 50)",
        penalty: "Jusqu'à 15 M€ ou 3 % du CA mondial",
        controls: "Divulgation IA obligatoire, marquage C2PA/filigrane des contenus synthétiques, politique copyright",
        tone: "ok" as const,
        rec: "Obligations de transparence (Article 50) : informez explicitement l'utilisateur qu'il interagit avec une IA, marquez les contenus audio/image/vidéo générés (C2PA) et documentez les garde-fous techniques.",
      };
    }
    return {
      tier: "Risque Minimal (Code de conduite volontaire)",
      penalty: "Régime général (RGPD / DSA / NIS2 applicables)",
      controls: "Bonnes pratiques volontaires, AI-BOM, hygiène AppSec & RGPD",
      tone: "ok" as const,
      rec: "Aucune obligation spécifique lourde au titre de l'AI Act hors obligation d'AI Literacy (Art. 4) et conformité RGPD/cybersécurité générale.",
    };
  }, [domain, modelType, interaction]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Classificateur EU AI Act &amp; Matrice NIST AI RMF / ISO 42001</h4>
      <p className="tool-desc">
        Déterminez instantanément la catégorie réglementaire d&apos;un système IA sous le règlement européen{" "}
        <strong>EU AI Act</strong>, le plafond de sanctions associé et les exigences de gouvernance et de Red Teaming.
      </p>

      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="aiact-domain">Domaine d&apos;application principal</label>
          <select id="aiact-domain" value={domain} onChange={(e) => setDomain(e.target.value)}>
            <option value="minimal">Support interne / Recherche / Résumé docs</option>
            <option value="hr">Recrutement, tri CV, évaluation RH (Annexe III)</option>
            <option value="credit">Scoring crédit, assurance santé/vie (Annexe III)</option>
            <option value="infra">Composant sécurité / Infrastructures critiques (Annexe III)</option>
            <option value="prohibited">Notation sociale / Manipulation / Biometrie émotion travail (Art. 5)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="aiact-model">Nature du modèle déployé</label>
          <select id="aiact-model" value={modelType} onChange={(e) => setModelType(e.target.value)}>
            <option value="narrow">Modèle spécialisé / Classificateur ML classique</option>
            <option value="gpai">Modèle GPAI / LLM standard via API ou open-weights</option>
            <option value="gpai-sys">Fournisseur modèle GPAI à risque systémique (&gt; 10²⁵ FLOPs)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="aiact-interaction">Interaction &amp; Contenu généré</label>
          <select id="aiact-interaction" value={interaction} onChange={(e) => setInteraction(e.target.value)}>
            <option value="backend">Traitement back-office invisible</option>
            <option value="chatbot">Chatbot / Agent conversationnel face au public</option>
            <option value="synthetic">Génération média / Deepfake / Audio-Vidéo synthétique</option>
          </select>
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">Classification EU AI Act</span>
          <span className={`tool-metric-value ${result.tone}`}>{result.tier}</span>
        </div>
        <div>
          <span className="tool-metric-label">Sanction Maximale</span>
          <span className="tool-metric-value">{result.penalty}</span>
        </div>
        <div>
          <span className="tool-metric-label">Contrôles Obligatoires</span>
          <span className="tool-metric-value">{result.controls}</span>
        </div>
        <div className="tool-recommendation">{result.rec}</div>
      </div>
    </div>
  );
}
