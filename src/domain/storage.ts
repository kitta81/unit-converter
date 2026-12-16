import { DEFAULT_SETTINGS, normalizeSettings } from './logic';
import type { ConverterSettings } from './types';

/**
 * 設定（カテゴリ・変換元・変換先の選択）だけをlocalStorageに保存する。
 * 入力値は保存しない。
 */
export const SETTINGS_KEY = 'unit-converter-settings';
export const SCHEMA_VERSION = 1;

interface StoredSettings {
  version: number;
  settings: ConverterSettings;
}

export function loadSettings(): ConverterSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<StoredSettings>;
    if (parsed.version !== SCHEMA_VERSION) return { ...DEFAULT_SETTINGS };
    if (typeof parsed.settings !== 'object' || parsed.settings === null) {
      return { ...DEFAULT_SETTINGS };
    }
    return normalizeSettings(parsed.settings);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: ConverterSettings): void {
  const stored: StoredSettings = { version: SCHEMA_VERSION, settings: normalizeSettings(settings) };
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(stored));
  } catch {
    // 保存できなくても変換自体は続けられるので握りつぶす
  }
}
