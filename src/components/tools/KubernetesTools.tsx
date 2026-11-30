"use client";

import React, { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";

export function K8sClusterSizingCalculator() {
  const [pods, setPods] = useState("60");
  const [cpuPod, setCpuPod] = useState("250");
  const [ramPod, setRamPod] = useState("512");
  const [nodeType, setNodeType] = useState("8:32");
  const [reserve, setReserve] = useState("15");
  const [overcommit, setOvercommit] = useState("1.25");

  const result = useMemo(() => {
    const p = Math.max(1, parseInt(pods, 10) || 1);
    const cpu = Math.max(10, parseInt(cpuPod, 10) || 100);
    const ram = Math.max(32, parseInt(ramPod, 10) || 256);
    const resPct = parseFloat(reserve) || 15;
    const oc = parseFloat(overcommit) || 1.25;

    const [coresStr, ramGbStr] = nodeType.split(":");
    const nodeCores = parseInt(coresStr, 10) || 8;
    const nodeRamGb = parseInt(ramGbStr, 10) || 32;

    const allocCpuMilli = nodeCores * 1000 * (1 - resPct / 100);
    const allocRamMib = nodeRamGb * 1024 * (1 - resPct / 100);

    const totalCpu = p * cpu;
    const totalRam = p * ram;

    const nodesCpu = Math.ceil(totalCpu / oc / allocCpuMilli);
    const nodesRam = Math.ceil(totalRam / allocRamMib);
    const recommendedWorkers = Math.max(nodesCpu, nodesRam, 1) + 1;

    const density = Math.ceil(p / recommendedWorkers);
    const cpuRate = Math.round((totalCpu / (recommendedWorkers * allocCpuMilli)) * 100);
    const ramRate = Math.round((totalRam / (recommendedWorkers * allocRamMib)) * 100);

    return {
      recommendedWorkers,
      density,
      cpuRate: `${cpuRate} %`,
      ramRate: `${ramRate} %`,
      note:
        ramRate > 80 || cpuRate > 85
          ? "Charge élevée même avec marge N+1 : envisagez un profil de nœud supérieur ou un worker additionnel pour absorber les rollouts."
          : `Dimensionnement sain avec tolérance N+1 : capacité moyenne de ${density} pods/nœud sous les limites kubelet.`,
    };
  }, [pods, cpuPod, ramPod, nodeType, reserve, overcommit]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Calculateur 1 : Dimensionnement de Cluster, Capacité Pods et Allocation CPU/RAM</h4>
      <p className="tool-desc">
        Simulez le nombre de nœuds workers requis en intégrant la réserve système Kubelet, l&apos;overcommit CPU et la tolérance aux pannes N+1.
      </p>
      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="c1_pods">Nombre de Pods Cibles</label>
          <input id="c1_pods" type="number" min={1} max={10000} value={pods} onChange={(e) => setPods(e.target.value)} />
        </div>
        <div className="tool-field">
          <label htmlFor="c1_cpu_pod">CPU Request Moyen / Pod (m)</label>
          <input id="c1_cpu_pod" type="number" min={10} max={64000} step={50} value={cpuPod} onChange={(e) => setCpuPod(e.target.value)} />
        </div>
        <div className="tool-field">
          <label htmlFor="c1_ram_pod">RAM Request Moyenne / Pod (Mi)</label>
          <input id="c1_ram_pod" type="number" min={32} max={524288} step={128} value={ramPod} onChange={(e) => setRamPod(e.target.value)} />
        </div>
        <div className="tool-field">
          <label htmlFor="c1_node_type">Profil Serveur Worker</label>
          <select id="c1_node_type" value={nodeType} onChange={(e) => setNodeType(e.target.value)}>
            <option value="4:16">4 Cores / 16 Go RAM (Standard Cloud)</option>
            <option value="8:32">8 Cores / 32 Go RAM (Recommandé Prod)</option>
            <option value="16:64">16 Cores / 64 Go RAM (Workloads Densifiés)</option>
            <option value="32:128">32 Cores / 128 Go RAM (Data / IA)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="c1_reserve">Réserve Système OS/Kubelet (%)</label>
          <select id="c1_reserve" value={reserve} onChange={(e) => setReserve(e.target.value)}>
            <option value="10">10 % (Optimiste)</option>
            <option value="15">15 % (Standard Cloud)</option>
            <option value="20">20 % (Conservateur)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="c1_overcommit">Ratio Overcommit CPU</label>
          <select id="c1_overcommit" value={overcommit} onChange={(e) => setOvercommit(e.target.value)}>
            <option value="1.0">1.0x (Strict Garanti)</option>
            <option value="1.25">1.25x (Équilibré)</option>
            <option value="1.5">1.5x (Burstable)</option>
          </select>
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">Workers Recommandés (N+1)</span>
          <span className="tool-metric-value">{result.recommendedWorkers}</span>
        </div>
        <div>
          <span className="tool-metric-label">Densité Moyenne</span>
          <span className="tool-metric-value">{result.density} pods/nœud</span>
        </div>
        <div>
          <span className="tool-metric-label">Allocation CPU</span>
          <span className="tool-metric-value">{result.cpuRate}</span>
        </div>
        <div>
          <span className="tool-metric-label">Allocation RAM</span>
          <span className="tool-metric-value">{result.ramRate}</span>
        </div>
        <div className="tool-recommendation">{result.note}</div>
      </div>
    </div>
  );
}

export function K8sHpaSimulator() {
  const [curRep, setCurRep] = useState("4");
  const [curMet, setCurMet] = useState("85");
  const [tarMet, setTarMet] = useState("60");
  const [minRep, setMinRep] = useState("2");
  const [maxRep, setMaxRep] = useState("20");
  const [tol, setTol] = useState("0.10");

  const result = useMemo(() => {
    const cr = Math.max(1, parseInt(curRep, 10) || 1);
    const cm = Math.max(1, parseFloat(curMet) || 1);
    const tm = Math.max(1, parseFloat(tarMet) || 1);
    const minR = Math.max(1, parseInt(minRep, 10) || 1);
    const maxR = Math.max(minR, parseInt(maxRep, 10) || 10);
    const tolerance = parseFloat(tol) || 0.1;

    const ratio = cm / tm;
    let desired = cr;
    let action = "Stable (Aucune action)";
    let tone = "ok";

    if (ratio > 1 + tolerance) {
      desired = Math.min(maxR, Math.ceil(cr * ratio));
      action = `Scale-Up (+${desired - cr} Pods)`;
      tone = "warn";
    } else if (ratio < 1 - tolerance) {
      desired = Math.max(minR, Math.ceil(cr * ratio));
      action = `Scale-Down (-${cr - desired} Pods)`;
      tone = "ok";
    }

    const cooldown = ratio < 1 - tolerance ? "300s (Lissage)" : "0s (Immédiat)";
    return {
      desired,
      action,
      tone,
      formula: `ceil(${cr} x (${cm} / ${tm})) = ${desired}`,
      cooldown,
      note: `Ratio observé = ${ratio.toFixed(3)} pour une plage de tolérance [${(1 - tolerance).toFixed(2)} - ${(1 + tolerance).toFixed(2)}].`,
    };
  }, [curRep, curMet, tarMet, minRep, maxRep, tol]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Calculateur 2 : Simulateur d&apos;Autoscaling Horizontal (HPA v2)</h4>
      <p className="tool-desc">
        Calculez le nombre exact de réplicas désirés selon la formule officielle du contrôleur Kubernetes HPA v2 et sa bande de tolérance.
      </p>
      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="c2_cur_replicas">Réplicas Actuels</label>
          <input id="c2_cur_replicas" type="number" min={1} max={500} value={curRep} onChange={(e) => setCurRep(e.target.value)} />
        </div>
        <div className="tool-field">
          <label htmlFor="c2_cur_metric">Métrique Actuelle (ex: % CPU)</label>
          <input id="c2_cur_metric" type="number" min={1} max={1000} value={curMet} onChange={(e) => setCurMet(e.target.value)} />
        </div>
        <div className="tool-field">
          <label htmlFor="c2_target_metric">Cible Target (ex: % CPU)</label>
          <input id="c2_target_metric" type="number" min={1} max={1000} value={tarMet} onChange={(e) => setTarMet(e.target.value)} />
        </div>
        <div className="tool-field">
          <label htmlFor="c2_min_replicas">Min Replicas</label>
          <input id="c2_min_replicas" type="number" min={1} max={100} value={minRep} onChange={(e) => setMinRep(e.target.value)} />
        </div>
        <div className="tool-field">
          <label htmlFor="c2_max_replicas">Max Replicas</label>
          <input id="c2_max_replicas" type="number" min={1} max={1000} value={maxRep} onChange={(e) => setMaxRep(e.target.value)} />
        </div>
        <div className="tool-field">
          <label htmlFor="c2_tolerance">Tolérance HPA</label>
          <select id="c2_tolerance" value={tol} onChange={(e) => setTol(e.target.value)}>
            <option value="0.05">0.05 (5 %)</option>
            <option value="0.10">0.10 (10 % défaut)</option>
            <option value="0.20">0.20 (20 %)</option>
          </select>
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">Desired Replicas</span>
          <span className="tool-metric-value">{result.desired}</span>
        </div>
        <div>
          <span className="tool-metric-label">Décision Contrôleur</span>
          <span className={`tool-metric-value ${result.tone}`}>{result.action}</span>
        </div>
        <div>
          <span className="tool-metric-label">Délai Stabilisation</span>
          <span className="tool-metric-value">{result.cooldown}</span>
        </div>
        <div className="tool-recommendation">
          <span className="mono-num">{result.formula}</span>: {result.note}
        </div>
      </div>
    </div>
  );
}

const CHEAT_SHEET_DATA: Record<string, Array<{ desc: string; cmd: string; tag: string }>> = {
  ctx: [
    { desc: "Lister tous les contextes configurés", cmd: "kubectl config get-contexts", tag: "Context" },
    { desc: "Basculer sur un contexte de production", cmd: "kubectl config use-context prod-cluster-admin", tag: "Context" },
    { desc: "Changer le namespace par défaut du contexte", cmd: "kubectl config set-context --current --namespace=core-prod", tag: "Namespace" },
    { desc: "Afficher le cluster, l'utilisateur et le namespace courants", cmd: "kubectl config view --minify", tag: "Config" },
    { desc: "Afficher l'état de santé de l'API Server", cmd: "kubectl get --raw='/readyz?verbose'", tag: "Healthz" },
  ],
  jsonpath: [
    { desc: "Extraire les adresses IP internes des nœuds", cmd: "kubectl get nodes -o jsonpath='{.items[*].status.addresses[?(@.type==\"InternalIP\")].address}'", tag: "JSONPath" },
    { desc: "Lister pods et images de conteneurs", cmd: "kubectl get pods -A -o jsonpath='{range .items[*]}{.metadata.namespace}{\"/\"}{.metadata.name}{\"\\t\"}{.spec.containers[*].image}{\"\\n\"}{end}'", tag: "Format" },
    { desc: "Trier tous les pods par âge de création", cmd: "kubectl get pods -A --sort-by=.metadata.creationTimestamp", tag: "Sort" },
    { desc: "Lister les événements récents chronologiquement", cmd: "kubectl get events -A --sort-by=.metadata.creationTimestamp", tag: "Events" },
    { desc: "Afficher la consommation CPU/RAM par nœud", cmd: "kubectl top nodes --sort-by='cpu'", tag: "Metrics" },
  ],
  debug: [
    { desc: "Suivre les logs en temps réel de tous les conteneurs", cmd: "kubectl logs -f --tail=100 -l app=acme-api --all-containers=true -n core-prod", tag: "Logs" },
    { desc: "Inspecter les logs du conteneur précédent après crash", cmd: "kubectl logs <pod-name> -c <container-name> --previous -n core-prod", tag: "Crash" },
    { desc: "Attacher un conteneur éphémère de débogage réseau", cmd: "kubectl debug -it <pod-name> --image=nicolaka/netshoot --target=<container-name>", tag: "Debug" },
    { desc: "Déboguer un nœud worker Linux directement", cmd: "kubectl debug node/<node-name> -it --image=busybox", tag: "Node" },
    { desc: "Transférer un port local vers un Service interne", cmd: "kubectl port-forward svc/postgres-db-hs 5432:5432 -n data-prod", tag: "Forward" },
  ],
  imperative: [
    { desc: "Générer le YAML d'un Pod sans le créer", cmd: "kubectl run web-temp --image=nginx:alpine --port=80 --dry-run=client -o yaml > pod.yaml", tag: "Dry-Run" },
    { desc: "Générer un Deployment avec 3 réplicas", cmd: "kubectl create deploy api-worker --image=golang:1.22 --replicas=3 --dry-run=client -o yaml > deploy.yaml", tag: "Dry-Run" },
    { desc: "Exposer un Deployment via Service ClusterIP", cmd: "kubectl expose deploy acme-api --port=8080 --target-port=8080 --name=api-svc --dry-run=client -o yaml > svc.yaml", tag: "Expose" },
    { desc: "Annuler un déploiement vers la révision précédente", cmd: "kubectl rollout undo deployment/acme-api -n core-prod", tag: "Rollback" },
    { desc: "Supprimer un pod bloqué en Terminating", cmd: "kubectl delete pod <pod-name> --grace-period=0 --force -n <ns>", tag: "Force" },
  ],
  etcd: [
    { desc: "Prendre un snapshot etcd avec certificats mTLS", cmd: "ETCDCTL_API=3 etcdctl --endpoints=https://127.0.0.1:2379 --cacert=/etc/kubernetes/pki/etcd/ca.crt --cert=/etc/kubernetes/pki/etcd/server.crt --key=/etc/kubernetes/pki/etcd/server.key snapshot save /backup/etcd-backup.db", tag: "Backup" },
    { desc: "Vérifier l'intégrité d'un snapshot etcd", cmd: "ETCDCTL_API=3 etcdctl snapshot status /backup/etcd-backup.db -w table", tag: "Verify" },
    { desc: "Vérifier la santé du quorum etcd", cmd: "ETCDCTL_API=3 etcdctl --endpoints=https://127.0.0.1:2379 --cacert=/etc/kubernetes/pki/etcd/ca.crt --cert=/etc/kubernetes/pki/etcd/server.crt --key=/etc/kubernetes/pki/etcd/server.key endpoint health -w table", tag: "Health" },
    { desc: "Restaurer un snapshot etcd dans un nouveau répertoire", cmd: "ETCDCTL_API=3 etcdctl snapshot restore /backup/etcd-backup.db --data-dir=/var/lib/etcd-from-backup", tag: "Restore" },
  ],
};

const TAB_LABELS: Array<{ key: string; label: string }> = [
  { key: "ctx", label: "1. Contextes et Namespaces" },
  { key: "jsonpath", label: "2. JSONPath et Tri" },
  { key: "debug", label: "3. Logs et Debug" },
  { key: "imperative", label: "4. Impératif CKA" },
  { key: "etcd", label: "5. Etcd Backup" },
];

export function K8sCheatSheetWidget() {
  const [activeTab, setActiveTab] = useState("ctx");
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const commands = CHEAT_SHEET_DATA[activeTab] ?? CHEAT_SHEET_DATA.ctx;

  const copyCommand = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(cmd);
      setTimeout(() => setCopiedCmd(null), 1600);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Aide-Mémoire CLI Kubectl et Etcd</h4>
      <div className="tab-strip" role="tablist" aria-label="Catégories CLI Kubernetes">
        {TAB_LABELS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            className={`tab-btn${activeTab === tab.key ? " active" : ""}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div style={{ marginTop: "1rem" }}>
        {commands.map((item) => (
          <div
            key={item.cmd}
            style={{
              padding: "0.75rem 0",
              borderBottom: "var(--rule-hair) solid var(--color-rule)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
                gap: "0.75rem",
                marginBottom: "0.4rem",
              }}
            >
              <span>{item.desc}</span>
              <span className="category-tag">{item.tag}</span>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.75rem",
                background: "var(--color-code-bg)",
                color: "var(--color-code-ink)",
                padding: "0.5rem 0.75rem",
                fontFamily: "var(--font-mono)",
                fontSize: "0.82rem",
                overflowX: "auto",
              }}
            >
              <code>{item.cmd}</code>
              <button
                type="button"
                className="code-copy-trigger"
                onClick={() => copyCommand(item.cmd)}
              >
                {copiedCmd === item.cmd ? (
                  <Check size={13} strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Copy size={13} strokeWidth={1.75} aria-hidden="true" />
                )}
                <span>{copiedCmd === item.cmd ? "Copié" : "Copier"}</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
