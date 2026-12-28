import { describe, expect, it } from 'vitest';
import {
  CATEGORIES,
  HISTORY_LIMIT,
  addFavorite,
  countFavoritesByCategory,
  countHistoryByCategory,
  addToHistory,
  isFavorite,
  moveFavoriteUp,
  normalizeFavorites,
  removeFavorite,
  DEFAULT_SETTINGS,
  convert,
  convertToAll,
  filterFavorites,
  filterHistory,
  formatFavoritesAsCsv,
  formatHistoryAsCsv,
  formatHistoryDateTime,
  oldestHistoryDate,
  filterUnits,
  formatResult,
  getCategory,
  getUnit,
  normalizeDecimalPlaces,
  normalizeSettings,
  parseInput,
  settingsForCategory,
  swapUnits,
} from './logic';
import type { ConversionHistoryEntry, FavoriteConversion } from './types';

describe('convert（比例変換）', () => {
  it('長さ: 100cm は 1m', () => {
    expect(convert(100, 'length', 'cm', 'm')).toBeCloseTo(1);
  });

  it('長さ: 1インチは 2.54cm', () => {
    expect(convert(1, 'length', 'inch', 'cm')).toBeCloseTo(2.54);
  });

  it('長さ: 1マイルは約1.609km', () => {
    expect(convert(1, 'length', 'mile', 'km')).toBeCloseTo(1.609344);
  });

  it('長さ: 1尺は約30.3cm、1間は6尺', () => {
    expect(convert(1, 'length', 'shaku', 'cm')).toBeCloseTo(30.303, 3);
    expect(convert(1, 'length', 'ken', 'shaku')).toBeCloseTo(6);
  });

  it('重さ: 1ポンドは約453.6g', () => {
    expect(convert(1, 'weight', 'lb', 'g')).toBeCloseTo(453.59237);
  });

  it('重さ: 1貫は3.75kg、1斤は600g', () => {
    expect(convert(1, 'weight', 'kan', 'kg')).toBeCloseTo(3.75);
    expect(convert(1, 'weight', 'kin', 'g')).toBeCloseTo(600);
  });

  it('体積: 大さじ1は小さじ3、1カップは200mL', () => {
    expect(convert(1, 'volume', 'tbsp', 'tsp')).toBeCloseTo(3);
    expect(convert(1, 'volume', 'cup', 'ml')).toBeCloseTo(200);
  });

  it('体積: 1升は10合で約1.8L', () => {
    expect(convert(1, 'volume', 'sho', 'go')).toBeCloseTo(10);
    expect(convert(1, 'volume', 'sho', 'l')).toBeCloseTo(1.8039);
  });

  it('面積: 1坪は約3.306m²、1haは10000m²', () => {
    expect(convert(1, 'area', 'tsubo', 'm2')).toBeCloseTo(3.3058, 4);
    expect(convert(1, 'area', 'ha', 'm2')).toBeCloseTo(10000);
  });

  it('速さ: 36km/h は 10m/s', () => {
    expect(convert(36, 'speed', 'kmh', 'ms')).toBeCloseTo(10);
  });

  it('時間: 1日は24時間、1週は7日', () => {
    expect(convert(1, 'time', 'day', 'hour')).toBeCloseTo(24);
    expect(convert(1, 'time', 'week', 'day')).toBeCloseTo(7);
  });

  it('データ量: 1GB は 1000MB、1GiB は 1024MiB で別物', () => {
    expect(convert(1, 'data', 'gb', 'mb')).toBeCloseTo(1000);
    expect(convert(1, 'data', 'gib', 'mib')).toBeCloseTo(1024);
    expect(convert(1, 'data', 'gb', 'gib')).toBeCloseTo(0.9313, 4);
  });

  it('同じ単位同士は値がそのまま返る', () => {
    expect(convert(42, 'length', 'm', 'm')).toBeCloseTo(42);
    expect(convert(0, 'weight', 'kg', 'lb')).toBe(0);
  });

  it('往復変換で元の値に戻る', () => {
    const there = convert(123.45, 'length', 'cm', 'mile');
    expect(convert(there, 'length', 'mile', 'cm')).toBeCloseTo(123.45);
  });

  it('未知のカテゴリ・単位は例外になる', () => {
    expect(() => getCategory('nope' as never)).toThrow(RangeError);
    expect(() => convert(1, 'length', 'nope', 'm')).toThrow(RangeError);
    expect(() => getUnit('length', 'kg')).toThrow(RangeError);
  });
});

