export type AchievementCategory = 'survival' | 'crafting' | 'nature' | 'combat' | 'explore' | 'cozy' | 'season' | 'social';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: AchievementCategory;
}

export const ACHIEVEMENT_STORAGE_KEY = 'khoi_the_gioi_achievements_v1';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_wood',
    title: 'Thợ rừng tập sự',
    description: 'Chặt hoặc thu thập khúc gỗ đầu tiên.',
    icon: '🪵',
    category: 'survival',
  },
  {
    id: 'craft_bench',
    title: 'Bậc thầy chế tạo',
    description: 'Chế tạo thành công Bàn chế tạo.',
    icon: '🛠️',
    category: 'crafting',
  },
  {
    id: 'first_ore',
    title: 'Thợ mỏ khám phá',
    description: 'Đào được quặng khoáng sản đầu tiên.',
    icon: '⛏️',
    category: 'survival',
  },
  {
    id: 'first_smelt',
    title: 'Ngọn lửa rèn đúc',
    description: 'Nung chảy quặng hoặc nướng chín thức ăn.',
    icon: '🔥',
    category: 'crafting',
  },
  {
    id: 'first_fish',
    title: 'Cần thủ kiên nhẫn',
    description: 'Câu được chú cá đầu tiên dưới nước.',
    icon: '🎣',
    category: 'nature',
  },
  {
    id: 'tame_pet',
    title: 'Người bạn trung thành',
    description: 'Thuần hóa thành công một thú cưng.',
    icon: '🐾',
    category: 'nature',
  },
  {
    id: 'first_kill',
    title: 'Chiến binh dũng cảm',
    description: 'Đánh bại quái vật đầu tiên để bảo vệ ngôi làng.',
    icon: '⚔️',
    category: 'combat',
  },
  {
    id: 'enter_nether',
    title: 'Du hành Địa ngục',
    description: 'Bước qua cánh cổng Địa ngục Nether rực lửa.',
    icon: '🌋',
    category: 'explore',
  },
  {
    id: 'cozy_tea',
    title: 'Thưởng trà an nhiên',
    description: 'Đun nước hoặc thưởng thức tách trà ấm áp.',
    icon: '🍵',
    category: 'cozy',
  },
  {
    id: 'chess_master',
    title: 'Kỳ thủ làng quê',
    description: 'Đánh một ván cờ trí tuệ trên Bàn cờ vua.',
    icon: '♟️',
    category: 'cozy',
  },
  {
    id: 'bot_friend',
    title: 'Tri kỷ đồng hành',
    description: 'Tương tác và trò chuyện thân thiết cùng Bot AI.',
    icon: '💛',
    category: 'social',
  },
  {
    id: 'winter_noel',
    title: 'Giáng sinh ấm áp',
    description: 'Ngắm nông thôn trang trí rực rỡ Noel vào mùa Đông.',
    icon: '🎄',
    category: 'season',
  },
  {
    id: 'tet_festival',
    title: 'Đêm hội Xuân sum vầy',
    description: 'Tham gia đêm Tết cùng dân làng uống trà & chơi trò dân gian.',
    icon: '🏮',
    category: 'season',
  },
  {
    id: 'builder',
    title: 'Kiến trúc sư tí hon',
    description: 'Đặt nội thất trang trí hoặc xây dựng công trình của riêng bạn.',
    icon: '🏡',
    category: 'crafting',
  },
  {
    id: 'explorer',
    title: 'Nhà thám hiểm',
    description: 'Khám phá hoặc giao dịch tại các ngôi làng trên bản đồ.',
    icon: '🧭',
    category: 'explore',
  },
];

const ACHIEVEMENT_MAP = new Map<string, AchievementDef>(ACHIEVEMENTS.map((a) => [a.id, a]));

export function getAchievementById(id: string): AchievementDef | undefined {
  return ACHIEVEMENT_MAP.get(id);
}

export function unlockAchievementInList(
  currentIds: readonly string[],
  achievementId: string
): { next: string[]; unlocked: AchievementDef | null } {
  const def = ACHIEVEMENT_MAP.get(achievementId);
  if (!def) {
    return { next: [...currentIds], unlocked: null };
  }
  if (currentIds.includes(achievementId)) {
    return { next: [...currentIds], unlocked: null };
  }
  return {
    next: [...currentIds, achievementId],
    unlocked: def,
  };
}

export function loadUnlockedAchievements(storage?: Storage): string[] {
  const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
  if (!store) return [];
  try {
    const raw = store.getItem(ACHIEVEMENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string' && ACHIEVEMENT_MAP.has(id));
  } catch {
    return [];
  }
}

export function saveUnlockedAchievements(ids: readonly string[], storage?: Storage): void {
  const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
  if (!store) return;
  try {
    const valid = Array.from(new Set(ids)).filter((id) => ACHIEVEMENT_MAP.has(id));
    store.setItem(ACHIEVEMENT_STORAGE_KEY, JSON.stringify(valid));
  } catch {
    // ignore storage quota errors
  }
}
