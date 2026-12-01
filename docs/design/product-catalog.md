# プロダクト一覧

## セクション間の移動

検索、製品、ページネーション、フッター間の移動は[共通セクションスクロール](./segmented-scroll.md)を使う。トラックパッドの微小入力からネイティブスクロールをキャンセルし、しきい値で1停止点へ移動した後は同じジェスチャーの残りを消費する。

## 一覧ページネーション

- プロダクト一覧は、フィルタと並び順を適用した結果を1ページ最大5件で表示する。
- 初期表示とフィルタ／並び順の変更時は1ページ目を表示する。
- 前後ボタンでページを切り替えると、選択ページのプロダクトsectionだけをDOMへ描画する。非選択ページを下方へ並べたままにしない。
- プロダクトsectionのDOMを差し替えた直後にLiquidGLのスナップショットを更新し、前面のセグメントへ切り替え前の製品背景を残さない。
- ナビゲーション番号と各sectionの `NN / NN` は、ページ内番号ではなくフィルタ結果全体の通番を維持する。
- ナビゲーション番号は最大5個を1列に収める。狭い画面では番号ボタンの幅を詰め、番号列のスクロールとスクロールバーは発生させない。
- ページ状態、前後ボタンの有効状態、表示件数は、フィルタ後の件数と現在ページに同期する。

## 製品メディア

