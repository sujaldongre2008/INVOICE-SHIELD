import { z } from "zod";

export const MAX_MESSAGE_LENGTH = 20_000;
export const MAX_URL_LENGTH = 2_048;

export const ConcernLevelSchema = z.enum(["low", "medium", "high"]);
export type ConcernLevel = z.infer<typeof ConcernLevelSchema>;

export const IndicatorCategorySchema = z.enum([
  "bank_detail_change",
  "urgency_pressure",
  "threat_coercion",
  "sender_mismatch",
  "suspicious_url",
  "unusual_fee",
  "general_observation",
]);
export type IndicatorCategory = z.infer<typeof IndicatorCategorySchema>;

export const INDICATOR_CATEGORY_LABELS: Record<IndicatorCategory, string> = {
  bank_detail_change: "Bank detail change",
  urgency_pressure: "Urgency & pressure",
  threat_coercion: "Threat or coercion",
  sender_mismatch: "Sender mismatch",
  suspicious_url: "Suspicious URL",
  unusual_fee: "Unusual fee",
  general_observation: "General observation",
};

export const TechnicalCheckStatusSchema = z.enum([
  "pass",
  "caution",
  "alert",
  "not_verifiable",
]);
export type TechnicalCheckStatus = z.infer<typeof TechnicalCheckStatusSchema>;

export const AnalysisSourceSchema = z.enum([
  "gemini",
  "offline-fallback",
  "sample",
]);
export type AnalysisSource = z.infer<typeof AnalysisSourceSchema>;

export const FindingSourceSchema = z.enum(["rule", "ai"]);
export type FindingSource = z.infer<typeof FindingSourceSchema>;

export const EvidenceQuoteSchema = z.object({
  id: z.string().min(1),
  quote: z.string().min(1),
  category: IndicatorCategorySchema,
  concern: ConcernLevelSchema,
  explanation: z.string().min(1),
  source: FindingSourceSchema,
  verified: z.boolean(),
});
export type EvidenceQuote = z.infer<typeof EvidenceQuoteSchema>;

export const TechnicalCheckSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  status: TechnicalCheckStatusSchema,
  detail: z.string().min(1),
  ruleId: z.string().min(1),
});
export type TechnicalCheck = z.infer<typeof TechnicalCheckSchema>;

export const DefangedLinkSchema = z.object({
  original: z.string().min(1),
  defanged: z.string().min(1),
  hostname: z.string(),
  protocol: z.string(),
  isHttps: z.boolean(),
  isIpHost: z.boolean(),
  isShortener: z.boolean(),
  hasAtSymbol: z.boolean(),
  suspiciousTld: z.boolean(),
  concern: ConcernLevelSchema,
  reasons: z.array(z.string()),
});
export type DefangedLink = z.infer<typeof DefangedLinkSchema>;

export const InlineHighlightSchema = z.object({
  id: z.string().min(1),
  index: z.number().int().positive(),
  start: z.number().int().nonnegative(),
  end: z.number().int().positive(),
  text: z.string().min(1),
  category: IndicatorCategorySchema,
  concern: ConcernLevelSchema,
  title: z.string().min(1),
  explanation: z.string().min(1),
  source: FindingSourceSchema,
});
export type InlineHighlight = z.infer<typeof InlineHighlightSchema>;

export const IndicatorFindingSchema = z.object({
  category: IndicatorCategorySchema,
  label: z.string().min(1),
  concern: ConcernLevelSchema,
  explanation: z.string().min(1),
  evidenceCount: z.number().int().nonnegative(),
});
export type IndicatorFinding = z.infer<typeof IndicatorFindingSchema>;

export const NextStepSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  completed: z.boolean(),
});
export type NextStep = z.infer<typeof NextStepSchema>;

export const AuthResultValueSchema = z.enum([
  "pass",
  "fail",
  "softfail",
  "neutral",
  "none",
  "not_verifiable",
]);
export type AuthResultValue = z.infer<typeof AuthResultValueSchema>;

export const ParsedEmailHeadersSchema = z.object({
  from: z.string().optional(),
  replyTo: z.string().optional(),
  subject: z.string().optional(),
  spf: AuthResultValueSchema.optional(),
  dkim: AuthResultValueSchema.optional(),
  dmarc: AuthResultValueSchema.optional(),
  hasAuthHeaders: z.boolean(),
});
export type ParsedEmailHeaders = z.infer<typeof ParsedEmailHeadersSchema>;

