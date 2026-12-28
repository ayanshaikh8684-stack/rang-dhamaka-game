import { RotateCcw, Trophy } from 'lucide-react';

interface GameOverModalProps {
  score: number;
  bestScore: number;
  isNewBest: boolean;
  linesClearedTotal: number;
  bestCombo: number;
  onRestart: () => void;
}

export function GameOverModal({
  score,
  bestScore,
  isNewBest,
  linesClearedTotal,
  bestCombo,
  onRestart,
}: GameOverModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-over-title"
    >
      <div className="anim-modal-in w-full max-w-[340px] rounded-3xl bg-[#192850] border border-white/15 shadow-2xl px-6 py-7 text-center">
        <h2
          id="game-over-title"
          className="text-3xl font-extrabold tracking-tight text-white"
        >
          खेल समाप्त
        </h2>

        {isNewBest && (
          <p className="mt-1.5 inline-flex items-center justify-center gap-1.5 text-sm font-bold text-amber-300">
            <Trophy className="w-4 h-4 shrink-0" />
            <span>नया रिकॉर्ड!</span>
          </p>
        )}

        <div className="mt-5">
          <div className="text-sm font-semibold text-sky-200/80">आपका स्कोर</div>
          <div className="text-6xl leading-none font-extrabold tabular-nums text-white mt-1 drop-shadow-[0_4px_16px_rgba(56,189,248,0.35)]">
            {score.toLocaleString('en-IN')}
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-center gap-5 text-sm">
          <div>
            <div className="text-sky-200/70 font-medium">सर्वश्रेष्ठ स्कोर</div>
            <div className="text-xl font-extrabold tabular-nums text-amber-300 flex items-center justify-center gap-1 mt-0.5">
              <Trophy className="w-4 h-4 shrink-0" />
              <span>{bestScore.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <div className="h-9 w-px bg-white/10" aria-hidden="true" />

          <div>
            <div className="text-sky-200/70 font-medium">कुल लाइन</div>
            <div className="text-xl font-extrabold tabular-nums text-emerald-300 mt-0.5">
              {linesClearedTotal}
            </div>
          </div>

          {bestCombo >= 2 && (
            <>
              <div className="h-9 w-px bg-white/10" aria-hidden="true" />
              <div>
                <div className="text-sky-200/70 font-medium">बेस्ट कंबो</div>
                <div className="text-xl font-extrabold tabular-nums text-pink-300 mt-0.5">
                  x{bestCombo}
                </div>
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onRestart}
          className="mt-6 w-full min-h-[52px] rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-white font-extrabold text-xl shadow-[0_5px_0_#15803d,0_10px_24px_rgba(16,185,129,0.38)] active:translate-y-[3px] active:shadow-[0_2px_0_#15803d] transition-transform flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-5 h-5 stroke-[2.5]" />
          <span>फिर से खेलें</span>
        </button>
      </div>
    </div>
  );
}
