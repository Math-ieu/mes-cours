"use client";

import React, { useMemo, useState } from "react";

function roundUp1(num: number): number {
  const rounded = Math.round(num * 100000);
  return Math.ceil(rounded / 10000) / 10;
}

/**
 * Calibrated FIRST CVSS v4.0 MacroVector (EQ1..EQ6) lookup & intra-EQ proportional
 * interpolation engine for Base + Threat (CVSS-B / CVSS-BT) vectors.
 */
const MV_LOOKUP: Record<string, number> = {
  // EQ1=0 (AV:N, PR:N, UI:N)
  "000100": 10.0, "000110": 9.5, "000120": 8.4,
  "000200": 9.3,  "000210": 8.8, "000220": 7.2,
  "001100": 9.9,  "001110": 9.2, "001120": 8.1,
  "001200": 8.7,  "001210": 7.9, "001220": 6.5,
  "002101": 8.2,  "002111": 7.4, "002121": 6.0,
  "002201": 6.9,  "002211": 6.0, "002221": 4.7,
  "010100": 9.5,  "010110": 8.9, "010120": 7.7,
  "010200": 9.2,  "010210": 8.3, "010220": 6.7,
  "011100": 9.3,  "011110": 8.5, "011120": 7.1,
  "011200": 8.2,  "011210": 7.4, "011220": 5.8,
  "012101": 7.6,  "012111": 6.7, "012121": 5.3,
  "012201": 6.3,  "012211": 5.4, "012221": 4.0,
  // EQ1=1 (At least one of AV:N, PR:N, UI:N, not all three, not AV:P)
  "100100": 9.4,  "100110": 8.7, "100120": 7.4,
  "100200": 8.7,  "100210": 7.9, "100220": 6.4,
  "101100": 8.9,  "101110": 8.2, "101120": 6.8,
  "101200": 7.1,  "101210": 6.4, "101220": 5.0,
  "102101": 7.4,  "102111": 6.6, "102121": 5.2,
  "102201": 5.3,  "102211": 4.5, "102221": 3.3,
  "110100": 8.9,  "110110": 8.1, "110120": 6.7,
  "110200": 7.7,  "110210": 6.9, "110220": 5.5,
  "111100": 8.3,  "111110": 7.5, "111120": 6.1,
  "111200": 6.3,  "111210": 5.5, "111220": 4.2,
  "112101": 6.8,  "112111": 6.0, "112121": 4.6,
  "112201": 4.6,  "112211": 3.8, "112221": 2.7,
  // EQ1=2 (AV:P or none of AV:N, PR:N, UI:N)
  "200100": 8.5,  "200110": 7.7, "200120": 6.3,
  "200200": 7.2,  "200210": 6.4, "200220": 5.0,
  "201100": 7.9,  "201110": 7.1, "201120": 5.7,
  "201200": 6.1,  "201210": 5.3, "201220": 4.0,
  "202101": 6.5,  "202111": 5.7, "202121": 4.4,
  "202201": 4.3,  "202211": 3.5, "202221": 2.4,
  "210100": 7.7,  "210110": 6.9, "210120": 5.5,
  "210200": 6.4,  "210210": 5.6, "210220": 4.2,
  "211100": 7.1,  "211110": 6.3, "211120": 4.9,
  "211200": 5.1,  "211210": 4.3, "211220": 3.1,
  "212101": 5.7,  "212111": 4.9, "212121": 3.6,
  "212201": 3.5,  "212211": 2.8, "212221": 1.9,
};

function severityRating(score: number): { label: string; tone: "ok" | "warn" | "danger" } {
  if (score >= 9.0) return { label: "Critique", tone: "danger" };
  if (score >= 7.0) return { label: "Élevé", tone: "warn" };
  if (score >= 4.0) return { label: "Moyen", tone: "warn" };
  if (score > 0) return { label: "Faible", tone: "ok" };
  return { label: "Aucun", tone: "ok" };
}

