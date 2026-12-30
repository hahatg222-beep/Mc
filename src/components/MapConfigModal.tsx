import { useState } from 'react';
import { ChevronLeft, Sparkles } from 'lucide-react';

interface MapConfigModalProps {
  mapName: string;
  initialAiBotEnabled: boolean;
  onSaveAiBot: (enabled: boolean) => void;
  onClose: () => void;
}

export function MapConfigModal({
  mapName,
  initialAiBotEnabled,
  onSaveAiBot,
  onClose,
}: MapConfigModalProps) {
  const [aiBotEnabled, setAiBotEnabled] = useState(initialAiBotEnabled);

  const handleSave = () => {
    onSaveAiBot(aiBotEnabled);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-3">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Tùy chỉnh map"
        data-testid="map-config-modal"
        className="w-full max-w-sm flex flex-col bg-[#2b2b2b] border-2 border-[#111111] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-3 py-2 bg-[#e6e6e6] border-b-2 border-[#111111] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1 text-sm font-bold text-[#1e1e1e] hover:text-black cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
            <span>Quay lại</span>
          </button>
          <h2 className="font-display text-sm font-bold tracking-wider uppercase text-[#1e1e1e]">
            Tùy chỉnh map
          </h2>
          <div className="w-14" aria-hidden="true" />
        </div>

        <div className="bg-[#484848] p-4 flex flex-col gap-4 text-white">
          <div className="text-xs font-bold text-[#e5e5e5] truncate">
            Map: <span className="text-[#fde047]">{mapName || 'Thế giới của tôi'}</span>
          </div>

          <div className="flex items-center justify-between gap-3 p-3 bg-[#333333] border-2 border-[#1a1a1a]">
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#f9a8d4] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Bot AI</span>
              </div>
              <div className="text-[11px] text-[#d4d4d4] mt-0.5">
                {aiBotEnabled ? 'Đang bật trong map này' : 'Đã tắt trong map này'}
              </div>
            </div>
            <button
              type="button"
              data-testid="map-config-aibot-toggle"
              onClick={() => setAiBotEnabled((v) => !v)}
              className={`px-3.5 py-2 text-xs font-bold shrink-0 cursor-pointer ${
                aiBotEnabled ? 'mc-btn-pe-green' : 'mc-btn-pe'
              }`}
            >
              {aiBotEnabled ? 'BẬT' : 'TẮT'}
            </button>
          </div>

          <button
            type="button"
            data-testid="map-config-save-btn"
            onClick={handleSave}
            className="mc-btn-pe-green font-display text-sm font-bold py-2.5 w-full cursor-pointer"
          >
            Lưu thay đổi
          </button>
        </div>
      </div>
    </div>
  );
}
