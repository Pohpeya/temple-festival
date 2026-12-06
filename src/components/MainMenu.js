import { html } from 'htm/react';
import { PRIZES, renderPrizeSvg } from '../data/prizes.js';

function RingTossIcon() {
  return html`
    <svg viewBox="0 0 110 110" className="w-24 h-24 shrink-0 drop-shadow-md">
      <!-- Soda bottles -->
      <rect x="25" y="42" width="22" height="50" rx="8" fill="#22c55e" stroke="#fff" strokeWidth="2.5" />
      <rect x="31" y="25" width="10" height="20" rx="4" fill="#4ade80" stroke="#fff" strokeWidth="2" />
      <rect x="29" y="22" width="14" height="6" rx="2" fill="#facc15" />

      <rect x="62" y="46" width="22" height="46" rx="8" fill="#f97316" stroke="#fff" strokeWidth="2.5" />
      <rect x="68" y="29" width="10" height="20" rx="4" fill="#fb923c" stroke="#fff" strokeWidth="2" />
      <rect x="66" y="26" width="14" height="6" rx="2" fill="#fde047" />

      <!-- Flying Ring -->
      <ellipse cx="52" cy="34" rx="26" ry="10" fill="none" stroke="#facc15" strokeWidth="8" transform="rotate(-14 52 34)" />
      <ellipse cx="52" cy="34" rx="26" ry="10" fill="none" stroke="#fff" strokeWidth="2" opacity="0.65" transform="rotate(-14 52 34)" />

      <!-- Sparkle -->
      <path d="M84 16 L87 23 L94 26 L87 29 L84 36 L81 29 L74 26 L81 23 Z" fill="#fef08a" />
    </svg>
  `;
}

function BalloonDartsIcon() {
  return html`
    <svg viewBox="0 0 110 110" className="w-24 h-24 shrink-0 drop-shadow-md">
      <!-- Balloons -->
      <ellipse cx="36" cy="44" rx="20" ry="24" fill="#fb7185" stroke="#fff" strokeWidth="2.5" />
      <ellipse cx="29" cy="35" rx="5" ry="9" fill="#fff" opacity="0.45" transform="rotate(-20 29 35)" />
      <path d="M36 68 Q32 82 38 94" stroke="#fde047" strokeWidth="2.2" fill="none" />

      <ellipse cx="72" cy="38" rx="19" ry="23" fill="#38bdf8" stroke="#fff" strokeWidth="2.5" />
      <ellipse cx="66" cy="29" rx="5" ry="8" fill="#fff" opacity="0.45" transform="rotate(-20 66 29)" />
      <path d="M72 61 Q76 76 70 90" stroke="#fde047" strokeWidth="2.2" fill="none" />

      <ellipse cx="55" cy="62" rx="18" ry="21" fill="#facc15" stroke="#fff" strokeWidth="2.5" />
      <ellipse cx="49" cy="54" rx="4.5" ry="7.5" fill="#fff" opacity="0.5" transform="rotate(-20 49 54)" />

      <!-- Cute Dart -->
      <g transform="translate(60, 56) rotate(-38)">
        <polygon points="0,-4 -12,0 0,4" fill="#e2e8f0" />
        <rect x="0" y="-3.5" width="22" height="7" rx="3" fill="#ef4444" stroke="#fff" strokeWidth="1.5" />
        <polygon points="18,-3 30,-11 26,0 30,11 18,3" fill="#22c55e" stroke="#fff" strokeWidth="1.5" />
      </g>
    </svg>
  `;
}

