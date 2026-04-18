interface ScoreRingProps {
  score: number;
  label: string;
}

export function ScoreRing({ score, label }: ScoreRingProps) {
  const normalized = Math.max(0, Math.min(100, score));
  const circumference = 2 * Math.PI * 48;
  const offset = circumference - (normalized / 100) * circumference;

  return (
    <div className="flex items-center gap-4 overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 shadow-lg shadow-slate-950/30">
      <svg width="110" height="110" viewBox="0 0 120 120" aria-label={label} className="shrink-0">
        <circle
          cx="60"
          cy="60"
          r="48"
          fill="transparent"
          stroke="currentColor"
          strokeWidth="12"
          className="text-slate-700"
        />
        <circle
          cx="60"
          cy="60"
          r="48"
          fill="transparent"
          stroke="url(#scoreGradient)"
          strokeWidth="12"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 60 60)"
          className="transition-all duration-700"
        />
        <defs>
          <linearGradient id="scoreGradient" x1="0%" x2="100%" y1="0%" y2="100%">
            <stop offset="0%" stopColor="#4f46e5" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
        </defs>
        <text
          x="60"
          y="66"
          textAnchor="middle"
          className="fill-slate-100 text-2xl font-semibold"
        >
          {normalized}
        </text>
      </svg>
      <div className="min-w-0 pr-4">
        <p className="text-sm text-slate-400">{label}</p>
        <p className="text-lg font-semibold text-slate-100">
          {normalized >= 80
            ? "Excellent"
            : normalized >= 65
              ? "Good"
              : normalized >= 50
                ? "Fair"
                : "Needs work"}
        </p>
      </div>
    </div>
  );
}
