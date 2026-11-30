"use client";

import React, { useMemo, useState } from "react";

function formatIntFr(num: number): string {
  return Math.round(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

function formatDurationHint(ops: number): string {
  const sec = ops / 10_000_000;
  if (sec < 0.001) return "< 1 ms";
  if (sec < 1) return `~${Math.round(sec * 1000)} ms`;
  if (sec < 60) return `~${sec.toFixed(1)} s`;
  const min = sec / 60;
  if (min < 60) return `~${Math.round(min)} min`;
  return `~${Math.round(min / 60)} h`;
}

export function DsBigOComparator() {
  const [sizeN, setSizeN] = useState("1000");

  const result = useMemo(() => {
    const n = parseInt(sizeN, 10) || 1000;
    const logN = Math.max(1, Math.round(Math.log2(n)));
    const nLogN = n * logN;
    const n2 = n * n;

    let tone = "ok";
    let rec = "Pour N = 100, toutes les complexités sont quasi instantanées (< 1 ms). Visez d'abord un code clair et lisible.";
    if (n > 100 && n <= 1000) {
      tone = "warn";
      rec = "Pour N = 1 000, O(n^2) atteint 1 million d'opérations (~0,1 s). Si l'action se répète souvent, passez en O(n log n) ou O(n).";
    } else if (n > 1000 && n <= 10000) {
      tone = "warn";
      rec = "Pour N = 10 000, O(n^2) atteint 100 millions d'opérations (~10 s) : remplacez la double boucle par un dict/set ou un tri.";
    } else if (n > 10000) {
      tone = "danger";
      rec = `Seuil critique pour N = ${formatIntFr(n)} : O(n^2) est inutilisable en pratique (${formatDurationHint(n2)}). Utilisez O(n log n), O(n) ou O(1).`;
    }

    return {
      o1: `1 op (${formatDurationHint(1)})`,
      olog: `~${formatIntFr(logN)} ops (${formatDurationHint(logN)})`,
      on: `${formatIntFr(n)} ops (${formatDurationHint(n)})`,
      onlogn: `~${formatIntFr(nLogN)} ops (${formatDurationHint(nLogN)})`,
      on2: `${formatIntFr(n2)} ops (${formatDurationHint(n2)})`,
      tone,
      rec,
    };
  }, [sizeN]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Comparateur Visuel de Temps Big-O</h4>
      <p className="tool-desc">
        Observez la croissance du nombre d&apos;opérations selon la taille des données d&apos;entrée N (base ~10 millions d&apos;opérations par seconde).
      </p>
      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="bigo-n">Nombre d&apos;éléments (N)</label>
          <select id="bigo-n" value={sizeN} onChange={(e) => setSizeN(e.target.value)}>
            <option value="100">100 éléments (petite liste)</option>
            <option value="1000">1 000 éléments (formulaire / table)</option>
            <option value="10000">10 000 éléments (catalogue)</option>
            <option value="100000">100 000 éléments (base moyenne)</option>
            <option value="1000000">1 000 000 éléments (production)</option>
          </select>
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">O(1) Constant</span>
          <span className="tool-metric-value ok">{result.o1}</span>
        </div>
        <div>
          <span className="tool-metric-label">O(log n) Logarithmique</span>
          <span className="tool-metric-value ok">{result.olog}</span>
        </div>
        <div>
          <span className="tool-metric-label">O(n) Linéaire</span>
          <span className="tool-metric-value">{result.on}</span>
        </div>
        <div>
          <span className="tool-metric-label">O(n log n) Tri rapide</span>
          <span className="tool-metric-value">{result.onlogn}</span>
        </div>
        <div>
          <span className="tool-metric-label">O(n^2) Quadratique</span>
          <span className={`tool-metric-value ${result.tone}`}>{result.on2}</span>
        </div>
        <div className="tool-recommendation">{result.rec}</div>
      </div>
    </div>
  );
}

const STRUCTURE_CATALOG: Record<string, { name: string; bigo: string; py: string; rec: string }> = {
  index: {
    name: "Tableau dynamique",
    bigo: "O(1) par position",
    py: "list (tab[i], append)",
    rec: "Idéal pour accéder instantanément à la case #i ou ajouter à la fin. Évitez .insert(0, x) qui décale tout en O(n).",
  },
  lookup: {
    name: "Table de hachage / Ensemble",
    bigo: "O(1) en moyenne",
    py: "dict ({}) ou set ()",
    rec: "Réflexe prioritaire pour chercher par nom, ID ou détecter les doublons sans boucle O(n).",
  },
  priority: {
    name: "Tas binaire / File de priorité",
    bigo: "O(log n) ajout/retrait, O(1) min",
    py: "heapq (heappush / heappop)",
    rec: "Adapté aux files d'urgence, alertes ou Dijkstra. Utilisez un compteur en 2e valeur du tuple pour préserver l'ordre d'arrivée.",
  },
  lifo: {
    name: "Pile (LIFO)",
    bigo: "O(1) empiler / dépiler",
    py: "list (append / pop)",
    rec: "Dernier entré, premier sorti : idéal pour annuler une action, historique navigateur ou validation de parenthèses.",
  },
  fifo: {
    name: "File d'attente (FIFO)",
    bigo: "O(1) entrée / sortie",
    py: "collections.deque (append / popleft)",
    rec: "Premier arrivé, premier servi : utilisez toujours deque et évitez list.pop(0) qui coûte O(n).",
  },
  tree: {
    name: "Arbre / Arbre binaire de recherche",
    bigo: "O(log n) équilibré",
    py: "Classes Node / bisect",
    rec: "Maintient une hiérarchie naturelle (arborescence, DOM, AST) ou une recherche triée dynamique.",
  },
  graph: {
    name: "Graphe (Listes d'adjacence)",
    bigo: "O(V + E) parcours BFS/DFS",
    py: "dict[node, list[neighbor]]",
    rec: "Modélise réseaux routiers, dépendances ou graphes sociaux. Utilisez BFS pour le plus court chemin non pondéré et Dijkstra sinon.",
  },
};

export function DsStructureAdvisor() {
  const [need, setNeed] = useState("index");
  const entry = STRUCTURE_CATALOG[need] ?? STRUCTURE_CATALOG.index;

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Assistant : Quelle structure de données choisir ?</h4>
      <p className="tool-desc">
        Sélectionnez votre contrainte principale d&apos;accès ou de traitement pour identifier la structure Python optimale.
      </p>
      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="struct-need">Votre besoin principal</label>
          <select id="struct-need" value={need} onChange={(e) => setNeed(e.target.value)}>
            <option value="index">Accès rapide par position</option>
            <option value="lookup">Chercher par nom / clé</option>
            <option value="priority">Toujours prendre le plus urgent</option>
            <option value="lifo">Annuler la dernière action (LIFO)</option>
            <option value="fifo">File d&apos;attente équitable (FIFO)</option>
            <option value="tree">Données hiérarchiques / dossiers</option>
            <option value="graph">Réseau de connexions / itinéraire</option>
          </select>
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">Structure idéale</span>
          <span className="tool-metric-value">{entry.name}</span>
        </div>
        <div>
          <span className="tool-metric-label">Complexité clé</span>
          <span className="tool-metric-value ok">{entry.bigo}</span>
        </div>
        <div>
          <span className="tool-metric-label">En Python</span>
          <span className="tool-metric-value">{entry.py}</span>
        </div>
        <div className="tool-recommendation">{entry.rec}</div>
      </div>
    </div>
  );
}
