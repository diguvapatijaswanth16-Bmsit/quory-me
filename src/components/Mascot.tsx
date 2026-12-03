import React, { useId } from 'react';

/**
 * The learning companion in Quory me.
 * An original character: a curious violet orb with an idea-antenna, a pencil
 * wing and a friendly, open expression.
 */
export function Mascot({
  size = 160,
  className = '',
  waving = false,
  speech,
}: {
  size?: number;
  className?: string;
  waving?: boolean;
  speech?: string;
}) {
  const gradientId = useId();
  const glowId = useId();
  return (
    <div className={`relative inline-flex flex-col items-center ${className}`}>
      <svg width={size} height={size} viewBox="0 0 200 200" role="img" aria-label="Quory me learning companion">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#8a6dff" />
            <stop offset="55%" stopColor="#6847f1" />
            <stop offset="100%" stopColor="#4a2fc9" />
          </linearGradient>
          <radialGradient id={glowId} cx="50%" cy="45%" r="60%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* idea antenna */}
        <path d="M100 38V22" stroke="#c9bdff" strokeWidth="4" strokeLinecap="round" />
        <circle cx="100" cy="15" r="9" fill="#ffe9a8" />
        <circle cx="100" cy="15" r="9" fill="none" stroke="#f5c542" strokeWidth="2" opacity="0.8" />

        {/* body */}
        <path
          d="M100 40c34 0 57 24 57 60 0 37-25 62-57 62s-57-25-57-62c0-36 23-60 57-60Z"
          fill={`url(#${gradientId})`}
        />
        <ellipse cx="100" cy="88" rx="43" ry="34" fill={`url(#${glowId})`} />

        {/* ears / wing nubs */}
        <path d="M45 92c-12-6-18 4-14 14 4 11 15 13 22 6" fill="#5a3ae0" />
        <path d="M155 92c12-6 18 4 14 14-4 11-15 13-22 6" fill="#5a3ae0" />

        {/* face plate */}
        <ellipse cx="100" cy="100" rx="36" ry="30" fill="#f7f4ff" />

        {/* eyes */}
        <g>
          <ellipse cx="87" cy="96" rx="8" ry="9" fill="#241a5c" />
          <ellipse cx="113" cy="96" rx="8" ry="9" fill="#241a5c" />
          <circle cx="89.5" cy="93" r="2.6" fill="#ffffff" />
          <circle cx="115.5" cy="93" r="2.6" fill="#ffffff" />
        </g>

        {/* smile */}
        <path d="M92 112c4 5 12 5 16 0" stroke="#241a5c" strokeWidth="3.2" strokeLinecap="round" fill="none" />

        {/* cheeks */}
        <circle cx="74" cy="108" r="5" fill="#ffb4c6" opacity="0.65" />
        <circle cx="126" cy="108" r="5" fill="#ffb4c6" opacity="0.65" />

        {/* pencil held like a little arm */}
        <g transform={waving ? 'rotate(-16 150 130)' : ''}>
          <rect x="144" y="112" width="12" height="44" rx="5" fill="#ffd166" transform="rotate(18 150 134)" />
          <path d="m158 155 6 10-12-3z" fill="#f2b45c" transform="rotate(18 150 134)" />
          <rect x="146" y="118" width="4" height="10" rx="2" fill="#f2b35c" transform="rotate(18 150 134)" />
        </g>

        {/* sparkle */}
        <path d="m163 58 3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#ffe9a8" opacity="0.9" />
        <path d="m38 62 2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#d8d1ff" opacity="0.9" />
      </svg>
      {speech ? (
        <div className="mt-2 max-w-[15rem] rounded-2xl border border-line bg-white px-3 py-2 text-center text-xs font-medium text-slate-600 shadow-sm">{speech}</div>
      ) : null}
    </div>
  );
}
