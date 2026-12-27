(function initInvoiceShieldRules(global) {
  const RULES = [
    {
      id: "BANK_REDIRECT",
      label: "Bank detail change",
      concern: "high",
      regex:
        /\b(?:new beneficiary account|updated? (?:bank|banking|routing|account) details?|wire transfers? .*redirected|temporarily frozen|under .*audit)\b/i,
    },
    {
      id: "ANTI_CALLBACK",
      label: "Anti-callback coercion",
      concern: "high",
      regex:
        /\b(?:do not call|don't call|avoid calling|keep this confidential|do not contact our main office)\b/i,
    },
    {
      id: "URGENCY_THREAT",
      label: "Urgency & threat",
      concern: "high",
      regex:
        /\b(?:within 24 hours|final notice|overdue balance|shipment suspension|escalation to collections|late penalties)\b/i,
    },
    {
      id: "UNUSUAL_FEE",
      label: "Unusual fee",
      concern: "medium",
      regex:
        /\b(?:customs clearance fee|storage charges|parcel release fee|redelivery fee)\b/i,
    },
    {
      id: "RISKY_URL",
      label: "Risky or shortened link",
      concern: "medium",
      regex:
        /(?:https?:\/\/(?:bit\.ly|tinyurl\.com|t\.co|rb\.gy)\/|http:\/\/[^\s]*(?:invoice|billing|login|pay|verify))/i,
    },
  ];

  const FREE_MAIL = /@(?:gmail|outlook|hotmail|yahoo|icloud|aol)\./i;
  const LOOKALIKE_SENDER = /(?:[a-z]+[01][a-z]+|\.(?:xyz|top|click|zip|tk)\b)/i;

  function runLocalRuleCheck(email) {
    const text = `${email.subject || ""}\n${email.body || ""}`;
    const sender = (email.sender || "").toLowerCase();
    const findings = [];
    let hasHigh = false;
    let hasMedium = false;

    for (const rule of RULES) {
      const match = text.match(rule.regex);
      if (match) {
        findings.push({
          id: rule.id,
          label: rule.label,
          concern: rule.concern,
          excerpt: match[0],
        });
        if (rule.concern === "high") hasHigh = true;
        if (rule.concern === "medium") hasMedium = true;
      }
    }

    if (sender && LOOKALIKE_SENDER.test(sender)) {
      findings.push({
        id: "SENDER_LOOKALIKE",
        label: "Lookalike or abusive-TLD sender",
        concern: "high",
        excerpt: sender,
      });
      hasHigh = true;
    } else if (
      sender &&
      FREE_MAIL.test(sender) &&
      /\b(?:invoice|billing|customs|parcel|wire|payment)\b/i.test(text)
    ) {
      findings.push({
        id: "SENDER_FREEMAIL",
        label: "Free email provider on billing notice",
        concern: "medium",
        excerpt: sender,
      });
      hasMedium = true;
    }

    return {
      concern: hasHigh ? "high" : hasMedium ? "medium" : "low",
      findings,
      notVerifiable: [
        "SPF, DKIM, and DMARC cryptographic headers cannot be verified from the Gmail DOM alone. Download the .eml file and upload it to InvoiceShield /scan.",
      ],
    };
  }

  global.InvoiceShieldRules = { runLocalRuleCheck };
})(globalThis);
