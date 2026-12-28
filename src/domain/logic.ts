import type {
  CategoryDef,
  CategoryId,
  ConversionHistoryEntry,
  ConverterSettings,
  DecimalPlaces,
  FavoriteConversion,
  UnitDef,
} from './types';

function unit(id: string, label: string, symbol: string, factor: number, offset = 0): UnitDef {
  return { id, label, symbol, factor, offset };
}

/**
 * 対応カテゴリと単位の一覧。
 * 各カテゴリの基準単位: 長さ=m、重さ=kg、温度=℃、体積=L、面積=m²、
 * 速さ=m/s、時間=秒、データ量=バイト。
 */
export const CATEGORIES: CategoryDef[] = [
  {
    id: 'length',
    label: '長さ',
    allowNegative: false,
    defaultFrom: 'cm',
    defaultTo: 'inch',
    units: [
      unit('mm', 'ミリメートル', 'mm', 0.001),
      unit('cm', 'センチメートル', 'cm', 0.01),
      unit('m', 'メートル', 'm', 1),
      unit('km', 'キロメートル', 'km', 1000),
      unit('inch', 'インチ', 'in', 0.0254),
      unit('foot', 'フィート', 'ft', 0.3048),
      unit('yard', 'ヤード', 'yd', 0.9144),
      unit('mile', 'マイル', 'mi', 1609.344),
      unit('shaku', '尺', '尺', 10 / 33),
      unit('ken', '間', '間', 20 / 11),
    ],
  },
  {
    id: 'weight',
    label: '重さ',
    allowNegative: false,
    defaultFrom: 'kg',
    defaultTo: 'lb',
    units: [
      unit('mg', 'ミリグラム', 'mg', 0.000001),
      unit('g', 'グラム', 'g', 0.001),
      unit('kg', 'キログラム', 'kg', 1),
      unit('t', 'トン', 't', 1000),
      unit('oz', 'オンス', 'oz', 0.028349523125),
      unit('lb', 'ポンド', 'lb', 0.45359237),
      unit('kin', '斤', '斤', 0.6),
      unit('kan', '貫', '貫', 3.75),
    ],
  },
  {
    id: 'temperature',
    label: '温度',
    allowNegative: true,
    defaultFrom: 'celsius',
    defaultTo: 'fahrenheit',
    units: [
      unit('celsius', '摂氏', '℃', 1, 0),
      // ℃ = (℉ - 32) * 5/9 = ℉ * 5/9 - 160/9
      unit('fahrenheit', '華氏', '℉', 5 / 9, -160 / 9),
      unit('kelvin', 'ケルビン', 'K', 1, -273.15),
    ],
  },
  {
    id: 'volume',
    label: '体積',
    allowNegative: false,
    defaultFrom: 'ml',
    defaultTo: 'cup',
    units: [
      unit('ml', 'ミリリットル', 'mL', 0.001),
      unit('l', 'リットル', 'L', 1),
      unit('m3', '立方メートル', 'm³', 1000),
      unit('tsp', '小さじ', '小さじ', 0.005),
      unit('tbsp', '大さじ', '大さじ', 0.015),
      unit('cup', 'カップ（200mL）', 'カップ', 0.2),
      unit('floz', '液量オンス（米）', 'fl oz', 0.0295735295625),
      unit('gallon', 'ガロン（米）', 'gal', 3.785411784),
      unit('go', '合', '合', 0.18039),
      unit('sho', '升', '升', 1.8039),
    ],
  },
  {
    id: 'area',
    label: '面積',
    allowNegative: false,
    defaultFrom: 'm2',
    defaultTo: 'tsubo',
    units: [
      unit('cm2', '平方センチメートル', 'cm²', 0.0001),
      unit('m2', '平方メートル', 'm²', 1),
      unit('ha', 'ヘクタール', 'ha', 10000),
      unit('km2', '平方キロメートル', 'km²', 1000000),
      unit('ft2', '平方フィート', 'ft²', 0.09290304),
      unit('acre', 'エーカー', 'acre', 4046.8564224),
      unit('tsubo', '坪', '坪', 400 / 121),
    ],
  },
  {
    id: 'speed',
    label: '速さ',
    allowNegative: false,
    defaultFrom: 'kmh',
    defaultTo: 'ms',
    units: [
      unit('ms', 'メートル毎秒', 'm/s', 1),
      unit('kmh', 'キロメートル毎時', 'km/h', 1 / 3.6),
      unit('mph', 'マイル毎時', 'mph', 0.44704),
      unit('knot', 'ノット', 'kn', 1852 / 3600),
    ],
  },
  {
    id: 'time',
    label: '時間',
    allowNegative: false,
    defaultFrom: 'min',
    defaultTo: 'hour',
    units: [
      unit('ms', 'ミリ秒', 'ms', 0.001),
      unit('sec', '秒', '秒', 1),
      unit('min', '分', '分', 60),
      unit('hour', '時間', '時間', 3600),
      unit('day', '日', '日', 86400),
      unit('week', '週', '週', 604800),
    ],
  },
  {
    id: 'data',
    label: 'データ量',
    allowNegative: false,
    defaultFrom: 'mb',
    defaultTo: 'mib',
    units: [
      unit('b', 'バイト', 'B', 1),
      unit('kb', 'キロバイト', 'KB', 1000),
      unit('mb', 'メガバイト', 'MB', 1000 ** 2),
      unit('gb', 'ギガバイト', 'GB', 1000 ** 3),
      unit('tb', 'テラバイト', 'TB', 1000 ** 4),
      unit('kib', 'キビバイト', 'KiB', 1024),
      unit('mib', 'メビバイト', 'MiB', 1024 ** 2),
      unit('gib', 'ギビバイト', 'GiB', 1024 ** 3),
      unit('tib', 'テビバイト', 'TiB', 1024 ** 4),
    ],
  },
];

