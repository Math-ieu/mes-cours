"use client";

import React, { useMemo, useState } from "react";

export function AgentArchitectureSelector() {
  const [predictability, setPredictability] = useState("medium");
  const [toolsCount, setToolsCount] = useState("medium");
  const [criticality, setCriticality] = useState("high");
  const [latency, setLatency] = useState("medium");

  const rec = useMemo(() => {
    if (predictability === "high") {
      return {
        pattern: "Workflow Déterministe + Appels LLM Ciblés (Prompt Chaining / Routing)",
        orchestration: "Code applicatif classique ou machine à états sans boucle ouverte",
        evalFocus: "Structured Outputs JSON Schema, latence p95 et exactitude déterministe",
        tone: "ok" as const,
        advice:
          "N'utilisez pas un agent autonome lorsque les étapes sont connues à l'avance : un workflow déterministe est 3 à 5× moins cher, plus rapide, 100 % prévisible et trivial à déboguer.",
      };
    }
    if (toolsCount === "many" && predictability === "low") {
      return {
        pattern: "Système Multi-Agents (Superviseur / Handoffs) + Exécution Durable",
        orchestration: "Agents spécialisés par domaine (≤ 8 outils chacun) + MCP isolés + Checkpointing",
        evalFocus: "Trajectoire pass^k, taux de handoff correct, budget max_steps et isolation contexte",
        tone: "warn" as const,
        advice:
          "Au-delà de 15–20 outils dans un même prompt, la précision de sélection chute (Context Rot). Partitionnez en sous-agents spécialisés avec état checkpointé et HITL sur les actions critiques.",
      };
    }
    if (criticality === "high") {
      return {
        pattern: "Agent Unique ReAct + Exécution Durable & Human-in-the-Loop (Interrupts)",
        orchestration: "Boucle ReAct bornée (max_steps), serveur MCP typé, pause/reprise persistante avant mutation",
        evalFocus: "Evals de trajectoire sur cas limites, idempotence des outils et zéro action non approuvée",
        tone: "ok" as const,
        advice:
          "Architecture optimale pour la majorité des cas d'usage en production : un seul agent bien outillé (ACI soignée), un état durable (Temporal/LangGraph) et une validation humaine obligatoire avant toute écriture irréversible.",
      };
    }
    if (latency === "strict") {
      return {
        pattern: "Routeur Rapide (Modèle Léger) + Parallélisation Map-Reduce",
        orchestration: "Classification rapide + appels outils parallèles + streaming token-by-token",
        evalFocus: "TTFT (Time To First Token), taux de cache hit et qualité du routage",
        tone: "ok" as const,
        advice:
          "Évitez les boucles séquentielles longues si la latence interactive (< 2 s) est critique : parallélisez les appels d'outils indépendants et réservez le modèle frontier aux cas complexes.",
      };
    }
    return {
      pattern: "Agent Unique ReAct + Agentic RAG + Mémoire Structurée",
      orchestration: "Boucle ReAct simple, serveur MCP interne, compaction de contexte au-delà de 60 % de fenêtre",
      evalFocus: "Précision de récupération RAG, taux de complétion pass@1 et coût par tâche",
      tone: "ok" as const,
      advice:
        "Commencez toujours par l'architecture agentique la plus simple (1 agent + outils propres + evals automatisées) avant d'envisager un graphe multi-agents.",
    };
  }, [predictability, toolsCount, criticality, latency]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Sélecteur d&apos;Architecture Agentique (Workflow vs Agent vs Multi-Agents)</h4>
      <p className="tool-desc">
        Déterminez l&apos;architecture d&apos;orchestration la plus fiable et la plus rentable selon la prévisibilité du
        problème, le nombre d&apos;outils MCP, la criticité métier et la contrainte de latence.
      </p>

      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="ag-predictability">Prévisibilité du flux d&apos;exécution</label>
          <select id="ag-predictability" value={predictability} onChange={(e) => setPredictability(e.target.value)}>
            <option value="high">Haute (étapes fixes connues à l&apos;avance)</option>
            <option value="medium">Moyenne (embranchements dynamiques selon résultats)</option>
            <option value="low">Faible (exploration ouverte, recherche, code multi-étapes)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="ag-tools">Nombre d&apos;outils / serveurs MCP</label>
          <select id="ag-tools" value={toolsCount} onChange={(e) => setToolsCount(e.target.value)}>
            <option value="few">1 à 5 outils ciblés</option>
            <option value="medium">6 à 15 outils cohérents</option>
            <option value="many">20+ outils sur plusieurs domaines métiers</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="ag-crit">Criticité des actions exécutées</label>
          <select id="ag-crit" value={criticality} onChange={(e) => setCriticality(e.target.value)}>
            <option value="low">Lecture / Synthèse uniquement</option>
            <option value="high">Mutations (tickets, PR, paiements, prod)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="ag-lat">Exigence de latence</label>
          <select id="ag-lat" value={latency} onChange={(e) => setLatency(e.target.value)}>
            <option value="strict">Interactive stricte (&lt; 2–3 s)</option>
            <option value="medium">Interactive souple (5–20 s avec streaming)</option>
            <option value="async">Asynchrone / tâche de fond (minutes)</option>
          </select>
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">Architecture Recommandée</span>
          <span className={`tool-metric-value ${rec.tone}`}>{rec.pattern}</span>
        </div>
        <div>
          <span className="tool-metric-label">Orchestration &amp; État</span>
          <span className="tool-metric-value">{rec.orchestration}</span>
        </div>
        <div>
          <span className="tool-metric-label">Priorité Evals &amp; Garde-Fous</span>
          <span className="tool-metric-value">{rec.evalFocus}</span>
        </div>
        <div className="tool-recommendation">{rec.advice}</div>
      </div>
    </div>
  );
}

