#!/usr/bin/env python3
"""
ETL idempotent extrayant les 14 cours HTML (/home/mathieu/Projets/MES-COURS/Cours_*.html)
vers des fichiers JSON typés dans platform/src/data/ et un index de recherche global
dans platform/public/data/search-index.json.
"""

from __future__ import annotations

import html as html_lib
import json
import os
import re
import shutil
from html.parser import HTMLParser
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

WORKSPACE = Path("/home/mathieu/Projets/MES-COURS")
PLATFORM = WORKSPACE / "platform"
DATA_DIR = PLATFORM / "src" / "data"
COURSES_OUT = DATA_DIR / "courses"
PUBLIC_DATA = PLATFORM / "public" / "data"

COURSE_SPECS = [
    {
        "slug": "ai-engineer",
        "file": "Cours_AI_Engineer.html",
        "shortTitle": "AI Engineer",
        "category": "Intelligence Artificielle",
        "summary": "Du socle mathématique et ML classique aux architectures Deep Learning, LLM, RAG, agents et MLOps en production.",
        "accentHue": 235,
    },
    {
        "slug": "ai-security",
        "file": "Cours_AI_Security.html",
        "shortTitle": "AI Security & Red Teaming",
        "category": "Sécurité & GRC",
        "summary": "OWASP LLM Top 10 & Agentic AI, MITRE ATLAS, MAESTRO, Prompt Injection, sécurité RAG/MCP, Supply Chain ML (Pickle/Safetensors/AI-BOM), Red Teaming (Garak/PyRIT/Promptfoo) et EU AI Act.",
        "accentHue": 315,
    },
    {
        "slug": "appsec-devsecops",
        "file": "Cours_AppSec_DevSecOps.html",
        "shortTitle": "AppSec & DevSecOps",
        "category": "Sécurité & GRC",
        "summary": "Threat modeling, cryptographie appliquée, IAM moderne, remédiation OWASP Web/API/LLM, Supply Chain SLSA et runtime eBPF.",
        "accentHue": 228,
    },
    {
        "slug": "csharp-dotnet",
        "file": "Cours_CSharp_DotNet.html",
        "shortTitle": "C# & .NET",
        "category": "Développement & Algo",
        "summary": "Fondations C# et CLR, ASP.NET Core Web, architecture Clean/DDD, performances mémoire, observabilité et cloud natif.",
        "accentHue": 265,
    },
    {
        "slug": "cve-cwe-cvss-epss",
        "file": "Cours_CVE_CWE_CVSS_EPSS.html",
        "shortTitle": "CVE, CWE, CVSS & EPSS",
        "category": "Sécurité & GRC",
        "summary": "Écosystème CVE/CNA/NVD/OSV, taxonomie CWE et CAPEC, scoring CVSS v3.1 et v4.0 (MacroVectors), prédiction EPSS, CISA KEV, SSVC, SBOM/VEX et gouvernance RBVM.",
        "accentHue": 345,
    },
    {
        "slug": "ethical-hacking",
        "file": "Cours_Ethical_Hacking_Pentest.html",
        "shortTitle": "Ethical Hacking",
        "category": "Sécurité & GRC",
        "summary": "Cadre légal, reconnaissance OSINT, pentest Web/API, exploitation réseau, Active Directory, pivoting et Red Team.",
        "accentHue": 16,
    },
    {
        "slug": "git-clean-architecture",
        "file": "Cours_Git_Clean_Architecture.html",
        "shortTitle": "Git & Clean Architecture",
        "category": "Développement & Algo",
        "summary": "Git Internals (DAG, Blobs/Trees, Reflog, Bisect, Worktrees), Trunk-Based & ADRs, SOLID, Refactoring Legacy, DDD stratégique/tactique, Architecture Hexagonale, CQRS/Outbox, TDD & métriques DORA.",
        "accentHue": 148,
    },
    {
        "slug": "grc-iso-ebios",
        "file": "Cours_GRC_ISO2700x_EBIOS.html",
        "shortTitle": "GRC, ISO 2700x et EBIOS",
        "category": "Sécurité & GRC",
        "summary": "Gouvernance GRC, famille ISO/IEC 2700x, pilotage de SMSI 27001:2022, 93 mesures 27002, EBIOS RM, NIS2/DORA et GRC as Code.",
        "accentHue": 248,
    },
    {
        "slug": "kubernetes",
        "file": "Cours_Kubernetes.html",
        "shortTitle": "Kubernetes",
        "category": "Cloud & DevOps",
        "summary": "Control plane, réseau CNI/Gateway API, stockage CSI, sécurité CKS, autoscaling HPA/KEDA, GitOps ArgoCD et Day-2 Ops.",
        "accentHue": 215,
    },
    {
        "slug": "reseaux-tcpip",
        "file": "Cours_Reseaux_TCPIP.html",
        "shortTitle": "Réseaux & TCP/IP",
        "category": "Cloud & DevOps",
        "summary": "Modèles OSI/TCP-IP, Ethernet/VLAN/VXLAN, IPv4 CIDR/VLSM, IPv6/NDP, NAT/Conntrack, routage OSPF/IS-IS/BGP/RPKI, TCP/BBR, QUIC/HTTP/3, DNSSEC, TLS 1.3, nftables, tcpdump et eBPF/XDP.",
        "accentHue": 200,
    },
    {
        "slug": "soc-blue-team",
        "file": "Cours_SOC_Blue_Team.html",
        "shortTitle": "SOC & Blue Teaming",
        "category": "Sécurité & GRC",
        "summary": "Télémétrie Windows/Linux & Sysmon, SIEM/SOAR, Detection Engineering Sigma/YARA, réponse aux incidents, forensique, CTI, Threat Hunting et détection Cloud/AD.",
        "accentHue": 192,
    },
    {
        "slug": "structures-donnees",
        "file": "Cours_Structures_Donnees.html",
        "shortTitle": "Structures de Données",
        "category": "Développement & Algo",
        "summary": "Complexité Big-O, tableaux, listes chaînées, piles, files, tables de hachage, arbres, tas binaires et graphes en Python.",
        "accentHue": 162,
    },
    {
        "slug": "systemes-linux",
        "file": "Cours_Systemes_Linux.html",
        "shortTitle": "Systèmes & Commandes Linux",
        "category": "Cloud & DevOps",
        "summary": "Architecture noyau, processus/EEVDF, mémoire virtuelle, VFS/inodes, commandes Linux, pipelines awk/jq, Bash strict, systemd, réseau nftables, cgroups v2 et diagnostic USE.",
        "accentHue": 38,
    },
    {
        "slug": "terraform",
        "file": "Cours_Terraform.html",
        "shortTitle": "Terraform & OpenTofu",
        "category": "Cloud & DevOps",
        "summary": "Infrastructure as Code, cycle du state, modules d'entreprise, tests automatisés, sécurité IaC, GitOps et FinOps multi-cloud.",
        "accentHue": 255,
    },
]

