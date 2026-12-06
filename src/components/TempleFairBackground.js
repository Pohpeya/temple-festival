import { html } from 'htm/react';

const BUNTING_COLORS = [
  '#ef4444',
  '#facc15',
  '#22c55e',
  '#38bdf8',
  '#ec4899',
  '#f97316',
  '#a855f7',
  '#fde047',
  '#ef4444',
  '#22c55e',
];

const STARS = [
  { x: '8%', y: '10%', size: 6, delay: '0s' },
  { x: '22%', y: '6%', size: 5, delay: '0.6s' },
  { x: '46%', y: '12%', size: 7, delay: '1.1s' },
  { x: '68%', y: '7%', size: 5, delay: '0.3s' },
  { x: '86%', y: '14%', size: 7, delay: '1.5s' },
  { x: '14%', y: '26%', size: 4, delay: '0.9s' },
  { x: '82%', y: '28%', size: 5, delay: '0.4s' },
  { x: '34%', y: '22%', size: 4, delay: '1.7s' },
];

export function TempleFairBackground({ dimmed = false }) {
  const wheelAngles = [0, 45, 90, 135, 180, 225, 270, 315];
  const cabinColors = ['#ef4444', '#facc15', '#38bdf8', '#22c55e', '#ec4899', '#f97316', '#a855f7', '#14b8a6'];

  return html`
    <div className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      <!-- Warm twilight festival sky -->
      <div
        className="absolute inset-0"
        style=${{
          background:
            'linear-gradient(180deg, #240b4c 0%, #4c1d95 36%, #7e22ce 66%, #ea580c 92%, #f59e0b 100%)',
        }}
      />

      <!-- Twinkling stars -->
      ${STARS.map(
        (star, i) => html`
          <div
            key=${i}
            className="absolute rounded-full bg-yellow-200 animate-twinkle"
            style=${{
              left: star.x,
              top: star.y,
              width: `${star.size}px`,
              height: `${star.size}px`,
              animationDelay: star.delay,
              boxShadow: '0 0 8px 2px rgba(254, 240, 138, 0.75)',
            }}
          />
        `
      )}

      <!-- Soft festival glow behind Ferris wheel -->
      <div
        className="absolute left-1/2 top-[34%] -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full opacity-45"
        style=${{
          background: 'radial-gradient(circle, rgba(253, 224, 71, 0.55) 0%, rgba(253, 224, 71, 0) 70%)',
        }}
      />

      <!-- Rotating Ferris Wheel -->
      <div className="absolute right-[-44px] top-[15%] w-[260px] h-[260px] opacity-85">
        <svg viewBox="0 0 260 260" className="w-full h-full overflow-visible">
          <!-- Support Stand -->
          <path d="M84 252 L130 130 L176 252" stroke="#fcd34d" strokeWidth="7" strokeLinecap="round" fill="none" opacity="0.7" />
          <line x1="94" y1="226" x2="166" y2="226" stroke="#fcd34d" strokeWidth="5" strokeLinecap="round" opacity="0.65" />

          <!-- Spinning Wheel -->
          <g className="origin-[130px_130px] animate-spin-slow">
            <circle cx="130" cy="130" r="88" stroke="#fde047" strokeWidth="4.5" fill="none" />
            <circle cx="130" cy="130" r="62" stroke="#fbcfe8" strokeWidth="2.5" fill="none" opacity="0.85" />
            ${wheelAngles.map((deg, idx) => {
              const rad = (deg * Math.PI) / 180;
              const x = 130 + Math.cos(rad) * 88;
              const y = 130 + Math.sin(rad) * 88;
              return html`
                <g key=${idx}>
                  <line x1="130" y1="130" x2=${x} y2=${y} stroke="#fef08a" strokeWidth="2.5" opacity="0.8" />
                  <circle cx=${x} cy=${y} r="4.5" fill="#fff" />
                  <g transform=${`translate(${x}, ${y})`}>
                    <rect
                      x="-9"
                      y="-7"
                      width="18"
                      height="15"
                      rx="4"
                      fill=${cabinColors[idx]}
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                  </g>
                </g>
              `;
            })}
          </g>

          <!-- Hub -->
          <circle cx="130" cy="130" r="13" fill="#facc15" stroke="#fff" strokeWidth="3" />
        </svg>
      </div>

      <!-- Temple Silhouette & Festival Tents at Bottom -->
      <svg
        viewBox="0 0 440 120"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 w-full h-24 opacity-80"
      >
        <path
          d="M0 120 L0 72 L38 50 L76 72 L76 80 L118 80 L145 36 L172 80 L218 80 L248 56 L278 80 L325 80 L360 44 L395 80 L440 62 L440 120 Z"
          fill="#2e1065"
        />
        <path
          d="M138 36 L145 14 L152 36 Z"
          fill="#facc15"
          opacity="0.85"
        />
        <rect x="0" y="96" width="440" height="24" fill="#1e0b36" />
      </svg>

      <!-- Colorful Bunting Flags Across Top -->
      <svg viewBox="0 0 440 68" preserveAspectRatio="none" className="absolute top-0 left-0 w-full h-16">
        <path d="M-8 10 Q220 44 448 10" stroke="#fef08a" strokeWidth="2.5" fill="none" />
        ${BUNTING_COLORS.map((color, i) => {
          const t = (i + 0.5) / BUNTING_COLORS.length;
          const x = t * 440;
          const y = 10 + 4 * t * (1 - t) * 26;
          return html`
            <polygon
              key=${i}
              points=${`${x - 14},${y} ${x + 14},${y} ${x},${y + 24}`}
              fill=${color}
              stroke="#fff8"
              strokeWidth="1"
            />
          `;
        })}
      </svg>

      <!-- Glowing Temple Fair Lanterns (Left & Right) -->
      <div className="absolute left-2 top-8 animate-sway origin-top">
        <svg width="36" height="62" viewBox="0 0 40 68">
          <line x1="20" y1="0" x2="20" y2="14" stroke="#fde047" strokeWidth="2.5" />
          <rect x="12" y="13" width="16" height="5" rx="2" fill="#facc15" />
          <ellipse cx="20" cy="34" rx="14" ry="18" fill="#fb7185" stroke="#fde047" strokeWidth="2.5" />
          <ellipse cx="20" cy="34" rx="7" ry="18" fill="#fda4af" opacity="0.45" />
          <rect x="12" y="50" width="16" height="4" rx="2" fill="#facc15" />
          <line x1="20" y1="54" x2="20" y2="65" stroke="#fde047" strokeWidth="2.5" />
        </svg>
      </div>
      <div className="absolute right-2 top-8 animate-sway origin-top" style=${{ animationDelay: '0.8s' }}>
        <svg width="36" height="62" viewBox="0 0 40 68">
          <line x1="20" y1="0" x2="20" y2="14" stroke="#fde047" strokeWidth="2.5" />
          <rect x="12" y="13" width="16" height="5" rx="2" fill="#facc15" />
          <ellipse cx="20" cy="34" rx="14" ry="18" fill="#f59e0b" stroke="#fef08a" strokeWidth="2.5" />
          <ellipse cx="20" cy="34" rx="7" ry="18" fill="#fde047" opacity="0.5" />
          <rect x="12" y="50" width="16" height="4" rx="2" fill="#facc15" />
          <line x1="20" y1="54" x2="20" y2="65" stroke="#fde047" strokeWidth="2.5" />
        </svg>
      </div>

      ${dimmed &&
      html`<div className="absolute inset-0 bg-purple-950/35 backdrop-blur-[1px]" />`}
    </div>
  `;
}
