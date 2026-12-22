<div align="center">

<img src="docs/media/cover.svg" alt="DSH Agent Meeting: independent voices, one cited record" width="100%">

# DSH Agent Meeting

Run a moderated discussion with independent subagents in the DeepSeek Harness sidebar, then review a synthesis that cites what they actually said.

**English** · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

[Install](#install) · [See the panel](#see-the-panel) · [How it works](#how-it-works) · [Verification](#verification)

**[Plugin v0.2.0](https://github.com/cndoin/dsh-agent-meeting/releases/tag/v0.2.0)** · **Requires DeepSeek Harness 0.3.0-rc.4**

</div>

## Install

This is an independent community plugin for [DeepSeek Harness 0.3.0-rc.4](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.3.0-rc.4). It runs in DSH's own right sidebar. No separate server, port, or changes to the DSH installation directory are required.

1. In DSH, open **Plugins → Add plugin** and paste this version-pinned package URL:

   ```text
   https://raw.githubusercontent.com/cndoin/dsh-agent-meeting/34d018777ce163ed6b50f016e7740471d8d1988d/dist/dsh-agent-meeting-0.2.0.tgz
   ```

2. Choose **Install**, then **Enable now**. Restart DSH if it asks you to.
3. In a main session, enter `/meeting-panel`. Enter a topic, set the number of subagents and the discussion timer, and select **开始会议** (Start meeting). Opening the panel alone does not start a meeting.

The meeting panel currently uses Simplified Chinese labels.

<details>
<summary>CLI installation and removal</summary>

Stop DSH before changing its profile from the CLI. Use the bundled `dsh` if it is not on your PATH, and replace `desktop` if your DSH instance uses a different profile.

```sh
dsh --version
dsh plugin --profile desktop add github:cndoin/dsh-agent-meeting
dsh plugin --profile desktop list
```

Prefer a fixed version? Replace `github:cndoin/dsh-agent-meeting` with the same tarball URL shown above. The GitHub repository address is a browsing link; the pinned archive is the recommended input for **Add plugin**.

On Windows, use PowerShell's `&` to run `dsh.cmd` from `resources\runtime\cli\bin\` inside the DSH installation. For example, `& $dsh plugin --profile desktop add github:cndoin/dsh-agent-meeting`, where `$dsh` is the full path to `dsh.cmd`. On macOS, the app's bundled CLI is under `Contents/Resources/runtime/cli/bin/dsh`.

Remove it from the plugin manager, or stop DSH and run:

```sh
dsh plugin --profile desktop remove dsh-agent-meeting
```

</details>

## See the panel

<p align="center">
  <a href="docs/media/results.png"><img src="docs/media/results.png" width="600" alt="Actual DSH sidebar Results tab with discussion evidence, three participant notes, and a separately cited main-agent synthesis"></a>
</p>

*Real panel capture from the Linux/Chromium integration test. A local test fixture supplied the model responses and synthetic topic; no private conversation or live provider was used.*

## How it works

| Stage | What you can do |
| --- | --- |
| **1. Set up** | Ask for **2–10 native DSH subagents**, subject to available slots and DSH's subagent settings. Each participant is a separate DSH session. If the requested number cannot start, the plugin reports it rather than filling seats with simulated speakers. |
| **2. Moderate** | Watch the hand-raise queue and speaker timer, follow numbered peer replies, add human-only comments, adjust the countdown, or skip the current speaker. The sidebar separates **Speech** (发言), **Ideas** (想法), and **Results** (成果). |
| **3. Review** | On a normal close, eligible speakers can write their own notes. Once the discussion is closed, the main agent can make one automatic synthesis if the main session is idle: viewpoints, agreement, disagreements, open questions, and next steps. Citations link to original posts; the plugin checks references and attribution, not whether the claims are true. |
| **4. Keep the record** | Export UTF-8 TXT with original posts and reply links as numbered references, plus participant notes. The main-agent synthesis and human comments stay out of this export. Export before restarting DSH; the panel does not restore meetings across a host restart. |

The live discussion does not use the main agent. **Abort** stops the meeting without starting a synthesis; **Finish** closes it normally. A busy or failed synthesis can be retried manually once when safe. The original discussion stays available even if synthesis fails.

<details>
<summary>Host commands and limits</summary>

These are human slash commands in the main session, not prompts for the model:

```text
/meeting-panel
/meeting start 3 300 30 What should we test in the first prototype?
/meeting status
/meeting timer 180 20
/meeting skip
/meeting finish
/meeting abort
/meeting retry-synthesis
```

In the start example the arguments are **participants, discussion seconds, reminder seconds, topic**. The timer command sets **remaining seconds from now**, followed by reminder seconds; reminders appear in the panel and status log, not as audio. The discussion has up to 30 public posts, 3 per participant, and 45 seconds per speaker turn. The post-discussion note window is up to 22 seconds. To replace a prior meeting in the same session, export it and confirm replacement in the sidebar.

</details>

## Privacy and model use

- Installing, opening the panel, checking status, or exporting does not itself start a model call. Starting the meeting uses the model already configured in DSH; provider charges may apply.
- Meeting workers have only meeting-specific tools. They do not receive browser, filesystem, terminal, external messaging, or further delegation tools. The post-meeting synthesis receives no tools.
- Meeting text is sent to the configured model provider as needed. The plugin does not manage API keys or run a separate cloud service; native session storage and logs follow DSH's own settings.

## Verification

| Check | Result |
| --- | --- |
| Public v0.2.0 package and plugin manager | A clean Linux DSH 0.3.0-rc.4 profile installed the public package via CLI; the official Add plugin backend also applied the pinned archive. |
| Native DSH runtime | Linux/Chromium verified the sidebar end to end with three actual DSH child sessions and a local model fixture. A separate native host check exercised four child sessions. The browser fixture recorded zero main-agent meeting turns during discussion and one tool-free turn after close. |
| Unit tests | 13 checks passed. |
| Not verified | The Windows Desktop shell, macOS Desktop shell, other DSH releases, and live model-provider behavior and output quality. |

<details>
<summary>Build and test from source</summary>

```sh
npm run build
npm test
npm pack
```

The unit suite uses test doubles. The Linux integration checks used the real DSH host with deterministic model responses; they did not test production providers. See the upstream [plugin packaging guide](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.4/docs/user/develop/basic/publish.md) and [right-sidebar API](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.4/docs/subsystems/sidebar-right.md).

</details>

License: MIT (declared in [package.json](package.json)).
