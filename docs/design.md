# 単位変換ツール 設計書

この文書は、単位変換ツールの設計・構成の「正」である。機能の振る舞いについては [spec.md](spec.md)、開発のルールと手順については [AGENTS.md](../AGENTS.md) と [docs/skills/](skills/) を参照。

## 1. 全体構成

- シングルページアプリケーション（SPA）。ビルド成果物は静的ファイルのみで、GitHub Pages（`/unit-converter/`）から配信される。バックエンドはない
- React + Vite + TypeScript。UIは Mantine。独自CSSは持たない
- 保存するのは設定（カテゴリ・変換元・変換先・小数点桁数）とお気に入り変換で、localStorage に置く。入力値と変換履歴は保存しない（履歴はメモリ上のみ）。外部サービスとの通信は行わない
- PWA対応（vite-plugin-pwa、自動更新）

| ファイル                           | 主な公開物                                                                                                                                                                                                                                                                                                                                                                                                                                | 役割                                                                                                                      |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `src/domain/types.ts`              | `CategoryId` / `UnitDef` / `CategoryDef` / `ConverterSettings` / `ConversionHistoryEntry` / `FavoriteConversion` / `DecimalPlaces`                                                                                                                                                                                                                                                                                                        | 型の定義                                                                                                                  |
| `src/domain/logic.ts`              | `CATEGORIES` / `convert` / `convertToAll` / `parseInput` / `formatResult` / `normalizeSettings` / `settingsForCategory` / `swapUnits` / `filterUnits` / `addToHistory` / `filterHistory` / `filterFavorites` / `formatHistoryAsCsv` / `formatFavoritesAsCsv` / `countFavoritesByCategory` / `countHistoryByCategory` / `oldestHistoryDate` / `formatHistoryDateTime` / `HISTORY_LIMIT` / `isFavorite` / `addFavorite` / `removeFavorite` / `moveFavoriteUp` / `normalizeFavorites` / `normalizeDecimalPlaces` / `DECIMAL_PLACES_OPTIONS` | 単位定義と変換・検証・表示丸め・履歴追加・お気に入りの純粋関数                                                            |
| `src/domain/storage.ts`            | `loadPersistedState` / `savePersistedState`                                                                                                                                                                                                                                                                                                                                                                                               | localStorage への設定・お気に入りの保存・読み込み、旧スキーマ移行と壊れたデータの防御                                     |
| `src/components/ResultDisplay.tsx` | `ResultDisplay`                                                                                                                                                                                                                                                                                                                                                                                                                           | 結果（またはエラー）の表示とコピー                                                                                        |
| `src/components/FavoriteList.tsx`  | `FavoriteList`                                                                                                                                                                                                                                                                                                                                                                                                                            | お気に入り変換の一覧（見出しに登録件数、見出し下にカテゴリ別件数を常時表示）・検索絞り込み・適用・CSVコピー・上へ移動・個別削除・全削除 |
| `src/components/HistoryList.tsx`   | `HistoryList`                                                                                                                                                                                                                                                                                                                                                                                                                             | 変換履歴（直近5件、見出しに現在の実件数、見出し下に「履歴カテゴリ別件数」と最古の履歴日時を常時表示）の表示・検索絞り込み・コピー・CSVコピー・クリア・直近1件の入力への復元 |
| `src/App.tsx`                      | `App` コンポーネント                                                                                                                                                                                                                                                                                                                                                                                                                      | 組み立て専用。設定と入力値の状態、保存の同期                                                                              |
| `src/main.tsx`                     | —                                                                                                                                                                                                                                                                                                                                                                                                                                         | エントリポイント                                                                                                          |

## 2. 状態と更新