export const DEFAULT_SETTINGS: ConverterSettings = {
  category: 'length',
  fromUnit: 'cm',
  toUnit: 'inch',
};

/** 絶対零度（℃）。これより低い温度は物理的に存在しない。 */
export const ABSOLUTE_ZERO_CELSIUS = -273.15;

export function getCategory(categoryId: CategoryId): CategoryDef {
  const category = CATEGORIES.find((c) => c.id === categoryId);
  if (!category) throw new RangeError(`unknown category: ${categoryId}`);
  return category;
}

export function getUnit(categoryId: CategoryId, unitId: string): UnitDef {
  const found = getCategory(categoryId).units.find((u) => u.id === unitId);
  if (!found) throw new RangeError(`unknown unit: ${categoryId}/${unitId}`);
  return found;
}

function isCategoryId(value: unknown): value is CategoryId {
  return typeof value === 'string' && CATEGORIES.some((c) => c.id === value);
}

/**
 * 設定を正規化する。未知のカテゴリ・単位はそのカテゴリの既定値に寄せる。
 * 保存データの読み込みとカテゴリ切替の両方で使う。
 */
export function normalizeSettings(settings: Partial<ConverterSettings>): ConverterSettings {
  const categoryId = isCategoryId(settings.category)
    ? settings.category
    : DEFAULT_SETTINGS.category;
  const category = getCategory(categoryId);
  const valid = (unitId: unknown, fallback: string): string =>
    typeof unitId === 'string' && category.units.some((u) => u.id === unitId) ? unitId : fallback;
  return {
    category: categoryId,
    fromUnit: valid(settings.fromUnit, category.defaultFrom),
    toUnit: valid(settings.toUnit, category.defaultTo),
  };
}

/** カテゴリを切り替えたときの設定（単位はそのカテゴリの既定に戻す）。 */
export function settingsForCategory(categoryId: CategoryId): ConverterSettings {
  const category = getCategory(categoryId);
  return { category: categoryId, fromUnit: category.defaultFrom, toUnit: category.defaultTo };
}

/**
 * 単位名（ラベル）と記号で単位を検索絞り込みする。
 * 部分一致で、大文字小文字は区別しない。空文字・空白だけなら全単位を返す。
 * 元の配列は変更しない。
 */
export function filterUnits(units: UnitDef[], query: string): UnitDef[] {
  const normalized = query.trim().toLowerCase();
  if (normalized === '') return [...units];
  return units.filter(
    (unitDef) =>
      unitDef.label.toLowerCase().includes(normalized) ||
      unitDef.symbol.toLowerCase().includes(normalized),
  );
}

/** 変換元と変換先を入れ替える。 */
export function swapUnits(settings: ConverterSettings): ConverterSettings {
  return { ...settings, fromUnit: settings.toUnit, toUnit: settings.fromUnit };
}

/**
 * 値を変換する。基準単位を経由するので、比例変換も
 * オフセット変換（温度）も同じ式で扱える。
 */
export function convert(
  value: number,
  categoryId: CategoryId,
  fromUnitId: string,
  toUnitId: string,
): number {
  const from = getUnit(categoryId, fromUnitId);
  const to = getUnit(categoryId, toUnitId);
  const base = value * from.factor + from.offset;
  return (base - to.offset) / to.factor;
}

