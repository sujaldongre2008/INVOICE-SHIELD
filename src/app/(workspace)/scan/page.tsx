import { ScanClient } from "@/components/scan/scan-client";
import { getSampleMessageById } from "@/lib/samples";

export default async function ScanPage({
  searchParams,
}: {
  searchParams: Promise<{ sample?: string }>;
}) {
  const params = await searchParams;
  const sampleId = typeof params.sample === "string" ? params.sample : "";
  const initialSample = sampleId ? getSampleMessageById(sampleId) : undefined;

  return <ScanClient key={initialSample?.id ?? "blank"} initialSample={initialSample} />;
}
