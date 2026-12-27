import type {
  ConcernLevel,
  FindingSource,
  IndicatorCategory,
  InlineHighlight,
  InvestigationRecord,
} from "@/lib/schemas";

export interface SampleMessage {
  id: string;
  label: string;
  shortTitle: string;
  description: string;
  expectedConcern: ConcernLevel;
  sender: string;
  subject: string;
  body: string;
}

export interface SampleUrlCase {
  id: string;
  label: string;
  description: string;
  expectedConcern: ConcernLevel;
  url: string;
}

export const SAMPLE_MESSAGES: SampleMessage[] = [
  {
    id: "sample-bank-diversion",
    label: "Vendor bank change & urgent wire",
    shortTitle: "Northstar Supplies Bank Diversion Notice",
    description:
      "Supplier impersonation requesting updated bank routing for an overdue invoice.",
    expectedConcern: "high",
    sender: "billing@northstar-supp1ies.xyz",
    subject: "URGENT: Updated Bank Details for Invoice #INV-88412 — Final Notice",
    body: [
      "Dear Accounts Payable,",
      "",
      "Please be advised that our primary operating account is currently under routine audit and temporarily frozen. As a result, all wire transfers and ACH payments must be redirected immediately to our new beneficiary account below.",
      "",
      "Outstanding Invoice: #INV-88412",
      "Amount Due: $18,450.00",
      "New Bank Name: Meridian Commercial Trust",
      "Routing Number: 021000021 (Demo Placeholder)",
      "Account Number: 4920001188 (Demo Placeholder)",
      "",
      "Failure to settle this overdue balance within 24 hours will result in late penalties, shipment suspension, and escalation to collections.",
      "",
      "Do not call our main office regarding this change while the audit is underway. Reply directly to billing@northstar-supp1ies.xyz once the transfer receipt is ready, or confirm here: http://pay-northstar.billing-verify.xyz/invoice/88412?redirect=confirm",
      "",
      "Regards,",
      "Accounts Receivable — Northstar Supplies",
    ].join("\n"),
  },
  {
    id: "sample-courier-fee",
    label: "Unusual customs fee & shortened link",
    shortTitle: "Parcel #FX-904182 Customs Fee Notice",
    description:
      "Small retail shop receiving a shipment clearance notice via a shortened link.",
    expectedConcern: "medium",
    sender: "dispatch.alerts@outlook.com",
    subject: "Action required: Small customs clearance fee for Parcel #FX-904182",
    body: [
      "Hello Store Manager,",
      "",
      "Your incoming retail supply parcel (#FX-904182) is being held pending a $14.50 customs clearance fee.",
      "",
      "Please complete payment before end of day to avoid return-to-sender storage charges:",
      "https://bit.ly/3xInvHold904",
      "",
      "If you did not expect a shipment, please review your active supplier tracking emails before paying.",
      "",
      "Thank you,",
      "Dispatch Notification Desk",
    ].join("\n"),
  },
  {
    id: "sample-legit-saas",
    label: "Routine monthly receipt (no bank change)",
    shortTitle: "HarborPOS April Subscription Receipt",
    description:
      "Calm billing summary referencing an existing portal with no payment urgency.",
    expectedConcern: "low",
    sender: "receipts@harborpos-example.com",
    subject: "Your April 2026 HarborPOS receipt (#HP-2026-0415)",
    body: [
      "Hi Harborview Team,",
      "",
      "Thank you for using HarborPOS. Your monthly subscription has been processed on your card already on file.",
      "",
      "Receipt Number: #HP-2026-0415",
      "Plan: Retail Standard (Monthly)",
      "Amount Paid: $79.00",
      "Billing Period: Apr 1, 2026 – Apr 30, 2026",
      "",
      "No action is needed from you. Whenever convenient, you can download your PDF receipt from your saved bookmark or portal at https://invoices.harborpos-example.com/receipts/2026-04",
      "",
      "Questions? Contact HarborPOS Support inside your dashboard.",
    ].join("\n"),
  },
];

export const SAMPLE_URLS: SampleUrlCase[] = [
  {
    id: "url-lookalike-invoice",
    label: "Lookalike invoice link (HTTP)",
    description: "Unencrypted invoice URL using a suspicious domain and redirect parameter.",
    expectedConcern: "high",
    url: "hxxp://pay-northstar.billing-verify.xyz/invoice/88412?redirect=confirm",
  },
  {
    id: "url-shortened-courier",
    label: "Shortened courier payment link",
    description: "Masked destination hiding the true payment server behind a shortener.",
    expectedConcern: "medium",
    url: "hxxps://bit.ly/3xInvHold904",
  },
  {
    id: "url-ip-login",
    label: "Numeric IP login portal",
    description: "Uses a raw IPv4 address (RFC 5737 test range) and '@' confusion trick.",
    expectedConcern: "high",
    url: "hxxp://198.51.100.42:8080/secure-login@trusted-bank.com",
  },
  {
    id: "url-standard-https",
    label: "Standard HTTPS portal example",
    description: "Expected vendor domain over HTTPS with a clean receipt path.",
    expectedConcern: "low",
    url: "hxxps://invoices.harborpos-example.com/receipts/2026-04",
  },
];