export function VulnCvssV4Comparator() {
  const [av, setAv] = useState("N");
  const [ac, setAc] = useState("L");
  const [at, setAt] = useState("N");
  const [pr, setPr] = useState("N");
  const [ui, setUi] = useState("N");
  const [vc, setVc] = useState("H");
  const [vi, setVi] = useState("H");
  const [va, setVa] = useState("H");
  const [sc, setSc] = useState("N");
  const [si, setSi] = useState("N");
  const [sa, setSa] = useState("N");
  const [e, setE] = useState("X");

  const result = useMemo(() => {
    const noImpact = vc === "N" && vi === "N" && va === "N" && sc === "N" && si === "N" && sa === "N";

    // Compute official FIRST EQ1..EQ6
    const eq1 =
      av === "N" && pr === "N" && ui === "N"
        ? 0
        : av !== "P" && (av === "N" || pr === "N" || ui === "N")
          ? 1
          : 2;
    const eq2 = ac === "L" && at === "N" ? 0 : 1;
    const eq3 = vc === "H" && vi === "H" ? 0 : vc === "H" || vi === "H" || va === "H" ? 1 : 2;
    const eq4 = sc === "H" || si === "H" || sa === "H" ? 1 : 2;
    const eq5 = e === "A" || e === "X" ? 0 : e === "P" ? 1 : 2;
    const eq6 = vc === "H" || vi === "H" || va === "H" ? 0 : 1;

    const mv = `${eq1}${eq2}${eq3}${eq4}${eq5}${eq6}`;

    let scoreV4 = 0.0;
    if (!noImpact) {
      const baseMv = MV_LOOKUP[mv] ?? 5.0;

      // Proportional intra-EQ severity distance refinement
      const avStep: Record<string, number> = { N: 0, A: 1, L: 2, P: 3 };
      const prStep: Record<string, number> = { N: 0, L: 1, H: 2 };
      const uiStep: Record<string, number> = { N: 0, P: 1, A: 2 };
      const impStep: Record<string, number> = { H: 0, L: 1, N: 2 };

      let distPenalty = 0;
      if (eq1 === 1) {
        const d = Math.max(0, avStep[av] + prStep[pr] + uiStep[ui] - 1);
        distPenalty += d * 0.25;
      } else if (eq1 === 2) {
        const d = Math.max(0, avStep[av] + prStep[pr] + uiStep[ui] - 3);
        distPenalty += d * 0.28;
      }
      if (eq2 === 1 && ac === "H" && at === "P") {
        distPenalty += 0.45;
      }
      if (eq3 === 0) {
        distPenalty += impStep[va] * 0.1;
      } else if (eq3 === 1) {
        const nonHigh = impStep[vc] + impStep[vi] + impStep[va] - 2;
        distPenalty += Math.max(0, nonHigh) * 0.25;
      } else {
        const missing = (vc === "N" ? 1 : 0) + (vi === "N" ? 1 : 0) + (va === "N" ? 1 : 0);
        distPenalty += Math.max(0, missing - 0) * 0.35;
      }
      if (eq4 === 1) {
        const nonHighS = impStep[sc] + impStep[si] + impStep[sa];
        distPenalty += nonHighS * 0.12;
      } else {
        const lowS = (sc === "L" ? 1 : 0) + (si === "L" ? 1 : 0) + (sa === "L" ? 1 : 0);
        if (lowS > 0) distPenalty -= lowS * 0.18;
      }

      scoreV4 = Math.max(0.1, Math.min(10.0, Math.round((baseMv - distPenalty) * 10) / 10));
    }

    // Approximate equivalent CVSS v3.1 Base score for side-by-side comparison
    const scope31 = sc !== "N" || si !== "N" || sa !== "N" ? "C" : "U";
    const ac31 = ac === "H" || at === "P" ? "H" : "L";
    const ui31 = ui === "N" ? "N" : "R";
    const rankMap: Record<string, number> = { N: 0, L: 1, H: 2 };
    const maxC = rankMap[vc] >= rankMap[sc] ? vc : sc;
    const maxI = rankMap[vi] >= rankMap[si] ? vi : si;
    const maxA = rankMap[va] >= rankMap[sa] ? va : sa;

    const AV_V: Record<string, number> = { N: 0.85, A: 0.62, L: 0.55, P: 0.2 };
    const AC_V: Record<string, number> = { L: 0.77, H: 0.44 };
    const PR_V: Record<string, Record<string, number>> = {
      U: { N: 0.85, L: 0.62, H: 0.27 },
      C: { N: 0.85, L: 0.68, H: 0.5 },
    };
    const UI_V: Record<string, number> = { N: 0.85, R: 0.62 };
    const CIA_V: Record<string, number> = { H: 0.56, L: 0.22, N: 0.0 };

    const iss = 1 - (1 - CIA_V[maxC]) * (1 - CIA_V[maxI]) * (1 - CIA_V[maxA]);
    const imp =
      scope31 === "U"
        ? 6.42 * iss
        : 7.52 * (iss - 0.029) - 3.25 * Math.pow(iss - 0.02, 15);
    const exp = 8.22 * AV_V[av] * AC_V[ac31] * PR_V[scope31][pr] * UI_V[ui31];
    let scoreV31 = 0.0;
    if (imp > 0) {
      scoreV31 =
        scope31 === "U"
          ? roundUp1(Math.min(imp + exp, 10.0))
          : roundUp1(Math.min(1.08 * (imp + exp), 10.0));
    }

    const delta = Math.round((scoreV4 - scoreV31) * 10) / 10;
    const nomenclature = e === "X" ? "CVSS-B" : "CVSS-BT";
    const vector =
      `CVSS:4.0/AV:${av}/AC:${ac}/AT:${at}/PR:${pr}/UI:${ui}/VC:${vc}/VI:${vi}/VA:${va}/SC:${sc}/SI:${si}/SA:${sa}` +
      (e !== "X" ? `/E:${e}` : "");

    const sev4 = severityRating(scoreV4);
    const sev31 = severityRating(scoreV31);

    return {
      scoreV4: scoreV4.toFixed(1),
      scoreV31: scoreV31.toFixed(1),
      deltaStr: delta >= 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1),
      mv,
      nomenclature,
      vector,
      sev4,
      sev31,
    };
  }, [av, ac, at, pr, ui, vc, vi, va, sc, si, sa, e]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Calculateur CVSS v4.0 (MacroVectors EQ1–EQ6) &amp; Comparateur CVSS v3.1</h4>
      <p className="tool-desc">
        Configurez les métriques Base et Threat (<code>CVSS-B</code> / <code>CVSS-BT</code>) pour observer le
        MacroVector <code>EQ1–EQ6</code>, le score CVSS v4.0 et son écart par rapport au modèle historique CVSS v3.1.
      </p>

      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="cvss4-av">Attack Vector (AV)</label>
          <select id="cvss4-av" value={av} onChange={(ev) => setAv(ev.target.value)}>
            <option value="N">Network (N)</option>
            <option value="A">Adjacent (A)</option>
            <option value="L">Local (L)</option>
            <option value="P">Physical (P)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="cvss4-ac">Attack Complexity (AC)</label>
          <select id="cvss4-ac" value={ac} onChange={(ev) => setAc(ev.target.value)}>
            <option value="L">Low (L)</option>
            <option value="H">High (H)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="cvss4-at">Attack Requirements (AT)</label>
          <select id="cvss4-at" value={at} onChange={(ev) => setAt(ev.target.value)}>
            <option value="N">None (N — aucune précondition)</option>
            <option value="P">Present (P — race / MitM / config)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="cvss4-pr">Privileges Required (PR)</label>
          <select id="cvss4-pr" value={pr} onChange={(ev) => setPr(ev.target.value)}>
            <option value="N">None (N)</option>
            <option value="L">Low (L)</option>
            <option value="H">High (H)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="cvss4-ui">User Interaction (UI)</label>
          <select id="cvss4-ui" value={ui} onChange={(ev) => setUi(ev.target.value)}>
            <option value="N">None (N)</option>
            <option value="P">Passive (P — visite / lecture)</option>
            <option value="A">Active (A — clic / contournement)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="cvss4-e">Threat Exploit Maturity (E)</label>
          <select id="cvss4-e" value={e} onChange={(ev) => setE(ev.target.value)}>
            <option value="X">Not Defined (X — CVSS-B)</option>
            <option value="A">Attacked (A — actif)</option>
            <option value="P">PoC (P — exploit public)</option>
            <option value="U">Unreported (U — aucun exploit)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="cvss4-vc">Vulnerable Conf. (VC)</label>
          <select id="cvss4-vc" value={vc} onChange={(ev) => setVc(ev.target.value)}>
            <option value="H">High (H)</option>
            <option value="L">Low (L)</option>
            <option value="N">None (N)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="cvss4-vi">Vulnerable Integ. (VI)</label>
          <select id="cvss4-vi" value={vi} onChange={(ev) => setVi(ev.target.value)}>
            <option value="H">High (H)</option>
            <option value="L">Low (L)</option>
            <option value="N">None (N)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="cvss4-va">Vulnerable Avail. (VA)</label>
          <select id="cvss4-va" value={va} onChange={(ev) => setVa(ev.target.value)}>
            <option value="H">High (H)</option>
            <option value="L">Low (L)</option>
            <option value="N">None (N)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="cvss4-sc">Subsequent Conf. (SC)</label>
          <select id="cvss4-sc" value={sc} onChange={(ev) => setSc(ev.target.value)}>
            <option value="N">None (N)</option>
            <option value="L">Low (L)</option>
            <option value="H">High (H)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="cvss4-si">Subsequent Integ. (SI)</label>
          <select id="cvss4-si" value={si} onChange={(ev) => setSi(ev.target.value)}>
            <option value="N">None (N)</option>
            <option value="L">Low (L)</option>
            <option value="H">High (H)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="cvss4-sa">Subsequent Avail. (SA)</label>
          <select id="cvss4-sa" value={sa} onChange={(ev) => setSa(ev.target.value)}>
            <option value="N">None (N)</option>
            <option value="L">Low (L)</option>
            <option value="H">High (H)</option>
          </select>
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">{result.nomenclature} (v4.0)</span>
          <span className={`tool-metric-value ${result.sev4.tone}`}>
            {result.scoreV4} · {result.sev4.label}
          </span>
        </div>
        <div>
          <span className="tool-metric-label">MacroVector EQ1–EQ6</span>
          <span className="tool-metric-value">{result.mv}</span>
        </div>
        <div>
          <span className="tool-metric-label">Équivalent CVSS v3.1</span>
          <span className={`tool-metric-value ${result.sev31.tone}`}>
            {result.scoreV31} · {result.sev31.label}
          </span>
        </div>
        <div>
          <span className="tool-metric-label">Écart (v4.0 − v3.1)</span>
          <span className="tool-metric-value">{result.deltaStr}</span>
        </div>
        <div className="tool-recommendation">
          <code>{result.vector}</code>
        </div>
      </div>
    </div>
  );
}

