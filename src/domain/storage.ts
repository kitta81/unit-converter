import { DEFAULT_SETTINGS, normalizeFavorites, normalizeSettings } from './logic';
import type { ConverterSettings, FavoriteConversion } from './types';

/**
 * 設定（カテゴリ・変換元・変換先の選択）とお気に入り変換をlocalStorageに保存する。
 * 入力値と変換履歴は保存しない。
 */
export const SETTINGS_KEY = 'unit-converter-settings';
export const SCHEMA_VERSION = 2;

export interface PersistedState {
  settings: ConverterSettings;
  favorites: FavoriteConversion[];
}

interface StoredState {
  version: number;
  settings: ConverterSettings;
  favorites?: FavoriteConversion[];
}

function defaultState(): PersistedState {
  return { settings: { ...DEFAULT_SETTINGS }, favorites: [] };
}

export function loadPersistedState(): PersistedState {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<StoredState>;
    // v1（設定のみ）と現行v2（設定＋お気に入り）を読む。未知のバージョンは既定値
    if (parsed.version !== 1 && parsed.version !== SCHEMA_VERSION) return defaultState();
    if (typeof parsed.settings !== 'object' || parsed.settings === null) {
      return defaultState();
    }
    return {
      settings: normalizeSettings(parsed.settings),
      // v1にはお気に入りがないので空で始まる（次回保存時にv2へ移行する）
      favorites: parsed.version === SCHEMA_VERSION ? normalizeFavorites(parsed.favorites) : [],
    };
  } catch {
    return defaultState();
  }
}

export function savePersistedState(
  settings: ConverterSettings,
  favorites: FavoriteConversion[],
): void {
  const stored: StoredState = {
    version: SCHEMA_VERSION,
    settings: normalizeSettings(settings),
    favorites: normalizeFavorites(favorites),
  };
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(stored));
  } catch {
    // 保存できなくても変換自体は続けられるので握りつぶす
  }
}