VOID_TAGS = {
    "area", "base", "br", "col", "embed", "hr", "img",
    "input", "link", "meta", "param", "source", "track", "wbr",
}

SVG_CASE_ATTRS = {
    "viewbox": "viewBox",
    "preserveaspectratio": "preserveAspectRatio",
    "markerwidth": "markerWidth",
    "markerheight": "markerHeight",
    "refx": "refX",
    "refy": "refY",
    "markerunits": "markerUnits",
    "gradientunits": "gradientUnits",
    "gradienttransform": "gradientTransform",
    "patternunits": "patternUnits",
    "spreadmethod": "spreadMethod",
    "stddeviation": "stdDeviation",
}


class Node:
    __slots__ = ("tag", "attrs", "children", "text")

    def __init__(self, tag: str, attrs: Optional[Dict[str, str]] = None, text: str = ""):
        self.tag = tag  # "#text", "#comment", or tagname
        self.attrs: Dict[str, str] = attrs or {}
        self.children: List["Node"] = []
        self.text = text

    def classes(self) -> List[str]:
        cls = self.attrs.get("class", "")
        return cls.split() if cls else []

    def has_class(self, name: str) -> bool:
        return name in self.classes()

    def inner_text(self) -> str:
        if self.tag == "#text":
            return self.text
        if self.tag == "#comment":
            return ""
        return "".join(c.inner_text() for c in self.children)

    def find_all(self, *, tag: Optional[str] = None, cls: Optional[str] = None, attr_id: Optional[str] = None) -> List["Node"]:
        out: List[Node] = []
        for ch in self.children:
            if ch.tag.startswith("#"):
                continue
            ok = True
            if tag is not None and ch.tag != tag:
                ok = False
            if cls is not None and not ch.has_class(cls):
                ok = False
            if attr_id is not None and ch.attrs.get("id") != attr_id:
                ok = False
            if ok:
                out.append(ch)
            out.extend(ch.find_all(tag=tag, cls=cls, attr_id=attr_id))
        return out

    def find_first(self, *, tag: Optional[str] = None, cls: Optional[str] = None, attr_id: Optional[str] = None) -> Optional["Node"]:
        res = self.find_all(tag=tag, cls=cls, attr_id=attr_id)
        return res[0] if res else None

    def to_html(self, in_svg: bool = False) -> str:
        if self.tag == "#text":
            return html_lib.escape(self.text, quote=False)
        if self.tag == "#comment":
            return ""
        now_svg = in_svg or self.tag == "svg"
        attr_parts = []
        for k, v in self.attrs.items():
            out_k = SVG_CASE_ATTRS.get(k, k) if now_svg else k
            if v == "" and out_k in ("disabled", "checked", "selected", "readonly"):
                attr_parts.append(out_k)
            else:
                attr_parts.append(f'{out_k}="{html_lib.escape(v, quote=True)}"')
        attr_str = (" " + " ".join(attr_parts)) if attr_parts else ""
        if self.tag in VOID_TAGS:
            return f"<{self.tag}{attr_str} />"
        inner = "".join(c.to_html(in_svg=now_svg) for c in self.children)
        return f"<{self.tag}{attr_str}>{inner}</{self.tag}>"

    def inner_html(self, in_svg: bool = False) -> str:
        now_svg = in_svg or self.tag == "svg"
        return "".join(c.to_html(in_svg=now_svg) for c in self.children)


