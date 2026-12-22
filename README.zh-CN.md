<div align="center">

<img src="docs/media/cover.svg" alt="DSH Agent 会议：独立发言，结论可回查原文" width="100%">

# DSH Agent 会议

在 DeepSeek Harness 的原生右侧栏主持多 Agent 讨论。散会后看综合结论，每条引用都可回查原始发言。

[English](README.md) · **简体中文** · [日本語](README.ja.md)

[安装](#安装) · [界面实拍](#界面实拍) · [怎么用](#怎么用) · [验证范围](#验证范围)

**插件 v0.2.0** · **需要 DeepSeek Harness 0.3.0-rc.4**

</div>

## 安装

这是面向 [DeepSeek Harness 0.3.0-rc.4](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.3.0-rc.4) 的非官方社区插件，直接使用 DSH 自带的右侧栏。无需另开服务器或端口，不修改 DSH 安装目录。

1. 打开 DSH 的 **插件 → 添加插件**，粘贴以下固定版本的安装包链接：

   ```text
   https://raw.githubusercontent.com/cndoin/dsh-agent-meeting/34d018777ce163ed6b50f016e7740471d8d1988d/dist/dsh-agent-meeting-0.2.0.tgz
   ```

2. 点击 **安装**，完成后点 **立即启用**。如果 DSH 提示重启，按提示操作。
3. 在主会话输入 `/meeting-panel`。填写议题、子 Agent 人数和倒计时，点 **开始会议**。仅打开面板不会开会。

会议面板当前使用简体中文。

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
  <a href="docs/media/results.png"><img src="docs/media/results.png" width="600" alt="真实 DSH 右侧栏的成果页，展示讨论证据、三份 Agent 笔记和独立的主 Agent 综合"></a>
</p>

*在 Linux／Chromium 集成测试中截取的真实界面。议题与模型回复来自本地测试夹具，不含私人对话，也未请求生产模型。*

## 怎么用

| 阶段 | 能做什么 |
| --- | --- |
| **1. 开会** | 请求 **2–10 位原生 DSH 子 Agent**，上限由可用名额和 DSH 设置决定。每位参会者有独立的 DSH 子会话。开不齐会明确报错，不用模拟发言凑数。 |
| **2. 主持** | 查看举手队列和发言计时，点编号回查同伴回复，留下仅供人看的备注，现场调整倒计时或跳过当前发言。侧栏分为 **发言**、**想法**、**成果**。 |
| **3. 复盘** | 正常散会时，符合条件的发言者可分别提交笔记。关闭讨论后，主会话空闲时可自动综合一次，整理各方观点、共识、分歧、待确认问题和下一步。插件校验编号和发言归属，不替你核实观点真伪。 |
| **4. 留档** | 导出 UTF-8 TXT，保留原始发言、回复编号和参会笔记。主 Agent 综合、人工备注不进入此导出。重启 DSH 前记得导出，会议不能跨宿主重启恢复。 |

讨论阶段不会调用主 Agent。**叫停**不会启动综合，**结束并整理总结**是正常结束。若主 Agent 忙碌或综合失败，确认可安全重试后可手动尝试一次；综合失败也不丢原始发言。

<details>
<summary>主持命令与限制</summary>

在主会话直接输入以下 Slash 命令，不需要让模型代为执行：

```text
/meeting-panel
/meeting start 3 300 30 第一个小样应该先验证什么？
/meeting status
/meeting timer 180 20
/meeting skip
/meeting finish
/meeting abort
/meeting retry-synthesis
```

开始命令依次填**人数、讨论秒数、提前提醒秒数、议题**。计时命令设置**从现在起剩余秒数**和提前提醒秒数；提醒只显示在面板和状态日志，没有声音。每场最多 30 条公开发言，每人最多 3 条，每次占麦最多 45 秒。散会后最多等 22 秒收参会笔记。要覆盖同一会话的上一场，先导出，再在侧栏确认覆盖。

</details>

## 隐私与模型调用

- 安装、打开面板、查看状态或导出不会自行发起模型请求。开会后使用 DSH 已配置的模型，费用由供应商计收。
- 参会子 Agent 只有会议专用工具，无浏览器、文件、终端、对外通信或继续委派权限。会后综合不使用工具。
- 议题与讨论内容会按需发送给已配置的模型供应商。插件不管理 API Key，不另设云服务；原生会话和日志如何保存由 DSH 设置决定。

## 验证范围

| 检查 | 结果 |
| --- | --- |
| 公开 v0.2.0 安装包和插件管理器 | 在干净的 Linux DSH 0.3.0-rc.4 配置中通过 CLI 安装公开包；官方「添加插件」后端也成功应用了固定版本的压缩包。 |
| DSH 原生宿主 | 在 Linux／Chromium 用本地模型夹具跑通实际右侧栏和 3 位真实子 Agent，另做了 4 位原生子 Agent 的宿主验证。浏览器测试记录：讨论期间主 Agent 的会议调用为 0 次，关闭后有 1 次无工具综合。 |
| 单元测试 | 13 项通过。 |
| 未验证 | Windows 和 macOS 的桌面壳、其他 DSH 版本、生产模型接口行为与输出质量。 |

<details>
<summary>从源码构建与测试</summary>

```sh
npm run build
npm test
npm pack
```

单元测试使用测试替身；Linux 集成验证使用真实 DSH 宿主和确定性的本地模型回复，不涉及生产模型。参见 DSH 官方 [插件打包文档](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.4/docs/user/develop/basic/publish.md) 和 [右侧栏接口](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.4/docs/subsystems/sidebar-right.md)。

</details>

许可证：MIT（见 [package.json](package.json)）。
