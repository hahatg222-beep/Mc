import { useEffect, useRef, useState } from 'react';
import { Pencil, ShoppingBag, UserRoundCog } from 'lucide-react';
import { CharacterAppearance } from '../game/types';
import { ChibiModel360 } from './ChibiModel360';
import { CuteIntro3D } from './CuteIntro3D';

interface TitleScreenProps {
  appearance: CharacterAppearance;
  playerName?: string;
  onChangePlayerName?: (name: string) => void;
  showBackdrop?: boolean;
  onOpenPlayMenu: () => void;
  onOpenShop: () => void;
  onOpenCharacter: () => void;
  onOpenSettings: () => void;
}

export function TitleScreen({
  appearance,
  playerName = '',
  onChangePlayerName,
  showBackdrop = true,
  onOpenPlayMenu,
  onOpenShop,
  onOpenCharacter,
  onOpenSettings,
}: TitleScreenProps) {
  const defaultName = appearance.gender === 'female' ? 'Alex' : 'Steve';
  const [draftName, setDraftName] = useState(playerName);
  const isFocusedRef = useRef(false);
  const isComposingRef = useRef(false);

  useEffect(() => {
    if (!isFocusedRef.current && !isComposingRef.current) {
      setDraftName(playerName);
    }
  }, [playerName]);

  const charLabel = draftName.trim() ? draftName.trim() : defaultName;

  const commitName = (raw: string) => {
    const trimmed = raw.trim();
    const next = trimmed.length > 0 ? trimmed : defaultName;
    setDraftName(next);
    onChangePlayerName?.(next);
  };

  return (
    <div className="fixed inset-0 z-20 flex flex-col items-center justify-center px-4 sm:px-8 py-4 sm:py-6 pointer-events-none overflow-hidden">
      {showBackdrop && <CuteIntro3D variant="menu" />}

      {/* Main layout: Logo on top, 3 centered gray beveled buttons, 360° rotatable character model + Đổi nhân vật beside it */}
      <div className="relative z-20 w-full max-w-5xl flex flex-col items-center justify-center gap-3 sm:gap-5 pointer-events-auto">
        {/* Classic Minecraft 3D stone logo + tilted yellow splash */}
        <div className="relative flex flex-col items-center">
          <svg
            viewBox="0 0 540 124"
            className="w-[270px] sm:w-[440px] md:w-[510px] landscape-title-svg h-auto"
            role="img"
            aria-label="Minecraft cibi"
          >
            <text
              x="273"
              y="84"
              textAnchor="middle"
              fill="#333333"
              stroke="#141414"
              strokeWidth="12"
              paintOrder="stroke fill"
              fontFamily="Chakra Petch, sans-serif"
              fontWeight="700"
              fontSize="60"
              letterSpacing="4"
            >
              MINECRAFT
            </text>
            <text
              x="270"
              y="78"
              textAnchor="middle"
              fill="#d6d6d6"
              stroke="#1c1c1c"
              strokeWidth="8"
              paintOrder="stroke fill"
              fontFamily="Chakra Petch, sans-serif"
              fontWeight="700"
              fontSize="60"
              letterSpacing="4"
            >
              MINECRAFT
            </text>
            <rect x="120" y="92" width="300" height="21" fill="#181818" />
            <rect x="123" y="95" width="294" height="15" fill="#7a5638" />
            <rect x="123" y="95" width="294" height="6" fill="#5aa038" />
            <rect x="123" y="95" width="294" height="3" fill="#7dd152" />
            <text
              x="270"
              y="107"
              textAnchor="middle"
              fill="#fff7d6"
              fontFamily="Chakra Petch, sans-serif"
              fontWeight="700"
              fontSize="11"
              letterSpacing="5"
            >
              CIBI EDITION
            </text>
          </svg>
          <span
            className="mc-splash absolute -right-2 sm:-right-8 bottom-3 sm:bottom-5 font-display text-[11px] sm:text-sm font-bold text-[#ffff00] whitespace-nowrap pointer-events-none select-none"
            aria-hidden="true"
          >
            Không giới hạn!
          </span>
        </div>

        {/* Center 3-button column + 360° Character model with "Đổi nhân vật" beside it */}
        <div className="w-full flex flex-col md:grid md:grid-cols-[1fr_minmax(280px,310px)_1fr] items-center gap-4">
          <div className="hidden md:block" aria-hidden="true" />
          <div className="w-full max-w-[280px] sm:max-w-[310px] flex flex-col gap-2 sm:gap-2.5">
            <button
              type="button"
              data-start="true"
              data-testid="title-play-btn"
              onClick={onOpenPlayMenu}
              className="mc-btn-pe font-display text-base sm:text-lg font-bold py-2.5 sm:py-3 w-full cursor-pointer tracking-wide"
            >
              Chơi
            </button>
            <button
              type="button"
              data-testid="title-settings-btn"
              onClick={onOpenSettings}
              className="mc-btn-pe font-display text-base sm:text-lg font-bold py-2.5 sm:py-3 w-full cursor-pointer tracking-wide"
            >
              Cài đặt
            </button>
            <button
              type="button"
              data-testid="title-shop-btn"
              onClick={onOpenShop}
              className="mc-btn-pe font-display text-base sm:text-lg font-bold py-2.5 sm:py-3 w-full cursor-pointer tracking-wide flex items-center justify-center gap-2"
            >
              <ShoppingBag className="w-4 h-4 text-[#b8860b]" aria-hidden="true" />
              <span>Cửa hàng trang phục</span>
            </button>
          </div>

          {/* Right side (inline below on small screens): "Đổi nhân vật" right beside 360° rotatable ChibiModel360 & inline name editor */}
          <div className="flex items-end justify-center md:justify-start md:pl-3 lg:pl-6 gap-2.5 md:self-end">
            <button
              type="button"
              data-testid="title-character-btn"
              onClick={onOpenCharacter}
              className="mc-btn-pe font-display text-xs font-bold px-3 py-2 cursor-pointer flex items-center gap-1.5 mb-6 whitespace-nowrap shrink-0"
            >
              <UserRoundCog className="w-4 h-4 text-[#2b6cb0]" aria-hidden="true" />
              <span>Đổi nhân vật</span>
            </button>
            <div className="flex flex-col items-center gap-1">
              <div className="flex items-center gap-1 bg-[#1e1a16]/90 border-2 border-[#7b6f5c] focus-within:border-[#fde047] px-2 py-1 shadow-[0_2px_6px_rgba(0,0,0,0.45)] pointer-events-auto">
                <Pencil className="w-3 h-3 text-[#fde047] shrink-0" aria-hidden="true" />
                <input
                  type="text"
                  data-testid="title-player-name-input"
                  value={draftName}
                  maxLength={18}
                  placeholder={defaultName}
                  aria-label="Tên nhân vật"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="done"
                  onFocus={() => {
                    isFocusedRef.current = true;
                  }}
                  onCompositionStart={() => {
                    isComposingRef.current = true;
                  }}
                  onCompositionEnd={(e) => {
                    isComposingRef.current = false;
                    const val = e.currentTarget.value;
                    setDraftName(val);
                    if (val.trim().length > 0 && !val.endsWith(' ')) {
                      onChangePlayerName?.(val);
                    }
                  }}
                  onChange={(e) => {
                    const val = e.target.value;
                    setDraftName(val);
                    if (!isComposingRef.current && val.trim().length > 0 && !val.endsWith(' ')) {
                      onChangePlayerName?.(val);
                    }
                  }}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      e.currentTarget.blur();
                    }
                  }}
                  onBlur={(e) => {
                    isFocusedRef.current = false;
                    isComposingRef.current = false;
                    commitName(e.target.value);
                  }}
                  className="w-[116px] sm:w-[132px] bg-transparent text-center font-display text-xs font-bold text-[#fff7d6] placeholder:text-[#a8a29e] focus:outline-none select-text cursor-text"
                />
              </div>
              <ChibiModel360 appearance={appearance} label={charLabel} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
