export type ThemePaletteId =
  | 'muted-office'
  | 'warm-sage'
  | 'nordic-mist'
  | 'dusty-amethyst'
  | 'win98-studio'
  | 'win98-studio-soft';

export type DayMode = 'day' | 'night';
export type FontStyleId = 'studio' | 'clean-sans' | 'pixel-retro';

export interface ThemeSettings {
  palette: ThemePaletteId;
  dayMode: DayMode;
  fontStyle: FontStyleId;
}

export interface ThemeSwatch {
  bg: string;
  panel: string;
  cta: string;
  lime: string;
  ink: string;
  border: string;
  statusbarBg: string;
}

export interface VanPhongPreset {
  id: ThemePaletteId;
  name: string;
  obsidianName: string;
  tagline: string;
  badge?: string;
  day: ThemeSwatch;
  night: ThemeSwatch;
}

export const PALETTE_STORAGE_KEY = 'vanphong_palette_v1';
export const DAY_MODE_STORAGE_KEY = 'vanphong_day_mode_v1';
export const FONT_STYLE_STORAGE_KEY = 'vanphong_font_style_v1';

export const DEFAULT_THEME_SETTINGS: ThemeSettings = {
  palette: 'muted-office',
  dayMode: 'day',
  fontStyle: 'studio',
};

export const VANPHONG_PRESETS: readonly VanPhongPreset[] = [
  {
    id: 'muted-office',
    name: 'Muted Office',
    obsidianName: 'VanPhong - Muted Office',
    tagline: 'Powder Sky + Warm Paper dịu mắt · Midnight Slate về đêm',
    badge: 'Mặc định Obsidian',
    day: {
      bg: '#DCEBF2',
      panel: '#FAF8F4',
      cta: '#245BB5',
      lime: '#B8DBA0',
      ink: '#1D274D',
      border: '#2C3B6E',
      statusbarBg: '#222E4A',
    },
    night: {
      bg: '#171926',
      panel: '#1E2030',
      cta: '#4A6BC0',
      lime: '#B5DCA0',
      ink: '#E7E9F5',
      border: '#6D78A8',
      statusbarBg: '#141621',
    },
  },
  {
    id: 'warm-sage',
    name: 'Warm Sage',
    obsidianName: 'VanPhong - Warm Sage',
    tagline: 'Giấy sách ngà ấm + Xanh xô thơm · Everforest Slate về đêm',
    day: {
      bg: '#EBE6DC',
      panel: '#F8F5EE',
      cta: '#2D6A4F',
      lime: '#C5DFB3',
      ink: '#232A27',
      border: '#3A4D43',
      statusbarBg: '#26332D',
    },
    night: {
      bg: '#171B19',
      panel: '#1E2421',
      cta: '#357255',
      lime: '#C5DFB3',
      ink: '#E7ECE8',
      border: '#638270',
      statusbarBg: '#141816',
    },
  },
  {
    id: 'nordic-mist',
    name: 'Nordic Mist',
    obsidianName: 'VanPhong - Nordic Mist',
    tagline: 'Sương xanh Bắc Âu + Frost Paper · Tối ưu đọc code C# & Toán',
    day: {
      bg: '#E3E9EF',
      panel: '#F7F9FB',
      cta: '#265C8A',
      lime: '#B8DBC6',
      ink: '#1D2939',
      border: '#34475E',
      statusbarBg: '#233040',
    },
    night: {
      bg: '#181E27',
      panel: '#1F2733',
      cta: '#346B99',
      lime: '#A8D5BA',
      ink: '#E6ECF2',
      border: '#647A94',
      statusbarBg: '#141921',
    },
  },
  {
    id: 'dusty-amethyst',
    name: 'Dusty Amethyst',
    obsidianName: 'VanPhong - Dusty Amethyst',
    tagline: 'Oải hương phấn + Lilac Paper · Soft Plum & Wisteria về đêm',
    day: {
      bg: '#EAE6F2',
      panel: '#FAF8FC',
      cta: '#5E469C',
      lime: '#CBE3B8',
      ink: '#241E38',
      border: '#433666',
      statusbarBg: '#27203C',
    },
    night: {
      bg: '#171524',
      panel: '#1E1B2E',
      cta: '#654EA3',
      lime: '#BFE0A8',
      ink: '#EBE8F5',
      border: '#7D6CA8',
      statusbarBg: '#13111E',
    },
  },
  {
    id: 'win98-studio',
    name: 'Win98 Studio',
    obsidianName: 'VanPhong - Win98 Studio',
    tagline: 'Retro OS cổ điển Warm Putty + Navy · Graphite về đêm',
    day: {
      bg: '#E4E2DC',
      panel: '#FAF9F6',
      cta: '#2B548F',
      lime: '#BFD8B8',
      ink: '#1F2430',
      border: '#3A4152',
      statusbarBg: '#2B3240',
    },
    night: {
      bg: '#181A1F',
      panel: '#20232A',
      cta: '#3A64A3',
      lime: '#B7D4A8',
      ink: '#E8EAEF',
      border: '#6D778E',
      statusbarBg: '#14161A',
    },
  },
  {
    id: 'win98-studio-soft',
    name: 'Win98 Studio Soft',
    obsidianName: 'VanPhong - Win98 Studio Soft',
    tagline: 'Viền mảnh 1px, bóng mềm — siêu êm khi cày đề dài giờ',
    badge: 'Đọc lâu siêu êm',
    day: {
      bg: '#E4E2DC',
      panel: '#FAF9F6',
      cta: '#2B548F',
      lime: '#BFD8B8',
      ink: '#242A38',
      border: '#3A4152',
      statusbarBg: '#E4E2DC',
    },
    night: {
      bg: '#181A1F',
      panel: '#20232A',
      cta: '#3A64A3',
      lime: '#B7D4A8',
      ink: '#E8EAEF',
      border: '#6D778E',
      statusbarBg: '#181A1F',
    },
  },
];

