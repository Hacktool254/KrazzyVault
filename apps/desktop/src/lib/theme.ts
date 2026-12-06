export interface KVTheme {
  name: string;
  bg: string;
  surface: string;
  surfaceEl: string;
  ink: string;
  ink2: string;
  ink3: string;
  accent: string;
  accentDim: string;
  danger: string;
  warning: string;
  fontSans: string;
  fontMono: string;
  animSpeed: number;    // multiplier: 0=off, 0.5, 1, 2
  density: 'compact' | 'comfortable' | 'spacious';
}

export const PRESET_THEMES: Record<string, KVTheme> = {
  midnight: {
    name: 'Midnight Dark',
    bg: '#0A0A0F', surface: '#111118', surfaceEl: '#1A1A24',
    ink: '#F0F0F5', ink2: '#8A8A9E', ink3: '#4A4A5E',
    accent: '#00C896', accentDim: '#007A5C',
    danger: '#E05252', warning: '#D4944A',
    fontSans: "'Geist', 'IBM Plex Sans', system-ui, sans-serif",
    fontMono: "'Geist Mono', 'JetBrains Mono', monospace",
    animSpeed: 1, density: 'comfortable',
  },
  arctic: {
    name: 'Arctic',
    bg: '#F0F4F8', surface: '#FFFFFF', surfaceEl: '#E8EEF4',
    ink: '#1A2332', ink2: '#5A6B7C', ink3: '#9AAAB8',
    accent: '#0080FF', accentDim: '#0060CC',
    danger: '#E05252', warning: '#D4944A',
    fontSans: "'IBM Plex Sans', system-ui, sans-serif",
    fontMono: "'IBM Plex Mono', monospace",
    animSpeed: 1, density: 'comfortable',
  },
  obsidian: {
    name: 'Obsidian',
    bg: '#0D0D0D', surface: '#161616', surfaceEl: '#202020',
    ink: '#EBEBEB', ink2: '#888888', ink3: '#454545',
    accent: '#FF6B35', accentDim: '#CC5220',
    danger: '#FF4444', warning: '#FFB300',
    fontSans: "'Space Grotesk', system-ui, sans-serif",
    fontMono: "'Space Mono', monospace",
    animSpeed: 1, density: 'comfortable',
  },
  sunset: {
    name: 'Sunset Gradient',
    bg: '#12080F', surface: '#1E0F1A', surfaceEl: '#2A1524',
    ink: '#F5E6F0', ink2: '#B88FA8', ink3: '#5E3A52',
    accent: '#FF5FA0', accentDim: '#CC3870',
    danger: '#FF4444', warning: '#FFB300',
    fontSans: "'Outfit', system-ui, sans-serif",
    fontMono: "'Fira Code', monospace",
    animSpeed: 1, density: 'comfortable',
  },
  classicDark: {
    name: 'Classic Dark',
    bg: '#1E1E1E', surface: '#252526', surfaceEl: '#2D2D30',
    ink: '#D4D4D4', ink2: '#858585', ink3: '#404040',
    accent: '#569CD6', accentDim: '#3A7BB5',
    danger: '#F44747', warning: '#CE9178',
    fontSans: "'Segoe UI', system-ui, sans-serif",
    fontMono: "'Consolas', monospace",
    animSpeed: 1, density: 'comfortable',
  },
};

/** Apply a theme by injecting CSS custom properties onto :root */
export function applyTheme(theme: KVTheme): void {
  const root = document.documentElement;
  const map: Record<string, string> = {
    '--kv-bg':          theme.bg,
    '--kv-surface':     theme.surface,
    '--kv-surface-el':  theme.surfaceEl,
    '--kv-ink':         theme.ink,
    '--kv-ink-2':       theme.ink2,
    '--kv-ink-3':       theme.ink3,
    '--kv-accent':      theme.accent,
    '--kv-accent-dim':  theme.accentDim,
    '--kv-danger':      theme.danger,
    '--kv-warning':     theme.warning,
    '--kv-font-sans':   theme.fontSans,
    '--kv-font-mono':   theme.fontMono,
  };

  // Animate the crossfade
  root.style.transition = 'background-color 300ms ease, color 300ms ease';
  for (const [k, v] of Object.entries(map)) {
    root.style.setProperty(k, v);
  }

  // Density class
  root.classList.remove('kv-compact', 'kv-comfortable', 'kv-spacious');
  root.classList.add(`kv-${theme.density}`);

  // Animation speed
  if (theme.animSpeed === 0) {
    root.style.setProperty('--kv-anim-speed', '0');
  } else {
    root.style.setProperty('--kv-anim-speed', String(theme.animSpeed));
  }
}

export function exportThemeJson(theme: KVTheme): string {
  return JSON.stringify(theme, null, 2);
}

export function importThemeJson(json: string): KVTheme | null {
  try {
    return JSON.parse(json) as KVTheme;
  } catch {
    return null;
  }
}