class TreeBuilder(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Node("root")
        self.stack: List[Node] = [self.root]
        self.raw_mode: Optional[str] = None

    def handle_starttag(self, tag: str, attrs: List[Tuple[str, Optional[str]]]):
        t = tag.lower()
        attr_dict = {k.lower(): (v if v is not None else "") for k, v in attrs}
        node = Node(t, attr_dict)
        self.stack[-1].children.append(node)
        if t not in VOID_TAGS:
            self.stack.append(node)
            if t in ("script", "style"):
                self.raw_mode = t

    def handle_startendtag(self, tag: str, attrs: List[Tuple[str, Optional[str]]]):
        t = tag.lower()
        attr_dict = {k.lower(): (v if v is not None else "") for k, v in attrs}
        node = Node(t, attr_dict)
        self.stack[-1].children.append(node)

    def handle_endtag(self, tag: str):
        t = tag.lower()
        if t in VOID_TAGS:
            return
        if self.raw_mode == t:
            self.raw_mode = None
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i].tag == t:
                del self.stack[i:]
                break

    def handle_data(self, data: str):
        if data:
            self.stack[-1].children.append(Node("#text", text=data))

    def handle_comment(self, data: str):
        pass


def parse_html(raw: str) -> Node:
    tb = TreeBuilder()
    tb.feed(raw)
    tb.close()
    return tb.root


def clean_text(s: str) -> str:
    return re.sub(r"\s+", " ", s).strip()


