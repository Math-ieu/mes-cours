"use client";

import React, { useMemo, useState } from "react";

export function GrcEbiosRmCalculator() {
  const [dep, setDep] = useState("4");
  const [pen, setPen] = useState("3");
  const [mat, setMat] = useState("2");
  const [conf, setConf] = useState("2");
  const [grav, setGrav] = useState("4");
  const [vrai, setVrai] = useState("3");

  const result = useMemo(() => {
    const d = parseFloat(dep) || 1;
    const p = parseFloat(pen) || 1;
    const m = parseFloat(mat) || 1;
    const c = parseFloat(conf) || 1;
    const g = parseInt(grav, 10) || 1;
    const v = parseInt(vrai, 10) || 1;

    const threatScore = (d * p) / (m * c);
    const zone =
      threatScore >= 2.0
        ? "Zone de Danger"
        : threatScore >= 0.8
          ? "Zone de Vigilance"
          : "Zone de Contrôle";
    const zoneTone = threatScore >= 2.0 ? "danger" : threatScore >= 0.8 ? "warn" : "ok";

    const riskMatrix: Record<string, { label: string; tone: string }> = {
      "4-4": { label: "Critique (Inacceptable)", tone: "danger" },
      "4-3": { label: "Critique (Inacceptable)", tone: "danger" },
      "4-2": { label: "Élevé (À réduire)", tone: "warn" },
      "4-1": { label: "Moyen (Sous surveillance)", tone: "warn" },
      "3-4": { label: "Critique (Inacceptable)", tone: "danger" },
      "3-3": { label: "Élevé (À réduire)", tone: "warn" },
      "3-2": { label: "Élevé (À réduire)", tone: "warn" },
      "3-1": { label: "Faible (Acceptable)", tone: "ok" },
      "2-4": { label: "Élevé (À réduire)", tone: "warn" },
      "2-3": { label: "Moyen (Sous surveillance)", tone: "warn" },
      "2-2": { label: "Faible (Acceptable)", tone: "ok" },
      "2-1": { label: "Faible (Acceptable)", tone: "ok" },
      "1-4": { label: "Moyen (Sous surveillance)", tone: "warn" },
      "1-3": { label: "Faible (Acceptable)", tone: "ok" },
      "1-2": { label: "Faible (Acceptable)", tone: "ok" },
      "1-1": { label: "Négligeable", tone: "ok" },
    };

    const risk = riskMatrix[`${g}-${v}`] ?? { label: "Moyen", tone: "warn" };

    let rec =
      "Risque maîtrisé : le socle d'hygiène et la maturité de l'écosystème maintiennent l'exposition sous le seuil d'appétence. Maintenir la veille menaces (A.5.7).";
    if ((g === 4 && v >= 3) || (g === 3 && v === 4)) {
      rec =
        "Homologation refusée en l'état : scénario inacceptable. Exiger des mesures PAC immédiates (bastion PAM/MFA, cloisonnement strict) et réévaluation.";
    } else if (threatScore >= 2.0 || risk.label.includes("Élevé")) {
      rec =
        "Plan d'Amélioration Continue (PAC) obligatoire sous 90 jours : imposer un Plan d'Assurance Sécurité (PAS), réduire la pénétration réseau et exiger ISO 27001 / SOC 2 Type II.";
    } else if (risk.label.includes("Moyen") || threatScore >= 0.8) {
      rec =
        "Risque tolérable sous conditions : suivre la partie prenante en revue TPRM annuelle, activer la détection SIEM sur ses flux et signer l'acceptation résiduelle.";
    }

    return {
      threatScore: `${threatScore.toFixed(2)} / 16`,
      zone,
      zoneTone,
      riskLabel: `${risk.label} (G${g} x V${v})`,
      riskTone: risk.tone,
      rec,
    };
  }, [dep, pen, mat, conf, grav, vrai]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Simulateur EBIOS Risk Manager (Atelier 3 Écosystème et Atelier 5 Risque)</h4>
      <p className="tool-desc">
        Calculez le Niveau de Menace d&apos;une partie prenante et le niveau de risque final dans la matrice Gravité × Vraisemblance de l&apos;ANSSI.
      </p>
      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="ebios-dep">Dépendance (1 à 4)</label>
          <select id="ebios-dep" value={dep} onChange={(e) => setDep(e.target.value)}>
            <option value="4">4: Vitale (Arrêt immédiat sans le tiers)</option>
            <option value="3">3: Forte (Processus critiques)</option>
            <option value="2">2: Modérée (Substitution possible)</option>
            <option value="1">1: Faible (Support secondaire)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="ebios-pen">Pénétration SI (1 à 4)</label>
          <select id="ebios-pen" value={pen} onChange={(e) => setPen(e.target.value)}>
            <option value="4">4: Privilégiée / Admin SI</option>
            <option value="3">3: Accès réseau interne / API</option>
            <option value="2">2: Accès restreint / SAS</option>
            <option value="1">1: Aucune connexion SI</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="ebios-mat">Maturité Cyber du Tiers (1 à 4)</label>
          <select id="ebios-mat" value={mat} onChange={(e) => setMat(e.target.value)}>
            <option value="1">1: Faible (Aucune gouvernance)</option>
            <option value="2">2: Basique (Hygiène partielle)</option>
            <option value="3">3: Élevée (ISO 27001 / SOC 2 Type II)</option>
            <option value="4">4: Exemplaire (SecNumCloud / Audits continus)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="ebios-conf">Confiance (1 à 4)</label>
          <select id="ebios-conf" value={conf} onChange={(e) => setConf(e.target.value)}>
            <option value="1">1: Faible (Aucune visibilité)</option>
            <option value="2">2: Modérée (Clauses standard)</option>
            <option value="3">3: Élevée (PAS signé + Audit droit)</option>
            <option value="4">4: Maximale (Intragroupe / Contrôle continu)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="ebios-grav">Gravité Événement Redouté</label>
          <select id="ebios-grav" value={grav} onChange={(e) => setGrav(e.target.value)}>
            <option value="4">G4: Critique</option>
            <option value="3">G3: Importante</option>
            <option value="2">G2: Limitée</option>
            <option value="1">G1: Négligeable</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="ebios-vrai">Vraisemblance Opérationnelle</label>
          <select id="ebios-vrai" value={vrai} onChange={(e) => setVrai(e.target.value)}>
            <option value="4">V4: Maximale</option>
            <option value="3">V3: Forte</option>
            <option value="2">V2: Significative</option>
            <option value="1">V1: Minime</option>
          </select>
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">Niveau de Menace Atelier 3</span>
          <span className={`tool-metric-value ${result.zoneTone}`}>{result.threatScore}</span>
        </div>
        <div>
          <span className="tool-metric-label">Zone Radar Écosystème</span>
          <span className={`tool-metric-value ${result.zoneTone}`}>{result.zone}</span>
        </div>
        <div>
          <span className="tool-metric-label">Niveau de Risque Atelier 5</span>
          <span className={`tool-metric-value ${result.riskTone}`}>{result.riskLabel}</span>
        </div>
        <div className="tool-recommendation">{result.rec}</div>
      </div>
    </div>
  );
}

