import { html } from 'htm/react';

export const PRIZES = [
  {
    id: 'duck',
    name: 'ตุ๊กตาเป็ดน้อย',
    tier: 1,
    bg: 'from-amber-200 to-yellow-300',
  },
  {
    id: 'rabbit',
    name: 'ตุ๊กตากระต่ายหูยาว',
    tier: 1,
    bg: 'from-pink-200 to-rose-300',
  },
  {
    id: 'cat',
    name: 'ตุ๊กตาแมวเหมียว',
    tier: 2,
    bg: 'from-orange-200 to-amber-300',
  },
  {
    id: 'bear',
    name: 'ตุ๊กตาหมีน้ำตาล',
    tier: 2,
    bg: 'from-amber-300 to-orange-300',
  },
  {
    id: 'elephant',
    name: 'ตุ๊กตาช้างน้อยไทย',
    tier: 3,
    bg: 'from-sky-200 to-cyan-300',
  },
  {
    id: 'dragon',
    name: 'ตุ๊กตามังกรทอง',
    tier: 3,
    bg: 'from-emerald-200 to-teal-300',
  },
];

export function pickPrizeForStars(stars, unlockedIds = []) {
  const tierPool = PRIZES.filter((p) => p.tier === stars);
  const pool = tierPool.length > 0 ? tierPool : PRIZES;
  const locked = pool.filter((p) => !unlockedIds.includes(p.id));
  const candidates = locked.length > 0 ? locked : pool;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export function renderPrizeSvg(id, className = 'w-16 h-16') {
  switch (id) {
    case 'bear':
      return html`
        <svg viewBox="0 0 100 100" className=${className}>
          <circle cx="28" cy="28" r="14" fill="#b45309" />
          <circle cx="28" cy="28" r="7" fill="#fcd34d" />
          <circle cx="72" cy="28" r="14" fill="#b45309" />
          <circle cx="72" cy="28" r="7" fill="#fcd34d" />
          <circle cx="50" cy="54" r="32" fill="#d97706" />
          <ellipse cx="50" cy="64" rx="15" ry="12" fill="#fde68a" />
          <circle cx="38" cy="48" r="4.5" fill="#1e1b4b" />
          <circle cx="62" cy="48" r="4.5" fill="#1e1b4b" />
          <circle cx="39.5" cy="46.5" r="1.5" fill="#ffffff" />
          <circle cx="63.5" cy="46.5" r="1.5" fill="#ffffff" />
          <ellipse cx="50" cy="59" rx="5" ry="3.8" fill="#451a03" />
          <path d="M44 66 Q50 72 56 66" stroke="#451a03" stroke-width="2.5" fill="none" stroke-linecap="round" />
          <circle cx="30" cy="58" r="5" fill="#fb7185" opacity="0.5" />
          <circle cx="70" cy="58" r="5" fill="#fb7185" opacity="0.5" />
          <path d="M36 82 L50 88 L64 82 L58 92 L42 92 Z" fill="#ef4444" />
        </svg>
      `;

    case 'elephant':
      return html`
        <svg viewBox="0 0 100 100" className=${className}>
          <ellipse cx="20" cy="50" rx="16" ry="22" fill="#38bdf8" />
          <ellipse cx="20" cy="52" rx="9" ry="14" fill="#fbcfe8" />
          <ellipse cx="80" cy="50" rx="16" ry="22" fill="#38bdf8" />
          <ellipse cx="80" cy="52" rx="9" ry="14" fill="#fbcfe8" />
          <circle cx="50" cy="48" r="28" fill="#0ea5e9" />
          <circle cx="38" cy="43" r="4.2" fill="#0f172a" />
          <circle cx="62" cy="43" r="4.2" fill="#0f172a" />
          <circle cx="39.5" cy="41.5" r="1.4" fill="#fff" />
          <circle cx="63.5" cy="41.5" r="1.4" fill="#fff" />
          <path d="M44 53 Q44 77 60 76 Q66 75 63 69" stroke="#38bdf8" stroke-width="11" stroke-linecap="round" fill="none" />
          <path d="M44 53 Q44 77 60 76 Q66 75 63 69" stroke="#7dd3fc" stroke-width="4" stroke-linecap="round" fill="none" />
          <circle cx="32" cy="54" r="4.5" fill="#f472b6" opacity="0.55" />
          <circle cx="68" cy="54" r="4.5" fill="#f472b6" opacity="0.55" />
          <polygon points="41,22 50,10 59,22" fill="#facc15" stroke="#fff" stroke-width="2" />
        </svg>
      `;

    case 'cat':
      return html`
        <svg viewBox="0 0 100 100" className=${className}>
          <polygon points="22,42 26,16 44,30" fill="#fb923c" />
          <polygon points="27,38 29,22 39,30" fill="#fda4af" />
          <polygon points="78,42 74,16 56,30" fill="#fb923c" />
          <polygon points="73,38 71,22 61,30" fill="#fda4af" />
          <circle cx="50" cy="55" r="30" fill="#fdba74" />
          <ellipse cx="50" cy="63" rx="14" ry="11" fill="#fff7ed" />
          <circle cx="38" cy="50" r="4.5" fill="#1e293b" />
          <circle cx="62" cy="50" r="4.5" fill="#1e293b" />
          <circle cx="39.5" cy="48.5" r="1.5" fill="#fff" />
          <circle cx="63.5" cy="48.5" r="1.5" fill="#fff" />
          <polygon points="46,57 54,57 50,62" fill="#f43f5e" />
          <path d="M44 65 Q50 70 56 65" stroke="#7c2d12" stroke-width="2.2" fill="none" stroke-linecap="round" />
          <line x1="16" y1="54" x2="29" y2="56" stroke="#9a3412" stroke-width="2" stroke-linecap="round" />
          <line x1="16" y1="62" x2="29" y2="61" stroke="#9a3412" stroke-width="2" stroke-linecap="round" />
          <line x1="84" y1="54" x2="71" y2="56" stroke="#9a3412" stroke-width="2" stroke-linecap="round" />
          <line x1="84" y1="62" x2="71" y2="61" stroke="#9a3412" stroke-width="2" stroke-linecap="round" />
          <circle cx="50" cy="84" r="6" fill="#facc15" stroke="#b45309" stroke-width="2" />
        </svg>
      `;

    case 'rabbit':
      return html`
        <svg viewBox="0 0 100 100" className=${className}>
          <ellipse cx="36" cy="26" rx="9" ry="22" transform="rotate(-10 36 26)" fill="#fbcfe8" />
          <ellipse cx="36" cy="27" rx="4.5" ry="14" transform="rotate(-10 36 27)" fill="#f472b6" />
          <ellipse cx="64" cy="26" rx="9" ry="22" transform="rotate(10 64 26)" fill="#fbcfe8" />
          <ellipse cx="64" cy="27" rx="4.5" ry="14" transform="rotate(10 64 27)" fill="#f472b6" />
          <circle cx="50" cy="60" r="28" fill="#fce7f3" />
          <circle cx="39" cy="55" r="4.2" fill="#1e1b4b" />
          <circle cx="61" cy="55" r="4.2" fill="#1e1b4b" />
          <circle cx="40.5" cy="53.5" r="1.4" fill="#fff" />
          <circle cx="62.5" cy="53.5" r="1.4" fill="#fff" />
          <ellipse cx="50" cy="62" rx="4" ry="3" fill="#ec4899" />
          <path d="M44 68 Q50 73 56 68" stroke="#be185d" stroke-width="2.2" fill="none" stroke-linecap="round" />
          <circle cx="31" cy="63" r="5" fill="#fb7185" opacity="0.45" />
          <circle cx="69" cy="63" r="5" fill="#fb7185" opacity="0.45" />
        </svg>
      `;

    case 'duck':
      return html`
        <svg viewBox="0 0 100 100" className=${className}>
          <path d="M45 20 Q50 8 56 19 Q63 12 60 24" stroke="#facc15" stroke-width="5" fill="none" stroke-linecap="round" />
          <circle cx="50" cy="54" r="30" fill="#fde047" />
          <circle cx="37" cy="48" r="4.5" fill="#1e293b" />
          <circle cx="63" cy="48" r="4.5" fill="#1e293b" />
          <circle cx="38.5" cy="46.5" r="1.5" fill="#fff" />
          <circle cx="64.5" cy="46.5" r="1.5" fill="#fff" />
          <ellipse cx="50" cy="60" rx="13" ry="7.5" fill="#f97316" />
          <path d="M42 60 Q50 64 58 60" stroke="#9a3412" stroke-width="2" fill="none" stroke-linecap="round" />
          <circle cx="29" cy="57" r="5" fill="#fb7185" opacity="0.5" />
          <circle cx="71" cy="57" r="5" fill="#fb7185" opacity="0.5" />
        </svg>
      `;

    case 'dragon':
    default:
      return html`
        <svg viewBox="0 0 100 100" className=${className}>
          <polygon points="28,28 20,12 40,22" fill="#facc15" />
          <polygon points="72,28 80,12 60,22" fill="#facc15" />
          <circle cx="50" cy="54" r="30" fill="#10b981" />
          <ellipse cx="50" cy="65" rx="18" ry="14" fill="#fef08a" />
          <circle cx="38" cy="47" r="4.8" fill="#1e293b" />
          <circle cx="62" cy="47" r="4.8" fill="#1e293b" />
          <circle cx="39.5" cy="45.5" r="1.6" fill="#fff" />
          <circle cx="63.5" cy="45.5" r="1.6" fill="#fff" />
          <circle cx="44" cy="59" r="2.2" fill="#065f46" />
          <circle cx="56" cy="59" r="2.2" fill="#065f46" />
          <path d="M41 67 Q50 75 59 67" stroke="#065f46" stroke-width="2.5" fill="none" stroke-linecap="round" />
          <circle cx="30" cy="56" r="4.5" fill="#fb7185" opacity="0.5" />
          <circle cx="70" cy="56" r="4.5" fill="#fb7185" opacity="0.5" />
        </svg>
      `;
  }
}
