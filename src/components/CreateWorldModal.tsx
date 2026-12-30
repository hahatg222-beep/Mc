import { useState } from 'react';
import { ChevronLeft, Globe2, Sliders, Sparkles } from 'lucide-react';
import { DEFAULT_AI_BOT_CONFIG, sanitizeAiBotConfig } from '../game/aiBot';
import {
  AiBotConfig,
  CharacterAccessory,
  CharacterAppearance,
  CharacterGender,
  CharacterHairStyle,
  CharacterOutfitStyle,
  GameMode,
  Season,
  WorldGenConfig,
} from '../game/types';
import { DEFAULT_WORLD_GEN_CONFIG } from '../game/worldGen';
import { WorldGenConfigFields } from './WorldGenConfigFields';

interface CreateWorldModalProps {
  defaultMode: GameMode;
  initialWorldName?: string;
  initialSeed?: string;
  initialWorldGenConfig?: WorldGenConfig;
  onBack: () => void;
  onCreateLocal: (opts: {
    name: string;
    mode: GameMode;
    seed: string;
    peaceful: boolean;
    aiBotConfig: AiBotConfig;
    worldGenConfig: WorldGenConfig;
  }) => void;
}

type TabId = 'general' | 'aibot' | 'advanced';
type DifficultyId = 'peaceful' | 'easy' | 'normal' | 'hard';

const SKIN_SWATCHES = ['#fde2c8', '#f4cbb0', '#e8b48a', '#d29368', '#a86b42', '#754629'];
const HAIR_SWATCHES = ['#d97236', '#4c3222', '#1f1b24', '#eab308', '#ec4899', '#7c3aed', '#60a5fa', '#e5e7eb'];
const SHIRT_SWATCHES = ['#f472b6', '#2ab7ca', '#5ea63e', '#ef4444', '#8b5cf6', '#f59e0b', '#3b82f6', '#f8fafc'];
const PANTS_SWATCHES = ['#4f46e5', '#3b4cca', '#63432b', '#1f2937', '#be185d', '#0f766e', '#78350f', '#475569'];

const HAIR_OPTIONS: Array<{ id: CharacterHairStyle; label: string }> = [
  { id: 'classic', label: 'Cổ điển' },
  { id: 'ponytail', label: 'Đuôi ngựa' },
  { id: 'long', label: 'Dài mượt' },
  { id: 'bob', label: 'Tóc ngắn' },
  { id: 'twintails', label: 'Hai chùm' },
  { id: 'spiky', label: 'Nhọn cá tính' },
  { id: 'wavy', label: 'Gợn sóng' },
  { id: 'braid', label: 'Tết bím' },
];

const OUTFIT_OPTIONS: Array<{ id: CharacterOutfitStyle; label: string }> = [
  { id: 'classic', label: 'Cơ bản' },
  { id: 'tunic', label: 'Áo dài' },
  { id: 'hoodie', label: 'Hoodie' },
  { id: 'overall', label: 'Yếm xinh' },
  { id: 'dress', label: 'Váy' },
  { id: 'adventurer', label: 'Thám hiểm' },
  { id: 'sweater', label: 'Áo len' },
  { id: 'sailor', label: 'Thủy thủ' },
  { id: 'kimono', label: 'Kimono' },
  { id: 'knight', label: 'Hiệp sĩ' },
  { id: 'royal', label: 'Hoàng gia' },
  { id: 'witch_robe', label: 'Phù thủy' },
];

const ACCESSORY_OPTIONS: Array<{ id: CharacterAccessory; label: string }> = [
  { id: 'none', label: 'Không' },
  { id: 'flower_crown', label: 'Vòng hoa' },
  { id: 'ribbon', label: 'Nơ xinh' },
  { id: 'cat_ears', label: 'Tai mèo' },
  { id: 'bunny_ears', label: 'Tai thỏ' },
  { id: 'glasses', label: 'Kính' },
  { id: 'scarf', label: 'Khăn' },
  { id: 'headband', label: 'Băng đô' },
  { id: 'headphones', label: 'Tai nghe' },
  { id: 'crown', label: 'Vương miện' },
  { id: 'halo', label: 'Hào quang' },
  { id: 'witch_hat', label: 'Mũ phù thủy' },
];

