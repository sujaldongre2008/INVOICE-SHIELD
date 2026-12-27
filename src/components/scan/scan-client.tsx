"use client";

import { useRouter } from "next/navigation";
import {
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import { InlineHighlightsViewer } from "@/components/shared/inline-highlights-viewer";
import { PageHeader } from "@/components/workspace/page-header";
import {
  AlertTriangleIcon,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  CheckCircleIcon,
  LockIcon,
  ScanIcon,
  SeverityBadge,
  SparklesIcon,
  UploadIcon,
} from "@/components/ui";
import { parseEmailFile } from "@/lib/eml-parser";
import { runOfflineRulesAnalysis } from "@/lib/rules/message-rules";
import {
  SAMPLE_MESSAGES,
  getSampleMessageById,
  type SampleMessage,
} from "@/lib/samples";
import {
  MAX_MESSAGE_LENGTH,
  type AnalysisResult,
  type InvestigationRecord,
} from "@/lib/schemas";
import { extractUrlsFromText } from "@/lib/url-utils";
import { useWorkspaceStore } from "@/lib/workspace-store";

const EPHEMERAL_RESULT_KEY = "invoiceshield_ephemeral_result_v1";

function buildTitleFromInput(sender: string, subject: string): string {
  const cleanSubject = subject.trim();
  if (cleanSubject) return cleanSubject.slice(0, 90);
  const cleanSender = sender.trim();
  if (cleanSender) return `Message from ${cleanSender}`.slice(0, 90);
  return `Scanned Message (${new Date().toLocaleDateString()})`;
}

export function ScanClient({
  initialSample,
}: {
  initialSample?: SampleMessage;
}) {
  const router = useRouter();
  const { preferences, saveInvestigation } = useWorkspaceStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [sender, setSender] = useState(initialSample?.sender ?? "");
  const [subject, setSubject] = useState(initialSample?.subject ?? "");
  const [body, setBody] = useState(initialSample?.body ?? "");
  const [rawHeaders, setRawHeaders] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [hasAuthHeaders, setHasAuthHeaders] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [saveToHistoryOverride, setSaveToHistoryOverride] = useState<
    boolean | null
  >(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(true);

  const saveToHistory = saveToHistoryOverride ?? preferences.autoSaveScans;

  const detectedLinkCount = useMemo(
    () => extractUrlsFromText(body).length,
    [body]
  );

  const instantPreview = useMemo(() => {
    if (!body.trim()) return null;
    return runOfflineRulesAnalysis({
      sender: sender.trim(),
      subject: subject.trim(),
      body,
    });
  }, [body, sender, subject]);

  function loadSample(sampleId: string) {
    const sample = getSampleMessageById(sampleId);
    if (!sample) return;
    setSender(sample.sender);
    setSubject(sample.subject);
    setBody(sample.body);
    setRawHeaders("");
    setUploadedFileName(null);
    setHasAuthHeaders(false);
    setError(null);
  }

  function handleClear() {
    setSender("");
    setSubject("");
    setBody("");
    setRawHeaders("");
    setUploadedFileName(null);
    setHasAuthHeaders(false);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function processUploadedFile(file: File) {
    setError(null);
    if (!/\.(eml|txt)$/i.test(file.name)) {
      setError("Please upload a .eml or .txt email file.");
      return;
    }
    if (file.size > 2_000_000) {
      setError("File is too large (max 2 MB for local parsing).");
      return;
    }

    try {
      const text = await file.text();
      const parsed = parseEmailFile(text);
      setSender(parsed.sender);
      setSubject(parsed.subject);
      setBody(parsed.body);
      setRawHeaders(parsed.rawHeaders);
      setUploadedFileName(file.name);
      setHasAuthHeaders(parsed.headers.hasAuthHeaders);
    } catch {
      setError("Could not read that file. Try copying and pasting the message.");
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) void processUploadedFile(file);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void processUploadedFile(file);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!body.trim()) {
      setError("Please paste an email body or upload a .eml / .txt file first.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sender: sender.trim(),
          subject: subject.trim(),
          body,
          rawHeaders: rawHeaders || undefined,
          includeAi: true,
        }),
      });

      const payload = (await response.json()) as {
        ok: boolean;
        result?: AnalysisResult;
        error?: string;
      };

      if (!response.ok || !payload.ok || !payload.result) {
        setError(payload.error ?? "Unable to analyze this message right now.");
        return;
      }

      const id = `inv-${Date.now().toString(36)}-${Math.random()
        .toString(36)
        .slice(2, 6)}`;
      const now = new Date().toISOString();
      const record: InvestigationRecord = {
        id,
        title: buildTitleFromInput(sender, subject),
        sender: sender.trim(),
        subject: subject.trim(),
        body,
        notes: "",
        source: payload.result.source,
        createdAt: now,
        updatedAt: now,
        hasEmlHeaders: hasAuthHeaders || Boolean(rawHeaders.trim()),
        result: payload.result,
      };

      if (saveToHistory) {
        saveInvestigation(record);
      } else if (typeof window !== "undefined") {
        window.sessionStorage.setItem(
          EPHEMERAL_RESULT_KEY,
          JSON.stringify(record)
        );
      }

      router.push(`/results/${id}`);
    } catch {
      setError("Network error while reaching /api/analyze. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <PageHeader
        section="Message Scanner"
        title="Scan Suspicious Message"
        description="No inbox connection required. Upload a downloaded .eml or .txt file or paste message text below to inspect risks before you pay."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main form */}
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Upload an email file or paste the message</CardTitle>
                <CardDescription>
                  Files are parsed locally in your browser. Only the submitted
                  text is sent to our server for analysis.
                </CardDescription>
              </div>
            </CardHeader>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Drag & drop uploader */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`rounded-xl border border-dashed p-4 transition-colors ${
                  isDragging
                    ? "border-blue-400 bg-blue-500/10"
                    : "border-border-strong bg-canvas/60"
                }`}
              >
                <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-500/25 bg-blue-500/10 text-blue-400">
                      <UploadIcon width={17} height={17} />
                    </span>
                    <div>
                      <p className="text-sm font-medium text-ink-primary">
                        Upload .eml or .txt email file
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                        In Gmail: open email, click the 3-dot menu, then choose{" "}
                        <strong className="font-medium text-ink-secondary">
                          Download message (.eml)
                        </strong>
                        . Parsed locally in your browser.
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".eml,.txt,message/rfc822,text/plain"
                      onChange={handleFileChange}
                      className="hidden"
                      aria-label="Upload .eml or .txt file"
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Choose file
                    </Button>
                  </div>
                </div>

                {uploadedFileName && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3 text-xs">
                    <CheckCircleIcon
                      width={14}
                      height={14}
                      className="text-risk-low"
                    />
                    <span className="font-mono text-ink-primary">
                      {uploadedFileName}
                    </span>
                    <span className="rounded bg-surface-elevated px-2 py-0.5 text-[11px] text-ink-secondary">
                      {hasAuthHeaders
                        ? "Auth headers detected (SPF/DKIM/DMARC)"
                        : "No SPF/DKIM/DMARC headers found"}
                    </span>
                  </div>
                )}
              </div>

              {/* Optional metadata */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="scan-sender"
                    className="mb-1.5 block text-xs font-medium text-ink-secondary"
                  >
                    Sender email address (optional)
                  </label>
                  <input
                    id="scan-sender"
                    type="text"
                    value={sender}
                    onChange={(e) => setSender(e.target.value)}
                    placeholder="e.g. billing@supplier-example.com"
                    className="w-full rounded-lg border border-border-strong bg-canvas px-3 py-2 text-sm text-ink-primary placeholder:text-ink-muted focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="scan-subject"
                    className="mb-1.5 block text-xs font-medium text-ink-secondary"
                  >
                    Subject line (optional)
                  </label>
                  <input
                    id="scan-subject"
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Urgent: Updated bank details"
                    className="w-full rounded-lg border border-border-strong bg-canvas px-3 py-2 text-sm text-ink-primary placeholder:text-ink-muted focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Body */}
              <div>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="scan-body"
                    className="text-xs font-medium text-ink-secondary"
                  >
                    Email or message body <span className="text-risk-high">*</span>
                  </label>
                  <div className="flex items-center gap-3 font-mono text-[11px] text-ink-muted">
                    <span>
                      {detectedLinkCount}{" "}
                      {detectedLinkCount === 1 ? "link" : "links"} detected
                    </span>
                    <span>
                      {body.length.toLocaleString()} /{" "}
                      {MAX_MESSAGE_LENGTH.toLocaleString()} chars
                    </span>
                  </div>
                </div>
                <textarea
                  id="scan-body"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  maxLength={MAX_MESSAGE_LENGTH}
                  rows={10}
                  placeholder="Paste the email text (or raw message content) here..."
                  className="w-full resize-y rounded-xl border border-border-strong bg-canvas px-3.5 py-3 font-mono text-xs leading-relaxed text-ink-primary placeholder:text-ink-muted focus:border-blue-500 focus:outline-none sm:text-sm"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200"
                >
                  <AlertTriangleIcon
                    width={15}
                    height={15}
                    className="mt-0.5 shrink-0 text-risk-high"
                  />
                  <span>{error}</span>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-col justify-between gap-4 border-t border-border-subtle pt-4 sm:flex-row sm:items-center">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-ink-secondary">
                  <input
                    type="checkbox"
                    checked={saveToHistory}
                    onChange={(e) => setSaveToHistoryOverride(e.target.checked)}
                    className="h-4 w-4 rounded border-border-strong bg-canvas accent-blue-500"
                  />
                  <span>Save result to Investigation History</span>
                </label>

                <div className="flex items-center gap-2.5">
                  <Button
                    variant="secondary"
                    onClick={handleClear}
                    disabled={submitting}
                  >
                    Clear
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={submitting || !body.trim()}
                  >
                    {submitting ? (
                      <>
                        <ScanIcon width={15} height={15} className="animate-pulse" />
                        <span>Analyzing…</span>
                      </>
                    ) : (
                      <>
                        <SparklesIcon width={15} height={15} />
                        <span>Run Full AI Analysis</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </form>
          </Card>
        </div>

        {/* Right sidebar — sample loader & privacy card */}
        <div className="space-y-5 lg:col-span-4">
          <Card>
            <CardHeader className="mb-3">
              <div>
                <CardTitle>Fictional sample messages</CardTitle>
                <CardDescription>
                  Click any scenario below to load it and inspect inline red
                  flags or run full AI analysis.
                </CardDescription>
              </div>
            </CardHeader>
            <div className="space-y-3">
              {SAMPLE_MESSAGES.map((sample) => (
                <div
                  key={sample.id}
                  className="rounded-xl border border-border-subtle bg-canvas/70 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <SeverityBadge level={sample.expectedConcern} />
                    <button
                      type="button"
                      onClick={() => loadSample(sample.id)}
                      className="cursor-pointer text-xs font-medium text-blue-400 transition-colors hover:text-blue-300"
                    >
                      Load sample
                    </button>
                  </div>
                  <p className="mt-2 text-xs font-semibold text-ink-primary">
                    {sample.label}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">
                    {sample.description}
                  </p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="border-blue-500/20 bg-blue-500/[0.04]">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink-primary">
              <LockIcon width={15} height={15} className="text-blue-400" />
              <span>Private by design</span>
            </div>
            <ol className="mt-3 space-y-2 text-xs leading-relaxed text-ink-secondary">
              <li>1. No inbox sign-in or OAuth required — paste or upload a file.</li>
              <li>2. Uploaded .eml files are parsed locally in your browser.</li>
              <li>3. Links are defanged statically and never opened or fetched.</li>
              <li>4. Missing email headers are flagged as &ldquo;Not verifiable&rdquo;.</li>
            </ol>
          </Card>
        </div>
      </div>

      {/* Full-width instant Layer 1 offline rule-based preview */}
      {instantPreview && (
        <Card className="mt-6">
          <CardHeader className="mb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <CardTitle>Instant rule-based preview</CardTitle>
                <SeverityBadge level={instantPreview.concern} />
              </div>
              <CardDescription>
                Runs locally in your browser using deterministic Layer 1 checks
                (zero external requests). Click &ldquo;Run Full AI Analysis&rdquo;
                above for Gemini reasoning and Quote Gate verification.
              </CardDescription>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowPreview((prev) => !prev)}
            >
              {showPreview ? "Hide preview" : "Show preview"}
            </Button>
          </CardHeader>

          {showPreview && (
            <InlineHighlightsViewer
              sender={sender.trim() || undefined}
              subject={subject.trim() || undefined}
              body={body}
              highlights={instantPreview.inlineHighlights}
            />
          )}
        </Card>
      )}
    </div>
  );
}
