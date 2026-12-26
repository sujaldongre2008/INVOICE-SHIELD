# InvoiceShield

> **Inspect suspicious invoices & phishing links before you pay.**

**InvoiceShield** is a privacy-first phishing message and invoice triage tool built for small businesses. Paste a suspicious email, upload a `.eml` or `.txt` file, or enter a URL — InvoiceShield combines **offline rule-based checks** with **server-side AI explanations** and a **verbatim quote gate** so owners, shop managers, bookkeepers, and freelancers can verify payment requests before sending a single dollar.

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

**Team Members:**
- Sujal Dongre
- Vedika Kushwaha
- Ankita Gupta
- Md Talha Noor

---

## The Problem

Fake invoices and payment-redirection scams hit small shops hard:
- Most small businesses have **no dedicated security team or IT budget**.
- **Urgent, high-pressure emails** trick staff into wiring money or updating supplier bank details before verifying.
- Traditional email security tools often require invasive inbox access or produce technical jargon that non-technical staff can't act on.

---

## Our Solution

InvoiceShield uses a **2-layer inspection engine** designed for clarity, safety, and zero friction:

- **Layer 1 (Offline Rules — Pure TypeScript):** Deterministic checks for email headers (`SPF`, `DKIM`, `DMARC` when present) and safe static URL analysis (parsing & defanging only). Continues working even if the AI API is unavailable.
- **Layer 2 (Server-Side AI — Gemini API):** Explains detected risks and suspicious patterns in plain English, clearly separated from factual evidence and labeled as an *AI opinion*.

### Why It's Unique
- **No email login required** — no passwords, no OAuth inbox access; `.eml` files are parsed locally in the browser.
- **Never opens malicious links** — URLs are inspected statically and defanged to prevent SSRF or accidental clicks.
- **Explicit transparency** — clearly reports **"What couldn't be verified"** (for example, prompting for a `.eml` file when email headers are missing).
- **Grounded evidence only** — a **Quote Gate** verifies every AI-cited quote verbatim against the submitted message and drops hallucinated or unverified quotes.

---

## How It Works

```mermaid
flowchart LR
    A["1. Input<br/>Paste text, .eml/.txt, or URL"] --> B["2. 2-Layer Check<br/>Offline TS Rules + Gemini AI"]
    B --> C["3. Quote Gate<br/>Drops fake / unverified AI quotes"]
    C --> D["4. Safe Action<br/>Highlights, review queue,<br/>PDF export & CERT-In links"]
```

1. **Input** — Paste message text (or raw email source), upload a `.eml` / `.txt` file, or paste a URL to inspect.
2. **2-Layer Check** — Run offline deterministic header and static URL rules alongside server-side Gemini AI reasoning.
3. **Quote Gate** — Cross-check every quote returned by the AI verbatim against the original input and drop anything unverified.
4. **Safe Action** — Present inline red-flag highlights, concern levels (*Low*, *Medium*, *High*), a review queue, PDF audit export, and direct reporting links for CERT-In and `cybercrime.gov.in`.

---

## Planned Workspace Views

Based on the presentation concept mockups:

- **Landing Page** — Product overview, capabilities, sample cases, and security summary.
- **Scan Message (`/scan`)** — Upload `.eml` / `.txt` (parsed locally) or paste message text with optional sender/subject fields and fictional sample cases (*High*, *Medium*, and *Low* concern).
- **Analysis Results (`/results/[id]`)** — Concern-level banner, inline red-flag highlights linked to verbatim evidence quotes (e.g., *bank detail change*, *threat or coercion*, *urgency & pressure*), copyable summary, and PDF export.
- **Dashboard (`/dashboard`)** — Saved investigations count, concern-level distribution, links inspected, recurring indicator patterns, and quick links to URL checks and PDF reports.

---

## Tech Stack

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **Frontend & API** | Next.js + TypeScript | Web interface and server-side API routes |
| **Offline Detection** | Pure TypeScript Rules | Layer 1 header & safe static URL checks |
| **AI Reasoning** | Gemini API | Server-side plain-English risk explanation |
| **Testing & Validation** | Vitest + Zod | Automated tests & strict schema validation |
| **Hosting** | Vercel | Free-tier-friendly live deployment |

---

## Feasibility, Risks & Mitigations

- **24-Hour Build:** 100% software, zero hardware required.
- **Zero Friction:** Works in any modern browser with no login or setup.
- **Free-Tier Friendly:** Near-zero cost to deploy and run.

| Risk | Mitigation |
| :--- | :--- |
| **AI might guess wrong** | Check every quote verbatim via the Quote Gate & label explanations as *"AI opinion"* |
| **No email headers provided** | Explicitly report *"Not verifiable"* & prompt the user to upload the `.eml` file |
| **False alarms** | Test against a safe sample dataset & display graduated concern levels (*Low / Medium / High*) |
| **Unsafe links / API downtime** | Never fetch or open submitted links + Layer 1 offline rules still run without the AI API |

---

## 24-Hour Hackathon Plan

| Timeline | Milestone |
| :--- | :--- |
| **HR 0–1** | Fresh repository & pitch presentation |
| **HR 1–8** | Detection engine + Gemini API integration |
| **HR 8–18** | UI, investigation queue & automated tests |
| **HR 18–24** | Vercel deployment & QA |

---

## Impact & Who It Helps

- **Save Money** — Stop fake invoice payments before money is transferred.
- **Easy for Everyone** — Plain-English warnings with no cybersecurity jargon.
- **100% Private** — No email passwords or OAuth access required.
- **Ready to Report** — PDF audit export with links to CERT-In and `cybercrime.gov.in`.

**Built for:** Small Business Owners · Shop Managers · Bookkeepers · Freelancers

---

## Research, Standards & References

- **CERT-In** ([www.cert-in.org.in](https://www.cert-in.org.in)) — Official Indian advisories on AI-enabled scams & cyber hygiene (`[29] OFFICIAL`).
- **National Cybercrime Reporting Portal** ([cybercrime.gov.in](https://cybercrime.gov.in)) — National reporting & helpline guidance linked in alerts (`[38] OFFICIAL`).
- **Hackathon Brief** ([hackathon.hyperlearningtech.in](https://hackathon.hyperlearningtech.in)) — Official Winter Hackathon '26 problem statement (`HLT-SEC-42`) & rules.
- **Email Authentication Standards** — SPF (IETF RFC 7208), DKIM (IETF RFC 6376), and DMARC (IETF RFC 7489).
- **OWASP SSRF Prevention** — Static URL parsing and defanging only; no outbound requests to untrusted links.
- **Safe Synthetic Data** — Fictional sample cases only; no live phishing links opened.

---

<p align="center"><strong>NOVATRIX</strong> · <code>HLT-W26-Z672V</code> · <code>HLT-SEC-42</code><br/><em>InvoiceShield — Inspect first. Pay safely.</em></p>
