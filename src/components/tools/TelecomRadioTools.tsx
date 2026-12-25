"use client";

import React, { useMemo, useState } from "react";

export function TelecomThroughputCalculator() {
  const [tech, setTech] = useState("wifi7");
  const [bwStr, setBwStr] = useState("160");
  const [modStr, setModStr] = useState("4096");
  const [mimoStr, setMimoStr] = useState("2");
  const [overheadStr, setOverheadStr] = useState("0.65");

  const calc = useMemo(() => {
    const bwMhz = parseFloat(bwStr);
    const modBits = Math.log2(parseInt(modStr, 10));
    const mimo = parseInt(mimoStr, 10);
    const effRatio = parseFloat(overheadStr);

    // Realistic coding rate + subcarrier efficiency factor per technology
    let codeRate = 5 / 6;
    let usefulScPerMhz = 0;
    let symDurationUs = 13.6; // Wi-Fi 6/7 (12.8 us DFT + 0.8 us GI)
    let techNote = "";

    if (tech === "wifi6") {
      codeRate = 5 / 6;
      // 234 data subcarriers per 20 MHz, 468/40, 980/80, 1960/160
      const scMap: Record<number, number> = { 20: 234, 40: 468, 80: 980, 160: 1960, 320: 1960 };
      usefulScPerMhz = (scMap[bwMhz] ?? bwMhz * 12) / bwMhz;
      symDurationUs = 13.6;
      techNote = bwMhz === 320
        ? "Wi-Fi 6 plafonne à 160 MHz (pas de 320 MHz) ; passez sur Wi-Fi 7 pour exploiter 320 MHz et 4096-QAM."
        : "Wi-Fi 6 (802.11ax) : OFDMA + MU-MIMO + GI 0,8 µs. Le débit applicatif TCP réel représente ~55–68 % du débit PHY (contention CSMA/CA, ACK, en-têtes).";
    } else if (tech === "wifi7") {
      codeRate = 5 / 6;
      const scMap: Record<number, number> = { 20: 234, 40: 468, 80: 980, 160: 1960, 320: 3920 };
      usefulScPerMhz = (scMap[bwMhz] ?? bwMhz * 12.25) / bwMhz;
      symDurationUs = 13.6;
      techNote = "Wi-Fi 7 (802.11be) : canaux jusqu'à 320 MHz (bande 6 GHz), 4096-QAM (12 bits/symbole) et MLO (Multi-Link Operation) agrégeant plusieurs bandes.";
    } else if (tech === "lte") {
      codeRate = 0.78;
      // 4G LTE: 100 PRB in 20 MHz = 1200 subcarriers, 14 symbols/ms
      const effBw = Math.min(bwMhz, 20);
      const phyMbps = effBw * 5 * modBits * codeRate * 0.75 * mimo;
      const netMbps = phyMbps * effRatio;
      const specEff = phyMbps / effBw;
      return {
        phyStr: `${phyMbps >= 1000 ? `${(phyMbps / 1000).toFixed(2)} Gbit/s` : `${Math.round(phyMbps)} Mbit/s`}`,
        netStr: `${netMbps >= 1000 ? `${(netMbps / 1000).toFixed(2)} Gbit/s` : `${Math.round(netMbps)} Mbit/s`}`,
        specStr: `${specEff.toFixed(1)} bit/s/Hz`,
        tone: netMbps >= 300 ? ("ok" as const) : ("warn" as const),
        note: bwMhz > 20
          ? "Une porteuse unique 4G LTE est limitée à 20 MHz (Agrégation de porteuses CA nécessaire au-delà). Calcul borné à 20 MHz/porteuse."
          : "4G LTE (E-UTRA) : porteuse max 20 MHz (100 PRB), 256-QAM typique en bonne couverture, débit réel fortement dépendant du SINR et du nombre d'UE partagés.",
      };
    } else {
      // 5G NR 3GPP TS 38.306 simplified formula:
      // R(Mbps) = 1e-6 * sum(v * Qm * f * Rmax * (N_PRB * 12 / T_s) * (1 - OH))
      codeRate = 948 / 1024;
      const prbMap: Record<number, number> = { 20: 51, 40: 106, 80: 217, 100: 273, 160: 273, 320: 273 };
      const effBw = bwMhz > 100 ? 100 : bwMhz;
      const nPrb = prbMap[effBw] ?? Math.round(effBw * 2.73);
      // SCS = 30 kHz -> 28 symbols/ms => T_s = 1e-3 / 28 = 35.714 us
      const oh = 0.14; // DL FR1 overhead
      const phyMbps = 1e-6 * mimo * modBits * 1.0 * codeRate * ((nPrb * 12) / (1e-3 / 28)) * (1 - oh);
      const netMbps = phyMbps * effRatio;
      const specEff = phyMbps / effBw;
      return {
        phyStr: `${phyMbps >= 1000 ? `${(phyMbps / 1000).toFixed(2)} Gbit/s` : `${Math.round(phyMbps)} Mbit/s`}`,
        netStr: `${netMbps >= 1000 ? `${(netMbps / 1000).toFixed(2)} Gbit/s` : `${Math.round(netMbps)} Mbit/s`}`,
        specStr: `${specEff.toFixed(1)} bit/s/Hz`,
        tone: netMbps >= 500 ? ("ok" as const) : ("warn" as const),
        note: bwMhz > 100
          ? "En bande FR1 (< 6 GHz), une porteuse 5G NR plafonne à 100 MHz (273 PRB à SCS 30 kHz). Calcul borné à 100 MHz ; utilisez Carrier Aggregation ou FR2 mmWave (400 MHz) au-delà."
          : "5G NR FR1 (SCS 30 kHz, 3GPP TS 38.306) : codage LDPC Rmax=948/1024, overhead DL 14 %. En TDD 75% DL, appliquez le facteur ~0,65–0,75.",
      };
    }

    const totalDataSc = usefulScPerMhz * (tech === "wifi6" && bwMhz > 160 ? 160 : bwMhz);
    const phyMbps = (totalDataSc * modBits * codeRate * mimo) / symDurationUs;
    const netMbps = phyMbps * effRatio;
    const specEff = phyMbps / (tech === "wifi6" && bwMhz > 160 ? 160 : bwMhz);

    return {
      phyStr: `${phyMbps >= 1000 ? `${(phyMbps / 1000).toFixed(2)} Gbit/s` : `${Math.round(phyMbps)} Mbit/s`}`,
      netStr: `${netMbps >= 1000 ? `${(netMbps / 1000).toFixed(2)} Gbit/s` : `${Math.round(netMbps)} Mbit/s`}`,
      specStr: `${specEff.toFixed(1)} bit/s/Hz`,
      tone: netMbps >= 800 ? ("ok" as const) : ("warn" as const),
      note: techNote,
    };
  }, [tech, bwStr, modStr, mimoStr, overheadStr]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Calculateur de Débit Radio Wi-Fi 6/7 &amp; 4G/5G NR</h4>
      <p className="tool-desc">
        Comparez le <strong>débit PHY théorique</strong>, le <strong>débit applicatif réel estimé</strong> et
        l&apos;<strong>efficacité spectrale</strong> selon la norme radio, la largeur de canal, la modulation QAM, le
        nombre de flux MIMO et l&apos;overhead TDD/MAC.
      </p>

      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="tel-tech">Technologie Radio</label>
          <select id="tel-tech" value={tech} onChange={(e) => setTech(e.target.value)}>
            <option value="wifi6">Wi-Fi 6 / 6E (802.11ax)</option>
            <option value="wifi7">Wi-Fi 7 (802.11be)</option>
            <option value="lte">4G LTE (E-UTRA, 1 porteuse)</option>
            <option value="5gnr">5G NR FR1 (SCS 30 kHz, 1 porteuse)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="tel-bw">Largeur de canal / bande</label>
          <select id="tel-bw" value={bwStr} onChange={(e) => setBwStr(e.target.value)}>
            <option value="20">20 MHz</option>
            <option value="40">40 MHz</option>
            <option value="80">80 MHz</option>
            <option value="100">100 MHz (Max 5G FR1)</option>
            <option value="160">160 MHz (Max Wi-Fi 6)</option>
            <option value="320">320 MHz (Wi-Fi 7 6 GHz)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="tel-mod">Modulation QAM</label>
          <select id="tel-mod" value={modStr} onChange={(e) => setModStr(e.target.value)}>
            <option value="64">64-QAM (6 bits/symbole)</option>
            <option value="256">256-QAM (8 bits/symbole)</option>
            <option value="1024">1024-QAM (10 bits/symbole)</option>
            <option value="4096">4096-QAM (12 bits/symbole — Wi-Fi 7)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="tel-mimo">Flux Spatiaux (MIMO)</label>
          <select id="tel-mimo" value={mimoStr} onChange={(e) => setMimoStr(e.target.value)}>
            <option value="1">1×1 SISO (IoT / entrée de gamme)</option>
            <option value="2">2×2 MIMO (smartphone / laptop)</option>
            <option value="4">4×4 MIMO (AP Pro / UE 5G haut de gamme)</option>
            <option value="8">8×8 MIMO (Backhaul / Massive MIMO DL)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="tel-oh">Facteur réel (TDD / MAC / TCP)</label>
          <select id="tel-oh" value={overheadStr} onChange={(e) => setOverheadStr(e.target.value)}>
            <option value="0.75">0,75 (Lien optimal peu chargé / 5G FDD)</option>
            <option value="0.65">0,65 (Standard Wi-Fi 6/7 ou TDD 75% DL)</option>
            <option value="0.50">0,50 (Cellule chargée / interférences moyennes)</option>
            <option value="0.30">0,30 (Forte contention / bordure de cellule)</option>
          </select>
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">Débit PHY Brut (Théorique)</span>
          <span className="tool-metric-value">{calc.phyStr}</span>
        </div>
        <div>
          <span className="tool-metric-label">Débit Applicatif Estimé</span>
          <span className={`tool-metric-value ${calc.tone}`}>{calc.netStr}</span>
        </div>
        <div>
          <span className="tool-metric-label">Efficacité Spectrale</span>
          <span className="tool-metric-value">{calc.specStr}</span>
        </div>
        <div className="tool-recommendation">{calc.note}</div>
      </div>
    </div>
  );
}