- `site/products/index.json`（公開URLは `/products/index.json`）に `video` がある製品は、ホームの製品カードと同じ動画を一覧sectionの背景にも使用する。
- `header` は動画のposterとして使用し、動画はミュート・ループ・インラインで自動再生する。
- 一覧の背景動画にはH.264 MP4を使用し、LiquidGL内でも再生中のフレームを合成する。
- IconYard、OpenCBT FE、KeycapMakerの一覧背景と[ホームの製品カード](./home-products.md#カード映像)は、サイトの適用テーマに対応する `catalog_media.light` または `catalog_media.dark` の動画とposterを使う。システム設定の変化とフッターでのテーマ変更を再読み込みなしで反映する。動きを減らす設定では対応するposterだけを読み込む。KeycapMakerはデスクトップで編集パネルと3Dモデルを一緒に見せ、幅700px以下では3Dモデルを中心に切り抜く。
- `prefers-reduced-motion: reduce` では自動再生を停止し、posterを表示する。実行中の設定変更にも追従する。
- テーマ別動画の再生中に「動きを減らす」が有効になった場合はMP4の参照を外す。WebKitでも静止画が残るよう、一覧とホームカードで同じposterを動画要素の背景にも表示する。
- Barticalは `site/products/Bartical/BarticalCardDemo.mp4` と `site/products/Bartical/screenshot.png` をホームカードと一覧で共有する。
- 製品一覧のBartical背景動画はレスポンシブ時も上端を基準に切り抜き、拡大時を含めて映像上端のメニューバーが表示範囲から押し出されないようにする。
- Barticalの一覧アイコンは、正式256pxアプリアイコンから透明な光学余白だけを除いた `BarticalCatalogIcon.png` を使う。表示領域内に余白を作らず、追加の角丸やボックスシャドウも重ねない。
- Aboutとホームカードでは、macOS上の実アプリ表示を再現するため、光学余白を維持した `BarticalAppIcon.png` を引き続き使う。

### OpenCBT FEの再収録

`npm run record:opencbt-fe` で製品データの公開メニューを開き、ライト・ダークの各テーマを画面上で選択する。ローカル版を使う場合はメニューのURLを `npm run record:opencbt-fe -- <URL>` で渡す。必要なツールはKeycapMakerと共通。

[収録スクリプト](../../tools/record-opencbt-fe.mjs)は、制限時間なしで2022年12月の科目Aサンプル問題を開く。問2の解答、正答の確認、詳細解説の流れ図と配列を順に収録し、解説の途中をポスターに使う。完成したMP4とWebPは `site/products/OpenCBT-FE/`、元映像は `.temp/opencbt-fe-recording/` に保存する。掲載アイコンには公開アプリのApple Touch Iconを使用する。

収録した問2の出典はIPA「基本情報技術者試験 科目A試験サンプル問題セット」（2022年12月公表）。操作可能な流れ図はOpenCBT FEによる改変・解説。画面内の出典表示も収録する。[IPAの公開資料](https://www.ipa.go.jp/shiken/syllabus/henkou/2022/20221226.html)

### IconYardの再収録

KeycapMakerと同じPlaywright Chromium、ffmpeg、ffprobeを使う。次のコマンドは、製品データの公式URLをテーマごとに独立した日本語のブラウザで開く。ローカル版を収録する場合は `npm run record:iconyard -- <URL>` で差し替える。

```sh
npm run record:iconyard
```

[IconYardの収録スクリプト](../../tools/record-iconyard.mjs)は「Paper Plane」を追加して輪郭と折り目を格子上に描き、片面をバケツで塗る。SVGのダウンロードを確認し、ライブラリのブランドマークに戻る。[共通の収録・エンコード処理](../../tools/record-product-demo.mjs)が両テーマのカットを揃え、1440×900・25fpsの無音H.264映像と完成図のWebPを `site/products/IconYard/catalog-{light,dark}.{mp4,webp}` に出力する。カットごとの元映像は `.temp/iconyard-recording/take-*/` に保存する。

### KeycapMakerの再収録

依存パッケージを `npm ci` で入れ、`npx playwright install chromium` を実行する。H.264（libx264）とWebP（libwebp）に対応した `ffmpeg` と、同梱の `ffprobe` をPATHに用意する。

```sh
npm run record:keycapmaker
```

既定の収録元は製品データの公式URL。ローカルで開発中のKeycapMakerを収録するには、起動中のアプリのURLを `npm run record:keycapmaker -- <URL>` で渡す。スクリプトは日本語の編集画面をテーマごとの独立したブラウザで開き、3Dモデルの描画完了を待って収録を始める。

収録は新規プロジェクトから始め、次の順で編集する。

1. 標準の白い1uシェルに入った「A」とオレンジのホーミングバーを映す。長さ4 mm・幅1.58 mmのバーを、長さだけ縮めて円形にする。元の4 mmに戻してからベースを切り替える。
2. タイプライター型を選び、標準の円形リムと配色を見せる。角丸半径を4 mmに調整し、リムを藍色に変更する。
3. カスタムシェルの上面中央を4.5 mmに下げる。同じ視点で「上面のすぼまり」を0.75から0.93へ上げ、側面を立てて上面を広くする。横幅は1.5uにする。
4. トップハットを追加してシェルと色を分け、高さ0.9 mm、上面21.6 × 12.6 mm、上面の角丸半径2.4 mmに整える。印字は「Shift」、ホーミングは長さ6.4 mm・幅0.75 mmの細いバーに仕上げる。
5. 配置タブに [Surround1x0-AKDK](https://github.com/Masashi-desu/Surround1x0-AKDK) のURLを入力し、`config/info.json` の45キーを表示する。1.5uの位置を選び、編集中のキーを割り当てる。再収録にはKeycapMakerと公開GitHubリポジトリへの接続が必要になる。

完成時のシェルは藍色 `#405873`、トップハットは淡い青灰色 `#C8D7E8`、印字は濃紺 `#1F3046`。青系の色相を揃え、面と文字を明度差で区別する。ホーミングだけに補色に近いアンバー `#9A622C` を使う。色は収録スクリプト先頭の `palette` にまとめている。

編集内容と各カットの秒数は [収録スクリプトのrecordDemo](../../tools/record-keycapmaker.mjs) で調整する。形・色・印字の値を変える操作はすべて収録する。GitHubの応答待ちはカット間に置き、両テーマの切り替わりを同じフレームに揃える。両方の収録が成功すると1440×900・25fpsの無音MP4と、ホーミング編集後の完成したShiftキーを写したWebPを `site/products/KeycapMaker/catalog-{light,dark}.{mp4,webp}` へ保存する。カット別の元映像は `.temp/keycapmaker-recording/take-*/` に残る。

## LiquidGL

- `site/vendor/liquidGL.js` は upstream `naughtyduk/liquidGL` v2.0.1（commit `28e7c1a64a96c46449e9f494acee98c8490d9824`）を基準とし、内蔵NaughtyDOM rasteriserを使用する。`html2canvas`には依存しない。
- リポジトリ固有差分として、Mobile SafariのWebGL context復帰、snapshot timeout、WKWebView履歴復帰時の座標補正、DOM差し替え後のvideo再検出、`object-fit: cover` / `object-position`同期を維持する。
- 一覧のLiquidGLセグメントパネルは屈折像の上に現在のcontent stopとテーマに応じたtintを重ねる。製品section上と、その製品を `contentAnchor` とするページネーション／フッター、および暗色テーマでは `rgba(5, 4, 14, 0.62)` を維持する。明色テーマの検索sectionだけは `rgba(255, 253, 247, 0.28)` とし、補助stopへ到達しただけで白いパネルへ切り替わらないようにする。
- 検索sectionと製品content間でtintが切り替わる場合は、segmented scrollの `settleMs` と同じ640ms linearの `background-color` transitionで補間する。短時間にstopが切り替わった場合も現在の中間色から次の色へ連続させ、`prefers-reduced-motion: reduce` では補間を無効にする。

## 回帰テスト

- `npm run test:liquidgl-return-position`: X内蔵ブラウザなどの `WKWebView` で履歴復帰後も古い `visualViewport` offsetへ引きずられず、LiquidGLの描画矩形が固定ナビのDOM矩形と一致することを検証する。
- `npm run test:liquidgl-segment-mobile`: iOS Mobile Safari相当のWebKitで、内蔵NaughtyDOM rasteriserの画像読込がsnapshot中に滞留する条件とWebGL context破棄を再現し、CSS fallbackからLiquidGL描画へ復帰することを検証する。
- `npm run test:native-media`: macOS Chromium／WebKitで実MP4をデコードし、一覧の両ページにまたがる6本の動画がLiquidGL textureへ登録されて実時間frameを更新すること、IconYard、OpenCBT FE、KeycapMakerのテーマ別動画と静止画の切り替え、Barticalのテーマ別再生を検証する。Linux WebKitのcodecや仮想GPUでは代替しない。
