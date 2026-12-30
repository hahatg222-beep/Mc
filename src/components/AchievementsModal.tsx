import { Trophy, X, CheckCircle2, Lock } from 'lucide-react';
import { ACHIEVEMENTS } from '../game/achievements';

interface AchievementsModalProps {
  unlockedIds: string[];
  onClose: () => void;
}

export function AchievementsModal({ unlockedIds, onClose }: AchievementsModalProps) {
  const unlockedSet = new Set(unlockedIds);
  const unlockedCount = ACHIEVEMENTS.filter((a) => unlockedSet.has(a.id)).length;
  const totalCount = ACHIEVEMENTS.length;
  const pct = totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4 bg-black/60">
      <div
        className="mc-panel w-full max-w-2xl p-4 sm:p-5 flex flex-col gap-3 max-h-[90dvh] overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Thành tựu"
        data-testid="achievements-modal"
      >
        <div className="flex items-center justify-between gap-2 border-b-2 border-[#a89b87] pb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 bg-[#f59e0b] border-2 border-[#78350f] flex items-center justify-center shadow-sm">
              <Trophy className="w-5 h-5 text-[#fffbeb]" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#1f1c17]">
                Thành tựu trong thế giới
              </h2>
              <p className="text-xs font-semibold text-[#5a5347] tabular-nums">
                Đã mở khóa {unlockedCount}/{totalCount} thành tựu ({pct}%)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng thành tựu"
            className="mc-btn w-9 h-9 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="w-full h-3 bg-[#36312a] border-2 border-[#1b1815] overflow-hidden">
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${pct}%`,
              background: 'linear-gradient(90deg, #f59e0b 0%, #fbbf24 55%, #84cc16 100%)',
            }}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 overflow-y-auto pr-1 py-0.5">
          {ACHIEVEMENTS.map((ach) => {
            const done = unlockedSet.has(ach.id);
            return (
              <div
                key={ach.id}
                data-testid={`achievement-card-${ach.id}`}
                data-unlocked={done ? 'true' : 'false'}
                className={`p-2.5 border-2 flex items-start gap-2.5 transition-colors ${
                  done
                    ? 'bg-[#fef6dc] border-[#b47b1c] shadow-sm'
                    : 'bg-[#d8d0c3] border-[#968c7d] opacity-80'
                }`}
              >
                <div
                  className={`w-10 h-10 shrink-0 border-2 flex items-center justify-center text-xl ${
                    done
                      ? 'bg-[#fde68a] border-[#a16207]'
                      : 'bg-[#bfb6a8] border-[#787064] grayscale'
                  }`}
                >
                  {ach.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-display font-bold text-sm text-[#1f1c17] truncate">
                      {ach.title}
                    </span>
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0" aria-label="Đã đạt" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-[#6b6257] shrink-0" aria-label="Chưa đạt" />
                    )}
                  </div>
                  <p className="text-xs text-[#4b453c] mt-0.5 leading-snug">{ach.description}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-1 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="mc-btn-green font-display font-bold px-5 py-2 text-sm cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
