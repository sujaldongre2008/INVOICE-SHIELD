(function initInvoiceShieldContent() {
  const BANNER_ID = "invoiceshield-inline-banner";

  function extractOpenedEmail() {
    const subjectEl = document.querySelector("h2.hP");
    const senderEl = document.querySelector(".gD");
    const bodyEl = document.querySelector(".a3s.aiL");

    const subject = subjectEl ? subjectEl.textContent.trim() : "";
    const sender =
      senderEl?.getAttribute("email") ||
      (senderEl ? senderEl.textContent.trim() : "");
    const body = bodyEl ? bodyEl.innerText.trim().slice(0, 20000) : "";

    return { subject, sender, body, bodyNode: bodyEl };
  }

  function removeBanner() {
    const existing = document.getElementById(BANNER_ID);
    if (existing) existing.remove();
  }

  function injectLocalBanner(result, bodyNode) {
    removeBanner();
    if (!bodyNode || result.concern === "low") return;

    const isHigh = result.concern === "high";
    const banner = document.createElement("div");
    banner.id = BANNER_ID;
    banner.setAttribute("role", "status");
    banner.style.cssText = [
      "margin: 0 0 12px 0",
      "padding: 10px 12px",
      "border-radius: 8px",
      "font-family: system-ui, -apple-system, sans-serif",
      "font-size: 12px",
      "line-height: 1.45",
      `background: ${isHigh ? "#2a1215" : "#2b2110"}`,
      `border: 1px solid ${isHigh ? "#ef4444" : "#f59e0b"}`,
      `color: ${isHigh ? "#fecaca" : "#fde68a"}`,
    ].join(";");

    const labels = result.findings.map((f) => f.label).join(", ");
    banner.textContent = `InvoiceShield (${result.concern.toUpperCase()} concern — local check): ${labels}. Verify out-of-band before paying. SPF/DKIM/DMARC not verified in Gmail DOM.`;
    bodyNode.parentElement?.insertBefore(banner, bodyNode);
  }

  function scanVisibleEmail() {
    const data = extractOpenedEmail();
    if (!data.body || !globalThis.InvoiceShieldRules) {
      removeBanner();
      return null;
    }
    const localResult = globalThis.InvoiceShieldRules.runLocalRuleCheck(data);
    injectLocalBanner(localResult, data.bodyNode);
    return {
      sender: data.sender,
      subject: data.subject,
      body: data.body,
      localResult,
    };
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === "INVOICESHIELD_GET_EMAIL") {
      const scanned = scanVisibleEmail();
      sendResponse({ ok: Boolean(scanned), data: scanned });
    }
  });
})();
