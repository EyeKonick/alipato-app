export function Logo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden>
        <defs>
          <linearGradient id="flame" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#e0157f" />
            <stop offset="1" stopColor="#ff5a1f" />
          </linearGradient>
        </defs>
        <path d="M16 2 4 30h7l5-12 5 12h7L16 2Z" fill="url(#flame)" />
        <path d="M20 3l2-2 1 3-3-1Z" fill="#ff5a1f" />
      </svg>
      <span className="text-[15px] font-semibold tracking-[0.18em]">ALIPATO</span>
    </div>
  );
}
