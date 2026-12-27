# InvoiceShield

> **Inspect suspicious invoices & phishing links before you pay.**

**InvoiceShield** is a privacy-first phishing message and invoice triage tool built for small businesses. Paste a suspicious email, upload a `.eml` or `.txt` file, or enter a URL — InvoiceShield combines **offline rule-based checks** with **server-side AI explanations** and a **verbatim Quote Gate** so owners, shop managers, bookkeepers, and freelancers can verify payment requests before sending a single dollar.

**Remember it in 3 words:** `1. Paste` → `2. Check` → `3. Verify`

---

## Hackathon & Team

| Field | Details |
| :--- | :--- |
| **Event** | HyperLearningTech Winter Hackathon '26 (26–27 Dec 2026 · 24-Hour Online Hackathon) |
| **Problem Statement ID** | `HLT-SEC-42` |
| **Problem Statement Title** | Phishing message triage for small businesses |
| **Category** | Software |
| **Theme / Track** | AI/ML & Cybersecurity |
| **Team Name** | **NOVATRIX** |
| **Team ID** | `HLT-W26-Z672V` |
| **Presentation Deck** | [NOVATRIX_InvoiceShield_HLT-SEC-42_Visual_final.pdf](./NOVATRIX_InvoiceShield_HLT-SEC-42_Visual_final.pdf) |

**Team Members:** Sujal Dongre · Vedika Kushwaha · Ankita Gupta · Md Talha Noor

---

## Architecture & Pipeline

```mermaid
flowchart LR
    A["1. Input<br/>Paste text, .eml/.txt, or URL"] --> B["2. 2-Layer Check<br/>Offline TS Rules + Gemini AI"]
    B --> C["3. Quote Gate<br/>Drops fake / unverified AI quotes"]
    C --> D["4. Safe Action<br/>Inline highlights, history,<br/>PDF export & CERT-In links"]
```

- **Layer 1 (Offline Rules — Pure TypeScript):** Deterministic sender/homoglyph/free-mail checks, `Reply-To` & in-body domain alignment, `SPF`/`DKIM`/`DMARC` header inspection (explicitly marked *Not verifiable* when headers are missing), static URL parsing & defanging (`hxxp://`, `[.]`), and bank-diversion / coercion / urgency / fee detection.
- **Layer 2 (Server-Side AI — Gemini API):** Stateless `generateContent` REST calls with prompt-injection delimiters (`<UNTRUSTED_MESSAGE>`), `x-goog-api-key` header auth, `12s` timeout, and strict Zod v4 validation. Always labeled as an *AI opinion* and **never allowed to downgrade a Layer 1 alert**.
- **Quote Gate (`src/lib/quote-gate.ts`):** Verifies every AI-cited quote verbatim against the submitted message text and drops fabricated, altered, or paraphrased quotes.
- **Automatic Offline Fallback:** If `GEMINI_API_KEY` is missing, rate-limited, or unreachable, InvoiceShield seamlessly returns Layer 1 deterministic results with `source: "offline-fallback"`.

---

## Live Workspace Routes

