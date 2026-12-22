<div align="center">

# DSH Agent 会议

**把一个问题交给多个独立席位，拿回一份能执行、能验收、能回查的简报。**

[English](README.md) · 简体中文 · [日本語](README.ja.md)

v0.4.0 · 适配 DeepSeek Harness Desktop 0.3.0-rc.4 · MIT

</div>

<p align="center"><img src="docs/media/v04-start.png" width="46%" alt="选择讨论形式"><img src="docs/media/v04-done.png" width="46%" alt="会议简报、行动清单与验收条件"></p>

## 安装和第一次开会

1. 在 DSH 的 **插件 → 添加插件** 中粘贴下方固定版链接，安装并启用。升级前先导出重要会议。如仍显示旧版，可移除旧版再添加新版。完全退出并重开 DSH 让新模块生效。
2. 在主会话输入 `/meeting-panel`。选择形式，填写议题，点 **开始会议**，也可按 Ctrl + Enter。只打开面板不会调用模型。
3. 建议先用默认的 3 席、5 分钟。议题写明希望解决什么、资源上限和验收标准。插件不自动读取主聊天，请把关键资料直接写进议题。

```text
https://raw.githubusercontent.com/cndoin/dsh-agent-meeting/v0.4.0/dist/dsh-agent-meeting-0.4.0.tgz
```

命令行安装可在桌面端退出后使用内置 CLI，运行 `dsh plugin --profile desktop add <安装包链接>`，再用 `dsh plugin --profile desktop list` 核对。卸载用 `dsh plugin --profile desktop remove dsh-agent-meeting`。Windows 的内置 CLI 位于安装目录 `resources\runtime\cli\bin\dsh.cmd`。

## 四种开法

| 适用场景 | 主聊天输入示例 | 交付重点 |
| --- | --- | --- |
| 方案决策 | `/meeting decide 访谈工具首版做自动摘要还是分享？只有一周和一名开发。` | 首选、取舍、改变选择的条件 |
| 头脑风暴 | `/meeting brainstorm 如何让通勤的人安静地练口语？不用麦克风，三天内能试。` | 差异化创意、最小实验、淘汰条件 |
| 方案评审 | `/meeting review 计划周五直接迁移全部记录，仅保留昨天备份。有哪些风险？` | 失败路径、修复顺序、回归验收 |
| 自由圆桌 | `/meeting start 3 300 30 首个小样先验证什么？` | 自由举手、手动或自动续轮、个人笔记 |

前三条快捷命令默认 3 席 300 秒。侧栏可设 2–10 席、30–3600 秒，受 DSH 真实并发名额限制。自由圆桌的数字依次是人数、时长秒、提前提醒秒。已有会议时需在侧栏确认覆盖。

## 为什么开完就有东西可看

- **独立提案**时各席并行提交，先完成的人也读不到同轮内容。座位视角随会议形式变化。
- **匿名互评**时工具隐藏同伴姓名、身份和角色，按真实编号分配对象。正常全员提交时，每条提案恰好被另一席审查一次。文字本身仍可能暴露身份。
- **修订方案**时把质疑交回提案人，要求说明改变、理由、第一步和可观察的验收条件。没有新增可以让过。超时席位退出后续阶段，已提交内容保留。三轮完成立即收束，计时上限只约束讨论。
- **会后综合**单独调用主会话所选模型，只传本场公开材料，不挂工具。三轮模式校验首选、行动、验收、待验证项、引用和发言人覆盖。主会话忙或综合格式不合格时仍可看各席最后提交、复制或导出。来源编号能核对出处，外部事实仍需实测。

<p align="center"><img src="docs/media/v04-live.png" width="46%" alt="三席并行互评"><img src="docs/media/v04-threads.png" width="46%" alt="提案、质疑、修订的对应关系"></p>

## 主持与执行

- **发言**支持按阶段、角色和关键词过滤。**圆桌**只用实际引用画有向箭头。**想法**展示同一条提案的质疑和修订。散会后进入 **成果**，点编号回到原文。
- **复制执行任务**会带上行动、验收要求和相关原文，粘贴到主聊天后可接着推进。会议本身不会执行任务。**导出 MD** 包含成果和原始记录，**原文 TXT** 不含综合。私有评论不进模型或两种导出。重启宿主或覆盖前请先导出。
- `/meeting result` 在主聊天查看简报，`/meeting transcript 2` 每页 4 条，读取不调用模型。全新空会话可能要有首条普通消息才显示命令结果，侧栏可直接查看。
- `/meeting status` 看进度，`/meeting prompt 补充限制` 加入公开材料，每场最多 8 条，每条最多 800 字符。三轮模式在下一阶段和综合时可读。最后一轮的补充可能只进入综合。
- `/meeting timer 180 20` 重设剩余时长和提醒。三轮模式会按剩余时长重新分配当前阶段的时间。自由圆桌另有 `/meeting skip` 与 `/meeting continue`。
- `/meeting finish` 提前整理，`/meeting abort` 叫停且不综合，`/meeting retry-synthesis` 在主会话恢复空闲或综合失败时重试。每场最多实际提交两次综合请求。

## 限制与开发

非官方社区插件，运行在 DSH 原生右栏，无额外服务和 API Key。讨论和综合按 DSH 当前供应商计费。不同子会话可能使用相同底模。每席只有六个会议工具，无法浏览网页、读写文件、运行命令或再委派。会议不跨宿主重启恢复。

[17 个开源项目的对照与取舍](docs/design.md) · [宿主验收与限制](VERIFICATION.md) · [圆桌实拍](docs/media/v04-table.png) · [窄栏实拍](docs/media/v04-small.png)

截图来自 Windows 上隔离的 DSH Web 配置，内容由脚本化测试模型提供。在 Node.js 22 及以上运行 `npm run build`、`npm test`、`npm pack`。编辑 `src/panel-body.js`、`src/panel.css` 和 `src/wire.js` 后重新构建生成的 `client.js`。
