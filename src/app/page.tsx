import Link from "next/link";

export default function Home() {
  return (
    <main>
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-500 to-cyan-500 p-8 text-white shadow-xl sm:p-12">
          <h1 className="max-w-3xl text-3xl font-bold tracking-tight sm:text-5xl">
            ATS-proof your resume with practical, evidence-based AI feedback.
          </h1>
          <p className="mt-4 max-w-2xl text-base text-indigo-50 sm:text-lg">
            Compare your resume against a job description, uncover missing keywords and skills,
            fix ATS formatting risks, and get recruiter-style rewrite suggestions.
          </p>
          <Link
            href="/checker"
            className="mt-7 inline-flex rounded-md bg-white px-5 py-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
          >
            Start Checking Resume
          </Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-4 pb-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        {[
          {
            title: "Privacy-first",
            description: "API keys stay on the server. No client-side secret exposure.",
          },
          {
            title: "ATS + recruiter lens",
            description: "Evaluates keywords, context, structure, and measurable impact.",
          },
          {
            title: "Actionable rewrites",
            description: "Get specific summary and bullet rewrite suggestions, not vague advice.",
          },
          {
            title: "Fast results",
            description: "Run analysis quickly with loading states, clear errors, and exportable reports.",
          },
        ].map((item) => (
          <article
            key={item.title}
            className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 shadow-lg shadow-slate-950/30"
          >
            <div className="border-b border-slate-800 bg-slate-950 px-4 py-3">
              <h2 className="font-semibold text-slate-100">{item.title}</h2>
            </div>
            <p className="p-4 text-sm text-slate-300">{item.description}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
