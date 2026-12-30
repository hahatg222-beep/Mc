import { Season, WeatherType, WorldGenConfig } from '../game/types';

interface WorldGenConfigFieldsProps {
  seed: string;
  onChangeSeed: (next: string) => void;
  config: WorldGenConfig;
  onChangeConfig: (updater: (prev: WorldGenConfig) => WorldGenConfig) => void;
}

export function WorldGenConfigFields({
  seed,
  onChangeSeed,
  config,
  onChangeConfig,
}: WorldGenConfigFieldsProps) {
  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span className="text-xs font-bold text-[#e6e6e6]">Hạt giống thế giới (Seed)</span>
        <input
          type="text"
          maxLength={24}
          value={seed}
          onChange={(e) => onChangeSeed(e.target.value)}
          placeholder="Bỏ trống = ngẫu nhiên"
          className="w-full px-3 py-2 text-xs sm:text-sm bg-[#2b2b2b] border-2 border-[#1b1b1b] text-white placeholder:text-[#9a9a9a] focus:outline-none focus:border-white"
        />
      </label>

      <div className="h-px bg-[#5e5e5e]" />
      <div className="text-xs font-bold text-[#fde047] uppercase tracking-wider">Tùy chỉnh bản đồ</div>

      <div className="flex flex-col gap-1">
        <span className="text-[11px] font-bold text-[#e6e6e6]">Địa hình</span>
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { id: 'flat', label: 'Phẳng' },
              { id: 'normal', label: 'Cân đối' },
              { id: 'hilly', label: 'Đồi núi' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              data-testid={`worldgen-terrain-${opt.id}`}
              onClick={() => onChangeConfig((p) => ({ ...p, terrainRoughness: opt.id }))}
              className={`py-1.5 text-[11px] font-bold cursor-pointer ${
                config.terrainRoughness === opt.id ? 'mc-btn-pe-green' : 'mc-btn-pe'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-[11px] font-bold text-[#e6e6e6]">Mật độ cây xanh</span>
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { id: 'sparse', label: 'Thưa' },
              { id: 'normal', label: 'Vừa' },
              { id: 'dense', label: 'Rậm rạp' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              data-testid={`worldgen-trees-${opt.id}`}
              onClick={() => onChangeConfig((p) => ({ ...p, treeDensity: opt.id }))}
              className={`py-1.5 text-[11px] font-bold cursor-pointer ${
                config.treeDensity === opt.id ? 'mc-btn-pe-green' : 'mc-btn-pe'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-[11px] font-bold text-[#e6e6e6]">Mực nước &amp; đại dương</span>
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { id: 'low', label: 'Thấp' },
              { id: 'normal', label: 'Vừa' },
              { id: 'high', label: 'Cao' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              data-testid={`worldgen-water-${opt.id}`}
              onClick={() => onChangeConfig((p) => ({ ...p, waterLevel: opt.id }))}
              className={`py-1.5 text-[11px] font-bold cursor-pointer ${
                config.waterLevel === opt.id ? 'mc-btn-pe-green' : 'mc-btn-pe'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-bold text-[#e6e6e6]">Khoáng sản</span>
          <div className="grid grid-cols-2 gap-1">
            {(
              [
                { id: 'normal', label: 'Thường' },
                { id: 'rich', label: 'Dồi dào' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`worldgen-ore-${opt.id}`}
                onClick={() => onChangeConfig((p) => ({ ...p, oreRichness: opt.id }))}
                className={`py-1.5 text-[11px] font-bold cursor-pointer ${
                  config.oreRichness === opt.id ? 'mc-btn-pe-green' : 'mc-btn-pe'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-bold text-[#e6e6e6]">Làng mạc</span>
          <div className="grid grid-cols-2 gap-1">
            {(
              [
                { id: 'normal', label: 'Chuẩn' },
                { id: 'many', label: 'Nhiều' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`worldgen-village-${opt.id}`}
                onClick={() => onChangeConfig((p) => ({ ...p, villageFrequency: opt.id }))}
                className={`py-1.5 text-[11px] font-bold cursor-pointer ${
                  config.villageFrequency === opt.id ? 'mc-btn-pe-green' : 'mc-btn-pe'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-[11px] font-bold text-[#e6e6e6]">Mùa bắt đầu</span>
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
              data-testid={`worldgen-season-${opt.id}`}
              onClick={() => onChangeConfig((p) => ({ ...p, startSeason: opt.id }))}
              className={`py-1.5 text-[11px] font-bold cursor-pointer ${
                config.startSeason === opt.id ? 'mc-btn-pe-green' : 'mc-btn-pe'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-[11px] font-bold text-[#e6e6e6]">Thời tiết bắt đầu</span>
        <div className="grid grid-cols-4 gap-1">
          {(
            [
              { id: 'clear', label: 'Quang đãng' },
              { id: 'rain', label: 'Mưa' },
              { id: 'thunder', label: 'Mưa dông' },
              { id: 'snow', label: 'Tuyết rơi' },
            ] as Array<{ id: WeatherType; label: string }>
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              data-testid={`worldgen-weather-${opt.id}`}
              onClick={() => onChangeConfig((p) => ({ ...p, startWeather: opt.id }))}
              className={`py-1.5 text-[10px] sm:text-[11px] font-bold cursor-pointer ${
                (config.startWeather ?? 'clear') === opt.id ? 'mc-btn-pe-green' : 'mc-btn-pe'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
