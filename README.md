<div align="center">

# DSH Agent Meeting

**One question, independent proposals, a review from a peer, and a brief you can act on.**

[English](README.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

v0.4.0 · DeepSeek Harness Desktop 0.3.0-rc.4 · MIT

</div>

<p align="center"><img src="docs/media/v04-start.png" width="46%" alt="Choose a meeting format"><img src="docs/media/v04-done.png" width="46%" alt="Recommendation and actions with sources"></p>

## Install and start

This community plugin runs inside the native DSH right sidebar. Its panel and reports are in Simplified Chinese. No additional server or API key is required.

1. In **Plugins → Add plugin**, paste the pinned archive below, install and enable it. When upgrading, export important meetings first. If the manager still shows the previous version, remove that version and add this archive. Fully quit and reopen DSH to refresh the loaded modules.
2. In a main session enter `/meeting-panel`. Select a format, enter the topic, and click **开始会议**. Opening the panel alone makes no model requests.
3. Start with three seats and five minutes. Include the audience, options, constraints, and evidence in the topic. Private main-chat history is excluded.

```text
https://raw.githubusercontent.com/cndoin/dsh-agent-meeting/v0.4.0/dist/dsh-agent-meeting-0.4.0.tgz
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
2. Each reviewer gets a specific peer post with identifying metadata removed. Peers see completed rounds only. A normal full round gives every proposal one reviewer. Text can still reveal identity.
3. Critiques return to the original author for revision, a first step and a measurable check. The meeting closes early when finished. A missed deadline retires that seat. Participants can pass. The timer bounds discussion, not synthesis.
4. One tool-free request uses the main session’s selected model with an isolated evidence packet. The report checks references, speaker coverage, actions and remaining unknowns. If busy or invalid, real submissions remain readable and exportable. A citation identifies a source, not factual truth.

<p align="center"><img src="docs/media/v04-live.png" width="46%" alt="Parallel reviews"><img src="docs/media/v04-threads.png" width="46%" alt="Trace the proposal, review and revision"></p>

## Read, moderate and hand off

- **发言** searches contributions. **圆桌** links actual replies to sources. **想法** traces revisions. **成果** opens automatically at close. Select a source number to inspect the quote. **复制执行任务** copies suggested work, acceptance criteria and sources for the main chat. It does not run tasks.
- `/meeting result` reads the brief; `/meeting transcript 2` reads four records per page. In an empty conversation DSH may hide command results until the first normal message. The panel works immediately.
- `/meeting status`, `/meeting prompt <constraint>`, `/meeting timer 180 20`, `/meeting finish`, `/meeting abort` and `/meeting retry-synthesis` control the meeting. Abort skips synthesis. Free roundtables also support `/meeting skip` and `/meeting continue`.
- Markdown includes the brief and source records. TXT retains the source record without the synthesis. Private observer comments stay out of both. Export before replacing a meeting or restarting the host.

## Boundaries and verification

Meetings use your DSH providers and can incur costs. Separate subagent sessions may use the same model. Participants have six meeting tools and no file, command, browsing or delegation access. The plugin does not verify external facts. See [Windows host verification](VERIFICATION.md) and [17 project references and design choices](docs/design.md). The screenshots use a scripted local model in an isolated DSH web profile.

Build and test with Node.js 22 or later using `npm run build`, `npm test` and `npm pack`. Edit `src/panel-body.js`, `src/panel.css` and `src/wire.js` instead of the generated `client.js`.