describe('convert（温度のオフセット変換）', () => {
  it('0℃ は 32℉、100℃ は 212℉', () => {
    expect(convert(0, 'temperature', 'celsius', 'fahrenheit')).toBeCloseTo(32);
    expect(convert(100, 'temperature', 'celsius', 'fahrenheit')).toBeCloseTo(212);
  });

  it('-40℃ は -40℉（一致する点）', () => {
    expect(convert(-40, 'temperature', 'celsius', 'fahrenheit')).toBeCloseTo(-40);
    expect(convert(-40, 'temperature', 'fahrenheit', 'celsius')).toBeCloseTo(-40);
  });

  it('0℃ は 273.15K、0K は -273.15℃', () => {
    expect(convert(0, 'temperature', 'celsius', 'kelvin')).toBeCloseTo(273.15);
    expect(convert(0, 'temperature', 'kelvin', 'celsius')).toBeCloseTo(-273.15);
  });

  it('98.6℉ は 37℃（体温）', () => {
    expect(convert(98.6, 'temperature', 'fahrenheit', 'celsius')).toBeCloseTo(37);
  });

  it('温度の往復変換で元の値に戻る', () => {
    const there = convert(25, 'temperature', 'celsius', 'kelvin');
    expect(convert(there, 'temperature', 'kelvin', 'celsius')).toBeCloseTo(25);
  });
});

describe('convertToAll', () => {
  it('カテゴリの全単位分の結果を返し、変換元自身は入力値になる', () => {
    const results = convertToAll(1, 'temperature', 'celsius');
    expect(results).toHaveLength(getCategory('temperature').units.length);
    expect(results.find((r) => r.unit.id === 'celsius')?.value).toBeCloseTo(1);
    expect(results.find((r) => r.unit.id === 'fahrenheit')?.value).toBeCloseTo(33.8);
  });
});

describe('parseInput', () => {
  it('通常の数値・小数・指数表記を受け付ける', () => {
    expect(parseInput('30', 'length', 'cm')).toEqual({ ok: true, value: 30 });
    expect(parseInput(' 2.5 ', 'length', 'cm')).toEqual({ ok: true, value: 2.5 });
    expect(parseInput('1e3', 'length', 'cm')).toEqual({ ok: true, value: 1000 });
    expect(parseInput('0', 'length', 'cm')).toEqual({ ok: true, value: 0 });
  });

  it('カンマ区切りを受け付ける', () => {
    expect(parseInput('1,000', 'length', 'cm')).toEqual({ ok: true, value: 1000 });
  });

  it('空入力はエラー', () => {
    const result = parseInput('  ', 'length', 'cm');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('入力');
  });

  it('非数値はエラー', () => {
    expect(parseInput('abc', 'length', 'cm').ok).toBe(false);
    expect(parseInput('12a', 'length', 'cm').ok).toBe(false);
    expect(parseInput('Infinity', 'length', 'cm').ok).toBe(false);
  });

  it('温度以外では負の値をエラーにする', () => {
    expect(parseInput('-1', 'length', 'cm').ok).toBe(false);
    expect(parseInput('-0.5', 'weight', 'kg').ok).toBe(false);
    expect(parseInput('-1', 'time', 'min').ok).toBe(false);
  });

  it('温度では負の値を許可する', () => {
    expect(parseInput('-10', 'temperature', 'celsius')).toEqual({ ok: true, value: -10 });
    expect(parseInput('-40', 'temperature', 'fahrenheit')).toEqual({ ok: true, value: -40 });
  });

  it('絶対零度未満はエラー、ちょうどは許可する', () => {
    expect(parseInput('-273.15', 'temperature', 'celsius').ok).toBe(true);
    expect(parseInput('-273.16', 'temperature', 'celsius').ok).toBe(false);
    expect(parseInput('-1', 'temperature', 'kelvin').ok).toBe(false);
    expect(parseInput('0', 'temperature', 'kelvin').ok).toBe(true);
    expect(parseInput('-459.67', 'temperature', 'fahrenheit').ok).toBe(true);
    expect(parseInput('-500', 'temperature', 'fahrenheit').ok).toBe(false);
  });
});

