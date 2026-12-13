import { html } from 'htm/react';
import { PRIZES, renderPrizeSvg } from '../data/prizes.js';

export function PrizeModal({ progress, onClose }) {
  const unlockedSet = new Set(progress.unlockedPrizes || []);

  return html`
    <div className="absolute inset-0 z-40 flex items-center justify-center p-4 bg-purple-950/75 backdrop-blur-sm">
      <div className="w-full max-w-[370px] rounded-[2rem] bg-gradient-to-b from-amber-50 to-orange-100 border-4 border-amber-400 shadow-2xl p-5 text-center animate-pop-in">
        <div className="inline-flex items-center gap-2 bg-purple-950 text-amber-300 px-4 py-1 rounded-full text-xs font-extrabold mb-2">
          <span>🧸 ตู้โชว์ตุ๊กตางานวัด</span>
        </div>

        <h2 className="font-display text-2xl font-extrabold text-purple-950">
          ของรางวัลของหนู
        </h2>
        <p className="text-xs font-bold text-amber-800 mt-0.5">
          สะสมแล้ว ${unlockedSet.size}/${PRIZES.length} ตัว • ⭐ ${progress.totalStars} ดวง • 🎟️ ${progress.totalTickets} ใบ
        </p>

        <div className="mt-3.5 grid grid-cols-3 gap-2.5">
          ${PRIZES.map((prize) => {
            const unlocked = unlockedSet.has(prize.id);
            return html`
              <div
                key=${prize.id}
                className=${`rounded-2xl p-2 border-2 flex flex-col items-center justify-center ${
                  unlocked
                    ? `bg-gradient-to-b ${prize.bg} border-white shadow-md`
                    : 'bg-purple-950/15 border-purple-900/20'
                }`}
              >
                <div className="w-14 h-14 flex items-center justify-center">
                  ${unlocked
                    ? renderPrizeSvg(prize.id, 'w-14 h-14')
                    : html`<span className="text-2xl font-extrabold text-purple-900/40">?</span>`}
                </div>
                <div className="text-[11px] font-extrabold text-purple-950 leading-tight mt-1 truncate w-full">
                  ${unlocked ? prize.name : 'ยังไม่ปลดล็อก'}
                </div>
              </div>
            `;
          })}
        </div>

        <button
          type="button"
          onClick=${onClose}
          className="btn-chunky mt-4 w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-400 border-b-[5px] border-orange-600 text-purple-950 font-display text-lg font-extrabold shadow-lg"
        >
          🚶 กลับไปเดินเที่ยวต่อ
        </button>
      </div>
    </div>
  `;
}
