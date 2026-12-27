"use client";

import { maskSenderEmail } from "@/lib/exporters";
import {
  INDICATOR_CATEGORY_LABELS,
  type IndicatorCategory,
  type InvestigationRecord,
  type WorkspacePreferences,
} from "@/lib/schemas";

const PAGE_MARGIN = 16;
const LINE_HEIGHT = 5.2;

function addWrappedText(
  doc: import("jspdf").jsPDF,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  bottomLimit: number,
  onNewPage: () => number
): number {
  const lines = doc.splitTextToSize(text, maxWidth) as string[];
  let cursorY = y;
  for (const line of lines) {
    if (cursorY > bottomLimit) {
      doc.addPage();
      cursorY = onNewPage();
    }
    doc.text(line, x, cursorY);
    cursorY += LINE_HEIGHT;
  }
  return cursorY;
}

function drawFooter(doc: import("jspdf").jsPDF): void {
  const pageCount = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      "InvoiceShield (Team NOVATRIX · HLT-SEC-42) · Advisory report only · CERT-In: www.cert-in.org.in · Cybercrime: cybercrime.gov.in",
      PAGE_MARGIN,
      pageHeight - 9
    );
    doc.text(`Page ${i} / ${pageCount}`, pageWidth - PAGE_MARGIN, pageHeight - 9, {
      align: "right",
    });
  }
}

function riskColor(concern: "high" | "medium" | "low"): [number, number, number] {
  if (concern === "high") return [185, 28, 28];
  if (concern === "medium") return [180, 83, 9];
  return [4, 120, 87];
}