def detect_tool_id(node: Node) -> Optional[str]:
    nid = node.attrs.get("id", "")
    if nid == "calc-cluster":
        return "k8s-cluster-sizing"
    if nid == "calc-hpa":
        return "k8s-hpa-simulator"
    if nid == "cs-tabs":
        return "k8s-cheatsheet"

    # Check inner control IDs
    inner_ids = {el.attrs.get("id", "") for el in node.find_all() if el.attrs.get("id")}
    if "vuln-cvss" in inner_ids:
        return "appsec-vuln-triage"
    if "roi-devs" in inner_ids:
        return "appsec-shift-left-roi"
    if "cvss-av" in inner_ids:
        return "pentest-cvss-v31"
    if "hash-type" in inner_ids:
        return "pentest-hashcat-gpu"
    if "ebios-dep" in inner_ids:
        return "grc-ebios-rm"
    if "iso-staff" in inner_ids:
        return "grc-iso27006-audit"
    if "bigo-n" in inner_ids:
        return "ds-bigo-comparator"
    if "struct-need" in inner_ids:
        return "ds-structure-advisor"
    if "cvss4-av" in inner_ids:
        return "vuln-cvss-v4-comparator"
    if "ssvc-exp" in inner_ids:
        return "vuln-epss-ssvc-prioritizer"
    if "perm-special" in inner_ids:
        return "linux-chmod-umask-calc"
    if "use-load" in inner_ids:
        return "linux-perf-use-diagnoser"
    if "cidr-ip" in inner_ids:
        return "net-cidr-subnet-calc"
    if "lat-rtt" in inner_ids:
        return "net-latency-bdp-sim"
    if "aisec-autonomy" in inner_ids:
        return "aisec-agent-risk-calc"
    if "aiact-domain" in inner_ids:
        return "aisec-aiact-classifier"
    if "arch-domain" in inner_ids:
        return "craft-arch-advisor"
    if "git-scenario" in inner_ids:
        return "craft-git-recovery"
    return None


def extract_code_block(node: Node) -> Dict[str, Any]:
    bar = node.find_first(cls="code-bar")
    fname = ""
    lang = "plaintext"
    if bar:
        fn_node = bar.find_first(cls="fname")
        if fn_node:
            fname = clean_text(fn_node.inner_text())
        # spans inside code-bar excluding fname
        for sp in bar.find_all(tag="span"):
            if not sp.has_class("tl") and not sp.has_class("fname"):
                txt = clean_text(sp.inner_text()).lower()
                if txt:
                    lang = txt
                    break
    pre = node.find_first(tag="pre")
    code_el = pre.find_first(tag="code") if pre else node.find_first(tag="code")
    if code_el:
        for c in code_el.classes():
            if c.startswith("language-"):
                lang = c.replace("language-", "", 1)
                break
        code_text = code_el.inner_text()
    elif pre:
        code_text = pre.inner_text()
    else:
        code_text = node.inner_text()

    return {
        "type": "code",
        "language": lang or "plaintext",
        "filename": fname,
        "code": code_text.strip("\n"),
    }


def extract_quiz_hub(node: Node, course_slug: str, lesson_id: str) -> Dict[str, Any]:
    mod_id = node.attrs.get("data-module", lesson_id)
    title_node = node.find_first(cls="quiz-hub-title")
    title = clean_text(title_node.inner_text()) if title_node else "Évaluation des connaissances"
    questions: List[Dict[str, Any]] = []

    for idx, qitem in enumerate(node.find_all(cls="quiz-item"), 1):
        qid = qitem.attrs.get("data-qid", f"{course_slug}-{mod_id}-q{idx:02d}")
        diff_node = qitem.find_first(cls="q-difficulty")
        topic = clean_text(diff_node.inner_text()) if diff_node else ""
        qtext_node = qitem.find_first(cls="quiz-q-text")
        q_html = qtext_node.inner_html().strip() if qtext_node else ""

        opts = []
        for opt in qitem.find_all(cls="quiz-opt"):
            letter = opt.attrs.get("data-opt", "").strip()
            is_correct = opt.attrs.get("data-correct") == "true"
            otext_node = opt.find_first(cls="opt-text")
            if otext_node:
                opt_html = otext_node.inner_html().strip()
            else:
                # fallback removing letter span
                opt_html = opt.inner_html().strip()
            opts.append({
                "letter": letter,
                "html": opt_html,
                "isCorrect": is_correct,
            })

        expl_node = qitem.find_first(cls="quiz-explanation")
        expl_html = expl_node.inner_html().strip() if expl_node else ""
        questions.append({
            "id": qid,
            "qNum": idx,
            "topic": topic,
            "questionHtml": q_html,
            "options": opts,
            "explanationHtml": expl_html,
        })

    return {
        "type": "quiz",
        "hubId": f"{course_slug}:{mod_id}",
        "title": title,
        "questions": questions,
    }


