/**
 * Lightweight 3D-inspired brand illustration depicting a floating financial ledger,
 * layered hospital bill sheets, verification seal, and itemized rupee bars
 * crafted strictly in Soft Sky Blue (#E8F2FF), Soft Mint (#E7F6EF), and Light Lavender (#F0ECFF).
 */
export function LedgerIllustration3D({ className = '' }: { className?: string }) {
  return (
    <div
      className={`cl-3d-stage relative select-none ${className}`}
      aria-hidden="true"
    >
      <div className="cl-3d-scene relative w-full max-w-[380px] mx-auto">
        <svg
          viewBox="0 0 420 300"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-auto drop-shadow-[0_18px_28px_rgba(52,64,84,0.10)]"
        >
          <defs>
            <linearGradient id="illuSkyMint" x1="20" y1="20" x2="390" y2="280" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E8F2FF" />
              <stop offset="55%" stopColor="#E7F6EF" />
              <stop offset="100%" stopColor="#F0ECFF" />
            </linearGradient>
            <linearGradient id="illuBackSheet" x1="88" y1="30" x2="310" y2="230" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F0ECFF" />
              <stop offset="100%" stopColor="#E8F2FF" />
            </linearGradient>
            <linearGradient id="illuMidSheet" x1="72" y1="48" x2="316" y2="246" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E7F6EF" />
              <stop offset="100%" stopColor="#FFFFFF" />
            </linearGradient>
            <linearGradient id="illuCheckSeal" x1="274" y1="158" x2="354" y2="238" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2563EB" />
              <stop offset="52%" stopColor="#0F766E" />
              <stop offset="100%" stopColor="#5B46B8" />
            </linearGradient>
            <filter id="softShadow" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#344054" floodOpacity="0.09" />
            </filter>
          </defs>

          {/* Soft atmospheric 3-colour base platform */}
          <rect x="16" y="20" width="388" height="260" rx="28" fill="url(#illuSkyMint)" />
          <ellipse cx="212" cy="252" rx="134" ry="14" fill="#344054" fillOpacity="0.07" />

          {/* Layer 1: Rear Lavender Regulatory Clause Sheet */}
          <g transform="translate(22 -6) rotate(4 210 140)">
            <rect
              x="92"
              y="36"
              width="216"
              height="186"
              rx="18"
              fill="url(#illuBackSheet)"
              stroke="#D8CFFC"
              strokeWidth="1.6"
            />
            <rect x="116" y="60" width="84" height="8" rx="4" fill="#5B46B8" fillOpacity="0.22" />
            <rect x="116" y="78" width="140" height="6" rx="3" fill="#5B46B8" fillOpacity="0.14" />
          </g>

          {/* Layer 2: Middle Soft Mint Audit Sheet */}
          <g transform="translate(-10 4) rotate(-2.5 210 145)">
            <rect
              x="82"
              y="46"
              width="224"
              height="190"
              rx="18"
              fill="url(#illuMidSheet)"
              stroke="#BEE5D2"
              strokeWidth="1.6"
            />
          </g>

          {/* Layer 3: Foreground White Financial Ledger Card */}
          <g filter="url(#softShadow)">
            <rect
              x="76"
              y="56"
              width="238"
              height="184"
              rx="18"
              fill="#FFFFFF"
              stroke="#D8E5F5"
              strokeWidth="1.6"
            />

            {/* Header strip inside ledger */}
            <rect x="96" y="76" width="96" height="10" rx="5" fill="#E8F2FF" />
            <rect x="102" y="79" width="54" height="4" rx="2" fill="#1D4ED8" fillOpacity="0.7" />
            <rect x="242" y="76" width="52" height="10" rx="5" fill="#E7F6EF" />
            <rect x="250" y="79" width="36" height="4" rx="2" fill="#0F766E" fillOpacity="0.8" />

            {/* Divider */}
            <line x1="96" y1="99" x2="294" y2="99" stroke="#E8EDF3" strokeWidth="1.2" />

            {/* Itemized ledger rows */}
            <rect x="96" y="114" width="112" height="7" rx="3.5" fill="#344054" fillOpacity="0.20" />
            <rect x="236" y="114" width="58" height="7" rx="3.5" fill="#E8F2FF" />

            <rect x="96" y="135" width="92" height="7" rx="3.5" fill="#344054" fillOpacity="0.16" />
            <rect x="244" y="135" width="50" height="7" rx="3.5" fill="#E7F6EF" />

            {/* Highlighted recoverable discrepancy row */}
            <rect x="90" y="153" width="210" height="32" rx="10" fill="#E7F6EF" stroke="#BEE5D2" strokeWidth="1.2" />
            <rect x="102" y="165" width="76" height="7" rx="3.5" fill="#0F766E" fillOpacity="0.75" />
            <text
              x="212"
              y="173"
              fill="#0F766E"
              fontFamily="JetBrains Mono, monospace"
              fontSize="12"
              fontWeight="600"
            >
              ₹64,200
            </text>

            {/* Mini bar comparison footer */}
            <rect x="96" y="201" width="58" height="18" rx="6" fill="#E8F2FF" />
            <rect x="104" y="208" width="38" height="4" rx="2" fill="#1D4ED8" fillOpacity="0.65" />

            <rect x="162" y="201" width="66" height="18" rx="6" fill="#F0ECFF" />
            <rect x="170" y="208" width="44" height="4" rx="2" fill="#5B46B8" fillOpacity="0.65" />
          </g>

          {/* Floating Top-Left Sky Blue Clause Chip */}
          <g filter="url(#softShadow)">
            <rect x="34" y="88" width="92" height="34" rx="12" fill="#FFFFFF" stroke="#C9DEFC" strokeWidth="1.5" />
            <circle cx="52" cy="105" r="7" fill="#E8F2FF" />
            <path d="M49 105H55M52 102V108" stroke="#1D4ED8" strokeWidth="1.6" strokeLinecap="round" />
            <text
              x="66"
              y="109"
              fill="#1D4ED8"
              fontFamily="JetBrains Mono, monospace"
              fontSize="9.5"
              fontWeight="600"
            >
              IRDAI 3.2
            </text>
          </g>

          {/* Floating Bottom-Right 3D Verification Seal */}
          <g filter="url(#softShadow)">
            <circle cx="322" cy="198" r="36" fill="#FFFFFF" stroke="#D8E5F5" strokeWidth="1.8" />
            <circle cx="322" cy="198" r="28" fill="url(#illuCheckSeal)" />
            <path
              d="M309.5 198.5L318 207L335.5 189.5"
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Floating Top-Right Lavender Citation Sheet Mini-Card */}
          <g filter="url(#softShadow)">
            <rect x="282" y="42" width="102" height="44" rx="13" fill="#FFFFFF" stroke="#D8CFFC" strokeWidth="1.5" />
            <rect x="295" y="54" width="46" height="6" rx="3" fill="#5B46B8" fillOpacity="0.7" />
            <rect x="295" y="67" width="74" height="5" rx="2.5" fill="#F0ECFF" />
            <rect x="295" y="67" width="54" height="5" rx="2.5" fill="#5B46B8" fillOpacity="0.3" />
          </g>
        </svg>
      </div>
    </div>
  );
}
