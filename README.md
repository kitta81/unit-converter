# 単位変換ツール

![coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fkitta81%2Funit-converter%2Fmetrics%2Fmetrics%2Fbadge.json)

長さ・重さ・温度・体積・面積・速さ・時間・データ量の単位を変換するミニアプリ。カテゴリと変換元・変換先を選び、値を入れると即座に結果と同カテゴリの全単位への換算一覧が表示される。計算はブラウザ内だけで行われ、設定（カテゴリ・変換元・変換先）とお気に入り変換がブラウザの localStorage に保存される。バックエンドはない。

公開先: https://kitta81.github.io/unit-converter/

## 開発ルール

開発の進め方・規約は [AGENTS.md](AGENTS.md) にまとめています。作業前に必ず目を通してください。タスク別の手順書は [docs/skills/](docs/skills/) にあります。機能仕様は [docs/spec.md](docs/spec.md)、設計は [docs/design.md](docs/design.md) が正です。

## 開発

最初に依存関係をインストールしてください。

- `npm ci` — 依存関係のインストール（初回のみ）
- `npm run dev` — 開発サーバー
- `npm run typecheck` — 型チェック（tsc）
- `npm test` — テスト（Vitest + React Testing Library）
- `npm run test:coverage` — カバレッジ付きテスト
- `npm run build` — ビルド（`dist/` に出力）
- `npm run test:e2e` — E2Eテスト（Playwright、要ブラウザ）

## 機能

- 8カテゴリ対応: 長さ（mm〜マイル・尺・間）、重さ（mg〜トン・ポンド・斤・貫）、温度（摂氏・華氏・ケルビン）、体積（mL〜ガロン・小さじ/大さじ/カップ・合・升）、面積（cm²〜km²・坪・エーカー）、速さ（m/s・km/h・mph・ノット）、時間（ミリ秒〜週）、データ量（B〜TB と KiB〜TiB）
- 入力値・変換元・変換先を変えると即座に再計算され、同カテゴリの全単位への換算一覧も表示される
- 「入れ替える」で変換元と変換先を反転し、直前の結果を入力にして往復できる
- 結果のコピーボタン付き。表示は有効数字10桁に丸める
- よく使う変換をお気に入りに保存し、ワンタップで呼び出せる（個別削除・全削除も可能）
- 変換結果の履歴を直近5件まで表示し、単位・値で検索絞り込みできる（画面内のみで保持し、保存はしない）
- 入力検証: 空・非数値はエラー、負の値は温度のみ許可し、絶対零度未満はエラー
- 設定とお気に入りを localStorage に保存し、再訪時に復元される。入力値と変換履歴は保存しない
- PWA（ホーム画面に追加可能）

## リリース

- バージョン管理と変更履歴（CHANGELOG）の生成には release-please を使用する
- コミットメッセージの先頭に `feat:`（新機能）、`fix:`（修正）などの種別を付けると、バージョン番号と変更履歴に反映される

## CI/CD

- PR 作成時：GitHub Actions（CI）が型チェック・Lint・カバレッジ付きテスト・ビルド・E2Eテストを実行し、カバレッジレポートをアーティファクトに保存
- README 上部のバッジで最新のカバレッジ（lines）を表示（metrics ブランチの `metrics/badge.json` から自動更新。色は 90%以上で緑、80%以上で黄、それ以下で赤）
- PR 作成時：プレビュー環境が自動で用意され、確認用URLがPRにコメントされる
- main へのマージ時：GitHub Pages（gh-pages ブランチ）へ自動デプロイ
