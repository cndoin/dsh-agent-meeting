<div align="center">

<img src="docs/media/cover.svg" alt="DSH Agent Meeting: independent voices, one cited record" width="100%">

# DSH Agent Meeting

Moderate independent DSH subagents in the native sidebar. Follow who replied to whom, steer the discussion, and read the original posts without asking the model to repeat them.

**English** · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

[Install](#install) · [See the panel](#see-the-panel) · [Roundtable and transcript](#roundtable-and-original-text) · [How it works](#how-it-works) · [Verification](#verification)

**Plugin v0.3.0** · **Requires DeepSeek Harness 0.3.0-rc.4**

</div>

## Install

**Upgrading from v0.2.0:** Export any TXT records you want to keep. If the old build is still installed, remove it before adding the new archive. If the package list already shows 0.3.0 after adding it, fully quit and reopen DSH to refresh the loaded module; do not force-enable incompatible unrelated plugins.


This is an independent community plugin for [DeepSeek Harness 0.3.0-rc.4](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.3.0-rc.4). It runs in DSH's own right sidebar. No extra browser tab, server, port, or change to the DSH installation directory is required.

1. In DSH, open **Plugins → Add plugin** and paste this version-pinned package URL:

   ```text
   https://raw.githubusercontent.com/cndoin/dsh-agent-meeting/35b348934f91404b78cac5e0a99a2e245646c0ac/dist/dsh-agent-meeting-0.3.0.tgz
   ```

2. Choose **Install**, then **Enable now**. Restart DSH if it asks you to.
3. In a main session, enter `/meeting-panel`. Enter a topic, set the number of subagents and the discussion timer, and select **开始会议** (Start meeting). Opening the panel alone does not start a meeting.

The meeting panel currently uses Simplified Chinese labels.

**Upgrading from an earlier version?** Export any meeting you want to keep, then remove the previous plugin in the same profile and install the pinned package above.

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
  <a href="docs/media/roundtable.png"><img src="docs/media/roundtable.png" width="600" alt="Actual DSH Roundtable tab with three seats, dashed spokes to standalone posts, a real directed reply, and a separate host prompt"></a>
</p>

*Actual v0.3.0 Roundtable in the Linux Chromium test. The three participants and host prompt use synthetic fixture data.*

<details>
<summary>See the original reply pair</summary>

<p align="center">
  <a href="docs/media/reply-evidence.png"><img src="docs/media/reply-evidence.png" width="560" alt="Roundtable evidence panel with the unmodified original post and reply displayed separately"></a>
</p>

*Selecting a reply shows the original post and reply separately. These are synthetic fixture records.*

</details>

<details>
<summary>Earlier interface: v0.2.0 Results tab</summary>

<p align="center">
  <a href="docs/media/results.png"><img src="docs/media/results.png" width="600" alt="v0.2.0 DSH sidebar Results tab with discussion evidence, three participant notes, and a separately cited main-agent synthesis"></a>
</p>

*Historical image from the v0.2.0 Linux/Chromium test, using synthetic text. The v0.3.0 Roundtable tab and host controls are not shown here.*

</details>

## Roundtable and original text

1. Open **圆桌** (Roundtable). Select a seat to read that participant’s posts. The central **讨论池** (Discussion pool) holds standalone posts. Dashed spokes lead to the pool; a solid arrow points from a participant who explicitly cited a real post to its author. An invitation to respond does not create an arrow. Select the arrow or its entry in **真实回复关系** (Actual reply links) to see both originals.
2. Leave **连续讨论** (Continuous discussion) enabled to let waiting participants take bounded follow-up turns even after four standalone openings with no peer replies. The scheduler can point to an existing peer post, including an older post outside the recent window. The invited participant can read that original verbatim and may reply or pass. It pauses when a full round produces no new post or there is no suitable evidence and stops at the configured limits or deadline. It does not relaunch participants who left. Clear the checkbox to disable automatic follow-ups.
3. To steer a meeting while it is running, the authenticated DSH owner can use **发送主持提示** (Send host prompt) in the Roundtable tab or type `/meeting prompt <text>`. It is queued for online participants as `HOST H#…`, separate from agent speech; participants still in independent opening cannot read it yet. The panel reports queued and claimed counts, not whether anyone replied. **继续讨论** (Continue) sends a short preset cue. Neither action replaces the speaker, resets the clock, or grants any new tool permissions.
4. In the main chat, use `/meeting transcript` for the first page of original posts and host prompts, or `/meeting transcript 2` for the second. The command shows original text in order, four entries per page, as a command result; it does not start a model turn.

## How it works

| Stage | What you can do |
| --- | --- |
| **1. Set up** | Request **2–10 native DSH subagents**, subject to available slots and DSH's settings. Each participant starts in an independent native DSH child session and opens from the shared agenda and its assigned role. If the requested number cannot start, the plugin reports it rather than simulating missing participants. |
| **2. Moderate** | Follow the speaker timer and queue, adjust the countdown, skip a speaker, or submit a host prompt. The sidebar separates **Speech** (发言), **Roundtable** (圆桌), **Ideas** (想法), and **Results** (成果). Human-only comments in the Speech tab are separate from host prompts sent to agents. |
| **3. Review** | On normal close, eligible speakers can write separate notes. If the main session is idle, the main agent can make one automatic synthesis with no tools. If its context only fits selected excerpts, the Results tab flags what was included, excerpted, or omitted. Citations can be checked against original posts; they do not verify whether the claims are true. |
| **4. Keep the record** | Read original posts and host prompts in main chat, or export UTF-8 TXT with original posts, reply references, host prompts as a separate section, and participant notes. The main-agent synthesis and human-only comments are not exported. Export before restarting DSH; the meeting view does not survive a host restart. |

The live discussion does not use the main agent. **Abort** stops the meeting without starting a synthesis; **Finish** closes it normally. A busy or failed synthesis can be retried manually once when safe. The original discussion stays available even if synthesis fails.

<details>
<summary>Host commands and limits</summary>

These are human slash commands in the main session, not prompts for the model:

```text
/meeting-panel
/meeting start 3 300 30 What should we test in the first prototype?
/meeting status
/meeting prompt What would make this prototype fail?
/meeting continue
/meeting transcript
/meeting transcript 2
/meeting timer 180 20
/meeting skip
/meeting finish
/meeting abort
/meeting retry-synthesis
```

In the start example the arguments are **participants, discussion seconds, reminder seconds, topic**. The timer command sets **remaining seconds from now**, then reminder seconds; notifications are shown in the panel and status log, not played as audio. The **轮次与停止条件** section shows continuous-mode budgets and why rotation pauses. Host prompts are limited to 8 per meeting with up to 800 characters each; **Continue** uses the same allowance. To replace a prior meeting in the same session, export it and confirm replacement in the sidebar.

</details>

## Privacy and model use

- `/meeting transcript`, like opening the panel or exporting, does not itself start a model call. Starting a meeting uses the model already configured in DSH; provider charges may apply. Continuous follow-ups and host cues may lead to additional participant turns.
- The plugin does not copy the main chat, another participant’s private history, or hidden reasoning into a child session. Until a participant submits or explicitly passes its independent opening, the plugin withholds other participants’ posts and queued host prompts. After that, the shared discussion evidence consists of this room’s submitted posts and referenced originals, plus authenticated host prompts. Separate sessions can use the same underlying model.
- Meeting workers have only meeting-specific tools. They do not receive browser, filesystem, terminal, external messaging, or further delegation tools. The post-meeting synthesis receives no tools.
- Meeting text is sent to the configured model provider as needed. The plugin does not manage API keys or run a separate cloud service; native session storage and logs follow DSH's own settings.

## Verification

The [source suite](test/) passed **22 checks** on Linux, including independent openings, explicit reply links, older reply-target text, host cue isolation, verbatim transcript paging, and the synthesis evidence boundary. These unit tests use test doubles.

A separate Linux/Chromium run used the official DSH 0.3.0-rc.4 host with three real child sessions and a local model fixture. It verified Roundtable reply-to-original navigation, verbatim `/meeting transcript` output in main chat, host cues, TXT export, and one tool-free main-agent synthesis after close.

A separate four-child native-host fixture produced four unlinked openings and four linked follow-ups by distinct participants under a 30-second test agenda. Main-chat, peer-private, and prior-meeting test markers stayed out of the opening context.

Windows and macOS Desktop shells, other DSH releases, and live model-provider behavior and output quality are not claimed as verified.

<details>
<summary>Build and test from source</summary>

```sh
npm run build
npm test
npm pack
```

For the DSH integration interfaces, see the upstream [plugin packaging guide](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.4/docs/user/develop/basic/publish.md) and [right-sidebar API](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.4/docs/subsystems/sidebar-right.md).

</details>

License: MIT (declared in [package.json](package.json)).
