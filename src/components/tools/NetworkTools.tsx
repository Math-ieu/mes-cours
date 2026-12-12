"use client";

import React, { useMemo, useState } from "react";

function parseIpv4(raw: string): number | null {
  const parts = raw.trim().split(".");
  if (parts.length !== 4) return null;
  let val = 0;
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) return null;
    const n = Number(p);
    if (n < 0 || n > 255) return null;
    val = ((val << 8) | n) >>> 0;
  }
  return val >>> 0;
}

function intToIpv4(n: number): string {
  const u = n >>> 0;
  return `${(u >>> 24) & 255}.${(u >>> 16) & 255}.${(u >>> 8) & 255}.${u & 255}`;
}

function classifyIpv4(ipInt: number): { label: string; tone: "ok" | "warn" | "danger" } {
  const a = (ipInt >>> 24) & 255;
  const b = (ipInt >>> 16) & 255;
  if (a === 10) return { label: "RFC 1918 (Privé 10.0.0.0/8)", tone: "ok" };
  if (a === 172 && b >= 16 && b <= 31) return { label: "RFC 1918 (Privé 172.16.0.0/12)", tone: "ok" };
  if (a === 192 && b === 168) return { label: "RFC 1918 (Privé 192.168.0.0/16)", tone: "ok" };
  if (a === 100 && b >= 64 && b <= 127) return { label: "RFC 6598 (CGNAT / Shared 100.64.0.0/10)", tone: "warn" };
  if (a === 127) return { label: "RFC 1122 (Loopback 127.0.0.0/8)", tone: "warn" };
  if (a === 169 && b === 254) return { label: "RFC 3927 (Link-Local APIPA 169.254.0.0/16)", tone: "warn" };
  if (a >= 224 && a <= 239) return { label: "RFC 5771 (Multicast 224.0.0.0/4)", tone: "warn" };
  if (a >= 240) return { label: "Réservé (Classe E 240.0.0.0/4)", tone: "danger" };
  return { label: "Adresse Publique Routable Internet", tone: "ok" };
}

