<div align="center">

# DSH Agent Meeting

**One question, independent proposals, a review from a peer, and a brief you can act on.**

[English](README.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

v0.6.0 · DeepSeek Harness Desktop 0.3.0-rc.5 · MIT

</div>

<p align="center"><img src="docs/media/v05-start.png" width="46%" alt="Choose a meeting format"><img src="docs/media/v05-done.png" width="46%" alt="Recommendation and actions with sources"></p>

## Install and start

This community plugin runs inside the native DSH right sidebar. Its panel and reports are in Simplified Chinese. No additional server or API key is required.

1. In **Plugins → Add plugin**, paste the pinned archive below, install and enable it. When upgrading, export important meetings first. If the manager still shows the previous version, remove that version and add this archive. Fully quit and reopen DSH to refresh the loaded modules.
2. Use the main conversation as the primary workflow. `/meeting brainstorm <topic>`, `/meeting decide <topic>` and `/meeting review <topic>` start directly. The sidebar is a live monitor with optional controls.
3. Start with three seats and five minutes. Include the audience, options, constraints, and evidence in the topic. Private main-chat history is excluded.

```text
https://raw.githubusercontent.com/cndoin/dsh-agent-meeting/v0.6.0/dist/dsh-agent-meeting-0.6.0.tgz
```

For the bundled CLI with DSH closed, run `dsh plugin --profile desktop add <archive-url>` followed by `dsh plugin --profile desktop list`. To uninstall, run `dsh plugin --profile desktop remove dsh-agent-meeting`.

## Choose a format

| Format | One-line command | Output to look for |
| --- | --- | --- |
| 方案决策 · Decision | `/meeting decide Which feature should ship first with one engineer?` | Preferred option, trade-offs, when to switch |
| 头脑风暴 · Brainstorm | `/meeting brainstorm How could a quiet focus app help on a commute?` | Distinct ideas and a low-cost experiment |
| 方案评审 · Review | `/meeting review Audit this migration plan for rollback risks…` | Failure cases, fixes and acceptance checks |
| 自由圆桌 · Roundtable | `/meeting start 3 300 30 What should we test first?` | Moderated queue, optional continued rounds and separate participant notes |

Quick commands use 3 seats and 300 seconds. The panel supports 2–10 native subagents within actual DSH capacity, 30–3600 seconds and a warning shorter than the duration. Roundtable arguments are seats, seconds, warning seconds, topic. Use the panel to confirm replacement of a previous meeting.

### How it reaches an outcome

1. Each seat proposes independently. A host prompt or a fast peer cannot influence a pending opening.
2. Staggered turns rotate among available seats. Each turn has a frozen selection of public posts. Peers build on ideas, test assumptions and combine alternatives. Author metadata stays hidden but wording can reveal identity.
3. Passing or submitting early keeps the clock running. Slow seats can rejoin. For a balanced 300-second brainstorm, revisions begin at 246 seconds. The discussion closes at the deadline unless the host intervenes, startup fails or everyone leaves. Synthesis takes additional time.
4. One tool-free request uses the selected synthesis model with an isolated evidence packet. The report checks references, speaker coverage, actions and remaining unknowns. If busy or invalid, real submissions remain readable and exportable. A citation identifies a source, not factual truth.

<p align="center"><img src="docs/media/v05-live.png" width="46%" alt="Parallel reviews"><img src="docs/media/v05-threads.png" width="46%" alt="Trace the proposal, review and revision"></p>

## Read, moderate and hand off

- **发言** searches contributions. **圆桌** links actual replies to sources. **想法** traces revisions. **成果** opens automatically at close. Select a source number to inspect the quote. **复制执行任务** copies suggested work, acceptance criteria and sources for the main chat. It does not run tasks.
- `/meeting result` reads the brief; `/meeting transcript 2` reads four records per page. In an empty conversation DSH may hide command results until the first normal message. The panel works immediately.
- `/meeting status`, `/meeting prompt <constraint>`, `/meeting timer 180 20`, `/meeting finish`, `/meeting abort` and `/meeting retry-synthesis` control the meeting. Abort skips synthesis. Free roundtables also support `/meeting skip` and `/meeting continue`.
- Markdown includes the brief and source records. TXT retains the source record without the synthesis. Private observer comments stay out of both. Export before replacing a meeting or restarting the host.

## Boundaries and verification

Choose models for individual seats and synthesis in **组队选模型**. Defaults follow the main session at launch. Balanced, fast and economical rotations target 12, 6 and 24 seconds respectively. Short meetings compress the spacing. Long meetings and faster pacing can consume significantly more tokens. The panel sums DSH usage receipts, flags missing reports and counts cache separately.

Optional DSH search sends public keywords to your configured search provider and may incur additional charges. It adds a seventh tool to retrieve snippets and trace sources. File, command and delegation tools remain unavailable. The plugin does not verify external facts. See [Windows host verification](VERIFICATION.md) and [17 project references and design choices](docs/design.md). The screenshots use a scripted local model in an isolated DSH web profile.

Build and test with Node.js 22 or later using `npm run build`, `npm test` and `npm pack`. Edit `src/panel-body.js`, `src/panel.css` and `src/wire.js` instead of the generated `client.js`.
