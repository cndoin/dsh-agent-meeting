<div align="center">

# DSH Agent Meeting

独立した提案を相互に検討し、根拠と実行手順が付いた報告にまとめます。

[English](README.md) · [简体中文](README.zh-CN.md) · 日本語

v0.4.0 · DeepSeek Harness Desktop 0.3.0-rc.4 · MIT

</div>

<p align="center"><img src="docs/media/v04-start.png" width="46%" alt="会議の設定"><img src="docs/media/v04-done.png" width="46%" alt="提案と実行手順"></p>

## インストール

DSH の右サイドバーで動く非公式プラグインです。画面と報告は簡体字中国語です。専用サーバーや追加の API キーは不要です。

1. プラグインの追加画面に次の URL を貼り付け、インストールして有効化します。更新前に必要な会議をエクスポートしてください。旧版が残る場合は削除してから追加し直し、DSH を完全に終了して再起動します。
2. メインセッションで `/meeting-panel` を実行し、形式と議題を選んで **开始会议** を押します。パネルを開くだけではモデルを呼び出しません。
3. 最初は 3 席、5 分がおすすめです。メインの履歴は共有しないので、判断材料と制約を議題に含めてください。

```text
https://raw.githubusercontent.com/cndoin/dsh-agent-meeting/v0.4.0/dist/dsh-agent-meeting-0.4.0.tgz
```

CLI で導入する場合は DSH を閉じ、同梱 CLI で `dsh plugin --profile desktop add <URL>` を実行します。確認は `dsh plugin --profile desktop list`、削除は `dsh plugin --profile desktop remove dsh-agent-meeting` です。

## 使い方

| 形式 | コマンド例 | 目的 |
| --- | --- | --- |
| 方案决策 | `/meeting decide 開発者一人で何を先に作るか？` | 選択肢、判断理由、変更条件 |
| 头脑风暴 | `/meeting brainstorm 音を出さずに通勤中に語学を学ぶには？` | 異なる発想、短い実験、棄却条件 |
| 方案评审 | `/meeting review この移行計画の失敗条件を検討する…` | リスク、修正順序、受け入れ条件 |
| 自由圆桌 | `/meeting start 3 300 30 何を先に検証する？` | 挙手、発言順、参加者メモ |

最初の三つは 3 席、300 秒です。設定では 2–10 席、30–3600 秒を選べます。DSH の空き枠が必要です。自由討議の数値は人数、秒数、事前通知の秒数です。

1. 提案を並行して作成します。同じ段階の提出内容は他の席から見えません。
2. 著者の識別情報を隠して、他の席の提案を一つずつ検討します。本文から著者が推測できる場合はあります。
3. 批評を提案者に返し、修正、最初の一歩、確認条件を求めます。全員が終わると時間を待たずに終了します。時間切れの席の提出済み内容も残します。
4. メインセッションで選択したモデルに会議資料だけを渡し、ツールなしで要約します。出典、発言者、行動項目を検査します。失敗時は各席の最新の提出を確認できます。出典の存在は事実の正しさを保証しません。

## 確認と引き継ぎ

- **发言** で検索し、**圆桌** で返信関係、**想法** で修正経緯、**成果** で報告を読みます。**复制执行任务** は実行計画と根拠をコピーします。自動実行はしません。
- `/meeting result` で報告、`/meeting transcript 2` で 4 件ごとの原文を表示します。空の会話では最初の通常メッセージまでコマンド結果が非表示になる場合があります。
- `/meeting status`、`/meeting prompt <補足>`、`/meeting timer 180 20`、`/meeting finish`、`/meeting abort`、`/meeting retry-synthesis` が使えます。中止時は要約しません。自由討議には `/meeting skip` と `/meeting continue` もあります。
- Markdown には報告と原文、TXT には要約を除く記録を保存します。個人コメントはどちらにも含みません。ホストの再起動や次の会議の前に保存してください。

DSH のプロバイダー料金が適用されます。異なる席で同じモデルを使うことがあります。子エージェントは会議用ツールのみを利用します。画面例はローカルのテストモデルによるものです。[検証記録](VERIFICATION.md) · [設計の参考資料](docs/design.md)

Node.js 22 以降で `npm run build`、`npm test`、`npm pack` を実行してください。
