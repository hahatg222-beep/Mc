import {
  idbDeleteCustomDisc,
  idbDeleteMusicBoxTrack,
  idbDeletePlaylistDisc,
  idbLoadAllCustomDiscs,
  idbLoadAllMusicBoxTracks,
  idbLoadAllPlaylistDiscs,
  idbSaveCustomDisc,
  idbSaveMusicBoxTrack,
  idbSavePlaylistDisc,
} from './saveStorage';

/**
 * Audio system combining:
 * - Procedural Web Audio API environmental/ambient audio (rain, wind, thunder, cave hum/drips/pebbles,
 *   water/lava flow, gentle splashes) + player hurt SFX.
 * - 8 switchable music discs selectable in Settings, with automatic advance to the next disc
 *   and optional local MP3 file overrides saved in IndexedDB.
 */

export type SynthDiscMode =
  | 'subwoofer_lullaby'
  | 'moog_city'
  | 'haggstrom'
  | 'minecraft'
  | 'mice_on_venus'
  | 'sweden'
  | 'miniworld2018'
  | 'moog_city_2'
  | 'my_love_music'
  | 'disc_13'
  | 'disc_cat'
  | 'disc_blocks'
  | 'disc_chirp'
  | 'disc_far'
  | 'disc_mall'
  | 'disc_mellohi'
  | 'disc_stal'
  | 'disc_strad'
  | 'disc_ward'
  | 'disc_11'
  | 'disc_wait'
  | 'disc_pigstep'
  | 'disc_otherside'
  | 'disc_relic';

export interface MusicDiscInfo {
  id: string;
  title: string;
  artist: string;
  url: string;
  color: string;
  synthMode?: SynthDiscMode;
  synthDurationSec?: number;
  isCustom?: boolean;
  fileName?: string;
}

export interface MusicPlayerState {
  enabled: boolean;
  playing: boolean;
  discIndex: number;
  volume: number; // 0..1
  autoNext: boolean;
}

export const MUSIC_DISCS: readonly MusicDiscInfo[] = [
  { id: 'subwoofer_lullaby', title: '03. Subwoofer Lullaby', artist: 'C418', url: '/assets/aistudio/03._Subwoofer_Lullaby_4b4c0449.mp3', color: '#60a5fa' },
  { id: 'moog_city', title: '06. Moog City', artist: 'C418', url: '/assets/aistudio/06._Moog_City_48043307.mp3', color: '#fbbf24' },
  { id: 'haggstrom', title: '07. Haggstrom', artist: 'C418', url: '/assets/aistudio/07._Haggstrom_7b439ee4.mp3', color: '#34d399' },
  { id: 'minecraft', title: '08. Minecraft', artist: 'C418', url: '/assets/aistudio/08._Minecraft_79a6d571.mp3', color: '#4ade80' },
  { id: 'mice_on_venus', title: '11. Mice on Venus', artist: 'C418', url: '/assets/aistudio/11._Mice_on_Venus_8d8e611e.mp3', color: '#a78bfa' },
  { id: 'sweden', title: '18. Sweden', artist: 'C418', url: '/assets/aistudio/18._Sweden_f5b9e13e.mp3', color: '#38bdf8' },
  { id: 'miniworld2018', title: 'Mini World 2018', artist: 'Mini World OST', url: '/assets/aistudio/miniworld2018_86616d32.mp3', color: '#f472b6' },
  { id: 'moog_city_2', title: 'Moog City 2', artist: 'C418', url: '/assets/aistudio/moogcity2_760ff7b4.mp3', color: '#fb923c' },
  { id: 'my_love_music', title: 'My Love Music', artist: 'Bonus Disc', url: '/assets/aistudio/MyLoveMusic_74b6701d.mp3', color: '#fb7185' },
];

export interface MusicBoxTrackInfo {
  id: string;
  title: string;
  url: string;
  color: string;
  discItemId?: string;
  isCustom?: boolean;
  fileName?: string;
}

export interface MusicBoxState {
  playing: boolean;
  trackIndex: number;
  distanceGain: number; // 0..1
  posX: number | null;
  posY: number | null;
}

export interface HeadphoneState {
  playing: boolean;
  trackIndex: number;
}

export const MUSIC_BOX_TRACKS: readonly MusicBoxTrackInfo[] = [
  {
    id: 'nguoi_am_phu',
    title: 'Người âm phủ',
    url: '/assets/aistudio/Ng__i__m_ph__174bbe05.m4a',
    color: '#a78bfa',
    discItemId: 'disc_nguoi_am_phu',
  },
  {
    id: 'lan_hen_ho_dau_tien',
    title: 'Lần hẹn hò đầu tiên',
    url: '/assets/aistudio/L_n_h_n_h____u_ti_n_b037dc83.m4a',
    color: '#f472b6',
    discItemId: 'disc_lan_hen_ho_dau_tien',
  },
  {
    id: 'nang_co_mang_em_ve',
    title: 'Nắng có mang em về',
    url: '/assets/aistudio/N_ng_c__mang_em_v__b645ec6d.m4a',
    color: '#fbbf24',
    discItemId: 'disc_nang_co_mang_em_ve',
  },
  {
    id: 'ai_dua_em_ve',
    title: 'Ai đưa em về',
    url: '/assets/aistudio/Ai___a_e_v__ec636679.m4a',
    color: '#38bdf8',
    discItemId: 'disc_ai_dua_em_ve',
  },
  {
    id: 'airplane_mode',
    title: 'Airplane mode',
    url: '/assets/aistudio/Airplane_mode_f1fd742a.m4a',
    color: '#34d399',
  },
  {
    id: 'crazy',
    title: 'Crazy',
    url: '/assets/aistudio/crazy_1af813b9.m4a',
    color: '#fb7185',
  },
  {
    id: 'night_dance',
    title: 'Night Dance',
    url: '/assets/aistudio/Night_Dance_a34ca8e7.m4a',
    color: '#818cf8',
  },
  {
    id: 'ngung_lam_ban',
    title: 'Ngưng làm bạn',
    url: '/assets/aistudio/Ng_ng_l_m_b_n_97d56c18.m4a',
    color: '#f472b6',
  },
  {
    id: 'want_you',
    title: 'Want You',
    url: '/assets/aistudio/want_you_33a68bbb.m4a',
    color: '#38bdf8',
  },
  {
    id: 'this_is_falling_in_love',
    title: 'This Is Falling In Love',
    url: '/assets/aistudio/this_is_falling_in_love_0e184fa1.m4a',
    color: '#fb923c',
  },
  {
    id: 'side_to_side',
    title: 'Side To Side',
    url: '/assets/aistudio/side_to_side_e5d3a2ae.m4a',
    color: '#2dd4bf',
  },
];

function computeBoxAttenuation(px: number, py: number, bx: number, by: number, fullDist = 4, maxDist = 26): number {
  const d = Math.hypot(px - bx, py - by);
  if (d <= fullDist) return 1;
  if (d >= maxDist) return 0;
  const t = 1 - (d - fullDist) / (maxDist - fullDist);
  return Math.max(0, Math.min(1, t * t));
}

export function getNextMusicDiscIndex(currentIndex: number, total = MUSIC_DISCS.length): number {
  if (total <= 0) return 0;
  return (((Math.floor(currentIndex) + 1) % total) + total) % total;
}

export function getPrevMusicDiscIndex(currentIndex: number, total = MUSIC_DISCS.length): number {
  if (total <= 0) return 0;
  return (((Math.floor(currentIndex) - 1) % total) + total) % total;
}

const MUSIC_SETTINGS_KEY = 'khoi_the_gioi_music_v1';
const DELETED_DEFAULT_DISCS_KEY = 'khoi_the_gioi_deleted_discs_v2';
const CUSTOM_DISC_COLORS = ['#38bdf8', '#a78bfa', '#f472b6', '#34d399', '#fbbf24', '#fb7185', '#60a5fa', '#2dd4bf'];

class AmbientAudio {
  muted = false;
  userActivated = false;
  private ctx: AudioContext | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private warmNoiseBuf: AudioBuffer | null = null;
  private sfxBus: AudioNode | null = null;
  private mountainWindNoise: AudioBufferSourceNode | null = null;
  private mountainWindFilter: BiquadFilterNode | null = null;
  private mountainWindLfo: OscillatorNode | null = null;
  private mountainWindGain: GainNode | null = null;
  private mountainWindActive = false;

  // Dynamic music player state (built-in + unlimited user custom discs)
  private musicEl: HTMLAudioElement | null = null;
  private musicEnabled = true;
  private musicPlaying = false;
  private discIndex = 0;
  private musicVolume = 0.55;
  private autoNext = true;
  private musicListeners = new Set<(state: MusicPlayerState) => void>();
  private synthTimer: ReturnType<typeof setInterval> | null = null;
  private synthStep = 0;
  private customDiscUrls = new Map<number, string>();
  private customDiscNames = new Map<number, string>();
  private playlistDiscs: MusicDiscInfo[] = [];
  private deletedDefaultIds = new Set<string>();

  // Spatial Music Box (Hộp nhạc) playback state — completely independent from Headphones
  private musicBoxEl: HTMLAudioElement | null = null;
  private musicBoxPlaying = false;
  private musicBoxTrackIndex = 0;
  private musicBoxPos: { x: number; y: number } | null = null;
  private musicBoxDistanceGain = 1;
  private resumeBgmAfterExternal = false;

  // Personal Headphones (Tai nghe) playback state — completely independent from Music Box
  private headphoneEl: HTMLAudioElement | null = null;
  private headphonePlaying = false;
  private headphoneTrackIndex = 0;

  // User-uploaded custom Music Box tracks (shared cleanly across Music Box & Headphones)
  private customMusicBoxTracks: MusicBoxTrackInfo[] = [];

  constructor() {
    this.loadDeletedDefaults();
    this.loadMusicPrefs();
    void this.restoreCustomDiscs();
    void this.restoreCustomMusicBoxTracks();
    if (typeof window !== 'undefined') {
      const unlock = () => {
        this.userActivated = true;
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', unlock);
        window.removeEventListener('touchstart', unlock);
      };
      window.addEventListener('pointerdown', unlock, { passive: true });
      window.addEventListener('keydown', unlock, { passive: true });
      window.addEventListener('touchstart', unlock, { passive: true });
    }
  }