export const AnalysisResultSchema = z.object({
  concern: ConcernLevelSchema,
  headline: z.string().min(1),
  summary: z.string().min(1),
  aiAssessment: z.string().optional(),
  aiDisclaimer: z.string().min(1),
  indicators: z.array(IndicatorFindingSchema),
  evidenceQuotes: z.array(EvidenceQuoteSchema),
  droppedQuotesCount: z.number().int().nonnegative(),
  technicalChecks: z.array(TechnicalCheckSchema),
  defangedLinks: z.array(DefangedLinkSchema),
  inlineHighlights: z.array(InlineHighlightSchema),
  safeNextSteps: z.array(NextStepSchema),
  notVerifiable: z.array(z.string()),
  source: AnalysisSourceSchema,
  analyzedAt: z.string().min(1),
});
export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;

export const InvestigationRecordSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(200),
  sender: z.string().max(320),
  subject: z.string().max(400),
  body: z.string().min(1).max(MAX_MESSAGE_LENGTH),
  notes: z.string().max(4_000),
  source: AnalysisSourceSchema,
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
  hasEmlHeaders: z.boolean(),
  headers: ParsedEmailHeadersSchema.optional(),
  result: AnalysisResultSchema,
});
export type InvestigationRecord = z.infer<typeof InvestigationRecordSchema>;

export const UrlCheckRecordSchema = z.object({
  id: z.string().min(1),
  inputUrl: z.string().min(1).max(MAX_URL_LENGTH),
  link: DefangedLinkSchema,
  concern: ConcernLevelSchema,
  summary: z.string().min(1),
  aiExplanation: z.string().optional(),
  notVerifiable: z.array(z.string()),
  source: AnalysisSourceSchema,
  checkedAt: z.string().min(1),
});
export type UrlCheckRecord = z.infer<typeof UrlCheckRecordSchema>;

export const HistoryFilterSchema = z.enum(["all", "high", "medium", "low"]);
export type HistoryFilter = z.infer<typeof HistoryFilterSchema>;

export const RetentionPolicySchema = z.enum(["30d", "90d", "365d", "manual"]);
export type RetentionPolicy = z.infer<typeof RetentionPolicySchema>;

export const WorkspacePreferencesSchema = z.object({
  organizationName: z.string().min(1).max(160),
  reviewerName: z.string().min(1).max(120),
  defaultHistoryFilter: HistoryFilterSchema,
  retentionPolicy: RetentionPolicySchema,
  autoSaveScans: z.boolean(),
  maskSenderInPdf: z.boolean(),
  includeNotVerifiableInPdf: z.boolean(),
});
export type WorkspacePreferences = z.infer<typeof WorkspacePreferencesSchema>;

export const DEFAULT_WORKSPACE_PREFERENCES: WorkspacePreferences = {
  organizationName: "Harborview Small Business Group",
  reviewerName: "Owner / Finance Desk",
  defaultHistoryFilter: "all",
  retentionPolicy: "90d",
  autoSaveScans: true,
  maskSenderInPdf: false,
  includeNotVerifiableInPdf: true,
};

export const AnalyzeMessageRequestSchema = z.object({
  sender: z.string().max(320).optional().default(""),
  subject: z.string().max(400).optional().default(""),
  body: z
    .string()
    .trim()
    .min(1, "Please paste a message or upload an .eml/.txt file.")
    .max(
      MAX_MESSAGE_LENGTH,
      `Message body must be ${MAX_MESSAGE_LENGTH.toLocaleString()} characters or fewer.`
    ),
  rawHeaders: z.string().max(15_000).optional(),
  includeAi: z.boolean().optional().default(true),
});
export type AnalyzeMessageRequest = z.infer<typeof AnalyzeMessageRequestSchema>;

export const AnalyzeUrlRequestSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, "Please enter a URL to inspect.")
    .max(
      MAX_URL_LENGTH,
      `URL must be ${MAX_URL_LENGTH.toLocaleString()} characters or fewer.`
    ),
  includeAi: z.boolean().optional().default(true),
});
export type AnalyzeUrlRequest = z.infer<typeof AnalyzeUrlRequestSchema>;
