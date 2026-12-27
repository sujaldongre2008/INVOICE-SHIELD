const backendInput = document.getElementById("backend-url");
const localBtn = document.getElementById("btn-local");
const aiBtn = document.getElementById("btn-ai");
const output = document.getElementById("output");

let lastEmail = null;

chrome.storage.local.get(["backendUrl"], (data) => {
  if (data.backendUrl) backendInput.value = data.backendUrl;
});

backendInput.addEventListener("change", () => {
  chrome.storage.local.set({ backendUrl: backendInput.value.trim() });
});

function renderResult(title, concern, summary, items, note) {
  output.hidden = false;
  output.replaceChildren();

  const header = document.createElement("div");
  header.style.display = "flex";
  header.style.justifyContent = "space-between";
  header.style.alignItems = "center";

  const label = document.createElement("strong");
  label.textContent = title;
  const badge = document.createElement("span");
  badge.className = `badge ${concern}`;
  badge.textContent = `${concern.toUpperCase()} concern`;
  header.append(label, badge);
  output.append(header);

  const p = document.createElement("p");
  p.style.margin = "8px 0 4px";
  p.style.color = "#cbd5e1";
  p.textContent = summary;
  output.append(p);

  if (items && items.length > 0) {
    const ul = document.createElement("ul");
    for (const item of items) {
      const li = document.createElement("li");
      li.textContent = item;
      ul.append(li);
    }
    output.append(ul);
  }

  if (note) {
    const n = document.createElement("p");
    n.className = "muted";
    n.style.margin = "8px 0 0";
    n.textContent = note;
    output.append(n);
  }
}

localBtn.addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url?.startsWith("https://mail.google.com/")) {
    renderResult(
      "Open Gmail first",
      "low",
      "Navigate to an opened message on mail.google.com and click again.",
      [],
      "Only activeTab on Gmail is accessed — zero background inbox scanning."
    );
    return;
  }

  chrome.tabs.sendMessage(
    tab.id,
    { type: "INVOICESHIELD_GET_EMAIL" },
    (response) => {
      if (chrome.runtime.lastError || !response?.ok || !response.data) {
        renderResult(
          "No open email found",
          "low",
          "Open a specific email thread in Gmail so InvoiceShield can read its visible text.",
          [],
          "Nothing was sent to any server."
        );
        return;
      }

      lastEmail = response.data;
      aiBtn.disabled = false;
      const lr = response.data.localResult;
      renderResult(
        "Local rule check",
        lr.concern,
        lr.findings.length > 0
          ? `Detected ${lr.findings.length} local risk signal(s) inside your browser.`
          : "No obvious local red flags detected.",
        lr.findings.map((f) => `${f.label}: "${f.excerpt}"`),
        lr.notVerifiable[0]
      );
    }
  );
});

aiBtn.addEventListener("click", async () => {
  if (!lastEmail) return;
  const baseUrl = backendInput.value.trim().replace(/\/$/, "");
  aiBtn.disabled = true;
  aiBtn.textContent = "Analyzing…";

  try {
    const res = await fetch(`${baseUrl}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sender: lastEmail.sender,
        subject: lastEmail.subject,
        body: lastEmail.body,
        includeAi: true,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json?.ok || !json.result) {
      throw new Error(json?.error || "Analysis failed");
    }
    renderResult(
      `Server result (${json.result.source})`,
      json.result.concern,
      json.result.summary,
      (json.result.evidenceQuotes || []).slice(0, 4).map((q) => `"${q.quote}"`),
      json.result.aiDisclaimer
    );
  } catch (err) {
    renderResult(
      "Backend unreachable",
      "medium",
      err instanceof Error ? err.message : "Could not reach /api/analyze.",
      [],
      "Your local rule check above still works completely offline."
    );
  } finally {
    aiBtn.disabled = false;
    aiBtn.textContent = "Send to /api/analyze (Optional AI)";
  }
});
