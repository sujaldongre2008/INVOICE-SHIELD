import {
  MAX_MESSAGE_LENGTH,
  type AuthResultValue,
  type ParsedEmailHeaders,
} from "@/lib/schemas";

export interface ParsedEmailMessage {
  sender: string;
  replyTo: string;
  subject: string;
  body: string;
  rawHeaders: string;
  headers: ParsedEmailHeaders;
  truncated: boolean;
}

const EMAIL_ANGLE_REGEX = /<([^<>@\s]+@[^<>@\s]+)>/;
const EMAIL_PLAIN_REGEX = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/;
const HEADER_LINE_REGEX = /^([A-Za-z][A-Za-z0-9-]*):\s*(.*)$/;

export function extractEmailAddress(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const angleMatch = trimmed.match(EMAIL_ANGLE_REGEX);
  if (angleMatch?.[1]) return angleMatch[1].trim().toLowerCase();
  const plainMatch = trimmed.match(EMAIL_PLAIN_REGEX);
  if (plainMatch?.[1]) return plainMatch[1].trim().toLowerCase();
  return trimmed;
}

function normalizeAuthValue(raw: string | undefined): AuthResultValue {
  if (!raw) return "not_verifiable";
  const value = raw.trim().toLowerCase();
  if (value === "pass") return "pass";
  if (value === "fail" || value === "permerror") return "fail";
  if (value === "softfail") return "softfail";
  if (value === "neutral" || value === "temperror") return "neutral";
  if (value === "none") return "none";
  return "not_verifiable";
}

function unfoldHeaders(headerBlock: string): Map<string, string[]> {
  const map = new Map<string, string[]>();
  const lines = headerBlock.split("\n");
  let currentKey = "";

  for (const line of lines) {
    if ((line.startsWith(" ") || line.startsWith("\t")) && currentKey) {
      const values = map.get(currentKey);
      if (values && values.length > 0) {
        values[values.length - 1] = `${values[values.length - 1]} ${line.trim()}`;
      }
      continue;
    }

    const match = line.match(HEADER_LINE_REGEX);
    if (!match) continue;
    const key = match[1].toLowerCase();
    const val = match[2].trim();
    const existing = map.get(key) ?? [];
    existing.push(val);
    map.set(key, existing);
    currentKey = key;
  }

  return map;
}

function looksLikeHeaderBlock(block: string): boolean {
  const lines = block.split("\n").filter((l) => l.trim().length > 0);
  if (lines.length === 0) return false;

  let headerMatches = 0;
  let knownEmailHeader = false;
  const knownKeys = new Set([
    "from",
    "to",
    "subject",
    "date",
    "reply-to",
    "message-id",
    "received",
    "return-path",
    "mime-version",
    "content-type",
    "authentication-results",
    "received-spf",
  ]);

  for (const line of lines) {
    if (line.startsWith(" ") || line.startsWith("\t")) continue;
    const match = line.match(HEADER_LINE_REGEX);
    if (match) {
      headerMatches += 1;
      if (knownKeys.has(match[1].toLowerCase())) {
        knownEmailHeader = true;
      }
    }
  }

  return knownEmailHeader && headerMatches >= 1;
}

function parseAuthResults(headers: Map<string, string[]>): {
  spf: AuthResultValue;
  dkim: AuthResultValue;
  dmarc: AuthResultValue;
  hasAuthHeaders: boolean;
} {
  const authResultsJoined = (headers.get("authentication-results") ?? []).join(" ; ");
  const receivedSpf = (headers.get("received-spf") ?? []).join(" ");

  let spfMatch = authResultsJoined.match(/\bspf\s*=\s*([a-z]+)/i)?.[1];
  if (!spfMatch && receivedSpf) {
    spfMatch = receivedSpf.match(/^\s*([a-z]+)/i)?.[1];
  }
  const dkimMatch = authResultsJoined.match(/\bdkim\s*=\s*([a-z]+)/i)?.[1];
  const dmarcMatch = authResultsJoined.match(/\bdmarc\s*=\s*([a-z]+)/i)?.[1];

  const hasAuthHeaders = Boolean(
    authResultsJoined.trim() || receivedSpf.trim()
  );

  return {
    spf: normalizeAuthValue(spfMatch),
    dkim: normalizeAuthValue(dkimMatch),
    dmarc: normalizeAuthValue(dmarcMatch),
    hasAuthHeaders,
  };
}

function decodeQuotedPrintable(input: string): string {
  const unfolded = input.replace(/=\r?\n/g, "");
  const bytes: number[] = [];
  for (let i = 0; i < unfolded.length; i += 1) {
    const ch = unfolded[i];
    if (ch === "=" && i + 2 < unfolded.length) {
      const hex = unfolded.slice(i + 1, i + 3);
      if (/^[0-9A-Fa-f]{2}$/.test(hex)) {
        bytes.push(parseInt(hex, 16));
        i += 2;
        continue;
      }
    }
    bytes.push(unfolded.charCodeAt(i) & 0xff);
  }
  try {
    return new TextDecoder("utf-8", { fatal: false }).decode(
      new Uint8Array(bytes)
    );
  } catch {
    return unfolded;
  }
}