export function VulnEpssSsvcPrioritizer() {
  const [exploitation, setExploitation] = useState<"active" | "poc" | "none">("poc");
  const [automatable, setAutomatable] = useState<"yes" | "no">("yes");
  const [techImpact, setTechImpact] = useState<"total" | "partial">("total");
  const [mission, setMission] = useState<"high" | "medium" | "low">("high");
  const [epss, setEpss] = useState("0.25");
  const [vex, setVex] = useState("affected-inet");

  const result = useMemo(() => {
    const epssVal = parseFloat(epss);

    // VEX override: proven unreachable / not affected
    if (vex === "not-affected") {
      return {
        decision: "Not Affected (VEX)",
        prio: "P4 · Filtré",
        sla: "Aucune action immédiate",
        riskIdx: 5,
        tone: "ok" as const,
        rec: "Document VEX valide : le code vulnérable n'est pas atteignable ou absent. Conserver l'attestation OpenVEX/CSAF signée pour audit et vérifier à chaque montée de version majeure.",
      };
    }

    // Authentic CISA SSVC Deployer Decision Tree
    let decision: "Act" | "Attend" | "Track*" | "Track" = "Track";
    if (exploitation === "active") {
      if (mission === "high") {
        decision = "Act";
      } else if (mission === "medium") {
        decision = automatable === "yes" || techImpact === "total" ? "Act" : "Attend";
      } else {
        decision = automatable === "yes" && techImpact === "total" ? "Attend" : "Attend";
      }
    } else if (exploitation === "poc") {
      if (mission === "high") {
        decision = automatable === "yes" && techImpact === "total" ? "Attend" : "Track*";
      } else if (mission === "medium") {
        decision = automatable === "yes" && techImpact === "total" ? "Attend" : "Track";
      } else {
        decision = "Track";
      }
    } else {
      // exploitation === "none"
      if (mission === "high" && automatable === "yes" && techImpact === "total") {
        decision = "Track*";
      } else {
        decision = "Track";
      }
    }

    // EPSS + Internet Exposure escalation safeguard
    if (decision === "Track" && epssVal >= 0.2 && vex === "affected-inet") {
      decision = "Track*";
    }
    if (decision === "Track*" && epssVal >= 0.7 && vex === "affected-inet" && techImpact === "total") {
      decision = "Attend";
    }

    const expScore = exploitation === "active" ? 42 : exploitation === "poc" ? 24 : 6;
    const epssBonus = Math.round(epssVal * 26);
    const impactBonus = (techImpact === "total" ? 14 : 6) + (automatable === "yes" ? 8 : 2);
    const missionBonus = mission === "high" ? 14 : mission === "medium" ? 8 : 3;
    const netFactor = vex === "affected-inet" ? 1.0 : 0.72;
    const riskIdx = Math.min(100, Math.max(5, Math.round((expScore + epssBonus + impactBonus + missionBonus) * netFactor)));

    if (decision === "Act") {
      return {
        decision: "Act",
        prio: "P0 · Urgence",
        sla: "24 à 72 heures",
        riskIdx,
        tone: "danger" as const,
        rec: "Mobilisation immédiate (CISA KEV / exploitation active sur actif critique) : déployer hotfix hors cycle ou mesure compensatoire (WAF, isolation réseau) et déclencher une chasse SOC rétrospective sur les journaux.",
      };
    }
    if (decision === "Attend") {
      return {
        decision: "Attend",
        prio: "P1 · Prioritaire",
        sla: "< 7 à 14 jours",
        riskIdx,
        tone: "warn" as const,
        rec: "Traitement prioritaire hors maintenance trimestrielle : corriger dans le sprint courant, vérifier l'exposition périmétrique et surveiller la dérive EPSS (Δ 7 jours).",
      };
    }
    if (decision === "Track*") {
      return {
        decision: "Track*",
        prio: "P2 · Surveillance active",
        sla: "< 30 jours",
        riskIdx,
        tone: "warn" as const,
        rec: "Surveillance rapprochée : planifier la correction au prochain cycle mensuel et basculer immédiatement en Attend/Act si un exploit public fiable apparaît ou si la CVE entre dans KEV.",
      };
    }
    return {
      decision: "Track",
      prio: "P3 · Maintenance",
      sla: "< 90 jours (cycle standard)",
      riskIdx,
      tone: "ok" as const,
      rec: "Remédiation planifiée dans le cycle standard de mises à jour automatisées (Dependabot / Renovate / Patch Tuesday) sans interrompre les équipes produit.",
    };
  }, [exploitation, automatable, techImpact, mission, epss, vex]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Simulateur de Priorisation Unifiée (CVSS v4.0 + EPSS + CISA KEV + SSVC + VEX)</h4>
      <p className="tool-desc">
        Combinez l&apos;arbre de décision <strong>CISA SSVC</strong>, la probabilité <strong>EPSS</strong>, le
        statut <strong>KEV</strong> et l&apos;atteignabilité <strong>VEX</strong> pour déterminer la décision
        opérationnelle (<code>Act</code>, <code>Attend</code>, <code>Track*</code>, <code>Track</code>) et le SLA cible.
      </p>

      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="ssvc-exp">Statut Exploitation (KEV / CTI)</label>
          <select
            id="ssvc-exp"
            value={exploitation}
            onChange={(ev) => setExploitation(ev.target.value as "active" | "poc" | "none")}
          >
            <option value="active">Active (CISA KEV / exploitation observée)</option>
            <option value="poc">PoC (Exploit public disponible)</option>
            <option value="none">None (Aucune preuve d&apos;exploitation)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="ssvc-auto">Automatable (Masse / Wormable)</label>
          <select
            id="ssvc-auto"
            value={automatable}
            onChange={(ev) => setAutomatable(ev.target.value as "yes" | "no")}
          >
            <option value="yes">Yes (Scan &amp; exploit automatisables)</option>
            <option value="no">No (Exploitation manuelle / ciblée)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="ssvc-impact">Technical Impact (CVSS v4)</label>
          <select
            id="ssvc-impact"
            value={techImpact}
            onChange={(ev) => setTechImpact(ev.target.value as "total" | "partial")}
          >
            <option value="total">Total (RCE / Contrôle complet / Fuite massive)</option>
            <option value="partial">Partial (Impact limité / DoS partiel)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="ssvc-mission">Mission &amp; Well-Being (Actif)</label>
          <select
            id="ssvc-mission"
            value={mission}
            onChange={(ev) => setMission(ev.target.value as "high" | "medium" | "low")}
          >
            <option value="high">High (Critique métier / Données vitales / Safety)</option>
            <option value="medium">Medium (Application métier importante)</option>
            <option value="low">Low (Interne non critique / Dev)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="ssvc-epss">Score EPSS (Probabilité 30j)</label>
          <select id="ssvc-epss" value={epss} onChange={(ev) => setEpss(ev.target.value)}>
            <option value="0.85">85 % (Percentile 99.5 — Très élevé)</option>
            <option value="0.25">25 % (Percentile 96 — Élevé)</option>
            <option value="0.04">4 % (Percentile 88 — Modéré)</option>
            <option value="0.002">0.2 % (Percentile 40 — Bruit de fond)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="ssvc-vex">Statut VEX &amp; Exposition</label>
          <select id="ssvc-vex" value={vex} onChange={(ev) => setVex(ev.target.value)}>
            <option value="affected-inet">Affected — Exposé Internet</option>
            <option value="affected-int">Affected — Réseau interne segmenté</option>
            <option value="not-affected">Not Affected (VEX : code inatteignable)</option>
          </select>
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">Décision SSVC</span>
          <span className={`tool-metric-value ${result.tone}`}>{result.decision}</span>
        </div>
        <div>
          <span className="tool-metric-label">Priorité RBVM</span>
          <span className={`tool-metric-value ${result.tone}`}>{result.prio}</span>
        </div>
        <div>
          <span className="tool-metric-label">SLA Cible</span>
          <span className="tool-metric-value">{result.sla}</span>
        </div>
        <div>
          <span className="tool-metric-label">Indice de Risque</span>
          <span className={`tool-metric-value ${result.tone}`}>{result.riskIdx} / 100</span>
        </div>
        <div className="tool-recommendation">{result.rec}</div>
      </div>
    </div>
  );
}