describe('formatResult', () => {
  it('整数と小数をそのまま表示する', () => {
    expect(formatResult(0)).toBe('0');
    expect(formatResult(32)).toBe('32');
    expect(formatResult(2.54)).toBe('2.54');
    expect(formatResult(-40)).toBe('-40');
  });

  it('有効数字10桁に丸め、末尾のゼロを落とす', () => {
    expect(formatResult(1 / 3)).toBe('0.3333333333');
    expect(formatResult(11.811023622047244)).toBe('11.81102362');
    expect(formatResult(2.5000000001)).toBe('2.5');
  });

  it('大きな値はカンマ区切りにする', () => {
    expect(formatResult(1234567)).toBe('1,234,567');
    expect(formatResult(1000000)).toBe('1,000,000');
  });

  it('極端に大きい・小さい値は指数表記にする', () => {
    expect(formatResult(1.5e16)).toBe('1.5e+16');
    expect(formatResult(1.23456789e-10)).toBe('1.234568e-10');
  });

  it('有限でない値はダッシュにする', () => {
    expect(formatResult(Number.POSITIVE_INFINITY)).toBe('—');
    expect(formatResult(Number.NaN)).toBe('—');
  });

  it('固定桁では末尾ゼロを含めてその桁数で表示する', () => {
    expect(formatResult(11.811023622047244, 2)).toBe('11.81');
    expect(formatResult(1, 2)).toBe('1.00');
    expect(formatResult(0, 4)).toBe('0.0000');
    expect(formatResult(1234.5, 2)).toBe('1,234.50');
    expect(formatResult(2.5, 0)).toBe('3');
  });

  it('固定桁は指数表記の仮数部にも適用する', () => {
    expect(formatResult(1.5e16, 2)).toBe('1.50e+16');
    expect(formatResult(1.23456789e-10, 4)).toBe('1.2346e-10');
  });

  it('自動は従来どおり有効数字10桁で末尾ゼロを落とす', () => {
    expect(formatResult(11.811023622047244, 'auto')).toBe('11.81102362');
    expect(formatResult(1, 'auto')).toBe('1');
  });
});

describe('normalizeDecimalPlaces', () => {
  it('自動と選択可能な桁数はそのまま通る', () => {
    expect(normalizeDecimalPlaces('auto')).toBe('auto');
    for (const digits of [0, 2, 4, 6, 8, 10]) {
      expect(normalizeDecimalPlaces(digits)).toBe(digits);
    }
  });

  it('不正な値は自動に寄せる', () => {
    expect(normalizeDecimalPlaces(3)).toBe('auto');
    expect(normalizeDecimalPlaces(-2)).toBe('auto');
    expect(normalizeDecimalPlaces('2')).toBe('auto');
    expect(normalizeDecimalPlaces(undefined)).toBe('auto');
  });
});

