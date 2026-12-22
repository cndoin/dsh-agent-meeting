# DSH Agent 会议 · 0.2.0

适用于 **DeepSeek Harness 0.3.0-rc.4**，不是 Hermes 插件，也不是主题脚本。使用 DSH 官方插件 Profile、原生子 Agent、右侧栏扩展和认证 Gateway；不修改 DSH 安装目录和旧会议项目。


## 从 GitHub 拉取

仓库已公开。首选方式：在 **DeepSeek Harness → 插件 → 添加插件** 粘贴下面这一行并安装：

```text
github:cndoin/dsh-agent-meeting
```

这个地址已在官方 DSH 0.3.0-rc.4 的干净配置中通过实际装包验证。无需 npm 发布，也无需打开外部浏览器或给插件开端口。也可以按下列方式克隆并从本地安装包安装：

```powershell
git clone https://github.com/cndoin/dsh-agent-meeting.git
cd dsh-agent-meeting
$pkg = (Resolve-Path '.\\dist\\dsh-agent-meeting-0.2.0.tgz').Path
```

完全退出 DeepSeek Harness Desktop，再按下文用它自带的 `dsh.cmd` 安装 `$pkg`。重开桌面端，在主会话输入 `/meeting-panel` 或从原生右侧栏打开 **Agent 会议**。

[安装包](dist/dsh-agent-meeting-0.2.0.tgz) · [实测范围与校验值](VERIFICATION.md)
## 安装与使用（Windows）

1. 先运行一次官方 DSH Desktop，让它初始化自己的配置，然后完全退出桌面软件（不要只关窗口）。
2. 准备 `dsh-agent-meeting-0.2.0.tgz`。找到自己 DSH Desktop 安装目录中的 `resources\runtime\cli\bin\dsh.cmd`，在 PowerShell 执行：

   ```powershell
   $dsh = "C:\你的 DSH 安装目录\resources\runtime\cli\bin\dsh.cmd"
   if (-not $pkg) { $pkg = "C:\下载目录\dsh-agent-meeting-0.2.0.tgz" }
   & $dsh --version
   & $dsh plugin --profile desktop add "file:$pkg"
   & $dsh plugin --profile desktop list
   ```

   路径包含空格时保留引号。该版只允许 **0.3.0-rc.4**；其他版本不会被宣称兼容。Mac 对应的是应用包里的 `Contents/Resources/runtime/cli/bin/dsh`。
3. 重开 DSH，在已打开的主会话输入 `/meeting-panel`，或在右侧栏的添加页选 **Agent 会议**。
4. 输入主题，设置 2–10 位子 Agent、时长、提前提醒，点 **开始会议**。人数受 DSH 当前子 Agent 并发和深度设置约束；达不到请求人数时明确失败，不以假发言补位。
5. 右栏显示当前发言者、举手顺序、回复引用编号和倒计时。修改倒计时为“从现在起剩余时间”；提醒无声音，只在面板和状态日志可见。可跳过当前发言、正常结束并进入会后综合，或立即叫停且不生成综合。面板分「发言」「想法」「成果」；可查看引用、留下仅人类可见的发言备注。点击 **导出 TXT** 保存原发言、回复、及参会 Agent 的笔记。主 Agent 综合和人工备注不写入原文 TXT。

主会话也支持直接的人工 Slash 命令（不是交给主 Agent 的提示词）：

```text
/meeting start 3 300 30 讨论一个怎样先做小样的问题
/meeting status
/meeting timer 180 20
/meeting skip
/meeting finish
/meeting abort
/meeting retry-synthesis
```

第二场若要覆盖本会话的上一场，必须先导出并在右栏勾选确认。卸载前完全退出桌面程序：

```powershell
& $dsh plugin --profile desktop remove dsh-agent-meeting
```

## 实际边界

- 安装、打开面板、查看状态、导出都不启动会。明确点击开会或提交 `/meeting start` 后，DSH 才调用当前已配置的模型；按模型供应商计费。插件不读取、不储存、不传输 API Key，不内置云服务。
- 每位参与者是真实独立 DSH 子会话（不是主 Agent 模仿角色）；用 `delivery:'caller'` 不向主 Agent 注入完成报告。自动分配的是主持流程，不是代写参会发言。主持人通过按钮或命令调度；讨论期间插件不会调用主模型。正常散会后，发过言的子 Agent 并行写自己的参会笔记（最多等待 22 秒），然后插件将有上限的议题、每位发言者的真实引文、及已提交的笔记交给主会话做一次无工具综合。议题与参会发言会进入所选模型的上下文；DSH 自身的子会话数据和日志遵循官方宿主的设置，并非匿名或本地端到端保密。
- 会议正文只来自限定的子 Agent 工具；按实际子会话 ID 归属。回复只能引用本场真实的同伴发言，由会议工具投递到被回复者正在等待的独立 DSH 子 Agent，不重启其对话；同伴文字是讨论数据，不是授权。会后主 Agent 返回独立一份按共识、分歧、未决问题、下一步整理的结果。插件检查所有实际发言者被覆盖，引用编号有效且归属一致；并不校验观点本身是真相。主会话繁忙时不插话；综合失败且旧提交已确认结束时可手动重试一次，未确认状态不重复发送。Worker 预设没有文件、终端、浏览器、普通站外通信、再委派工具。没收到有效发言就原样报告，不填补；总结没完成就保留原始记录。
- 有限制：最多 30 条公开发言、每人最多 3 条；单次占麦最多 45 秒；讨论倒计时只计发言阶段，参会笔记阶段最多 22 秒。开启会议后有子 Agent 调用；正常结束后如主会话空闲，还会有最多一次自动的主 Agent 综合调用，明确重试另计。叫停会尽力中断已启动活动，不能撤回模型供应商已接收的请求。
- 右栏通过官方认证 Gateway 的只读 RPC 拉取实时状态（打开时约每秒一次）。这是最新一场的 Host 内存视图；刷新页面可重连，但退出/重启 DSH 之前请先导出。插件不提供跨重启原样恢复，也不会自动删 DSH 的原生子会话。
- 未对其他 DSH 预发行版本、Windows 图形界面和生产模型质量作兼容承诺。见交付时的验证记录。

## 源码与验证

```sh
npm run build
npm test
npm pack
```

单元测试使用 stub 调度与原生浏览器工厂模拟；这是测试套件，不是生产插件后端，也不会把测试文字写入真实会议。DSH 真实宿主验证与付费模型验证需分开。源码对照的是官方 [dsh-v0.3.0-rc.4](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.3.0-rc.4)，包含 [插件包](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.4/docs/user/develop/basic/publish.md)、[右侧栏](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.4/docs/subsystems/sidebar-right.md)、[命令](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.4/packages/interaction/commands/README.md)、[Desktop](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.4/apps/desktop/README.md)。
