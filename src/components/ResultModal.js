import { html } from 'htm/react';
import { renderPrizeSvg } from '../data/prizes.js';

function StarIcon({ filled, delay }) {
  return html`
    <svg
      viewBox="0 0 48 48"
      className=${`w-12 h-12 ${filled ? 'drop-shadow-md animate-pop-in' : 'opacity-30'}`}
      style=${{ animationDelay: delay }}
    >
      <path
        d="M24 4 L29.9 16.2 L43.4 18.1 L33.6 27.6 L36 41 L24 34.6 L12 41 L14.4 27.6 L4.6 18.1 L18.1 16.2 Z"
        fill=${filled ? '#facc15' : '#94a3b8'}
        stroke=${filled ? '#ffffff' : '#cbd5e1'}
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </svg>
  `;
}

export function ResultModal({
  score,
  stars,
  ticketsEarned,
  prize,
  isNewBest,
  isNewPrize,
  onPlayAgain,
  onGoHome,
}) {
  const headline =
    stars >= 3
      ? 'สุดยอดไปเลย!'
      : stars === 2
      ? 'เก่งมากเลย!'
      : 'เยี่ยมมาก ลองเล่นอีกนะ!';

  return html`
    <div className="absolute inset-0 z-40 flex items-center justify-center p-4 bg-purple-950/75 backdrop-blur-sm">
      <div className="w-full max-w-[360px] rounded-[2rem] bg-gradient-to-b from-amber-50 to-orange-100 border-4 border-amber-400 shadow-2xl p-5 text-center animate-pop-in relative">
        ${isNewBest &&
        html`
          <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-rose-500 to-pink-500 text-white text-xs font-extrabold px-4 py-1 rounded-full border-2 border-white shadow-md whitespace-nowrap">
            🎉 ทำลายสถิติใหม่!
          </div>
        `}

        <!-- 1-3 Stars -->
        <div className="flex items-center justify-center gap-2 mt-1">
          <${StarIcon} filled=${stars >= 1} delay="0.05s" />
          <div className="-mt-3">
            <${StarIcon} filled=${stars >= 2} delay="0.18s" />
          </div>
          <${StarIcon} filled=${stars >= 3} delay="0.3s" />
        </div>

        <h2 className="font-display text-2xl font-extrabold text-purple-950 mt-2">
          ${headline}
        </h2>

        <!-- Score & Tickets -->
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-white border-2 border-amber-300 py-2 px-3 shadow-sm">
            <div className="text-xs font-bold text-amber-700">คะแนนที่ได้</div>
            <div className="font-display text-2xl font-extrabold text-purple-950">${score}</div>
          </div>
          <div className="rounded-2xl bg-white border-2 border-pink-300 py-2 px-3 shadow-sm">
            <div className="text-xs font-bold text-pink-600">ตั๋วรางวัล</div>
            <div className="font-display text-2xl font-extrabold text-pink-600">+${ticketsEarned} 🎟️</div>
          </div>
        </div>

        <!-- Plushie Prize Reward -->
        ${prize &&
        html`
          <div className="mt-3.5 rounded-3xl bg-white/90 border-2 border-amber-300 p-3 flex items-center gap-3 shadow-inner">
            <div className=${`w-20 h-20 rounded-2xl bg-gradient-to-b ${prize.bg} border-2 border-white shadow flex items-center justify-center shrink-0 animate-wiggle`}>
              ${renderPrizeSvg(prize.id, 'w-16 h-16')}
            </div>
            <div className="text-left flex-1 min-w-0">
              <div className="inline-block bg-emerald-100 text-emerald-800 text-[11px] font-extrabold px-2 py-0.5 rounded-full">
                ${isNewPrize ? '✨ ของรางวัลใหม่!' : '🎁 ของรางวัลรอบนี้'}
              </div>
              <div className="font-display text-lg font-extrabold text-purple-950 mt-0.5 truncate">
                ${prize.name}
              </div>
              <div className="text-xs font-semibold text-amber-700">
                เก็บเข้าตู้รางวัลแล้วนะ!
              </div>
            </div>
          </div>
        `}

        <!-- Big Kid-Friendly Action Buttons -->
        <div className="mt-4 flex flex-col gap-2.5">
          <button
            type="button"
            onClick=${onPlayAgain}
            className="btn-chunky w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-green-500 border-b-[6px] border-emerald-700 text-white font-display text-xl font-extrabold shadow-lg"
          >
            🔄 เล่นอีกครั้ง
          </button>
          <button
            type="button"
            onClick=${onGoHome}
            className="btn-chunky w-full py-3 rounded-2xl bg-amber-300 border-b-[5px] border-amber-500 text-purple-950 font-display text-lg font-extrabold shadow"
          >
            🚶 กลับไปเดินเที่ยวงานต่อ
          </button>
        </div>
      </div>
    </div>
  `;
}
