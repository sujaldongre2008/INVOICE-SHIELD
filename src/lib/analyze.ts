import { parseEmailFile } from "@/lib/eml-parser";
import { callGeminiJson } from "@/lib/gemini";
import {
  buildMessageAnalysisPrompts,
  buildUrlAnalysisPrompts,
  parseAiMessageOutput,
  parseAiUrlOutput,
} from "@/lib/prompts";
import { applyQuoteGate } from "@/lib/quote-gate";
import { runOfflineRulesAnalysis } from "@/lib/rules/message-rules";
import { inspectUrlOffline } from "@/lib/rules/url-rules";
import {
  INDICATOR_CATEGORY_LABELS,
  type AnalysisResult,
  type ConcernLevel,
  type DefangedLink,
  type InlineHighlight,
  type NextStep,
  type ParsedEmailHeaders,
} from "@/lib/schemas";

const CONCERN_RANK: Record<ConcernLevel, number> = {
  low: 1,
  medium: 2,
  high: 3,
};

const AI_OPINION_DISCLAIMER = "AI opinion · Not cryptographic proof";
const OFFLINE_DISCLAIMER =
  "Offline rule-based analysis · AI layer unavailable or disabled";

export interface AnalyzeMessageInput {
  sender?: string;
  subject?: string;
  body: string;
  rawHeaders?: string;
  headers?: ParsedEmailHeaders;
  includeAi?: boolean;
}

export interface AnalyzeUrlInput {
  url: string;
  includeAi?: boolean;
}

export interface AnalyzeUrlResult {
  link: DefangedLink;
  concern: ConcernLevel;
  summary: string;
  aiExplanation?: string;
  notVerifiable: string[];
  source: "gemini" | "offline-fallback";
  checkedAt: string;
  aiFallbackReason?: string;
}

function mergeConcernLevel(
  ruleConcern: ConcernLevel,
  aiConcern: ConcernLevel
): ConcernLevel {
  // Safety-first: Layer 2 AI may escalate concern, never suppress a deterministic rule alert.
  return CONCERN_RANK[aiConcern] > CONCERN_RANK[ruleConcern]
    ? aiConcern
    : ruleConcern;
}