describe('設定の正規化・切替・入れ替え', () => {
  it('既定設定は長さ cm→inch', () => {
    expect(DEFAULT_SETTINGS).toEqual({ category: 'length', fromUnit: 'cm', toUnit: 'inch' });
  });

  it('正常な設定はそのまま通る', () => {
    const settings = { category: 'weight' as const, fromUnit: 'kg', toUnit: 'g' };
    expect(normalizeSettings(settings)).toEqual(settings);
  });

  it('未知のカテゴリは既定カテゴリに寄せる', () => {
    expect(normalizeSettings({ category: 'nope' as never, fromUnit: 'x', toUnit: 'y' })).toEqual(
      DEFAULT_SETTINGS,
    );
    expect(normalizeSettings({})).toEqual(DEFAULT_SETTINGS);
  });

  it('カテゴリに無い単位はそのカテゴリの既定に寄せる', () => {
    expect(normalizeSettings({ category: 'weight', fromUnit: 'cm', toUnit: 'g' })).toEqual({
      category: 'weight',
      fromUnit: 'kg',
      toUnit: 'g',
    });
  });

  it('カテゴリ切替でそのカテゴリの既定単位になる', () => {
    expect(settingsForCategory('temperature')).toEqual({
      category: 'temperature',
      fromUnit: 'celsius',
      toUnit: 'fahrenheit',
    });
  });

  it('入れ替えで変換元と変換先が反転し、2回で元に戻る', () => {
    const settings = { category: 'length' as const, fromUnit: 'cm', toUnit: 'inch' };
    const swapped = swapUnits(settings);
    expect(swapped).toEqual({ category: 'length', fromUnit: 'inch', toUnit: 'cm' });
    expect(swapUnits(swapped)).toEqual(settings);
  });

  it('全カテゴリの既定単位が実在し、単位IDが重複しない', () => {
    for (const category of CATEGORIES) {
      const ids = category.units.map((u) => u.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids).toContain(category.defaultFrom);
      expect(ids).toContain(category.defaultTo);
    }
  });
});

describe('addToHistory（変換履歴）', () => {
  const entry = (inputValue: number): ConversionHistoryEntry => ({
    id: `entry-${inputValue}`,
    category: 'length' as const,
    fromUnit: 'cm',
    toUnit: 'inch',
    inputValue,
    resultValue: inputValue / 2.54,
  });

  it('新しい変換を先頭に追加する', () => {
    const history = addToHistory(addToHistory([], entry(30)), entry(2.54));
    expect(history.map((h) => h.inputValue)).toEqual([2.54, 30]);
  });

  it('直近5件までしか保持しない', () => {
    let history: ConversionHistoryEntry[] = [];
    for (const value of [1, 2, 3, 4, 5, 6, 7]) history = addToHistory(history, entry(value));
    expect(HISTORY_LIMIT).toBe(5);
    expect(history.map((h) => h.inputValue)).toEqual([7, 6, 5, 4, 3]);
  });

  it('直前と同一の変換は重複して記録しない', () => {
    const history = addToHistory([], entry(30));
    expect(addToHistory(history, entry(30))).toBe(history);
    // 単位が違えば別の変換として記録する
    const other = { ...entry(30), toUnit: 'm', resultValue: 0.3 };
    expect(addToHistory(history, other)).toHaveLength(2);
  });
});

describe('お気に入り変換', () => {
  const cmToInch = { category: 'length' as const, fromUnit: 'cm', toUnit: 'inch' };
  const fav = (id: string): FavoriteConversion => ({ id, ...cmToInch });

  it('お気に入りに追加し、登録済みかどうか判定できる', () => {
    const favorites = addFavorite([], cmToInch, 'fav-1');
    expect(favorites).toEqual([fav('fav-1')]);
    expect(isFavorite(favorites, cmToInch)).toBe(true);
    expect(isFavorite(favorites, { ...cmToInch, toUnit: 'm' })).toBe(false);
  });

  it('同じ組み合わせは重複登録しない', () => {
    const favorites = addFavorite([], cmToInch, 'fav-1');
    expect(addFavorite(favorites, cmToInch, 'fav-2')).toBe(favorites);
  });

  it('IDを指定して削除できる', () => {
    const favorites = [
      fav('fav-1'),
      { id: 'fav-2', category: 'weight' as const, fromUnit: 'kg', toUnit: 'lb' },
    ];
    expect(removeFavorite(favorites, 'fav-1')).toEqual([favorites[1]]);
    expect(removeFavorite(favorites, 'unknown')).toEqual(favorites);
  });

  it('上へ移動すると1つ上の項目と入れ替わり、元の配列は変わらない', () => {
    const favorites = [fav('fav-1'), fav('fav-2'), fav('fav-3')];
    const moved = moveFavoriteUp(favorites, 'fav-3');
    expect(moved.map((f) => f.id)).toEqual(['fav-1', 'fav-3', 'fav-2']);
    expect(favorites.map((f) => f.id)).toEqual(['fav-1', 'fav-2', 'fav-3']);
  });

  it('先頭・未知IDの上へ移動は元の配列をそのまま返す', () => {
    const favorites = [fav('fav-1'), fav('fav-2')];
    expect(moveFavoriteUp(favorites, 'fav-1')).toBe(favorites);
    expect(moveFavoriteUp(favorites, 'unknown')).toBe(favorites);
  });

  it('normalizeFavoritesは不正・重複な項目を除外する', () => {
    expect(normalizeFavorites('x')).toEqual([]);
    expect(
      normalizeFavorites([
        fav('fav-1'),
        fav('fav-2'), // 同じ組み合わせの重複
        { id: 'fav-1', category: 'weight', fromUnit: 'kg', toUnit: 'lb' }, // ID重複
        { id: 'fav-3', category: 'unknown', fromUnit: 'cm', toUnit: 'inch' },
        { id: 'fav-4', category: 'length', fromUnit: 'kg', toUnit: 'inch' },
        { id: '', category: 'length', fromUnit: 'm', toUnit: 'km' },
        null,
        'x',
      ]),
    ).toEqual([fav('fav-1')]);
  });
});