export const FONT_STYLE_OPTIONS: readonly {
  id: FontStyleId;
  label: string;
  description: string;
}[] = [
  {
    id: 'studio',
    label: 'Studio (Chuẩn Obsidian)',
    description:
      'Plus Jakarta Sans cho đề bài & tiêu đề sắc nét · Pixelify Sans cho nút bấm & huy hiệu.',
  },
  {
    id: 'clean-sans',
    label: 'Chữ tròn toàn bộ',
    description:
      'Plus Jakarta Sans đồng nhất từ nút bấm đến bài đọc — cực kỳ gọn mắt khi luyện nhiều đề.',
  },
  {
    id: 'pixel-retro',
    label: 'Pixel cổ điển',
    description:
      'Pixelify Sans cho tiêu đề, thanh điều hướng và nút bấm theo đúng chất retro OS.',
  },
];

const PALETTE_IDS = new Set<string>(VANPHONG_PRESETS.map((p) => p.id));
const FONT_IDS = new Set<string>(FONT_STYLE_OPTIONS.map((f) => f.id));

export function isPaletteId(v: unknown): v is ThemePaletteId {
  return typeof v === 'string' && PALETTE_IDS.has(v);
}

export function isFontStyleId(v: unknown): v is FontStyleId {
  return typeof v === 'string' && FONT_IDS.has(v);
}

export function getPresetMeta(id: ThemePaletteId): VanPhongPreset {
  return VANPHONG_PRESETS.find((p) => p.id === id) ?? VANPHONG_PRESETS[0];
}

export function loadThemeSettings(): ThemeSettings {
  try {
    const p = localStorage.getItem(PALETTE_STORAGE_KEY);
    const d = localStorage.getItem(DAY_MODE_STORAGE_KEY);
    const f = localStorage.getItem(FONT_STYLE_STORAGE_KEY);
    return {
      palette: isPaletteId(p) ? p : DEFAULT_THEME_SETTINGS.palette,
      dayMode: d === 'day' || d === 'night' ? d : DEFAULT_THEME_SETTINGS.dayMode,
      fontStyle: isFontStyleId(f) ? f : DEFAULT_THEME_SETTINGS.fontStyle,
    };
  } catch {
    return DEFAULT_THEME_SETTINGS;
  }
}

export function saveThemeSettings(settings: ThemeSettings): void {
  try {
    localStorage.setItem(PALETTE_STORAGE_KEY, settings.palette);
    localStorage.setItem(DAY_MODE_STORAGE_KEY, settings.dayMode);
    localStorage.setItem(FONT_STYLE_STORAGE_KEY, settings.fontStyle);
  } catch {
    // Ignore storage errors
  }
}

export function applyThemeToDocument(settings: ThemeSettings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-palette', settings.palette);
  root.setAttribute('data-day-mode', settings.dayMode);
  root.setAttribute('data-font-style', settings.fontStyle);
}
