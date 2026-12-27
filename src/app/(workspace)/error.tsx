"use client";

import Link from "next/link";
import {
  AlertTriangleIcon,
  Button,
  Card,
  buttonClassName,
} from "@/components/ui";

export default function WorkspaceError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Card className="mx-auto my-12 max-w-lg p-8 text-center">
      <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-red-500/35 bg-red-500/10 text-risk-high">
        <AlertTriangleIcon width={20} height={20} />
      </span>
      <h2 className="text-lg font-bold text-ink-primary">
        Something went wrong in this view
      </h2>
      <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
        Your saved investigations remain safely stored in your browser. Try
        reloading this section or returning to the dashboard.
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        <Button variant="primary" size="sm" onClick={reset}>
          Try again
        </Button>
        <Link
          href="/dashboard"
          className={buttonClassName({ variant: "secondary", size: "sm" })}
        >
          Back to Dashboard
        </Link>
      </div>
    </Card>
  );
}