describe('filterUnits（単位名の検索絞り込み）', () => {
  const lengthUnits = getCategory('length').units;

  it('空文字・空白だけの検索では全単位を返す', () => {
    expect(filterUnits(lengthUnits, '')).toEqual(lengthUnits);
    expect(filterUnits(lengthUnits, '   ')).toEqual(lengthUnits);
  });

  it('単位名の部分一致で絞り込む', () => {
    expect(filterUnits(lengthUnits, 'メートル').map((u) => u.id)).toEqual(['mm', 'cm', 'm', 'km']);
    expect(filterUnits(lengthUnits, 'インチ').map((u) => u.id)).toEqual(['inch']);
  });

  it('記号でも絞り込め、大文字小文字を区別しない', () => {
    expect(filterUnits(lengthUnits, 'KM').map((u) => u.id)).toEqual(['km']);
    expect(filterUnits(lengthUnits, 'in').map((u) => u.id)).toEqual(['inch']);
  });

  it('該当がなければ空配列を返し、元の配列を変更しない', () => {
    expect(filterUnits(lengthUnits, '存在しない単位')).toEqual([]);
    expect(lengthUnits).toHaveLength(10);
  });
});

describe('filterHistory（変換履歴の検索絞り込み）', () => {
  const history: ConversionHistoryEntry[] = [
    {
      id: 'a',
      category: 'length',
      fromUnit: 'cm',
      toUnit: 'inch',
      inputValue: 2.54,
      resultValue: 1,
    },
    {
      id: 'b',
      category: 'temperature',
      fromUnit: 'celsius',
      toUnit: 'kelvin',
      inputValue: 30,
      resultValue: 303.15,
    },
  ];

  it('空文字・空白だけでは全件を返す', () => {
    expect(filterHistory(history, '')).toEqual(history);
    expect(filterHistory(history, '  ')).toEqual(history);
  });

  it('単位記号・単位名・カテゴリ名・値で部分一致し、大文字小文字を区別しない', () => {
    expect(filterHistory(history, 'CM').map((h) => h.id)).toEqual(['a']);
    expect(filterHistory(history, 'インチ').map((h) => h.id)).toEqual(['a']);
    expect(filterHistory(history, '温度').map((h) => h.id)).toEqual(['b']);
    expect(filterHistory(history, '2.54').map((h) => h.id)).toEqual(['a']);
    expect(filterHistory(history, '303').map((h) => h.id)).toEqual(['b']);
  });

  it('一致しなければ空配列を返す', () => {
    expect(filterHistory(history, 'キログラム')).toEqual([]);
  });
});

