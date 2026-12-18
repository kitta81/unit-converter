import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from './logic';
import { SCHEMA_VERSION, SETTINGS_KEY, loadPersistedState, savePersistedState } from './storage';
import type { ConverterSettings, FavoriteConversion } from './types';

const settings: ConverterSettings = {
  category: 'temperature',
  fromUnit: 'celsius',
  toUnit: 'kelvin',
};

const favorites: FavoriteConversion[] = [
  { id: 'fav-1', category: 'length', fromUnit: 'cm', toUnit: 'inch' },
  { id: 'fav-2', category: 'weight', fromUnit: 'kg', toUnit: 'lb' },
];

describe('storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('保存した設定とお気に入りを読み戻せる', () => {
    savePersistedState(settings, favorites);
    expect(loadPersistedState()).toEqual({ settings, favorites });
  });

  it('保存形式はスキーマバージョン2でお気に入りを含む', () => {
    savePersistedState(settings, favorites);
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}');
    expect(SCHEMA_VERSION).toBe(2);
    expect(raw.version).toBe(SCHEMA_VERSION);
    expect(raw.settings).toEqual(settings);
    expect(raw.favorites).toEqual(favorites);
  });

  it('未保存なら既定値と空のお気に入りを返す', () => {
    expect(loadPersistedState()).toEqual({ settings: DEFAULT_SETTINGS, favorites: [] });
  });

  it('壊れたJSONは既定値として扱う', () => {
    localStorage.setItem(SETTINGS_KEY, '{broken');
    expect(loadPersistedState()).toEqual({ settings: DEFAULT_SETTINGS, favorites: [] });
  });

  it('旧スキーマ（v1）は設定を移行し、お気に入りは空で始まる', () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ version: 1, settings }));
    expect(loadPersistedState()).toEqual({ settings, favorites: [] });
  });

  it('未知のバージョンは既定値として扱う', () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ version: 999, settings, favorites }));
    expect(loadPersistedState()).toEqual({ settings: DEFAULT_SETTINGS, favorites: [] });
  });

  it('settingsがオブジェクトでなければ既定値を返す', () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ version: SCHEMA_VERSION, settings: 'x', favorites }),
    );
    expect(loadPersistedState()).toEqual({ settings: DEFAULT_SETTINGS, favorites: [] });
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ version: SCHEMA_VERSION }));
    expect(loadPersistedState()).toEqual({ settings: DEFAULT_SETTINGS, favorites: [] });
  });

  it('未知のカテゴリ・単位は正規化して読む', () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        version: SCHEMA_VERSION,
        settings: { category: 'weight', fromUnit: 'cm', toUnit: 'g' },
        favorites: [],
      }),
    );
    expect(loadPersistedState().settings).toEqual({
      category: 'weight',
      fromUnit: 'kg',
      toUnit: 'g',
    });
  });

  it('不正なお気に入りは除外して読む', () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        version: SCHEMA_VERSION,
        settings,
        favorites: [
          favorites[0],
          { id: 'fav-x', category: 'unknown', fromUnit: 'cm', toUnit: 'inch' },
          favorites[0],
        ],
      }),
    );
    expect(loadPersistedState().favorites).toEqual([favorites[0]]);
  });

  it('保存時に不正な設定とお気に入りを正規化する', () => {
    savePersistedState({ category: 'weight', fromUnit: 'cm', toUnit: 'g' }, [
      ...favorites,
      favorites[0],
    ]);
    expect(loadPersistedState()).toEqual({
      settings: { category: 'weight', fromUnit: 'kg', toUnit: 'g' },
      favorites,
    });
  });
});
