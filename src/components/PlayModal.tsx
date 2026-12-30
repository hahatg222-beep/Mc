import { useState } from 'react';
import { Download, FolderOpen, Globe2, Sliders, Trash2, Upload, X } from 'lucide-react';
import { SEASON_LABELS, WEATHER_LABELS } from '../game/rules';
import { HudSnapshot, MapSaveMeta } from '../game/types';

export type PlayModalTab = 'worlds';

interface PlayModalProps {
  snap: HudSnapshot;
  hasSave: boolean;
  onQuickContinue: () => void;
  onOpenCreateWorld: () => void;
  onLoadMap: (id: string) => void | Promise<boolean>;
  onEditMap: (meta: MapSaveMeta) => void;
  onDeleteMap: (id: string) => void;
  onExportJson: () => void;
  onImportJson: (raw: string) => void;
  onClose: () => void;
}

export function PlayModal({
  snap,
  hasSave,
  onQuickContinue,
  onOpenCreateWorld,
  onLoadMap,
  onEditMap,
  onDeleteMap,
  onExportJson,
  onImportJson,
  onClose,
}: PlayModalProps) {
  const [pendingDeleteMap, setPendingDeleteMap] = useState<{ id: string; name: string } | null>(null);
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-2 sm:p-4 bg-black/65">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Menu chơi"
        className="w-full max-w-2xl max-h-[92dvh] flex flex-col overflow-hidden shadow-2xl"
      >
        <div className="grid grid-cols-[1fr_auto] items-end gap-0.5 shrink-0">
          <div className="mc-tab-pe-active py-2 sm:py-2.5 px-3 font-display text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5">
            <Globe2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Thế giới của tôi ({snap.savedMaps.length})</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng menu chơi"
            className="mc-btn-pe w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-[#c6c6c6] border-x-3 border-b-3 border-t-2 border-t-[#72cf4d] border-x-[#555555] border-b-[#555555] p-3 sm:p-4 overflow-y-auto flex-1 min-h-[260px] flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              data-testid="play-create-new-btn"
              onClick={onOpenCreateWorld}
              className="mc-btn-pe flex-1 py-2.5 font-display text-sm sm:text-base font-bold cursor-pointer"
            >
              Tạo thế giới mới
            </button>
            {hasSave && (
              <button
                type="button"
                onClick={onQuickContinue}
                className="mc-btn-pe-green px-5 py-2.5 font-display text-sm sm:text-base font-bold cursor-pointer whitespace-nowrap"
              >
                Chơi tiếp
              </button>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 px-2.5 py-1.5 bg-[#383838] border-2 border-[#1b1b1b] text-[11px] text-[#e8ffe0]">
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onExportJson}
                title="Xuất JSON"
                className="text-[#ffe27a] hover:text-white cursor-pointer flex items-center gap-0.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Xuất</span>
              </button>
              <label className="text-[#9de0ff] hover:text-white cursor-pointer flex items-center gap-0.5">
                <Upload className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Nhập</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const r = new FileReader();
                    r.onload = () => {
                      if (typeof r.result === 'string') onImportJson(r.result);
                    };
                    r.readAsText(f);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            {snap.savedMaps.length === 0 ? (
              <div className="py-6 text-center text-xs font-semibold text-[#3f3f3f] bg-[#b4b4b4] border-2 border-dashed border-[#6e6e6e]">
                Chưa có thế giới nào được lưu. Bấm &ldquo;Tạo thế giới mới&rdquo; để bắt đầu!
              </div>
            ) : (
              snap.savedMaps.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 p-2 bg-[#4a4a4a] border-2 border-[#1f1f1f] text-white"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs sm:text-sm font-bold truncate">
                      {m.name}
                      {m.id === snap.activeMapId && (
                        <span className="ml-1.5 text-[10px] text-[#8ef06e]">(Đang mở)</span>
                      )}
                    </div>
                    <div className="text-[10px] sm:text-[11px] text-[#d4d4d4] tabular-nums">
                      Ngày {m.day} · {SEASON_LABELS[m.season]} · {WEATHER_LABELS[m.weather]} ·{' '}
                      {m.mode === 'creative' ? 'Sáng tạo' : 'Sinh tồn'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onLoadMap(m.id)}
                      className="mc-btn-pe-green px-3 py-1.5 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>Chơi</span>
                    </button>
                    <button
                      type="button"
                      data-testid={`edit-map-btn-${m.id}`}
                      onClick={() => onEditMap(m)}
                      aria-label={`Điều chỉnh map ${m.name}`}
                      title="Điều chỉnh map"
                      className="mc-btn-pe w-8 h-8 flex items-center justify-center cursor-pointer"
                    >
                      <Sliders className="w-3.5 h-3.5 text-[#2563eb]" />
                    </button>
                    <button
                      type="button"
                      data-testid={`delete-map-btn-${m.id}`}
                      onClick={() => setPendingDeleteMap({ id: m.id, name: m.name })}
                      aria-label={`Xóa ${m.name}`}
                      className="mc-btn-pe w-8 h-8 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-[#a12622]" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {pendingDeleteMap && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
          role="alertdialog"
          aria-modal="true"
          aria-label="Xác nhận xóa thế giới"
          data-testid="confirm-delete-map-modal"
        >
          <div className="w-full max-w-sm bg-[#c6c6c6] border-3 border-[#1b1b1b] shadow-[inset_3px_3px_0_#ffffff,inset_-3px_-3px_0_#555555] p-4 flex flex-col gap-3">
            <h3 className="font-display text-base font-bold text-[#7f1d1d]">Xác nhận xoá map</h3>
            <p className="text-xs font-semibold text-[#262626] leading-relaxed">
              Bạn có chắc chắn muốn xoá vĩnh viễn thế giới{' '}
              <strong className="text-[#111827]">&ldquo;{pendingDeleteMap.name}&rdquo;</strong> không? Hành động này không thể hoàn tác.
            </p>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                data-testid="cancel-delete-map-btn"
                onClick={() => setPendingDeleteMap(null)}
                className="mc-btn-pe px-4 py-1.5 text-xs font-bold cursor-pointer"
              >
                Huỷ
              </button>
              <button
                type="button"
                data-testid="confirm-delete-map-btn"
                onClick={() => {
                  const id = pendingDeleteMap.id;
                  setPendingDeleteMap(null);
                  onDeleteMap(id);
                }}
                className="px-4 py-1.5 text-xs font-bold bg-[#b91c1c] hover:bg-[#991b1b] text-white border-t-2 border-l-2 border-t-[#fca5a5] border-l-[#fca5a5] border-b-2 border-r-2 border-b-[#450a0a] border-r-[#450a0a] cursor-pointer"
              >
                Xác nhận xoá
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