export async function downloadInvestigationPdf(
  record: InvestigationRecord,
  preferences: WorkspacePreferences
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const contentWidth = pageWidth - PAGE_MARGIN * 2;
  const bottomLimit = pageHeight - 20;

  const resetTop = () => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    return 18;
  };

  // Top header band
  doc.setFillColor(8, 15, 29);
  doc.rect(0, 0, pageWidth, 28, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("InvoiceShield — Security Audit Report", PAGE_MARGIN, 12);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `${preferences.organizationName}  ·  Reviewer: ${preferences.reviewerName}  ·  Generated: ${new Date().toISOString().slice(0, 10)}`,
    PAGE_MARGIN,
    20
  );

  let y = 37;
  const [r, g, b] = riskColor(record.result.concern);
  doc.setFillColor(r, g, b);
  doc.roundedRect(PAGE_MARGIN, y - 5, 42, 7.5, 2, 2, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text(
    `${record.result.concern.toUpperCase()} CONCERN`,
    PAGE_MARGIN + 21,
    y,
    { align: "center" }
  );

  doc.setTextColor(100, 116, 139);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(
    `Case ID: ${record.id}  ·  Source: ${record.source}`,
    PAGE_MARGIN + 46,
    y
  );

  y += 9;
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  y = addWrappedText(doc, record.title, PAGE_MARGIN, y, contentWidth, bottomLimit, resetTop);

  const displaySender = record.sender
    ? preferences.maskSenderInPdf
      ? `${maskSenderEmail(record.sender)} (masked)`
      : record.sender
    : "(not provided)";

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  y = addWrappedText(
    doc,
    `Sender: ${displaySender}`,
    PAGE_MARGIN,
    y + 1,
    contentWidth,
    bottomLimit,
    resetTop
  );
  if (record.subject) {
    y = addWrappedText(
      doc,
      `Subject: ${record.subject}`,
      PAGE_MARGIN,
      y,
      contentWidth,
      bottomLimit,
      resetTop
    );
  }

  // Summary
  y += 4;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text("Summary & Assessment", PAGE_MARGIN, y);
  y += 5.5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  y = addWrappedText(
    doc,
    record.result.summary,
    PAGE_MARGIN,
    y,
    contentWidth,
    bottomLimit,
    resetTop
  );
  if (record.result.aiAssessment) {
    y = addWrappedText(
      doc,
      `AI Opinion (${record.result.aiDisclaimer}): ${record.result.aiAssessment}`,
      PAGE_MARGIN,
      y + 1.5,
      contentWidth,
      bottomLimit,
      resetTop
    );
  }

  // Verbatim quotes
  y += 4;
  if (y > bottomLimit - 12) {
    doc.addPage();
    y = resetTop();
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `Verbatim Evidence Quotes (${record.result.evidenceQuotes.length})`,
    PAGE_MARGIN,
    y
  );
  y += 5.5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  if (record.result.evidenceQuotes.length === 0) {
    y = addWrappedText(
      doc,
      "No suspicious phrases required verbatim quoting.",
      PAGE_MARGIN,
      y,
      contentWidth,
      bottomLimit,
      resetTop
    );
  } else {
    for (let i = 0; i < record.result.evidenceQuotes.length; i += 1) {
      const ev = record.result.evidenceQuotes[i];
      y = addWrappedText(
        doc,
        `[${i + 1}] (${ev.source.toUpperCase()} · ${INDICATOR_CATEGORY_LABELS[ev.category]}) "${ev.quote}" — ${ev.explanation}`,
        PAGE_MARGIN,
        y,
        contentWidth,
        bottomLimit,
        resetTop
      );
      y += 1.5;
    }
  }

  // Technical checks
  y += 3;
  if (y > bottomLimit - 12) {
    doc.addPage();
    y = resetTop();
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text("Technical Checks (Rule-based · Zero external requests)", PAGE_MARGIN, y);
  y += 5.5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  for (const check of record.result.technicalChecks) {
    y = addWrappedText(
      doc,
      `• ${check.label} [${check.status.replace("_", " ").toUpperCase()}]: ${check.detail}`,
      PAGE_MARGIN,
      y,
      contentWidth,
      bottomLimit,
      resetTop
    );
  }

  // Defanged links
  if (record.result.defangedLinks.length > 0) {
    y += 4;
    if (y > bottomLimit - 12) {
      doc.addPage();
      y = resetTop();
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text("Detected Web Links (Defanged — never opened)", PAGE_MARGIN, y);
    y += 5.5;
    doc.setFont("courier", "normal");
    doc.setFontSize(8.5);
    for (const link of record.result.defangedLinks) {
      y = addWrappedText(
        doc,
        `${link.defanged} (${link.concern.toUpperCase()})`,
        PAGE_MARGIN,
        y,
        contentWidth,
        bottomLimit,
        resetTop
      );
    }
    doc.setFont("helvetica", "normal");
  }

  // What could not be verified
  if (preferences.includeNotVerifiableInPdf && record.result.notVerifiable.length > 0) {
    y += 4;
    if (y > bottomLimit - 12) {
      doc.addPage();
      y = resetTop();
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text("What Could Not Be Verified", PAGE_MARGIN, y);
    y += 5.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    for (const item of record.result.notVerifiable) {
      y = addWrappedText(
        doc,
        `• ${item}`,
        PAGE_MARGIN,
        y,
        contentWidth,
        bottomLimit,
        resetTop
      );
    }
  }

  // Analyst notes
  if (record.notes.trim()) {
    y += 4;
    if (y > bottomLimit - 12) {
      doc.addPage();
      y = resetTop();
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text("Analyst Notes", PAGE_MARGIN, y);
    y += 5.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    addWrappedText(
      doc,
      record.notes,
      PAGE_MARGIN,
      y,
      contentWidth,
      bottomLimit,
      resetTop
    );
  }

  drawFooter(doc);
  doc.save(`invoiceshield-case-${record.id}.pdf`);
}

export async function downloadWorkspaceSummaryPdf(
  records: InvestigationRecord[],
  preferences: WorkspacePreferences
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const contentWidth = pageWidth - PAGE_MARGIN * 2;
  const bottomLimit = pageHeight - 20;

  const resetTop = () => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    return 18;
  };

  doc.setFillColor(8, 15, 29);
  doc.rect(0, 0, pageWidth, 28, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("InvoiceShield — Security Summary Report", PAGE_MARGIN, 12);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `${preferences.organizationName}  ·  Reviewer: ${preferences.reviewerName}  ·  Generated: ${new Date().toISOString().slice(0, 10)}`,
    PAGE_MARGIN,
    20
  );

  const high = records.filter((r) => r.result.concern === "high").length;
  const medium = records.filter((r) => r.result.concern === "medium").length;
  const low = records.filter((r) => r.result.concern === "low").length;
  const liveAi = records.filter((r) => r.source === "gemini").length;
  const quotes = records.reduce(
    (sum, r) => sum + r.result.evidenceQuotes.length,
    0
  );

  let y = 38;
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Workspace Overview", PAGE_MARGIN, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  y = addWrappedText(
    doc,
    `Total cases: ${records.length}  |  High: ${high}  |  Medium: ${medium}  |  Low: ${low}  |  Live Gemini analyses: ${liveAi}  |  Verbatim evidence quotes: ${quotes}`,
    PAGE_MARGIN,
    y,
    contentWidth,
    bottomLimit,
    resetTop
  );

  // Category breakdown
  const counts = new Map<IndicatorCategory, number>();
  for (const r of records) {
    for (const ind of r.result.indicators) {
      counts.set(ind.category, (counts.get(ind.category) ?? 0) + 1);
    }
  }
  const sortedCats = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);

  if (sortedCats.length > 0) {
    y += 4;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Recurring Fraud Indicator Categories", PAGE_MARGIN, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    for (const [cat, count] of sortedCats) {
      y = addWrappedText(
        doc,
        `• ${INDICATOR_CATEGORY_LABELS[cat]}: ${count}`,
        PAGE_MARGIN,
        y,
        contentWidth,
        bottomLimit,
        resetTop
      );
    }
  }

  // Case table
  y += 5;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Saved Investigations", PAGE_MARGIN, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);

  for (const rec of records) {
    const displaySender = rec.sender
      ? preferences.maskSenderInPdf
        ? maskSenderEmail(rec.sender)
        : rec.sender
      : "(no sender)";
    y = addWrappedText(
      doc,
      `[${rec.result.concern.toUpperCase()}] ${rec.title} — ${displaySender} (${rec.createdAt.slice(0, 10)}, ${rec.result.evidenceQuotes.length} quotes)`,
      PAGE_MARGIN,
      y,
      contentWidth,
      bottomLimit,
      resetTop
    );
    if (preferences.includeNotVerifiableInPdf && rec.result.notVerifiable[0]) {
      y = addWrappedText(
        doc,
        `   Blind spot: ${rec.result.notVerifiable[0]}`,
        PAGE_MARGIN,
        y,
        contentWidth,
        bottomLimit,
        resetTop
      );
    }
    y += 1.5;
  }

  drawFooter(doc);
  doc.save(
    `invoiceshield-summary-${new Date().toISOString().slice(0, 10)}.pdf`
  );
}
