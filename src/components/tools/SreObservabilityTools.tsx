"use client";

import React, { useMemo, useState } from "react";

function formatDurationMinutes(mins: number): string {
  if (mins >= 60) {
    const h = Math.floor(mins / 60);
    const m = Math.round(mins % 60);
    return `${h} h ${m} min`;
  }
  if (mins >= 1) {
    const m = Math.floor(mins);
    const s = Math.round((mins - m) * 60);
    return `${m} min ${s} s`;
  }
  return `${(mins * 60).toFixed(1)} s`;
}

export function SreSloBudgetCalculator() {
  const [sloStr, setSloStr] = useState("99.9");
  const [windowDaysStr, setWindowDaysStr] = useState("30");
  const [depsStr, setDepsStr] = useState("3");
  const [errRateStr, setErrRateStr] = useState("0.5");

  const calc = useMemo(() => {
    const slo = parseFloat(sloStr);
    const days = parseInt(windowDaysStr, 10);
    const deps = parseInt(depsStr, 10);
    const obsErrPct = parseFloat(errRateStr);

    const allowedErrPct = 100 - slo;
    const budgetMins = days * 24 * 60 * (allowedErrPct / 100);
    const compositeSlo = Math.pow(slo / 100, deps) * 100;
    const burnRate = allowedErrPct > 0 ? obsErrPct / allowedErrPct : 0;
    const hoursToExhaust = burnRate > 0 ? (days * 24) / burnRate : Infinity;

    let tone: "ok" | "warn" | "danger" = "ok";
    let rec =
      "Consommation nominale du budget d'erreur : continuez les déploiements continus tout en surveillant les tendances p99.";

    if (burnRate >= 14.4) {
      tone = "danger";
      rec = `ALERTE PAGE CRITIQUE (Burn Rate ${burnRate.toFixed(1)}×) : le budget mensuel serait épuisé en ${hoursToExhaust.toFixed(1)} h ! Déclenchez l'astreinte (SEV1/SEV2) et envisagez un rollback immédiat.`;
    } else if (burnRate >= 6) {
      tone = "danger";
      rec = `ALERTE PAGE RAPIDE (Burn Rate ${burnRate.toFixed(1)}×) : épuisement total en ${(hoursToExhaust / 24).toFixed(1)} jours. Escaladez à l'astreinte et gelez les changements risqués.`;
    } else if (burnRate >= 1) {
      tone = "warn";
      rec = `Budget consommé plus vite que prévu (${burnRate.toFixed(1)}×). Ouvrez un ticket prioritaire (sans réveiller l'astreinte la nuit) et priorisez la fiabilité au prochain sprint.`;
    }

    return {
      budgetStr: formatDurationMinutes(budgetMins),
      compositeStr: `${compositeSlo.toFixed(3)} % (${deps} en série)`,
      burnStr: `${burnRate.toFixed(2)}× (${
        Number.isFinite(hoursToExhaust)
          ? hoursToExhaust < 48
            ? `épuisement en ${hoursToExhaust.toFixed(1)} h`
            : `épuisement en ${(hoursToExhaust / 24).toFixed(1)} j`
          : "sain"
      })`,
      tone,
      rec,
    };
  }, [sloStr, windowDaysStr, depsStr, errRateStr]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Calculateur SLO, Error Budget, SLA Composé &amp; Burn Rate</h4>
      <p className="tool-desc">
        Calculez instantanément votre budget d&apos;erreur en temps d&apos;indisponibilité, l&apos;impact des
        dépendances critiques en série (<code>A^N</code>) et la vitesse de consommation (Burn Rate).
      </p>

      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="slo-target">Objectif SLO cible</label>
          <select id="slo-target" value={sloStr} onChange={(e) => setSloStr(e.target.value)}>
            <option value="99">99,0 % (2 nines)</option>
            <option value="99.5">99,5 %</option>
            <option value="99.9">99,9 % (3 nines — standard API)</option>
            <option value="99.95">99,95 %</option>
            <option value="99.99">99,99 % (4 nines — critique)</option>
            <option value="99.999">99,999 % (5 nines — extrême)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="slo-window">Fenêtre glissante</label>
          <select id="slo-window" value={windowDaysStr} onChange={(e) => setWindowDaysStr(e.target.value)}>
            <option value="7">7 jours</option>
            <option value="28">28 jours (4 semaines)</option>
            <option value="30">30 jours (mensuel)</option>
            <option value="90">90 jours (trimestriel)</option>
            <option value="365">365 jours (annuel)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="slo-deps">Dépendances critiques en série (N)</label>
          <select id="slo-deps" value={depsStr} onChange={(e) => setDepsStr(e.target.value)}>
            <option value="1">1 (Service autonome)</option>
            <option value="2">2 dépendances</option>
            <option value="3">3 dépendances (Gateway + App + DB)</option>
            <option value="5">5 dépendances</option>
            <option value="10">10 microservices synchrones</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="slo-err">Taux d&apos;erreur observé actuel</label>
          <select id="slo-err" value={errRateStr} onChange={(e) => setErrRateStr(e.target.value)}>
            <option value="0.02">0,02 % (Nominal)</option>
            <option value="0.1">0,10 % (Dégradation lente)</option>
            <option value="0.5">0,50 % (Incident modéré)</option>
            <option value="1.5">1,50 % (Incident majeur — 15× sur 99,9 %)</option>
            <option value="5">5,00 % (Panne sévère)</option>
          </select>
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">Error Budget Alloué</span>
          <span className="tool-metric-value">{calc.budgetStr}</span>
        </div>
        <div>
          <span className="tool-metric-label">Disponibilité Composée (A^N)</span>
          <span className="tool-metric-value">{calc.compositeStr}</span>
        </div>
        <div>
          <span className="tool-metric-label">Burn Rate &amp; Épuisement</span>
          <span className={`tool-metric-value ${calc.tone}`}>{calc.burnStr}</span>
        </div>
        <div className="tool-recommendation">{calc.rec}</div>
      </div>
    </div>
  );
}

