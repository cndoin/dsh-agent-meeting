<div align="center">

<img src="docs/media/cover.svg" alt="DSH Agent Meeting：独立した発言を、原文に戻れる記録へ" width="100%">

# DSH Agent Meeting

DeepSeek Harness の右サイドバーで、独立したサブエージェントの議論を進行できます。終了後は、まとめから発言の原文を確認できます。

[English](README.md) · [简体中文](README.zh-CN.md) · **日本語**

[インストール](#インストール) · [画面](#画面) · [使い方](#使い方) · [検証範囲](#検証範囲)

**プラグイン v0.2.0** · **DeepSeek Harness 0.3.0-rc.4 が必要**

</div>

## インストール

[DeepSeek Harness 0.3.0-rc.4](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.3.0-rc.4) 向けの非公式コミュニティプラグインです。DSH 標準の右サイドバーで動作します。別のサーバーやポートは不要で、DSH のインストール先も変更しません。

1. DSH で **Plugins → Add plugin**（中国語 UI では **插件 → 添加插件**）を開き、次のバージョン固定 URL を貼り付けます。

   ```text
   https://raw.githubusercontent.com/cndoin/dsh-agent-meeting/34d018777ce163ed6b50f016e7740471d8d1988d/dist/dsh-agent-meeting-0.2.0.tgz
   ```

2. **Install**（安装）、続いて **Enable now**（立即启用）を選びます。DSH が再起動を求めた場合は、その案内に従ってください。
3. メインセッションで `/meeting-panel` を入力します。議題、参加人数、タイマーを設定し、**开始会议**（会議を開始）を選びます。パネルを開くだけでは会議は始まりません。

会議パネルの表示は現在、簡体字中国語のみです。

<details>
<summary>CLI でのインストールと削除</summary>

CLI でプロファイルを変更する前に DSH を終了してください。PATH に `dsh` がない場合は DSH 同梱の CLI を使います。別のプロファイルで起動している場合は、`desktop` をその名前に置き換えてください。

```sh
dsh --version
dsh plugin --profile desktop add github:cndoin/dsh-agent-meeting
dsh plugin --profile desktop list
```

バージョンを固定する場合は、`github:cndoin/dsh-agent-meeting` を上のアーカイブ URL に置き換えてください。GitHub リポジトリの URL はソース閲覧用です。**Add plugin** には、上のバージョン固定 URL を使うことをおすすめします。

Windows では、DSH のインストール先にある `resources\runtime\cli\bin\` 内の `dsh.cmd` を使います。PowerShell で `& $dsh plugin --profile desktop add github:cndoin/dsh-agent-meeting` を実行してください。`$dsh` は `dsh.cmd` のフルパスです。macOS では、アプリ内の `Contents/Resources/runtime/cli/bin/dsh` にあります。

削除するにはプラグインマネージャーを使うか、DSH を終了して以下を実行します。

```sh
dsh plugin --profile desktop remove dsh-agent-meeting
```

</details>

## 画面

<p align="center">
  <a href="docs/media/results.png"><img src="docs/media/results.png" width="600" alt="DSH の成果タブの実画面。議論の記録、3 件の参加者メモ、メインエージェントによる引用付きのまとめ"></a>
</p>

*Linux／Chromium による統合テスト時の実画面です。議題とモデルの応答にはローカルのテスト用データを使っており、個人の会話や本番モデルは使用していません。*

## 使い方

| 段階 | できること |
| --- | --- |
| **1. 開始** | **2～10 体の DSH 標準サブエージェント**を指定できます。上限は DSH の設定と空き枠で決まります。各参加者は独立した DSH セッションです。指定数に達しなければ、不足を報告し、架空の発言では補いません。 |
| **2. 進行** | 挙手順と発言時間を確認し、返信番号から元の発言を参照できます。人間にだけ見えるコメントの追加、タイマーの変更、発言者のスキップも可能です。タブは **发言**（発言）、**想法**（論点）、**成果**（結果）の 3 つです。 |
| **3. 振り返り** | 通常終了時、条件を満たす発言者は自分のメモを提出できます。会議終了後、メインセッションが空いていれば、メインエージェントが各参加者の見解、合意点、相違点、未解決事項、次の行動を 1 回まとめられます。引用番号と発言者は検証しますが、発言内容の真偽は検証しません。 |
| **4. 保存** | 発言原文、返信先の発言番号、参加者メモを UTF-8 の TXT に保存できます。メインエージェントのまとめと人間のコメントは含まれません。会議は DSH の再起動後に復元されないため、再起動前に書き出してください。 |

議論中にメインエージェントを呼び出すことはありません。**中止**ではまとめを開始せず、**終了してまとめる**では通常の終了処理に進みます。メインエージェントが使用中の場合や、まとめに失敗した場合、安全に再試行できる状態で 1 回だけ手動でやり直せます。まとめが失敗しても、元の発言は残ります。

<details>
<summary>進行コマンドと制限</summary>

メインセッションに次のスラッシュコマンドを直接入力します。モデルへの指示ではありません。

```text
/meeting-panel
/meeting start 3 300 30 最初の試作で何を検証する？
/meeting status
/meeting timer 180 20
/meeting skip
/meeting finish
/meeting abort
/meeting retry-synthesis
```

開始コマンドの引数は **参加人数、議論時間（秒）、事前通知（秒）、議題** の順です。タイマーコマンドでは **今からの残り時間（秒）** と事前通知の秒数を指定します。通知はパネルと状態ログに表示され、音は鳴りません。公開発言は会議全体で 30 件、参加者ごとに 3 件まで、1 回の発言枠は最長 45 秒です。議論終了後、メモは最長 22 秒待ちます。同じセッションで前の会議を置き換えるには、書き出してからサイドバーで確認してください。

</details>

## プライバシーとモデルの利用

- インストール、パネル表示、状態確認、書き出しだけではモデルを呼び出しません。会議を開始すると DSH に設定済みのモデルを利用するため、プロバイダーの料金が発生することがあります。
- 参加者に渡されるのは会議専用ツールだけです。ブラウザー、ファイル、ターミナル、外部との通信、再委任のツールは渡されません。会議後のまとめでもツールは使いません。
- 議題や発言は必要に応じて設定済みのモデルプロバイダーに送られます。プラグインは API キーを管理せず、独自のクラウドサービスも利用しません。DSH のセッションやログの保存はホストの設定に従います。

## 検証範囲

| 項目 | 結果 |
| --- | --- |
| 公開 v0.2.0 とプラグインマネージャー | Linux の DSH 0.3.0-rc.4 の新規プロファイルで CLI から公開パッケージをインストール。公式の Add plugin バックエンドでも、バージョン固定アーカイブの適用を確認しました。 |
| DSH ホストとの統合 | Linux／Chromium で、ローカルのテスト用モデル応答を使い、実際のサイドバーと 3 体の DSH サブエージェントを通しで検証。別のホストテストでは 4 体のサブエージェントを確認しました。ブラウザーのテスト記録では、会議中のメインエージェント呼び出しは 0 回、終了後のツールなしのまとめは 1 回でした。 |
| 単体テスト | 13 項目が成功しました。 |
| 未検証 | Windows／macOS のデスクトップシェル、他の DSH バージョン、本番モデル API の挙動と出力品質。 |

<details>
<summary>ソースからのビルドとテスト</summary>

```sh
npm run build
npm test
npm pack
```

単体テストはテストダブルを使用します。Linux の統合テストでは実際の DSH ホストと固定のテスト用モデル応答を使っており、本番のプロバイダーは使用していません。DSH 公式の [パッケージングガイド](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.4/docs/user/develop/basic/publish.md) と [右サイドバー API](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.4/docs/subsystems/sidebar-right.md) も参照してください。

</details>

ライセンス：MIT（[package.json](package.json) に記載）。
