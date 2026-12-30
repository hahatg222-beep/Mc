import { useRef, useState } from 'react';
import { Disc3, Pause, Play, Plus, Square, Trash2, Volume2, VolumeX, X } from 'lucide-react';
import { MUSIC_BOX_TRACKS } from '../game/audio';
import { countItem } from '../game/rules';
import { HudSnapshot } from '../game/types';

interface JukeboxModalProps {
  snap: HudSnapshot;
  tx: number;
  ty: number;
  onPlayTrack: (index: number, tx: number, ty: number) => void;
  onStop: () => void;
  onPrev?: () => void;
  onNext: () => void;
  onAddTracks?: (files: FileList | File[], tx: number, ty: number) => Promise<number> | void;
  onDeleteCustomTrack?: (id: string) => Promise<void> | void;
  onClose: () => void;
}

export function JukeboxModal({
  snap,
  tx,
  ty,
  onPlayTrack,
  onStop,
  onNext,
  onAddTracks,
  onDeleteCustomTrack,
  onClose,
}: JukeboxModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const tracks =
    snap.musicBoxTracks && snap.musicBoxTracks.length > 0 ? snap.musicBoxTracks : MUSIC_BOX_TRACKS;
  const mb = snap.musicBoxState ?? {
    playing: false,
    trackIndex: 0,
    distanceGain: 1,
    posX: null,
    posY: null,
  };
  const activeIdx = Math.max(0, Math.min(tracks.length - 1, mb.trackIndex));
  const currentTrack = tracks[activeIdx] ?? tracks[0];
  const isPlayingThisBox =
    mb.playing && (mb.posX === null || mb.posY === null || (Math.floor(mb.posX) === tx && Math.floor(mb.posY) === ty));
  const distPct = Math.round((isPlayingThisBox ? mb.distanceGain : 1) * 100);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-3"
      data-testid="jukebox-modal"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Hộp nhạc"
        className="w-full max-w-md bg-[#2a2433] border-2 border-[#a89b84] shadow-[0_12px_40px_rgba(0,0,0,0.75)] flex flex-col overflow-hidden text-white"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#3d324c] border-b-2 border-[#181320]">
          <div className="flex items-center gap-2">
            <Disc3
              className={`w-5 h-5 text-[#fbbf24] ${isPlayingThisBox ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-[#fff3b0]">
              Hộp nhạc ({tracks.length} bài)
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp nhạc"
            className="p-1 bg-[#241e2e] border border-[#6c5f7b] hover:bg-[#4e4061] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Now playing status */}
        <div className="px-4 py-3 bg-[#1f1a26] border-b border-[#403650] flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-wider text-[#94a3b8]">
                {isPlayingThisBox ? 'Đang phát (đã tắt nhạc nền)' : 'Sẵn sàng phát'}
              </div>
              <div className="text-sm font-bold truncate" style={{ color: currentTrack.color }}>
                {activeIdx + 1}. {currentTrack.title}
              </div>
            </div>
            <div className="flex items-center gap-1 text-[11px] font-bold text-[#cbd5e1] shrink-0">
              {distPct > 0 ? (
                <Volume2 className="w-3.5 h-3.5 text-[#86efac]" aria-hidden="true" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-[#f87171]" aria-hidden="true" />
              )}
              <span>{distPct}%</span>
            </div>
          </div>

          {/* Playback controls: Play/Pause, ↪️ Next-song switch, Stop, + Thêm nhạc */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              data-testid="jukebox-toggle-btn"
              onClick={() => {
                if (isPlayingThisBox) onStop();
                else onPlayTrack(activeIdx, tx, ty);
              }}
              className="mc-btn-pe-green px-4 py-1.5 flex items-center gap-1.5 font-bold text-xs uppercase cursor-pointer"
            >
              {isPlayingThisBox ? (
                <>
                  <Pause className="w-4 h-4" />
                  <span>Tạm dừng</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>Phát nhạc</span>
                </>
              )}
            </button>
            <button
              type="button"
              data-testid="jukebox-next-btn"
              onClick={onNext}
              className="mc-btn-pe px-3 py-1.5 flex items-center gap-1.5 font-bold text-xs cursor-pointer"
              title="Chuyển sang bài khác"
              aria-label="Chuyển sang bài khác"
            >
              <span aria-hidden="true" className="text-sm leading-none">↪️</span>
              <span>Đổi bài</span>
            </button>
            <button
              type="button"
              data-testid="jukebox-stop-btn"
              onClick={onStop}
              className="mc-btn-pe px-2.5 py-1.5 flex items-center gap-1 cursor-pointer"
              title="Dừng hẳn"
              aria-label="Dừng hẳn"
            >
              <Square className="w-3.5 h-3.5" />
            </button>
            {onAddTracks && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.flac"
                  multiple
                  className="hidden"
                  data-testid="jukebox-file-input"
                  onChange={async (e) => {
                    const files = e.target.files;
                    if (!files || files.length === 0) return;
                    const added = await onAddTracks(files, tx, ty);
                    if (typeof added === 'number') {
                      setUploadStatus(
                        added > 0
                          ? `Đã thêm ${added} bài nhạc vào hộp nhạc!`
                          : 'Không đọc được tệp âm thanh hợp lệ.'
                      );
                    }
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  data-testid="jukebox-add-music-btn"
                  onClick={() => fileInputRef.current?.click()}
                  className="mc-btn-pe px-3 py-1.5 flex items-center gap-1 font-bold text-xs text-[#fde047] cursor-pointer"
                  title="Thêm bài nhạc từ thiết bị vào hộp nhạc"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm nhạc</span>
                </button>
              </>
            )}
          </div>
          <div className="text-[10px] text-center text-[#94a3b8]">
            Bấm nút ↪️ để chuyển sang bài khác · Nhạc nhỏ dần khi đi xa
          </div>
          {uploadStatus && (
            <div className="text-[11px] text-center font-bold text-[#86efac]">
              {uploadStatus}
            </div>
          )}
        </div>

        {/* Read-only track list (switching only allowed via ↪️ button) */}
        <div className="p-2.5 flex flex-col gap-1.5 max-h-[46vh] overflow-y-auto">
          {tracks.map((track, idx) => {
            const isActive = isPlayingThisBox && idx === activeIdx;
            const discOwned = track.discItemId ? countItem(snap.inventory, track.discItemId) : 0;
            return (
              <div
                key={track.id}
                data-testid={`jukebox-track-${track.id}`}
                className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left border-2 select-none ${
                  isActive
                    ? 'bg-[#463661] border-[#fbbf24]'
                    : 'bg-[#332c3d]/85 border-[#1d1726]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: track.color }}
                  />
                  <span className="text-xs sm:text-sm font-bold truncate">
                    {idx + 1}. {track.title}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {track.isCustom && (
                    <span className="text-[10px] px-1.5 py-0.5 font-bold border bg-[#1e293b] border-[#38bdf8] text-[#bae6fd]">
                      Nhạc thêm
                    </span>
                  )}
                  {track.discItemId && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 font-bold border ${
                        discOwned > 0
                          ? 'bg-[#1f422b] border-[#4ade80] text-[#bbf7d0]'
                          : 'bg-[#2a2433] border-[#64748b] text-[#cbd5e1]'
                      }`}
                    >
                      {discOwned > 0 ? `Đĩa ×${discOwned}` : 'Có đĩa chế tạo'}
                    </span>
                  )}
                  {track.isCustom && onDeleteCustomTrack && (
                    <button
                      type="button"
                      data-testid={`jukebox-delete-${track.id}`}
                      onClick={() => void onDeleteCustomTrack(track.id)}
                      className="p-1 bg-[#3f1d28] border border-[#fb7185]/60 hover:bg-[#be123c] text-[#fecdd3] cursor-pointer"
                      title="Xóa bài nhạc đã thêm"
                      aria-label={`Xóa ${track.title}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                  <span className="text-[10px] font-bold text-[#fde047]">
                    {isActive ? '♪' : ''}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