function BotMiniPreview({ appearance, name }: { appearance: CharacterAppearance; name: string }) {
  const isFemale = appearance.gender === 'female';
  return (
    <div className="flex items-center gap-3 p-2.5 bg-[#313131] border-2 border-[#1b1b1b]">
      <div className="relative w-14 h-20 shrink-0 bg-gradient-to-b from-[#6ab5ff] via-[#a3dcff] to-[#68a84b] border-2 border-[#141414] flex flex-col items-center justify-end pb-1 overflow-hidden">
        {/* Cute voxel mini chibi preview */}
        {appearance.accessory === 'flower_crown' && (
          <div className="flex gap-0.5 mb-[-2px] z-20">
            <span className="w-1.5 h-1.5 rounded-full bg-[#ff7aa2]" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#fde047]" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#ff7aa2]" />
          </div>
        )}
        {appearance.accessory === 'crown' && (
          <div className="w-5 h-2 bg-[#facc15] border border-[#b45309] mb-[-1px] z-20" />
        )}
        {appearance.accessory === 'cat_ears' && (
          <div className="flex gap-3 mb-[-3px] z-20">
            <span className="w-2 h-2 rotate-45 border border-black/30" style={{ backgroundColor: appearance.hairColor }} />
            <span className="w-2 h-2 rotate-45 border border-black/30" style={{ backgroundColor: appearance.hairColor }} />
          </div>
        )}
        {appearance.accessory === 'bunny_ears' && (
          <div className="flex gap-1.5 mb-[-2px] z-20">
            <span className="w-1.5 h-3.5 rounded-t bg-white border border-pink-300" />
            <span className="w-1.5 h-3.5 rounded-t bg-white border border-pink-300" />
          </div>
        )}
        {appearance.accessory === 'ribbon' && (
          <div className="w-3.5 h-2 bg-[#f43f5e] rounded-sm mb-[-2px] z-20" />
        )}
        {appearance.accessory === 'halo' && (
          <div className="w-6 h-1.5 rounded-full border-2 border-[#fde047] mb-0.5 z-20" />
        )}
        {/* Head */}
        <div
          className="relative w-7 h-7 border border-black/40 z-10 overflow-hidden"
          style={{ backgroundColor: appearance.skinTone }}
        >
          {/* Hair cap */}
          <div className="absolute inset-x-0 top-0 h-2" style={{ backgroundColor: appearance.hairColor }} />
          {isFemale && (
            <>
              <div className="absolute left-0 top-1.5 w-1 h-4" style={{ backgroundColor: appearance.hairColor }} />
              <div className="absolute right-0 top-1.5 w-1 h-4" style={{ backgroundColor: appearance.hairColor }} />
            </>
          )}
          {/* Eyes & blush */}
          <div className="absolute top-3 left-1.5 w-1.5 h-1.5 bg-[#1b1420]" />
          <div className="absolute top-3 right-1.5 w-1.5 h-1.5 bg-[#1b1420]" />
          <div className="absolute top-4.5 left-1 w-1.5 h-1 bg-[#ff7aa2]/70 rounded-full" />
          <div className="absolute top-4.5 right-1 w-1.5 h-1 bg-[#ff7aa2]/70 rounded-full" />
          {appearance.accessory === 'glasses' && (
            <div className="absolute top-2.5 inset-x-1 h-2 border border-[#1f2937] bg-white/25" />
          )}
        </div>
        {/* Body */}
        <div className="relative flex items-start justify-center">
          <div className="w-1.5 h-4 border border-black/30" style={{ backgroundColor: appearance.shirtColor }} />
          <div className="w-5 h-5 border border-black/40" style={{ backgroundColor: appearance.shirtColor }}>
            {appearance.outfitStyle === 'overall' && (
              <div className="mt-1.5 mx-auto w-3.5 h-3" style={{ backgroundColor: appearance.pantsColor }} />
            )}
            {appearance.accessory === 'scarf' && (
              <div className="w-full h-1.5 bg-[#ef4444]" />
            )}
          </div>
          <div className="w-1.5 h-4 border border-black/30" style={{ backgroundColor: appearance.shirtColor }} />
        </div>
        {/* Legs */}
        <div className="flex gap-0.5">
          <div className="w-2 h-3 border border-black/40" style={{ backgroundColor: appearance.pantsColor }} />
          <div className="w-2 h-3 border border-black/40" style={{ backgroundColor: appearance.pantsColor }} />
        </div>
      </div>
      <div className="min-w-0 flex-1 flex flex-col gap-0.5">
        <div className="text-sm font-bold text-[#ffe27a] truncate">{name.trim() || 'Mây'}</div>
        <div className="text-[11px] text-[#d4d4d4]">
          {isFemale ? 'Giới tính: Nữ (Alex)' : 'Giới tính: Nam (Steve)'}
        </div>
        <div className="text-[10px] text-[#a7f3d0] leading-snug">
          Biết đập gỗ · xây nhà · câu cá · trú mưa · tương tác &amp; thanh thiện cảm
        </div>
      </div>
    </div>
  );
}

