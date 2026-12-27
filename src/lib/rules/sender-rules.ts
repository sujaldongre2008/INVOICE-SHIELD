import { extractEmailAddress } from "@/lib/eml-parser";
import { SUSPICIOUS_TLDS } from "@/lib/rules/url-rules";
import type { ParsedEmailHeaders, TechnicalCheck } from "@/lib/schemas";
import { getBaseDomain } from "@/lib/url-utils";

export const FREE_EMAIL_PROVIDERS = new Set([
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "yahoo.com",
  "ymail.com",
  "icloud.com",
  "me.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "gmx.com",
]);

const EMAIL_BASIC_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const IN_BODY_EMAIL_REGEX = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;

// Common digit-for-letter lookalikes inside business domain labels (e.g., supp1ies, inv0ice)
const HOMOGLYPH_TOKEN_REGEX = /(?:[a-z]+[01][a-z]+|[a-z]{3,}1[a-z]{2,}|xn--)/i;

const COMMERCIAL_HINT_REGEX =
  /\b(invoice|billing|wire|ach|bank|payment|customs|parcel|shipment|dispatch|accounts?\s+payable|supplier|vendor|receipt|overdue)\b/i;

export interface SenderInspectionResult {
  senderEmail: string;
  senderDomain: string;
  senderBaseDomain: string;
  checks: TechnicalCheck[];
  notVerifiable: string[];
  riskScore: number;
}

function getEmailDomain(email: string): string {
  const at = email.lastIndexOf("@");
  if (at === -1 || at === email.length - 1) return "";
  return email.slice(at + 1).toLowerCase().trim();
}

function getDomainTld(domain: string): string {
  const parts = domain.split(".");
  return parts.length >= 2 ? parts[parts.length - 1].toLowerCase() : "";
}

/**
 * Evaluates sender syntax, free-mail impersonation, lookalike domains,
 * reply-to / in-body contact mismatches, and SPF/DKIM/DMARC headers.
 */
