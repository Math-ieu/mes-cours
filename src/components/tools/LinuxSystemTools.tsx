"use client";

import React, { useMemo, useState } from "react";

function triadToSym(val: number, specialBit: boolean, specialChar: "s" | "t"): string {
  const r = val & 4 ? "r" : "-";
  const w = val & 2 ? "w" : "-";
  const hasX = (val & 1) !== 0;
  let x = hasX ? "x" : "-";
  if (specialBit) {
    x = hasX ? specialChar : specialChar.toUpperCase();
  }
  return `${r}${w}${x}`;
}

export function LinuxChmodUmaskCalculator() {
  const [special, setSpecial] = useState("0");
  const [u, setU] = useState("7");
  const [g, setG] = useState("5");
  const [o, setO] = useState("5");
  const [umask, setUmask] = useState("0022");

  const result = useMemo(() => {
    const sp = parseInt(special, 10);
    const uv = parseInt(u, 10);
    const gv = parseInt(g, 10);
    const ov = parseInt(o, 10);

    const hasSuid = (sp & 4) !== 0;
    const hasSgid = (sp & 2) !== 0;
    const hasSticky = (sp & 1) !== 0;

    const octal = `${sp}${uv}${gv}${ov}`;
    const sym =
      triadToSym(uv, hasSuid, "s") +
      triadToSym(gv, hasSgid, "s") +
      triadToSym(ov, hasSticky, "t");

    // Bitwise umask calculation (base 0666 files, 0777 dirs)
    const umaskInt = parseInt(umask, 8);
    const fileMode = (0o666 & ~umaskInt).toString(8).padStart(3, "0");
    const dirMode = (0o777 & ~umaskInt).toString(8).padStart(3, "0");

    let tone: "ok" | "warn" | "danger" = "ok";
    let rec = `chmod ${octal} cible — Configuration standard propre (${sym}).`;

    if (hasSuid && (ov & 2) !== 0) {
      tone = "danger";
      rec = `DANGER CRITIQUE : Binaire SUID (${octal}) modifiable par tous (o+w) ! N'importe quel utilisateur peut écraser le binaire et obtenir une élévation de privilèges immédiate.`;
    } else if (hasSuid && (uv & 1) === 0) {
      tone = "warn";
      rec = `Anomalie SUID (${sym}) : le 'S' majuscule indique que SUID est posé sans droit d'exécution propriétaire (u+x), le rendant inopérant.`;
    } else if ((ov & 2) !== 0 && !hasSticky) {
      tone = "danger";
      rec = `Risque élevé (${octal} / world-writable) : tout utilisateur local peut modifier/supprimer des fichiers. Pour un dossier partagé type /tmp, posez impérativement le Sticky Bit (1777).`;
    } else if (hasSticky && (ov & 2) !== 0) {
      tone = "ok";
      rec = `chmod ${octal} (${sym}) — Profil classique de répertoire temporaire partagé (/tmp) : le Sticky Bit empêche un utilisateur de supprimer les fichiers appartenant à un autre.`;
    } else if (hasSgid && (gv & 2) !== 0) {
      tone = "ok";
      rec = `chmod ${octal} (${sym}) — Idéal pour un répertoire collaboratif d'équipe : SGID force tous les nouveaux fichiers à hériter du groupe du dossier.`;
    } else if (hasSuid) {
      tone = "warn";
      rec = `Vigilance SUID (${octal}) : privilégiez une Linux Capability ciblée (ex. setcap cap_net_bind_service=+ep) plutôt qu'un binaire SUID root complet.`;
    } else if (uv === 6 && gv === 0 && ov === 0) {
      tone = "ok";
      rec = `chmod 0600 (${sym}) — Profil strict recommandé pour les clés privées SSH (~/.ssh/id_ed25519) et les fichiers de secrets.`;
    }

    return { octal, sym, fileMode, dirMode, tone, rec };
  }, [special, u, g, o, umask]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Calculateur Permissions Unix (chmod), Bits Spéciaux &amp; umask</h4>
      <p className="tool-desc">
        Calculez en temps réel la notation octale (<code>0755</code>, <code>1777</code>, <code>4755</code>),
        la chaîne <code>ls -l</code> (y compris <code>s/S</code> et <code>t/T</code>), les droits créés par le
        masque bit-à-bit <code>umask</code> et le diagnostic de sécurité.
      </p>

      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="perm-special">Bits Spéciaux</label>
          <select id="perm-special" value={special} onChange={(e) => setSpecial(e.target.value)}>
            <option value="0">0 — Aucun</option>
            <option value="4">4 — SUID (4xxx)</option>
            <option value="2">2 — SGID (2xxx)</option>
            <option value="1">1 — Sticky Bit (1xxx)</option>
            <option value="6">6 — SUID + SGID (6xxx)</option>
            <option value="3">3 — SGID + Sticky (3xxx)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="perm-u">Propriétaire (u)</label>
          <select id="perm-u" value={u} onChange={(e) => setU(e.target.value)}>
            <option value="7">7 (rwx)</option>
            <option value="6">6 (rw-)</option>
            <option value="5">5 (r-x)</option>
            <option value="4">4 (r--)</option>
            <option value="0">0 (---)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="perm-g">Groupe (g)</label>
          <select id="perm-g" value={g} onChange={(e) => setG(e.target.value)}>
            <option value="7">7 (rwx)</option>
            <option value="6">6 (rw-)</option>
            <option value="5">5 (r-x)</option>
            <option value="4">4 (r--)</option>
            <option value="0">0 (---)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="perm-o">Autres (o)</label>
          <select id="perm-o" value={o} onChange={(e) => setO(e.target.value)}>
            <option value="7">7 (rwx)</option>
            <option value="6">6 (rw-)</option>
            <option value="5">5 (r-x)</option>
            <option value="4">4 (r--)</option>
            <option value="0">0 (---)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="perm-umask">Masque umask (création)</label>
          <select id="perm-umask" value={umask} onChange={(e) => setUmask(e.target.value)}>
            <option value="0022">0022 (Standard serveur)</option>
            <option value="0027">0027 (Durci — zéro accès Autres)</option>
            <option value="0077">0077 (Strict privé — propriétaire seul)</option>
            <option value="0002">0002 (Collaboratif groupe)</option>
            <option value="0033">0033 (Cas piège bit-à-bit)</option>
          </select>
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">Notation Octale</span>
          <span className={`tool-metric-value ${result.tone}`}>{result.octal}</span>
        </div>
        <div>
          <span className="tool-metric-label">Chaîne ls -l</span>
          <span className={`tool-metric-value ${result.tone}`}>{result.sym}</span>
        </div>
        <div>
          <span className="tool-metric-label">Création (umask {umask})</span>
          <span className="tool-metric-value">
            Fichier {result.fileMode} · Dossier {result.dirMode}
          </span>
        </div>
        <div className="tool-recommendation">{result.rec}</div>
      </div>
    </div>
  );
}