/** 同じカテゴリの全単位への変換結果（変換元自身を含む）。 */
export function convertToAll(
  value: number,
  categoryId: CategoryId,
  fromUnitId: string,
): { unit: UnitDef; value: number }[] {
  return getCategory(categoryId).units.map((unitDef) => ({
    unit: unitDef,
    value: convert(value, categoryId, fromUnitId, unitDef.id),
  }));
}

export type ParseResult = { ok: true; value: number } | { ok: false; error: string };

/**
 * 入力文字列を検証して数値にする。
 * 空・非数値はエラー。負の値は温度カテゴリでのみ許可し、
 * 温度でも絶対零度未満はエラーにする。
 */
export function parseInput(text: string, categoryId: CategoryId, fromUnitId: string): ParseResult {
  const trimmed = text.trim();
  if (trimmed === '') return { ok: false, error: '値を入力してください' };
  // カンマ区切り（1,000）も受け付ける
  const value = Number(trimmed.replace(/,/g, ''));
  if (!Number.isFinite(value)) return { ok: false, error: '数値を入力してください' };

  const category = getCategory(categoryId);
  if (!category.allowNegative && value < 0) {
    return { ok: false, error: `${category.label}に負の値は使えません` };
  }
  if (categoryId === 'temperature') {
    const celsius = convert(value, categoryId, fromUnitId, 'celsius');
    // 浮動小数点の誤差で絶対零度ちょうどが弾かれないよう小さな許容を置く
    if (celsius < ABSOLUTE_ZERO_CELSIUS - 1e-9) {
      return { ok: false, error: '絶対零度（-273.15℃）より低い温度は存在しません' };
    }
  }
  return { ok: true, value };
}

export const DEFAULT_DECIMAL_PLACES: DecimalPlaces = 'auto';

/** 選択可能な小数点桁数（自動と固定桁）。 */
export const DECIMAL_PLACES_OPTIONS: DecimalPlaces[] = ['auto', 0, 2, 4, 6, 8, 10];

/** 保存データなどから読んだ小数点桁数を検証する。不正な値は自動に寄せる。 */
export function normalizeDecimalPlaces(value: unknown): DecimalPlaces {
  return (DECIMAL_PLACES_OPTIONS as unknown[]).includes(value)
    ? (value as DecimalPlaces)
    : DEFAULT_DECIMAL_PLACES;
}

/**
 * 結果を表示用に丸める。自動は有効数字10桁までとし、末尾のゼロは落とす。
 * 固定桁は末尾ゼロを含めてその桁数で表示する。
 * 極端に大きい・小さい値は指数表記にする（固定桁は仮数部に適用する）。
 */
export function formatResult(
  value: number,
  decimalPlaces: DecimalPlaces = DEFAULT_DECIMAL_PLACES,
): string {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  if (abs >= 1e15 || (abs < 1e-9 && value !== 0)) {
    if (decimalPlaces === 'auto') {
      const [mantissa, exponent] = value.toExponential(6).split('e');
      return `${trimTrailingZeros(mantissa)}e${exponent}`;
    }
    return value.toExponential(decimalPlaces);
  }
  if (decimalPlaces === 'auto') {
    if (value === 0) return '0';
    return new Intl.NumberFormat('ja-JP', { maximumSignificantDigits: 10 }).format(value);
  }
  return new Intl.NumberFormat('ja-JP', {
    minimumFractionDigits: decimalPlaces,
    maximumFractionDigits: decimalPlaces,
  }).format(value);
}

function trimTrailingZeros(text: string): string {
  return text.includes('.') ? text.replace(/\.?0+$/, '') : text;
}

/** 変換履歴の保持件数（直近何件まで表示するか）。 */
export const HISTORY_LIMIT = 5;

/**
 * 変換履歴に1件追加する。新しい順に並べ、直近 HISTORY_LIMIT 件まで保持する。
 * 直前と同一の変換（カテゴリ・変換元・変換先・入力値が同じ）は重複記録せず、
 * その場合は元の配列をそのまま返す。
 */
export function addToHistory(
  history: ConversionHistoryEntry[],
  entry: ConversionHistoryEntry,
): ConversionHistoryEntry[] {
  const latest = history[0];
  if (
    latest &&
    latest.category === entry.category &&
    latest.fromUnit === entry.fromUnit &&
    latest.toUnit === entry.toUnit &&
    latest.inputValue === entry.inputValue
  ) {
    return history;
  }
  return [entry, ...history].slice(0, HISTORY_LIMIT);
}