export function inspectSenderAndHeaders(params: {
  sender: string;
  subject?: string;
  body: string;
  headers?: ParsedEmailHeaders;
}): SenderInspectionResult {
  const senderEmail = extractEmailAddress(params.sender || params.headers?.from || "");
  const replyToEmail = extractEmailAddress(params.headers?.replyTo || "");
  const senderDomain = getEmailDomain(senderEmail);
  const senderBaseDomain = senderDomain ? getBaseDomain(senderDomain) : "";
  const combinedText = `${params.subject ?? ""}\n${params.body}`;
  const hasCommercialCue = COMMERCIAL_HINT_REGEX.test(combinedText);

  const checks: TechnicalCheck[] = [];
  const notVerifiable: string[] = [];
  let riskScore = 0;

  // 1. Sender domain syntax, free-mail & lookalike check
  if (!senderEmail) {
    checks.push({
      id: "tc-sender-pattern",
      label: "Sender domain pattern",
      status: "not_verifiable",
      detail:
        "No sender address was supplied. Add the sender email or upload an .eml file for domain checks.",
      ruleId: "SENDER_MISSING",
    });
    notVerifiable.push(
      "Sender address was not supplied, so domain lookalike and free-mail checks could not run."
    );
  } else if (!EMAIL_BASIC_REGEX.test(senderEmail)) {
    riskScore += 2;
    checks.push({
      id: "tc-sender-pattern",
      label: "Sender domain pattern",
      status: "alert",
      detail: `Sender value (${senderEmail}) does not match standard email address syntax.`,
      ruleId: "SENDER_INVALID_SYNTAX",
    });
  } else {
    const tld = getDomainTld(senderDomain);
    const domainLabels = senderBaseDomain.split(".")[0] ?? "";
    const isFreeProvider = FREE_EMAIL_PROVIDERS.has(senderBaseDomain);
    const hasHomoglyph =
      HOMOGLYPH_TOKEN_REGEX.test(domainLabels) || senderDomain.includes("xn--");
    const hasSuspiciousTld = SUSPICIOUS_TLDS.has(tld);

    if (hasHomoglyph || hasSuspiciousTld) {
      const reasons: string[] = [];
      if (hasHomoglyph) {
        riskScore += 3;
        reasons.push(
          "contains lookalike digit/punycode characters (possible brand impersonation)"
        );
      }
      if (hasSuspiciousTld) {
        riskScore += 2;
        reasons.push(`uses a commonly abused TLD (.${tld})`);
      }
      checks.push({
        id: "tc-sender-pattern",
        label: "Sender domain pattern",
        status: "alert",
        detail: `Sender domain (${senderDomain}) ${reasons.join(" and ")}.`,
        ruleId: hasHomoglyph ? "SENDER_LOOKALIKE_DOMAIN" : "SENDER_SUSPICIOUS_TLD",
      });
    } else if (isFreeProvider && hasCommercialCue) {
      riskScore += 2;
      checks.push({
        id: "tc-sender-pattern",
        label: "Sender domain pattern",
        status: "caution",
        detail: `Sent from a free consumer email provider (${senderBaseDomain}) for a billing or shipment notice.`,
        ruleId: "SENDER_FREE_PROVIDER",
      });
    } else if (isFreeProvider) {
      checks.push({
        id: "tc-sender-pattern",
        label: "Sender domain pattern",
        status: "caution",
        detail: `Sent from a free consumer email provider (${senderBaseDomain}). Confirm identity if this claims to be a business.`,
        ruleId: "SENDER_FREE_PROVIDER",
      });
    } else {
      checks.push({
        id: "tc-sender-pattern",
        label: "Sender domain pattern",
        status: "pass",
        detail: `Corporate-style domain (${senderDomain}) with no obvious homoglyph or abusive-TLD signals.`,
        ruleId: "SENDER_DOMAIN_OK",
      });
    }
  }

  // 2. Reply-To mismatch check (when .eml header present)
  if (replyToEmail && senderBaseDomain) {
    const replyDomain = getEmailDomain(replyToEmail);
    const replyBase = replyDomain ? getBaseDomain(replyDomain) : "";
    if (replyBase && replyBase !== senderBaseDomain) {
      riskScore += 2;
      checks.push({
        id: "tc-reply-to",
        label: "Reply-To header alignment",
        status: "alert",
        detail: `Reply-To domain (${replyBase}) differs from From domain (${senderBaseDomain}). Replies may route to an attacker-controlled inbox.`,
        ruleId: "REPLY_TO_MISMATCH",
      });
    } else if (replyBase) {
      checks.push({
        id: "tc-reply-to",
        label: "Reply-To header alignment",
        status: "pass",
        detail: `Reply-To domain matches From domain (${senderBaseDomain}).`,
        ruleId: "REPLY_TO_ALIGNED",
      });
    }
  }

  // 3. In-body contact email domain mismatch
  const bodyEmails = Array.from(
    new Set(
      (params.body.match(IN_BODY_EMAIL_REGEX) ?? []).map((e) => e.toLowerCase())
    )
  );
  if (bodyEmails.length > 0 && senderBaseDomain) {
    const mismatched = bodyEmails.filter((e) => {
      const base = getBaseDomain(getEmailDomain(e));
      return base && base !== senderBaseDomain;
    });
    if (mismatched.length > 0) {
      riskScore += 1;
      checks.push({
        id: "tc-body-domain",
        label: "In-body contact domain match",
        status: "caution",
        detail: `Message body lists contact email domain(s) differing from sender (${mismatched.join(", ")}).`,
        ruleId: "BODY_DOMAIN_MISMATCH",
      });
    } else {
      checks.push({
        id: "tc-body-domain",
        label: "In-body contact domain match",
        status: "pass",
        detail: `In-body contact email matches sender domain (${senderBaseDomain}).`,
        ruleId: "BODY_DOMAIN_MATCH",
      });
    }
  }

  // 4. SPF / DKIM / DMARC header evaluation
  const headers = params.headers;
  if (!headers || !headers.hasAuthHeaders) {
    checks.push({
      id: "tc-auth-headers",
      label: "Email authentication (SPF/DKIM/DMARC)",
      status: "not_verifiable",
      detail:
        "No raw .eml authentication headers supplied. Download and upload the .eml file from your mail client to inspect SPF/DKIM/DMARC.",
      ruleId: "AUTH_HEADERS_MISSING",
    });
    notVerifiable.push(
      "SPF, DKIM, and DMARC cryptographic headers were not supplied (pasted text alone cannot prove sender identity)."
    );
  } else {
    const summaryParts = [
      `SPF: ${headers.spf ?? "not_verifiable"}`,
      `DKIM: ${headers.dkim ?? "not_verifiable"}`,
      `DMARC: ${headers.dmarc ?? "not_verifiable"}`,
    ];
    const values = [headers.spf, headers.dkim, headers.dmarc];
    const hasFail = values.includes("fail");
    const hasSoft =
      values.includes("softfail") || values.includes("none") || values.includes("neutral");
    const hasPass = values.includes("pass");

    if (hasFail) {
      riskScore += 3;
      checks.push({
        id: "tc-auth-headers",
        label: "Email authentication (SPF/DKIM/DMARC)",
        status: "alert",
        detail: `Authentication failure detected — ${summaryParts.join(" · ")}.`,
        ruleId: "AUTH_HEADERS_FAIL",
      });
    } else if (hasSoft) {
      riskScore += 1;
      checks.push({
        id: "tc-auth-headers",
        label: "Email authentication (SPF/DKIM/DMARC)",
        status: "caution",
        detail: `Incomplete or weak authentication — ${summaryParts.join(" · ")}.`,
        ruleId: "AUTH_HEADERS_WEAK",
      });
    } else if (hasPass) {
      checks.push({
        id: "tc-auth-headers",
        label: "Email authentication (SPF/DKIM/DMARC)",
        status: "pass",
        detail: `Passed checks recorded in headers — ${summaryParts.join(" · ")}.`,
        ruleId: "AUTH_HEADERS_PASS",
      });
    } else {
      checks.push({
        id: "tc-auth-headers",
        label: "Email authentication (SPF/DKIM/DMARC)",
        status: "not_verifiable",
        detail: `Authentication headers present but inconclusive — ${summaryParts.join(" · ")}.`,
        ruleId: "AUTH_HEADERS_INCONCLUSIVE",
      });
    }
  }

  return {
    senderEmail,
    senderDomain,
    senderBaseDomain,
    checks,
    notVerifiable,
    riskScore,
  };
}