export function NetworkCidrCalculator() {
  const [ipInput, setIpInput] = useState("10.24.16.42");
  const [prefixStr, setPrefixStr] = useState("24");
  const [splitStr, setSplitStr] = useState("1");

  const result = useMemo(() => {
    const ipInt = parseIpv4(ipInput);
    const prefix = parseInt(prefixStr, 10);
    const split = parseInt(splitStr, 10);

    if (ipInt === null) {
      return {
        valid: false,
        netRange: "Adresse IPv4 invalide",
        hostRange: "Format attendu : a.b.c.d (0-255)",
        maskStr: "—",
        tone: "danger" as const,
        rec: "Saisissez quatre octets décimaux séparés par des points (ex. 10.24.16.42 ou 192.168.10.5).",
      };
    }

    const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    const wildcard = (~mask) >>> 0;
    const net = (ipInt & mask) >>> 0;
    const bcast = (net | wildcard) >>> 0;

    let firstHost = intToIpv4(net + 1);
    let lastHost = intToIpv4(bcast - 1);
    let usable = Math.max(0, Math.pow(2, 32 - prefix) - 2);
    if (prefix === 31) {
      firstHost = intToIpv4(net);
      lastHost = intToIpv4(bcast);
      usable = 2;
    } else if (prefix === 32) {
      firstHost = intToIpv4(net);
      lastHost = intToIpv4(net);
      usable = 1;
    }

    const cls = classifyIpv4(net);
    const addBits = Math.round(Math.log2(split));
    const childPrefix = prefix + addBits;
    let rec = `${cls.label} · ${intToIpv4(net)}/${prefix} (${usable.toLocaleString("fr-FR")} hôte${usable > 1 ? "s" : ""} utilisable${usable > 1 ? "s" : ""}).`;
    let tone = cls.tone;

    if (split > 1) {
      if (childPrefix > 32) {
        tone = "danger";
        rec = `Impossible de découper /${prefix} en ${split} sous-réseaux (préfixe cible /${childPrefix} > /32).`;
      } else {
        const step = Math.pow(2, 32 - childPrefix);
        const childUsable = childPrefix === 32 ? 1 : childPrefix === 31 ? 2 : Math.max(0, step - 2);
        const samples: string[] = [];
        const showN = Math.min(split, 4);
        for (let i = 0; i < showN; i++) {
          samples.push(`${intToIpv4((net + i * step) >>> 0)}/${childPrefix}`);
        }
        const suffix = split > 4 ? ` ... (+${split - 4})` : "";
        rec = `${cls.label} · Découpe en ${split} × /${childPrefix} (${childUsable.toLocaleString("fr-FR")} hôtes/subnet) : ${samples.join(", ")}${suffix}`;
      }
    }

    return {
      valid: true,
      netRange: `${intToIpv4(net)} — ${intToIpv4(bcast)}`,
      hostRange: `${firstHost} – ${lastHost} (${usable.toLocaleString("fr-FR")})`,
      maskStr: `${intToIpv4(mask)} / ${intToIpv4(wildcard)}`,
      tone,
      rec,
    };
  }, [ipInput, prefixStr, splitStr]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Calculateur IPv4 CIDR / VLSM &amp; Découpe Sous-Réseaux</h4>
      <p className="tool-desc">
        Calculez instantanément l&apos;adresse réseau, le broadcast, la plage d&apos;hôtes utilisables (y compris{" "}
        <code>/31</code> RFC 3021 et <code>/32</code>), le masque/wildcard et la découpe en sous-réseaux égaux.
      </p>

      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="cidr-ip">Adresse IPv4</label>
          <input
            id="cidr-ip"
            type="text"
            value={ipInput}
            onChange={(e) => setIpInput(e.target.value)}
            placeholder="ex. 10.24.16.42"
          />
        </div>
        <div className="tool-field">
          <label htmlFor="cidr-prefix">Préfixe CIDR</label>
          <select id="cidr-prefix" value={prefixStr} onChange={(e) => setPrefixStr(e.target.value)}>
            <option value="8">/8 (255.0.0.0)</option>
            <option value="16">/16 (255.255.0.0)</option>
            <option value="20">/20 (255.255.240.0)</option>
            <option value="22">/22 (255.255.252.0)</option>
            <option value="24">/24 (255.255.255.0)</option>
            <option value="25">/25 (255.255.255.128)</option>
            <option value="26">/26 (255.255.255.192)</option>
            <option value="27">/27 (255.255.255.224)</option>
            <option value="28">/28 (255.255.255.240)</option>
            <option value="29">/29 (255.255.255.248)</option>
            <option value="30">/30 (255.255.255.252)</option>
            <option value="31">/31 (RFC 3021 P2P)</option>
            <option value="32">/32 (Route hôte)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="cidr-split">Découpe en sous-réseaux</label>
          <select id="cidr-split" value={splitStr} onChange={(e) => setSplitStr(e.target.value)}>
            <option value="1">1 (Aucun découpage)</option>
            <option value="2">2 sous-réseaux (+1 bit)</option>
            <option value="4">4 sous-réseaux (+2 bits)</option>
            <option value="8">8 sous-réseaux (+3 bits)</option>
            <option value="16">16 sous-réseaux (+4 bits)</option>
          </select>
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">Réseau / Broadcast</span>
          <span className={`tool-metric-value ${result.tone}`}>{result.netRange}</span>
        </div>
        <div>
          <span className="tool-metric-label">Plage Hôtes &amp; Capacité</span>
          <span className="tool-metric-value">{result.hostRange}</span>
        </div>
        <div>
          <span className="tool-metric-label">Masque / Wildcard</span>
          <span className="tool-metric-value">{result.maskStr}</span>
        </div>
        <div className="tool-recommendation">{result.rec}</div>
      </div>
    </div>
  );
}