describe('filterHistory 表示形式での検索', () => {
  it('カンマ区切りや指定桁数の表示形式でも絞り込める', () => {
    const large: ConversionHistoryEntry[] = [
      {
        id: 'c',
        category: 'length',
        fromUnit: 'm',
        toUnit: 'cm',
        inputValue: 1000,
        resultValue: 100000,
      },
    ];
    expect(filterHistory(large, '1,000').map((h) => h.id)).toEqual(['c']);
    expect(filterHistory(large, '100,000').map((h) => h.id)).toEqual(['c']);
    // 生の数値文字列でも一致する
    expect(filterHistory(large, '1000').map((h) => h.id)).toEqual(['c']);
    const temp: ConversionHistoryEntry[] = [
      {
        id: 'b',
        category: 'temperature',
        fromUnit: 'celsius',
        toUnit: 'kelvin',
        inputValue: 30,
        resultValue: 303.15,
      },
    ];
    expect(filterHistory(temp, '303.15', 2).map((h) => h.id)).toEqual(['b']);
  });
});

describe('formatHistoryAsCsv（変換履歴のCSVコピー）', () => {
  const history: ConversionHistoryEntry[] = [
    {
      id: 'a',
      category: 'length',
      fromUnit: 'cm',
      toUnit: 'inch',
      inputValue: 100,
      resultValue: 39.37007874,
    },
    {
      id: 'b',
      category: 'length',
      fromUnit: 'm',
      toUnit: 'cm',
      inputValue: 1000,
      resultValue: 100000,
    },
  ];
  it('ヘッダーと履歴全件を新しい順にCSVにする', () => {
    expect(formatHistoryAsCsv(history)).toBe(
      'カテゴリ,入力値,変換元単位,結果,変換先単位\n長さ,100,cm,39.37007874,in\n長さ,"1,000",m,"100,000",cm',
    );
  });
  it('結果は小数点桁数を反映し、空履歴はヘッダーのみ', () => {
    expect(formatHistoryAsCsv([history[0]], 2)).toContain('長さ,100,cm,39.37,in');
    expect(formatHistoryAsCsv([])).toBe('カテゴリ,入力値,変換元単位,結果,変換先単位');
  });
});

describe('formatFavoritesAsCsv（お気に入り変換のCSVコピー）', () => {
  it('ヘッダー行とお気に入り全件を登録順にCSVにする', () => {
    const favorites: FavoriteConversion[] = [
      { id: 'fav-1', category: 'length', fromUnit: 'cm', toUnit: 'inch' },
      { id: 'fav-2', category: 'temperature', fromUnit: 'celsius', toUnit: 'kelvin' },
    ];
    expect(formatFavoritesAsCsv(favorites)).toBe(
      [
        'カテゴリ,変換元単位,変換先単位',
        '長さ,センチメートル (cm),インチ (in)',
        '温度,摂氏 (℃),ケルビン (K)',
      ].join('\n'),
    );
  });

  it('お気に入りが空ならヘッダーだけを返す', () => {
    expect(formatFavoritesAsCsv([])).toBe('カテゴリ,変換元単位,変換先単位');
  });
});

describe('countFavoritesByCategory（カテゴリ別お気に入り件数）', () => {
  it('全カテゴリ分をカテゴリ定義順に返し、件数を数える', () => {
    const favorites: FavoriteConversion[] = [
      { id: 'fav-1', category: 'length', fromUnit: 'cm', toUnit: 'inch' },
      { id: 'fav-2', category: 'temperature', fromUnit: 'celsius', toUnit: 'kelvin' },
      { id: 'fav-3', category: 'length', fromUnit: 'm', toUnit: 'km' },
    ];
    const counts = countFavoritesByCategory(favorites);
    expect(counts.map((c) => c.category)).toEqual(CATEGORIES.map((c) => c.id));
    expect(counts.find((c) => c.category === 'length')).toEqual({
      category: 'length',
      label: '長さ',
      count: 2,
    });
    expect(counts.find((c) => c.category === 'temperature')?.count).toBe(1);
    expect(counts.find((c) => c.category === 'weight')?.count).toBe(0);
  });

  it('お気に入りが空なら全カテゴリ0件を返す', () => {
    const counts = countFavoritesByCategory([]);
    expect(counts).toHaveLength(CATEGORIES.length);
    expect(counts.every((c) => c.count === 0)).toBe(true);
  });
});