- 設定とお気に入りと小数点桁数は React の state で持ち、初期値は localStorage から読み込む。入力値は state のみで保存しない（初期値 `30`）
- 設定やお気に入りや小数点桁数が変わるたびに localStorage へ保存する（`useEffect`）
- お気に入りの追加は `addFavorite`（重複登録なし）、削除は `removeFavorite`、上へ移動は `moveFavoriteUp`（直前と入れ替え、先頭・未知IDでは元の配列をそのまま返す）、全削除は空配列への置き換え、適用は組み合わせを設定へそのまま入れる
- カテゴリ切替時は `settingsForCategory` でそのカテゴリの既定単位に戻す
- 「入れ替える」は `swapUnits` で変換元・変換先を反転し、直前の結果を有効数字12桁で入力値に戻す（表示用の10桁丸めだと往復で値がずれるため）
- 結果・エラー・全単位一覧はレンダー時に純粋関数で導出する（派生状態を持たない）。カテゴリ別の単位数表示は `CATEGORIES` の各 `units.length` をカテゴリ選択肢ラベルと全単位一覧見出しにそのまま出す（派生状態を持たない）。変換元・変換先セレクトの検索絞り込みは Mantine Select の `searchable` + `filter` で行い、絞り込み自体は純粋関数 `filterUnits`（単位名・記号の部分一致、大文字小文字を区別しない）に委ねる
- 変換履歴は state で持ち、変換が800ms安定したら `addToHistory` で先頭に追加して直近5件に切り詰める（入力途中の値で埋まらないためのデバウンス）。初期表示の変換は記録済みとして扱い記録しない。直前と同一の変換は `addToHistory` が重複を弾く。「直近1件を入力へ戻す」は先頭の履歴のカテゴリ・変換元／変換先・入力値を状態へ戻し、記録済みキーもその変換に合わせて重複記録を防ぐ。履歴の検索絞り込みは `filterHistory` の純粋関数で表示だけを絞り、コピー・クリア・復元は全件に対して働く。履歴は保存しない

## 3. 変換の計算

- 各単位は基準単位への `factor`（倍率）と `offset`（オフセット）を持ち、`基準値 = 値 * factor + offset`、逆変換は `(基準値 - offset) / factor`
- 比例変換（長さ・重さ等）は offset = 0。温度は摂氏を基準とし、華氏は factor = 5/9・offset = -160/9、ケルビンは factor = 1・offset = -273.15 とすることで、同じ式でオフセット変換を扱う
- 基準単位はカテゴリごとに1つ: 長さ=m、重さ=kg、温度=℃、体積=L、面積=m²、速さ=m/s、時間=秒、データ量=バイト
- 入力検証は `parseInput` が担う: 空・非数値・（温度以外の）負値・絶対零度未満をエラーとし、文言まで返す。絶対零度の判定は摂氏へ変換して行い、浮動小数点誤差の許容（1e-9）を置く
- 表示丸めは `formatResult(value, decimalPlaces)`: 自動は有効数字10桁（`Intl.NumberFormat` の `maximumSignificantDigits`、ja-JP でカンマ区切り）で末尾ゼロ除去、固定桁（0/2/4/6/8/10）は `minimumFractionDigits` と `maximumFractionDigits` をその桁数にして末尾ゼロも表示する。絶対値 1e15 以上・1e-9 未満（0を除く）は指数表記（自動は有効数字7桁・末尾ゼロ除去、固定桁は仮数部にその桁数を適用）。不正な桁数値は `normalizeDecimalPlaces` で自動に寄せる

## 4. 保存

- キーは `unit-converter-settings`、形式は `{ version: 3, settings, favorites, decimalPlaces }`（`SCHEMA_VERSION = 3`）。旧形式 v1（設定のみ）は読み込み時に設定を移行し、お気に入りは空・小数点桁数は自動で始める。v2（設定＋お気に入り）は両方を移行し、小数点桁数は自動で始める。次回保存で v3 になる
- 入力値と変換履歴は保存しない
- 読み込みは防御的に行う: 壊れたJSON・未知のバージョン・settings がオブジェクトでない場合は既定値、未知のカテゴリ・単位は `normalizeSettings` で既定値に寄せ、不正なお気に入りは `normalizeFavorites` で除外する
- 保存に失敗しても（容量超過等）変換自体は続けられるよう、例外は握りつぶす

## 5. テスト

- ロジック（比例変換・温度のオフセット変換・往復・入力検証・表示丸め・設定の正規化/切替/入れ替え・単位名の検索絞り込み・履歴の追加/上限/重複排除/検索絞り込み・お気に入りの追加/削除/重複排除/正規化）と保存（往復・壊れたデータ・正規化・v1からの移行）は単体テストで検証する
- 画面は React Testing Library で、既定表示・入力変更・カテゴリ切替・エラー表示・入れ替え・コピー・設定の保存と復元・変換履歴（デバウンス記録・初期表示の非記録・エラー時の非記録・クリア・非保存）・お気に入り（追加・削除・適用・保存）を検証する。Mantine Select のドロップダウンは jsdom では非表示扱いになるため、オプション取得は `hidden: true` で行い、`scrollIntoView` のスタブを `setupTests.ts` に置く
- E2E（Playwright）はタイトル・既定結果の表示と、入力変更・再読み込み後の設定復元を確認する
