import { useId } from 'react'

function useSvgId() {
  return useId().replace(/:/g, '')
}

/**
 * Soft 3D emerald vault safe — Dashboard "Total Balance"
 */
export function SafeVaultIcon({ className = 'w-10 h-10' }) {
  const id = useSvgId()
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-body`} x1="6" y1="8" x2="36" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="55%" stopColor="#059669" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <linearGradient id={`${id}-side`} x1="34" y1="10" x2="43" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#047857" />
          <stop offset="100%" stopColor="#064e3b" />
        </linearGradient>
        <linearGradient id={`${id}-door`} x1="10" y1="12" x2="32" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <linearGradient id={`${id}-gold`} x1="16" y1="17" x2="29" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <radialGradient id={`${id}-shine`} cx="30%" cy="20%" r="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Ground shadow */}
      <ellipse cx="24" cy="42.5" rx="15" ry="2.8" fill="#064e3b" fillOpacity="0.18" />
      {/* Feet */}
      <rect x="10" y="38.5" width="5.5" height="4" rx="1.8" fill="#064e3b" />
      <rect x="30" y="38.5" width="5.5" height="4" rx="1.8" fill="#064e3b" />
      {/* 3D Side depth */}
      <path d="M33 9.5h4.5a4.5 4.5 0 0 1 4.5 4.5v20.5a4.5 4.5 0 0 1-4.5 4.5H33V9.5z" fill={`url(#${id}-side)`} />
      {/* Front box */}
      <rect x="6" y="9" width="30" height="30" rx="6" fill={`url(#${id}-body)`} />
      <rect x="6" y="9" width="30" height="30" rx="6" fill={`url(#${id}-shine)`} />
      {/* Inner recessed door */}
      <rect x="10" y="13" width="22" height="22" rx="3.5" fill={`url(#${id}-door)`} stroke="#a7f3d0" strokeOpacity="0.45" strokeWidth="1" />
      {/* Hinges */}
      <rect x="8.8" y="16.5" width="2.8" height="4.5" rx="1.2" fill="#d97706" />
      <rect x="8.8" y="27" width="2.8" height="4.5" rx="1.2" fill="#d97706" />
      {/* Gold dial */}
      <circle cx="22.5" cy="24" r="6.5" fill="#065f46" fillOpacity="0.35" />
      <circle cx="22" cy="23.5" r="6.2" fill={`url(#${id}-gold)`} />
      <circle cx="22" cy="23.5" r="3.6" fill="#fef3c7" fillOpacity="0.35" stroke="#92400e" strokeOpacity="0.35" strokeWidth="0.8" />
      {/* Dial spokes */}
      <path d="M22 18.8v2.2M22 26v2.2M17.3 23.5h2.2M24.5 23.5h2.2" stroke="#78350f" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="22" cy="23.5" r="1.6" fill="#92400e" />
      {/* Top specular highlight */}
      <path d="M11 11.2h18" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

/**
 * Stacked emerald & gold coins with upward mint ribbon — Dashboard "Income This Month"
 */
export function IncomeCoinsIcon({ className = 'w-10 h-10' }) {
  const id = useSvgId()
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-arrow`} x1="12" y1="30" x2="36" y2="7" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a7f3d0" />
          <stop offset="55%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id={`${id}-gside`} x1="22" y1="22" x2="38" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#d97706" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id={`${id}-gtop`} x1="23" y1="15" x2="37" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
        <linearGradient id={`${id}-eside`} x1="10" y1="30" x2="26" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#047857" />
          <stop offset="50%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#065f46" />
        </linearGradient>
        <linearGradient id={`${id}-etop`} x1="11" y1="24" x2="25" y2="31" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6ee7b7" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>
      {/* Shadow */}
      <ellipse cx="24" cy="41.5" rx="16" ry="2.8" fill="#065f46" fillOpacity="0.16" />
      {/* Smooth upward arrow behind coins */}
      <path d="M12 24.5C18 22 26 17 31.5 11.5L28 9l11.5-2.5L38 18l-3-2.5C29 22 20 27.5 12 29v-4.5z" fill={`url(#${id}-arrow)`} />
      {/* Gold coin stack (right/back) */}
      <g>
        <path d="M22 33v4c0 2.2 3.6 4 8 4s8-1.8 8-4v-4H22z" fill={`url(#${id}-gside)`} />
        <ellipse cx="30" cy="33" rx="8" ry="3.5" fill={`url(#${id}-gtop)`} />
        <path d="M22 28.5v4c0 2.2 3.6 4 8 4s8-1.8 8-4v-4H22z" fill={`url(#${id}-gside)`} />
        <ellipse cx="30" cy="28.5" rx="8" ry="3.5" fill={`url(#${id}-gtop)`} />
        <path d="M22 24v4c0 2.2 3.6 4 8 4s8-1.8 8-4v-4H22z" fill={`url(#${id}-gside)`} />
        <ellipse cx="30" cy="24" rx="8" ry="3.5" fill={`url(#${id}-gtop)`} />
        <ellipse cx="30" cy="24" rx="5.5" ry="2.1" stroke="#b45309" strokeOpacity="0.35" strokeWidth="0.8" />
      </g>
      {/* Emerald coin stack (left/front) */}
      <g>
        <path d="M10 35v3.8c0 2 3.6 3.7 8 3.7s8-1.7 8-3.7V35H10z" fill={`url(#${id}-eside)`} />
        <ellipse cx="18" cy="35" rx="8" ry="3.3" fill={`url(#${id}-etop)`} />
        <path d="M10 30.8v3.8c0 2 3.6 3.7 8 3.7s8-1.7 8-3.7v-3.8H10z" fill={`url(#${id}-eside)`} />
        <ellipse cx="18" cy="30.8" rx="8" ry="3.3" fill={`url(#${id}-etop)`} />
        <ellipse cx="18" cy="30.8" rx="5.5" ry="2" stroke="#064e3b" strokeOpacity="0.35" strokeWidth="0.8" />
      </g>
      {/* Specular sparkle */}
      <circle cx="38.2" cy="8.2" r="1.4" fill="#ffffff" fillOpacity="0.7" />
    </svg>
  )
}

/**
 * Coral-red curved paper receipt with overlapping coin — Dashboard "Spent This Month"
 */
export function SpentReceiptIcon({ className = 'w-10 h-10' }) {
  const id = useSvgId()
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-paper`} x1="9" y1="7" x2="31" y2="39" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fda4af" />
          <stop offset="50%" stopColor="#fb7185" />
          <stop offset="100%" stopColor="#e11d48" />
        </linearGradient>
        <linearGradient id={`${id}-coin`} x1="25" y1="22" x2="40" y2="37" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffe4e6" />
          <stop offset="55%" stopColor="#fda4af" />
          <stop offset="100%" stopColor="#f43f5e" />
        </linearGradient>
      </defs>
      {/* Shadow */}
      <ellipse cx="23.5" cy="41.5" rx="14" ry="2.6" fill="#9f1239" fillOpacity="0.18" />
      {/* Tilted coral receipt */}
      <g transform="rotate(-10 21 23)">
        <path
          d="M11 8.5a2.5 2.5 0 0 1 2.5-2.5h15A2.5 2.5 0 0 1 31 8.5v29l-3.3-2.3-3.4 2.3-3.3-2.3-3.3 2.3-3.4-2.3L11 37.5v-29z"
          fill={`url(#${id}-paper)`}
        />
        {/* Paper highlight edge */}
        <path d="M13 8.5h15" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="1.4" strokeLinecap="round" />
        {/* Receipt line bars */}
        <rect x="15" y="13.5" width="12" height="2.4" rx="1.2" fill="#fff1f2" fillOpacity="0.92" />
        <rect x="15" y="19" width="9" height="2.2" rx="1.1" fill="#fff1f2" fillOpacity="0.78" />
        <rect x="15" y="24.5" width="11" height="2.2" rx="1.1" fill="#fff1f2" fillOpacity="0.72" />
        <rect x="15" y="30" width="6.5" height="2.2" rx="1.1" fill="#fff1f2" fillOpacity="0.65" />
      </g>
      {/* Overlapping coral coin */}
      <circle cx="33.5" cy="30" r="8" fill="#be123c" fillOpacity="0.28" />
      <circle cx="32.5" cy="29" r="7.8" fill={`url(#${id}-coin)`} stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1" />
      <circle cx="32.5" cy="29" r="5.2" stroke="#be123c" strokeOpacity="0.3" strokeWidth="1" />
      <path d="M29.8 29h5.4" stroke="#9f1239" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

/**
 * Warm amber tilted tag paired with glossy gold padlock — Dashboard "Total Liabilities"
 */
export function LiabilityLockIcon({ className = 'w-10 h-10' }) {
  const id = useSvgId()
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-tag`} x1="8" y1="8" x2="27" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="55%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <linearGradient id={`${id}-lock`} x1="21" y1="22" x2="39" y2="39" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="45%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id={`${id}-shackle`} x1="24" y1="12" x2="36" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e2e8f0" />
          <stop offset="60%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
      </defs>
      {/* Shadow */}
      <ellipse cx="24" cy="41.5" rx="14.5" ry="2.6" fill="#78350f" fillOpacity="0.16" />
      {/* Tilted amber tag behind */}
      <g transform="rotate(-18 19 23)">
        <path
          d="M11 11.5a3 3 0 0 1 3-3h9.5a3 3 0 0 1 2.1.9l4.2 4.2a3 3 0 0 1 .9 2.1V35a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3V11.5z"
          fill={`url(#${id}-tag)`}
        />
        <circle cx="20.5" cy="14" r="2.3" fill="#fffbeb" />
        <rect x="14.5" y="21" width="11" height="2.2" rx="1.1" fill="#fffbeb" fillOpacity="0.72" />
        <rect x="14.5" y="26" width="8" height="2.2" rx="1.1" fill="#fffbeb" fillOpacity="0.62" />
      </g>
      {/* Padlock shackle */}
      <path
        d="M25.5 23v-4.2a5.2 5.2 0 0 1 10.4 0V23"
        stroke={`url(#${id}-shackle)`}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      {/* Padlock body */}
      <rect x="21.5" y="22.5" width="18.5" height="15.5" rx="4.2" fill={`url(#${id}-lock)`} stroke="#fef3c7" strokeOpacity="0.65" strokeWidth="1" />
      {/* Keyhole */}
      <circle cx="30.8" cy="29" r="2.3" fill="#78350f" />
      <path d="M30.8 30.2v3.6" stroke="#78350f" strokeWidth="2.1" strokeLinecap="round" />
      {/* Specular highlight */}
      <path d="M25 25h7" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

/**
 * Glossy coral/rose 3D cylindrical trash bin with tilted lid & papers — ConfirmDialog danger mode
 */
export function TrashBin3DIcon({ className = 'w-9 h-9' }) {
  const id = useSvgId()
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-can`} x1="12" y1="18" x2="36" y2="41" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fda4af" />
          <stop offset="45%" stopColor="#fb7185" />
          <stop offset="100%" stopColor="#be123c" />
        </linearGradient>
        <linearGradient id={`${id}-lid`} x1="10" y1="9" x2="36" y2="17" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fecdd3" />
          <stop offset="55%" stopColor="#f43f5e" />
          <stop offset="100%" stopColor="#be123c" />
        </linearGradient>
        <linearGradient id={`${id}-glass`} x1="15" y1="18" x2="22" y2="39" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.06" />
        </linearGradient>
      </defs>
      {/* Shadow */}
      <ellipse cx="24" cy="42" rx="12.5" ry="2.6" fill="#881337" fillOpacity="0.22" />
      {/* Paper sheets peeking out */}
      <rect x="17" y="10" width="9" height="11" rx="1.2" transform="rotate(-14 17 10)" fill="#ffffff" stroke="#ffe4e6" strokeWidth="0.8" />
      <rect x="23" y="11" width="9" height="11" rx="1.2" transform="rotate(10 23 11)" fill="#fff1f2" stroke="#fecdd3" strokeWidth="0.8" />
      {/* Can interior rim */}
      <ellipse cx="24" cy="18.2" rx="11.5" ry="3.1" fill="#9f1239" />
      {/* Can body */}
      <path d="M12.6 18.2L15.4 38a4.2 4.2 0 0 0 4.2 3.6h8.8a4.2 4.2 0 0 0 4.2-3.6l2.8-19.8C32.2 20.1 28.4 21 24 21s-8.2-.9-11.4-2.8z" fill={`url(#${id}-can)`} />
      {/* Vertical translucent ribs */}
      <path d="M19 22.8l.9 15.2M24 23v15.4M29 22.8l-.9 15.2" stroke="#ffe4e6" strokeOpacity="0.6" strokeWidth="1.9" strokeLinecap="round" />
      {/* Glossy highlight strip */}
      <path d="M14.8 20.6l2.1 17.5" stroke={`url(#${id}-glass)`} strokeWidth="2.8" strokeLinecap="round" />
      {/* Slightly tilted open lid */}
      <g transform="rotate(-19 16 14)">
        <rect x="10.5" y="12.2" width="26.5" height="4.4" rx="2.2" fill={`url(#${id}-lid)`} />
        <path d="M19.8 12.2a3.9 3.9 0 0 1 7.8 0" stroke="#e11d48" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M13 13.8h14" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.1" strokeLinecap="round" />
      </g>
    </svg>
  )
}

/**
 * Soft amber 3D warning badge — ConfirmDialog non-danger / warning mode
 */
export function WarningBadge3DIcon({ className = 'w-9 h-9' }) {
  const id = useSvgId()
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-tri`} x1="12" y1="8" x2="36" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="55%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="41.5" rx="14" ry="2.5" fill="#92400e" fillOpacity="0.18" />
      <path
        d="M20.4 9.5a4.2 4.2 0 0 1 7.2 0l14.6 25.4a4.2 4.2 0 0 1-3.6 6.3H9.4a4.2 4.2 0 0 1-3.6-6.3L20.4 9.5z"
        fill={`url(#${id}-tri)`}
      />
      <path d="M22 12.8L10.6 32.8" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="2" strokeLinecap="round" />
      <rect x="22" y="18.5" width="4" height="11.5" rx="2" fill="#fffbeb" />
      <circle cx="24" cy="34.2" r="2.3" fill="#fffbeb" />
    </svg>
  )
}

/**
 * Glowing 3D lightbulb — Budgets "Budget Insight" card
 */
export function Lightbulb3DIcon({ className = 'w-7 h-7' }) {
  const id = useSvgId()
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-glow`} cx="45%" cy="35%" r="55%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="55%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#f59e0b" />
        </radialGradient>
        <linearGradient id={`${id}-base`} x1="18" y1="33" x2="30" y2="41" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#cbd5e1" />
          <stop offset="50%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
      </defs>
      {/* Ambient aura */}
      <circle cx="24" cy="20" r="17" fill="#fde047" fillOpacity="0.18" />
      {/* Glass bulb */}
      <path
        d="M24 6C16.8 6 11 11.7 11 18.8c0 4.8 2.6 8.3 5 10.6 1 1 1.6 2.3 1.7 3.7l.1 1.1h12.4l.1-1.1c.1-1.4.7-2.7 1.7-3.7 2.4-2.3 5-5.8 5-10.6C37 11.7 31.2 6 24 6z"
        fill={`url(#${id}-glow)`}
      />
      {/* Specular gloss */}
      <path d="M17.5 13.5c-2 2.4-2.5 5.4-1.8 8.2" stroke="#ffffff" strokeOpacity="0.78" strokeWidth="2.4" strokeLinecap="round" />
      {/* Filament */}
      <path d="M21 31v-7.5l3 2.5 3-2.5V31" stroke="#b45309" strokeOpacity="0.65" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      {/* Screw base */}
      <rect x="17.5" y="33.5" width="13" height="3.2" rx="1.6" fill={`url(#${id}-base)`} />
      <rect x="18.5" y="37" width="11" height="3" rx="1.5" fill={`url(#${id}-base)`} />
      <path d="M20.5 40h7l-1.5 2.4a2.2 2.2 0 0 1-4 0L20.5 40z" fill="#475569" />
    </svg>
  )
}

/**
 * Glossy 3D emerald & amber download tray + arrow — Landing "Clean Statements & Exports"
 */
export function Download3DIcon({ className = 'w-11 h-11' }) {
  const id = useSvgId()
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-tray`} x1="8" y1="27" x2="40" y2="41" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="55%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <linearGradient id={`${id}-arrow`} x1="18" y1="6" x2="31" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="55%" stopColor="#059669" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <radialGradient id={`${id}-gloss`} cx="35%" cy="25%" r="65%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Ground shadow */}
      <ellipse cx="24" cy="43" rx="15" ry="2.6" fill="#064e3b" fillOpacity="0.16" />
      {/* 3D Amber-gold tray */}
      <path
        d="M8 28.5a3.5 3.5 0 0 1 3.5-3.5h25a3.5 3.5 0 0 1 3.5 3.5v7.5a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5v-7.5z"
        fill={`url(#${id}-tray)`}
      />
      <rect x="11" y="27.5" width="26" height="5.5" rx="2.5" fill="#78350f" fillOpacity="0.22" />
      <path d="M13 38.5h22" stroke="#fef3c7" strokeOpacity="0.65" strokeWidth="1.5" strokeLinecap="round" />
      {/* 3D Emerald downward arrow */}
      <path
        d="M21 7.5a3 3 0 0 1 6 0v12.2h4.2c2.1 0 3.2 2.4 1.8 4l-7.2 8.2a2.4 2.4 0 0 1-3.6 0L15 23.7c-1.4-1.6-.3-4 1.8-4H21V7.5z"
        fill={`url(#${id}-arrow)`}
      />
      <path
        d="M21 7.5a3 3 0 0 1 6 0v12.2h4.2c2.1 0 3.2 2.4 1.8 4l-7.2 8.2a2.4 2.4 0 0 1-3.6 0L15 23.7c-1.4-1.6-.3-4 1.8-4H21V7.5z"
        fill={`url(#${id}-gloss)`}
      />
      <path d="M23.2 10v10" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function BillsIcon() {
  const id = useSvgId()
  return (
    <>
      <defs>
        <linearGradient id={`${id}-bg`} x1="10" y1="7" x2="36" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a7f3d0" />
          <stop offset="55%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id={`${id}-bolt`} x1="20" y1="14" x2="32" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="42" rx="13" ry="2.4" fill="#065f46" fillOpacity="0.14" />
      <path d="M12 10a3 3 0 0 1 3-3h17a3 3 0 0 1 3 3v27.5l-3.8-2.4-3.7 2.4-3.5-2.4-3.5 2.4-3.7-2.4L12 37.5V10z" fill={`url(#${id}-bg)`} />
      <rect x="16" y="13" width="14" height="2.4" rx="1.2" fill="#ecfdf5" fillOpacity="0.9" />
      <rect x="16" y="18" width="9" height="2.2" rx="1.1" fill="#ecfdf5" fillOpacity="0.72" />
      <rect x="16" y="29" width="11" height="2.2" rx="1.1" fill="#ecfdf5" fillOpacity="0.65" />
      <path d="M30 14.5l-7.5 10h5l-2.2 8.5L34 21.8h-5.2L30 14.5z" fill={`url(#${id}-bolt)`} stroke="#ffffff" strokeOpacity="0.6" strokeWidth="0.8" strokeLinejoin="round" />
    </>
  )
}

function EducationIcon() {
  const id = useSvgId()
  return (
    <>
      <defs>
        <linearGradient id={`${id}-cap`} x1="8" y1="10" x2="40" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="55%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id={`${id}-book`} x1="12" y1="26" x2="38" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6ee7b7" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="42" rx="14.5" ry="2.4" fill="#0f172a" fillOpacity="0.14" />
      {/* Textbook underneath */}
      <rect x="10" y="29" width="28" height="10" rx="3" fill={`url(#${id}-book)`} />
      <rect x="13" y="34" width="22" height="3.2" rx="1.2" fill="#ecfdf5" fillOpacity="0.88" />
      <rect x="10" y="29" width="5" height="10" rx="2" fill="#047857" />
      {/* Mortarboard base */}
      <path d="M14 20.5v5.2c0 2.1 4.5 3.8 10 3.8s10-1.7 10-3.8v-5.2H14z" fill="#1e293b" />
      {/* Top diamond */}
      <path d="M24 9L5.5 17.5 24 26l18.5-8.5L24 9z" fill={`url(#${id}-cap)`} stroke="#475569" strokeOpacity="0.5" strokeWidth="0.8" />
      <path d="M24 11.2L10.5 17.5" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="1.4" strokeLinecap="round" />
      {/* Gold tassel */}
      <path d="M24 17.5l13 3.2v6" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="37" cy="27.5" r="2.2" fill="#fbbf24" />
    </>
  )
}

function HousingIcon() {
  const id = useSvgId()
  return (
    <>
      <defs>
        <linearGradient id={`${id}-roof`} x1="8" y1="8" x2="40" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#065f46" />
        </linearGradient>
        <linearGradient id={`${id}-wall`} x1="12" y1="20" x2="36" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ecfdf5" />
          <stop offset="100%" stopColor="#a7f3d0" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="41.8" rx="14.5" ry="2.4" fill="#064e3b" fillOpacity="0.15" />
      <rect x="11.5" y="21" width="25" height="19" rx="3.5" fill={`url(#${id}-wall)`} />
      <path d="M7 22.5L24 8.5l17 14a1.8 1.8 0 0 1-1.2 3.2H8.2A1.8 1.8 0 0 1 7 22.5z" fill={`url(#${id}-roof)`} />
      <rect x="20" y="28.5" width="8" height="11.5" rx="2.5" fill="#f59e0b" />
      <circle cx="25.6" cy="34.5" r="1" fill="#fef3c7" />
      <rect x="14.5" y="28.5" width="3.8" height="4.2" rx="1" fill="#059669" fillOpacity="0.55" />
      <rect x="29.7" y="28.5" width="3.8" height="4.2" rx="1" fill="#059669" fillOpacity="0.55" />
    </>
  )
}

function FoodIcon() {
  const id = useSvgId()
  return (
    <>
      <defs>
        <linearGradient id={`${id}-bowl`} x1="8" y1="22" x2="40" y2="39" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fdba74" />
          <stop offset="55%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#c2410c" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="41.5" rx="13" ry="2.4" fill="#9a3412" fillOpacity="0.15" />
      {/* Steam wisps */}
      <path d="M18 11c-1.5 2 1.5 3.8 0 6M24 9c-1.5 2 1.5 3.8 0 6M30 11c-1.5 2 1.5 3.8 0 6" stroke="#fb923c" strokeWidth="1.9" strokeLinecap="round" opacity="0.7" />
      {/* Chopsticks */}
      <path d="M27 21l11-8.5M30 22l10-6" stroke="#92400e" strokeWidth="2.1" strokeLinecap="round" />
      {/* Bowl fill */}
      <ellipse cx="24" cy="23.5" rx="15" ry="4.8" fill="#fef3c7" />
      {/* Outer bowl */}
      <path d="M9 23.5c0 8.5 6 15.2 15 15.2s15-6.7 15-15.2H9z" fill={`url(#${id}-bowl)`} />
      <rect x="17" y="38" width="14" height="3" rx="1.5" fill="#9a3412" />
      <path d="M13 27.5c2 3.5 5 5.2 8.5 5.8" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="1.8" strokeLinecap="round" />
    </>
  )
}

function GroceriesIcon() {
  const id = useSvgId()
  return (
    <>
      <defs>
        <linearGradient id={`${id}-basket`} x1="9" y1="21" x2="39" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="55%" stopColor="#16a34a" />
          <stop offset="100%" stopColor="#166534" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="42" rx="14" ry="2.4" fill="#14532d" fillOpacity="0.14" />
      {/* Leafy produce + carrot/apple peeking */}
      <circle cx="18" cy="18.5" r="5" fill="#fb7185" />
      <path d="M27 12c3.5 0 6 3 6 6.8H21c0-3.8 2.5-6.8 6-6.8z" fill="#22c55e" />
      <path d="M25 14l2.5 4M30 14.5l-1 4" stroke="#86efac" strokeWidth="1.2" strokeLinecap="round" />
      {/* Handle */}
      <path d="M16 21l4.5-8.5M32 21l-4.5-8.5" stroke="#15803d" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
      {/* Basket */}
      <path d="M8.5 21h31l-3.2 15.5a3.5 3.5 0 0 1-3.4 2.8H15.1a3.5 3.5 0 0 1-3.4-2.8L8.5 21z" fill={`url(#${id}-basket)`} />
      <rect x="7" y="19" width="34" height="4.2" rx="2.1" fill="#15803d" />
      <path d="M18 27v8M24 27v8M30 27v8" stroke="#dcfce7" strokeOpacity="0.7" strokeWidth="2" strokeLinecap="round" />
    </>
  )
}

function TransportIcon() {
  const id = useSvgId()
  return (
    <>
      <defs>
        <linearGradient id={`${id}-car`} x1="8" y1="15" x2="40" y2="35" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="55%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#0369a1" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="40.5" rx="16.5" ry="2.5" fill="#0c4a6e" fillOpacity="0.16" />
      {/* Roof cabin */}
      <path d="M13 23l4-8.5A4 4 0 0 1 20.6 12h6.8A4 4 0 0 1 31 14.5l4 8.5H13z" fill={`url(#${id}-car)`} />
      <path d="M16.5 21.5l2.7-5.8a1.5 1.5 0 0 1 1.4-.9h6.8a1.5 1.5 0 0 1 1.4.9l2.7 5.8h-15z" fill="#e0f2fe" />
      {/* Lower body */}
      <rect x="7" y="21.5" width="34" height="12.5" rx="5" fill={`url(#${id}-car)`} />
      {/* Headlights */}
      <rect x="9.5" y="25.5" width="4.8" height="3.2" rx="1.6" fill="#fef08a" />
      <rect x="33.7" y="25.5" width="4.8" height="3.2" rx="1.6" fill="#fef08a" />
      {/* Specular shine */}
      <path d="M14 23.8h20" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.3" strokeLinecap="round" />
      {/* Wheels */}
      <circle cx="15" cy="34.5" r="5" fill="#1e293b" />
      <circle cx="15" cy="34.5" r="2.2" fill="#cbd5e1" />
      <circle cx="33" cy="34.5" r="5" fill="#1e293b" />
      <circle cx="33" cy="34.5" r="2.2" fill="#cbd5e1" />
    </>
  )
}

function ShoppingIcon() {
  const id = useSvgId()
  return (
    <>
      <defs>
        <linearGradient id={`${id}-bag`} x1="10" y1="15" x2="38" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f9a8d4" />
          <stop offset="50%" stopColor="#ec4899" />
          <stop offset="100%" stopColor="#be185d" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="41.8" rx="13" ry="2.4" fill="#831843" fillOpacity="0.16" />
      <path d="M17.5 18.5v-4a6.5 6.5 0 0 1 13 0v4" stroke="#be185d" strokeWidth="3" strokeLinecap="round" />
      <path d="M10.5 17h27l-2 20a4 4 0 0 1-4 3.5H16.5a4 4 0 0 1-4-3.5l-2-20z" fill={`url(#${id}-bag)`} />
      <path d="M14 19.5h20" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" />
      {/* Little gold tag */}
      <circle cx="24" cy="27.5" r="4.2" fill="#fde68a" stroke="#fffbeb" strokeWidth="1" />
      <path d="M24 25.5v4M22 27.5h4" stroke="#b45309" strokeWidth="1.3" strokeLinecap="round" />
    </>
  )
}

function EntertainmentIcon() {
  const id = useSvgId()
  return (
    <>
      <defs>
        <linearGradient id={`${id}-slate`} x1="9" y1="16" x2="39" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a78bfa" />
          <stop offset="55%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#4c1d95" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="41.8" rx="14" ry="2.4" fill="#4c1d95" fillOpacity="0.16" />
      <rect x="9" y="19" width="30" height="20" rx="3.5" fill={`url(#${id}-slate)`} />
      {/* Tilted clapper bar */}
      <g transform="rotate(-11 10 17)">
        <rect x="8.5" y="12.5" width="30" height="6.2" rx="2" fill="#1e293b" />
        <path d="M14 12.5l3 6.2M22 12.5l3 6.2M30 12.5l3 6.2" stroke="#ede9fe" strokeWidth="2.4" />
      </g>
      {/* Play triangle */}
      <path d="M21 24.5l9 4.7-9 4.7v-9.4z" fill="#f5f3ff" />
    </>
  )
}

function HealthIcon() {
  const id = useSvgId()
  return (
    <>
      <defs>
        <linearGradient id={`${id}-kit`} x1="9" y1="14" x2="39" y2="39" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#d1fae5" />
        </linearGradient>
        <linearGradient id={`${id}-cross`} x1="19" y1="21" x2="29" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="100%" stopColor="#e11d48" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="41.5" rx="14" ry="2.4" fill="#065f46" fillOpacity="0.14" />
      <path d="M17.5 16v-2.2a3.3 3.3 0 0 1 3.3-3.3h6.4a3.3 3.3 0 0 1 3.3 3.3V16" stroke="#10b981" strokeWidth="3" strokeLinecap="round" />
      <rect x="8.5" y="15.5" width="31" height="23" rx="5" fill={`url(#${id}-kit)`} stroke="#6ee7b7" strokeWidth="1.2" />
      <path d="M24 20.5a1.5 1.5 0 0 1 1.5 1.5v3.5H29a1.5 1.5 0 0 1 0 3h-3.5V32a1.5 1.5 0 0 1-3 0v-3.5H19a1.5 1.5 0 0 1 0-3h3.5V22a1.5 1.5 0 0 1 1.5-1.5z" fill={`url(#${id}-cross)`} />
    </>
  )
}

function SavingsIcon() {
  const id = useSvgId()
  return (
    <>
      <defs>
        <linearGradient id={`${id}-jar`} x1="12" y1="16" x2="36" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6ee7b7" />
          <stop offset="55%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="42" rx="13" ry="2.4" fill="#065f46" fillOpacity="0.16" />
      <circle cx="24" cy="11.5" r="5" fill="#fbbf24" stroke="#fef08a" strokeWidth="1" />
      <rect x="16" y="14.5" width="16" height="4" rx="2" fill="#047857" />
      <rect x="11.5" y="18" width="25" height="21.5" rx="7.5" fill={`url(#${id}-jar)`} />
      <circle cx="24" cy="29" r="5.5" fill="#fef3c7" fillOpacity="0.88" />
      <path d="M24 26v6M22 27.8c0-.8.9-1.2 2-1.2s2 .4 2 1.2-.9 1.1-2 1.2-2 .5-2 1.2.9 1.2 2 1.2 2-.4 2-1.2" stroke="#b45309" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M15.5 22.5v8" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="2.2" strokeLinecap="round" />
    </>
  )
}

function BanknoteIcon() {
  const id = useSvgId()
  return (
    <>
      <defs>
        <linearGradient id={`${id}-note`} x1="8" y1="14" x2="40" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6ee7b7" />
          <stop offset="55%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="40" rx="15" ry="2.4" fill="#064e3b" fillOpacity="0.14" />
      <rect x="9" y="13" width="30" height="20" rx="4" transform="rotate(-8 24 23)" fill="#047857" fillOpacity="0.55" />
      <rect x="8.5" y="15.5" width="31" height="20" rx="4" fill={`url(#${id}-note)`} />
      <rect x="11.5" y="18.5" width="25" height="14" rx="2.5" stroke="#ecfdf5" strokeOpacity="0.65" strokeWidth="1" />
      <circle cx="24" cy="25.5" r="4.8" fill="#fef3c7" fillOpacity="0.92" />
      <path d="M24 23v5M21.8 25.5h4.4" stroke="#047857" strokeWidth="1.5" strokeLinecap="round" />
    </>
  )
}

function DefaultTagIcon() {
  const id = useSvgId()
  return (
    <>
      <defs>
        <linearGradient id={`${id}-cube`} x1="10" y1="10" x2="38" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="41.8" rx="13" ry="2.4" fill="#334155" fillOpacity="0.15" />
      <path d="M10.5 22.8L22.8 10.5a3.5 3.5 0 0 1 2.5-1h11.2A3.5 3.5 0 0 1 40 13v11.2a3.5 3.5 0 0 1-1 2.5L26.7 39a3.5 3.5 0 0 1-5 0L10.5 27.8a3.5 3.5 0 0 1 0-5z" fill={`url(#${id}-cube)`} />
      <circle cx="32" cy="17.5" r="2.8" fill="#f8fafc" />
      <path d="M18 24.5l5.5 5.5" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
    </>
  )
}

/**
 * Category-mapped soft 3D illustrated SVG icon
 */
export function CategoryIcon({ name = '', type = 'expense', className = 'w-10 h-10' }) {
  const n = String(name).toLowerCase()
  let inner
  if (n.includes('bill') || n.includes('utilit') || n.includes('electric') || n.includes('wifi') || n.includes('water') || n.includes('internet') || n.includes('phone') || n.includes('gas')) {
    inner = <BillsIcon />
  } else if (n.includes('educat') || n.includes('tuition') || n.includes('school') || n.includes('college') || n.includes('book') || n.includes('course')) {
    inner = <EducationIcon />
  } else if (n.includes('rent') || n.includes('hous') || n.includes('room') || n.includes('flat') || n.includes('home') || n.includes('apartment')) {
    inner = <HousingIcon />
  } else if (n.includes('grocer') || n.includes('market') || n.includes('tarkari') || n.includes('ration')) {
    inner = <GroceriesIcon />
  } else if (n.includes('food') || n.includes('din') || n.includes('restaur') || n.includes('meal') || n.includes('lunch') || n.includes('dinner')) {
    inner = <FoodIcon />
  } else if (n.includes('transport') || n.includes('car') || n.includes('bike') || n.includes('fuel') || n.includes('bus') || n.includes('travel') || n.includes('taxi')) {
    inner = <TransportIcon />
  } else if (n.includes('shop') || n.includes('cloth') || n.includes('fashion') || n.includes('apparel')) {
    inner = <ShoppingIcon />
  } else if (n.includes('entertain') || n.includes('mov') || n.includes('cinema') || n.includes('game') || n.includes('hobby')) {
    inner = <EntertainmentIcon />
  } else if (n.includes('health') || n.includes('medic') || n.includes('doctor') || n.includes('pharmacy') || n.includes('hospital') || n.includes('gym')) {
    inner = <HealthIcon />
  } else if (n.includes('saving') || n.includes('invest') || n.includes('stock') || n.includes('gold') || n.includes('mutual')) {
    inner = <SavingsIcon />
  } else if (n.includes('salary') || n.includes('freelance') || n.includes('business') || n.includes('income') || type === 'income') {
    inner = <BanknoteIcon />
  } else {
    inner = <DefaultTagIcon />
  }

  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      {inner}
    </svg>
  )
}
