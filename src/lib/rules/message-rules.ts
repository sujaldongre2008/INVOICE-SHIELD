import { inspectSenderAndHeaders } from "@/lib/rules/sender-rules";
import { inspectUrlOffline } from "@/lib/rules/url-rules";
import {
  INDICATOR_CATEGORY_LABELS,
  type ConcernLevel,
  type DefangedLink,
  type EvidenceQuote,
  type IndicatorCategory,
  type IndicatorFinding,
  type InlineHighlight,
  type NextStep,
  type ParsedEmailHeaders,
  type TechnicalCheck,
} from "@/lib/schemas";
import { extractUrlsFromText } from "@/lib/url-utils";

interface PhraseRule {
  id: string;
  category: IndicatorCategory;
  concern: ConcernLevel;
  weight: number;
  title: string;
  explanation: string;
  regex: RegExp;
}

interface CandidateSpan {
  start: number;
  end: number;
  text: string;
  category: IndicatorCategory;
  concern: ConcernLevel;
  title: string;
  explanation: string;
  weight: number;
}

const PHRASE_RULES: PhraseRule[] = [
  {
    id: "BANK_REDIRECT",
    category: "bank_detail_change",
    concern: "high",
    weight: 4,
    title: "Bank detail change",
    explanation:
      "Requests redirecting wire/ACH funds or switching to new bank account details.",
    regex:
      /\b(?:new\s+beneficiary\s+account|updated?\s+(?:bank|banking|routing|account)\s+details?|wire\s+transfers?\s+and\s+ach\s+payments?\s+must\s+be\s+redirected|redirected\s+immediately\s+to\s+our\s+new\s+.*?account|primary\s+operating\s+account\s+is\s+currently\s+under\s+.*?audit|temporarily\s+frozen)\b/gi,
  },
  {
    id: "BANK_INFO_CHANGE_GENERAL",
    category: "bank_detail_change",
    concern: "high",
    weight: 3,
    title: "Bank detail change",
    explanation:
      "References changing payment routing, IBAN, SWIFT, or bank account numbers.",
    regex:
      /\b(?:new\s+routing\s+number|new\s+iban|change\s+(?:of|to)\s+bank\s+details|updated?\s+wire\s+instructions?|send\s+(?:payment|funds)\s+to\s+(?:a\s+)?new\s+account)\b/gi,
  },
  {
    id: "ANTI_CALLBACK_COERCION",
    category: "threat_coercion",
    concern: "high",
    weight: 4,
    title: "Threat or coercion",
    explanation:
      "Actively discourages independent phone verification with the supplier or main office.",
    regex:
      /\b(?:do\s+not\s+call|don't\s+call|avoid\s+calling|do\s+not\s+contact\s+our\s+main\s+office|keep\s+this\s+(?:change\s+)?confidential|reply\s+directly\s+to\s+[^\s]+)\b/gi,
  },
  {
    id: "DISRUPTION_THREAT",
    category: "threat_coercion",
    concern: "high",
    weight: 2,
    title: "Penalty or suspension threat",
    explanation:
      "Threatens penalties, shipment suspension, legal action, or collections to force quick payment.",
    regex:
      /\b(?:shipment\s+suspension|escalation\s+to\s+collections|account\s+will\s+be\s+suspended|legal\s+action|service\s+termination|late\s+penalties)\b/gi,
  },
  {
    id: "URGENT_DEADLINE_HIGH",
    category: "urgency_pressure",
    concern: "high",
    weight: 2,
    title: "Urgency & pressure",
    explanation:
      "Imposes an aggressive same-day or 24-hour deadline to rush payment approval.",
    regex:
      /\b(?:within\s+24\s+hours|final\s+notice|immediate(?:ly)?\s+(?:payment|transfer|wire)|overdue\s+balance|pay\s+now\s+to\s+avoid)\b/gi,
  },
  {
    id: "URGENT_DEADLINE_MEDIUM",
    category: "urgency_pressure",
    concern: "medium",
    weight: 1,
    title: "Urgency & pressure",
    explanation:
      "Uses time pressure encouraging quick action before normal review.",
    regex: /\b(?:before\s+end\s+of\s+day|action\s+required|urgent\s+request|asap)\b/gi,
  },
  {
    id: "UNUSUAL_FEE",
    category: "unusual_fee",
    concern: "medium",
    weight: 2,
    title: "Unusual fee",
    explanation:
      "Requests an unexpected small customs, release, or storage fee — a common phishing lure.",
    regex:
      /\b(?:customs\s+clearance\s+fee|return-to-sender\s+storage\s+charges|parcel\s+release\s+fee|redelivery\s+fee|unexpected\s+handling\s+fee)\b/gi,
  },
];

const CONCERN_RANK: Record<ConcernLevel, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

function isSentenceBoundaryDot(text: string, index: number): boolean {
  const ch = text[index];
  if (ch !== "." && ch !== "!" && ch !== "?") return false;
  // Ignore dots inside URLs, domains, emails, or decimal amounts (e.g. "$18,450.00", "a.xyz")
  const next = text[index + 1];
  return next === undefined || /\s/.test(next);
}

function expandToSentenceBounds(
  text: string,
  matchStart: number,
  matchEnd: number
): { start: number; end: number } {
  // Keep expansion within the same line and reasonable readable sentence length.
  let lineStart = text.lastIndexOf("\n", matchStart - 1);
  lineStart = lineStart === -1 ? 0 : lineStart + 1;

  let lineEnd = text.indexOf("\n", matchEnd);
  lineEnd = lineEnd === -1 ? text.length : lineEnd;

  let start = matchStart;
  while (start > lineStart) {
    if (isSentenceBoundaryDot(text, start - 1)) break;
    start -= 1;
  }

  let end = matchEnd;
  while (end < lineEnd) {
    if (isSentenceBoundaryDot(text, end)) {
      end += 1;
      break;
    }
    end += 1;
  }

  while (start < matchStart && /\s/.test(text[start])) start += 1;
  while (end > matchEnd && /\s/.test(text[end - 1])) end -= 1;

  // Fallback to exact match if expanded clause is excessively long.
  if (end - start > 260) {
    return { start: matchStart, end: matchEnd };
  }
  return { start, end };
}

function resolveNonOverlappingSpans(candidates: CandidateSpan[]): InlineHighlight[] {
  const prioritized = [...candidates].sort((a, b) => {
    if (CONCERN_RANK[b.concern] !== CONCERN_RANK[a.concern]) {
      return CONCERN_RANK[b.concern] - CONCERN_RANK[a.concern];
    }
    if (b.end - b.start !== a.end - a.start) {
      return b.end - b.start - (a.end - a.start);
    }
    return a.start - b.start;
  });

  const accepted: CandidateSpan[] = [];
  for (const cand of prioritized) {
    const overlaps = accepted.some(
      (existing) => cand.start < existing.end && cand.end > existing.start
    );
    if (!overlaps) {
      accepted.push(cand);
    }
  }

  // Sort chronologically in the message body and assign sequential [1]..[N]
  accepted.sort((a, b) => a.start - b.start);

  return accepted.map((span, idx) => ({
    id: `hl-rule-${idx + 1}`,
    index: idx + 1,
    start: span.start,
    end: span.end,
    text: span.text,
    category: span.category,
    concern: span.concern,
    title: span.title,
    explanation: span.explanation,
    source: "rule",
  }));
}

function buildSafeNextSteps(concern: ConcernLevel, hasLinks: boolean): NextStep[] {
  const steps: NextStep[] = [];
  if (concern === "high") {
    steps.push(
      {
        id: "ns-1",
        label: "Hold any wire, ACH, or card payment immediately until verified.",
        completed: false,
      },
      {
        id: "ns-2",
        label:
          "Call the vendor using a previously saved phone number — never contact details inside this message.",
        completed: false,
      }
    );
  } else if (concern === "medium") {
    steps.push({
      id: "ns-1",
      label:
        "Confirm this request directly inside the vendor's official website or app.",
      completed: false,
    });
  } else {
    steps.push({
      id: "ns-1",
      label:
        "Verify the charge matches your expected billing schedule or bank statement.",
      completed: false,
    });
  }

  if (hasLinks) {
    steps.push({
      id: "ns-link",
      label: "Avoid clicking embedded links; use your own saved bookmarks instead.",
      completed: false,
    });
  }

  steps.push({
    id: "ns-eml",
    label:
      "Download the raw .eml file if you need to inspect SPF/DKIM/DMARC authentication headers.",
    completed: false,
  });

  if (concern !== "low") {
    steps.push({
      id: "ns-report",
      label:
        "If money or credentials are at risk, export this PDF report and check CERT-In / cybercrime.gov.in.",
      completed: false,
    });
  }

  return steps;
}

export interface OfflineAnalysisOutput {
  concern: ConcernLevel;
  headline: string;
  summary: string;
  score: number;
  indicators: IndicatorFinding[];
  evidenceQuotes: EvidenceQuote[];
  technicalChecks: TechnicalCheck[];
  defangedLinks: DefangedLink[];
  inlineHighlights: InlineHighlight[];
  safeNextSteps: NextStep[];
  notVerifiable: string[];
}

/**
 * Complete Layer 1 offline rule-based message analysis.
 * Makes zero external network calls and produces exact verbatim inline highlights.
 */
export function runOfflineRulesAnalysis(params: {
  sender?: string;
  subject?: string;
  body: string;
  headers?: ParsedEmailHeaders;
}): OfflineAnalysisOutput {
  const sender = params.sender ?? "";
  const subject = params.subject ?? "";
  const body = params.body;

  const senderResult = inspectSenderAndHeaders({
    sender,
    subject,
    body,
    headers: params.headers,
  });

  // Extract & inspect URLs statically
  const extractedUrls = extractUrlsFromText(body);
  const defangedLinks: DefangedLink[] = [];
  let urlRiskScore = 0;

  for (const rawUrl of extractedUrls) {
    const inspected = inspectUrlOffline(rawUrl, {
      senderDomain: senderResult.senderBaseDomain || undefined,
    });
    if (!inspected) continue;
    defangedLinks.push(inspected);
    if (inspected.concern === "high") urlRiskScore += 3;
    else if (inspected.concern === "medium") urlRiskScore += 2;
  }

  // Phrase-based highlight candidates
  const candidates: CandidateSpan[] = [];
  let phraseRiskScore = 0;
  const firedRuleIds = new Set<string>();
  const indicatorMap = new Map<IndicatorCategory, IndicatorFinding>();

  function recordIndicator(
    category: IndicatorCategory,
    concern: ConcernLevel,
    explanation: string,
    incrementEvidence: boolean
  ) {
    const existing = indicatorMap.get(category);
    if (!existing) {
      indicatorMap.set(category, {
        category,
        label: INDICATOR_CATEGORY_LABELS[category],
        concern,
        explanation,
        evidenceCount: incrementEvidence ? 1 : 0,
      });
    } else {
      if (incrementEvidence) existing.evidenceCount += 1;
      if (CONCERN_RANK[concern] > CONCERN_RANK[existing.concern]) {
        existing.concern = concern;
        existing.explanation = explanation;
      }
    }
  }

  for (const rule of PHRASE_RULES) {
    rule.regex.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = rule.regex.exec(body)) !== null) {
      const bounds = expandToSentenceBounds(
        body,
        match.index,
        match.index + match[0].length
      );
      const quoteText = body.slice(bounds.start, bounds.end);
      if (!quoteText.trim()) continue;

      candidates.push({
        start: bounds.start,
        end: bounds.end,
        text: quoteText,
        category: rule.category,
        concern: rule.concern,
        title: rule.title,
        explanation: rule.explanation,
        weight: rule.weight,
      });

      recordIndicator(rule.category, rule.concern, rule.explanation, false);

      if (!firedRuleIds.has(rule.id)) {
        firedRuleIds.add(rule.id);
        phraseRiskScore += rule.weight;
      }
    }
  }

  // Add URL inline highlight candidates for medium/high risk URLs
  for (const rawUrl of extractedUrls) {
    const inspected = inspectUrlOffline(rawUrl, {
      senderDomain: senderResult.senderBaseDomain || undefined,
    });
    if (!inspected || inspected.concern === "low") continue;
    const idx = body.indexOf(rawUrl);
    if (idx === -1) continue;

    const urlReason =
      inspected.reasons[0] ?? "Embedded link triggered static risk checks.";
    candidates.push({
      start: idx,
      end: idx + rawUrl.length,
      text: rawUrl,
      category: "suspicious_url",
      concern: inspected.concern,
      title: inspected.isShortener ? "Shortened URL" : "Suspicious URL",
      explanation: urlReason,
      weight: inspected.concern === "high" ? 3 : 2,
    });
    recordIndicator("suspicious_url", inspected.concern, urlReason, false);
  }

  const inlineHighlights = resolveNonOverlappingSpans(candidates);

  const evidenceQuotes: EvidenceQuote[] = inlineHighlights.map((hl, idx) => ({
    id: `ev-rule-${idx + 1}`,
    quote: hl.text,
    category: hl.category,
    concern: hl.concern,
    explanation: hl.explanation,
    source: "rule",
    verified: true,
  }));

  // Count verbatim evidence items per indicator category
  for (const hl of inlineHighlights) {
    recordIndicator(hl.category, hl.concern, hl.explanation, true);
  }

  const senderPatternCheck = senderResult.checks.find(
    (c) => c.id === "tc-sender-pattern"
  );
  if (
    senderPatternCheck &&
    (senderPatternCheck.status === "alert" || senderPatternCheck.status === "caution") &&
    !indicatorMap.has("sender_mismatch")
  ) {
    indicatorMap.set("sender_mismatch", {
      category: "sender_mismatch",
      label: INDICATOR_CATEGORY_LABELS.sender_mismatch,
      concern: senderPatternCheck.status === "alert" ? "high" : "medium",
      explanation: senderPatternCheck.detail,
      evidenceCount: 0,
    });
  }

  const indicators = Array.from(indicatorMap.values()).sort(
    (a, b) => CONCERN_RANK[b.concern] - CONCERN_RANK[a.concern]
  );

  if (indicators.length === 0) {
    indicators.push({
      category: "general_observation",
      label: INDICATOR_CATEGORY_LABELS.general_observation,
      concern: "low",
      explanation:
        "No obvious bank-diversion, urgency, coercion, or high-risk link patterns were flagged by offline rules.",
      evidenceCount: 0,
    });
  }

  // Build technical checks
  const technicalChecks: TechnicalCheck[] = [...senderResult.checks];
  const highPhraseCount = inlineHighlights.filter(
    (h) => h.category !== "suspicious_url" && h.concern === "high"
  ).length;
  const medPhraseCount = inlineHighlights.filter(
    (h) => h.category !== "suspicious_url" && h.concern === "medium"
  ).length;

  technicalChecks.push({
    id: "tc-phrase-check",
    label: "Payment & urgency phrasing",
    status:
      highPhraseCount > 0 ? "alert" : medPhraseCount > 0 ? "caution" : "pass",
    detail:
      highPhraseCount > 0
        ? `Flagged ${highPhraseCount} high-concern phrasing signal(s) (bank change, urgency, or coercion).`
        : medPhraseCount > 0
          ? `Flagged ${medPhraseCount} moderate phrasing signal(s) (deadline or unusual fee).`
          : "No bank-redirection, coercion, or aggressive deadline phrasing detected.",
    ruleId: "PAYMENT_PHRASE_RULES",
  });

  if (defangedLinks.length > 0) {
    const highLinks = defangedLinks.filter((l) => l.concern === "high").length;
    const medLinks = defangedLinks.filter((l) => l.concern === "medium").length;
    technicalChecks.push({
      id: "tc-links-check",
      label: "Embedded web links",
      status: highLinks > 0 ? "alert" : medLinks > 0 ? "caution" : "pass",
      detail:
        highLinks > 0
          ? `${highLinks} high-risk link(s) detected out of ${defangedLinks.length} extracted (defanged, never opened).`
          : medLinks > 0
            ? `${medLinks} caution link(s) detected out of ${defangedLinks.length} extracted (defanged, never opened).`
            : `${defangedLinks.length} HTTPS link(s) passed static structural checks (not fetched).`,
      ruleId: "URL_STATIC_RISK",
    });
  }

  const totalScore = senderResult.riskScore + urlRiskScore + phraseRiskScore;
  const hasHighSignal =
    totalScore >= 8 ||
    inlineHighlights.some((h) => h.concern === "high") ||
    defangedLinks.some((l) => l.concern === "high");

  const concern: ConcernLevel = hasHighSignal
    ? "high"
    : totalScore >= 2 || inlineHighlights.some((h) => h.concern === "medium")
      ? "medium"
      : "low";

  const headline =
    concern === "high"
      ? "High concern — Hold payment and verify independently"
      : concern === "medium"
        ? "Medium concern — Verify sender and details before paying"
        : "Low concern — No obvious fraud signals detected";

  const summary =
    concern === "high"
      ? `Offline checks detected ${inlineHighlights.length} highlighted risk signal(s) across sender, wording, or embedded links. Do not send funds until verified out-of-band.`
      : concern === "medium"
        ? `Offline checks flagged ${indicators.length} caution indicator(s) that warrant verifying directly with the sender through a trusted channel.`
        : "Offline rules did not detect bank-diversion, urgency, coercion, or risky URL structures. Still confirm you recognize the vendor before paying.";

  const notVerifiable: string[] = [...senderResult.notVerifiable];
  if (defangedLinks.length > 0) {
    notVerifiable.push(
      "Destination page content and redirect targets of embedded URLs were never fetched or opened."
    );
  }
  notVerifiable.push(
    "Real-world validity of invoice numbers, amounts, or bank accounts must be confirmed in your accounting records."
  );

  return {
    concern,
    headline,
    summary,
    score: totalScore,
    indicators,
    evidenceQuotes,
    technicalChecks,
    defangedLinks,
    inlineHighlights,
    safeNextSteps: buildSafeNextSteps(concern, defangedLinks.length > 0),
    notVerifiable,
  };
}
