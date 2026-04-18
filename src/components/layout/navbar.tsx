import Link from "next/link";

import { BrandLogo } from "@/components/ui/brand-logo";

export function Navbar() {
  return (
    <header className="border-b border-slate-800 bg-slate-950">
      <nav className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center" aria-label="Home">
          <BrandLogo priority />
        </Link>
        <div className="flex items-center gap-3">
          <Link
            href="/checker"
            className="rounded-md bg-indigo-500 px-4 py-2 text-sm font-medium text-white shadow-sm shadow-indigo-500/20 transition hover:bg-indigo-400"
          >
            Start Checking
          </Link>
        </div>
      </nav>
    </header>
  );
}
