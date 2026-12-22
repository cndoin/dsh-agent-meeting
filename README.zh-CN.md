<div align="center">

<img src="docs/media/cover.svg" alt="DSH Agent 会议：独立发言，结论可回查原文" width="100%">

# DSH Agent 会议

在 DeepSeek Harness 原生侧栏主持多 Agent 会议。看清谁在回复谁，随时补充议题，也能在主聊天直接读发言原文。

[English](README.md) · **简体中文** · [日本語](README.ja.md)

[安装](#安装) · [界面实拍](#界面实拍) · [圆桌和原文](#圆桌和原文) · [怎么用](#怎么用) · [验证范围](#验证范围)

**插件 v0.3.0** · **需要 DeepSeek Harness 0.3.0-rc.4**

</div>

## 安装

**从 v0.2.0 升级：** 先导出要保留的 TXT。如果列表里仍是旧版，移除旧版后再添加新版安装包。如果列表已经显示 0.3.0，完全退出再重开 DSH 以重新载入模块；不要强行放行与当前宿主不兼容的其他插件。


这是面向 [DeepSeek Harness 0.3.0-rc.4](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.3.0-rc.4) 的非官方社区插件，直接使用 DSH 自带的右侧栏。无需另开浏览器标签、服务器或端口，不修改 DSH 安装目录。

1. 打开 DSH 的 **插件 → 添加插件**，粘贴以下固定版本的安装包链接：

   ```text
   https://raw.githubusercontent.com/cndoin/dsh-agent-meeting/35b348934f91404b78cac5e0a99a2e245646c0ac/dist/dsh-agent-meeting-0.3.0.tgz
   ```

2. 点击 **安装**，完成后点 **立即启用**。如果 DSH 提示重启，按提示操作。
3. 在主会话输入 `/meeting-panel`。填写议题、子 Agent 人数和倒计时，点 **开始会议**。仅打开面板不会开会。

会议面板当前使用简体中文。

**从旧版升级？** 先导出要保留的会议，再从同一个配置中移除旧版，按上面的固定链接安装新版。

<details>
<summary>命令行安装与卸载</summary>

通过命令行修改配置前先退出 DSH。如果终端找不到 `dsh`，请使用 DSH 内置的 CLI；如果你用的不是桌面默认配置，把 `desktop` 换成当前配置名。

```sh
dsh --version
dsh plugin --profile desktop add github:cndoin/dsh-agent-meeting
dsh plugin --profile desktop list
```

想固定在这一版，可把 `github:cndoin/dsh-agent-meeting` 换成上面的安装包链接。GitHub 仓库主页用于浏览源码，**添加插件**推荐粘贴固定的安装包链接。

Windows 下，在 DSH 安装目录的 `resources\runtime\cli\bin\` 找到 `dsh.cmd`。在 PowerShell 中执行 `& $dsh plugin --profile desktop add github:cndoin/dsh-agent-meeting`，其中 `$dsh` 是 `dsh.cmd` 的完整路径。macOS 应用包内的 CLI 位于 `Contents/Resources/runtime/cli/bin/dsh`。

卸载可走插件管理器，或退出 DSH 后执行：

```sh
dsh plugin --profile desktop remove dsh-agent-meeting
```

</details>

## 界面实拍

<p align="center">
  <a href="docs/media/roundtable.png"><img src="docs/media/roundtable.png" width="600" alt="DSH 圆桌实拍：三个席位、通向独立发言池的虚线、真实回复箭头和单列的主持提示"></a>
</p>

*v0.3.0 在 Linux／Chromium 中的圆桌实拍。三位参会者与主持补充均为合成测试数据。*

<details>
<summary>点开回复，看双方原文</summary>

<p align="center">
  <a href="docs/media/reply-evidence.png"><img src="docs/media/reply-evidence.png" width="560" alt="圆桌证据区实际显示被回复的发言和回复的原文，各自单列"></a>
</p>

*点开真实回复可分别查看引用原文与回复，均为合成测试记录。*

</details>

<details>
<summary>旧版实拍：v0.2.0 成果页</summary>

<p align="center">
  <a href="docs/media/results.png"><img src="docs/media/results.png" width="600" alt="v0.2.0 真实 DSH 右侧栏的成果页，展示讨论证据、三份 Agent 笔记和独立的主 Agent 综合"></a>
</p>

*旧版 v0.2.0 在 Linux／Chromium 用合成数据测试时的真实截图，不展示 v0.3.0 的圆桌和新增主持控件。*

</details>

## 圆桌和原文

1. 打开 **圆桌**，点席位可看该 Agent 的发言原文；点中央 **讨论池**可看未指向同伴的独立发言。虚线连到讨论池，不表示两人有过回复；实线箭头只出现在参会者主动引用本场真实发言时，从回复者指向被回复者；邀人回应本身不画线。点箭头或 **真实回复关系** 列表，可看双方原文。
2. 默认开启 **连续讨论**。即使最初四位 Agent 都各自发言、还没有互相回复，也能基于实际原文续轮。就算被邀回应的是较早、已不在最近发言列表里的原文，当值参会者也能逐字读取，选择回复或让麦。插件不代写发言；一整轮没有新发言或找不到适合回应的原文时暂停，达到上限或时间结束时停止，不重启已离开的 Agent。取消勾选可关闭自动续轮。
3. 开会期间，经 DSH 认证的会话所有者可在圆桌点 **发送主持提示**，或输入 `/meeting prompt <补充议题>`。提示以 `HOST H#…` 单列，排入在线参会者收件箱；尚未完成独立开场的参会者暂时不能读取。面板显示投递和领取人数，不把领取算成回复。**继续讨论**会发送一条预设提示；两种操作都不会换当前发言人、重置倒计时或授予新工具权限。
4. 在主聊天输入 `/meeting transcript` 看第一页发言和主持提示，输入 `/meeting transcript 2` 翻到第二页。每页 4 条，按顺序以命令结果显示原文，不发起模型调用。

## 怎么用

| 阶段 | 能做什么 |
| --- | --- |
| **1. 开会** | 请求 **2–10 位原生 DSH 子 Agent**，上限由可用名额和 DSH 设置决定。每位参会者从独立的原生 DSH 子会话开始，首轮只根据公共议题和自己的角色发言。开不齐会明确报告，不用模拟发言凑数。 |
| **2. 主持** | 看当前发言人和举手队列，调倒计时、跳过发言或发送主持提示。侧栏分为 **发言**、**圆桌**、**想法**、**成果**。发言页里仅供人看的备注，与发送给 Agent 的主持提示是两回事。 |
| **3. 复盘** | 正常散会时，符合条件的发言者可分别提交笔记。主会话空闲时可自动做一次无工具综合；如果上下文只放得下部分原文，成果页会标明哪些是全文、节选或未纳入。引用可回查，但不代表验证了观点真伪。 |
| **4. 留档** | 在主聊天阅读全文，或导出 UTF-8 TXT，保留发言、回复编号、单列的主持提示和参会笔记。主 Agent 综合与人工备注不进入该导出。重启 DSH 前记得导出，会议面板不能跨宿主重启恢复。 |

讨论阶段不会调用主 Agent。**叫停**不会启动综合，**结束并整理总结**是正常结束。若主 Agent 忙碌或综合失败，确认可安全重试后可手动尝试一次；综合失败也不丢原始发言。

<details>
<summary>主持命令与限制</summary>

在主会话直接输入以下 Slash 命令，不需要让模型代为执行：

```text
/meeting-panel
/meeting start 3 300 30 第一个小样应该先验证什么？
/meeting status
/meeting prompt 有没有一个反例会推翻这个方案？
/meeting continue
/meeting transcript
/meeting transcript 2
/meeting timer 180 20
/meeting skip
/meeting finish
/meeting abort
/meeting retry-synthesis
```

开始命令依次填**人数、讨论秒数、提前提醒秒数、议题**。计时命令设置**从现在起剩余秒数**和提前提醒秒数；提醒显示在面板和状态日志，不播放声音。连续模式的发言上限和暂停原因可以在 **轮次与停止条件** 查看。每场最多 8 条主持提示，每条最多 800 字符；**继续讨论**共用该额度。要覆盖同一会话的上一场，先导出，再在侧栏确认覆盖。

</details>

## 隐私与模型调用

- 打开面板、查看状态、用 `/meeting transcript` 看原文、导出都不会自行发起模型请求。开会后使用 DSH 已配置的模型，费用由供应商计收；自动续轮和主持提示可能带来额外的子 Agent 调用。
- 插件不会把主聊天、同伴私有会话历史或隐藏推理带进子会话。参会者在提交或明确放弃独立开场之前，看不到他人的发言和待领取的主持提示。之后，只共享本场公开提交的发言和引用原文，以及经认证的主持提示。会话独立不等于使用不同底模。
- 参会子 Agent 只有会议专用工具，无浏览器、文件、终端、对外通信或继续委派权限。会后综合不使用工具。
- 议题与讨论内容会按需发送给已配置的模型供应商。插件不管理 API Key，不另设云服务；原生会话和日志如何保存由 DSH 设置决定。

## 验证范围

Linux 上 [源码测试](test/) **22 项通过**，包括独立开场、显式回复、较早引用原文、主持提示隔离、原文分页和综合的证据边界。单元测试使用测试替身。

另在 Linux／Chromium 用官方 DSH 0.3.0-rc.4 宿主、3 位真实子 Agent 和本地模型夹具，验证了圆桌回复回看原文、主聊天 `/meeting transcript` 逐字结果、主持提示、TXT 导出和关会后 1 次无工具综合。

另在四席原生宿主用例中设定 30 秒：4 条独立开场之后，4 位参会者各提交了 1 条有原文引用的续轮发言；独立开场没有读到主聊天、同伴私聊或上一场会议的测试标记。

未宣称验证 Windows／macOS 桌面壳、其他 DSH 版本、生产模型接口及输出质量。

<details>
<summary>从源码构建与测试</summary>

```sh
npm run build
npm test
npm pack
```

宿主接口可参见 DSH 官方 [插件打包文档](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.4/docs/user/develop/basic/publish.md) 和 [右侧栏接口](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.4/docs/subsystems/sidebar-right.md)。

</details>

许可证：MIT（见 [package.json](package.json)）。