def extract_solfege_quiz(node: Node, course_slug: str, lesson_id: str) -> Dict[str, Any]:
    questions: List[Dict[str, Any]] = []
    for idx, qb in enumerate(node.find_all(cls="quiz-block"), 1):
        q_num = qb.attrs.get("data-q", str(idx))
        ans = qb.attrs.get("data-answer", "").strip().upper()
        badge_node = qb.find_first(cls="quiz-badge")
        topic = clean_text(badge_node.inner_text()) if badge_node else ""
        qtext_node = qb.find_first(cls="quiz-q")
        q_html = qtext_node.inner_html().strip() if qtext_node else ""

        opts = []
        for opt in qb.find_all(cls="quiz-opt"):
            letter = opt.attrs.get("data-opt", "").strip().upper()
            is_correct = (letter == ans) or (opt.attrs.get("data-correct") == "true")
            # Remove <span class="quiz-opt-letter">...</span>
            parts = []
            for ch in opt.children:
                if not ch.tag.startswith("#") and ch.has_class("quiz-opt-letter"):
                    continue
                parts.append(ch.to_html())
            opt_html = "".join(parts).strip()
            opts.append({
                "letter": letter,
                "html": opt_html,
                "isCorrect": is_correct,
            })

        expl_node = qb.find_first(cls="quiz-explanation")
        expl_html = expl_node.inner_html().strip() if expl_node else ""
        questions.append({
            "id": f"{course_slug}-{lesson_id}-q{idx:02d}",
            "qNum": int(q_num) if q_num.isdigit() else idx,
            "topic": topic,
            "questionHtml": q_html,
            "options": opts,
            "explanationHtml": expl_html,
        })

    return {
        "type": "quiz",
        "hubId": f"{course_slug}:{lesson_id}-quiz",
        "title": "Grand Quiz d'Évaluation Finale",
        "questions": questions,
    }


def extract_checklist_ul(node: Node, course_slug: str, lesson_id: str, seq: int, title: str = "") -> Dict[str, Any]:
    items = []
    for idx, li in enumerate(node.find_all(tag="li"), 1):
        inp = li.find_first(tag="input")
        raw_id = inp.attrs.get("id", "") if inp else ""
        item_id = f"{course_slug}:{lesson_id}:{raw_id or f'c{seq}-{idx}'}"
        lbl = li.find_first(tag="label")
        if lbl:
            # Remove input and .box span if present
            parts = []
            for ch in lbl.children:
                if not ch.tag.startswith("#") and (ch.tag == "input" or ch.has_class("box")):
                    continue
                parts.append(ch.to_html())
            label_html = "".join(parts).strip()
        else:
            label_html = li.inner_html().strip()
        items.append({"id": item_id, "html": label_html})
    return {
        "type": "checklist",
        "checklistId": f"{course_slug}:{lesson_id}:list-{seq}",
        "title": title,
        "items": items,
    }


def extract_k8s_chk_card(node: Node, course_slug: str, lesson_id: str, seq: int) -> Dict[str, Any]:
    title_node = node.find_first(cls="chk-title")
    title = clean_text(title_node.inner_text()) if title_node else f"Checklist {seq}"
    items = []
    for idx, lbl in enumerate(node.find_all(cls="chk-item"), 1):
        inp = lbl.find_first(tag="input")
        chk_id = (inp.attrs.get("data-chk-id") or inp.attrs.get("id") or f"k8s-{seq}-{idx}") if inp else f"k8s-{seq}-{idx}"
        item_id = f"{course_slug}:{chk_id}"
        t_node = lbl.find_first(cls="chk-txt-title")
        d_node = lbl.find_first(cls="chk-txt-desc")
        if t_node:
            t_html = t_node.inner_html().strip()
            d_html = d_node.inner_html().strip() if d_node else ""
            label_html = f"<strong>{t_html}</strong>" + (f" — {d_html}" if d_html else "")
        else:
            label_html = lbl.inner_html().strip()
        items.append({"id": item_id, "html": label_html})
    return {
        "type": "checklist",
        "checklistId": f"{course_slug}:{lesson_id}:card-{seq}",
        "title": title,
        "items": items,
    }


