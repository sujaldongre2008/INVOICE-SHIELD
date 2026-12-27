import { Card } from "@/components/ui/card";

export type MetricTone = "default" | "high" | "medium" | "low" | "info";

const TONE_TEXT: Record<MetricTone, string> = {
  default: "text-ink-primary",
  high: "text-risk-high",
  medium: "text-risk-medium",
  low: "text-risk-low",
  info: "text-risk-info",
};

export function MetricCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string | number;
  hint: string;
  tone?: MetricTone;
}) {
  return (
    <Card className="p-4 sm:p-5">
      <p className="text-xs font-medium text-ink-secondary">{label}</p>
      <p className={`mt-2 text-3xl font-bold tracking-tight ${TONE_TEXT[tone]}`}>
        {value}
      </p>
      <p className="mt-1.5 text-xs text-ink-muted">{hint}</p>
    </Card>
  );
}
