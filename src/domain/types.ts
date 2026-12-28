/** 単位のカテゴリID。 */
export type CategoryId =
  'length' | 'weight' | 'temperature' | 'volume' | 'area' | 'speed' | 'time' | 'data';

/**
 * 1つの単位の定義。
 * 基準単位への変換は `基準値 = 値 * factor + offset`。
 * 比例変換（長さ・重さ等）は offset = 0、温度のような
 * オフセット変換（華氏・ケルビン）は offset が非ゼロになる。
 */
export interface UnitDef {
  /** カテゴリ内で一意なID */
  id: string;
  /** 表示名（例: センチメートル） */
  label: string;
  /** 記号（例: cm） */
  symbol: string;
  /** 基準単位への倍率 */
  factor: number;
  /** 基準単位へのオフセット（比例変換では0） */
  offset: number;
}

/** カテゴリの定義。 */
export interface CategoryDef {
  id: CategoryId;
  label: string;
  units: UnitDef[];
  /** カテゴリ切替時の既定の変換元・変換先 */
  defaultFrom: string;
  defaultTo: string;
  /** 負の値を許可するか（温度のみ true） */
  allowNegative: boolean;
}

/** 保存する設定（カテゴリと変換元・変換先の選択）。入力値は保存しない。 */
export interface ConverterSettings {
  category: CategoryId;
  fromUnit: string;
  toUnit: string;
}

/** 変換履歴の1件。画面内（メモリ上）のみで保持し、保存はしない。 */
export interface ConversionHistoryEntry {
  /** 一意なID（リストのkey用） */
  id: string;
  category: CategoryId;
  fromUnit: string;
  toUnit: string;
  inputValue: number;
  resultValue: number;
  /** 記録日時（ISO文字列）。日時記録より前の既存履歴は null／未設定で日時なしとして扱う */
  recordedAt?: string | null;
}

/** お気に入り変換の1件（カテゴリ・変換元・変換先の組み合わせ）。localStorageに保存する。 */
export interface FavoriteConversion {
  /** 一意なID（リストのkeyと削除の指定用） */
  id: string;
  category: CategoryId;
  fromUnit: string;
  toUnit: string;
}

/** 結果表示の小数点桁数。'auto' は有効数字10桁で末尾ゼロを落とす従来表示。 */
export type DecimalPlaces = 'auto' | 0 | 2 | 4 | 6 | 8 | 10;