def process_lesson_children(
    nodes: List[Node],
    course_slug: str,
    lesson_id: str,
    state: Dict[str, Any],
) -> List[Dict[str, Any]]:
    blocks: List[Dict[str, Any]] = []
    html_buf: List[str] = []

    def flush_html():
        joined = "".join(html_buf).strip()
        html_buf.clear()
        if joined:
            # Wrap bare <table> in <div class="table-wrap"> if needed
            blocks.append({"type": "html", "html": joined})

    for ch in nodes:
        if ch.tag == "#text":
            if ch.text.strip():
                html_buf.append(html_lib.escape(ch.text, quote=False))
            else:
                html_buf.append(ch.text)
            continue
        if ch.tag == "#comment":
            continue

        # Skip lesson header & lead (handled at top of lesson)
        if ch.has_class("mod-head") and not state["seen_content"]:
            continue
        if ch.tag == "p" and ch.has_class("lead") and not state["seen_lead"]:
            state["seen_lead"] = True
            continue
        if ch.has_class("lesson-foot"):
            continue
        if ch.has_class("chk-banner"):
            continue
        if ch.attrs.get("id") == "cs-content":
            continue

        # Standalone code-bar right before <pre>
        if ch.tag == "div" and ch.has_class("code-bar"):
            fn_node = ch.find_first(cls="fname")
            lang_val = ""
            for sp in ch.find_all(tag="span"):
                if not sp.has_class("tl") and not sp.has_class("fname"):
                    t = clean_text(sp.inner_text()).lower()
                    if t:
                        lang_val = t
                        break
            state["pending_codebar"] = {
                "filename": clean_text(fn_node.inner_text()) if fn_node else "",
                "language": lang_val,
            }
            continue

        # Code block
        if ch.tag == "div" and ch.has_class("code"):
            state["seen_content"] = True
            state.pop("pending_codebar", None)
            flush_html()
            blocks.append(extract_code_block(ch))
            continue

        # Standalone <pre><code>
        if ch.tag == "pre":
            state["seen_content"] = True
            flush_html()
            cb = extract_code_block(ch)
            pending = state.pop("pending_codebar", None)
            if pending:
                if not cb["filename"] and pending["filename"]:
                    cb["filename"] = pending["filename"]
                if cb["language"] == "plaintext" and pending["language"]:
                    cb["language"] = pending["language"]
            blocks.append(cb)
            continue

        # Quiz Hub
        if ch.tag == "div" and ch.has_class("module-quiz-hub"):
            state["seen_content"] = True
            flush_html()
            qblock = extract_quiz_hub(ch, course_slug, lesson_id)
            state["quiz_count"] += len(qblock["questions"])
            blocks.append(qblock)
            continue

        # Solfège quiz container
        if ch.attrs.get("id") == "quiz-container" or ch.has_class("quiz-block"):
            state["seen_content"] = True
            flush_html()
            wrapper = ch if ch.attrs.get("id") == "quiz-container" else Node("div", children=[ch])
            qblock = extract_solfege_quiz(wrapper, course_slug, lesson_id)
            state["quiz_count"] += len(qblock["questions"])
            blocks.append(qblock)
            continue

        # Interactive tool / calculator
        tool_id = detect_tool_id(ch)
        if tool_id:
            state["seen_content"] = True
            flush_html()
            state["tools"].append(tool_id)
            blocks.append({"type": "tool", "toolId": tool_id})
            continue

        # Kubernetes checklist card
        if ch.tag == "div" and ch.has_class("chk-card"):
            state["seen_content"] = True
            flush_html()
            state["chk_seq"] += 1
            cblock = extract_k8s_chk_card(ch, course_slug, lesson_id, state["chk_seq"])
            state["checklist_count"] += len(cblock["items"])
            blocks.append(cblock)
            continue

        # Standard checklist UL (class checklist/check or any UL containing checkboxes)
        if ch.tag == "ul" and (
            ch.has_class("checklist")
            or ch.has_class("check")
            or any(inp.attrs.get("type") == "checkbox" for inp in ch.find_all(tag="input"))
        ):
            state["seen_content"] = True
            flush_html()
            state["chk_seq"] += 1
            cblock = extract_checklist_ul(ch, course_slug, lesson_id, state["chk_seq"])
            state["checklist_count"] += len(cblock["items"])
            blocks.append(cblock)
            continue

        # Container elements that may hold nested blocks (e.g., grid g2 around checklists in AI/C#/DS, or calc-box used as card wrapper in Pentest/DS)
        has_special_descendant = bool(
            ch.find_first(cls="code")
            or ch.find_first(tag="pre")
            or ch.find_first(cls="module-quiz-hub")
            or ch.find_first(cls="checklist")
            or ch.find_first(cls="check")
            or ch.find_first(cls="chk-card")
            or ch.find_first(attr_id="cs-tabs")
            or ch.find_first(attr_id="quiz-container")
            or any(inp.attrs.get("type") == "checkbox" for inp in ch.find_all(tag="input"))
            or detect_tool_id(ch)
        )
        if has_special_descendant and ch.tag in ("div", "section", "p", "i"):
            state["seen_content"] = True
            sub_blocks = process_lesson_children(ch.children, course_slug, lesson_id, state)
            if sub_blocks:
                flush_html()
                blocks.extend(sub_blocks)
            continue

        state["seen_content"] = True
        if ch.tag == "table":
            html_buf.append(f'<div class="table-wrap">{ch.to_html()}</div>')
        else:
            html_buf.append(ch.to_html())

    flush_html()
    return blocks


