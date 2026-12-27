import type {
  ConcernLevel,
  EvidenceQuote,
  FindingSource,
  IndicatorCategory,
} from "@/lib/schemas";

export interface CandidateQuote {
  id?: string;
  quote: string;
  category: IndicatorCategory;
  concern: ConcernLevel;
  explanation: string;
  source?: FindingSource;
}

export interface VerbatimMatch {
  start: number;
  end: number;
  exactText: string;
}

export interface QuoteGateResult {
  verifiedQuotes: EvidenceQuote[];
  verifiedSpans: Array<{
    quote: EvidenceQuote;
    start: number;
    end: number;
  }>;
  droppedQuotes: string[];
  droppedCount: number;
}

const MIN_QUOTE_LENGTH = 6;

function stripOuterQuotes(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length < 2) return trimmed;
  const pairs: Array<[string, string]> = [
    ['"', '"'],
    ["'", "'"],
    ["“", "”"],
    ["‘", "’"],
  ];
  for (const [open, close] of pairs) {
    if (trimmed.startsWith(open) && trimmed.endsWith(close)) {
      return trimmed.slice(open.length, trimmed.length - close.length).trim();
    }
  }
  return trimmed;
}

function collapseWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

/**
 * Finds the exact verbatim character span of `rawQuote` inside `body`.
 * Only tolerates outer quotation marks and harmless line-wrap/whitespace differences;
 * never forgives altered wording, numbers, domains, or paraphrases.
 */
export function findVerbatimSpan(
  body: string,
  rawQuote: string
): VerbatimMatch | null {
  if (!body || !rawQuote) return null;

  const trimmed = rawQuote.trim();
  const unwrapped = stripOuterQuotes(trimmed);
  if (unwrapped.length < MIN_QUOTE_LENGTH) return null;

  // 1. Direct exact substring match
  const directIdx = body.indexOf(trimmed);
  if (directIdx !== -1 && trimmed.length >= MIN_QUOTE_LENGTH) {
    return {
      start: directIdx,
      end: directIdx + trimmed.length,
      exactText: body.slice(directIdx, directIdx + trimmed.length),
    };
  }

  // 2. Direct match after removing surrounding quotation marks
  if (unwrapped !== trimmed) {
    const unwrappedIdx = body.indexOf(unwrapped);
    if (unwrappedIdx !== -1) {
      return {
        start: unwrappedIdx,
        end: unwrappedIdx + unwrapped.length,
        exactText: body.slice(unwrappedIdx, unwrappedIdx + unwrapped.length),
      };
    }
  }

  // 3. Whitespace-collapsed match preserving original body character offsets
  const target = collapseWhitespace(unwrapped);
  if (target.length < MIN_QUOTE_LENGTH) return null;

  const normChars: string[] = [];
  const origIndices: number[] = [];
  let inWhitespace = true; // skip leading whitespace

  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i];
    if (/\s/.test(ch)) {
      if (!inWhitespace) {
        normChars.push(" ");
        origIndices.push(i);
        inWhitespace = true;
      }
    } else {
      normChars.push(ch);
      origIndices.push(i);
      inWhitespace = false;
    }
  }
  if (normChars[normChars.length - 1] === " ") {
    normChars.pop();
    origIndices.pop();
  }

  const normalizedBody = normChars.join("");
  const normIdx = normalizedBody.indexOf(target);
  if (normIdx === -1) return null;

  const origStart = origIndices[normIdx];
  const origEnd = origIndices[normIdx + target.length - 1] + 1;
  return {
    start: origStart,
    end: origEnd,
    exactText: body.slice(origStart, origEnd),
  };
}

/**
 * Verifies every AI-cited quote verbatim against the submitted message body.
 * Hallucinated, paraphrased, altered, or too-short quotes are dropped and counted.
 */
export function applyQuoteGate(
  body: string,
  candidates: CandidateQuote[],
  options: { existingQuotes?: EvidenceQuote[] } = {}
): QuoteGateResult {
  const seenKeys: string[] = [];
  for (const existing of options.existingQuotes ?? []) {
    seenKeys.push(collapseWhitespace(existing.quote).toLowerCase());
  }

  const verifiedQuotes: EvidenceQuote[] = [];
  const verifiedSpans: Array<{ quote: EvidenceQuote; start: number; end: number }> = [];
  const droppedQuotes: string[] = [];

  for (let i = 0; i < candidates.length; i += 1) {
    const cand = candidates[i];
    const match = findVerbatimSpan(body, cand.quote);

    if (!match) {
      droppedQuotes.push(cand.quote);
      continue;
    }

    const dedupeKey = collapseWhitespace(match.exactText).toLowerCase();
    const isDuplicateOrContained = seenKeys.some(
      (existingKey) =>
        existingKey === dedupeKey ||
        (dedupeKey.length >= 16 && existingKey.includes(dedupeKey)) ||
        (existingKey.length >= 16 && dedupeKey.includes(existingKey))
    );
    if (isDuplicateOrContained) {
      // Skip duplicate or substring-overlapping quotes already captured
      continue;
    }
    seenKeys.push(dedupeKey);

    const verifiedQuote: EvidenceQuote = {
      id: cand.id ?? `ev-ai-${verifiedQuotes.length + 1}`,
      quote: match.exactText,
      category: cand.category,
      concern: cand.concern,
      explanation: cand.explanation,
      source: cand.source ?? "ai",
      verified: true,
    };

    verifiedQuotes.push(verifiedQuote);
    verifiedSpans.push({
      quote: verifiedQuote,
      start: match.start,
      end: match.end,
    });
  }

  return {
    verifiedQuotes,
    verifiedSpans,
    droppedQuotes,
    droppedCount: droppedQuotes.length,
  };
}
