import { BrandLogo } from "@/components/ui/brand-logo";

export function Footer() {
  return (
    <footer className="border-t border-slate-800 bg-slate-950 py-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 text-sm text-slate-300 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo />
         
          </div>
          <p className="text-slate-400">
            © {new Date().getFullYear()}{" "}
            <a
              href="mailto:copyright@shaktitech.org"
              className="text-indigo-400 underline-offset-2 hover:text-indigo-300 hover:underline"
            >
              copyright@shaktitech.org
            </a>
            . All rights reserved.
          </p>
        </div>
        
      </div>
    </footer>
  );
}
