import { UrlAnalysisClient } from "@/components/url-analysis/url-analysis-client";

export default async function UrlAnalysisPage({
  searchParams,
}: {
  searchParams: Promise<{ url?: string }>;
}) {
  const params = await searchParams;
  const initialUrl = typeof params.url === "string" ? params.url : "";

  return <UrlAnalysisClient key={initialUrl || "blank"} initialUrl={initialUrl} />;
}
