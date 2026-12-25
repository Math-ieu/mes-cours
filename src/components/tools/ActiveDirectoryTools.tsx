"use client";

import React, { useMemo, useState } from "react";

export function AdAttackAuditor() {
  const [finding, setFinding] = useState("esc1");
  const [scope, setScope] = useState("tier0");

  const report = useMemo(() => {
    const db: Record<
      string,
      {
        sev: string;
        evts: string;
        fix: string;
        rec: string;
        tone: "ok" | "warn" | "danger";
      }
    > = {
      esc1: {
        sev: "Critique (P0) — Compromission Domaine immédiate",
        evts: "4886 / 4887 (ADCS) + 4768 (PKINIT Cert)",
        fix: "Retirer ENROLLEE_SUPPLIES_SUBJECT ou activer Manager Approval + restreindre les ACL d'enrôlement.",
        rec: "Un utilisateur standard peut demander un certificat client en spécifiant le SAN d'un Domain Admin et obtenir un TGT via PKINIT sans connaître son mot de passe.",
        tone: "danger",
      },
      esc8: {
        sev: "Critique (P0) — Relais NTLM → Certificat DC/Admin",
        evts: "4886 / 4887 (ADCS) + 4624 Type 3 NTLM + logs IIS /certsrv/",
        fix: "Désactiver le rôle Web Enrollment HTTP ou forcer HTTPS + EPA (Extended Protection) + désactiver NTLM sur IIS.",
        rec: "Combiné à une coercition (PetitPotam/PrinterBug), le relais NTLM vers /certsrv/ délivre un certificat au nom du Contrôleur de Domaine, permettant un DCSync immédiat.",
        tone: "danger",
      },
      unconstrained: {
        sev: "Critique (P0) — Capture de TGT en mémoire",
        evts: "4768 / 4769 + 5136 (userAccountControl 0x80000)",
        fix: "Supprimer TRUSTED_FOR_DELEGATION sur tout serveur hors DC ; migrer vers Constrained Delegation ou RBCD ; placer les admins dans Protected Users.",
        rec: "Tout compte s'authentifiant par Kerberos sur un serveur en délégation non contrainte laisse son TGT en mémoire LSASS ; une coercition DC compromet toute la forêt.",
        tone: "danger",
      },
      kerberoast: {
        sev: "Élevée à Critique (P1/P0) — Cassage offline Service Ticket",
        evts: "4769 (TicketEncryptionType 0x17 RC4, anomalie rafale TGS)",
        fix: "Migrer le compte de service vers un gMSA/dMSA (mot de passe 240 caractères), retirer les privilèges Domain Admin et désactiver RC4 au profit d'AES-256.",
        rec: "Tout utilisateur du domaine peut demander un TGS chiffré en RC4 pour un compte avec SPN et le casser hors-ligne sur GPU sans générer d'échec de connexion.",
        tone: "danger",
      },
      "rbcd-maq": {
        sev: "Élevée (P1) — Escalade locale / latérale S4U",
        evts: "4741 (Création compte machine) + 5136 (msDS-AllowedToActOnBehalfOfOtherIdentity) + 4769 (S4U)",
        fix: "Passer ms-DS-MachineAccountQuota à 0, nettoyer les ACL WriteDacl/GenericWrite sur les objets ordinateurs et activer Protected Users.",
        rec: "Avec MAQ=10 par défaut, tout utilisateur crée un compte ordinateur contrôlé puis écrit son SID dans l'attribut RBCD d'un serveur cible pour usurper un administrateur via S4U2Self/S4U2Proxy.",
        tone: "warn",
      },
      "dcsync-acl": {
        sev: "Critique (P0) — Extraction complète de NTDS.dit (krbtgt)",
        evts: "4662 (GUIDs 1131f6ad-9c07-11d1-f79f-00c04fc2dcd2 / 1131f6aa...) depuis une IP non-DC",
        fix: "Révoquer DS-Replication-Get-Changes(-All) de tout compte non-DC (hors Entra Connect isolé en Tier 0) et vérifier AdminSDHolder.",
        rec: "Ces droits autorisent n'importe quel poste à simuler un Contrôleur de Domaine via MS-DRSR et à extraire le hash de krbtgt pour forger un Golden Ticket.",
        tone: "danger",
      },
      "llmnr-smb": {
        sev: "Élevée (P1) — Accès initial & Relais NTLM réseau",
        evts: "4624 Type 3 NTLM + 8004 (Audit NTLM) + détection trafic UDP 5355/137/5353",
        fix: "Désactiver LLMNR, NBT-NS, mDNS et WPAD par GPO ; imposer SMB Signing Required et LDAP Signing + Channel Binding sur 100 % du parc.",
        rec: "Sans signature SMB ni désactivation des protocoles multicast, un attaquant sur le VLAN capture les handshakes NTLMv2 et les relaie immédiatement vers les serveurs vulnérables.",
        tone: "warn",
      },
    };

    const item = db[finding] ?? db.esc1;
    const scopeNote =
      scope === "tier0"
        ? "Périmètre Tier 0 : traitez ce constat en urgence absolue (SLA < 24 h), car sa compromission entraîne la perte totale de la forêt AD."
        : scope === "tier1"
          ? "Périmètre Tier 1 : corrigez prioritairement et vérifiez dans BloodHound qu'aucune session ou ACL ne relie ce serveur au Tier 0."
          : "Périmètre Tier 2 : appliquez la GPO de durcissement globale et vérifiez l'étanchéité Windows LAPS + pare-feu poste-à-poste.";

    return {
      sev: scope === "tier0" ? item.sev : item.sev.replace("P0", "P1"),
      evts: item.evts,
      fix: item.fix,
      rec: `${item.rec} ${scopeNote}`,
      tone: scope === "tier0" ? item.tone : item.tone === "danger" ? ("warn" as const) : item.tone,
    };
  }, [finding, scope]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Auditeur de Vecteurs d&apos;Attaque Active Directory &amp; ADCS</h4>
      <p className="tool-desc">
        Sélectionnez un constat d&apos;audit (BloodHound, PingCastle, Certipy) et le Tier affecté pour obtenir la
        sévérité opérationnelle, la télémétrie Windows Event ID à surveiller et la remédiation prioritaire.
      </p>

      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="ad-finding">Constat d&apos;audit détecté</label>
          <select id="ad-finding" value={finding} onChange={(e) => setFinding(e.target.value)}>
            <option value="esc1">ADCS ESC1 (ENROLLEE_SUPPLIES_SUBJECT + Client Auth)</option>
            <option value="esc8">ADCS ESC8 (Web Enrollment HTTP sans EPA)</option>
            <option value="unconstrained">Délégation Kerberos Non Contrainte (hors DC)</option>
            <option value="kerberoast">Compte Privilégié avec SPN + RC4 activé</option>
            <option value="rbcd-maq">WriteDacl / GenericWrite sur serveur + MAQ = 10</option>
            <option value="dcsync-acl">Compte non-DC avec droits DCSync (Replicating Changes)</option>
            <option value="llmnr-smb">LLMNR/NBT-NS actif + SMB Signing désactivé</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="ad-scope">Périmètre affecté</label>
          <select id="ad-scope" value={scope} onChange={(e) => setScope(e.target.value)}>
            <option value="tier0">Actif Tier 0 (DC / CA / Entra Connect / Admin)</option>
            <option value="tier1">Serveurs Applicatifs (Tier 1)</option>
            <option value="tier2">Postes Utilisateurs (Tier 2)</option>
          </select>
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">Sévérité &amp; Impact</span>
          <span className={`tool-metric-value ${report.tone}`}>{report.sev}</span>
        </div>
        <div>
          <span className="tool-metric-label">Télémétrie SOC / Event IDs</span>
          <span className="tool-metric-value">{report.evts}</span>
        </div>
        <div>
          <span className="tool-metric-label">Remédiation Prioritaire</span>
          <span className="tool-metric-value">{report.fix}</span>
        </div>
        <div className="tool-recommendation">{report.rec}</div>
      </div>
    </div>
  );
}

