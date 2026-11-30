"use client";

import React, { useMemo, useState } from "react";

export function AppSecVulnTriageCalculator() {
  const [cvss, setCvss] = useState("9.8");
  const [epss, setEpss] = useState("0.85");
  const [exposure, setExposure] = useState("internet-public");
  const [dataTier, setDataTier] = useState("tier1");

  const result = useMemo(() => {
    const baseScore = (parseFloat(cvss) / 10) * 45;
    const epssScore = parseFloat(epss) * 40;
    const expFactor =
      exposure === "internet-public"
        ? 1.15
        : exposure === "internet-waf"
          ? 0.9
          : exposure === "internal"
            ? 0.65
            : 0.15;
    const tierBonus = dataTier === "tier1" ? 15 : dataTier === "tier2" ? 7 : 0;
    const totalRisk = Math.min(100, Math.max(5, Math.round((baseScore + epssScore) * expFactor + tierBonus)));

    if (totalRisk >= 80) {
      return {
        totalRisk,
        prio: "P0: Urgence",
        sla: "< 24 heures",
        tone: "danger",
        rec: "Exploitation critique imminente : activer immédiatement une règle WAAP ou NetworkPolicy d'isolation et déployer un hotfix signé sous 24 heures.",
      };
    }
    if (totalRisk >= 60) {
      return {
        totalRisk,
        prio: "P1: Critique",
        sla: "< 7 jours",
        tone: "warn",
        rec: "Risque élevé : planifier un correctif prioritaire dans la semaine en cours et vérifier les journaux SIEM/eBPF pour toute tentative de reconnaissance.",
      };
    }
    if (totalRisk >= 35) {
      return {
        totalRisk,
        prio: "P2: Normal",
        sla: "< 30 jours",
        tone: "ok",
        rec: "Risque modéré : intégrer le correctif ou la montée de version dans le sprint courant sans interrompre les déploiements métier.",
      };
    }
    return {
      totalRisk,
      prio: "P3: Backlog",
      sla: "< 90 jours",
      tone: "ok",
      rec: "Risque résiduel faible : probabilité d'exploitation basse (EPSS < 1 %) et exposition limitée. Traiter via mises à jour automatisées.",
    };
  }, [cvss, epss, exposure, dataTier]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Calculateur de Triage et SLA de Remédiation (CVSS + EPSS + VEX)</h4>
      <p className="tool-desc">
        Croisez la sévérité technique CVSS, la probabilité d&apos;exploitation EPSS, l&apos;atteignabilité VEX et la criticité métier de l&apos;actif.
      </p>
      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="vuln-cvss">Sévérité Technique (CVSS)</label>
          <select id="vuln-cvss" value={cvss} onChange={(e) => setCvss(e.target.value)}>
            <option value="9.8">9.8: Critique (RCE / SQLi / Auth Bypass)</option>
            <option value="8.1">8.1: Élevé (SSRF / BOLA / Path Traversal)</option>
            <option value="6.5">6.5: Moyen (XSS Stocké / CSRF / DoS)</option>
            <option value="3.7">3.7: Faible (Info Leak / Header manquant)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="vuln-epss">Probabilité d&apos;Exploitation (EPSS)</label>
          <select id="vuln-epss" value={epss} onChange={(e) => setEpss(e.target.value)}>
            <option value="0.85">0.85: Exploitation active (CISA KEV)</option>
            <option value="0.35">0.35: Probabilité élevée (~35 %, PoC public)</option>
            <option value="0.08">0.08: Probabilité modérée (~8 %)</option>
            <option value="0.005">0.005: Bruit de fond (&lt; 1 %)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="vuln-exposure">Exposition et Atteignabilité (VEX)</label>
          <select id="vuln-exposure" value={exposure} onChange={(e) => setExposure(e.target.value)}>
            <option value="internet-public">Exposé sur Internet public sans WAF</option>
            <option value="internet-waf">Exposé derrière WAAP + Authentification</option>
            <option value="internal">Service interne isolé (NetworkPolicy)</option>
            <option value="unreachable">Code non appelé (VEX Not Affected)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="vuln-data">Criticité Métier de l&apos;Actif</label>
          <select id="vuln-data" value={dataTier} onChange={(e) => setDataTier(e.target.value)}>
            <option value="tier1">Tier-1 : Bancaire / Secrets / PII Critiques</option>
            <option value="tier2">Tier-2 : Application Métier Standard</option>
            <option value="tier3">Tier-3 : Outil Interne / Environnement Dev</option>
          </select>
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">Score de Risque Global</span>
          <span className={`tool-metric-value ${result.tone}`}>{result.totalRisk} / 100</span>
        </div>
        <div>
          <span className="tool-metric-label">Priorité de Triage</span>
          <span className={`tool-metric-value ${result.tone}`}>{result.prio}</span>
        </div>
        <div>
          <span className="tool-metric-label">SLA de Remédiation</span>
          <span className="tool-metric-value">{result.sla}</span>
        </div>
        <div className="tool-recommendation">{result.rec}</div>
      </div>
    </div>
  );
}

