import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from './logic';
import { SCHEMA_VERSION, SETTINGS_KEY, loadSettings, saveSettings } from './storage';
import type { ConverterSettings } from './types';

const settings: ConverterSettings = {
  category: 'temperature',
  fromUnit: 'celsius',
  toUnit: 'kelvin',
};

describe('storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('保存した設定を読み戻せる', () => {
    saveSettings(settings);
    expect(loadSettings()).toEqual(settings);
  });

  it('保存形式はスキーマバージョン付き', () => {
    saveSettings(settings);
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}');
    expect(raw.version).toBe(SCHEMA_VERSION);
    expect(raw.settings).toEqual(settings);
  });

  it('未保存なら既定値を返す', () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('壊れたJSONは既定値として扱う', () => {
    localStorage.setItem(SETTINGS_KEY, '{broken');
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('未知のバージョンは既定値として扱う', () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ version: 999, settings }));
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('settingsがオブジェクトでなければ既定値を返す', () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ version: SCHEMA_VERSION, settings: 'x' }));
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ version: SCHEMA_VERSION }));
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('未知のカテゴリ・単位は正規化して読む', () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        version: SCHEMA_VERSION,
        settings: { category: 'weight', fromUnit: 'cm', toUnit: 'g' },
      }),
    );
    expect(loadSettings()).toEqual({ category: 'weight', fromUnit: 'kg', toUnit: 'g' });
  });

  it('保存時に不正な設定を正規化する', () => {
    saveSettings({ category: 'weight', fromUnit: 'cm', toUnit: 'g' });
    expect(loadSettings()).toEqual({ category: 'weight', fromUnit: 'kg', toUnit: 'g' });
  });
});
