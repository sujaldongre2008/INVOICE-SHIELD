import type { ConcernLevel, TechnicalCheckStatus } from "@/lib/schemas";

const CONCERN_CONFIG: Record<
  ConcernLevel,
  { label: string; bg: string; border: string; color: string }
> = {
  high: {
    label: "High concern",
    bg: "var(--risk-high-bg)",
    border: "var(--risk-high-border)",
    color: "var(--risk-high)",
  },
  medium: {
    label: "Medium concern",
    bg: "var(--risk-medium-bg)",
    border: "var(--risk-medium-border)",
    color: "var(--risk-medium)",
  },
  low: {
    label: "Low concern",
    bg: "var(--risk-low-bg)",
    border: "var(--risk-low-border)",
    color: "var(--risk-low)",
  },
};

export function SeverityBadge({
  level,
  compact = false,
  className = "",
}: {
  level: ConcernLevel;
  compact?: boolean;
  className?: string;
}) {
  const cfg = CONCERN_CONFIG[level];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${className}`}
      style={{
        backgroundColor: cfg.bg,
        border: `1px solid ${cfg.border}`,
        color: cfg.color,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: cfg.color }}
      />
      {compact ? level.charAt(0).toUpperCase() + level.slice(1) : cfg.label}
    </span>
  );
}

const CHECK_STATUS_CONFIG: Record<
  TechnicalCheckStatus,
  { label: string; bg: string; border: string; color: string }
> = {
  pass: {
    label: "Pass",
    bg: "var(--risk-low-bg)",
    border: "var(--risk-low-border)",
    color: "var(--risk-low)",
  },
  caution: {
    label: "Caution",
    bg: "var(--risk-medium-bg)",
    border: "var(--risk-medium-border)",
    color: "var(--risk-medium)",
  },
  alert: {
    label: "Alert",
    bg: "var(--risk-high-bg)",
    border: "var(--risk-high-border)",
    color: "var(--risk-high)",
  },
  not_verifiable: {
    label: "Not verifiable",
    bg: "rgba(100, 116, 139, 0.14)",
    border: "rgba(100, 116, 139, 0.35)",
    color: "#cbd5e1",
  },
};

export function CheckStatusBadge({
  status,
  className = "",
}: {
  status: TechnicalCheckStatus;
  className?: string;
}) {
  const cfg = CHECK_STATUS_CONFIG[status];
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap ${className}`}
      style={{
        backgroundColor: cfg.bg,
        border: `1px solid ${cfg.border}`,
        color: cfg.color,
      }}
    >
      {cfg.label}
    </span>
  );
}