export function LinuxPerfUseDiagnoser() {
  const [load, setLoad] = useState("high");
  const [cpu, setCpu] = useState("us-high");
  const [mem, setMem] = useState("ok");
  const [io, setIo] = useState("ok");
  const [proc, setProc] = useState("running");

  const diag = useMemo(() => {
    if (mem === "oom") {
      return {
        bottleneck: "Pénurie Mémoire (OOM Killer)",
        dim: "Saturation + Errors (RAM / Cgroup)",
        sev: "Critique (P0)",
        tone: "danger" as const,
        cmds: "dmesg -T | grep -iE 'oom|killed' ; journalctl -k -g oom ; cat /sys/fs/cgroup/*/memory.events ; ps -eo pid,pmem,rss,comm --sort=-rss | head",
      };
    }
    if (io === "full") {
      return {
        bottleneck: "Saturation Stockage / Inodes",
        dim: "Utilization 100 % + Errors (ENOSPC)",
        sev: "Critique (P0)",
        tone: "danger" as const,
        cmds: "df -hT ; df -hi ; lsof +L1 (fichiers supprimés encore ouverts !) ; du -xhd 1 /var | sort -h",
      };
    }
    if (mem === "swap-active") {
      return {
        bottleneck: "Memory Thrashing (Swap Actif)",
        dim: "Saturation Mémoire → I/O Disque",
        sev: "Critique (P0)",
        tone: "danger" as const,
        cmds: "vmstat 1 (si/so) ; free -h ; pidstat -r 1 (majflt/s) ; grep -E 'Swap|MemAvailable' /proc/meminfo ; smem -tk",
      };
    }
    if (proc === "state-d" || (cpu === "wa-high" && io === "slow")) {
      return {
        bottleneck: "Blocage I/O Disque ou NFS (État D)",
        dim: "Saturation I/O (Load gonflé par état D)",
        sev: "Élevée (P1)",
        tone: "danger" as const,
        cmds: "iostat -xz 1 (await, aqu-sz) ; ps -eo pid,stat,wchan:24,comm | awk '$2~/D/' ; dmesg -T | grep -iE 'nfs|nvme|blk|reset' ; iotop -oPa",
      };
    }
    if (cpu === "st-high") {
      return {
        bottleneck: "Contention Hyperviseur (%st Steal)",
        dim: "Saturation Externe (Voisin bruyant Cloud)",
        sev: "Élevée (P1)",
        tone: "warn" as const,
        cmds: "mpstat -P ALL 1 (observer %steal) ; vmstat 1 ; vérifier les crédits CPU burstable (AWS T3/T4g) ou migrer vers une instance dédiée.",
      };
    }
    if (proc === "state-z") {
      return {
        bottleneck: "Fuite de Zombies (Parent défaillant)",
        dim: "Saturation Table PID (PPID ne fait pas wait())",
        sev: "Modérée (P2)",
        tone: "warn" as const,
        cmds: "ps -eo pid,ppid,stat,comm | awk '$3~/Z/' ; identifier le PPID fautif et corriger/redémarrer le processus parent (kill -9 sur les zombies est inutile !).",
      };
    }
    if (cpu === "sy-high") {
      return {
        bottleneck: "Surcharge Noyau (%sy Kernel Space)",
        dim: "Utilization Kernel (Syscalls / Verrous / IRQ)",
        sev: "Élevée (P1)",
        tone: "warn" as const,
        cmds: "pidstat -u 1 ; vmstat 1 (cs context switches / in IRQ) ; strace -c -p <PID> (10s max) ; perf top -g ; cat /proc/interrupts",
      };
    }
    if (cpu === "us-high" || (load !== "normal" && proc === "running")) {
      return {
        bottleneck: "Saturation CPU Applicatif (%us)",
        dim: "Utilization + Saturation CPU (Run Queue)",
        sev: load === "extreme" ? "Élevée (P1)" : "Modérée (P2)",
        tone: "warn" as const,
        cmds: "mpstat -P ALL 1 ; pidstat -u -t 1 ; top -H -p <PID> ; perf record -F 99 -ag -p <PID> -- sleep 20 && perf report",
      };
    }
    return {
      bottleneck: "Système Sain (Aucun Goulot Majeur)",
      dim: "Baseline Nominale USE",
      sev: "Faible (OK)",
      tone: "ok" as const,
      cmds: "Profil nominal : vérifiez les erreurs réseau/applicatives (ss -s, journalctl -p err --since '15 min ago', curl -w time_total) si une lenteur persiste côté client.",
    };
  }, [load, cpu, mem, io, proc]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Assistant de Diagnostic Performance Linux (Méthode USE &amp; Triage 60s)</h4>
      <p className="tool-desc">
        Sélectionnez les symptômes observés lors de votre check-list 60 secondes pour identifier immédiatement le
        goulot d&apos;étranglement noyau et la séquence exacte de commandes Linux à lancer.
      </p>

      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="use-load">Load Average vs Cœurs CPU</label>
          <select id="use-load" value={load} onChange={(e) => setLoad(e.target.value)}>
            <option value="normal">Normal (&le; 1.0 × cœurs)</option>
            <option value="high">Élevé (2 à 5 × cœurs)</option>
            <option value="extreme">Extrême (&gt; 5 × cœurs)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="use-cpu">Profil CPU (mpstat / vmstat)</label>
          <select id="use-cpu" value={cpu} onChange={(e) => setCpu(e.target.value)}>
            <option value="us-high">%us élevé (&gt; 85 % user space)</option>
            <option value="sy-high">%sy élevé (&gt; 40 % kernel space)</option>
            <option value="wa-high">%wa élevé (&gt; 30 % iowait)</option>
            <option value="st-high">%st élevé (&gt; 10 % steal time VM)</option>
            <option value="idle">CPU majoritairement idle</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="use-mem">Mémoire &amp; Swap (free -h / vmstat)</label>
          <select id="use-mem" value={mem} onChange={(e) => setMem(e.target.value)}>
            <option value="ok">Available &gt; 20 %, si/so = 0</option>
            <option value="swap-active">Available &lt; 5 %, si/so élevés (thrashing)</option>
            <option value="oom">OOM Killer observé dans dmesg</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="use-io">Disque I/O (iostat -xz)</label>
          <select id="use-io" value={io} onChange={(e) => setIo(e.target.value)}>
            <option value="ok">await &lt; 5 ms, aqu-sz faible</option>
            <option value="slow">await &gt; 30 ms, aqu-sz élevée</option>
            <option value="full">Disque ou inodes à 100 %</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="use-proc">Processus dominants (ps / top)</label>
          <select id="use-proc" value={proc} onChange={(e) => setProc(e.target.value)}>
            <option value="running">Nombreux processus en état R (Running)</option>
            <option value="state-d">Nombreux processus en état D (Uninterruptible)</option>
            <option value="state-z">Accumulation de processus Z (Zombies)</option>
          </select>
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">Goulot Identifié</span>
          <span className={`tool-metric-value ${diag.tone}`}>{diag.bottleneck}</span>
        </div>
        <div>
          <span className="tool-metric-label">Dimension USE</span>
          <span className="tool-metric-value">{diag.dim}</span>
        </div>
        <div>
          <span className="tool-metric-label">Urgence</span>
          <span className={`tool-metric-value ${diag.tone}`}>{diag.sev}</span>
        </div>
        <div className="tool-recommendation">
          <code>{diag.cmds}</code>
        </div>
      </div>
    </div>
  );
}