export function AdTieringValidator() {
  const [account, setAccount] = useState("t0");
  const [target, setTarget] = useState("srv");
  const [auth, setAuth] = useState("kerb");

  const res = useMemo(() => {
    const accRank = account === "t0" ? 0 : account === "t1" ? 1 : 2;
    const tgtRank = target === "paw" || target === "dc" ? 0 : target === "srv" ? 1 : 2;

    if (accRank < tgtRank) {
      return {
        verdict: `VIOLATION CRITIQUE — Fuite Tier ${accRank} vers Tier ${tgtRank}`,
        lsass:
          auth === "silo"
            ? "Bloquée si le Silo d'authentification est réellement en mode Enforce (sinon exposée)"
            : "Très élevée — TGT/Hash extractible depuis LSASS si la machine cible est compromise",
        tone: "danger" as const,
        rec: `Un compte Tier ${accRank} ne doit JAMAIS ouvrir de session (interactive, RDP ou réseau) sur un actif Tier ${tgtRank}. Appliquez des GPO Deny Logon (Deny logon locally/RDP/network) et verrouillez le compte via un Authentication Silo.`,
      };
    }
    if (accRank > tgtRank) {
      return {
        verdict: `NON CONFORME — Compte Tier ${accRank} vers actif Tier ${tgtRank}`,
        lsass: "Surface d'administration incohérente (escalade de flux interdite)",
        tone: "warn" as const,
        rec: `Un compte de niveau inférieur (Tier ${accRank}) ne doit pas administrer un actif de niveau supérieur (Tier ${tgtRank}). Cloisonnez les groupes d'administration locaux par Tier.`,
      };
    }
    if (auth === "ntlm") {
      return {
        verdict: `CONFORME TIER ${accRank}, MAIS AUTHENTIFICATION FAIBLE`,
        lsass: "Exposition élevée (NTLM vulnérable au Pass-the-Hash et au relais)",
        tone: "warn" as const,
        rec: "Le cloisonnement par Tier est respecté, mais l'usage de NTLM ou d'un RDP non protégé expose les secrets. Passez sur Kerberos AES-256, Protected Users, Remote Credential Guard et Authentication Silo.",
      };
    }
    if (auth === "silo") {
      return {
        verdict: `CONFORME ANSSI / MICROSOFT — Tier ${accRank} Verrouillé`,
        lsass: "Minimale (Protected Users + Silo + Credential Guard VBS/VTL1)",
        tone: "ok" as const,
        rec: `Posture exemplaire pour le Tier ${accRank} : la restriction cryptographique par Authentication Silo, l'absence de NTLM/RC4 et l'isolation VBS réduisent drastiquement le risque de vol de credentials.`,
      };
    }
    return {
      verdict: `CONFORME TIER ${accRank} — Renforcement Recommandé`,
      lsass: "Modérée (Kerberos sans Silo ni Protected Users)",
      tone: "ok" as const,
      rec: `Alignement Tier ${accRank} → Tier ${tgtRank} valide. Pour atteindre le niveau cible ANSSI, ajoutez le compte dans Protected Users et attachez un Authentication Silo restreint aux PAW autorisées.`,
    };
  }, [account, target, auth]);

  return (
    <div className="tool-panel">
      <h4 className="tool-title">Validateur Modèle en Tiers (Tier 0 / Tier 1 / Tier 2) &amp; Exposition LSASS</h4>
      <p className="tool-desc">
        Testez une combinaison Compte Administrateur × Machine Cible × Méthode d&apos;Authentification pour vérifier sa
        conformité au modèle en Tiers ANSSI/Microsoft et évaluer l&apos;exposition des credentials en mémoire.
      </p>

      <div className="tool-grid">
        <div className="tool-field">
          <label htmlFor="tier-account">Niveau du compte utilisé</label>
          <select id="tier-account" value={account} onChange={(e) => setAccount(e.target.value)}>
            <option value="t0">Compte Tier 0 (Domain Admin / ADCS Admin)</option>
            <option value="t1">Compte Tier 1 (Admin Serveurs Applicatifs)</option>
            <option value="t2">Compte Tier 2 (Helpdesk / Support Postes)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="tier-target">Machine cible de la connexion</label>
          <select id="tier-target" value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="paw">PAW Tier 0 dédiée (sans Internet)</option>
            <option value="dc">Contrôleur de Domaine / Serveur Tier 0</option>
            <option value="srv">Serveur Applicatif (Tier 1)</option>
            <option value="wkst">Poste Utilisateur standard (Tier 2)</option>
          </select>
        </div>
        <div className="tool-field">
          <label htmlFor="tier-auth">Protection d&apos;authentification</label>
          <select id="tier-auth" value={auth} onChange={(e) => setAuth(e.target.value)}>
            <option value="silo">Protected Users + Auth Silo + Credential Guard</option>
            <option value="kerb">Kerberos standard (sans Silo ni Protected Users)</option>
            <option value="ntlm">RDP classique / NTLM (crédentiels exposés)</option>
          </select>
        </div>
      </div>

      <div className="tool-results">
        <div>
          <span className="tool-metric-label">Verdict Conformité Tiering</span>
          <span className={`tool-metric-value ${res.tone}`}>{res.verdict}</span>
        </div>
        <div>
          <span className="tool-metric-label">Exposition Crédentiels</span>
          <span className="tool-metric-value">{res.lsass}</span>
        </div>
        <div className="tool-recommendation">{res.rec}</div>
      </div>
    </div>
  );
}