/**
 * 変換履歴の中で最も古い記録日時（ISO文字列）を返す。
 * 日時なし（null／未設定）の既存履歴と不正な日時は除外し、
 * 該当がなければ null を返す。
 */
export function oldestHistoryDate(history: ConversionHistoryEntry[]): string | null {
  let oldest: string | null = null;
  let oldestTime = Number.POSITIVE_INFINITY;
  for (const entry of history) {
    if (!entry.recordedAt) continue;
    const time = new Date(entry.recordedAt).getTime();
    if (Number.isNaN(time)) continue;
    if (time < oldestTime) {
      oldestTime = time;
      oldest = entry.recordedAt;
    }
  }
  return oldest;
}

/** 記録日時（ISO文字列）を「YYYY/MM/DD HH:mm:ss」形式で表示する。 */
export function formatHistoryDateTime(iso: string): string {
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date(iso));
}

/**
 * 変換履歴を検索文字列で絞り込む。カテゴリ名・単位名・記号・入力値・結果値への
 * 部分一致で、大文字小文字は区別しない。値は画面表示形式（カンマ区切り・
 * 小数点桁数・指数表記）と生の数値文字列の両方で一致させる。
 * 空文字（空白のみ含む）では全件を返す。
 */
export function filterHistory(
  history: ConversionHistoryEntry[],
  query: string,
  decimalPlaces: DecimalPlaces = DEFAULT_DECIMAL_PLACES,
): ConversionHistoryEntry[] {
  const normalized = query.trim().toLowerCase();
  if (normalized === '') return [...history];
  return history.filter((entry) => {
    const from = getUnit(entry.category, entry.fromUnit);
    const to = getUnit(entry.category, entry.toUnit);
    const haystack = [
      getCategory(entry.category).label,
      from.label,
      from.symbol,
      to.label,
      to.symbol,
      formatResult(entry.inputValue),
      String(entry.inputValue),
      formatResult(entry.resultValue, decimalPlaces),
      String(entry.resultValue),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalized);
  });
}

/**
 * お気に入り変換を検索文字列で絞り込む。カテゴリ名・変換元／変換先の
 * 単位名・記号への部分一致で、大文字小文字は区別しない。
 * 空文字（空白のみ含む）では全件を返す。元の配列は変更しない。
 */
export function filterFavorites(
  favorites: FavoriteConversion[],
  query: string,
): FavoriteConversion[] {
  const normalized = query.trim().toLowerCase();
  if (normalized === '') return [...favorites];
  return favorites.filter((favorite) => {
    const from = getUnit(favorite.category, favorite.fromUnit);
    const to = getUnit(favorite.category, favorite.toUnit);
    const haystack = [
      getCategory(favorite.category).label,
      from.label,
      from.symbol,
      to.label,
      to.symbol,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalized);
  });
}

