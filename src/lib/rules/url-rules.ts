import type { ConcernLevel, DefangedLink } from "@/lib/schemas";
import { getBaseDomain, parseUrlStatically } from "@/lib/url-utils";

export const URL_SHORTENERS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "rb.gy",
  "is.gd",
  "ow.ly",
  "cutt.ly",
  "shorturl.at",
  "goo.gl",
  "rebrand.ly",
  "buff.ly",
  "lnkd.in",
]);

export const SUSPICIOUS_TLDS = new Set([
  "xyz",
  "top",
  "click",
  "zip",
  "mov",
  "loan",
  "work",
  "quest",
  "rest",
  "cfd",
  "sbs",
  "tk",
  "ml",
  "ga",
  "cf",
  "gq",
  "buzz",
  "icu",
]);

const SENSITIVE_PATH_REGEX =
  /\b(invoice|billing|pay|payment|wire|bank|login|signin|sign-in|secure|verify|account|auth|reset|customs|fee)\b/i;

const REDIRECT_PARAM_REGEX = /[?&](redirect|next|url|goto|return|return_to|target)=/i;

const LOOKALIKE_TOKEN_REGEX =
  /(?:billing-verify|secure-login|verify-pay|pay-verify|account-verify|supp1ies|paypa1|inv0ice|micr0soft|g00gle|amaz0n|bank-verify|update-bank)/i;

function getTld(hostname: string): string {
  const parts = hostname.split(".");
  return parts.length >= 2 ? parts[parts.length - 1].toLowerCase() : "";
}

function scoreToConcern(score: number): ConcernLevel {
  if (score >= 4) return "high";
  if (score >= 2) return "medium";
  return "low";
}

export interface InspectUrlOptions {
  /** Optional sender domain to flag mismatched billing link domains. */
  senderDomain?: string;
}

/**
 * Runs deterministic, offline heuristic checks on a single URL string.
 * Never opens, resolves, or fetches the target URL.
 */
export function inspectUrlOffline(
  rawUrl: string,
  options: InspectUrlOptions = {}
): DefangedLink | null {
  const parsed = parseUrlStatically(rawUrl);
  if (!parsed) return null;

  let score = 0;
  const reasons: string[] = [];
  const tld = getTld(parsed.hostname);
  const fullTarget = `${parsed.hostname}${parsed.pathname}${parsed.search}`;

  const isShortener = URL_SHORTENERS.has(parsed.baseDomain);
  const suspiciousTld = !parsed.isIpHost && SUSPICIOUS_TLDS.has(tld);

  if (parsed.isIpHost) {
    score += 3;
    reasons.push("Uses a raw numeric IP address instead of a registered domain");
  }

  if (parsed.hasAtSymbol) {
    score += 3;
    reasons.push("Contains '@' symbol, which can disguise the true destination host");
  }

  if (parsed.hostname.includes("xn--")) {
    score += 3;
    reasons.push("Uses punycode (xn--), which can mimic familiar brand characters");
  }

  if (!parsed.isHttps) {
    const isSensitive = SENSITIVE_PATH_REGEX.test(fullTarget);
    score += isSensitive ? 2 : 1;
    reasons.push(
      isSensitive
        ? "Uses unencrypted HTTP protocol on a billing, login, or payment path"
        : "Uses unencrypted HTTP protocol instead of HTTPS"
    );
  }

  if (parsed.port && parsed.port !== "80" && parsed.port !== "443") {
    score += 1;
    reasons.push(`Uses non-standard web port (:${parsed.port})`);
  }

  if (isShortener) {
    score += 2;
    reasons.push(
      `Uses a URL shortening service (${parsed.baseDomain}) that hides the final destination`
    );
  }

  if (suspiciousTld) {
    score += 2;
    reasons.push(`Uses a commonly abused top-level domain (.${tld})`);
  }

  if (LOOKALIKE_TOKEN_REGEX.test(fullTarget)) {
    score += 2;
    reasons.push("Contains lookalike or verification-bait wording inside the URL");
  }

  if (REDIRECT_PARAM_REGEX.test(parsed.search)) {
    score += 1;
    reasons.push("Includes a redirect query parameter that may forward users elsewhere");
  }

  if (!parsed.isIpHost && parsed.hostname.split(".").length >= 4) {
    score += 1;
    reasons.push("Uses deep subdomain nesting that can obscure the real base domain");
  }

  if (options.senderDomain) {
    const senderBase = getBaseDomain(options.senderDomain);
    if (senderBase && parsed.baseDomain && senderBase !== parsed.baseDomain && !isShortener) {
      score += 1;
      reasons.push(
        `Link base domain (${parsed.baseDomain}) differs from sender domain (${senderBase})`
      );
    }
  }

  if (reasons.length === 0) {
    reasons.push(
      "Uses HTTPS with no obvious static structural red flags (site content was not fetched)"
    );
  }

  return {
    original: parsed.normalized,
    defanged: parsed.defanged,
    hostname: parsed.hostname,
    protocol: parsed.protocol,
    isHttps: parsed.isHttps,
    isIpHost: parsed.isIpHost,
    isShortener,
    hasAtSymbol: parsed.hasAtSymbol,
    suspiciousTld,
    concern: scoreToConcern(score),
    reasons,
  };
}