describe('countHistoryByCategory（カテゴリ別履歴件数）', () => {
  const hist = (
    id: string,
    category: ConversionHistoryEntry['category'],
  ): ConversionHistoryEntry => ({
    id,
    category,
    fromUnit: 'cm',
    toUnit: 'inch',
    inputValue: 1,
    resultValue: 1,
  });
  it('全カテゴリ分をカテゴリ定義順に返し、件数を数える', () => {
    const counts = countHistoryByCategory([
      hist('a', 'length'),
      hist('b', 'temperature'),
      hist('c', 'length'),
    ]);
    expect(counts.map((c) => c.category)).toEqual(CATEGORIES.map((c) => c.id));
    expect(counts.find((c) => c.category === 'length')).toEqual({
      category: 'length',
      label: '長さ',
      count: 2,
    });
    expect(counts.find((c) => c.category === 'temperature')?.count).toBe(1);
    expect(counts.find((c) => c.category === 'weight')?.count).toBe(0);
  });
  it('履歴が空なら全カテゴリ0件を返す', () => {
    const counts = countHistoryByCategory([]);
    expect(counts).toHaveLength(CATEGORIES.length);
    expect(counts.every((c) => c.count === 0)).toBe(true);
  });
});

describe('oldestHistoryDate（変換履歴の最古日時）', () => {
  const hist = (id: string, recordedAt?: string | null): ConversionHistoryEntry => ({
    id,
    category: 'length',
    fromUnit: 'cm',
    toUnit: 'inch',
    inputValue: 1,
    resultValue: 1,
    recordedAt,
  });
  it('日時を持つ履歴の中で最も古い日時を返す', () => {
    expect(
      oldestHistoryDate([
        hist('b', '2026-12-28T02:00:00.000Z'),
        hist('a', '2026-12-28T01:00:00.000Z'),
      ]),
    ).toBe('2026-12-28T01:00:00.000Z');
  });
  it('日時なしの既存履歴は計算から除外する', () => {
    expect(
      oldestHistoryDate([hist('b', '2026-12-28T02:00:00.000Z'), hist('a', null), hist('c')]),
    ).toBe('2026-12-28T02:00:00.000Z');
  });
  it('全件日時なし・空・不正な日時のみなら null を返す', () => {
    expect(oldestHistoryDate([hist('a'), hist('b', null)])).toBeNull();
    expect(oldestHistoryDate([])).toBeNull();
    expect(oldestHistoryDate([hist('a', 'not-a-date')])).toBeNull();
  });
  it('日時を YYYY/MM/DD HH:mm:ss 形式で表示する', () => {
    expect(formatHistoryDateTime('2026-12-28T01:02:03.000Z')).toMatch(
      /^\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2}$/,
    );
  });
});

describe('filterFavorites（お気に入り変換の検索絞り込み）', () => {
  const favorites: FavoriteConversion[] = [
    { id: 'a', category: 'length', fromUnit: 'cm', toUnit: 'inch' },
    { id: 'b', category: 'temperature', fromUnit: 'celsius', toUnit: 'kelvin' },
  ];

  it('空文字・空白だけでは全件を返す', () => {
    expect(filterFavorites(favorites, '')).toEqual(favorites);
    expect(filterFavorites(favorites, '  ')).toEqual(favorites);
  });

  it('カテゴリ名・単位名・記号で部分一致し、大文字小文字を区別しない', () => {
    expect(filterFavorites(favorites, 'CM').map((f) => f.id)).toEqual(['a']);
    expect(filterFavorites(favorites, 'インチ').map((f) => f.id)).toEqual(['a']);
    expect(filterFavorites(favorites, '温度').map((f) => f.id)).toEqual(['b']);
    expect(filterFavorites(favorites, 'ケルビン').map((f) => f.id)).toEqual(['b']);
  });

  it('一致しなければ空配列を返し、元の配列を変更しない', () => {
    expect(filterFavorites(favorites, 'キログラム')).toEqual([]);
    expect(favorites).toHaveLength(2);
  });
});