export function TelecomLinkBudgetCalculator() {
  const [freqStr, setFreqStr] = useState("3500");
  const [distStr, setDistStr] = useState("500");
  const [env, setEnv] = useState("urban");
  const [txPowerStr, setTxPowerStr] = useState("43");
  const [gainStr, setGainStr] = useState("15");

  const res = useMemo(() => {
    const fMhz = parseFloat(freqStr);
    const dMeters = parseFloat(distStr);
    const txDbm = parseFloat(txPowerStr);
    const gainDb = parseFloat(gainStr);

    // FSPL (dB) = 20*log10(d_km) + 20*log10(f_MHz) + 32.44
    const dKm = Math.max(0.001, dMeters / 1000);
    const fspl = 20 * Math.log10(dKm) + 20 * Math.log10(fMhz) + 32.44;

    const envPenalty: Record<string, { extra: number; label: string }> = {
      los: { extra: 0, label: "Vue directe dégagée (LOS)" },
      indoor: { extra: 18, label: "Intérieur (2 murs/cloisons)" },
      urban: { extra: 26, label: "Urbain dense (bâtiments / NLOS)" },
      deep: { extra: 40, label: "Intérieur profond / sous-sol" },
    };
    const pen = envPenalty[env] ?? envPenalty.urban;
    const totalLoss = fspl + pen.extra;
    const rxDbm = txDbm + gainDb - totalLoss;

    let quality = "Excellente (QAM maximale — débit crête)";
    let tone: "ok" | "warn" | "danger" = "ok";
    let rec = "";

    if (rxDbm >= -70) {
      quality = "Excellente (256/1024/4096-QAM atteignable)";
      tone = "ok";
      rec = `Signal très fort (${rxDbm.toFixed(1)} dBm) : marge confortable pour exploiter les modulations élevées. Sur ${fMhz} MHz, privilégiez la densité de capacité et le MU-MIMO.`;
    } else if (rxDbm >= -90) {
      quality = "Bonne à Moyenne (64/256-QAM — couverture fiable)";
      tone = "ok";
      rec = `Liaison saine (${rxDbm.toFixed(1)} dBm) pour voix (VoLTE/VoNR) et haut débit courant. Vérifiez l'absence d'interférences co-canal qui réduiraient le SINR.`;
    } else if (rxDbm >= -105) {
      quality = "Limite (Bordure de cellule — QPSK/16-QAM)";
      tone = "warn";
      rec = `Couverture fragile (${rxDbm.toFixed(1)} dBm) : le débit chute et les retransmissions HARQ/RLC augmentent. Ajoutez un relais/small cell, activez le beamforming ou basculez vers une bande basse (700/800 MHz).`;
    } else {
      quality = "Hors couverture (Perte de lien / Drop)";
      tone = "danger";
      rec = `Atténuation excessive (${totalLoss.toFixed(1)} dB sur ${dMeters} m à ${fMhz} MHz). Diviser la fréquence par 2 réduit la FSPL de 6 dB — ou réduisez la distance / augmentez la densité d'antennes.`;
    }

    return {
      fsplStr: `${fspl.toFixed(1)} dB (+${pen.extra} dB env.)`,
      rxStr: `${rxDbm.toFixed(1)} dBm`,
      quality,
      tone,
      rec,
    };
  }, [freqStr, distStr, env, txPowerStr, gainStr]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Calculateur de Budget de Liaison Radio (FSPL) &amp; Portée</h4>
      <p className="tool-desc">
        Estimez l&apos;atténuation en espace libre (<strong>FSPL</strong>), les pertes d&apos;environnement et le niveau
        de signal reçu (<strong>RSSI / RSRP</strong> estimé) de 700 MHz jusqu&apos;à 28 GHz (mmWave).
      </p>

      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="lb-freq">Bande de fréquence</label>
          <select id="lb-freq" value={freqStr} onChange={(e) => setFreqStr(e.target.value)}>
            <option value="700">700 MHz (4G/5G bande basse — couverture)</option>
            <option value="2400">2,4 GHz (Wi-Fi — portée longue)</option>
            <option value="3500">3,5 GHz (5G C-Band n78 — compromis)</option>
            <option value="5200">5 GHz (Wi-Fi — débit/capacité)</option>
            <option value="6200">6 GHz (Wi-Fi 6E/7 — canaux larges)</option>
            <option value="28000">28 GHz (5G mmWave FR2 — ultra-débit)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="lb-dist">Distance TX ↔ RX</label>
          <select id="lb-dist" value={distStr} onChange={(e) => setDistStr(e.target.value)}>
            <option value="15">15 m (Pièce / open-space)</option>
            <option value="50">50 m (Grand bureau / campus)</option>
            <option value="200">200 m (Small Cell urbaine)</option>
            <option value="500">500 m (Quartier dense)</option>
            <option value="1500">1,5 km (Macro cellule urbaine)</option>
            <option value="5000">5 km (Zone rurale / périurbaine)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="lb-env">Environnement de propagation</label>
          <select id="lb-env" value={env} onChange={(e) => setEnv(e.target.value)}>
            <option value="los">Vue directe dégagée (LOS)</option>
            <option value="indoor">Intérieur (2 cloisons légères, +18 dB)</option>
            <option value="urban">Urbain dense / NLOS (+26 dB)</option>
            <option value="deep">Intérieur profond / béton (+40 dB)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="lb-tx">Puissance d&apos;émission (TX)</label>
          <select id="lb-tx" value={txPowerStr} onChange={(e) => setTxPowerStr(e.target.value)}>
            <option value="17">17 dBm (50 mW — AP intérieur)</option>
            <option value="23">23 dBm (200 mW — UE / AP max EU)</option>
            <option value="37">37 dBm (5 W — Small Cell)</option>
            <option value="43">43 dBm (20 W — Macro eNodeB/gNodeB)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="lb-gain">Gains cumulés antennes (TX+RX)</label>
          <select id="lb-gain" value={gainStr} onChange={(e) => setGainStr(e.target.value)}>
            <option value="3">3 dBi (Omnidirectionnel simple)</option>
            <option value="9">9 dBi (AP directionnel / secteur léger)</option>
            <option value="15">15 dBi (Antenne secteur macro / MIMO)</option>
            <option value="24">24 dBi (Massive MIMO Beamforming élevé)</option>
          </select>
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">Perte FSPL + Environnement</span>
          <span className="tool-metric-value">{res.fsplStr}</span>
        </div>
        <div>
          <span className="tool-metric-label">Signal Reçu Estimé</span>
          <span className={`tool-metric-value ${res.tone}`}>{res.rxStr}</span>
        </div>
        <div>
          <span className="tool-metric-label">Qualité de Liaison</span>
          <span className={`tool-metric-value ${res.tone}`}>{res.quality}</span>
        </div>
        <div className="tool-recommendation">{res.rec}</div>
      </div>
    </div>
  );
}
