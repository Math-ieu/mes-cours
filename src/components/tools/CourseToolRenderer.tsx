"use client";

import React from "react";
import { AppSecShiftLeftRoiCalculator, AppSecVulnTriageCalculator } from "./AppSecCalculators";
import { PentestCvssV31Calculator, PentestHashcatCalculator } from "./PentestCalculators";
import { GrcEbiosRmCalculator, GrcIsoAuditCalculator } from "./GrcCalculators";
import { K8sCheatSheetWidget, K8sClusterSizingCalculator, K8sHpaSimulator } from "./KubernetesTools";
import { DsBigOComparator, DsStructureAdvisor } from "./DataStructuresTools";
import { VulnCvssV4Comparator, VulnEpssSsvcPrioritizer } from "./VulnScoringTools";
import { LinuxChmodUmaskCalculator, LinuxPerfUseDiagnoser } from "./LinuxSystemTools";
import { NetworkCidrCalculator, NetworkLatencyBdpSimulator } from "./NetworkTools";
import { AiSecAgentRiskCalculator, AiSecAiActClassifier } from "./AiSecurityTools";
import { CraftArchitectureAdvisor, CraftGitRecoveryAssistant } from "./CraftArchitectureTools";
import { AdAttackAuditor, AdTieringValidator } from "./ActiveDirectoryTools";
import { SreAlertBurnRateConfigurator, SreSloBudgetCalculator } from "./SreObservabilityTools";
import { AgentArchitectureSelector, AgentFinopsCalculator } from "./AgenticMcpTools";
import { TelecomLinkBudgetCalculator, TelecomThroughputCalculator } from "./TelecomRadioTools";

export function CourseToolRenderer({ toolId }: { toolId: string }) {
  switch (toolId) {
    case "appsec-vuln-triage":
      return <AppSecVulnTriageCalculator />;
    case "appsec-shift-left-roi":
      return <AppSecShiftLeftRoiCalculator />;
    case "pentest-cvss-v31":
      return <PentestCvssV31Calculator />;
    case "pentest-hashcat-gpu":
      return <PentestHashcatCalculator />;
    case "grc-ebios-rm":
      return <GrcEbiosRmCalculator />;
    case "grc-iso27006-audit":
      return <GrcIsoAuditCalculator />;
    case "k8s-cluster-sizing":
      return <K8sClusterSizingCalculator />;
    case "k8s-hpa-simulator":
      return <K8sHpaSimulator />;
    case "k8s-cheatsheet":
      return <K8sCheatSheetWidget />;
    case "ds-bigo-comparator":
      return <DsBigOComparator />;
    case "ds-structure-advisor":
      return <DsStructureAdvisor />;
    case "vuln-cvss-v4-comparator":
      return <VulnCvssV4Comparator />;
    case "vuln-epss-ssvc-prioritizer":
      return <VulnEpssSsvcPrioritizer />;
    case "linux-chmod-umask-calc":
      return <LinuxChmodUmaskCalculator />;
    case "linux-perf-use-diagnoser":
      return <LinuxPerfUseDiagnoser />;
    case "net-cidr-subnet-calc":
      return <NetworkCidrCalculator />;
    case "net-latency-bdp-sim":
      return <NetworkLatencyBdpSimulator />;
    case "aisec-agent-risk-calc":
      return <AiSecAgentRiskCalculator />;
    case "aisec-aiact-classifier":
      return <AiSecAiActClassifier />;
    case "craft-arch-advisor":
      return <CraftArchitectureAdvisor />;
    case "craft-git-recovery":
      return <CraftGitRecoveryAssistant />;
    case "ad-attack-auditor":
      return <AdAttackAuditor />;
    case "ad-tiering-validator":
      return <AdTieringValidator />;
    case "sre-slo-budget-calc":
      return <SreSloBudgetCalculator />;
    case "sre-alert-mwmbr-sim":
      return <SreAlertBurnRateConfigurator />;
    case "agent-arch-selector":
      return <AgentArchitectureSelector />;
    case "agent-finops-calc":
      return <AgentFinopsCalculator />;
    case "telecom-throughput-calc":
      return <TelecomThroughputCalculator />;
    case "telecom-link-budget-calc":
      return <TelecomLinkBudgetCalculator />;
    default:
      return null;
  }
}
