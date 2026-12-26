interface BrandLogoProps {
  variant?: 'horizontal' | 'compact' | 'loading';
  className?: string;
}

/**
 * Original geometric ClaimLedger brand identity.
 * Combines a layered financial ledger sheet, structured billing lines,
 * and an elevated verification shield checkmark in the 3-colour light system.
 */
export function BrandLogo({ variant = 'horizontal', className = '' }: BrandLogoProps) {
  const symbolSize = variant === 'loading' ? 56 : variant === 'compact' ? 34 : 34;

  const symbol = (
    <svg
      width={symbolSize}
      height={symbolSize}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${variant === 'loading' ? 'animate-pulse' : ''}`}
    >
      <defs>
        <linearGradient id="clLogoTile" x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E8F2FF" />
          <stop offset="52%" stopColor="#E7F6EF" />
          <stop offset="100%" stopColor="#F0ECFF" />
        </linearGradient>
        <linearGradient id="clLogoSeal" x1="32" y1="30" x2="54" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="55%" stopColor="#0F766E" />
          <stop offset="100%" stopColor="#5B46B8" />
        </linearGradient>
      </defs>

      {/* Soft depth base plate */}
      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx="16"
        fill="url(#clLogoTile)"
        stroke="#D4E2F4"
        strokeWidth="1.8"
      />

      {/* Back ledger sheet (layered 3D offset) */}
      <rect
        x="19"
        y="10"
        width="26"
        height="34"
        rx="6"
        fill="#F0ECFF"
        stroke="#D8CFF9"
        strokeWidth="1.5"
      />

      {/* Front ledger document */}
      <rect
        x="14"
        y="14"
        width="28"
        height="36"
        rx="6.5"
        fill="#FFFFFF"
        stroke="#C5DAF8"
        strokeWidth="1.8"
      />

      {/* Ledger column rule & itemized entries */}
      <path d="M20 22.5H36" stroke="#1D4ED8" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
      <path d="M20 29.5H31.5" stroke="#344054" strokeWidth="2.3" strokeLinecap="round" opacity="0.6" />
      <path d="M20 36.5H28" stroke="#0F766E" strokeWidth="2.3" strokeLinecap="round" opacity="0.75" />

      {/* Elevated verification shield badge */}
      <circle cx="43.5" cy="42.5" r="11.5" fill="url(#clLogoSeal)" />
      <circle cx="43.5" cy="42.5" r="10.6" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="1" />
      <path
        d="M38.6 42.6L41.8 45.8L48.5 39.1"
        stroke="#FFFFFF"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  if (variant === 'compact') {
    return <span className={`inline-flex items-center justify-center ${className}`}>{symbol}</span>;
  }

  if (variant === 'loading') {
    return (
      <div className={`inline-flex flex-col items-center gap-3 ${className}`}>
        {symbol}
        <span className="font-display text-sm font-bold tracking-tight text-[#1E293B]">
          ClaimLedger
        </span>
      </div>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      {symbol}
      <span className="font-display text-[17px] font-bold tracking-tight text-[#1E293B]">
        Claim<span className="text-[#0F766E]">Ledger</span>
      </span>
    </span>
  );
}
