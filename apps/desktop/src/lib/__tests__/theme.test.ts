import { describe, it, expect } from 'vitest';
import { PRESET_THEMES, exportThemeJson, importThemeJson } from '../theme';

describe('PRESET_THEMES', () => {
  it('has 5 presets', () => {
    expect(Object.keys(PRESET_THEMES)).toHaveLength(5);
  });

  it('each preset has required fields', () => {
    for (const theme of Object.values(PRESET_THEMES)) {
      expect(theme.bg).toMatch(/^#/);
      expect(theme.accent).toMatch(/^#/);
      expect(theme.name).toBeTruthy();
    }
  });
});

describe('exportThemeJson / importThemeJson', () => {
  it('roundtrips correctly', () => {
    const original = PRESET_THEMES.midnight;
    const json = exportThemeJson(original);
    const imported = importThemeJson(json);
    expect(imported?.name).toBe(original.name);
    expect(imported?.accent).toBe(original.accent);
  });

  it('returns null for invalid JSON', () => {
    expect(importThemeJson('not-json')).toBeNull();
  });
});