// CSVの1セル分に整形する。カンマ・ダブルクォート・改行を含む値は
// ダブルクォートで囲み、値中のダブルクォートは二重化する（RFC 4180）。
function escapeCsvCell(value: string): string {
  if (!/[",\r\n]/.test(value)) return value;
  return `"${value.replace(/"/g, '""')}"`;
}

/**
 * 変換履歴全体（新しい順のまま）をCSV形式のテキストにする。
 * ヘッダーは カテゴリ,入力値,変換元単位,結果,変換先単位 で、
 * 入力値は従来表示、結果は小数点桁数設定を反映する。履歴が空ならヘッダーのみ。
 */
export function formatHistoryAsCsv(
  history: ConversionHistoryEntry[],
  decimalPlaces: DecimalPlaces = DEFAULT_DECIMAL_PLACES,
): string {
  const header = ['カテゴリ', '入力値', '変換元単位', '結果', '変換先単位'];
  const rows = history.map((entry) => [
    getCategory(entry.category).label,
    formatResult(entry.inputValue),
    getUnit(entry.category, entry.fromUnit).symbol,
    formatResult(entry.resultValue, decimalPlaces),
    getUnit(entry.category, entry.toUnit).symbol,
  ]);
  return [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

/**
 * お気に入り変換全体（登録順のまま）をCSV形式のテキストにする。
 * ヘッダーは カテゴリ,変換元単位,変換先単位 で、単位は「名前 (記号)」形式。
 * お気に入りが空ならヘッダーのみ。
 */
export function formatFavoritesAsCsv(favorites: FavoriteConversion[]): string {
  const header = ['カテゴリ', '変換元単位', '変換先単位'];
  const unitLabel = (category: CategoryId, unitId: string) => {
    const unitDef = getUnit(category, unitId);
    return `${unitDef.label} (${unitDef.symbol})`;
  };
  const rows = favorites.map((favorite) => [
    getCategory(favorite.category).label,
    unitLabel(favorite.category, favorite.fromUnit),
    unitLabel(favorite.category, favorite.toUnit),
  ]);
  return [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

/**
 * カテゴリ別のお気に入り件数を、全カテゴリ分カテゴリ定義順に返す。
 * 件数0のカテゴリも含める（表示側で絞る）。
 */
export function countFavoritesByCategory(
  favorites: FavoriteConversion[],
): { category: CategoryId; label: string; count: number }[] {
  return CATEGORIES.map((category) => ({
    category: category.id,
    label: category.label,
    count: favorites.filter((favorite) => favorite.category === category.id).length,
  }));
}

/**
 * カテゴリ別の変換履歴件数を、全カテゴリ分カテゴリ定義順に返す。
 * 件数0のカテゴリも含める（表示側で絞る）。
 */
export function countHistoryByCategory(
  history: ConversionHistoryEntry[],
): { category: CategoryId; label: string; count: number }[] {
  return CATEGORIES.map((category) => ({
    category: category.id,
    label: category.label,
    count: history.filter((entry) => entry.category === category.id).length,
  }));
}

/** お気に入りの組み合わせが設定と一致するか。 */
function isSameConversion(favorite: FavoriteConversion, settings: ConverterSettings): boolean {
  return (
    favorite.category === settings.category &&
    favorite.fromUnit === settings.fromUnit &&
    favorite.toUnit === settings.toUnit
  );
}

/** 現在の組み合わせがお気に入りに登録済みか。 */
export function isFavorite(favorites: FavoriteConversion[], settings: ConverterSettings): boolean {
  return favorites.some((favorite) => isSameConversion(favorite, settings));
}

/**
 * お気に入りに1件追加する（末尾に追加し、登録順に並べる）。
 * 同じ組み合わせが既にあれば重複登録せず、元の配列をそのまま返す。
 */
export function addFavorite(
  favorites: FavoriteConversion[],
  settings: ConverterSettings,
  id: string,
): FavoriteConversion[] {
  if (isFavorite(favorites, settings)) return favorites;
  return [...favorites, { id, ...settings }];
}

/**
 * IDを指定してお気に入りを1つ上へ移動する（直前の項目と入れ替える）。
 * 先頭の項目・該当なしの場合は元の配列をそのまま返す。
 */
export function moveFavoriteUp(favorites: FavoriteConversion[], id: string): FavoriteConversion[] {
  const index = favorites.findIndex((favorite) => favorite.id === id);
  if (index <= 0) return favorites;
  const next = [...favorites];
  [next[index - 1], next[index]] = [next[index], next[index - 1]];
  return next;
}

/** IDを指定してお気に入りを1件削除する。該当がなければそのまま返す。 */
export function removeFavorite(favorites: FavoriteConversion[], id: string): FavoriteConversion[] {
  return favorites.filter((favorite) => favorite.id !== id);
}

/**
 * 保存データから読んだお気に入りを検証する。
 * 配列でない場合は空にし、未知のカテゴリ・単位、空のID、
 * 組み合わせやIDの重複は除外する（既定値へ寄せず読み飛ばす）。
 */
export function normalizeFavorites(value: unknown): FavoriteConversion[] {
  if (!Array.isArray(value)) return [];
  const result: FavoriteConversion[] = [];
  for (const item of value) {
    if (typeof item !== 'object' || item === null) continue;
    const candidate = item as Partial<FavoriteConversion>;
    if (typeof candidate.id !== 'string' || candidate.id === '') continue;
    if (!isCategoryId(candidate.category)) continue;
    const category = getCategory(candidate.category);
    if (
      typeof candidate.fromUnit !== 'string' ||
      typeof candidate.toUnit !== 'string' ||
      !category.units.some((u) => u.id === candidate.fromUnit) ||
      !category.units.some((u) => u.id === candidate.toUnit)
    ) {
      continue;
    }
    const favorite: FavoriteConversion = {
      id: candidate.id,
      category: candidate.category,
      fromUnit: candidate.fromUnit,
      toUnit: candidate.toUnit,
    };
    if (result.some((existing) => existing.id === favorite.id)) continue;
    if (isFavorite(result, favorite)) continue;
    result.push(favorite);
  }
  return result;
}