export function SreAlertBurnRateConfigurator() {
  const [sev, setSev] = useState("fast");
  const [signal, setSignal] = useState("symptom");
  const [runbook, setRunbook] = useState("yes");

  const cfg = useMemo(() => {
    const presets: Record<
      string,
      {
        windows: string;
        burn: string;
        action: string;
        promql: string;
        tone: "ok" | "warn" | "danger";
      }
    > = {
      fast: {
        windows: "Longue 1 h + Courte 5 min (2 % du budget 30 j)",
        burn: "14,4× (épuisement total en 2 jours)",
        action: "Page immédiate (PagerDuty / Opsgenie SEV1-2)",
        promql: "slo:error_ratio:rate1h > (14.4 * 0.001) and slo:error_ratio:rate5m > (14.4 * 0.001)",
        tone: "danger",
      },
      medium: {
        windows: "Longue 6 h + Courte 30 min (5 % du budget 30 j)",
        burn: "6× (épuisement total en 5 jours)",
        action: "Page astreinte (SEV2)",
        promql: "slo:error_ratio:rate6h > (6 * 0.001) and slo:error_ratio:rate30m > (6 * 0.001)",
        tone: "warn",
      },
      slow: {
        windows: "Longue 3 j + Courte 6 h (10 % du budget 30 j)",
        burn: "1× (consommation lente continue)",
        action: "Ticket asynchrone / Slack (heures ouvrées, jamais de page nocturne)",
        promql: "slo:error_ratio:rate3d > (1 * 0.001) and slo:error_ratio:rate6h > (1 * 0.001)",
        tone: "ok",
      },
    };

    const p = presets[sev] ?? presets.fast;
    let rec = `Règle MWMBR optimale (double fenêtre anti-faux-positifs) : la fenêtre courte garantit une résolution rapide dès que l'incident est corrigé.`;
    let tone = p.tone;

    if (signal === "cause") {
      tone = "warn";
      rec =
        "ANTI-PATTERN FATIGUE D'ALERTE : ne déclenchez pas une page d'astreinte sur une cause interne (CPU > 80 %, RAM > 85 %) si les SLI utilisateurs sont verts. Gardez les causes sur les tableaux de bord de diagnostic !";
    } else if (runbook === "no") {
      tone = "warn";
      rec =
        "ALERTE NON ACTIONNABLE : toute alerte réveillant un ingénieur doit impérativement référencer un Runbook testé indiquant le diagnostic immédiat et la mitigation (rollback, failover, scale).";
    }

    return { ...p, tone, rec };
  }, [sev, signal, runbook]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Configurateur Alerting Multi-Window Burn Rate (MWMBR) &amp; Anti-Fatigue</h4>
      <p className="tool-desc">
        Générez une règle d&apos;alerting Google SRE Multi-Window Multi-Burn-Rate (pour un SLO 99,9 %) et évaluez son
        risque de fatigue d&apos;astreinte.
      </p>

      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="alert-sev">Vitesse de consommation ciblée</label>
          <select id="alert-sev" value={sev} onChange={(e) => setSev(e.target.value)}>
            <option value="fast">Brûlage rapide (2 % budget en 1 h — Page critique)</option>
            <option value="medium">Brûlage moyen (5 % budget en 6 h — Page)</option>
            <option value="slow">Brûlage lent (10 % budget en 3 j — Ticket)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="alert-signal">Nature du signal surveillé</label>
          <select id="alert-signal" value={signal} onChange={(e) => setSignal(e.target.value)}>
            <option value="symptom">Symptôme utilisateur (SLI 5xx / latence p99)</option>
            <option value="cause">Cause interne (CPU &gt; 80 % / Load / GC)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="alert-runbook">Runbook actionnable attaché</label>
          <select id="alert-runbook" value={runbook} onChange={(e) => setRunbook(e.target.value)}>
            <option value="yes">Oui (mitigation documentée et testée)</option>
            <option value="no">Non (alerte purement informative)</option>
          </select>
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">Fenêtres &amp; Burn Rate</span>
          <span className={`tool-metric-value ${cfg.tone}`}>
            {cfg.windows} · {cfg.burn}
          </span>
        </div>
        <div>
          <span className="tool-metric-label">Routage Alertmanager</span>
          <span className="tool-metric-value">{cfg.action}</span>
        </div>
        <div>
          <span className="tool-metric-label">Expression PromQL (SLO 99,9 %)</span>
          <span className="tool-metric-value" style={{ fontFamily: "var(--font-mono)", fontSize: "0.86rem" }}>
            {cfg.promql}
          </span>
        </div>
        <div className="tool-recommendation">{cfg.rec}</div>
      </div>
    </div>
  );
}
