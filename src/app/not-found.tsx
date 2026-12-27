import Link from "next/link";
import { ShieldCheckIcon, buttonClassName } from "@/components/ui";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-16 text-center">
      <div className="panel w-full max-w-md p-8">
        <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-500/10 text-blue-400">
          <ShieldCheckIcon width={22} height={22} />
        </span>
        <p className="font-mono text-xs tracking-widest text-blue-400 uppercase">
          404 · Not Found
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink-primary">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          The page or investigation link you opened does not exist.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            href="/"
            className={buttonClassName({ variant: "secondary", size: "sm" })}
          >
            Overview
          </Link>
          <Link
            href="/dashboard"
            className={buttonClassName({ variant: "primary", size: "sm" })}
          >
            Open Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
