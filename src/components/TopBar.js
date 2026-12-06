import { html } from 'htm/react';

export function TopBar({ showBack = false, onBack, isMuted, onToggleSound, centerContent }) {
  return html`
    <header className="relative z-20 flex items-center justify-between px-3 pt-3 pb-2 gap-2 shrink-0">
      <!-- Left: Home/Back button or spacer -->
      <div className="w-12 flex justify-start">
        ${showBack
          ? html`
              <button
                type="button"
                onClick=${onBack}
                aria-label="กลับหน้าหลัก"
                className="btn-chunky w-12 h-12 rounded-2xl bg-amber-400 border-b-4 border-amber-600 shadow-lg flex items-center justify-center text-purple-950 active:border-b-0"
              >
                <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>
            `
          : html`<div className="w-12 h-12" />`}
      </div>

      <!-- Center HUD -->
      <div className="flex-1 flex items-center justify-center min-w-0">
        ${centerContent}
      </div>

      <!-- Right: Sound toggle button -->
      <div className="w-12 flex justify-end">
        <button
          type="button"
          onClick=${onToggleSound}
          aria-label=${isMuted ? 'เปิดเสียง' : 'ปิดเสียง'}
          className=${`btn-chunky w-12 h-12 rounded-2xl border-b-4 shadow-lg flex items-center justify-center ${
            isMuted
              ? 'bg-slate-200 border-slate-400 text-slate-600'
              : 'bg-emerald-400 border-emerald-600 text-emerald-950'
          }`}
        >
          ${isMuted
            ? html`
                <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" opacity="0.25" />
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <line x1="22" y1="9" x2="16" y2="15" />
                  <line x1="16" y1="9" x2="22" y2="15" />
                </svg>
              `
            : html`
                <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" opacity="0.25" />
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </svg>
              `}
        </button>
      </div>
    </header>
  `;
}
