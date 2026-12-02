# Masahi Desu User Site エージェント規約

- プロジェクト概要と公開仕様は `README.md` を参照すること。
- 開発、ブランチ、テスト、リリース、成果物管理の正本は `CONTRIBUTING.md` とし、記載された規約を守ること。
- 公開サイトのソースは `site/` 配下に置き、生成された `dist/` はコミットしないこと。

## Agent harness での運用

Agent harness では、`AGENTS.md` を作業規約の入口、`CONTRIBUTING.md` を共通の開発・リリース規約、`.agents/skills/*` を特定作業の実行手順、現行状態と明示された `docs/**/*.md` を仕様と運用の根拠として扱うこと。歴史資料は、最寄りの `README.md` で現行仕様と明示されていない限り実装根拠にしないこと。

- ユーザーがコミットを明示的に指示した場合に限り、コミットを作成すること。変更の push を指示された場合は、そのために必要なコミットの作成も指示に含まれる。コミットに含める変更の範囲は [CONTRIBUTING.md の基本方針](./CONTRIBUTING.md#基本方針) に従うこと。

```mermaid
flowchart LR
    A["AGENTS.md<br/>作業規約の入口"] --> C["CONTRIBUTING.md<br/>開発・リリース規約"]
    A -->|"特定作業で参照"| S[".agents/skills/*<br/>実行手順"]
    A -->|"判断根拠として参照"| D["docs/**/*.md<br/>現行仕様・運用の根拠"]
    D -->|"根拠を手順へ反映"| S
```

## Skill の適用

- `main` へのpush前に `.agents/skills/release-quality-gate/SKILL.md` を読み、完全な差分から公開区分と検証の影響範囲を判定すること。変更処理・利用先・関連操作・ブラウザを根拠に必要な検証を選び、選定理由と結果を `.temp/<task-slug>/reports/` に記録すること。文書・規約だけの変更に公開物向けのブラウザ検証を適用しないこと。
- テストの配置とPage Objectの責務は [ブラウザテストの構成](tests/playwright/README.md) を参照する。環境別テスト群の接続を変更するときは、非ブラウザ・Chromium・WebKit・macOS固有の実行範囲を品質ゲート構成テストでも確認する。
- ローカルでの影響範囲に応じた検証を主ゲートとする。CI・検証変更と公開物変更は `npm run test:release-base` と関連テスト、公開物変更はさらにbuildと影響する画面・環境を確認すること。共通部品は全利用先の関連挙動を対象とするが、無関係な機能まで一律に検証しないこと。影響範囲が不明、広範なビルド・依存関係・全体CSSの変更、大規模改修ではmacOSの `npm test` によるフルゲートを実施すること。
- PC・iPhone Simulator・macOSの動画/GPU検証は、変更が影響する環境と機能に応じて選ぶこと。軽量なリモート `test:ci` だけで必要なローカル検証を代替しないこと。appcast専用の自動更新は生成規則・build・XML出力をリモートで検証すること。検証後の追加修正は影響範囲を再判定し、影響を受ける検証だけ再実行すること。以前の結果を使う場合は、対象ソース・依存関係・環境が変わっていない根拠を記録すること。
- 一時成果物を作成、移動、整理するときは、先に `.agents/skills/use-repo-temp-artifacts/SKILL.md` を読み、その手順を適用すること。
- ブラウザ操作、画面検証、スクリーンショット、UI flow check、localhost の実ブラウザ確認を行う前に、グローバルの `browser-noninvasive-verification` Skill を選定ゲートとして適用すること。

## 資料とリポジトリ資源の運用方針

- `AGENTS.md`、`CONTRIBUTING.md`、Skill、仕様、workflow、リリース手順は、実装と同じリポジトリ資源として扱うこと。
- 実装だけを更新し、関係する仕様や Skill を更新しない運用は禁止する。画面仕様、リリース手順、検証方法、ディレクトリ責務が変わる場合は、関係する資料を同じ変更範囲で更新すること。

## 規約と Skill の同期

- `CONTRIBUTING.md` の一時成果物規約を変更した場合は、同じタスク内で `AGENTS.md` と `.agents/skills/use-repo-temp-artifacts/SKILL.md` も同期すること。
- `CONTRIBUTING.md` のリリース品質ゲートを変更した場合は、同じタスク内で `AGENTS.md`、`.agents/skills/release-quality-gate/SKILL.md`、`package.json`、GitHub Pages を公開するすべての workflow を同期すること。
- 開発・リリース規約と Skill が矛盾する場合は `CONTRIBUTING.md` を優先し、Skill 側を修正すること。
