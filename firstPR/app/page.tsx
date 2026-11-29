import Experience from "@/components/Experience";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      <header className="mb-8">
        <div className="flex items-center gap-2 text-sm font-medium text-emerald-400">
          <span className="inline-block h-2 w-2 rounded-full bg-emerald-400" />
          FirstPR
        </div>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
          Find an open-source issue you can <span className="text-emerald-400">actually get merged</span>.
        </h1>
        <p className="mt-3 text-slate-400">
          GitHub shows you every &ldquo;good first issue&rdquo;. We hide the ones that are already claimed, crowded, or
          sitting in abandoned repos, and score the rest for beginners.
        </p>
      </header>
      <Experience />
      <footer className="mt-16 border-t border-white/10 pt-6 text-xs text-slate-500">
        Issue data from the public GitHub API, refreshed every 15 minutes. Built for Toggle Wars with Flagsmith.
      </footer>
    </main>
  );
}