def sanitize_raw_html(raw: str) -> str:
    # Fix malformed KaTeX tag artifact x_{<i} in AI Engineer serving lesson
    raw = raw.replace('p_{m_d}(\\tilde{x}_i \\mid="" p="" x_{<i})}\\right)$$<="">', 'p_{m_d}(\\tilde{x}_i \\mid x_{&lt;i})}\\right)$$</p>')
    raw = raw.replace("x_{<i}", "x_{&lt;i}")
    return raw


def extract_course(spec: Dict[str, Any]) -> Tuple[Dict[str, Any], List[Dict[str, Any]]]:
    path = WORKSPACE / spec["file"]
    raw = sanitize_raw_html(path.read_text(encoding="utf-8"))
    doc = parse_html(raw)

    title_el = doc.find_first(tag="title")
    course_title = clean_text(title_el.inner_text()) if title_el else spec["shortTitle"]

    # Extract sidebar parts & lesson link metadata
    outline = doc.find_first(cls="outline")
    parts_meta: List[Dict[str, Any]] = []
    lk_info: Dict[str, Dict[str, str]] = {}

    if outline:
        for part_node in outline.find_all(cls="part"):
            ph = part_node.find_first(cls="part-h")
            part_title = clean_text(ph.inner_text()) if ph else "Parcours"
            part_lessons = []
            for lk in part_node.find_all(cls="lk"):
                target = lk.attrs.get("data-target", "").strip()
                if not target:
                    continue
                lt = lk.find_first(cls="lk-t")
                lm = lk.find_first(cls="lk-meta")
                l_title = clean_text(lt.inner_text()) if lt else target
                l_meta = clean_text(lm.inner_text()) if lm else ""
                lk_info[target] = {
                    "partTitle": part_title,
                    "sidebarTitle": l_title,
                    "meta": l_meta,
                }
                part_lessons.append({
                    "id": target,
                    "title": l_title,
                    "meta": l_meta,
                })
            if part_lessons:
                parts_meta.append({"title": part_title, "lessons": part_lessons})

    # Extract lesson sections
    lesson_sections = [
        s for s in doc.find_all(tag="section")
        if s.has_class("lesson") and s.attrs.get("data-lesson")
    ]

    course_dir = COURSES_OUT / spec["slug"]
    course_dir.mkdir(parents=True, exist_ok=True)

    total_quizzes = 0
    total_checklists = 0
    all_tools: List[str] = []
    search_entries: List[Dict[str, Any]] = []
    lesson_quiz_counts: Dict[str, int] = {}

    for order_idx, sec in enumerate(lesson_sections):
        lid = sec.attrs.get("data-lesson", "").strip()
        info = lk_info.get(lid, {"partTitle": "Parcours", "sidebarTitle": lid, "meta": ""})

        mod_head = sec.find_first(cls="mod-head")
        mod_num = ""
        subtitle = ""
        lesson_title = info["sidebarTitle"]

        if mod_head:
            mn = mod_head.find_first(cls="mod-num")
            if mn:
                mod_num = clean_text(mn.inner_text())
            mk = mod_head.find_first(cls="mod-kicker") or mod_head.find_first(cls="mod-meta")
            if mk:
                subtitle = clean_text(mk.inner_text())
            mt = mod_head.find_first(cls="mod-title")
            if mt:
                lesson_title = clean_text(mt.inner_text())

        lead_node = sec.find_first(tag="p", cls="lead")
        lead_html = lead_node.inner_html().strip() if lead_node else ""

        state: Dict[str, Any] = {
            "seen_content": False,
            "seen_lead": False,
            "quiz_count": 0,
            "checklist_count": 0,
            "chk_seq": 0,
            "tools": [],
        }

        blocks = process_lesson_children(sec.children, spec["slug"], lid, state)
        total_quizzes += state["quiz_count"]
        total_checklists += state["checklist_count"]
        lesson_quiz_counts[lid] = state["quiz_count"]
        all_tools.extend(state["tools"])

        # Collect search entries from headings & paragraphs in blocks
        headings = []
        snippets = []
        for b in blocks:
            if b["type"] == "html":
                sub = parse_html(b["html"])
                for h in sub.find_all(cls="sec-head") + sub.find_all(tag="h3"):
                    t = clean_text(h.inner_text())
                    if t:
                        headings.append(t)
                for p in sub.find_all(tag="p"):
                    t = clean_text(p.inner_text())
                    if len(t) > 35:
                        snippets.append(t[:180])
        search_entries.append({
            "courseSlug": spec["slug"],
            "courseTitle": spec["shortTitle"],
            "lessonId": lid,
            "lessonTitle": lesson_title,
            "partTitle": info["partTitle"],
            "headings": headings[:12],
            "body": " ".join(snippets[:10])[:1400],
        })

        lesson_payload = {
            "id": lid,
            "courseSlug": spec["slug"],
            "orderIndex": order_idx,
            "num": mod_num,
            "title": lesson_title,
            "subtitle": subtitle,
            "partTitle": info["partTitle"],
            "leadHtml": lead_html,
            "quizCount": state["quiz_count"],
            "tools": state["tools"],
            "blocks": blocks,
        }
        (course_dir / f"{lid}.json").write_text(
            json.dumps(lesson_payload, ensure_ascii=False),
            encoding="utf-8",
        )

    # Enrich parts_meta with quizCount
    for part in parts_meta:
        for l_meta in part["lessons"]:
            l_meta["quizCount"] = lesson_quiz_counts.get(l_meta["id"], 0)

    course_meta = {
        "slug": spec["slug"],
        "sourceFile": spec["file"],
        "title": course_title,
        "shortTitle": spec["shortTitle"],
        "category": spec["category"],
        "summary": spec["summary"],
        "accentHue": spec["accentHue"],
        "totalLessons": len(lesson_sections),
        "totalQuizQuestions": total_quizzes,
        "totalChecklistItems": total_checklists,
        "tools": sorted(set(all_tools)),
        "lessonOrder": [s.attrs.get("data-lesson", "").strip() for s in lesson_sections],
        "parts": parts_meta,
    }
    return course_meta, search_entries