export function GrcIsoAuditCalculator() {
  const [staff, setStaff] = useState("65");
  const [complex, setComplex] = useState("1.0");
  const [docsPct, setDocsPct] = useState("85");
  const [soaPct, setSoaPct] = useState("75");

  const result = useMemo(() => {
    const STAFF_BASE: Record<string, number> = {
      "25": 5.0,
      "65": 7.5,
      "175": 10.5,
      "500": 14.0,
      "1000": 18.0,
    };
    const base = STAFF_BASE[staff] ?? 7.5;
    const factor = parseFloat(complex) || 1.0;
    const dPct = Math.max(0, Math.min(100, parseInt(docsPct, 10) || 0));
    const sPct = Math.max(0, Math.min(100, parseInt(soaPct, 10) || 0));

    const totalInitial = Math.round(base * factor * 2) / 2;
    const survDays = Math.max(1.5, Math.round((totalInitial / 3.0) * 2) / 2);
    const readiness = Math.round(dPct * 0.45 + sPct * 0.55);

    let advice = "";
    let tone = "warn";
    if (dPct < 100 && readiness < 80) {
      tone = "danger";
      advice =
        "Non prêt pour Stage 1 : documents obligatoires incomplets (Périmètre 4.3, SoA 6.1.3 d, Audit Interne 9.2 ou Revue de Direction 9.3).";
    } else if (readiness >= 90 && dPct >= 95) {
      tone = "ok";
      advice =
        "Feu vert certification (Go Stage 2) : maturité documentaire et technique solide. Finalisez la triangulation des preuves A.8.x.";
    } else if (readiness >= 75) {
      tone = "warn";
      advice =
        "Vigilance Stage 2 : dossier Stage 1 recevable mais des écarts Annexe A risquent de générer des Non-Conformités Mineures.";
    } else {
      tone = "warn";
      advice =
        "Phase d'implémentation active : terminez le déploiement SoA et planifiez l'audit interne au moins 6 semaines avant Stage 2.";
    }

    return {
      totalInitial: `${totalInitial.toFixed(1)} J/H`,
      survDays: `${survDays.toFixed(1)} J/H / an`,
      readiness: `${readiness} %`,
      tone,
      advice,
    };
  }, [staff, complex, docsPct, soaPct]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Simulateur de Charge d&apos;Audit ISO/IEC 27006 et Indice de Préparation SMSI</h4>
      <p className="tool-desc">
        Estimez le nombre de jours-hommes d&apos;audit initial (Stage 1 + Stage 2) et annuel de surveillance selon les tables ISO/IEC 27006.
      </p>
      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="iso-staff">Effectif dans le Périmètre SMSI</label>
          <select id="iso-staff" value={staff} onChange={(e) => setStaff(e.target.value)}>
            <option value="25">1 à 25 collaborateurs</option>
            <option value="65">26 à 65 collaborateurs</option>
            <option value="175">66 à 175 collaborateurs</option>
            <option value="500">176 à 500 collaborateurs</option>
            <option value="1000">501 à 1 000+ collaborateurs</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="iso-complex">Complexité Technologique et Sites</label>
          <select id="iso-complex" value={complex} onChange={(e) => setComplex(e.target.value)}>
            <option value="0.85">Réduite (SaaS mono-site homogène)</option>
            <option value="1.0">Standard (SI hybride classique)</option>
            <option value="1.2">Élevée (Multi-sites / Cloud distribué)</option>
            <option value="1.4">Critique (HDS / DORA / Infogérance multiple)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="iso-docs">Complétude Clauses 4 à 10 (%)</label>
          <input
            id="iso-docs"
            type="number"
            min={0}
            max={100}
            value={docsPct}
            onChange={(e) => setDocsPct(e.target.value)}
          />
        </div>
        <div className="tool-field">
          <label htmlFor="iso-soa">Implémentation SoA Annexe A (%)</label>
          <input
            id="iso-soa"
            type="number"
            min={0}
            max={100}
            value={soaPct}
            onChange={(e) => setSoaPct(e.target.value)}
          />
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">Audit Initial (Stage 1 + 2)</span>
          <span className="tool-metric-value">{result.totalInitial}</span>
        </div>
        <div>
          <span className="tool-metric-label">Surveillance (Années 1 et 2)</span>
          <span className="tool-metric-value">{result.survDays}</span>
        </div>
        <div>
          <span className="tool-metric-label">Indice de Préparation</span>
          <span className={`tool-metric-value ${result.tone}`}>{result.readiness}</span>
        </div>
        <div className="tool-recommendation">{result.advice}</div>
      </div>
    </div>
  );
}
