/**
 * Decorative terminal-on-a-laptop illustration for the learner dashboard.
 * Pure inline SVG so it inherits the page theme and needs no image assets.
 */
export function DashboardHeroArt({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 240"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="dash-orbit"
          x1="44"
          y1="46"
          x2="330"
          y2="206"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#8b5cf6" stopOpacity="0" />
          <stop offset="0.5" stopColor="#8b5cf6" stopOpacity="0.75" />
          <stop offset="1" stopColor="#0ea5e9" stopOpacity="0" />
        </linearGradient>
        <linearGradient
          id="dash-screen"
          x1="148"
          y1="60"
          x2="262"
          y2="148"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#0f172a" />
          <stop offset="1" stopColor="#020617" />
        </linearGradient>
        <linearGradient
          id="dash-base"
          x1="96"
          y1="164"
          x2="310"
          y2="188"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#cbd5e1" />
          <stop offset="0.55" stopColor="#94a3b8" />
          <stop offset="1" stopColor="#64748b" />
        </linearGradient>
      </defs>

      <ellipse
        cx="200"
        cy="118"
        rx="150"
        ry="96"
        stroke="currentColor"
        strokeOpacity="0.18"
        strokeDasharray="3 8"
        className="text-slate-400 dark:text-slate-600"
      />
      <ellipse
        cx="200"
        cy="118"
        rx="176"
        ry="58"
        transform="rotate(-16 200 118)"
        stroke="url(#dash-orbit)"
        strokeWidth="1.5"
      />
      <circle cx="48" cy="150" r="4" fill="#8b5cf6" />
      <circle cx="337" cy="82" r="3" fill="#0ea5e9" />
      <ellipse cx="200" cy="118" rx="118" ry="78" fill="#8b5cf6" opacity="0.07" />

      <path
        d="M74 52l2.2 6.2L82 60l-5.8 1.8L74 68l-2.2-6.2L66 60l5.8-1.8L74 52z"
        fill="currentColor"
        className="text-slate-400 dark:text-slate-500"
      />
      <path
        d="M316 128l1.7 4.8 4.8 1.7-4.8 1.7-1.7 4.8-1.7-4.8-4.8-1.7 4.8-1.7 1.7-4.8z"
        fill="currentColor"
        className="text-slate-400 dark:text-slate-500"
      />
      <path
        d="M312 186l1.4 4 4 1.4-4 1.4-1.4 4-1.4-4-4-1.4 4-1.4 1.4-4z"
        fill="currentColor"
        className="text-slate-400 dark:text-slate-500"
      />

      <ellipse
        cx="200"
        cy="196"
        rx="148"
        ry="11"
        fill="currentColor"
        className="text-slate-400/30 dark:text-slate-700/40"
      />

      <rect
        x="116"
        y="48"
        width="168"
        height="112"
        rx="10"
        fill="#0f172a"
        stroke="#334155"
        strokeWidth="2"
      />
      <rect
        x="126"
        y="58"
        width="148"
        height="86"
        rx="6"
        fill="url(#dash-screen)"
      />
      <circle cx="137" cy="69" r="2.2" fill="#f87171" />
      <circle cx="145" cy="69" r="2.2" fill="#fbbf24" />
      <circle cx="153" cy="69" r="2.2" fill="#34d399" />
      <path
        d="M138 92l5 4-5 4"
        stroke="#34d399"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="148" y="94" width="14" height="2" rx="1" fill="#34d399" />
      <rect x="138" y="108" width="54" height="2.5" rx="1.25" fill="#475569" />
      <rect x="138" y="116" width="40" height="2.5" rx="1.25" fill="#334155" />
      <rect x="138" y="124" width="62" height="2.5" rx="1.25" fill="#334155" />

      <path
        d="M92 162h216l14 17c1.2 1.5.1 3.6-1.8 3.6H79.8c-1.9 0-3-2.1-1.8-3.6L92 162z"
        fill="url(#dash-base)"
      />
      <path
        d="M150 162h116l8 10H142l8-10z"
        fill="#e2e8f0"
        opacity="0.55"
      />
      <path
        d="M178 176h44"
        stroke="#64748b"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