  private loadMusicPrefs() {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(MUSIC_SETTINGS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<{
        enabled: boolean;
        discIndex: number;
        volume: number;
        autoNext: boolean;
      }>;
      if (typeof parsed.enabled === 'boolean') this.musicEnabled = parsed.enabled;
      if (typeof parsed.autoNext === 'boolean') this.autoNext = parsed.autoNext;
      if (typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)) {
        this.musicVolume = Math.max(0, Math.min(1, parsed.volume));
      }
      if (typeof parsed.discIndex === 'number' && Number.isFinite(parsed.discIndex)) {
        this.discIndex = MUSIC_DISCS.length > 0
          ? Math.max(0, Math.min(MUSIC_DISCS.length - 1, Math.floor(parsed.discIndex)))
          : Math.max(0, Math.floor(parsed.discIndex));
      }
    } catch {
      // ignore storage errors
    }
  }

  private saveMusicPrefs() {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        MUSIC_SETTINGS_KEY,
        JSON.stringify({
          enabled: this.musicEnabled,
          discIndex: this.discIndex,
          volume: this.musicVolume,
          autoNext: this.autoNext,
        })
      );
    } catch {
      // ignore storage errors
    }
  }

  private emitMusicChange() {
    const snap = this.getMusicState();
    for (const cb of this.musicListeners) {
      try {
        cb(snap);
      } catch {
        // ignore listener failure
      }
    }
  }

  onMusicChange(cb: (state: MusicPlayerState) => void): () => void {
    this.musicListeners.add(cb);
    return () => {
      this.musicListeners.delete(cb);
    };
  }

  getMusicState(): MusicPlayerState {
    return {
      enabled: this.musicEnabled,
      playing: this.musicPlaying,
      discIndex: this.discIndex,
      volume: this.musicVolume,
      autoNext: this.autoNext,
    };
  }

  private loadDeletedDefaults() {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(DELETED_DEFAULT_DISCS_KEY);
      if (!raw) return;
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        this.deletedDefaultIds = new Set(arr.filter((v): v is string => typeof v === 'string'));
      }
    } catch {
      // ignore storage errors
    }
  }

  private saveDeletedDefaults() {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        DELETED_DEFAULT_DISCS_KEY,
        JSON.stringify(Array.from(this.deletedDefaultIds))
      );
    } catch {
      // ignore storage errors
    }
  }

  getDeletedDefaultCount(): number {
    return this.deletedDefaultIds.size;
  }

  getActivePlaylist(): MusicDiscInfo[] {
    const defaults = MUSIC_DISCS.filter((d) => !this.deletedDefaultIds.has(d.id));
    return [...defaults, ...this.playlistDiscs];
  }

  getMusicBoxTracks(): MusicBoxTrackInfo[] {
    return [...MUSIC_BOX_TRACKS, ...this.customMusicBoxTracks];
  }

  private async restoreCustomMusicBoxTracks() {
    if (typeof window === 'undefined' || typeof URL === 'undefined') return;
    const rows = await idbLoadAllMusicBoxTracks();
    const restored: MusicBoxTrackInfo[] = [];
    for (const row of rows) {
      try {
        const blob = new Blob([row.data], { type: row.mimeType || 'audio/mpeg' });
        const url = URL.createObjectURL(blob);
        restored.push({
          id: row.id,
          title: row.title,
          color: row.color,
          url,
          isCustom: true,
          fileName: row.name,
        });
      } catch {
        // ignore broken blob
      }
    }
    this.customMusicBoxTracks = restored;
    const total = this.getMusicBoxTracks().length;
    if (total > 0) {
      if (this.musicBoxTrackIndex >= total) this.musicBoxTrackIndex = 0;
      if (this.headphoneTrackIndex >= total) this.headphoneTrackIndex = 0;
    }
    this.emitMusicChange();
  }

  async addCustomMusicBoxFiles(
    files: FileList | File[],
    boxX: number | null = null,
    boxY: number | null = null
  ): Promise<number> {
    const arr = Array.from(files);
    let added = 0;
    let firstNewIdx = -1;
    for (let i = 0; i < arr.length; i++) {
      const file = arr[i];
      if (!file) continue;
      const buf = await file.arrayBuffer();
      const id = `mb_custom_${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${i}`;
      const cleanTitle =
        file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() ||
        `Nhạc hộp ${this.customMusicBoxTracks.length + 1}`;
      const color = CUSTOM_DISC_COLORS[(this.customMusicBoxTracks.length + i) % CUSTOM_DISC_COLORS.length];
      await idbSaveMusicBoxTrack({
        id,
        title: cleanTitle,
        color,
        name: file.name,
        mimeType: file.type || 'audio/mpeg',
        data: buf,
        createdAt: Date.now() + i,
      });
      const blob = new Blob([buf], { type: file.type || 'audio/mpeg' });
      const url = URL.createObjectURL(blob);
      this.customMusicBoxTracks.push({
        id,
        title: cleanTitle,
        color,
        url,
        isCustom: true,
        fileName: file.name,
      });
      if (firstNewIdx === -1) {
        firstNewIdx = this.getMusicBoxTracks().length - 1;
      }
      added++;
    }
    if (added > 0 && firstNewIdx >= 0) {
      if (boxX !== null && boxY !== null) {
        this.playMusicBoxTrack(firstNewIdx, boxX, boxY);
      } else {
        this.musicBoxTrackIndex = firstNewIdx;
        this.emitMusicChange();
      }
    } else {
      this.emitMusicChange();
    }
    return added;
  }

  async deleteCustomMusicBoxTrack(id: string): Promise<void> {
    const prevList = this.getMusicBoxTracks();
    const removeIdx = prevList.findIndex((t) => t.id === id && t.isCustom);
    if (removeIdx < 0) return;

    const wasBoxPlaying = this.musicBoxPlaying && this.musicBoxTrackIndex === removeIdx;
    const wasHpPlaying = this.headphonePlaying && this.headphoneTrackIndex === removeIdx;

    const customIdx = this.customMusicBoxTracks.findIndex((t) => t.id === id);
    if (customIdx >= 0) {
      const oldUrl = this.customMusicBoxTracks[customIdx].url;
      if (oldUrl.startsWith('blob:')) URL.revokeObjectURL(oldUrl);
      this.customMusicBoxTracks.splice(customIdx, 1);
    }
    await idbDeleteMusicBoxTrack(id);

    const nextTotal = this.getMusicBoxTracks().length;
    if (this.musicBoxTrackIndex >= nextTotal) {
      this.musicBoxTrackIndex = Math.max(0, nextTotal - 1);
    } else if (removeIdx < this.musicBoxTrackIndex) {
      this.musicBoxTrackIndex = Math.max(0, this.musicBoxTrackIndex - 1);
    }
    if (this.headphoneTrackIndex >= nextTotal) {
      this.headphoneTrackIndex = Math.max(0, nextTotal - 1);
    } else if (removeIdx < this.headphoneTrackIndex) {
      this.headphoneTrackIndex = Math.max(0, this.headphoneTrackIndex - 1);
    }

    if (wasBoxPlaying) {
      if (nextTotal > 0) {
        this.playMusicBoxTrack(this.musicBoxTrackIndex, this.musicBoxPos?.x ?? null, this.musicBoxPos?.y ?? null);
      } else {
        this.stopMusicBox(true);
      }
    }
    if (wasHpPlaying) {
      if (nextTotal > 0) {
        this.playHeadphoneTrack(this.headphoneTrackIndex);
      } else {
        this.stopHeadphoneMusic(true);
      }
    }
    this.emitMusicChange();
  }

  private async restoreCustomDiscs() {
    if (typeof window === 'undefined' || typeof URL === 'undefined') return;
    const rows = await idbLoadAllCustomDiscs();
    for (const row of rows) {
      try {
        const blob = new Blob([row.data], { type: row.mimeType || 'audio/mpeg' });
        const url = URL.createObjectURL(blob);
        this.customDiscUrls.set(row.discIndex, url);
        this.customDiscNames.set(row.discIndex, row.name);
      } catch {
        // ignore broken blob
      }
    }
    const extraRows = await idbLoadAllPlaylistDiscs();
    const restored: MusicDiscInfo[] = [];
    for (const row of extraRows) {
      try {
        const blob = new Blob([row.data], { type: row.mimeType || 'audio/mpeg' });
        const url = URL.createObjectURL(blob);
        restored.push({
          id: row.id,
          title: row.title,
          artist: row.artist,
          color: row.color,
          url,
          isCustom: true,
          fileName: row.name,
        });
      } catch {
        // ignore broken blob
      }
    }
    this.playlistDiscs = restored;
    const list = this.getActivePlaylist();
    if (list.length > 0 && this.discIndex >= list.length) {
      this.discIndex = 0;
    }
    this.emitMusicChange();
  }

  getCustomDiscName(discIndex: number): string | null {
    const list = this.getActivePlaylist();
    const disc = list[discIndex];
    if (!disc) return null;
    if (disc.isCustom) return disc.fileName ?? disc.title;
    const defaultIdx = MUSIC_DISCS.findIndex((d) => d.id === disc.id);
    if (defaultIdx >= 0) return this.customDiscNames.get(defaultIdx) ?? null;
    return null;
  }

  async addCustomDiscFiles(files: FileList | File[]): Promise<number> {
    const arr = Array.from(files);
    let added = 0;
    let firstNewIdx = -1;
    for (let i = 0; i < arr.length; i++) {
      const file = arr[i];
      if (!file) continue;
      const buf = await file.arrayBuffer();
      const id = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${i}`;
      const cleanTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() || `Nhạc ${this.playlistDiscs.length + 1}`;
      const color = CUSTOM_DISC_COLORS[(this.playlistDiscs.length + i) % CUSTOM_DISC_COLORS.length];
      await idbSavePlaylistDisc({
        id,
        title: cleanTitle,
        artist: 'MP3 của bạn',
        color,
        name: file.name,
        mimeType: file.type || 'audio/mpeg',
        data: buf,
        createdAt: Date.now() + i,
      });
      const blob = new Blob([buf], { type: file.type || 'audio/mpeg' });
      const url = URL.createObjectURL(blob);
      this.playlistDiscs.push({
        id,
        title: cleanTitle,
        artist: 'MP3 của bạn',
        color,
        url,
        isCustom: true,
        fileName: file.name,
      });
      if (firstNewIdx === -1) {
        firstNewIdx = this.getActivePlaylist().length - 1;
      }
      added++;
    }
    if (added > 0 && firstNewIdx >= 0) {
      this.playMusicDisc(firstNewIdx, this.userActivated);
    } else {
      this.emitMusicChange();
    }
    return added;
  }

  async deleteDiscById(id: string): Promise<void> {
    const prevList = this.getActivePlaylist();
    const removeIdx = prevList.findIndex((d) => d.id === id);
    if (removeIdx < 0) return;

    const target = prevList[removeIdx];
    const wasPlaying = this.musicPlaying && this.discIndex === removeIdx;

    if (target.isCustom) {
      const idx = this.playlistDiscs.findIndex((d) => d.id === id);
      if (idx >= 0) {
        const oldUrl = this.playlistDiscs[idx].url;
        if (oldUrl.startsWith('blob:')) URL.revokeObjectURL(oldUrl);
        this.playlistDiscs.splice(idx, 1);
      }
      await idbDeletePlaylistDisc(id);
    } else {
      this.deletedDefaultIds.add(id);
      this.saveDeletedDefaults();
    }

    const nextList = this.getActivePlaylist();
    if (nextList.length === 0) {
      this.stopSynthMusic();
      if (this.musicEl) this.musicEl.pause();
      this.musicPlaying = false;
      this.discIndex = 0;
      this.saveMusicPrefs();
      this.emitMusicChange();
      return;
    }

    if (this.discIndex >= nextList.length) {
      this.discIndex = nextList.length - 1;
    } else if (removeIdx < this.discIndex) {
      this.discIndex = Math.max(0, this.discIndex - 1);
    }
    this.saveMusicPrefs();
    if (wasPlaying) {
      this.playMusicDisc(this.discIndex, true);
    } else {
      this.emitMusicChange();
    }
  }

  restoreDefaultDiscs() {
    this.deletedDefaultIds.clear();
    this.saveDeletedDefaults();
    this.emitMusicChange();
  }

  async setCustomDiscFile(discIndex: number, file: File): Promise<void> {
    const list = this.getActivePlaylist();
    const target = list[discIndex];
    const defaultIdx = target && !target.isCustom ? MUSIC_DISCS.findIndex((d) => d.id === target.id) : -1;
    if (defaultIdx < 0) {
      await this.addCustomDiscFiles([file]);
      return;
    }
    const buf = await file.arrayBuffer();
    await idbSaveCustomDisc({
      discIndex: defaultIdx,
      name: file.name,
      mimeType: file.type || 'audio/mpeg',
      data: buf,
    });
    const oldUrl = this.customDiscUrls.get(defaultIdx);
    if (oldUrl) URL.revokeObjectURL(oldUrl);
    const url = URL.createObjectURL(new Blob([buf], { type: file.type || 'audio/mpeg' }));
    this.customDiscUrls.set(defaultIdx, url);
    this.customDiscNames.set(defaultIdx, file.name);
    this.playMusicDisc(discIndex, true);
  }

  async clearCustomDiscFile(discIndex: number): Promise<void> {
    const list = this.getActivePlaylist();
    const target = list[discIndex];
    if (!target) return;
    if (target.isCustom) {
      await this.deleteDiscById(target.id);
      return;
    }
    const defaultIdx = MUSIC_DISCS.findIndex((d) => d.id === target.id);
    if (defaultIdx < 0) return;
    const oldUrl = this.customDiscUrls.get(defaultIdx);
    if (oldUrl) URL.revokeObjectURL(oldUrl);
    this.customDiscUrls.delete(defaultIdx);
    this.customDiscNames.delete(defaultIdx);
    await idbDeleteCustomDisc(defaultIdx);
    if (this.discIndex === discIndex && this.musicPlaying) {
      this.playMusicDisc(discIndex, true);
    } else {
      this.emitMusicChange();
    }
  }

  private stopSynthMusic() {
    if (this.synthTimer) {
      clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
  }

  private playSynthNote(freq: number, duration: number, gain: number, type: OscillatorType, attack = 0.03) {
    const ctx = this.ensureCtx();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(Math.max(0.0005, gain), now + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  private startSynthMusic(mode: SynthDiscMode, maxSeconds: number) {
    this.stopSynthMusic();
    this.synthStep = 0;

    const presets: Record<SynthDiscMode, { stepMs: number; chords: number[][]; lead: number[]; wave: OscillatorType }> = {
      subwoofer_lullaby: {
        stepMs: 620,
        chords: [
          [130.81, 196.0, 246.94, 293.66],
          [146.83, 220.0, 261.63, 329.63],
          [110.0, 164.81, 220.0, 246.94],
          [174.61, 220.0, 261.63, 329.63],
        ],
        lead: [392.0, 329.63, 293.66, 246.94, 261.63, 329.63, 392.0, 440.0],
        wave: 'sine',
      },
      moog_city: {
        stepMs: 460,
        chords: [
          [164.81, 246.94, 329.63, 392.0],
          [130.81, 196.0, 246.94, 329.63],
          [146.83, 220.0, 293.66, 369.99],
          [123.47, 185.0, 246.94, 293.66],
        ],
        lead: [493.88, 587.33, 659.25, 587.33, 493.88, 440.0, 392.0, 493.88],
        wave: 'triangle',
      },
      haggstrom: {
        stepMs: 560,
        chords: [
          [174.61, 261.63, 329.63, 392.0],
          [146.83, 220.0, 261.63, 349.23],
          [130.81, 196.0, 246.94, 329.63],
          [196.0, 246.94, 293.66, 392.0],
        ],
        lead: [523.25, 587.33, 659.25, 523.25, 440.0, 523.25, 392.0, 440.0],
        wave: 'sine',
      },
      minecraft: {
        stepMs: 680,
        chords: [
          [130.81, 196.0, 261.63, 329.63],
          [110.0, 164.81, 220.0, 261.63],
          [174.61, 220.0, 261.63, 349.23],
          [196.0, 246.94, 293.66, 392.0],
        ],
        lead: [523.25, 392.0, 329.63, 261.63, 293.66, 329.63, 392.0, 523.25],
        wave: 'sine',
      },
      sweden: {
        stepMs: 720,
        chords: [
          [146.83, 220.0, 293.66, 369.99],
          [196.0, 246.94, 293.66, 392.0],
          [164.81, 220.0, 246.94, 329.63],
          [110.0, 164.81, 220.0, 293.66],
        ],
        lead: [587.33, 493.88, 440.0, 369.99, 440.0, 493.88, 587.33, 659.25],
        wave: 'sine',
      },
      mice_on_venus: {
        stepMs: 640,
        chords: [
          [110.0, 164.81, 220.0, 261.63],
          [174.61, 220.0, 261.63, 349.23],
          [130.81, 196.0, 261.63, 329.63],
          [146.83, 220.0, 293.66, 349.23],
        ],
        lead: [440.0, 523.25, 587.33, 523.25, 440.0, 392.0, 329.63, 392.0],
        wave: 'sine',
      },
      moog_city_2: {
        stepMs: 420,
        chords: [
          [130.81, 196.0, 246.94, 329.63],
          [110.0, 164.81, 220.0, 261.63],
          [174.61, 220.0, 261.63, 349.23],
          [146.83, 220.0, 293.66, 392.0],
        ],
        lead: [523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 440.0, 523.25],
        wave: 'triangle',
      },
      my_love_music: {
        stepMs: 520,
        chords: [
          [146.83, 220.0, 293.66, 349.23],
          [116.54, 174.61, 233.08, 293.66],
          [130.81, 196.0, 261.63, 329.63],
          [110.0, 164.81, 220.0, 277.18],
        ],
        lead: [587.33, 659.25, 698.46, 587.33, 523.25, 587.33, 440.0, 392.0],
        wave: 'sine',
      },
      miniworld2018: {
        stepMs: 490,
        chords: [
          [196.0, 246.94, 293.66, 392.0],
          [164.81, 196.0, 246.94, 329.63],
          [130.81, 164.81, 196.0, 261.63],
          [146.83, 185.0, 220.0, 293.66],
        ],
        lead: [587.33, 659.25, 783.99, 659.25, 587.33, 493.88, 523.25, 587.33],
        wave: 'triangle',
      },
      disc_13: {
        stepMs: 780,
        chords: [
          [110.0, 130.81, 164.81, 207.65],
          [103.83, 130.81, 155.56, 196.0],
          [98.0, 123.47, 146.83, 185.0],
          [110.0, 138.59, 164.81, 220.0],
        ],
        lead: [329.63, 311.13, 293.66, 261.63, 246.94, 277.18, 261.63, 220.0],
        wave: 'sine',
      },
      disc_cat: {
        stepMs: 410,
        chords: [
          [146.83, 220.0, 261.63, 329.63],
          [174.61, 220.0, 261.63, 349.23],
          [130.81, 196.0, 246.94, 329.63],
          [196.0, 246.94, 293.66, 392.0],
        ],
        lead: [523.25, 587.33, 659.25, 783.99, 659.25, 523.25, 587.33, 440.0],
        wave: 'triangle',
      },
      disc_blocks: {
        stepMs: 440,
        chords: [
          [130.81, 196.0, 261.63, 329.63],
          [146.83, 220.0, 293.66, 349.23],
          [164.81, 246.94, 329.63, 392.0],
          [174.61, 220.0, 261.63, 349.23],
        ],
        lead: [659.25, 523.25, 587.33, 659.25, 783.99, 659.25, 523.25, 493.88],
        wave: 'triangle',
      },
      disc_chirp: {
        stepMs: 480,
        chords: [
          [174.61, 220.0, 261.63, 329.63],
          [196.0, 246.94, 293.66, 392.0],
          [164.81, 196.0, 246.94, 329.63],
          [146.83, 220.0, 261.63, 349.23],
        ],
        lead: [698.46, 659.25, 587.33, 523.25, 587.33, 659.25, 698.46, 783.99],
        wave: 'sine',
      },
      disc_far: {
        stepMs: 560,
        chords: [
          [130.81, 196.0, 246.94, 329.63],
          [174.61, 220.0, 261.63, 349.23],
          [110.0, 164.81, 220.0, 261.63],
          [196.0, 246.94, 293.66, 392.0],
        ],
        lead: [440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 392.0, 523.25],
        wave: 'sine',
      },
      disc_mall: {
        stepMs: 540,
        chords: [
          [164.81, 246.94, 329.63, 392.0],
          [146.83, 220.0, 261.63, 349.23],
          [130.81, 196.0, 246.94, 329.63],
          [123.47, 196.0, 246.94, 293.66],
        ],
        lead: [523.25, 493.88, 440.0, 392.0, 440.0, 493.88, 523.25, 587.33],
        wave: 'sine',
      },
      disc_mellohi: {
        stepMs: 470,
        chords: [
          [116.54, 174.61, 233.08, 293.66],
          [130.81, 196.0, 233.08, 311.13],
          [146.83, 207.65, 261.63, 349.23],
          [110.0, 164.81, 220.0, 277.18],
        ],
        lead: [466.16, 523.25, 587.33, 622.25, 587.33, 523.25, 466.16, 440.0],
        wave: 'triangle',
      },
      disc_stal: {
        stepMs: 430,
        chords: [
          [110.0, 164.81, 196.0, 261.63],
          [146.83, 220.0, 261.63, 329.63],
          [130.81, 196.0, 246.94, 293.66],
          [123.47, 185.0, 220.0, 293.66],
        ],
        lead: [392.0, 440.0, 523.25, 493.88, 440.0, 392.0, 329.63, 392.0],
        wave: 'triangle',
      },
      disc_strad: {
        stepMs: 500,
        chords: [
          [146.83, 220.0, 261.63, 329.63],
          [196.0, 246.94, 293.66, 369.99],
          [130.81, 196.0, 246.94, 329.63],
          [164.81, 220.0, 261.63, 329.63],
        ],
        lead: [659.25, 587.33, 523.25, 493.88, 523.25, 587.33, 659.25, 783.99],
        wave: 'sine',
      },
      disc_ward: {
        stepMs: 590,
        chords: [
          [123.47, 185.0, 246.94, 293.66],
          [130.81, 196.0, 246.94, 329.63],
          [146.83, 220.0, 293.66, 349.23],
          [110.0, 164.81, 220.0, 261.63],
        ],
        lead: [493.88, 440.0, 392.0, 440.0, 523.25, 493.88, 440.0, 369.99],
        wave: 'sine',
      },
      disc_11: {
        stepMs: 740,
        chords: [
          [98.0, 130.81, 155.56, 196.0],
          [92.5, 123.47, 146.83, 185.0],
          [103.83, 138.59, 164.81, 207.65],
          [98.0, 123.47, 146.83, 185.0],
        ],
        lead: [261.63, 246.94, 233.08, 220.0, 246.94, 207.65, 220.0, 196.0],
        wave: 'triangle',
      },
      disc_wait: {
        stepMs: 460,
        chords: [
          [130.81, 196.0, 261.63, 329.63],
          [164.81, 246.94, 329.63, 392.0],
          [174.61, 220.0, 261.63, 349.23],
          [196.0, 246.94, 293.66, 392.0],
        ],
        lead: [523.25, 659.25, 783.99, 659.25, 698.46, 659.25, 587.33, 523.25],
        wave: 'sine',
      },
      disc_pigstep: {
        stepMs: 360,
        chords: [
          [130.81, 155.56, 196.0, 233.08],
          [116.54, 146.83, 174.61, 207.65],
          [103.83, 130.81, 155.56, 196.0],
          [146.83, 174.61, 220.0, 261.63],
        ],
        lead: [311.13, 392.0, 466.16, 392.0, 349.23, 311.13, 261.63, 349.23],
        wave: 'triangle',
      },
      disc_otherside: {
        stepMs: 440,
        chords: [
          [164.81, 246.94, 329.63, 392.0],
          [130.81, 196.0, 246.94, 329.63],
          [196.0, 246.94, 293.66, 392.0],
          [146.83, 220.0, 261.63, 349.23],
        ],
        lead: [659.25, 587.33, 523.25, 587.33, 659.25, 783.99, 659.25, 523.25],
        wave: 'triangle',
      },
      disc_relic: {
        stepMs: 480,
        chords: [
          [146.83, 220.0, 293.66, 349.23],
          [130.81, 196.0, 261.63, 329.63],
          [174.61, 220.0, 261.63, 349.23],
          [196.0, 246.94, 293.66, 392.0],
        ],
        lead: [587.33, 523.25, 440.0, 523.25, 587.33, 698.46, 659.25, 587.33],
        wave: 'sine',
      },
    };

    const preset = presets[mode];
    const maxSteps = Math.max(24, Math.floor((maxSeconds * 1000) / preset.stepMs));

    const tick = () => {
      if (!this.musicEnabled || this.muted) {
        this.stopSynthMusic();
        this.musicPlaying = false;
        this.emitMusicChange();
        return;
      }
      if (this.synthStep >= maxSteps) {
        this.stopSynthMusic();
        if (this.autoNext) {
          const total = this.getActivePlaylist().length;
          if (total > 0) this.playMusicDisc(getNextMusicDiscIndex(this.discIndex, total), true);
        } else {
          this.musicPlaying = false;
          this.emitMusicChange();
        }
        return;
      }
      const vol = this.musicVolume * 0.22;
      const bar = Math.floor(this.synthStep / 4) % 4;
      const beat = this.synthStep % 4;
      const chord = preset.chords[bar];
      if (beat === 0) {
        this.playSynthNote(chord[0], 2.1, vol * 0.72, 'triangle', 0.16);
        this.playSynthNote(chord[1], 1.9, vol * 0.52, 'sine', 0.14);
        this.playSynthNote(chord[2], 1.9, vol * 0.42, 'sine', 0.14);
      }
      if (beat % 2 === 1 || mode === 'moog_city' || mode === 'moog_city_2') {
        const leadFreq = preset.lead[(this.synthStep + bar) % preset.lead.length];
        this.playSynthNote(leadFreq, 1.05, vol * 0.44, preset.wave, 0.03);
      }
      this.synthStep += 1;
    };

    this.musicPlaying = true;
    this.emitMusicChange();
    tick();
    this.synthTimer = setInterval(tick, preset.stepMs);
  }

  private ensureMusicElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.musicEl) {
      const el = new Audio();
      el.preload = 'metadata';
      el.volume = this.muted ? 0 : this.musicVolume;
      el.addEventListener('play', () => {
        if (this.musicBoxPlaying || this.headphonePlaying) {
          el.pause();
          this.musicPlaying = false;
          this.emitMusicChange();
          return;
        }
        this.musicPlaying = true;
        this.emitMusicChange();
      });
      el.addEventListener('pause', () => {
        if (!this.synthTimer) {
          this.musicPlaying = false;
          this.emitMusicChange();
        }
      });
      el.addEventListener('ended', () => {
        if (!this.musicEnabled || this.musicBoxPlaying) {
          this.musicPlaying = false;
          this.emitMusicChange();
          return;
        }
        if (this.headphonePlaying) {
          this.musicPlaying = false;
          this.emitMusicChange();
          return;
        }
        if (this.autoNext) {
          const total = this.getActivePlaylist().length;
          if (total > 0) {
            const nextIdx = getNextMusicDiscIndex(this.discIndex, total);
            this.playMusicDisc(nextIdx, true);
          } else {
            this.musicPlaying = false;
            this.emitMusicChange();
          }
        } else {
          this.musicPlaying = false;
          this.emitMusicChange();
        }
      });
      el.addEventListener('error', () => {
        if (!this.synthTimer) {
          this.musicPlaying = false;
          this.emitMusicChange();
        }
      });
      this.musicEl = el;
    }
    return this.musicEl;
  }

  playMusicDisc(index: number, forcePlay = true) {
    const list = this.getActivePlaylist();
    if (list.length === 0) {
      this.stopSynthMusic();
      if (this.musicEl) this.musicEl.pause();
      this.musicPlaying = false;
      this.discIndex = 0;
      this.emitMusicChange();
      return;
    }
    const safeIdx = ((Math.floor(index) % list.length) + list.length) % list.length;
    const disc = list[safeIdx];
    const changed = this.discIndex !== safeIdx;
    this.discIndex = safeIdx;
    if (forcePlay) this.musicEnabled = true;
    this.saveMusicPrefs();
    this.stopSynthMusic();
    if (this.musicBoxPlaying || this.headphonePlaying) {
      if (forcePlay) this.resumeBgmAfterExternal = true;
      if (this.musicEl) this.musicEl.pause();
      this.musicPlaying = false;
      this.emitMusicChange();
      return;
    }

    const defaultIdx = !disc.isCustom ? MUSIC_DISCS.findIndex((d) => d.id === disc.id) : -1;
    const customUrl = defaultIdx >= 0 ? this.customDiscUrls.get(defaultIdx) : undefined;
    const el = this.ensureMusicElement();

    if (disc.synthMode && !customUrl) {
      if (el && !el.paused) el.pause();
      if (forcePlay && this.musicEnabled && !this.muted) {
        this.startSynthMusic(disc.synthMode, disc.synthDurationSec ?? 120);
      } else {
        this.musicPlaying = false;
        this.emitMusicChange();
      }
      return;
    }

    if (!el) {
      this.emitMusicChange();
      return;
    }
    const targetSrc = customUrl || disc.url;
    const currentAttr = el.getAttribute('src') ?? '';
    if (currentAttr !== targetSrc || changed) {
      el.src = targetSrc;
      el.currentTime = 0;
    }
    el.volume = this.muted ? 0 : this.musicVolume;

    if (forcePlay && this.musicEnabled && !this.muted) {
      el.play()
        .then(() => {
          this.musicPlaying = true;
          this.emitMusicChange();
        })
        .catch(() => {
          this.musicPlaying = false;
          this.emitMusicChange();
        });
    } else {
      this.emitMusicChange();
    }
  }

  toggleMusicPlay() {
    this.userActivated = true;
    const el = this.musicEl;
    if (this.musicPlaying && (this.synthTimer || (el && !el.paused))) {
      this.musicEnabled = false;
      this.stopSynthMusic();
      if (el) el.pause();
      this.musicPlaying = false;
      this.saveMusicPrefs();
      this.emitMusicChange();
    } else {
      this.musicEnabled = true;
      this.saveMusicPrefs();
      this.playMusicDisc(this.discIndex, true);
    }
  }

  nextMusicDisc() {
    this.userActivated = true;
    const total = this.getActivePlaylist().length;
    if (total > 0) this.playMusicDisc(getNextMusicDiscIndex(this.discIndex, total), true);
  }

  prevMusicDisc() {
    this.userActivated = true;
    const total = this.getActivePlaylist().length;
    if (total > 0) this.playMusicDisc(getPrevMusicDiscIndex(this.discIndex, total), true);
  }

  setMusicVolume(volume: number) {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    if (this.musicEl) {
      this.musicEl.volume = this.muted ? 0 : this.musicVolume;
    }
    if (this.musicBoxEl) {
      this.musicBoxEl.volume = this.muted ? 0 : Math.max(0, Math.min(1, this.musicVolume * this.musicBoxDistanceGain));
    }
    if (this.headphoneEl) {
      this.headphoneEl.volume = this.muted ? 0 : this.musicVolume;
    }
    this.saveMusicPrefs();
    this.emitMusicChange();
  }

  setMusicAutoNext(autoNext: boolean) {
    this.autoNext = Boolean(autoNext);
    this.saveMusicPrefs();
    this.emitMusicChange();
  }

  setMusicEnabled(enabled: boolean) {
    this.musicEnabled = Boolean(enabled);
    this.saveMusicPrefs();
    const el = this.musicEl;
    if (!this.musicEnabled) {
      this.stopSynthMusic();
      if (el) el.pause();
      this.musicPlaying = false;
      this.emitMusicChange();
    } else {
      this.playMusicDisc(this.discIndex, true);
    }
  }

  private ensureMusicBoxElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.musicBoxEl) {
      const el = new Audio();
      el.preload = 'auto';
      el.addEventListener('ended', () => {
        if (!this.musicBoxPlaying) return;
        const list = this.getMusicBoxTracks();
        if (list.length === 0) return;
        const nextIdx = (this.musicBoxTrackIndex + 1) % list.length;
        this.playMusicBoxTrack(nextIdx, this.musicBoxPos?.x ?? null, this.musicBoxPos?.y ?? null);
      });
      el.addEventListener('error', () => {
        if (this.musicBoxPlaying) {
          this.musicBoxPlaying = false;
          this.emitMusicChange();
        }
      });
      this.musicBoxEl = el;
    }
    return this.musicBoxEl;
  }

  getMusicBoxState(): MusicBoxState {
    return {
      playing: this.musicBoxPlaying,
      trackIndex: this.musicBoxTrackIndex,
      distanceGain: this.musicBoxDistanceGain,
      posX: this.musicBoxPos ? this.musicBoxPos.x : null,
      posY: this.musicBoxPos ? this.musicBoxPos.y : null,
    };
  }

  playMusicBoxTrack(trackIndex: number, boxX: number | null = null, boxY: number | null = null) {
    this.userActivated = true;
    const tracks = this.getMusicBoxTracks();
    const total = tracks.length;
    if (total === 0) return;
    const safeIdx = ((Math.floor(trackIndex) % total) + total) % total;
    const track = tracks[safeIdx];
    this.musicBoxTrackIndex = safeIdx;
    if (boxX !== null && boxY !== null) {
      this.musicBoxPos = { x: boxX, y: boxY };
    } else if (!this.musicBoxPos) {
      this.musicBoxDistanceGain = 1;
    }

    // Silence ONLY ambient game background music while the Music Box plays (never disturb Headphones!)
    if (this.musicPlaying || (this.musicEl && !this.musicEl.paused) || this.synthTimer) {
      this.resumeBgmAfterExternal = true;
    }
    this.stopSynthMusic();
    if (this.musicEl) {
      this.musicEl.pause();
      this.musicEl.volume = 0;
    }
    this.musicPlaying = false;

    const el = this.ensureMusicBoxElement();
    if (!el) {
      this.musicBoxPlaying = true;
      this.emitMusicChange();
      return;
    }
    const curSrc = el.getAttribute('src') ?? '';
    if (curSrc !== track.url) {
      el.src = track.url;
      el.currentTime = 0;
    }
    el.volume = this.muted ? 0 : Math.max(0, Math.min(1, this.musicVolume * this.musicBoxDistanceGain));
    this.musicBoxPlaying = true;
    this.emitMusicChange();
    el.play()
      .then(() => {
        this.emitMusicChange();
      })
      .catch(() => {
        this.musicBoxPlaying = false;
        this.emitMusicChange();
      });
  }

  private ensureHeadphoneElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.headphoneEl) {
      const el = new Audio();
      el.preload = 'auto';
      el.addEventListener('ended', () => {
        if (!this.headphonePlaying) return;
        const list = this.getMusicBoxTracks();
        if (list.length === 0) return;
        const nextIdx = (this.headphoneTrackIndex + 1) % list.length;
        this.playHeadphoneTrack(nextIdx);
      });
      el.addEventListener('error', () => {
        if (this.headphonePlaying) {
          this.headphonePlaying = false;
          this.emitMusicChange();
        }
      });
      this.headphoneEl = el;
    }
    return this.headphoneEl;
  }

  getHeadphoneState(): HeadphoneState {
    return {
      playing: this.headphonePlaying,
      trackIndex: this.headphoneTrackIndex,
    };
  }

  playHeadphoneTrack(trackIndex?: number) {
    this.userActivated = true;
    const tracks = this.getMusicBoxTracks();
    const total = tracks.length;
    if (total === 0) return;
    const rawIdx = trackIndex ?? this.headphoneTrackIndex;
    const safeIdx = ((Math.floor(rawIdx) % total) + total) % total;
    const track = tracks[safeIdx];
    this.headphoneTrackIndex = safeIdx;

    // Silence ONLY ambient game background music while personal Headphones play (never disturb Music Box!)
    if (this.musicPlaying || (this.musicEl && !this.musicEl.paused) || this.synthTimer) {
      this.resumeBgmAfterExternal = true;
    }
    this.stopSynthMusic();
    if (this.musicEl) {
      this.musicEl.pause();
      this.musicEl.volume = 0;
    }
    this.musicPlaying = false;

    const el = this.ensureHeadphoneElement();
    if (!el) {
      this.headphonePlaying = true;
      this.emitMusicChange();
      return;
    }
    const curSrc = el.getAttribute('src') ?? '';
    if (curSrc !== track.url) {
      el.src = track.url;
      el.currentTime = 0;
    }
    el.volume = this.muted ? 0 : Math.max(0, Math.min(1, this.musicVolume));
    this.headphonePlaying = true;
    this.emitMusicChange();
    el.play()
      .then(() => {
        this.emitMusicChange();
      })
      .catch(() => {
        this.headphonePlaying = false;
        this.emitMusicChange();
      });
  }

  stopHeadphoneMusic(restoreBgm = true) {
    if (this.headphoneEl) {
      this.headphoneEl.pause();
    }
    const wasPlaying = this.headphonePlaying;
    this.headphonePlaying = false;
    if (
      restoreBgm &&
      wasPlaying &&
      !this.musicBoxPlaying &&
      this.resumeBgmAfterExternal &&
      this.musicEnabled &&
      !this.muted
    ) {
      this.resumeBgmAfterExternal = false;
      if (this.musicEl) {
        this.musicEl.volume = this.muted ? 0 : this.musicVolume;
      }
      this.playMusicDisc(this.discIndex, true);
    } else if (restoreBgm && !this.musicBoxPlaying) {
      this.resumeBgmAfterExternal = false;
      if (this.musicEl) {
        this.musicEl.volume = this.muted ? 0 : this.musicVolume;
      }
    }
    this.emitMusicChange();
  }

  nextHeadphoneTrack() {
    const total = this.getMusicBoxTracks().length;
    if (total === 0) return;
    const nextIdx = (this.headphoneTrackIndex + 1) % total;
    this.playHeadphoneTrack(nextIdx);
  }

  prevHeadphoneTrack() {
    const total = this.getMusicBoxTracks().length;
    if (total === 0) return;
    const prevIdx = (this.headphoneTrackIndex - 1 + total) % total;
    this.playHeadphoneTrack(prevIdx);
  }

  stopMusicBox(restoreBgm = true) {
    if (this.musicBoxEl) {
      this.musicBoxEl.pause();
    }
    const wasPlaying = this.musicBoxPlaying;
    this.musicBoxPlaying = false;
    this.musicBoxPos = null;
    this.musicBoxDistanceGain = 1;
    if (
      restoreBgm &&
      wasPlaying &&
      !this.headphonePlaying &&
      this.resumeBgmAfterExternal &&
      this.musicEnabled &&
      !this.muted
    ) {
      this.resumeBgmAfterExternal = false;
      if (this.musicEl) {
        this.musicEl.volume = this.muted ? 0 : this.musicVolume;
      }
      this.playMusicDisc(this.discIndex, true);
    } else if (restoreBgm && !this.headphonePlaying) {
      this.resumeBgmAfterExternal = false;
      if (this.musicEl) {
        this.musicEl.volume = this.muted ? 0 : this.musicVolume;
      }
    }
    this.emitMusicChange();
  }

  nextMusicBoxTrack() {
    const total = this.getMusicBoxTracks().length;
    if (total === 0) return;
    const nextIdx = (this.musicBoxTrackIndex + 1) % total;
    this.playMusicBoxTrack(nextIdx, this.musicBoxPos?.x ?? null, this.musicBoxPos?.y ?? null);
  }

  prevMusicBoxTrack() {
    const total = this.getMusicBoxTracks().length;
    if (total === 0) return;
    const prevIdx = (this.musicBoxTrackIndex - 1 + total) % total;
    this.playMusicBoxTrack(prevIdx, this.musicBoxPos?.x ?? null, this.musicBoxPos?.y ?? null);
  }

  updateMusicBoxListener(playerX: number, playerY: number) {
    if (this.headphonePlaying && this.headphoneEl) {
      this.headphoneEl.volume = this.muted ? 0 : Math.max(0, Math.min(1, this.musicVolume));
    }
    if (this.musicBoxPlaying && this.musicBoxPos) {
      const gain = computeBoxAttenuation(playerX, playerY, this.musicBoxPos.x, this.musicBoxPos.y, 4, 26);
      this.musicBoxDistanceGain = gain;
      if (this.musicBoxEl) {
        this.musicBoxEl.volume = this.muted ? 0 : Math.max(0, Math.min(1, this.musicVolume * gain));
      }
    } else if (this.musicBoxPlaying && this.musicBoxEl) {
      this.musicBoxEl.volume = this.muted ? 0 : Math.max(0, Math.min(1, this.musicVolume));
    }
    // Keep BGM silenced while EITHER external device remains active
    if (this.musicBoxPlaying || this.headphonePlaying) {
      if (this.musicEl && !this.musicEl.paused) {
        this.musicEl.pause();
        this.musicEl.volume = 0;
      }
      if (this.synthTimer) {
        this.stopSynthMusic();
      }
    }
  }

  private ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.userActivated && !this.ctx) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended' && this.userActivated) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (!this.noiseBuf) {
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuf = buf;
    }
    return this.noiseBuf;
  }

  /** Soft pink-tinted noise buffer for silky, natural foley (footsteps, wood, leaves, water, soil). */
  private getWarmNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (!this.warmNoiseBuf) {
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.18));
        b6 = white * 0.115926;
      }
      this.warmNoiseBuf = buf;
    }
    return this.warmNoiseBuf;
  }

  /** Warm master SFX bus: smooth high-shelf/low-pass rolloff + gentle compressor so sounds feel plush and ear-friendly. */
  private getSfxBus(ctx: AudioContext): AudioNode {
    if (this.sfxBus) return this.sfxBus;
    try {
      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(4600, ctx.currentTime);
      lpf.Q.setValueAtTime(0.6, ctx.currentTime);

      const warmth = ctx.createBiquadFilter();
      warmth.type = 'lowshelf';
      warmth.frequency.setValueAtTime(240, ctx.currentTime);
      warmth.gain.setValueAtTime(2.2, ctx.currentTime);

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-18, ctx.currentTime);
      comp.knee.setValueAtTime(18, ctx.currentTime);
      comp.ratio.setValueAtTime(3.2, ctx.currentTime);
      comp.attack.setValueAtTime(0.008, ctx.currentTime);
      comp.release.setValueAtTime(0.18, ctx.currentTime);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.92, ctx.currentTime);

      lpf.connect(warmth);
      warmth.connect(comp);
      comp.connect(master);
      master.connect(ctx.destination);
      this.sfxBus = lpf;
      return this.sfxBus;
    } catch {
      return ctx.destination;
    }
  }

  private playFilteredNoise(opts: {
    duration: number;
    gain: number;
    type: BiquadFilterType;
    freq: number;
    q?: number;
    pan?: number;
    attack?: number;
    warm?: boolean;
  }) {
    const ctx = this.ensureCtx();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = opts.warm === false ? this.getNoiseBuffer(ctx) : this.getWarmNoiseBuffer(ctx);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = opts.type;
    filter.frequency.setValueAtTime(opts.freq, now);
    if (opts.q !== undefined) filter.Q.setValueAtTime(opts.q, now);

    const g = ctx.createGain();
    const atk = Math.max(0.004, opts.attack ?? Math.min(0.08, opts.duration * 0.25));
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(Math.max(0.0005, opts.gain), now + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);

    const out = this.getSfxBus(ctx);
    src.connect(filter);
    if (typeof ctx.createStereoPanner === 'function' && opts.pan) {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, opts.pan)), now);
      filter.connect(g);
      g.connect(panner);
      panner.connect(out);
    } else {
      filter.connect(g);
      g.connect(out);
    }
    src.start(now, Math.random() * 1.1);
    src.stop(now + opts.duration + 0.04);
  }

  private playTone(opts: {
    freqStart: number;
    freqEnd?: number;
    duration: number;
    gain: number;
    type?: OscillatorType;
    pan?: number;
  }) {
    const ctx = this.ensureCtx();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = opts.type ?? 'sine';
    osc.frequency.setValueAtTime(opts.freqStart, now);
    if (opts.freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, opts.freqEnd), now + opts.duration);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(opts.gain, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);

    const out = this.getSfxBus(ctx);
    osc.connect(g);
    if (typeof ctx.createStereoPanner === 'function' && opts.pan) {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, opts.pan)), now);
      g.connect(panner);
      panner.connect(out);
    } else {
      g.connect(out);
    }
    osc.start(now);
    osc.stop(now + opts.duration + 0.03);
  }

  private playPannedEnvelope(
    opts: {
      freqStart: number;
      freqEnd?: number;
      duration: number;
      gain: number;
      type?: OscillatorType;
      pan?: number;
      delay?: number;
      filterType?: BiquadFilterType;
      filterFreq?: number;
      filterQ?: number;
      attack?: number;
      vibratoHz?: number;
      vibratoDepth?: number;
    }
  ) {
    const ctx = this.ensureCtx();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime + (opts.delay ?? 0);
    const osc = ctx.createOscillator();
    osc.type = opts.type ?? 'triangle';
    osc.frequency.setValueAtTime(Math.max(25, opts.freqStart), now);
    if (opts.freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, opts.freqEnd), now + opts.duration);
    }

    let lfo: OscillatorNode | null = null;
    if (opts.vibratoHz && opts.vibratoDepth) {
      lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(opts.vibratoHz, now);
      lfoGain.gain.setValueAtTime(opts.vibratoDepth, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start(now);
      lfo.stop(now + opts.duration + 0.04);
    }

    const g = ctx.createGain();
    const atk = Math.max(0.004, opts.attack ?? Math.min(0.014, opts.duration * 0.2));
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(Math.max(0.0005, opts.gain), now + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);

    let tail: AudioNode = g;
    if (opts.filterType && opts.filterFreq) {
      const f = ctx.createBiquadFilter();
      f.type = opts.filterType;
      f.frequency.setValueAtTime(opts.filterFreq, now);
      if (opts.filterQ !== undefined) f.Q.setValueAtTime(opts.filterQ, now);
      osc.connect(f);
      f.connect(g);
    } else {
      osc.connect(g);
    }

    const out = this.getSfxBus(ctx);
    if (typeof ctx.createStereoPanner === 'function' && opts.pan) {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, opts.pan)), now);
      tail.connect(panner);
      panner.connect(out);
    } else {
      tail.connect(out);
    }

    osc.start(now);
    osc.stop(now + opts.duration + 0.04);
  }

  private playFilteredNoiseDelayed(opts: {
    duration: number;
    gain: number;
    type: BiquadFilterType;
    freq: number;
    q?: number;
    pan?: number;
    attack?: number;
    delay?: number;
    warm?: boolean;
  }) {
    const ctx = this.ensureCtx();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime + (opts.delay ?? 0);
    const src = ctx.createBufferSource();
    src.buffer = opts.warm === false ? this.getNoiseBuffer(ctx) : this.getWarmNoiseBuffer(ctx);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = opts.type;
    filter.frequency.setValueAtTime(opts.freq, now);
    if (opts.q !== undefined) filter.Q.setValueAtTime(opts.q, now);

    const g = ctx.createGain();
    const atk = Math.max(0.004, opts.attack ?? Math.min(0.025, opts.duration * 0.25));
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(Math.max(0.0005, opts.gain), now + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);

    const out = this.getSfxBus(ctx);
    src.connect(filter);
    if (typeof ctx.createStereoPanner === 'function' && opts.pan) {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, opts.pan)), now);
      filter.connect(g);
      g.connect(panner);
      panner.connect(out);
    } else {
      filter.connect(g);
      g.connect(out);
    }
    src.start(now, Math.random() * 1.1);
    src.stop(now + opts.duration + 0.04);
  }

  private jitter(base = 1, spread = 0.08): number {
    return base * (1 + (Math.random() * 2 - 1) * spread);
  }

  setListener(_x: number, _y: number) {}
  preloadSfx() {}

  playIntro(fromUserGesture = true) {
    if (!fromUserGesture) return;
    this.userActivated = true;
    this.ensureCtx();
    if (this.musicBoxPlaying) return;
    if (this.headphonePlaying) return;
    if (this.musicEnabled && !this.musicPlaying) {
      this.playMusicDisc(this.discIndex, true);
    }
  }

  playBackgroundMusic(_isNight = false, _isWinter = false, force = false) {
    if (!this.userActivated || !this.musicEnabled || this.muted || this.musicBoxPlaying) return;
    if (this.headphonePlaying) return;
    if (force || !this.musicPlaying) {
      this.playMusicDisc(this.discIndex, true);
    }
  }

  playAmbientChord(_isNight = false) {}

  stopCurrentMusic() {
    if (this.musicEl) {
      this.musicEl.pause();
    }
    this.musicPlaying = false;
    this.emitMusicChange();
  }

  // === LIFELIKE, REALISTIC MULTI-LAYERED FOLEY & ACOUSTIC SFX ===
  footstep(material = 'grass', pan = 0, volume = 1) {
    const v = Math.max(0, Math.min(1.4, volume));
    if (v <= 0.01) return;
    const j = this.jitter(1, 0.08);
    switch (material) {
      case 'wood':
        // Authentic heel-toe knock on hollow timber plank + subtle wood-grain scuff
        this.playPannedEnvelope({ freqStart: 168 * j, freqEnd: 74 * j, duration: 0.072, gain: 0.068 * v, type: 'sine', pan, attack: 0.004 });
        this.playPannedEnvelope({ freqStart: 275 * j, freqEnd: 138 * j, duration: 0.048, gain: 0.032 * v, type: 'triangle', pan, filterType: 'lowpass', filterFreq: 680, attack: 0.004 });
        this.playFilteredNoiseDelayed({ duration: 0.045, gain: 0.038 * v, type: 'bandpass', freq: 740 * j, q: 1.6, attack: 0.005, pan });
        this.playPannedEnvelope({ freqStart: 195 * j, freqEnd: 92 * j, duration: 0.052, gain: 0.032 * v, type: 'sine', delay: 0.028, pan, attack: 0.005 });
        break;
      case 'ore':
        // Leather sole tap on mineral vein with subtle crystalline shimmer
        this.playPannedEnvelope({ freqStart: 245 * j, freqEnd: 112 * j, duration: 0.055, gain: 0.054 * v, type: 'triangle', pan, filterType: 'lowpass', filterFreq: 960, attack: 0.004 });
        this.playFilteredNoiseDelayed({ duration: 0.044, gain: 0.046 * v, type: 'bandpass', freq: 1480 * j, q: 1.5, attack: 0.004, pan });
        this.playPannedEnvelope({ freqStart: 980 * j, freqEnd: 790 * j, duration: 0.065, gain: 0.022 * v, type: 'sine', delay: 0.012, pan, attack: 0.006 });
        break;
      case 'glass':
        this.playPannedEnvelope({ freqStart: 920 * j, freqEnd: 680 * j, duration: 0.052, gain: 0.036 * v, type: 'sine', pan, attack: 0.004 });
        this.playFilteredNoiseDelayed({ duration: 0.036, gain: 0.03 * v, type: 'bandpass', freq: 2350 * j, q: 1.6, attack: 0.004, pan });
        break;
      case 'stone':
      case 'metal':
        // Crisp sole contact + dense mineral/plate resonance + faint grit tail
        this.playPannedEnvelope({
          freqStart: (material === 'metal' ? 350 : 210) * j,
          freqEnd: (material === 'metal' ? 175 : 88) * j,
          duration: 0.058,
          gain: 0.056 * v,
          type: 'triangle',
          pan,
          filterType: 'lowpass',
          filterFreq: material === 'metal' ? 1320 : 860,
          attack: 0.004,
        });
        this.playFilteredNoiseDelayed({ duration: 0.048, gain: 0.048 * v, type: 'bandpass', freq: (material === 'metal' ? 1850 : 1260) * j, q: 1.5, attack: 0.004, pan });
        if (material === 'metal') {
          this.playPannedEnvelope({ freqStart: 640 * j, freqEnd: 480 * j, duration: 0.072, gain: 0.02 * v, type: 'sine', delay: 0.006, pan, attack: 0.005 });
        } else {
          this.playFilteredNoiseDelayed({ duration: 0.038, gain: 0.024 * v, type: 'bandpass', freq: 1720 * j, q: 1.8, delay: 0.02, attack: 0.005, pan });
        }
        break;
      case 'netherrack':
        this.playPannedEnvelope({ freqStart: 185 * j, freqEnd: 78 * j, duration: 0.068, gain: 0.055 * v, type: 'sine', pan, attack: 0.005 });
        this.playFilteredNoiseDelayed({ duration: 0.062, gain: 0.052 * v, type: 'bandpass', freq: 890 * j, q: 1.3, attack: 0.006, pan });
        break;
      case 'gravel':
      case 'sand':
      case 'snow':
        // Multi-grain staggered compression crunch matching real snow/gravel/sand
        this.playPannedEnvelope({ freqStart: 112 * j, freqEnd: 54 * j, duration: 0.058, gain: 0.032 * v, type: 'sine', pan, attack: 0.006 });
        this.playFilteredNoiseDelayed({
          duration: 0.068,
          gain: 0.066 * v,
          type: 'bandpass',
          freq: (material === 'snow' ? 1950 : material === 'gravel' ? 880 : 1420) * j,
          q: material === 'gravel' ? 1.4 : 1.0,
          attack: 0.007,
          pan,
        });
        this.playFilteredNoiseDelayed({
          duration: 0.062,
          gain: 0.052 * v,
          type: 'bandpass',
          freq: (material === 'snow' ? 1480 : material === 'gravel' ? 1240 : 960) * j,
          q: 1.1,
          delay: 0.018,
          attack: 0.007,
          pan,
        });
        this.playFilteredNoiseDelayed({
          duration: 0.052,
          gain: 0.036 * v,
          type: 'bandpass',
          freq: (material === 'snow' ? 2250 : material === 'gravel' ? 620 : 1120) * j,
          q: 1.2,
          delay: 0.036,
          attack: 0.006,
          pan,
        });
        break;
      case 'water':
        // Wading splash + ascending tiny droplet bubbles
        this.playFilteredNoiseDelayed({ duration: 0.13, gain: 0.072 * v, type: 'bandpass', freq: 820 * j, q: 1.05, attack: 0.008, pan });
        this.playPannedEnvelope({ freqStart: 320 * j, freqEnd: 620 * j, duration: 0.068, gain: 0.032 * v, type: 'sine', pan, attack: 0.006 });
        this.playPannedEnvelope({ freqStart: 480 * j, freqEnd: 820 * j, duration: 0.055, gain: 0.022 * v, type: 'sine', delay: 0.035, pan, attack: 0.005 });
        break;
      case 'wool':
        this.playPannedEnvelope({ freqStart: 98 * j, freqEnd: 52 * j, duration: 0.05, gain: 0.028 * v, type: 'sine', pan, attack: 0.008 });
        this.playFilteredNoiseDelayed({ duration: 0.068, gain: 0.04 * v, type: 'lowpass', freq: 440 * j, attack: 0.01, pan });
        break;
      case 'leaves':
        this.playFilteredNoiseDelayed({ duration: 0.075, gain: 0.058 * v, type: 'bandpass', freq: 1250 * j, q: 0.9, attack: 0.008, pan });
        this.playFilteredNoiseDelayed({ duration: 0.065, gain: 0.046 * v, type: 'bandpass', freq: 1850 * j, q: 1.0, delay: 0.022, attack: 0.008, pan });
        this.playFilteredNoiseDelayed({ duration: 0.05, gain: 0.028 * v, type: 'bandpass', freq: 920 * j, q: 1.1, delay: 0.042, attack: 0.008, pan });
        break;
      case 'dirt':
        this.playPannedEnvelope({ freqStart: 120 * j, freqEnd: 54 * j, duration: 0.066, gain: 0.058 * v, type: 'sine', pan, attack: 0.006 });
        this.playFilteredNoiseDelayed({ duration: 0.078, gain: 0.06 * v, type: 'bandpass', freq: 580 * j, q: 1.05, attack: 0.007, pan });
        this.playFilteredNoiseDelayed({ duration: 0.05, gain: 0.032 * v, type: 'bandpass', freq: 980 * j, q: 1.2, delay: 0.02, attack: 0.007, pan });
        break;
      case 'grass':
      default:
        // Soft turf thud + layered blade swish
        this.playPannedEnvelope({ freqStart: 114 * j, freqEnd: 52 * j, duration: 0.062, gain: 0.048 * v, type: 'sine', pan, attack: 0.006 });
        this.playFilteredNoiseDelayed({ duration: 0.078, gain: 0.056 * v, type: 'bandpass', freq: 1140 * j, q: 0.95, attack: 0.008, pan });
        this.playFilteredNoiseDelayed({ duration: 0.058, gain: 0.038 * v, type: 'bandpass', freq: 1680 * j, q: 1.05, delay: 0.022, attack: 0.008, pan });
        break;
    }
  }

  land(material = 'grass', hard = false) {
    const mult = hard ? 1.45 : 1.0;
    const j = this.jitter(1, 0.06);
    this.playPannedEnvelope({ freqStart: 102 * j, freqEnd: 38 * j, duration: hard ? 0.18 : 0.1, gain: 0.078 * mult, type: 'sine', attack: 0.005 });
    this.footstep(material, -0.06, hard ? 1.05 : 0.85);
    this.playFilteredNoiseDelayed({ duration: 0.075, gain: 0.044 * mult, type: 'lowpass', freq: 620 * j, delay: 0.018, attack: 0.006, pan: 0.06 });
    if (hard) {
      this.playFilteredNoiseDelayed({ duration: 0.15, gain: 0.076, type: 'lowpass', freq: 720 * j, delay: 0.024, attack: 0.008 });
    }
  }

  jump() {
    const j = this.jitter(1, 0.06);
    this.playPannedEnvelope({ freqStart: 128 * j, freqEnd: 225 * j, duration: 0.085, gain: 0.038, type: 'sine', attack: 0.008 });
    this.playFilteredNoiseDelayed({ duration: 0.075, gain: 0.032, type: 'bandpass', freq: 760 * j, q: 1.0, attack: 0.008 });
  }

  mineHit(material = 'stone', pan = 0, volume = 1) {
    const v = Math.max(0.12, Math.min(1, volume));
    const j = this.jitter(1, 0.08);
    switch (material) {
      case 'wood':
        // Authentic axe bite into solid trunk: deep body knock + sharp bark crack + wood fiber split
        this.playPannedEnvelope({ freqStart: 235 * j, freqEnd: 88 * j, duration: 0.09, gain: 0.082 * v, type: 'sine', pan, attack: 0.004 });
        this.playPannedEnvelope({ freqStart: 380 * j, freqEnd: 170 * j, duration: 0.052, gain: 0.042 * v, type: 'triangle', pan, filterType: 'lowpass', filterFreq: 900, attack: 0.004 });
        this.playFilteredNoiseDelayed({ duration: 0.055, gain: 0.06 * v, type: 'bandpass', freq: 860 * j, q: 1.5, pan, attack: 0.004 });
        this.playFilteredNoiseDelayed({ duration: 0.042, gain: 0.03 * v, type: 'bandpass', freq: 1450 * j, q: 1.6, pan, delay: 0.022, attack: 0.004 });
        break;
      case 'ore':
        // Crisp pickaxe strike on mineral vein with bright crystalline harmonic ping
        this.playPannedEnvelope({ freqStart: 330 * j, freqEnd: 150 * j, duration: 0.068, gain: 0.06 * v, type: 'triangle', pan, filterType: 'lowpass', filterFreq: 1120, attack: 0.004 });
        this.playPannedEnvelope({ freqStart: 980 * j, freqEnd: 790 * j, duration: 0.085, gain: 0.036 * v, type: 'sine', pan, attack: 0.004 });
        this.playPannedEnvelope({ freqStart: 1470 * j, freqEnd: 1240 * j, duration: 0.068, gain: 0.02 * v, type: 'sine', pan, delay: 0.008, attack: 0.004 });
        this.playFilteredNoiseDelayed({ duration: 0.05, gain: 0.052 * v, type: 'bandpass', freq: 1720 * j, q: 1.6, pan, attack: 0.004 });
        break;
      case 'metal':
      case 'stone':
      case 'netherrack':
        // Dense pickaxe impact + flying stone chip click
        this.playPannedEnvelope({
          freqStart: (material === 'metal' ? 480 : material === 'netherrack' ? 240 : 285) * j,
          freqEnd: (material === 'metal' ? 235 : 112) * j,
          duration: 0.068,
          gain: 0.065 * v,
          type: 'triangle',
          pan,
          filterType: 'lowpass',
          filterFreq: material === 'metal' ? 1480 : 980,
          attack: 0.004,
        });
        this.playPannedEnvelope({ freqStart: 118 * j, freqEnd: 54 * j, duration: 0.065, gain: 0.044 * v, type: 'sine', pan, attack: 0.004 });
        this.playFilteredNoiseDelayed({ duration: 0.052, gain: 0.06 * v, type: 'bandpass', freq: (material === 'metal' ? 1960 : 1420) * j, q: 1.5, pan, attack: 0.004 });
        this.playFilteredNoiseDelayed({ duration: 0.036, gain: 0.03 * v, type: 'bandpass', freq: 2150 * j, q: 1.7, pan, delay: 0.028, attack: 0.004 });
        break;
      case 'glass':
        this.playPannedEnvelope({ freqStart: 1340 * j, freqEnd: 960 * j, duration: 0.065, gain: 0.042 * v, type: 'sine', pan, attack: 0.004 });
        this.playFilteredNoiseDelayed({ duration: 0.045, gain: 0.042 * v, type: 'bandpass', freq: 2520 * j, q: 1.6, pan, attack: 0.004 });
        break;
      case 'gravel':
      case 'sand':
      case 'snow':
      case 'leaves':
        this.playPannedEnvelope({ freqStart: 124 * j, freqEnd: 60 * j, duration: 0.058, gain: 0.036 * v, type: 'sine', pan, attack: 0.005 });
        this.playFilteredNoiseDelayed({ duration: 0.088, gain: 0.068 * v, type: 'bandpass', freq: (material === 'snow' ? 1780 : material === 'sand' ? 1360 : 1060) * j, q: 1.05, pan, attack: 0.006 });
        break;
      case 'dirt':
      case 'grass':
      default:
        this.playPannedEnvelope({ freqStart: 134 * j, freqEnd: 58 * j, duration: 0.072, gain: 0.058 * v, type: 'sine', pan, attack: 0.005 });
        this.playFilteredNoiseDelayed({ duration: 0.08, gain: 0.066 * v, type: 'bandpass', freq: (material === 'grass' ? 1080 : 660) * j, q: 1.05, pan, attack: 0.005 });
        break;
    }
  }

  blockBreak(material = 'stone', pan = 0, volume = 1) {
    const v = Math.max(0.18, Math.min(1, volume));
    const j = this.jitter(1, 0.08);
    if (material === 'glass') {
      // Multi-shard natural glass shatter with staggered delicate chimes
      this.playPannedEnvelope({ freqStart: 1920 * j, freqEnd: 1080 * j, duration: 0.14, gain: 0.056 * v, type: 'sine', pan, attack: 0.004 });
      this.playPannedEnvelope({ freqStart: 2560 * j, freqEnd: 1580 * j, duration: 0.11, gain: 0.044 * v, type: 'sine', pan, delay: 0.024, attack: 0.004 });
      this.playPannedEnvelope({ freqStart: 2180 * j, freqEnd: 1340 * j, duration: 0.09, gain: 0.032 * v, type: 'sine', pan, delay: 0.056, attack: 0.004 });
      this.playFilteredNoiseDelayed({ duration: 0.18, gain: 0.078 * v, type: 'bandpass', freq: 2700 * j, q: 1.3, pan, attack: 0.004 });
      this.playFilteredNoiseDelayed({ duration: 0.13, gain: 0.05 * v, type: 'bandpass', freq: 1850 * j, q: 1.4, pan, delay: 0.048, attack: 0.005 });
      return;
    }
    if (material === 'wood') {
      // Clean trunk snap + staggered falling wooden splinters
      this.playPannedEnvelope({ freqStart: 245 * j, freqEnd: 68 * j, duration: 0.14, gain: 0.092 * v, type: 'sine', pan, attack: 0.004 });
      this.playPannedEnvelope({ freqStart: 340 * j, freqEnd: 122 * j, duration: 0.09, gain: 0.052 * v, type: 'triangle', pan, delay: 0.015, filterType: 'lowpass', filterFreq: 880, attack: 0.004 });
      this.playFilteredNoiseDelayed({ duration: 0.11, gain: 0.085 * v, type: 'bandpass', freq: 840 * j, q: 1.35, pan, attack: 0.005 });
      this.playPannedEnvelope({ freqStart: 290 * j, freqEnd: 145 * j, duration: 0.06, gain: 0.035 * v, type: 'triangle', pan, delay: 0.048, filterType: 'lowpass', filterFreq: 780, attack: 0.004 });
      this.playFilteredNoiseDelayed({ duration: 0.085, gain: 0.048 * v, type: 'bandpass', freq: 1380 * j, q: 1.4, pan, delay: 0.058, attack: 0.005 });
      return;
    }
    if (material === 'ore' || material === 'stone' || material === 'metal' || material === 'netherrack') {
      // Rock fracture boom + cascading tumbling pebble clatter
      this.playPannedEnvelope({ freqStart: (material === 'metal' ? 430 : material === 'ore' ? 360 : 255) * j, freqEnd: 68 * j, duration: 0.15, gain: 0.09 * v, type: 'triangle', pan, filterType: 'lowpass', filterFreq: 980, attack: 0.004 });
      if (material === 'ore') {
        this.playPannedEnvelope({ freqStart: 1080 * j, freqEnd: 1520 * j, duration: 0.13, gain: 0.036 * v, type: 'sine', pan, delay: 0.018, attack: 0.005 });
      }
      this.playFilteredNoiseDelayed({ duration: 0.14, gain: 0.09 * v, type: 'bandpass', freq: 1180 * j, q: 1.35, pan, attack: 0.005 });
      this.playFilteredNoiseDelayed({ duration: 0.1, gain: 0.065 * v, type: 'bandpass', freq: 1720 * j, q: 1.5, pan, delay: 0.036, attack: 0.005 });
      this.playFilteredNoiseDelayed({ duration: 0.09, gain: 0.044 * v, type: 'lowpass', freq: 820 * j, pan, delay: 0.072, attack: 0.005 });
      return;
    }
    this.playPannedEnvelope({ freqStart: 130 * j, freqEnd: 48 * j, duration: 0.12, gain: 0.076 * v, type: 'sine', pan, attack: 0.005 });
    this.playFilteredNoiseDelayed({ duration: 0.145, gain: 0.09 * v, type: 'bandpass', freq: (material === 'snow' || material === 'sand' ? 1620 : 980) * j, q: 1.0, pan, attack: 0.006 });
    this.playFilteredNoiseDelayed({ duration: 0.095, gain: 0.056 * v, type: 'bandpass', freq: (material === 'snow' ? 2080 : 1360) * j, q: 1.05, pan, delay: 0.038, attack: 0.006 });
  }

  blockPlace(material = 'stone', pan = 0, volume = 1) {
    const v = Math.max(0.15, Math.min(1, volume));
    const j = this.jitter(1, 0.07);
    const baseFreq = material === 'wood' ? 190 : material === 'stone' || material === 'metal' || material === 'ore' ? 250 : 138;
    this.playPannedEnvelope({ freqStart: baseFreq * j, freqEnd: baseFreq * 0.52 * j, duration: 0.082, gain: 0.07 * v, type: 'sine', pan, attack: 0.004 });
    this.playPannedEnvelope({ freqStart: baseFreq * 1.48 * j, freqEnd: baseFreq * 0.88 * j, duration: 0.048, gain: 0.034 * v, type: 'triangle', pan, filterType: 'lowpass', filterFreq: 860, attack: 0.004 });
    this.playFilteredNoiseDelayed({ duration: 0.062, gain: 0.05 * v, type: 'bandpass', freq: (material === 'leaves' ? 1320 : 760) * j, q: 1.2, pan, attack: 0.005 });
  }

  mobVoice(kind: string, event: 'ambient' | 'hurt' | 'death' = 'ambient', pan = 0, volume = 1) {
    const v = Math.max(0.12, Math.min(1, volume));
    const hurtShift = event === 'hurt' ? 1.18 : event === 'death' ? 0.78 : 1.0;
    const durScale = event === 'death' ? 1.35 : event === 'hurt' ? 0.75 : 1.0;
    const j = this.jitter(hurtShift, 0.08);

    switch (kind) {
      case 'cow':
      case 'mooshroom':
        // Warm realistic resonant vocal cords + soft nasal breath
        this.playPannedEnvelope({
          freqStart: 124 * j,
          freqEnd: 86 * j,
          duration: 0.52 * durScale,
          gain: 0.082 * v,
          type: 'sawtooth',
          pan,
          filterType: 'lowpass',
          filterFreq: 380 * j,
          filterQ: 2.3,
          attack: 0.048,
        });
        this.playFilteredNoiseDelayed({ duration: 0.35 * durScale, gain: 0.024 * v, type: 'bandpass', freq: 290 * j, q: 1.8, pan, attack: 0.05 });
        break;
      case 'pig':
        // Realistic double grunting snort
        this.playPannedEnvelope({
          freqStart: 185 * j,
          freqEnd: 245 * j,
          duration: 0.1 * durScale,
          gain: 0.07 * v,
          type: 'sawtooth',
          pan,
          filterType: 'bandpass',
          filterFreq: 610 * j,
          filterQ: 2.3,
          attack: 0.01,
        });
        this.playFilteredNoiseDelayed({ duration: 0.08 * durScale, gain: 0.028 * v, type: 'bandpass', freq: 920 * j, q: 1.6, pan, attack: 0.01 });
        if (event === 'ambient') {
          this.playPannedEnvelope({
            freqStart: 200 * j,
            freqEnd: 235 * j,
            duration: 0.085,
            gain: 0.052 * v,
            type: 'sawtooth',
            pan,
            delay: 0.13,
            filterType: 'bandpass',
            filterFreq: 640 * j,
            filterQ: 2.1,
            attack: 0.01,
          });
        }
        break;
      case 'sheep':
        this.playPannedEnvelope({
          freqStart: 262 * j,
          freqEnd: 215 * j,
          duration: 0.38 * durScale,
          gain: 0.07 * v,
          type: 'sawtooth',
          pan,
          filterType: 'bandpass',
          filterFreq: 790 * j,
          filterQ: 1.9,
          attack: 0.024,
          vibratoHz: 18,
          vibratoDepth: 14,
        });
        break;
      case 'chicken':
        this.playPannedEnvelope({ freqStart: 425 * j, freqEnd: 640 * j, duration: 0.06, gain: 0.054 * v, type: 'triangle', pan, attack: 0.007 });
        this.playPannedEnvelope({ freqStart: 540 * j, freqEnd: 350 * j, duration: 0.068, gain: 0.046 * v, type: 'triangle', pan, delay: 0.082, attack: 0.007 });
        break;
      case 'songbird':
        this.playPannedEnvelope({ freqStart: 1650 * j, freqEnd: 2320 * j, duration: 0.08, gain: 0.045 * v, type: 'sine', pan, attack: 0.006 });
        this.playPannedEnvelope({ freqStart: 2240 * j, freqEnd: 1780 * j, duration: 0.09, gain: 0.038 * v, type: 'sine', pan, delay: 0.09, attack: 0.006 });
        break;
      case 'squirrel':
        this.playPannedEnvelope({ freqStart: 1320 * j, freqEnd: 1820 * j, duration: 0.05, gain: 0.04 * v, type: 'triangle', pan, attack: 0.005 });
        this.playPannedEnvelope({ freqStart: 1480 * j, freqEnd: 1120 * j, duration: 0.05, gain: 0.034 * v, type: 'triangle', pan, delay: 0.065, attack: 0.005 });
        break;
      case 'wolf':
        if (event === 'hurt' || event === 'death') {
          this.playPannedEnvelope({ freqStart: 530 * j, freqEnd: 300 * j, duration: 0.24 * durScale, gain: 0.068 * v, type: 'triangle', pan, attack: 0.014 });
        } else {
          this.playPannedEnvelope({ freqStart: 265 * j, freqEnd: 130 * j, duration: 0.14, gain: 0.072 * v, type: 'sawtooth', pan, filterType: 'lowpass', filterFreq: 860, attack: 0.01 });
        }
        break;
      case 'fox':
        this.playPannedEnvelope({ freqStart: 690 * j, freqEnd: 940 * j, duration: 0.11, gain: 0.056 * v, type: 'sine', pan, attack: 0.01 });
        this.playPannedEnvelope({ freqStart: 920 * j, freqEnd: 560 * j, duration: 0.1, gain: 0.045 * v, type: 'sine', pan, delay: 0.08, attack: 0.01 });
        break;
      case 'cat':
      case 'ocelot':
        this.playPannedEnvelope({ freqStart: 520 * j, freqEnd: 780 * j, duration: 0.14, gain: 0.054 * v, type: 'sine', pan, attack: 0.018 });
        this.playPannedEnvelope({ freqStart: 760 * j, freqEnd: 430 * j, duration: 0.18 * durScale, gain: 0.05 * v, type: 'triangle', pan, delay: 0.11, attack: 0.015 });
        break;
      case 'horse':
        this.playPannedEnvelope({
          freqStart: 420 * j,
          freqEnd: 290 * j,
          duration: 0.34 * durScale,
          gain: 0.07 * v,
          type: 'sawtooth',
          pan,
          filterType: 'bandpass',
          filterFreq: 940 * j,
          filterQ: 2.0,
          vibratoHz: 22,
          vibratoDepth: 34,
          attack: 0.02,
        });
        break;
      case 'donkey':
        this.playPannedEnvelope({ freqStart: 510 * j, freqEnd: 430 * j, duration: 0.15, gain: 0.066 * v, type: 'sawtooth', pan, filterType: 'bandpass', filterFreq: 900, attack: 0.015 });
        this.playPannedEnvelope({ freqStart: 270 * j, freqEnd: 210 * j, duration: 0.22 * durScale, gain: 0.07 * v, type: 'sawtooth', pan, delay: 0.17, filterType: 'bandpass', filterFreq: 660, attack: 0.018 });
        break;
      case 'llama':
        this.playPannedEnvelope({ freqStart: 220 * j, freqEnd: 255 * j, duration: 0.26 * durScale, gain: 0.056 * v, type: 'triangle', pan, attack: 0.03 });
        break;
      case 'goat':
        this.playPannedEnvelope({
          freqStart: 360 * j,
          freqEnd: 310 * j,
          duration: 0.28 * durScale,
          gain: 0.064 * v,
          type: 'sawtooth',
          pan,
          filterType: 'bandpass',
          filterFreq: 960,
          vibratoHz: 24,
          vibratoDepth: 18,
          attack: 0.02,
        });
        break;
      case 'bee':
        this.playPannedEnvelope({
          freqStart: 168 * j,
          freqEnd: 158 * j,
          duration: 0.22,
          gain: 0.04 * v,
          type: 'sawtooth',
          pan,
          filterType: 'bandpass',
          filterFreq: 440,
          vibratoHz: 32,
          vibratoDepth: 10,
          attack: 0.02,
        });
        break;
      case 'parrot':
        this.playPannedEnvelope({ freqStart: 1320 * j, freqEnd: 1780 * j, duration: 0.08, gain: 0.05 * v, type: 'sine', pan, attack: 0.008 });
        this.playPannedEnvelope({ freqStart: 1620 * j, freqEnd: 1180 * j, duration: 0.09, gain: 0.042 * v, type: 'sine', pan, delay: 0.095, attack: 0.008 });
        break;
      case 'frog':
        this.playPannedEnvelope({ freqStart: 132 * j, freqEnd: 228 * j, duration: 0.14 * durScale, gain: 0.064 * v, type: 'triangle', pan, filterType: 'lowpass', filterFreq: 520, attack: 0.015 });
        break;
      case 'dolphin':
        this.playPannedEnvelope({ freqStart: 1750 * j, freqEnd: 2550 * j, duration: 0.12, gain: 0.046 * v, type: 'sine', pan, attack: 0.008 });
        this.playPannedEnvelope({ freqStart: 2250 * j, freqEnd: 1850 * j, duration: 0.1, gain: 0.036 * v, type: 'sine', pan, delay: 0.13, attack: 0.008 });
        break;
      case 'polar_bear':
      case 'camel':
        this.playPannedEnvelope({ freqStart: 105 * j, freqEnd: 74 * j, duration: 0.34 * durScale, gain: 0.074 * v, type: 'sawtooth', pan, filterType: 'lowpass', filterFreq: 310, attack: 0.03 });
        break;
      case 'panda':
        this.playPannedEnvelope({ freqStart: 335 * j, freqEnd: 275 * j, duration: 0.24 * durScale, gain: 0.056 * v, type: 'triangle', pan, attack: 0.025 });
        break;
      case 'rabbit':
      case 'axolotl':
      case 'bat':
        this.playPannedEnvelope({
          freqStart: (kind === 'bat' ? 2100 : kind === 'axolotl' ? 1280 : 980) * j,
          freqEnd: (kind === 'bat' ? 1550 : kind === 'axolotl' ? 1640 : 760) * j,
          duration: 0.095,
          gain: 0.04 * v,
          type: 'sine',
          pan,
          attack: 0.008,
        });
        break;
      case 'turtle':
        this.playFilteredNoiseDelayed({ duration: 0.16, gain: 0.036 * v, type: 'lowpass', freq: 540 * j, pan, attack: 0.02 });
        break;
      case 'villager':
        // Warm realistic friendly "Hmm!" vocal formant
        this.playPannedEnvelope({
          freqStart: 184 * j,
          freqEnd: 158 * j,
          duration: 0.22 * durScale,
          gain: 0.066 * v,
          type: 'sawtooth',
          pan,
          filterType: 'bandpass',
          filterFreq: 540 * j,
          filterQ: 2.3,
          attack: 0.022,
        });
        break;
      case 'iron_golem':
        if (event !== 'ambient') {
          const isD = event === 'death';
          this.playPannedEnvelope({ freqStart: 240 * j, freqEnd: (isD ? 56 : 108) * j, duration: isD ? 0.36 : 0.18, gain: 0.088 * v, type: 'triangle', pan, attack: 0.008 });
          this.playPannedEnvelope({ freqStart: 510 * j, freqEnd: (isD ? 180 : 340) * j, duration: isD ? 0.3 : 0.14, gain: 0.052 * v, type: 'sine', pan, attack: 0.006 });
        }
        break;
      case 'zombie':
      case 'drowned':
      case 'husk':
        if (event !== 'ambient') {
          const isD = event === 'death';
          this.playPannedEnvelope({ freqStart: (kind === 'drowned' ? 145 : 170) * j, freqEnd: (isD ? 68 : 102) * j, duration: isD ? 0.38 : 0.18, gain: 0.08 * v, type: 'sawtooth', pan, filterType: 'lowpass', filterFreq: kind === 'drowned' ? 480 : 620, attack: 0.01 });
          this.playFilteredNoiseDelayed({ duration: isD ? 0.24 : 0.12, gain: 0.05 * v, type: 'bandpass', freq: 420 * j, pan, attack: 0.008 });
        }
        break;
      case 'skeleton':
      case 'stray':
      case 'wither_skeleton':
        if (event !== 'ambient') {
          const isD = event === 'death';
          this.playFilteredNoiseDelayed({ duration: isD ? 0.2 : 0.08, gain: 0.072 * v, type: 'bandpass', freq: (kind === 'wither_skeleton' ? 980 : 1850) * j, pan, attack: 0.004 });
          this.playPannedEnvelope({ freqStart: (kind === 'wither_skeleton' ? 460 : 880) * j, freqEnd: (kind === 'wither_skeleton' ? 160 : 340) * j, duration: isD ? 0.24 : 0.09, gain: 0.06 * v, type: 'triangle', pan, delay: 0.02, attack: 0.005 });
        }
        break;
      case 'spider':
      case 'cave_spider':
        if (event !== 'ambient') {
          const isD = event === 'death';
          this.playFilteredNoiseDelayed({ duration: isD ? 0.28 : 0.13, gain: 0.068 * v, type: 'highpass', freq: (kind === 'cave_spider' ? 2400 : 1750) * j, pan, attack: 0.005 });
          this.playPannedEnvelope({ freqStart: 760 * j, freqEnd: (isD ? 190 : 410) * j, duration: isD ? 0.25 : 0.11, gain: 0.048 * v, type: 'sawtooth', pan, filterType: 'bandpass', filterFreq: 1400, attack: 0.005 });
        }
        break;
      case 'creeper':
        if (event !== 'ambient') {
          const isD = event === 'death';
          this.playFilteredNoiseDelayed({ duration: isD ? 0.42 : 0.18, gain: 0.082 * v, type: 'bandpass', freq: 2150 * j, pan, attack: 0.006 });
          this.playPannedEnvelope({ freqStart: 250 * j, freqEnd: (isD ? 92 : 165) * j, duration: isD ? 0.34 : 0.14, gain: 0.042 * v, type: 'triangle', pan, filterType: 'lowpass', filterFreq: 680, attack: 0.008 });
        }
        break;
      case 'enderman':
        if (event !== 'ambient') {
          const isD = event === 'death';
          this.playPannedEnvelope({ freqStart: (isD ? 980 : 620) * j, freqEnd: (isD ? 140 : 1080) * j, duration: isD ? 0.48 : 0.19, gain: 0.076 * v, type: 'sawtooth', pan, filterType: 'bandpass', filterFreq: 1120, vibratoHz: 22, vibratoDepth: 34, attack: 0.008 });
          this.playFilteredNoiseDelayed({ duration: isD ? 0.32 : 0.14, gain: 0.05 * v, type: 'lowpass', freq: 520, pan, attack: 0.008 });
        }
        break;
      case 'witch':
      case 'vindicator':
      case 'pillager':
      case 'evoker':
        if (event !== 'ambient') {
          const isD = event === 'death';
          const baseF = kind === 'witch' ? 320 : 195;
          this.playPannedEnvelope({ freqStart: baseF * j, freqEnd: (isD ? baseF * 0.45 : baseF * 0.72) * j, duration: isD ? 0.34 : 0.16, gain: 0.07 * v, type: 'sawtooth', pan, filterType: 'bandpass', filterFreq: kind === 'witch' ? 920 : 620, attack: 0.008 });
        }
        break;
      case 'blaze':
        if (event !== 'ambient') {
          const isD = event === 'death';
          this.playPannedEnvelope({ freqStart: 560 * j, freqEnd: (isD ? 160 : 320) * j, duration: isD ? 0.35 : 0.14, gain: 0.074 * v, type: 'triangle', pan, attack: 0.005 });
          this.playFilteredNoiseDelayed({ duration: isD ? 0.34 : 0.14, gain: 0.066 * v, type: 'bandpass', freq: 1450 * j, pan, attack: 0.005 });
        }
        break;
      case 'ghast':
        if (event !== 'ambient') {
          const isD = event === 'death';
          this.playPannedEnvelope({ freqStart: 1220 * j, freqEnd: (isD ? 360 : 690) * j, duration: isD ? 0.56 : 0.28, gain: 0.078 * v, type: 'sine', pan, vibratoHz: 11, vibratoDepth: 28, attack: 0.01 });
        }
        break;
      case 'slime':
      case 'magma_cube':
        if (event !== 'ambient') {
          const isD = event === 'death';
          this.playPannedEnvelope({ freqStart: (kind === 'magma_cube' ? 140 : 280) * j, freqEnd: (kind === 'magma_cube' ? 75 : 120) * j, duration: isD ? 0.24 : 0.13, gain: 0.07 * v, type: 'sine', pan, attack: 0.005 });
          this.playFilteredNoiseDelayed({ duration: 0.09, gain: 0.048 * v, type: 'lowpass', freq: kind === 'magma_cube' ? 540 : 980, pan, attack: 0.004 });
        }
        break;
      case 'piglin':
      case 'zombified_piglin':
      case 'hoglin':
        if (event !== 'ambient') {
          const isD = event === 'death';
          this.playPannedEnvelope({ freqStart: (kind === 'hoglin' ? 145 : 225) * j, freqEnd: (isD ? 80 : 140) * j, duration: isD ? 0.3 : 0.15, gain: 0.074 * v, type: 'sawtooth', pan, filterType: 'bandpass', filterFreq: 560, attack: 0.008 });
        }
        break;
      case 'cod':
      case 'salmon':
      case 'pufferfish':
      case 'tropical_fish':
      case 'squid':
        if (event !== 'ambient') {
          this.playFilteredNoiseDelayed({ duration: 0.11, gain: 0.055 * v, type: 'bandpass', freq: 1120 * j, pan, attack: 0.004 });
          this.playPannedEnvelope({ freqStart: 380 * j, freqEnd: 165 * j, duration: 0.09, gain: 0.048 * v, type: 'sine', pan, attack: 0.004 });
        }
        break;
      default:
        if (event !== 'ambient') {
          const isD = event === 'death';
          this.playPannedEnvelope({ freqStart: 195 * j, freqEnd: (isD ? 68 : 98) * j, duration: isD ? 0.26 : 0.13, gain: 0.07 * v, type: 'triangle', pan, attack: 0.005 });
          this.playFilteredNoiseDelayed({ duration: isD ? 0.18 : 0.08, gain: 0.048 * v, type: 'lowpass', freq: 780, pan, attack: 0.004 });
        }
        break;
    }
  }

  fireworkLaunch(pan = 0, volume = 0.7) {
    if (this.muted) return;
    const v = Math.min(1, volume);
    // Ignition spark + airy ascending rocket whistle
    this.playFilteredNoiseDelayed({ duration: 0.45, gain: 0.054 * v, type: 'bandpass', freq: 2300, q: 1.4, pan, attack: 0.015 });
    this.playPannedEnvelope({ freqStart: 290, freqEnd: 1320, duration: 0.42, gain: 0.032 * v, type: 'sine', pan, attack: 0.02 });
  }

  fireworkBurst(pan = 0, volume = 0.85) {
    if (this.muted) return;
    const v = Math.min(1, volume);
    // Concussive sky boom + echoing burst tail + bright crackling stars
    this.playPannedEnvelope({ freqStart: 175, freqEnd: 38, duration: 0.26, gain: 0.098 * v, type: 'triangle', pan, attack: 0.003 });
    this.playFilteredNoiseDelayed({ duration: 0.42, gain: 0.098 * v, type: 'lowpass', freq: 880, pan, attack: 0.004 });
    for (let i = 0; i < 4; i++) {
      this.playFilteredNoiseDelayed({ duration: 0.075, gain: 0.036 * v, type: 'highpass', freq: 2650 + i * 580, pan: pan + (i - 1.5) * 0.12, delay: 0.07 + i * 0.058, attack: 0.003 });
    }
  }

  teaPour(pan = 0, volume = 0.75) {
    if (this.muted) return;
    const v = Math.min(1, volume);
    // Ceramic clink -> warm pouring stream with rising cup resonance as liquid fills
    this.playPannedEnvelope({ freqStart: 1580, freqEnd: 1420, duration: 0.045, gain: 0.024 * v, type: 'sine', pan, attack: 0.003 });
    this.playFilteredNoiseDelayed({ duration: 0.68, gain: 0.048 * v, type: 'bandpass', freq: 1120, q: 1.4, pan, delay: 0.02, attack: 0.04 });
    this.playPannedEnvelope({ freqStart: 460, freqEnd: 920, duration: 0.62, gain: 0.024 * v, type: 'sine', pan, delay: 0.03, vibratoHz: 14, vibratoDepth: 34, attack: 0.04 });
    this.playPannedEnvelope({ freqStart: 920, freqEnd: 1140, duration: 0.18, gain: 0.018 * v, type: 'sine', pan, delay: 0.52, attack: 0.02 });
  }

  achievementUnlock() {
    if (this.muted) return;
    // Joyful warm marimba + celesta ascending arpeggio fanfare
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.playPannedEnvelope({
        freqStart: f,
        freqEnd: f,
        duration: idx === notes.length - 1 ? 0.36 : 0.15,
        gain: idx === notes.length - 1 ? 0.068 : 0.054,
        type: 'sine',
        delay: idx * 0.075,
        attack: 0.008,
      });
      this.playPannedEnvelope({
        freqStart: f * 2,
        freqEnd: f * 2,
        duration: 0.18,
        gain: 0.02,
        type: 'triangle',
        delay: idx * 0.075 + 0.008,
        filterType: 'lowpass',
        filterFreq: 2600,
        attack: 0.008,
      });
    });
  }

  playerHurt() {
    const j = this.jitter(1, 0.07);
    this.playPannedEnvelope({ freqStart: 185 * j, freqEnd: 62 * j, duration: 0.15, gain: 0.14, type: 'triangle', attack: 0.004 });
    this.playFilteredNoiseDelayed({ duration: 0.1, gain: 0.105, type: 'lowpass', freq: 920, attack: 0.003 });
  }

  drownHurt() {
    this.playPannedEnvelope({ freqStart: 240, freqEnd: 110, duration: 0.14, gain: 0.075, type: 'sine' });
    this.waterSplash(0.8);
  }

  creeperHiss(pan = 0, volume = 1) {
    this.playFilteredNoiseDelayed({
      duration: 0.72,
      gain: 0.095 * Math.min(1, volume),
      type: 'highpass',
      freq: 1950,
      pan,
      attack: 0.025,
    });
  }

  ambientBird() {
    const f = 1450 + Math.random() * 400;
    this.playPannedEnvelope({
      freqStart: f,
      freqEnd: f * 1.28,
      duration: 0.12,
      gain: 0.036,
      type: 'sine',
      pan: (Math.random() - 0.5) * 0.9,
      attack: 0.01,
    });
    this.playPannedEnvelope({
      freqStart: f * 1.35,
      freqEnd: f * 1.02,
      duration: 0.14,
      gain: 0.03,
      type: 'sine',
      delay: 0.1,
      pan: (Math.random() - 0.5) * 0.9,
      attack: 0.01,
    });
  }

  ambientCricket() {
    const f = 3200 + Math.random() * 600;
    this.playPannedEnvelope({
      freqStart: f,
      freqEnd: f,
      duration: 0.06,
      gain: 0.02,
      type: 'triangle',
      pan: (Math.random() - 0.5) * 0.8,
      attack: 0.005,
    });
  }

  updateEnvironmentAmbient(dimension: string, isRaining: boolean, biome: string, isUnderground: boolean, inWater: boolean) {
    if (this.muted) return;
    if (dimension === 'nether') {
      if (Math.random() < 0.28) this.ambientLava((Math.random() - 0.5) * 0.8, 0.7);
    } else if (inWater) {
      if (Math.random() < 0.35) this.waterSwim();
    } else if (isUnderground) {
      const r = Math.random();
      if (r < 0.25) this.ambientCave();
      else if (r < 0.45) this.ambientDrip();
      else if (r < 0.6) this.ambientCavePebble();
    } else if (isRaining) {
      this.ambientRain(false);
    } else {
      const r = Math.random();
      if (biome === 'forest' || biome === 'birch_forest' || biome === 'flower_forest' || biome === 'meadow') {
        if (r < 0.32) this.ambientBird();
        else if (r < 0.52) this.ambientWind();
      } else {
        if (r < 0.35) this.ambientWind();
      }
    }
  }

  uiClick() {
    const j = this.jitter(1, 0.03);
    this.playPannedEnvelope({ freqStart: 540 * j, freqEnd: 410 * j, duration: 0.045, gain: 0.032, type: 'sine', attack: 0.004 });
    this.playFilteredNoiseDelayed({ duration: 0.024, gain: 0.015, type: 'bandpass', freq: 1100 * j, q: 1.8, attack: 0.004 });
  }

  craft() {
    this.playPannedEnvelope({ freqStart: 392, freqEnd: 523.25, duration: 0.085, gain: 0.048, type: 'sine', attack: 0.007 });
    this.playPannedEnvelope({ freqStart: 523.25, freqEnd: 659.25, duration: 0.11, gain: 0.046, type: 'sine', delay: 0.06, attack: 0.008 });
    this.playPannedEnvelope({ freqStart: 783.99, freqEnd: 783.99, duration: 0.14, gain: 0.03, type: 'triangle', delay: 0.11, filterType: 'lowpass', filterFreq: 1800, attack: 0.008 });
  }

  pickup() {
    const j = this.jitter(1, 0.08);
    this.playPannedEnvelope({ freqStart: 520 * j, freqEnd: 980 * j, duration: 0.065, gain: 0.044, type: 'sine', attack: 0.005 });
  }

  trade() {
    this.playPannedEnvelope({ freqStart: 523.25, freqEnd: 659.25, duration: 0.1, gain: 0.048, type: 'sine', attack: 0.009 });
    this.playPannedEnvelope({ freqStart: 659.25, freqEnd: 783.99, duration: 0.13, gain: 0.048, type: 'sine', delay: 0.085, attack: 0.009 });
    this.playPannedEnvelope({ freqStart: 1046.5, freqEnd: 1046.5, duration: 0.16, gain: 0.024, type: 'sine', delay: 0.15, attack: 0.01 });
  }

  chestOpen() {
    // Iron clasp release -> creaky wooden chest lid -> cushioned lid rest
    this.playPannedEnvelope({ freqStart: 360, freqEnd: 210, duration: 0.042, gain: 0.042, type: 'triangle', filterType: 'lowpass', filterFreq: 820, attack: 0.004 });
    this.playPannedEnvelope({ freqStart: 148, freqEnd: 238, duration: 0.22, gain: 0.056, type: 'triangle', delay: 0.03, filterType: 'bandpass', filterFreq: 420, filterQ: 2.3, attack: 0.022 });
    this.playFilteredNoiseDelayed({ duration: 0.18, gain: 0.038, type: 'bandpass', freq: 620, q: 1.7, delay: 0.035, attack: 0.02 });
    this.playPannedEnvelope({ freqStart: 135, freqEnd: 74, duration: 0.085, gain: 0.04, type: 'sine', delay: 0.2, attack: 0.008 });
  }

  door(opening = true) {
    if (opening) {
      // Brass latch release + realistic wooden stick-slip hinge creak pulses
      this.playPannedEnvelope({ freqStart: 420, freqEnd: 240, duration: 0.044, gain: 0.046, type: 'triangle', filterType: 'lowpass', filterFreq: 920, attack: 0.004 });
      this.playFilteredNoiseDelayed({ duration: 0.034, gain: 0.026, type: 'bandpass', freq: 980, q: 1.8, attack: 0.004 });
      this.playPannedEnvelope({ freqStart: 172, freqEnd: 252, duration: 0.11, gain: 0.056, type: 'triangle', delay: 0.035, filterType: 'bandpass', filterFreq: 510, filterQ: 2.7, attack: 0.016 });
      this.playPannedEnvelope({ freqStart: 196, freqEnd: 274, duration: 0.13, gain: 0.048, type: 'triangle', delay: 0.13, filterType: 'bandpass', filterFreq: 540, filterQ: 2.6, attack: 0.018 });
      this.playFilteredNoiseDelayed({ duration: 0.21, gain: 0.034, type: 'bandpass', freq: 680, q: 2.0, delay: 0.04, attack: 0.02 });
    } else {
      // Door air sweep + solid wooden doorframe thud + crisp latch click
      this.playFilteredNoiseDelayed({ duration: 0.09, gain: 0.034, type: 'bandpass', freq: 500, q: 1.1, attack: 0.015 });
      this.playPannedEnvelope({ freqStart: 146, freqEnd: 58, duration: 0.15, gain: 0.084, type: 'sine', delay: 0.055, attack: 0.004 });
      this.playPannedEnvelope({ freqStart: 250, freqEnd: 112, duration: 0.072, gain: 0.044, type: 'triangle', delay: 0.058, filterType: 'lowpass', filterFreq: 720, attack: 0.004 });
      this.playPannedEnvelope({ freqStart: 620, freqEnd: 340, duration: 0.035, gain: 0.032, type: 'triangle', delay: 0.078, filterType: 'lowpass', filterFreq: 1100, attack: 0.003 });
    }
  }

  sleep() {}

  eat() {
    this.playPannedEnvelope({ freqStart: 320, freqEnd: 460, duration: 0.11, gain: 0.038, type: 'sine', attack: 0.012 });
  }

  eatCrunch() {
    const j = this.jitter(1, 0.11);
    this.playPannedEnvelope({ freqStart: 142 * j, freqEnd: 82 * j, duration: 0.055, gain: 0.026, type: 'sine', attack: 0.006 });
    this.playFilteredNoiseDelayed({ duration: 0.072, gain: 0.056, type: 'bandpass', freq: 1180 * j, q: 1.2, attack: 0.006 });
    this.playFilteredNoiseDelayed({ duration: 0.052, gain: 0.04, type: 'bandpass', freq: 1620 * j, q: 1.3, delay: 0.035, attack: 0.006 });
  }

  drinkWater() {
    // Soft liquid glugs + gentle sip slosh
    this.playFilteredNoise({ duration: 0.28, gain: 0.044, type: 'bandpass', freq: 620, q: 1.4, attack: 0.02 });
    this.playPannedEnvelope({ freqStart: 270, freqEnd: 430, duration: 0.095, gain: 0.028, type: 'sine', attack: 0.014 });
    this.playPannedEnvelope({ freqStart: 310, freqEnd: 470, duration: 0.095, gain: 0.024, type: 'sine', delay: 0.13, attack: 0.014 });
  }

  bowShoot(pan = 0, volume = 1) {
    const v = Math.max(0.2, Math.min(1, volume));
    // Crisp bowstring snap + fast arrow fletching air whistle
    this.playPannedEnvelope({ freqStart: 340, freqEnd: 132, duration: 0.105, gain: 0.055 * v, type: 'triangle', pan, filterType: 'lowpass', filterFreq: 1120, attack: 0.003 });
    this.playFilteredNoiseDelayed({ duration: 0.095, gain: 0.05 * v, type: 'bandpass', freq: 1580, q: 1.4, pan, delay: 0.01, attack: 0.004 });
    this.playPannedEnvelope({ freqStart: 1450, freqEnd: 740, duration: 0.08, gain: 0.018 * v, type: 'sine', pan, delay: 0.015, attack: 0.004 });
  }

  shear() {
    this.playFilteredNoiseDelayed({ duration: 0.048, gain: 0.046, type: 'bandpass', freq: 2150, q: 1.8, attack: 0.004 });
    this.playFilteredNoiseDelayed({ duration: 0.054, gain: 0.042, type: 'bandpass', freq: 2450, q: 1.8, delay: 0.062, attack: 0.004 });
  }

  milkCow() {
    this.playFilteredNoiseDelayed({ duration: 0.22, gain: 0.048, type: 'bandpass', freq: 760, q: 1.35, attack: 0.016 });
    this.playPannedEnvelope({ freqStart: 420, freqEnd: 640, duration: 0.12, gain: 0.022, type: 'sine', delay: 0.04, attack: 0.01 });
  }

  tillDirt() {
    this.blockPlace('dirt', 0, 0.85);
  }

  boneMeal() {
    this.playPannedEnvelope({ freqStart: 523.25, freqEnd: 783.99, duration: 0.12, gain: 0.038, type: 'sine', attack: 0.009 });
    this.playPannedEnvelope({ freqStart: 783.99, freqEnd: 1046.5, duration: 0.14, gain: 0.028, type: 'sine', delay: 0.055, attack: 0.01 });
  }

  hitMob() {
    const j = this.jitter(1, 0.08);
    this.playPannedEnvelope({ freqStart: 148 * j, freqEnd: 50 * j, duration: 0.095, gain: 0.084, type: 'sine', attack: 0.004 });
    this.playPannedEnvelope({ freqStart: 225 * j, freqEnd: 92 * j, duration: 0.065, gain: 0.042, type: 'triangle', filterType: 'lowpass', filterFreq: 760, attack: 0.004 });
    this.playFilteredNoiseDelayed({ duration: 0.065, gain: 0.056, type: 'lowpass', freq: 780 * j, attack: 0.004 });
  }

  switchMode() {
    this.uiClick();
  }

  swing() {
    this.playFilteredNoiseDelayed({ duration: 0.082, gain: 0.032, type: 'bandpass', freq: 540, q: 1.0, attack: 0.01 });
  }

  // === REALISTIC ENVIRONMENTAL, WEATHER & WATER ACOUSTICS ===
  thunder() {
    // Sharp close lightning crack -> deep rolling cloud thunder -> fading distant rumble
    this.playFilteredNoise({ duration: 0.16, gain: 0.19, type: 'bandpass', freq: 920, q: 0.85, attack: 0.004 });
    this.playFilteredNoiseDelayed({ duration: 2.7, gain: 0.22, type: 'lowpass', freq: 185, delay: 0.08, attack: 0.05 });
    this.playFilteredNoiseDelayed({ duration: 1.9, gain: 0.14, type: 'bandpass', freq: 92, q: 0.7, delay: 0.45, attack: 0.18 });
  }

  explosion(pan = 0, volume = 1) {
    const v = Math.min(1, volume);
    // Deep shockwave thump + roaring blast + falling debris scatter
    this.playPannedEnvelope({ freqStart: 92, freqEnd: 26, duration: 0.34, gain: 0.22 * v, type: 'sine', pan, attack: 0.004 });
    this.playFilteredNoise({ duration: 0.78, gain: 0.19 * v, type: 'lowpass', freq: 310, pan, attack: 0.008 });
    this.playFilteredNoiseDelayed({ duration: 0.38, gain: 0.085 * v, type: 'bandpass', freq: 1120, q: 1.1, pan, delay: 0.1, attack: 0.01 });
  }

  lavaHiss(pan = 0, volume = 1) {
    this.playFilteredNoise({
      duration: 0.55,
      gain: 0.065 * Math.min(1, volume),
      type: 'highpass',
      freq: 2600,
      pan,
      attack: 0.02,
    });
  }

  waterSplash(intensity = 1) {
    const k = Math.max(0.35, Math.min(1.4, intensity));
    const j = this.jitter(1, 0.08);
    // Realistic plunging splash: sub water displacement + churning foam + secondary droplets
    this.playPannedEnvelope({ freqStart: 162 * j, freqEnd: 48 * j, duration: 0.16, gain: 0.08 * k, type: 'sine', attack: 0.006 });
    this.playFilteredNoise({ duration: 0.34, gain: 0.092 * k, type: 'bandpass', freq: 840 * j, q: 0.95, attack: 0.01 });
    this.playFilteredNoiseDelayed({ duration: 0.25, gain: 0.056 * k, type: 'bandpass', freq: 1520 * j, q: 1.05, delay: 0.045, attack: 0.01 });
    this.playPannedEnvelope({ freqStart: 380 * j, freqEnd: 680 * j, duration: 0.085, gain: 0.032 * k, type: 'sine', delay: 0.075, attack: 0.006 });
    this.playPannedEnvelope({ freqStart: 540 * j, freqEnd: 880 * j, duration: 0.072, gain: 0.024 * k, type: 'sine', delay: 0.135, attack: 0.006 });
  }

  waterSwim(fast = false) {
    const j = this.jitter(1, 0.09);
    const k = fast ? 1.25 : 1.0;
    this.playPannedEnvelope({ freqStart: (fast ? 205 : 165) * j, freqEnd: 94 * j, duration: fast ? 0.14 : 0.18, gain: 0.046 * k, type: 'sine', attack: 0.016 });
    this.playFilteredNoise({ duration: fast ? 0.22 : 0.28, gain: 0.048 * k, type: 'bandpass', freq: (fast ? 840 : 620) * j, q: 1.3, attack: 0.018 });
    this.playFilteredNoiseDelayed({ duration: 0.18, gain: 0.032 * k, type: 'bandpass', freq: (fast ? 1460 : 1120) * j, q: 1.05, delay: 0.032, attack: 0.015 });
  }

  ambientRain(isThunder = false) {
    this.playFilteredNoise({
      duration: 0.95,
      gain: isThunder ? 0.075 : 0.048,
      type: 'bandpass',
      freq: isThunder ? 1400 : 1850,
      q: 0.55,
      attack: 0.15,
    });
  }

  ambientWind() {
    this.playFilteredNoise({
      duration: 2.8,
      gain: 0.035,
      type: 'bandpass',
      freq: 380 + Math.random() * 220,
      q: 1.8,
      attack: 0.85,
    });
  }

  /** Continuous high-mountain howling wind audio whose intensity scales with altitude & exposure. */
  updateMountainWind(intensity: number) {
    const targetGain = this.muted || intensity <= 0.02 ? 0.0001 : Math.min(0.088, intensity * 0.075);
    if (targetGain <= 0.0002) {
      if (this.mountainWindActive && this.ctx && this.mountainWindGain) {
        const now = this.ctx.currentTime;
        this.mountainWindGain.gain.setTargetAtTime(0.0001, now, 0.25);
      }
      return;
    }
    const ctx = this.ensureCtx();
    if (!ctx || ctx.state !== 'running') return;
    if (!this.mountainWindActive) {
      try {
        const src = ctx.createBufferSource();
        src.buffer = this.getNoiseBuffer(ctx);
        src.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(420, ctx.currentTime);
        filter.Q.setValueAtTime(2.6, ctx.currentTime);

        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(0.18, ctx.currentTime);

        const lfoDepth = ctx.createGain();
        lfoDepth.gain.setValueAtTime(210, ctx.currentTime);
        lfo.connect(lfoDepth);
        lfoDepth.connect(filter.frequency);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        src.start();
        lfo.start();
        this.mountainWindNoise = src;
        this.mountainWindFilter = filter;
        this.mountainWindLfo = lfo;
        this.mountainWindGain = gain;
        this.mountainWindActive = true;
      } catch {
        return;
      }
    }
    if (this.mountainWindGain && this.mountainWindFilter) {
      const now = ctx.currentTime;
      this.mountainWindGain.gain.setTargetAtTime(targetGain, now, 0.28);
      this.mountainWindFilter.frequency.setTargetAtTime(340 + Math.min(1, intensity) * 240, now, 0.4);
    }
  }

  stopMountainWind() {
    if (!this.mountainWindActive || !this.ctx || !this.mountainWindGain) return;
    const now = this.ctx.currentTime;
    this.mountainWindGain.gain.setTargetAtTime(0.0001, now, 0.15);
  }

  ambientCave() {
    this.playTone({ freqStart: 58 + Math.random() * 14, freqEnd: 46, duration: 3.6, gain: 0.03, type: 'sine' });
    this.playFilteredNoise({ duration: 2.6, gain: 0.02, type: 'lowpass', freq: 140, attack: 0.9 });
  }

  ambientDrip() {
    const f = 920 + Math.random() * 520;
    this.playTone({
      freqStart: f,
      freqEnd: f * 0.62,
      duration: 0.11,
      gain: 0.032,
      type: 'sine',
      pan: (Math.random() - 0.5) * 0.8,
    });
  }

  ambientCavePebble() {
    this.playFilteredNoise({
      duration: 0.16,
      gain: 0.026,
      type: 'highpass',
      freq: 2100,
      pan: (Math.random() - 0.5) * 0.9,
      attack: 0.01,
    });
  }

  ambientLava(pan = 0, volume = 1) {
    this.playFilteredNoise({
      duration: 1.1,
      gain: 0.04 * Math.min(1, volume),
      type: 'lowpass',
      freq: 240,
      pan,
      attack: 0.2,
    });
  }

  ambientWater(pan = 0, volume = 1) {
    this.playFilteredNoise({
      duration: 1.25,
      gain: 0.034 * Math.min(1, volume),
      type: 'bandpass',
      freq: 820,
      q: 0.9,
      pan,
      attack: 0.25,
    });
  }

  ambientBiome(biome?: string, _isNight = false, isWinter = false) {
    if (biome === 'ocean' || biome === 'warm_ocean' || biome === 'stony_shore') {
      this.ambientWater((Math.random() - 0.5) * 0.5, 1.1);
    } else if (isWinter || biome === 'mountains' || biome === 'snowy_plains' || biome === 'ice_spikes' || biome === 'desert' || biome === 'badlands') {
      this.ambientWind();
    } else if (Math.random() < 0.65) {
      this.playFilteredNoise({
        duration: 2.1,
        gain: 0.022,
        type: 'bandpass',
        freq: 520 + Math.random() * 180,
        q: 1.4,
        attack: 0.7,
      });
    }
  }

  flintIgnite() {
    this.playFilteredNoise({
      duration: 0.14,
      gain: 0.13,
      type: 'highpass',
      freq: 2200,
      q: 1.5,
      attack: 0.004,
    });
    this.playTone({
      freqStart: 1350,
      freqEnd: 780,
      duration: 0.08,
      gain: 0.07,
      type: 'triangle',
    });
  }

  portalTravel() {
    this.playFilteredNoise({
      duration: 0.75,
      gain: 0.12,
      type: 'bandpass',
      freq: 520,
      q: 1.1,
      attack: 0.18,
    });
    this.playTone({
      freqStart: 190,
      freqEnd: 460,
      duration: 0.62,
      gain: 0.085,
      type: 'sine',
    });
  }

  enderTeleport(pan = 0, volume = 1) {
    const v = Math.max(0.25, Math.min(1, volume));
    this.playFilteredNoise({
      duration: 0.16,
      gain: 0.075 * v,
      type: 'bandpass',
      freq: 1480,
      q: 2.2,
      pan,
      attack: 0.006,
    });
    this.playPannedEnvelope({
      freqStart: 920,
      freqEnd: 280,
      duration: 0.18,
      gain: 0.065 * v,
      type: 'triangle',
      pan,
      attack: 0.008,
    });
    this.playPannedEnvelope({
      freqStart: 420,
      freqEnd: 880,
      duration: 0.14,
      gain: 0.05 * v,
      type: 'sine',
      delay: 0.04,
      pan,
    });
  }

  petHappy() {
    this.playTone({ freqStart: 560, freqEnd: 780, duration: 0.12, gain: 0.055, type: 'sine' });
    this.playPannedEnvelope({ freqStart: 780, freqEnd: 1040, duration: 0.14, gain: 0.045, type: 'triangle', delay: 0.08 });
  }

  fishingCast() {
    // Rod whip swish -> line fly -> water plop droplet
    this.playFilteredNoise({ duration: 0.13, gain: 0.05, type: 'bandpass', freq: 1520, q: 1.8, attack: 0.008 });
    this.playPannedEnvelope({ freqStart: 420, freqEnd: 720, duration: 0.075, gain: 0.036, type: 'sine', delay: 0.14, attack: 0.006 });
    this.playFilteredNoiseDelayed({ duration: 0.085, gain: 0.042, type: 'bandpass', freq: 920, q: 1.2, delay: 0.15, attack: 0.006 });
  }

  fishingBite() {
    this.playFilteredNoise({ duration: 0.18, gain: 0.075, type: 'bandpass', freq: 940, q: 1.1, attack: 0.006 });
    this.playTone({ freqStart: 420, freqEnd: 740, duration: 0.11, gain: 0.06, type: 'triangle' });
  }

  fishingCatch() {
    this.waterSplash(0.65);
    this.playTone({ freqStart: 523.25, freqEnd: 659.25, duration: 0.12, gain: 0.062, type: 'triangle' });
    this.playPannedEnvelope({ freqStart: 659.25, freqEnd: 783.99, duration: 0.14, gain: 0.058, type: 'triangle', delay: 0.09 });
    this.playPannedEnvelope({ freqStart: 783.99, freqEnd: 1046.5, duration: 0.22, gain: 0.062, type: 'sine', delay: 0.18 });
  }

  campfireSizzle(pan = 0, volume = 0.5) {
    // Organic wood crackle pops + soft glowing ember hiss
    this.playFilteredNoise({ duration: 0.2, gain: 0.028 * volume, type: 'highpass', freq: 3200, pan, attack: 0.015 });
    this.playPannedEnvelope({ freqStart: 1200 + Math.random() * 600, freqEnd: 620, duration: 0.028, gain: 0.022 * volume, type: 'triangle', pan, delay: 0.04, attack: 0.002 });
  }
}

export const audio = new AmbientAudio();