export function AgentFinopsCalculator() {
  const [turnsStr, setTurnsStr] = useState("8");
  const [ctxStr, setCtxStr] = useState("6000");
  const [cacheStr, setCacheStr] = useState("0.75");
  const [tier, setTier] = useState("mid");
  const [volStr, setVolStr] = useState("1000");

  const stats = useMemo(() => {
    const turns = parseInt(turnsStr, 10);
    const baseCtx = parseInt(ctxStr, 10);
    const cacheHit = parseFloat(cacheStr);
    const dailyTasks = parseInt(volStr, 10);

    // Pricing per 1M tokens (USD approx illustrative): input, cached_input, output
    const pricing: Record<string, { inP: number; cacheP: number; outP: number; name: string }> = {
      mini: { inP: 0.25, cacheP: 0.025, outP: 1.0, name: "Modèle Rapide / Mini" },
      mid: { inP: 2.5, cacheP: 0.25, outP: 10.0, name: "Modèle Standard / Balanced" },
      frontier: { inP: 10.0, cacheP: 1.0, outP: 30.0, name: "Modèle Frontier / Reasoning" },
    };
    const p = pricing[tier] ?? pricing.mid;

    const deltaPerTurn = 1200; // tool output + reasoning appended each turn
    const outPerTurn = 450;

    let totalIn = 0;
    let totalCached = 0;
    const totalOut = turns * outPerTurn;

    for (let t = 0; t < turns; t++) {
      const turnCtx = baseCtx + t * deltaPerTurn;
      if (t === 0) {
        totalIn += turnCtx;
      } else {
        const cachedPart = Math.round((baseCtx + (t - 1) * deltaPerTurn) * cacheHit);
        totalCached += cachedPart;
        totalIn += Math.max(0, turnCtx - cachedPart);
      }
    }

    const costTask =
      (totalIn / 1_000_000) * p.inP +
      (totalCached / 1_000_000) * p.cacheP +
      (totalOut / 1_000_000) * p.outP;

    const costNoCache =
      ((totalIn + totalCached) / 1_000_000) * p.inP + (totalOut / 1_000_000) * p.outP;

    const monthlyUsd = costTask * dailyTasks * 30;
    const savingsPct = costNoCache > 0 ? Math.round(((costNoCache - costTask) / costNoCache) * 100) : 0;
    const peakCtx = baseCtx + (turns - 1) * deltaPerTurn;

    let tone: "ok" | "warn" | "danger" = "ok";
    if (monthlyUsd >= 15000 || peakCtx >= 45000) tone = "danger";
    else if (monthlyUsd >= 3000 || cacheHit < 0.5) tone = "warn";

    let rec = `Économie Prompt Caching : -${savingsPct} % sur l'entrée. Maintenez un préfixe système + définitions MCP strictement immuable pour préserver le hit-rate.`;
    if (cacheHit < 0.3) {
      rec =
        "ALERTE FINOPS (Cache Miss massif) : ne placez jamais d'horodatage dynamique ou de résultats variables en tête du prompt système ; stabilisez le préfixe pour diviser la facture d'entrée par 3 à 5.";
    } else if (tier === "frontier" && turns >= 10) {
      rec = `Coût élevé (${monthlyUsd.toLocaleString("fr-FR", { maximumFractionDigits: 0 })} $/mois) : adoptez un routage en cascade (modèle Mini pour extraction/résumé d'outils, Frontier uniquement pour la planification) et activez la compaction de contexte.`;
    }

    return {
      costTaskStr: `$${costTask.toFixed(4)} / tâche`,
      monthlyStr: `$${Math.round(monthlyUsd).toLocaleString("fr-FR")} / mois`,
      tokensStr: `${Math.round((totalIn + totalCached + totalOut) / 1000)}k tokens (pic ${(peakCtx / 1000).toFixed(1)}k)`,
      tone,
      rec,
    };
  }, [turnsStr, ctxStr, cacheStr, tier, volStr]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Calculateur FinOps, Context Growth &amp; Prompt Caching d&apos;un Agent</h4>
      <p className="tool-desc">
        Estimez la croissance quadratique des tokens d&apos;entrée au fil des tours ReAct, l&apos;impact financier du{" "}
        <strong>Prompt Caching</strong> et le budget mensuel selon la classe de modèle et le volume de tâches.
      </p>

      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="fin-turns">Tours moyens par tâche (ReAct)</label>
          <select id="fin-turns" value={turnsStr} onChange={(e) => setTurnsStr(e.target.value)}>
            <option value="3">3 tours (tâche simple)</option>
            <option value="8">8 tours (agent standard)</option>
            <option value="15">15 tours (investigation complexe)</option>
            <option value="25">25 tours (agent autonome long)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="fin-ctx">Préfixe initial (System + Schémas MCP)</label>
          <select id="fin-ctx" value={ctxStr} onChange={(e) => setCtxStr(e.target.value)}>
            <option value="2000">2 000 tokens (léger)</option>
            <option value="6000">6 000 tokens (standard ~10 outils)</option>
            <option value="18000">18 000 tokens (lourd ~40 outils MCP)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="fin-cache">Taux de Prompt Cache Hit</label>
          <select id="fin-cache" value={cacheStr} onChange={(e) => setCacheStr(e.target.value)}>
            <option value="0">0 % (Cache cassé / préfixe dynamique)</option>
            <option value="0.5">50 % (Partiel)</option>
            <option value="0.75">75 % (Bien structuré)</option>
            <option value="0.9">90 % (Préfixe stable optimisé)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="fin-tier">Classe de modèle</label>
          <select id="fin-tier" value={tier} onChange={(e) => setTier(e.target.value)}>
            <option value="mini">Rapide / Mini (~0,25 $ / 1M in)</option>
            <option value="mid">Standard / Balanced (~2,50 $ / 1M in)</option>
            <option value="frontier">Frontier / Reasoning (~10 $ / 1M in)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="fin-vol">Volume de tâches / jour</label>
          <select id="fin-vol" value={volStr} onChange={(e) => setVolStr(e.target.value)}>
            <option value="100">100 tâches / jour</option>
            <option value="1000">1 000 tâches / jour</option>
            <option value="10000">10 000 tâches / jour</option>
          </select>
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">Coût Unitaire Estimé</span>
          <span className={`tool-metric-value ${stats.tone}`}>{stats.costTaskStr}</span>
        </div>
        <div>
          <span className="tool-metric-label">Projection Mensuelle (30 j)</span>
          <span className={`tool-metric-value ${stats.tone}`}>{stats.monthlyStr}</span>
        </div>
        <div>
          <span className="tool-metric-label">Volume Tokens / Tâche</span>
          <span className="tool-metric-value">{stats.tokensStr}</span>
        </div>
        <div className="tool-recommendation">{stats.rec}</div>
      </div>
    </div>
  );
}