function classifyBlindSpotTopic(text: string): string | null {
  const lower = text.toLowerCase();
  if (/(spf|dkim|dmarc|cryptographic header|authentication header)/.test(lower)) {
    return "auth_headers";
  }
  if (/(destination page|redirect target|never fetched|never opened|not visited|unvisited)/.test(lower)) {
    return "url_destination";
  }
  if (/(bank account|beneficiary|account number|ownership)/.test(lower)) {
    return "bank_ownership";
  }
  if (/(invoice #|actual invoice|accounting|actually owe|legitimacy of the invoice)/.test(lower)) {
    return "invoice_validity";
  }
  return null;
}

function dedupeStrings(values: string[]): string[] {
  const seen = new Set<string>();
  const seenTopics = new Set<string>();
  const out: string[] = [];
  for (const val of values) {
    const trimmed = val.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    const topic = classifyBlindSpotTopic(trimmed);
    if (topic && seenTopics.has(topic)) continue;
    seen.add(key);
    if (topic) seenTopics.add(topic);
    out.push(trimmed);
  }
  return out;
}

function mergeNonOverlappingHighlights(
  base: InlineHighlight[],
  additions: InlineHighlight[]
): InlineHighlight[] {
  const combined = [...base];
  for (const add of additions) {
    const overlaps = combined.some(
      (existing) => add.start < existing.end && add.end > existing.start
    );
    if (!overlaps) combined.push(add);
  }
  combined.sort((a, b) => a.start - b.start);
  return combined.map((item, idx) => ({ ...item, index: idx + 1 }));
}

function classifyNextStepTopic(text: string): string | null {
  const lower = text.toLowerCase();
  if (/(call the (?:vendor|supplier)|phone number|known phone|independently by phone)/.test(lower)) {
    return "callback_verify";
  }
  if (/(hold|pause|do not (?:pay|send|wire)|stop payment)/.test(lower)) {
    return "hold_payment";
  }
  if (/(do not click|avoid clicking|never click|embedded link)/.test(lower)) {
    return "avoid_links";
  }
  if (/(\.eml|spf|dkim|dmarc)/.test(lower)) {
    return "check_eml";
  }
  if (/(cert-in|cybercrime|report)/.test(lower)) {
    return "report";
  }
  return null;
}

function mergeNextSteps(base: NextStep[], extraLabels: string[]): NextStep[] {
  const seen = new Set(base.map((s) => s.label.trim().toLowerCase()));
  const seenTopics = new Set(
    base.map((s) => classifyNextStepTopic(s.label)).filter((t): t is string => Boolean(t))
  );
  const merged = [...base];
  for (const label of extraLabels) {
    const clean = label.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    const topic = classifyNextStepTopic(clean);
    if (topic && seenTopics.has(topic)) continue;
    seen.add(key);
    if (topic) seenTopics.add(topic);
    merged.push({
      id: `ns-ai-${merged.length + 1}`,
      label: clean,
      completed: false,
    });
  }
  return merged.slice(0, 7);
}

/**
 * Combined 2-layer message analysis pipeline:
 * 1. Deterministic Layer 1 offline rules (always runs first)
 * 2. Optional Layer 2 Gemini reasoning (server-only, stateless)
 * 3. Verbatim Quote Gate filtering every AI-cited quote
 *
 * Falls back cleanly to `offline-fallback` when AI is disabled, missing a key,
 * times out, errors, or returns invalid schema output.
 */
export async function analyzeMessage(
  input: AnalyzeMessageInput
): Promise<AnalysisResult> {
  const analyzedAt = new Date().toISOString();

  let parsedHeaders = input.headers;
  let sender = input.sender?.trim() ?? "";
  let subject = input.subject?.trim() ?? "";

  if (!parsedHeaders && input.rawHeaders?.trim()) {
    const parsed = parseEmailFile(`${input.rawHeaders.trim()}\n\n${input.body}`);
    parsedHeaders = parsed.headers;
    if (!sender && parsed.sender) sender = parsed.sender;
    if (!subject && parsed.subject) subject = parsed.subject;
  }

  const offline = runOfflineRulesAnalysis({
    sender,
    subject,
    body: input.body,
    headers: parsedHeaders,
  });

  if (input.includeAi === false) {
    return {
      concern: offline.concern,
      headline: offline.headline,
      summary: offline.summary,
      aiDisclaimer: OFFLINE_DISCLAIMER,
      indicators: offline.indicators,
      evidenceQuotes: offline.evidenceQuotes,
      droppedQuotesCount: 0,
      technicalChecks: offline.technicalChecks,
      defangedLinks: offline.defangedLinks,
      inlineHighlights: offline.inlineHighlights,
      safeNextSteps: offline.safeNextSteps,
      notVerifiable: offline.notVerifiable,
      source: "offline-fallback",
      analyzedAt,
    };
  }

  const prompts = buildMessageAnalysisPrompts({
    sender,
    subject,
    body: input.body,
    technicalChecks: offline.technicalChecks,
    defangedLinks: offline.defangedLinks,
  });

  const aiRaw = await callGeminiJson(prompts);
  if (!aiRaw.ok) {
    const reasonLabel = aiRaw.status
      ? `${aiRaw.reason} ${aiRaw.status}`
      : aiRaw.reason;
    return {
      concern: offline.concern,
      headline: offline.headline,
      summary: offline.summary,
      aiDisclaimer: `${OFFLINE_DISCLAIMER} (${reasonLabel})`,
      indicators: offline.indicators,
      evidenceQuotes: offline.evidenceQuotes,
      droppedQuotesCount: 0,
      technicalChecks: offline.technicalChecks,
      defangedLinks: offline.defangedLinks,
      inlineHighlights: offline.inlineHighlights,
      safeNextSteps: offline.safeNextSteps,
      notVerifiable: offline.notVerifiable,
      source: "offline-fallback",
      analyzedAt,
    };
  }

  const aiParsed = parseAiMessageOutput(aiRaw.data);
  if (!aiParsed) {
    return {
      concern: offline.concern,
      headline: offline.headline,
      summary: offline.summary,
      aiDisclaimer: `${OFFLINE_DISCLAIMER} (invalid_schema)`,
      indicators: offline.indicators,
      evidenceQuotes: offline.evidenceQuotes,
      droppedQuotesCount: 0,
      technicalChecks: offline.technicalChecks,
      defangedLinks: offline.defangedLinks,
      inlineHighlights: offline.inlineHighlights,
      safeNextSteps: offline.safeNextSteps,
      notVerifiable: offline.notVerifiable,
      source: "offline-fallback",
      analyzedAt,
    };
  }

  // Step 3: Verbatim Quote Gate on all AI-cited quotes
  const gate = applyQuoteGate(input.body, aiParsed.citedQuotes, {
    existingQuotes: offline.evidenceQuotes,
  });

  const aiHighlightAdditions: InlineHighlight[] = gate.verifiedSpans.map(
    (entry, idx) => ({
      id: `hl-ai-${idx + 1}`,
      index: idx + 1,
      start: entry.start,
      end: entry.end,
      text: entry.quote.quote,
      category: entry.quote.category,
      concern: entry.quote.concern,
      title: INDICATOR_CATEGORY_LABELS[entry.quote.category],
      explanation: entry.quote.explanation,
      source: "ai",
    })
  );

  const concern = mergeConcernLevel(offline.concern, aiParsed.concern);
  const inlineHighlights = mergeNonOverlappingHighlights(
    offline.inlineHighlights,
    aiHighlightAdditions
  );

  const mergedNotVerifiable = dedupeStrings([
    ...offline.notVerifiable,
    ...aiParsed.notVerifiable,
  ]);

  return {
    concern,
    headline: concern === offline.concern ? offline.headline : aiParsed.headline,
    summary: aiParsed.summary,
    aiAssessment: aiParsed.aiAssessment,
    aiDisclaimer: AI_OPINION_DISCLAIMER,
    indicators: offline.indicators,
    evidenceQuotes: [...offline.evidenceQuotes, ...gate.verifiedQuotes],
    droppedQuotesCount: gate.droppedCount,
    technicalChecks: offline.technicalChecks,
    defangedLinks: offline.defangedLinks,
    inlineHighlights,
    safeNextSteps: mergeNextSteps(offline.safeNextSteps, aiParsed.safeNextSteps),
    notVerifiable: mergedNotVerifiable,
    source: "gemini",
    analyzedAt,
  };
}

/**
 * Combined static + optional AI URL inspection pipeline.
 * Never opens, resolves, or fetches the target URL.
 */
export async function analyzeUrl(
  input: AnalyzeUrlInput
): Promise<AnalyzeUrlResult | null> {
  const link = inspectUrlOffline(input.url);
  if (!link) return null;

  const checkedAt = new Date().toISOString();
  const baseNotVerifiable = [
    "Destination page content, redirects, and TLS certificate were never fetched or inspected.",
    "Static URL checks cannot guarantee a domain is safe even when concern is low.",
  ];

  const offlineSummary =
    link.concern === "high"
      ? "Static URL inspection flagged high-risk structural patterns. Do not open this link."
      : link.concern === "medium"
        ? "Static URL inspection found caution signals such as a shortener or unencrypted path."
        : "No obvious static structural red flags were detected in this URL string.";

  if (input.includeAi === false) {
    return {
      link,
      concern: link.concern,
      summary: offlineSummary,
      notVerifiable: baseNotVerifiable,
      source: "offline-fallback",
      checkedAt,
    };
  }

  const prompts = buildUrlAnalysisPrompts({ link });
  const aiRaw = await callGeminiJson(prompts);
  if (!aiRaw.ok) {
    return {
      link,
      concern: link.concern,
      summary: offlineSummary,
      notVerifiable: baseNotVerifiable,
      source: "offline-fallback",
      checkedAt,
      aiFallbackReason: aiRaw.reason,
    };
  }

  const aiParsed = parseAiUrlOutput(aiRaw.data);
  if (!aiParsed) {
    return {
      link,
      concern: link.concern,
      summary: offlineSummary,
      notVerifiable: baseNotVerifiable,
      source: "offline-fallback",
      checkedAt,
      aiFallbackReason: "invalid_schema",
    };
  }

  return {
    link,
    concern: mergeConcernLevel(link.concern, aiParsed.concern),
    summary: aiParsed.summary,
    aiExplanation: aiParsed.plainEnglishExplanation,
    notVerifiable: dedupeStrings([...baseNotVerifiable, ...aiParsed.notVerifiable]),
    source: "gemini",
    checkedAt,
  };
}
