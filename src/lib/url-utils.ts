export interface StaticParsedUrl {
  original: string;
  normalized: string;
  defanged: string;
  protocol: string;
  hostname: string;
  baseDomain: string;
  port: string;
  pathname: string;
  search: string;
  hasAtSymbol: boolean;
  isHttps: boolean;
  isIpHost: boolean;
}

const URL_EXTRACT_REGEX = /\b(?:https?|hxxps?):\/\/[^\s<>"'`]+/gi;
const TRAILING_PUNCT_REGEX = /[.,;:!?\)\]\}"'>]+$/;
const IPV4_REGEX = /^(?:\d{1,3}\.){3}\d{1,3}$/;
const TWO_PART_TLDS = new Set([
  "co.uk",
  "org.uk",
  "ac.uk",
  "co.in",
  "org.in",
  "gov.in",
  "net.in",
  "com.au",
  "co.nz",
  "com.br",
  "co.jp",
]);

/**
 * Normalizes a potentially defanged URL string for static string parsing only.
 * Never performs any DNS or HTTP request.
 */
export function refangUrl(raw: string): string {
  return raw
    .trim()
    .replace(/^hxxps:\/\//i, "https://")
    .replace(/^hxxp:\/\//i, "http://")
    .replace(/\[:\]/g, ":")
    .replace(/\[\.\]/g, ".")
    .replace(/\(\.\)/g, ".");
}

/**
 * Defangs a URL so it cannot be accidentally clicked in UI views or PDF reports.
 */
export function defangUrl(raw: string): string {
  const normalized = refangUrl(raw);
  try {
    const parsed = new URL(normalized);
    const scheme =
      parsed.protocol === "https:"
        ? "hxxps://"
        : parsed.protocol === "http:"
          ? "hxxp://"
          : `${parsed.protocol.replace(":", "[:]") }//`;
    const authPart = parsed.username
      ? `${parsed.username}${parsed.password ? `:${parsed.password}` : ""}@`
      : "";
    const host = parsed.hostname.replace(/\./g, "[.]");
    const port = parsed.port ? `:${parsed.port}` : "";
    const safePath = parsed.pathname.replace(/\./g, "[.]");
    const safeSearch = parsed.search.replace(/\./g, "[.]");
    const safeHash = parsed.hash.replace(/\./g, "[.]");
    return `${scheme}${authPart}${host}${port}${safePath}${safeSearch}${safeHash}`;
  } catch {
    return normalized
      .replace(/^https:\/\//i, "hxxps://")
      .replace(/^http:\/\//i, "hxxp://")
      .replace(/\./g, "[.]");
  }
}

export function isIpv4Address(hostname: string): boolean {
  const clean = hostname.replace(/^\[|\]$/g, "");
  if (!IPV4_REGEX.test(clean)) return false;
  return clean.split(".").every((octet) => {
    const n = Number(octet);
    return Number.isInteger(n) && n >= 0 && n <= 255;
  });
}

export function isIpHostname(hostname: string): boolean {
  const clean = hostname.trim().toLowerCase();
  if (clean.startsWith("[") && clean.endsWith("]")) return true; // IPv6 literal
  return isIpv4Address(clean);
}

export function getBaseDomain(hostname: string): string {
  const lower = hostname.trim().toLowerCase().replace(/\.$/, "");
  if (!lower || isIpHostname(lower)) return lower;
  const parts = lower.split(".").filter(Boolean);
  if (parts.length <= 2) return lower;
  const lastTwo = parts.slice(-2).join(".");
  if (TWO_PART_TLDS.has(lastTwo) && parts.length >= 3) {
    return parts.slice(-3).join(".");
  }
  return lastTwo;
}

/**
 * Extracts unique HTTP(S) / defanged HXXP(S) URLs from message text.
 */
export function extractUrlsFromText(text: string): string[] {
  const matches = text.match(URL_EXTRACT_REGEX) ?? [];
  const seen = new Set<string>();
  const results: string[] = [];

  for (const raw of matches) {
    const cleaned = raw.replace(TRAILING_PUNCT_REGEX, "");
    if (!cleaned) continue;
    const key = refangUrl(cleaned).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    results.push(cleaned);
  }

  return results;
}

/**
 * Statically parses a URL string using only the standard URL parser.
 * Rejects non-HTTP(S) schemes (e.g., javascript:, data:, file:) and makes zero network calls.
 */
export function parseUrlStatically(raw: string): StaticParsedUrl | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let normalized = refangUrl(trimmed);
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(normalized)) {
    // Allow users to paste bare domains like "billing.example.com/pay"
    if (/^(?:javascript|data|vbscript|file):/i.test(normalized)) {
      return null;
    }
    normalized = `https://${normalized}`;
  }

  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }

    const hostname = parsed.hostname.toLowerCase();
    if (!hostname) return null;

    return {
      original: trimmed,
      normalized: parsed.toString(),
      defanged: defangUrl(parsed.toString()),
      protocol: parsed.protocol,
      hostname,
      baseDomain: getBaseDomain(hostname),
      port: parsed.port,
      pathname: parsed.pathname,
      search: parsed.search,
      hasAtSymbol: normalized.includes("@"),
      isHttps: parsed.protocol === "https:",
      isIpHost: isIpHostname(hostname),
    };
  } catch {
    return null;
  }
}
