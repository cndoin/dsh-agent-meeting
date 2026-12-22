# 17 个开源项目的取舍

本次对照面向 DSH 桌面侧栏，重点是减少空转，保留分歧，把建议转成可复核的任务。下表链接到实际查阅的源码、项目说明或文档。实现沿用本仓库的原生协议，未引入这些框架的运行时依赖。

| 项目与参考位置 | 观察到的做法 | 插件里的选择 |
| --- | --- | --- |
| [LLM Council](https://github.com/karpathy/llm-council/blob/master/backend/council.py) | 独立作答、隐藏作者互评，最后由一位综合者回答。另看了 [分栏组件](https://github.com/karpathy/llm-council/blob/master/frontend/src/components/Stage2.jsx)。 | 保留原始答案与评审的不同视图。每席负责一条具体反例，避免让同一底模重复给自己打分。 |
| [AutoGen](https://github.com/microsoft/autogen/blob/main/python/packages/autogen-agentchat/src/autogen_agentchat/teams/_group_chat/_magentic_one/_magentic_one_orchestrator.py) | Magentic-One 记录进展与停滞，[终止条件](https://microsoft.github.io/autogen/stable/user-guide/agentchat-user-guide/tutorial/termination.html)可组合。 | 以总时长和轮转节奏控制。让过后换题继续，无人在线才停止。 |
| [LangGraph](https://docs.langchain.com/oss/python/langgraph/workflows-agents) | 并行分支与评估、修订循环。 | 按阶段冻结输入，修订针对实际批评，到时按发言证据汇总。 |
| [Google ADK](https://github.com/google/adk-docs/blob/main/docs/agents/workflow-agents/parallel-agents.md) | 并行分支各自拥有会话事件，共享状态要明确归属。 | 子会话只接收本席材料，匿名阶段的可读集合排除同轮新发言。 |
| [CrewAI](https://github.com/crewAIInc/crewAI/blob/main/lib/crewai/src/crewai/task.py) | 任务模型声明 expected_output 和 guardrail。 | 修订必须包含第一步与验收条件。综合需有建议、行动、待验证项以及每位发言者的出处。 |
| [MetaGPT](https://github.com/FoundationAgents/MetaGPT/blob/main/README.md) | 从不同职业职责组织标准协作过程。 | 按决策、创意、评审切换角色和交付要求，保留自由圆桌。 |
| [CAMEL](https://github.com/camel-ai/camel/blob/master/camel/societies/workforce/workforce.py) | Workforce 中有任务分解和失败处理。 | 每人只承担一个互评目标。区分启动失败、阶段超时、空轮和模型综合失败。 |
| [OpenAI Agents SDK](https://github.com/openai/openai-agents-python/blob/main/docs/guardrails.md) | 工具调用与最后输出分开检查。 | 工具层校验阶段和目标，汇总层再次核对来源和归属。检查不到语义真伪。 |
| [Agno](https://github.com/agno-agi/agno/blob/main/libs/agno/agno/team/team.py) | 团队可选择集体分派或有选择地委派。 | 首轮并行分发，次轮按真实提案轮换匹配。完整出席时每条提案恰有一位互评人。 |
| [Microsoft Agent Framework](https://github.com/microsoft/agent-framework/blob/main/README.md) | 工作流支持并行、顺序、交接与群组协作。 | 讨论阶段并行，阶段之间顺序推进。只做一次独立综合，不加额外路由模型。 |
| [Swarm](https://github.com/openai/swarm/blob/main/README.md) | 用显式交接切换职责。 | 把下一阶段、指定编号和允许执行的动作一起交回当前工具，避免重启子会话。 |
| [DeerFlow](https://github.com/bytedance/deer-flow/blob/main/README.md) | 子任务隔离与协调。 | 不共享主聊天和私有历史。成果以可复制任务交给主会话，会议席位没有执行工具。 |
| [LobeHub](https://github.com/lobehub/lobehub/blob/canary/packages/builtin-tool-group-agent-builder/src/systemRole.ts) | 群组描述包含成员、职责、主持配置。 | 主持人界面展示角色和完成状态，互评资料去掉同伴标识。 |
| [Open WebUI](https://github.com/open-webui/docs/blob/main/docs/features/chat-conversations/chat-features/multi-model-chats.mdx) | 独立回答支持对照与合并。 | 先读简报，按编号跳回原始提交。想法页把同一条提案的修订和质疑放在一起。 |
| [Dify](https://github.com/langgenius/dify-docs/blob/main/en/cloud/use-dify/monitor/logs.mdx) | 可检查、导出运行记录。 | 按角色、内容和阶段定位；区分发言、主持提示和私有评论。 |
| [Flowise](https://github.com/FlowiseAI/FlowiseDocs/blob/main/en/using-flowise/agentflowv2.md) | 流程可显式接受人工输入。 | 主持补充在阶段边界可见。保留叫停和提前整理，避免每轮都等待人类审批。 |
| [Sim](https://github.com/simstudioai/sim/blob/main/packages/sim-cli/README.md) | CLI 将运行和检查记录分开。 | 主聊天可用独立命令读取成果和逐页记录，读取不触发模型。 |

## 怎样验证是否值得

- [阶段调度](../src/guided.js)用发言编号明确建立关系。先提交的人读不到同时进行的评审。按时轮换，发言数与模型调用数分开记录。用户可补充议题。
- [成果校验](../src/report.js)优先输出选项、取舍、反例与验证方式。引用存在只证明有人说过；模型仍可能曲解原句。对需要外部事实的议题，应给出资料并实际验证。
- [界面](../src/panel-body.js)以真实编号串起提案、质疑、修订。每一条均可回跳。没有合格总结时只显示各席最近提交，不编造投票或决定。
- [回归测试](../test/guided.test.mjs)覆盖 2、3、10 席，冻结同轮资料、匹配、超时、空轮、引用和导出。另见[实际宿主验收](../VERIFICATION.md)。

## 0.5 的会议节奏

- 参考 [IDEO 的头脑风暴规则](https://www.designkit.org/methods/28.html)，先鼓励陌生联想与叠加，再评价。参考 [1-2-4-All](https://www.liberatingstructures.com/1-1-2-4-all/)，先独立，再在小范围内互相加工，最后全体综合。这里用定向回应实现，没有另建小组会话。
- 参考 [AutoGen 的发言人选择](https://microsoft.github.io/autogen/stable/user-guide/agentchat-user-guide/selector-group-chat.html)，以候选席位和最近参与时间调度。结合 [Open Deep Research 的检索提示](https://github.com/langchain-ai/open_deep_research/blob/main/src/open_deep_research/prompts.py)，将检索限制在事实缺口，记录网页摘要与来源。
- 42%、28%、18% 是针对不同模式设定的发散时间比例，属于可测试的产品设定。默认节奏下 300 秒约 25 轮，末段反复压力测试和修订。每轮发言机会不等于有效创意数。

## 评估真实模型的建议方法

固定模型、推理档位和总时长，选择决策、创意、评审三组各十道题，随机打乱自由圆桌和引导模式输出。请不知道模式的评审逐项判断是否明确回答问题、是否指出关键反例、是否保留真实异议、能否按步骤执行、验收标准能否实际检查。分别记录每题耗时、费用、空结果率和错误引用率。此处是待执行的实验设计，当前版本未对生产模型做盲评。