function createExactHighlight(params: {
  id: string;
  index: number;
  body: string;
  quote: string;
  category: IndicatorCategory;
  concern: ConcernLevel;
  title: string;
  explanation: string;
  source?: FindingSource;
}): InlineHighlight {
  const start = params.body.indexOf(params.quote);
  if (start === -1) {
    throw new Error(
      `Sample highlight quote "${params.quote}" was not found in body for ${params.id}.`
    );
  }
  return {
    id: params.id,
    index: params.index,
    start,
    end: start + params.quote.length,
    text: params.quote,
    category: params.category,
    concern: params.concern,
    title: params.title,
    explanation: params.explanation,
    source: params.source ?? "rule",
  };
}

const bankSample = SAMPLE_MESSAGES[0];
const courierSample = SAMPLE_MESSAGES[1];
const legitSample = SAMPLE_MESSAGES[2];

export const SEED_INVESTIGATIONS: InvestigationRecord[] = [
  {
    id: "demo-inv-101",
    title: bankSample.shortTitle,
    sender: bankSample.sender,
    subject: bankSample.subject,
    body: bankSample.body,
    notes:
      "Escalated in demo queue — classic supplier impersonation example. Hold payment until verified via known phone directory.",
    source: "sample",
    createdAt: "2026-04-18T19:52:00.000Z",
    updatedAt: "2026-04-18T19:52:00.000Z",
    hasEmlHeaders: false,
    result: {
      concern: "high",
      headline: "High concern — Hold payment and verify independently",
      summary:
        "This message combines a lookalike sender domain (supp1ies with digit '1'), an urgent bank-account redirection request, explicit discouragement from calling the vendor's main office, a 24-hour deadline threat, and an unencrypted HTTP link.",
      aiAssessment:
        "Strong hallmarks of Business Email Compromise (BEC) invoice diversion. Attackers frequently claim an account is 'under audit' to redirect a large invoice while telling staff not to call the supplier. Treat the new bank details and link as untrusted until confirmed out-of-band using a saved phone number.",
      aiDisclaimer: "AI opinion · Not cryptographic proof",
      indicators: [
        {
          category: "bank_detail_change",
          label: "Bank detail change",
          concern: "high",
          explanation:
            "Direct instruction to divert funds from established payment details.",
          evidenceCount: 1,
        },
        {
          category: "threat_coercion",
          label: "Threat or coercion",
          concern: "high",
          explanation:
            "Actively discourages independent verbal verification with the vendor.",
          evidenceCount: 1,
        },
        {
          category: "urgency_pressure",
          label: "Urgency & pressure",
          concern: "high",
          explanation:
            "Combines an extreme 24-hour deadline with penalties and disruption threats.",
          evidenceCount: 1,
        },
        {
          category: "suspicious_url",
          label: "Suspicious URL",
          concern: "high",
          explanation:
            "Embedded unencrypted HTTP link on a .xyz domain with a redirect parameter.",
          evidenceCount: 1,
        },
      ],
      evidenceQuotes: [
        {
          id: "q-101-1",
          quote:
            "all wire transfers and ACH payments must be redirected immediately to our new beneficiary account below.",
          category: "bank_detail_change",
          concern: "high",
          explanation: "Direct instruction to divert funds from established payment details.",
          source: "rule",
          verified: true,
        },
        {
          id: "q-101-2",
          quote:
            "Do not call our main office regarding this change while the audit is underway.",
          category: "threat_coercion",
          concern: "high",
          explanation: "Actively discourages independent verbal verification.",
          source: "rule",
          verified: true,
        },
        {
          id: "q-101-3",
          quote:
            "Failure to settle this overdue balance within 24 hours will result in late penalties, shipment suspension, and escalation to collections.",
          category: "urgency_pressure",
          concern: "high",
          explanation: "Extreme deadline pressure with business disruption threats.",
          source: "rule",
          verified: true,
        },
        {
          id: "q-101-4",
          quote:
            "http://pay-northstar.billing-verify.xyz/invoice/88412?redirect=confirm",
          category: "suspicious_url",
          concern: "high",
          explanation: "Insecure HTTP link on a high-risk TLD with redirect query param.",
          source: "rule",
          verified: true,
        },
      ],
      droppedQuotesCount: 0,
      technicalChecks: [
        {
          id: "tc-101-1",
          label: "Sender domain pattern",
          status: "alert",
          detail:
            "Uses lookalike spelling ('supp1ies' with digit 1) and .xyz TLD.",
          ruleId: "SENDER_LOOKALIKE_DOMAIN",
        },
        {
          id: "tc-101-2",
          label: "Payment & urgency phrasing",
          status: "alert",
          detail:
            "Flagged bank redirection, 24-hour deadline threat, and anti-callback phrasing.",
          ruleId: "PAYMENT_DIVERSION_PHRASES",
        },
        {
          id: "tc-101-3",
          label: "Embedded web links",
          status: "alert",
          detail: "1 insecure HTTP link with suspicious domain and redirect parameter.",
          ruleId: "URL_STATIC_RISK",
        },
        {
          id: "tc-101-4",
          label: "In-body contact domain match",
          status: "caution",
          detail:
            "Reply email matches sender lookalike domain; no verified official domain reference found.",
          ruleId: "BODY_DOMAIN_CHECK",
        },
        {
          id: "tc-101-5",
          label: "Email authentication (SPF/DKIM/DMARC)",
          status: "not_verifiable",
          detail:
            "No raw .eml headers supplied. Upload the downloaded .eml file to verify authentication headers.",
          ruleId: "AUTH_HEADERS_MISSING",
        },
      ],
      defangedLinks: [
        {
          original:
            "http://pay-northstar.billing-verify.xyz/invoice/88412?redirect=confirm",
          defanged:
            "hxxp://pay-northstar[.]billing-verify[.]xyz/invoice/88412?redirect=confirm",
          hostname: "pay-northstar.billing-verify.xyz",
          protocol: "http:",
          isHttps: false,
          isIpHost: false,
          isShortener: false,
          hasAtSymbol: false,
          suspiciousTld: true,
          concern: "high",
          reasons: [
            "Uses unencrypted HTTP protocol on a billing/invoice path",
            "Uses commonly abused top-level domain (.xyz)",
            "Includes a redirect query parameter",
          ],
        },
      ],
      inlineHighlights: [
        createExactHighlight({
          id: "hl-101-1",
          index: 1,
          body: bankSample.body,
          quote:
            "all wire transfers and ACH payments must be redirected immediately to our new beneficiary account below.",
          category: "bank_detail_change",
          concern: "high",
          title: "Bank detail change",
          explanation: "Direct instruction to divert funds from established payment details.",
        }),
        createExactHighlight({
          id: "hl-101-2",
          index: 2,
          body: bankSample.body,
          quote:
            "Failure to settle this overdue balance within 24 hours will result in late penalties, shipment suspension, and escalation to collections.",
          category: "urgency_pressure",
          concern: "high",
          title: "Urgency & pressure",
          explanation: "Extreme deadline pressure with business disruption threats.",
        }),
        createExactHighlight({
          id: "hl-101-3",
          index: 3,
          body: bankSample.body,
          quote:
            "Do not call our main office regarding this change while the audit is underway.",
          category: "threat_coercion",
          concern: "high",
          title: "Threat or coercion",
          explanation: "Actively discourages independent verbal verification.",
        }),
        createExactHighlight({
          id: "hl-101-4",
          index: 4,
          body: bankSample.body,
          quote:
            "http://pay-northstar.billing-verify.xyz/invoice/88412?redirect=confirm",
          category: "suspicious_url",
          concern: "high",
          title: "Suspicious URL",
          explanation: "Unencrypted HTTP link on a .xyz domain with redirect parameter.",
        }),
      ],
      safeNextSteps: [
        {
          id: "ns-101-1",
          label: "Pause any wire or ACH payment until verified.",
          completed: false,
        },
        {
          id: "ns-101-2",
          label: "Call the supplier using a previously saved phone number — not details in this email.",
          completed: false,
        },
        {
          id: "ns-101-3",
          label: "Do not click or open the embedded invoice link.",
          completed: false,
        },
        {
          id: "ns-101-4",
          label: "Download the original .eml file from your email client to check SPF/DKIM/DMARC.",
          completed: false,
        },
        {
          id: "ns-101-5",
          label: "Export this PDF audit report and report fraud attempts at cybercrime.gov.in if funds are at risk.",
          completed: false,
        },
      ],
      notVerifiable: [
        "SPF, DKIM, and DMARC cryptographic headers were not supplied (paste alone cannot prove sender identity).",
        "Destination page content of the embedded URL was never fetched or opened.",
        "Real-world ownership of the listed bank account number cannot be checked offline.",
        "Whether your business actually owes invoice #INV-88412 must be confirmed in your accounting system.",
      ],
      source: "sample",
      analyzedAt: "2026-04-18T19:52:00.000Z",
    },
  },
  {
    id: "demo-inv-102",
    title: courierSample.shortTitle,
    sender: courierSample.sender,
    subject: courierSample.subject,
    body: courierSample.body,
    notes: "Verify tracking ID directly inside the courier's official app or website.",
    source: "sample",
    createdAt: "2026-04-17T14:20:00.000Z",
    updatedAt: "2026-04-17T14:20:00.000Z",
    hasEmlHeaders: false,
    result: {
      concern: "medium",
      headline: "Medium concern — Verify shipment independently before paying",
      summary:
        "Uses a free consumer Outlook email address for a commercial customs fee request and hides the payment destination behind a shortened bit.ly link.",
      aiAssessment:
        "Small customs-fee messages are a common phishing lure targeting busy store managers. Legitimate carriers rarely send billing links from free webmail addresses or obscure payment pages behind URL shorteners.",
      aiDisclaimer: "AI opinion · Not cryptographic proof",
      indicators: [
        {
          category: "sender_mismatch",
          label: "Sender mismatch",
          concern: "medium",
          explanation:
            "Uses a free consumer email provider (outlook.com) for a courier billing alert.",
          evidenceCount: 1,
        },
        {
          category: "suspicious_url",
          label: "Suspicious URL",
          concern: "medium",
          explanation: "URL shortener masks the true final destination host.",
          evidenceCount: 1,
        },
      ],
      evidenceQuotes: [
        {
          id: "q-102-1",
          quote: "https://bit.ly/3xInvHold904",
          category: "suspicious_url",
          concern: "medium",
          explanation: "Shortened link hides where the payment page actually lives.",
          source: "rule",
          verified: true,
        },
        {
          id: "q-102-2",
          quote: "pending a $14.50 customs clearance fee.",
          category: "urgency_pressure",
          concern: "medium",
          explanation: "Small urgent fee designed to bypass normal approval checks.",
          source: "rule",
          verified: true,
        },
      ],
      droppedQuotesCount: 0,
      technicalChecks: [
        {
          id: "tc-102-1",
          label: "Sender domain pattern",
          status: "caution",
          detail: "Sent from free consumer email domain (outlook.com).",
          ruleId: "SENDER_FREE_PROVIDER",
        },
        {
          id: "tc-102-2",
          label: "Embedded web links",
          status: "caution",
          detail: "Contains shortened URL (bit.ly) whose destination is masked.",
          ruleId: "URL_SHORTENER",
        },
        {
          id: "tc-102-3",
          label: "Email authentication (SPF/DKIM/DMARC)",
          status: "not_verifiable",
          detail: "No raw .eml headers supplied.",
          ruleId: "AUTH_HEADERS_MISSING",
        },
      ],
      defangedLinks: [
        {
          original: "https://bit.ly/3xInvHold904",
          defanged: "hxxps://bit[.]ly/3xInvHold904",
          hostname: "bit.ly",
          protocol: "https:",
          isHttps: true,
          isIpHost: false,
          isShortener: true,
          hasAtSymbol: false,
          suspiciousTld: false,
          concern: "medium",
          reasons: [
            "Uses a URL shortening service (bit.ly) that hides the final destination",
          ],
        },
      ],
      inlineHighlights: [
        createExactHighlight({
          id: "hl-102-1",
          index: 1,
          body: courierSample.body,
          quote: "pending a $14.50 customs clearance fee.",
          category: "unusual_fee",
          concern: "medium",
          title: "Unusual fee",
          explanation: "Unexpected small customs fee notice with same-day deadline.",
        }),
        createExactHighlight({
          id: "hl-102-2",
          index: 2,
          body: courierSample.body,
          quote: "https://bit.ly/3xInvHold904",
          category: "suspicious_url",
          concern: "medium",
          title: "Shortened URL",
          explanation: "Shortened link masks the final payment destination.",
        }),
      ],
      safeNextSteps: [
        {
          id: "ns-102-1",
          label: "Check the tracking number directly on your known carrier website.",
          completed: false,
        },
        {
          id: "ns-102-2",
          label: "Avoid entering card details through shortened links.",
          completed: false,
        },
      ],
      notVerifiable: [
        "Final redirect target behind bit.ly was not expanded (no outbound requests allowed).",
        "SPF/DKIM/DMARC headers were not supplied.",
      ],
      source: "sample",
      analyzedAt: "2026-04-17T14:20:00.000Z",
    },
  },
  {
    id: "demo-inv-103",
    title: legitSample.shortTitle,
    sender: legitSample.sender,
    subject: legitSample.subject,
    body: legitSample.body,
    notes: "Routine receipt example — matches expected SaaS billing flow.",
    source: "sample",
    createdAt: "2026-04-15T10:05:00.000Z",
    updatedAt: "2026-04-15T10:05:00.000Z",
    hasEmlHeaders: false,
    result: {
      concern: "low",
      headline: "Low concern — No obvious fraud signals detected",
      summary:
        "Calm monthly receipt with no urgency, no bank-change instructions, and a standard HTTPS link matching the sender domain. Still verify independently if you do not recognize HarborPOS.",
      aiAssessment:
        "This message reads like a routine subscription receipt. It does not ask for immediate payment, bank account updates, or credentials, and encourages accessing the portal via an existing bookmark.",
      aiDisclaimer: "AI opinion · Not cryptographic proof",
      indicators: [
        {
          category: "general_observation",
          label: "General observation",
          concern: "low",
          explanation: "No urgency, coercion, or bank-detail redirection phrasing found.",
          evidenceCount: 1,
        },
        {
          category: "sender_mismatch",
          label: "Sender & link consistency",
          concern: "low",
          explanation: "Embedded HTTPS receipt link shares the sender's base domain.",
          evidenceCount: 1,
        },
      ],
      evidenceQuotes: [
        {
          id: "q-103-1",
          quote:
            "No action is needed from you. Whenever convenient, you can download your PDF receipt from your saved bookmark",
          category: "general_observation",
          concern: "low",
          explanation: "Calm, non-urgent wording recommending saved bookmarks.",
          source: "rule",
          verified: true,
        },
        {
          id: "q-103-2",
          quote: "https://invoices.harborpos-example.com/receipts/2026-04",
          category: "general_observation",
          concern: "low",
          explanation: "Standard HTTPS URL matching the sender domain.",
          source: "rule",
          verified: true,
        },
      ],
      droppedQuotesCount: 0,
      technicalChecks: [
        {
          id: "tc-103-1",
          label: "Sender domain pattern",
          status: "pass",
          detail: "Corporate-style domain with no obvious homoglyph substitution.",
          ruleId: "SENDER_DOMAIN_OK",
        },
        {
          id: "tc-103-2",
          label: "Embedded web links",
          status: "pass",
          detail: "HTTPS link shares the sender domain (harborpos-example.com).",
          ruleId: "URL_DOMAIN_CONSISTENT",
        },
        {
          id: "tc-103-3",
          label: "Email authentication (SPF/DKIM/DMARC)",
          status: "not_verifiable",
          detail: "No raw .eml headers supplied — even low-concern messages cannot prove sender identity without headers.",
          ruleId: "AUTH_HEADERS_MISSING",
        },
      ],
      defangedLinks: [
        {
          original: "https://invoices.harborpos-example.com/receipts/2026-04",
          defanged: "hxxps://invoices[.]harborpos-example[.]com/receipts/2026-04",
          hostname: "invoices.harborpos-example.com",
          protocol: "https:",
          isHttps: true,
          isIpHost: false,
          isShortener: false,
          hasAtSymbol: false,
          suspiciousTld: false,
          concern: "low",
          reasons: ["Uses HTTPS and matches the sender's base domain"],
        },
      ],
      inlineHighlights: [
        createExactHighlight({
          id: "hl-103-1",
          index: 1,
          body: legitSample.body,
          quote: "No action is needed from you.",
          category: "general_observation",
          concern: "low",
          title: "No urgency detected",
          explanation: "Receipt requires no immediate payment or credential entry.",
        }),
      ],
      safeNextSteps: [
        {
          id: "ns-103-1",
          label: "Confirm the $79.00 charge matches your monthly card statement.",
          completed: false,
        },
      ],
      notVerifiable: [
        "SPF/DKIM/DMARC headers were not supplied, so sender authenticity is not cryptographically verified.",
      ],
      source: "sample",
      analyzedAt: "2026-04-15T10:05:00.000Z",
    },
  },
];

export function getSampleMessageById(id: string): SampleMessage | undefined {
  return SAMPLE_MESSAGES.find((sample) => sample.id === id);
}

export function getSeedInvestigationById(
  id: string
): InvestigationRecord | undefined {
  return SEED_INVESTIGATIONS.find((record) => record.id === id);
}