export function NetworkLatencyBdpSimulator() {
  const [rttStr, setRttStr] = useState("45");
  const [bwStr, setBwStr] = useState("1000");
  const [proto, setProto] = useState("tls13");
  const [dns, setDns] = useState("hit");

  const sim = useMemo(() => {
    const rtt = parseFloat(rttStr);
    const bwMbps = parseFloat(bwStr);
    const baseRtts: Record<string, number> = {
      tls12: 4,
      tls13: 3,
      quic1: 2,
      quic0: 1,
    };
    const rtts = (baseRtts[proto] ?? 3) + (dns === "miss" ? 1 : 0);
    const ttfbMs = Math.round(rtts * rtt);

    // BDP in bytes = (bwMbps * 1e6 / 8) * (rtt / 1000)
    const bdpBytes = (bwMbps * 1_000_000 / 8) * (rtt / 1000);
    const bdpText =
      bdpBytes >= 1_048_576
        ? `${(bdpBytes / 1_048_576).toFixed(2)} Mo`
        : `${Math.round(bdpBytes / 1024)} Ko`;

    let tone: "ok" | "warn" | "danger" = "ok";
    if (ttfbMs >= 400) tone = "danger";
    else if (ttfbMs >= 150) tone = "warn";

    let rec = "";
    if (proto === "quic0") {
      rec = `QUIC 0-RTT minimise le TTFB (${ttfbMs} ms), mais impose de restreindre le 0-RTT aux requêtes strictement idempotentes (GET) à cause du risque de rejeu.`;
    } else if (bdpBytes > 4_194_304) {
      rec = `Lien Long Fat Network (BDP ${bdpText}) : la fenêtre TCP par défaut (64 Ko sans Window Scaling) briderait le débit. Activez net.ipv4.tcp_window_scaling=1, augmentez rmem_max/wmem_max et utilisez BBR.`;
    } else if (proto === "tls12") {
      rec = `TLS 1.2 coûte 1 RTT supplémentaire par rapport à TLS 1.3 et 2 RTT par rapport à QUIC 1-RTT. Migrez vers TLS 1.3 + HTTP/2 ou HTTP/3 pour gagner ${rtt} à ${2 * rtt} ms par connexion.`;
    } else {
      rec = `Profil équilibré (${rtts} RTT, TTFB ${ttfbMs} ms, BDP ${bdpText}). Conservez Keep-Alive/HTTP/2 et le cache DNS pour amortir le coût d'établissement.`;
    }

    return { rtts, ttfbMs, bdpText, tone, rec };
  }, [rttStr, bwStr, proto, dns]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Simulateur Handshake (TCP/TLS/HTTP vs QUIC) &amp; Calculateur BDP</h4>
      <p className="tool-desc">
        Comparez le nombre d&apos;allers-retours (RTT), le temps au premier octet (TTFB réseau) et le{" "}
        <strong>Bandwidth-Delay Product</strong> nécessaire pour saturer un lien longue distance.
      </p>

      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="lat-rtt">Latence RTT (ms)</label>
          <select id="lat-rtt" value={rttStr} onChange={(e) => setRttStr(e.target.value)}>
            <option value="2">2 ms (Datacenter / LAN)</option>
            <option value="20">20 ms (National fibre)</option>
            <option value="45">45 ms (Europe ↔ Europe)</option>
            <option value="90">90 ms (Paris ↔ New York)</option>
            <option value="180">180 ms (Europe ↔ Asie)</option>
            <option value="600">600 ms (Satellite GEO)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="lat-bw">Bande passante du lien</label>
          <select id="lat-bw" value={bwStr} onChange={(e) => setBwStr(e.target.value)}>
            <option value="100">100 Mbps</option>
            <option value="1000">1 Gbps (1 000 Mbps)</option>
            <option value="10000">10 Gbps</option>
            <option value="40000">40 Gbps</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="lat-proto">Pile protocolaire</label>
          <select id="lat-proto" value={proto} onChange={(e) => setProto(e.target.value)}>
            <option value="tls12">TCP + TLS 1.2 + HTTP/1.1 (4 RTT)</option>
            <option value="tls13">TCP + TLS 1.3 + HTTP/2 (3 RTT)</option>
            <option value="quic1">QUIC / HTTP/3 1-RTT (2 RTT)</option>
            <option value="quic0">QUIC / HTTP/3 0-RTT Reprise (1 RTT)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="lat-dns">Cache DNS</label>
          <select id="lat-dns" value={dns} onChange={(e) => setDns(e.target.value)}>
            <option value="hit">DNS en cache (0 RTT)</option>
            <option value="miss">Résolution DNS à froid (+1 RTT)</option>
          </select>
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">Total RTT avant réponse</span>
          <span className={`tool-metric-value ${sim.tone}`}>{sim.rtts} RTT</span>
        </div>
        <div>
          <span className="tool-metric-label">TTFB Réseau Estimé</span>
          <span className={`tool-metric-value ${sim.tone}`}>{sim.ttfbMs} ms</span>
        </div>
        <div>
          <span className="tool-metric-label">BDP (Fenêtre TCP optimale)</span>
          <span className="tool-metric-value">{sim.bdpText}</span>
        </div>
        <div className="tool-recommendation">{sim.rec}</div>
      </div>
    </div>
  );
}