export function AppSecShiftLeftRoiCalculator() {
  const [devs, setDevs] = useState("50");
  const [stage, setStage] = useState("prod");
  const [deploys, setDeploys] = useState("20");
  const [vulns, setVulns] = useState("12");

  const result = useMemo(() => {
    const stageMetrics: Record<string, { costPerVuln: number; mttr: string }> = {
      prod: { costPerVuln: 4200, mttr: "18 jours" },
      pentest: { costPerVuln: 1650, mttr: "7 jours" },
      ci: { costPerVuln: 480, mttr: "4 heures" },
      ide: { costPerVuln: 140, mttr: "25 minutes" },
    };
    const dCount = parseInt(devs, 10) || 50;
    const depCount = Math.max(1, parseInt(deploys, 10) || 20);
    const vCount = Math.max(1, parseInt(vulns, 10) || 12);

    const cur = stageMetrics[stage] ?? stageMetrics.prod;
    const target = stageMetrics.ide;
    const scaleFactor = 1.0 + Math.min(0.6, dCount / 1000 + depCount / 500);
    const monthlyCost = Math.round(vCount * cur.costPerVuln * scaleFactor);
    const targetMonthly = Math.round(vCount * target.costPerVuln * scaleFactor);
    const annualSavings = Math.max(0, (monthlyCost - targetMonthly) * 12);
    const fmtEuro = (n: number) => `${n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} EUR`;

    const tip =
      stage === "prod"
        ? "Découverte en production : mobilise SRE, AppSec et Devs en urgence. Intégrer Gitleaks, Semgrep et Trivy sur les Pull Requests réduit ce coût de plus de 85 %."
        : stage === "pentest"
          ? "Attendre le pentest crée un goulot d'étranglement avant la release. Basculer SAST et SCA dans la CI ramène le MTTR de 7 jours à 4 heures."
          : stage === "ci"
            ? "Pipeline CI/CD mature. Ajoutez les hooks pre-commit Gitleaks et l'extension IDE Semgrep pour corriger les failles avant le git push."
            : "Architecture Shift-Left optimale : concentrez les efforts sur le filtrage d'atteignabilité (VEX) et les invariants runtime eBPF.";

    return {
      monthlyCost: fmtEuro(monthlyCost),
      annualSavings: stage === "ide" ? "Optimisé (Max)" : `${fmtEuro(annualSavings)} / an`,
      mttr: cur.mttr,
      tip,
    };
  }, [devs, stage, deploys, vulns]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Simulateur de ROI Shift-Left et Temps Moyen de Remédiation (MTTR)</h4>
      <p className="tool-desc">
        Estimez le coût mensuel de traitement de la dette de sécurité et les économies générées par la détection précoce en IDE et CI/CD.
      </p>
      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="roi-devs">Taille de l&apos;Équipe d&apos;Ingénierie</label>
          <select id="roi-devs" value={devs} onChange={(e) => setDevs(e.target.value)}>
            <option value="15">15 développeurs (Startup / Scale-up)</option>
            <option value="50">50 développeurs (ETI / PME Tech)</option>
            <option value="150">150 développeurs (Plateforme SaaS)</option>
            <option value="500">500 développeurs (Banque / Grand Groupe)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="roi-stage">Phase de Détection Actuelle</label>
          <select id="roi-stage" value={stage} onChange={(e) => setStage(e.target.value)}>
            <option value="prod">En Production / Incident</option>
            <option value="pentest">Pentest Annuel / Staging</option>
            <option value="ci">Pipeline CI/CD sur Pull Request</option>
            <option value="ide">Shift-Left Complet (IDE + Pre-commit + CI)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="roi-deploys">Déploiements par Mois</label>
          <input
            id="roi-deploys"
            type="number"
            min={1}
            max={2000}
            value={deploys}
            onChange={(e) => setDeploys(e.target.value)}
          />
        </div>
        <div className="tool-field">
          <label htmlFor="roi-vulns">Vulnérabilités Détectées / Mois</label>
          <input
            id="roi-vulns"
            type="number"
            min={1}
            max={500}
            value={vulns}
            onChange={(e) => setVulns(e.target.value)}
          />
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">Coût Mensuel Actuel</span>
          <span className="tool-metric-value warn">{result.monthlyCost}</span>
        </div>
        <div>
          <span className="tool-metric-label">Économie Annuelle Potentielle</span>
          <span className="tool-metric-value ok">{result.annualSavings}</span>
        </div>
        <div>
          <span className="tool-metric-label">MTTR Estimé</span>
          <span className="tool-metric-value">{result.mttr}</span>
        </div>
        <div className="tool-recommendation">{result.tip}</div>
      </div>
    </div>
  );
}