function decodeBase64(input: string): string {
  const cleaned = input.replace(/\s+/g, "");
  if (!cleaned) return "";
  try {
    const binary = atob(cleaned);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  } catch {
    return input;
  }
}

function decodeByTransferEncoding(content: string, encoding: string): string {
  const norm = encoding.trim().toLowerCase();
  if (norm === "quoted-printable") return decodeQuotedPrintable(content);
  if (norm === "base64") return decodeBase64(content);
  return content;
}

function stripHtmlTags(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractBodyFromPart(
  rawBody: string,
  contentType: string,
  transferEncoding: string
): string {
  const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^\s;]+))/i);
  if (contentType.toLowerCase().includes("multipart/") && boundaryMatch) {
    const boundary = boundaryMatch[1] ?? boundaryMatch[2];
    const parts = rawBody.split(`--${boundary}`);
    let plainFallback = "";
    let htmlFallback = "";

    for (let i = 1; i < parts.length; i += 1) {
      const part = parts[i].trimStart();
      if (!part || part.startsWith("--")) continue;

      const splitIdx = part.indexOf("\n\n");
      if (splitIdx === -1) continue;
      const partHeaderBlock = part.slice(0, splitIdx);
      const partContent = part.slice(splitIdx + 2).replace(/\r?\n$/, "");
      const partHeaders = unfoldHeaders(partHeaderBlock);
      const partType = (partHeaders.get("content-type")?.[0] ?? "text/plain").toLowerCase();
      const partEnc = partHeaders.get("content-transfer-encoding")?.[0] ?? "";

      if (partType.includes("multipart/")) {
        const nested = extractBodyFromPart(partContent, partType, partEnc);
        if (nested.trim()) return nested;
      } else if (partType.includes("text/plain") && !plainFallback) {
        plainFallback = decodeByTransferEncoding(partContent, partEnc).trim();
      } else if (partType.includes("text/html") && !htmlFallback) {
        htmlFallback = stripHtmlTags(decodeByTransferEncoding(partContent, partEnc));
      }
    }

    if (plainFallback) return plainFallback;
    if (htmlFallback) return htmlFallback;
  }

  const decoded = decodeByTransferEncoding(rawBody, transferEncoding);
  if (contentType.toLowerCase().includes("text/html")) {
    return stripHtmlTags(decoded);
  }
  return decoded.trim();
}

/**
 * Parses a raw `.eml` or `.txt` message locally without making network requests.
 * Plain text without RFC 5322 email headers is returned untouched as `body`
 * with `headers.hasAuthHeaders = false`.
 */
export function parseEmailFile(raw: string): ParsedEmailMessage {
  const normalized = raw.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const separatorIdx = normalized.indexOf("\n\n");

  if (separatorIdx === -1) {
    const trimmed = normalized.trim();
    return {
      sender: "",
      replyTo: "",
      subject: "",
      body: trimmed.slice(0, MAX_MESSAGE_LENGTH),
      rawHeaders: "",
      headers: {
        spf: "not_verifiable",
        dkim: "not_verifiable",
        dmarc: "not_verifiable",
        hasAuthHeaders: false,
      },
      truncated: trimmed.length > MAX_MESSAGE_LENGTH,
    };
  }

  const potentialHeaderBlock = normalized.slice(0, separatorIdx);
  if (!looksLikeHeaderBlock(potentialHeaderBlock)) {
    const trimmed = normalized.trim();
    return {
      sender: "",
      replyTo: "",
      subject: "",
      body: trimmed.slice(0, MAX_MESSAGE_LENGTH),
      rawHeaders: "",
      headers: {
        spf: "not_verifiable",
        dkim: "not_verifiable",
        dmarc: "not_verifiable",
        hasAuthHeaders: false,
      },
      truncated: trimmed.length > MAX_MESSAGE_LENGTH,
    };
  }

  const headersMap = unfoldHeaders(potentialHeaderBlock);
  const rawBody = normalized.slice(separatorIdx + 2);

  const fromRaw = headersMap.get("from")?.[0] ?? "";
  const replyToRaw = headersMap.get("reply-to")?.[0] ?? "";
  const subjectRaw = headersMap.get("subject")?.[0] ?? "";
  const contentType = headersMap.get("content-type")?.[0] ?? "text/plain";
  const transferEncoding = headersMap.get("content-transfer-encoding")?.[0] ?? "";

  const auth = parseAuthResults(headersMap);
  const extractedBody = extractBodyFromPart(rawBody, contentType, transferEncoding);
  const truncated = extractedBody.length > MAX_MESSAGE_LENGTH;

  return {
    sender: extractEmailAddress(fromRaw),
    replyTo: extractEmailAddress(replyToRaw),
    subject: subjectRaw,
    body: extractedBody.slice(0, MAX_MESSAGE_LENGTH),
    rawHeaders: potentialHeaderBlock,
    headers: {
      from: fromRaw || undefined,
      replyTo: replyToRaw || undefined,
      subject: subjectRaw || undefined,
      spf: auth.spf,
      dkim: auth.dkim,
      dmarc: auth.dmarc,
      hasAuthHeaders: auth.hasAuthHeaders,
    },
    truncated,
  };
}