def main():
    if COURSES_OUT.exists():
        shutil.rmtree(COURSES_OUT)
    COURSES_OUT.mkdir(parents=True, exist_ok=True)
    PUBLIC_DATA.mkdir(parents=True, exist_ok=True)

    catalog = []
    search_index = []
    grand_lessons = 0
    grand_quizzes = 0
    grand_checklists = 0

    for spec in COURSE_SPECS:
        meta, entries = extract_course(spec)
        catalog.append(meta)
        search_index.extend(entries)
        grand_lessons += meta["totalLessons"]
        grand_quizzes += meta["totalQuizQuestions"]
        grand_checklists += meta["totalChecklistItems"]
        print(
            f"[{meta['slug']:18s}] lessons={meta['totalLessons']:2d} | "
            f"quizzes={meta['totalQuizQuestions']:3d} | "
            f"checklists={meta['totalChecklistItems']:2d} | "
            f"tools={meta['tools']}"
        )

    (DATA_DIR / "catalog.json").write_text(
        json.dumps(catalog, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    (PUBLIC_DATA / "search-index.json").write_text(
        json.dumps(search_index, ensure_ascii=False),
        encoding="utf-8",
    )

    print("-" * 72)
    print(f"TOTAL: {len(catalog)} courses | {grand_lessons} lessons | {grand_quizzes} quiz questions | {grand_checklists} checklist items")
    print(f"Search index size: {(PUBLIC_DATA / 'search-index.json').stat().st_size:,} bytes")


if __name__ == "__main__":
    main()