export function CreateWorldModal({
  defaultMode,
  initialWorldName,
  initialSeed,
  initialWorldGenConfig,
  onBack,
  onCreateLocal,
}: CreateWorldModalProps) {
  const [tab, setTab] = useState<TabId>('general');
  const [worldName, setWorldName] = useState(initialWorldName || 'Thế giới của tôi');
  const [mode, setMode] = useState<GameMode>(defaultMode);
  const [difficulty, setDifficulty] = useState<DifficultyId>('normal');
  const [seed, setSeed] = useState(initialSeed ?? '');

  // Customizable AI Companion Bot
  const [botEnabled, setBotEnabled] = useState(DEFAULT_AI_BOT_CONFIG.enabled);
  const [botName, setBotName] = useState(DEFAULT_AI_BOT_CONFIG.name);
  const [botAppearance, setBotAppearance] = useState<CharacterAppearance>({
    ...DEFAULT_AI_BOT_CONFIG.appearance,
  });
  const [worldGenConfig, setWorldGenConfig] = useState<WorldGenConfig>({
    ...(initialWorldGenConfig ?? DEFAULT_WORLD_GEN_CONFIG),
  });

  const handleSelectDifficulty = (d: DifficultyId) => {
    setDifficulty(d);
  };

  const handleSelectBotGender = (gender: CharacterGender) => {
    setBotAppearance((prev) => ({
      ...prev,
      gender,
      hairStyle: gender === 'female' ? 'ponytail' : 'classic',
      hairColor: gender === 'female' ? '#d97236' : '#4c3222',
      shirtColor: gender === 'female' ? '#f472b6' : '#2ab7ca',
      pantsColor: gender === 'female' ? '#4f46e5' : '#3b4cca',
      accessory: gender === 'female' ? 'flower_crown' : 'none',
    }));
    if (gender === 'male' && botName === 'Mây') setBotName('Minh');
    if (gender === 'female' && botName === 'Minh') setBotName('Mây');
  };

  const isPeaceful = difficulty === 'peaceful';

  const handleCreateLocal = () => {
    onCreateLocal({
      name: worldName.trim() || 'Thế giới mới',
      mode,
      seed: seed.trim(),
      peaceful: isPeaceful,
      aiBotConfig: sanitizeAiBotConfig({
        enabled: botEnabled,
        name: botName,
        appearance: botAppearance,
      }),
      worldGenConfig,
    });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-2 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Tạo thế giới mới"
        className="w-full max-w-3xl h-[92dvh] max-h-[560px] flex flex-col bg-[#2b2b2b] border-2 border-[#111111] shadow-2xl overflow-hidden"
      >
        {/* Top Bedrock light header bar */}
        <div className="flex items-center justify-between px-3 py-2 bg-[#e6e6e6] border-b-2 border-[#111111] shrink-0">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1 text-sm font-bold text-[#1e1e1e] hover:text-black cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
            <span>Quay lại</span>
          </button>
          <h2 className="font-display text-sm sm:text-base font-bold tracking-wider uppercase text-[#1e1e1e]">
            Tạo thế giới mới
          </h2>
          <div className="w-16" aria-hidden="true" />
        </div>

        {/* 2-column Bedrock landscape body */}
        <div className="flex-1 min-h-0 flex flex-row overflow-hidden">
          {/* Left sidebar */}
          <div className="w-[144px] sm:w-[216px] shrink-0 bg-[#3a3a3a] border-r-2 border-[#181818] p-2 sm:p-3 flex flex-col gap-2 overflow-y-auto">
            <div className="hidden sm:block relative h-20 w-full border-2 border-[#111111] overflow-hidden bg-gradient-to-b from-[#3498ff] via-[#8fd0ff] to-[#68a84b]">
              <div className="absolute inset-x-0 bottom-0 h-7 bg-[#548d3a] border-t-2 border-[#75bd52]" />
              <div className="absolute left-4 bottom-6 w-3 h-7 bg-[#6a4427]" />
              <div className="absolute left-1 bottom-11 w-9 h-5 bg-[#3d7c2b]" />
              <div className="absolute right-6 bottom-4 w-12 h-3 bg-[#3689c7]" />
            </div>

            <button
              type="button"
              data-testid="create-world-submit"
              onClick={handleCreateLocal}
              className="mc-btn-pe-green font-display text-sm sm:text-base font-bold py-2 sm:py-2.5 w-full uppercase cursor-pointer"
            >
              Tạo
            </button>

            <div className="h-px bg-[#555555] my-0.5" />

            <nav className="flex flex-col gap-1" aria-label="Cài đặt tạo thế giới">
              <button
                type="button"
                onClick={() => setTab('general')}
                className={`px-2 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer text-left ${
                  tab === 'general' ? 'bg-[#5a5a5a] text-white border-l-4 border-[#5ec43a]' : 'text-[#cfcfcf] hover:bg-[#4a4a4a]'
                }`}
              >
                <Sliders className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Chung</span>
              </button>
              <button
                type="button"
                data-testid="create-world-aibot-tab"
                onClick={() => setTab('aibot')}
                className={`px-2 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer text-left ${
                  tab === 'aibot' ? 'bg-[#5a5a5a] text-white border-l-4 border-[#f472b6]' : 'text-[#cfcfcf] hover:bg-[#4a4a4a]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0 text-[#f9a8d4]" aria-hidden="true" />
                <span>Bot AI</span>
                <span
                  className={`ml-auto text-[10px] font-bold px-1 rounded-sm ${
                    botEnabled ? 'bg-[#16a34a] text-white' : 'bg-[#525252] text-[#d4d4d4]'
                  }`}
                >
                  {botEnabled ? 'BẬT' : 'TẮT'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setTab('advanced')}
                className={`px-2 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer text-left ${
                  tab === 'advanced' ? 'bg-[#5a5a5a] text-white border-l-4 border-[#5ec43a]' : 'text-[#cfcfcf] hover:bg-[#4a4a4a]'
                }`}
              >
                <Globe2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Nâng cao</span>
              </button>
            </nav>
          </div>

          {/* Right settings panel */}
          <div className="flex-1 min-w-0 bg-[#484848] p-3 sm:p-4 overflow-y-auto flex flex-col gap-3 text-white">
            {tab === 'general' && (
              <>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-[#e6e6e6]">Tên thế giới</span>
                  <input
                    type="text"
                    maxLength={28}
                    value={worldName}
                    onChange={(e) => setWorldName(e.target.value)}
                    placeholder="Thế giới của tôi"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-[#2b2b2b] border-2 border-[#1b1b1b] text-white placeholder:text-[#9a9a9a] focus:outline-none focus:border-white"
                  />
                </label>

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-[#e6e6e6]">Chế độ chơi</span>
                  <div className="grid grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setMode('survival')}
                      className={`py-2 text-xs sm:text-sm font-bold cursor-pointer ${
                        mode === 'survival' ? 'mc-btn-pe-green' : 'mc-btn-pe'
                      }`}
                    >
                      Sinh tồn
                      {mode === 'survival' && (
                        <span className="block mx-auto mt-0.5 w-6 h-0.5 bg-white" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('creative')}
                      className={`py-2 text-xs sm:text-sm font-bold cursor-pointer ${
                        mode === 'creative' ? 'mc-btn-pe-green' : 'mc-btn-pe'
                      }`}
                    >
                      Sáng tạo
                      {mode === 'creative' && (
                        <span className="block mx-auto mt-0.5 w-6 h-0.5 bg-white" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-[#e6e6e6]">Độ khó</span>
                  <div className="grid grid-cols-4">
                    {(
                      [
                        { id: 'peaceful', label: 'Bình yên' },
                        { id: 'easy', label: 'Dễ' },
                        { id: 'normal', label: 'Thường' },
                        { id: 'hard', label: 'Khó' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectDifficulty(opt.id)}
                        className={`py-2 text-[11px] sm:text-xs font-bold cursor-pointer ${
                          difficulty === opt.id ? 'mc-btn-pe-green' : 'mc-btn-pe'
                        }`}
                      >
                        {opt.label}
                        {difficulty === opt.id && (
                          <span className="block mx-auto mt-0.5 w-4 h-0.5 bg-white" aria-hidden="true" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-[#e6e6e6]">Mùa bắt đầu</span>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        { id: 'spring', label: 'Xuân' },
                        { id: 'summer', label: 'Hạ' },
                        { id: 'autumn', label: 'Thu' },
                        { id: 'winter', label: 'Đông' },
                      ] as Array<{ id: Season; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`create-world-season-${opt.id}`}
                        onClick={() => setWorldGenConfig((p) => ({ ...p, startSeason: opt.id }))}
                        className={`py-2 text-[11px] sm:text-xs font-bold cursor-pointer ${
                          worldGenConfig.startSeason === opt.id ? 'mc-btn-pe-green' : 'mc-btn-pe'
                        }`}
                      >
                        {opt.label}
                        {worldGenConfig.startSeason === opt.id && (
                          <span className="block mx-auto mt-0.5 w-4 h-0.5 bg-white" aria-hidden="true" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quick Bot AI toggle card right inside General tab */}
                <div className="flex items-center justify-between gap-2 px-3 py-2.5 bg-[#363636] border-2 border-[#1f1f1f]">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#fde68a] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#f472b6]" />
                      <span>Chơi cùng Bot AI ({botName.trim() || 'Mây'})</span>
                    </div>
                    <div className="text-[11px] text-[#d4d4d4] truncate">
                      {botAppearance.gender === 'female' ? 'Nữ' : 'Nam'} · Đi dạo, trò chuyện, xoa đầu thú cưng &amp; nghe lời khi nhắn tin
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setTab('aibot')}
                      className="mc-btn-pe px-2.5 py-1.5 text-[11px] font-bold cursor-pointer"
                    >
                      Tùy chỉnh
                    </button>
                    <button
                      type="button"
                      data-testid="create-world-aibot-toggle"
                      onClick={() => setBotEnabled((v) => !v)}
                      className={`px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
                        botEnabled ? 'mc-btn-pe-green' : 'mc-btn-pe'
                      }`}
                    >
                      {botEnabled ? 'BẬT' : 'TẮT'}
                    </button>
                  </div>
                </div>
              </>
            )}

            {tab === 'aibot' && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#f9a8d4]">Chơi cùng bạn đồng hành Bot AI</span>
                  <button
                    type="button"
                    onClick={() => setBotEnabled((v) => !v)}
                    className={`px-3 py-1 text-xs font-bold cursor-pointer ${
                      botEnabled ? 'mc-btn-pe-green' : 'mc-btn-pe'
                    }`}
                  >
                    {botEnabled ? 'Đang BẬT' : 'Đang TẮT'}
                  </button>
                </div>

                <BotMiniPreview appearance={botAppearance} name={botName} />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] font-bold text-[#e6e6e6]">Tên Bot AI</span>
                    <input
                      type="text"
                      data-testid="aibot-name-input"
                      maxLength={18}
                      value={botName}
                      onChange={(e) => setBotName(e.target.value)}
                      placeholder="Mây"
                      className="w-full px-2.5 py-1.5 text-xs bg-[#2b2b2b] border-2 border-[#1b1b1b] text-white placeholder:text-[#9a9a9a] focus:outline-none focus:border-[#f472b6]"
                    />
                  </label>

                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-bold text-[#e6e6e6]">Giới tính</span>
                    <div className="grid grid-cols-2">
                      <button
                        type="button"
                        data-testid="aibot-gender-female"
                        onClick={() => handleSelectBotGender('female')}
                        className={`py-1.5 text-xs font-bold cursor-pointer ${
                          botAppearance.gender === 'female' ? 'mc-btn-pe-green' : 'mc-btn-pe'
                        }`}
                      >
                        Nữ (Alex)
                      </button>
                      <button
                        type="button"
                        data-testid="aibot-gender-male"
                        onClick={() => handleSelectBotGender('male')}
                        className={`py-1.5 text-xs font-bold cursor-pointer ${
                          botAppearance.gender === 'male' ? 'mc-btn-pe-green' : 'mc-btn-pe'
                        }`}
                      >
                        Nam (Steve)
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-bold text-[#e6e6e6]">Màu da</span>
                    <div className="flex flex-wrap gap-1">
                      {SKIN_SWATCHES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          aria-label={`Màu da ${c}`}
                          onClick={() => setBotAppearance((p) => ({ ...p, skinTone: c }))}
                          className={`w-6 h-6 border-2 cursor-pointer ${
                            botAppearance.skinTone === c ? 'border-white scale-110' : 'border-[#1f1f1f]'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-bold text-[#e6e6e6]">Màu tóc</span>
                    <div className="flex flex-wrap gap-1">
                      {HAIR_SWATCHES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          aria-label={`Màu tóc ${c}`}
                          onClick={() => setBotAppearance((p) => ({ ...p, hairColor: c }))}
                          className={`w-6 h-6 border-2 cursor-pointer ${
                            botAppearance.hairColor === c ? 'border-white scale-110' : 'border-[#1f1f1f]'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-bold text-[#e6e6e6]">Màu áo</span>
                    <div className="flex flex-wrap gap-1">
                      {SHIRT_SWATCHES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          aria-label={`Màu áo ${c}`}
                          onClick={() => setBotAppearance((p) => ({ ...p, shirtColor: c }))}
                          className={`w-6 h-6 border-2 cursor-pointer ${
                            botAppearance.shirtColor === c ? 'border-white scale-110' : 'border-[#1f1f1f]'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-bold text-[#e6e6e6]">Màu quần</span>
                    <div className="flex flex-wrap gap-1">
                      {PANTS_SWATCHES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          aria-label={`Màu quần ${c}`}
                          onClick={() => setBotAppearance((p) => ({ ...p, pantsColor: c }))}
                          className={`w-6 h-6 border-2 cursor-pointer ${
                            botAppearance.pantsColor === c ? 'border-white scale-110' : 'border-[#1f1f1f]'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold text-[#e6e6e6]">Kiểu tóc</span>
                  <div className="flex flex-wrap gap-1">
                    {HAIR_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setBotAppearance((p) => ({ ...p, hairStyle: opt.id }))}
                        className={`px-2 py-1 text-[11px] font-bold cursor-pointer ${
                          botAppearance.hairStyle === opt.id ? 'mc-btn-pe-green' : 'mc-btn-pe'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold text-[#e6e6e6]">Trang phục</span>
                  <div className="flex flex-wrap gap-1">
                    {OUTFIT_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setBotAppearance((p) => ({ ...p, outfitStyle: opt.id }))}
                        className={`px-2 py-1 text-[11px] font-bold cursor-pointer ${
                          botAppearance.outfitStyle === opt.id ? 'mc-btn-pe-green' : 'mc-btn-pe'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold text-[#e6e6e6]">Phụ kiện</span>
                  <div className="flex flex-wrap gap-1">
                    {ACCESSORY_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setBotAppearance((p) => ({ ...p, accessory: opt.id }))}
                        className={`px-2 py-1 text-[11px] font-bold cursor-pointer ${
                          botAppearance.accessory === opt.id ? 'mc-btn-pe-green' : 'mc-btn-pe'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {tab === 'advanced' && (
              <WorldGenConfigFields
                seed={seed}
                onChangeSeed={setSeed}
                config={worldGenConfig}
                onChangeConfig={setWorldGenConfig}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