export function MainMenu({ progress, onSelectGame }) {
  const unlockedSet = new Set(progress.unlockedPrizes || []);

  return html`
    <main className="relative z-10 flex-1 flex flex-col justify-between px-4 pb-4 pt-1 min-h-0">
      <!-- Title Banner -->
      <div className="text-center mt-0.5">
        <div className="inline-block px-5 py-1.5 rounded-3xl bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 border-4 border-yellow-100 shadow-xl animate-float">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-wide text-purple-950 drop-shadow-sm">
            งานวัดหรรษา
          </h1>
        </div>
        <p className="mt-1.5 text-sm font-semibold text-yellow-100 text-stroke-dark">
          เลือกซุ้มเกมสนุกๆ แล้วรับตุ๊กตารางวัลเลย!
        </p>

        <!-- Stars & Tickets Counters -->
        <div className="mt-2.5 flex items-center justify-center gap-3">
          <div className="flex items-center gap-2 bg-purple-950/75 border-2 border-amber-300 rounded-full px-4 py-1.5 shadow-md">
            <span className="text-xl leading-none">⭐</span>
            <div className="text-left leading-tight">
              <div className="text-[11px] text-amber-200 font-semibold">ดาวสะสม</div>
              <div className="text-base font-extrabold text-white">${progress.totalStars} ดวง</div>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-purple-950/75 border-2 border-pink-300 rounded-full px-4 py-1.5 shadow-md">
            <span className="text-xl leading-none">🎟️</span>
            <div className="text-left leading-tight">
              <div className="text-[11px] text-pink-200 font-semibold">ตั๋วรางวัล</div>
              <div className="text-base font-extrabold text-white">${progress.totalTickets} ใบ</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Two Large Game Selection Cards -->
      <div className="flex flex-col gap-3 my-auto py-2">
        <!-- Card 1: Ring Toss -->
        <button
          type="button"
          onClick=${() => onSelectGame('ring-toss')}
          className="btn-chunky w-full text-left rounded-3xl p-3.5 bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 border-4 border-yellow-100 border-b-[8px] border-b-orange-700 shadow-2xl flex items-center gap-3 relative overflow-hidden"
        >
          <div className="bg-white/30 rounded-2xl p-1.5 backdrop-blur-sm">
            <${RingTossIcon} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="inline-flex items-center gap-1 bg-purple-950/80 text-amber-300 text-xs font-bold px-2.5 py-0.5 rounded-full mb-1">
              <span>⭕ 10 ห่วงแสนสนุก</span>
            </div>
            <h2 className="font-display text-2xl font-extrabold text-purple-950 leading-tight">
              โยนห่วงเข้าขวด
            </h2>
            <p className="text-xs font-bold text-purple-950/85 mt-0.5">
              ปัดนิ้วขึ้นโยนห่วงคล้องคอขวด
            </p>
            ${progress.bestRingToss > 0 &&
            html`
              <div className="mt-1.5 inline-block bg-yellow-100 text-orange-800 text-xs font-extrabold px-2.5 py-0.5 rounded-full">
                🏆 สถิติสูงสุด ${progress.bestRingToss} คะแนน
              </div>
            `}
          </div>
          <div className="w-9 h-9 rounded-full bg-white text-orange-600 flex items-center justify-center shadow font-extrabold text-lg shrink-0">
            ▶
          </div>
        </button>

        <!-- Card 2: Balloon Darts -->
        <button
          type="button"
          onClick=${() => onSelectGame('balloon-darts')}
          className="btn-chunky w-full text-left rounded-3xl p-3.5 bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 border-4 border-white border-b-[8px] border-b-teal-700 shadow-2xl flex items-center gap-3 relative overflow-hidden"
        >
          <div className="bg-white/30 rounded-2xl p-1.5 backdrop-blur-sm">
            <${BalloonDartsIcon} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="inline-flex items-center gap-1 bg-purple-950/80 text-cyan-200 text-xs font-bold px-2.5 py-0.5 rounded-full mb-1">
              <span>🎯 15 ลูกดอกป๊อป!</span>
            </div>
            <h2 className="font-display text-2xl font-extrabold text-slate-900 leading-tight">
              ปาลูกดอกป๊อปลูกโป่ง
            </h2>
            <p className="text-xs font-bold text-slate-900/85 mt-0.5">
              แตะค้างเล็งเป้า แล้วปล่อยปาลูกโป่ง
            </p>
            ${progress.bestBalloonDarts > 0 &&
            html`
              <div className="mt-1.5 inline-block bg-white text-teal-800 text-xs font-extrabold px-2.5 py-0.5 rounded-full">
                🏆 สถิติสูงสุด ${progress.bestBalloonDarts} คะแนน
              </div>
            `}
          </div>
          <div className="w-9 h-9 rounded-full bg-white text-teal-600 flex items-center justify-center shadow font-extrabold text-lg shrink-0">
            ▶
          </div>
        </button>
      </div>

      <!-- My Plushie Prizes Shelf -->
      <section className="rounded-3xl bg-purple-950/80 border-2 border-amber-300/70 px-3 py-2.5 shadow-lg">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-bold text-amber-200">🧸 ตุ๊กตาของหนู</span>
          <span className="text-xs font-bold text-pink-200">
            ${unlockedSet.size}/${PRIZES.length} ตัว
          </span>
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          ${PRIZES.map((prize) => {
            const unlocked = unlockedSet.has(prize.id);
            return html`
              <div
                key=${prize.id}
                title=${unlocked ? prize.name : 'ยังไม่ปลดล็อก'}
                className=${`aspect-square rounded-2xl flex items-center justify-center border-2 ${
                  unlocked
                    ? `bg-gradient-to-b ${prize.bg} border-white shadow`
                    : 'bg-purple-900/70 border-purple-700/70'
                }`}
              >
                ${unlocked
                  ? renderPrizeSvg(prize.id, 'w-10 h-10')
                  : html`<span className="text-purple-400 font-extrabold text-base">?</span>`}
              </div>
            `;
          })}
        </div>
      </section>
    </main>
  `;
}