| Route | Purpose |
| :--- | :--- |
| `/` | Landing page — hero, live triage preview, capabilities, Layer 1 vs. Layer 2, sample cases, security boundaries |
| `/dashboard` | 4 KPI cards, concern-level distribution chart, recurring indicator bars, recent investigations |
| `/scan` | Local `.eml`/`.txt` uploader, sender/subject/body (`20k` counter + live link count), 3 sample loaders, collapsible live inline red-flag preview |
| `/results` | Most recent investigation featured + selectable list |
| `/results/[id]` | Full evidence report — concern banner, synced `[1]`–`[N]` inline highlights, AI opinion + Quote Gate badge, verbatim quotes, technical checks, defanged links, interactive checklist, blind spots, editable title/notes, delete, `Copy Summary`, direct `.pdf` download |
| `/history` | Live search, concern filter pills, sorting, 7-column table, OWASP formula-safe `Export CSV` |
| `/url-analysis` | Static zero-click URL inspector, optional AI toggle, 4 sample URLs, recent checks log |
| `/extension` | Manifest V3 Gmail Fraud Inspector guide, backend URL copy, `Download Extension (.zip)` |
| `/reports` | 4 KPIs, SVG donut & horizontal bar charts, one-click `jspdf` summary & single-case PDF audit exports |
| `/settings` | Organization/reviewer preferences, PDF sender masking & blind-spot toggles, JSON backup export/import, PostgreSQL schema SQL download, restore demos / clear all |

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/analyze` | Validates input (max `20,000` chars / `60 KB`), runs Layer 1 + optional Gemini AI + Quote Gate, returns `AnalysisResult` (`source: "gemini" \| "offline-fallback"`) |
| `POST` | `/api/analyze-url` | Static URL inspection only (zero outbound fetches, `16 KB` guard, rejects non-HTTP(S) schemes) |
| `GET` | `/api/extension/download` | Serves a dynamically packaged `invoiceshield-extension.zip` (pure TypeScript ZIP builder) |

---

## Local Setup

```powershell
# 1. Install dependencies
npm install

# 2. Optional: enable live Gemini AI explanations
Copy-Item .env.example .env.local
# Edit .env.local and add GEMINI_API_KEY=... (leave empty for offline Layer 1 mode)

# 3. Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment Variables

| Variable | Required | Description |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Optional | Server-side Gemini API key from Google AI Studio (`aistudio.google.com/apikey`). Never exposed to browsers. |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-3.5-flash-lite`. |

### Verification Commands

```powershell
npm run typecheck   # TypeScript strict check (tsc --noEmit)
npm test            # Vitest suite (21 test files, 69 tests)
npm run lint        # ESLint (Next.js + TypeScript rules)
npm run build       # Production Next.js Turbopack build
```

---

## Chrome / Edge Extension Prototype

1. Visit `/extension` and download `invoiceshield-extension.zip` (or use the `invoiceshield-extension/` folder directly).
2. Open `chrome://extensions` or `edge://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select `invoiceshield-extension/`.
4. Open an email in Gmail and run local rule checks first (optional `/api/analyze` button; no OAuth or passwords required).

---

## Tech Stack

- **Next.js `16.5.3`** (App Router, Turbopack) + **React `19.3.1`** + **TypeScript `5.9`**
- **Tailwind CSS `4.3.5`** with dark security theme tokens (`Inter` + `JetBrains Mono`)
- **Pure TypeScript Rules** (`src/lib/rules/`) + **Quote Gate** (`src/lib/quote-gate.ts`)
- **Gemini API** (`src/lib/gemini.ts`, server-only stateless REST)
- **Zod v4** (`zod`) + **Vitest** (`vitest`) + **jsPDF** (`jspdf`, lazy-loaded)
- **Vercel** deployment config (`vercel.json` with security headers)

---

## Safety & Security Boundaries

- **Zero inbox access:** No OAuth, no email passwords, `.eml` files parsed locally in browser.
- **OWASP SSRF safe:** Submitted URLs are parsed statically & defanged (`hxxp://`, `[.]`) — never fetched or opened.
- **No secret leaks:** `GEMINI_API_KEY` is read server-side only, sent via `x-goog-api-key` header, and gitignored in `.env.local`.
- **CSV formula safety:** Exported CSVs neutralize spreadsheet formula prefixes (`=`, `+`, `-`, `@`).
- **Reporting standards:** Links to **CERT-In** ([www.cert-in.org.in](https://www.cert-in.org.in)) and **National Cybercrime Reporting Portal** ([cybercrime.gov.in](https://cybercrime.gov.in)).
- **Email standards:** SPF (RFC 7208), DKIM (RFC 6376), DMARC (RFC 7489).

---

<p align="center"><strong>NOVATRIX</strong> · <code>HLT-W26-Z672V</code> · <code>HLT-SEC-42</code><br/><em>InvoiceShield — Inspect first. Pay safely.</em></p>
