import { TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol';
import { mainTurn, synthesisBudget } from './main-turn.js';
import { MeetingEngine } from './engine.js';
import { id, service, preset, parseControl, parseTranscriptPage, remoteDescriptors, toolNames } from './wire.js';
export const name = id;
export const inject = ['agents', 'subagents', 'agentPresets', 'commands', 'typert', 'tools'];
class MeetingRoomService extends TypertRemoteService {
  constructor(ctx, engine) {
    super(ctx, service);
    this.engine = engine;
  }
  assertOwner() {
    if (this.ctx.invocation?.peer.principal.kind !== 'owner') throw new Error('仅 DSH 本机所有者可访问会议');
  }
  assertRoot(agent) {
    if (this.ctx.agents.get(agent.id) !== agent || this.ctx.subagents.rootOf(agent) !== agent) {
      throw new Error('只可在主会话主持，请切回主会话');
    }
  }
  snapshot(agent) { this.assertOwner(); this.assertRoot(agent); return this.engine.snapshot(agent.id); }
  control(agent, request) { this.assertOwner(); return this.runControl(agent, request); }
  transcript(agent,page) { this.assertOwner(); this.assertRoot(agent); return this.engine.transcript(agent,page); }
  runControl(agent, request) {
    this.assertRoot(agent);
    if (request.action === 'start') {
      if (this.ctx.subagents.resolveMaxDepth() === 0) throw new Error('DSH 当前禁用了子 Agent 调度，未开启会议');
      const base = this.ctx.subagents.getProvider('spawn');
      if (!base?.continuable || base.inheritsParentContext || !base.capabilities.agentPreset) {
        throw new Error('当前宿主未提供受支持的原生 spawn 子 Agent，未开启会议');
      }
    }
    return this.engine.control(agent, parseControl(request));
  }
}
const controlResult = (room) => {
  if (!room) return '当前主会话还没有会议。输入 /meeting-panel 打开右栏。';
  const left = Math.max(0, Math.ceil((room.deadline - Date.now()) / 1000));
  return `会议状态：${room.status}；子 Agent ${room.workers.length} 名；实际发言 ${room.posts.length} 条；剩余 ${left} 秒。详情请打开 /meeting-panel。`;
};
function parseLine(raw) {
  const input = raw.trim();
  if (!input || input === 'status') return { action: 'status' };
  if (input === 'skip' || input === 'finish' || input === 'abort' || input === 'retry-synthesis' || input === 'continue') return { action: input };
  const transcript = /^transcript(?: (\d+))?$/.exec(input);
  if (transcript) return { action:'transcript', page:parseTranscriptPage(Number(transcript[1]??1)) };
  const prompt = /^prompt\s+([\s\S]+)$/.exec(input);
  if (prompt) return parseControl({action:'prompt',text:prompt[1]});
  const timer = /^timer (\d+) (\d+)$/.exec(input);
  if (timer) return { action: 'timer', seconds: Number(timer[1]), warning: Number(timer[2]) };
  const start = /^start (\d+) (\d+) (\d+) ([\s\S]+)$/.exec(input);
  if (start) return { action: 'start', count: Number(start[1]), seconds: Number(start[2]), warning: Number(start[3]), topic: start[4], replace: false };
  throw new Error('用法：/meeting start 人数 时长秒 提醒秒 议题；/meeting status|skip|finish|abort；/meeting timer 剩余秒 提醒秒；/meeting transcript [页码]；/meeting prompt 补充议题；/meeting continue。打开右栏：/meeting-panel。');
}
export async function apply(ctx) {
  const engine = new MeetingEngine({
    isLive: agent => ctx.agents.get(agent.id) === agent,
    synthesisBudget,
    runSynthesis: (agent,prompt,onUnknown) => mainTurn(ctx,agent,prompt,onUnknown),
    capacity: agent => ctx.subagents.capacityOf(agent),
    start: (parent, w, prompt, signal) => ctx.subagents.startActivation({
      parent, provider: 'spawn', childId: w.id, name: w.name, label: w.role,
      prompt, signal, delivery: 'caller', agentPreset: preset, maxDepth: 1,
      agentOptions: { maxTokens: 1800 },
    }),
    interrupt: (parent, target) => ctx.subagents.interrupt(target, { kind: 'ancestor', agent: parent }),
  });
  const room = new MeetingRoomService(ctx, engine);
  ctx.effect(() => () => engine.dispose(), 'meeting lifetime');
  const releasePreset = await ctx.agentPresets.register({
    id: preset, name: '会议子 Agent（仅插件使用）',
    description: '受限会议组件，不适用主对话',
    plugins: [
      { id: 'tool-registry-native', name: '@deepseek-ai/dsh-tool-registry-native', config: { allow: toolNames } },
      { id: 'meeting-worker', name: id + '/worker' },
    ],
  });
  ctx.effect(() => releasePreset, 'meeting preset');
  ctx.typert.register({ package: id, face: 'host', schemas: [], invocations: remoteDescriptors });
  ctx.effect(() => ctx.commands.register({
    name: 'meeting', description: '主持 Agent 会议（不向主 Agent 提交模型发言）',
    input: { hint: 'start 人数 时长秒 提醒秒 议题 | status | transcript [页码] | prompt 补充议题 | continue | timer 剩余秒 提醒秒 | skip | finish | abort | retry-synthesis' },
    recordInput: false,
    handler: ({ agent, rawInput, signal }) => {
      try {
        signal.throwIfAborted();
        room.assertRoot(agent);
        const request = parseLine(rawInput);
        // DSH classifies commands/execute as owner-only. Direct remote
        // callers additionally pass the explicit service owner check.
        if(request.action==='transcript'){
          const view=engine.transcript(agent,request.page);
          return {kind:'success',text:[
            '会议原文 · '+view.page+'/'+view.pages+' 页，当前共 '+view.count+' 条（此命令不调用模型）',
            ...view.entries.map(e=>e.id+' · '+e.author+' · '+new Date(e.at).toISOString()+'\n'+
              e.text.split('\n').map(line=>'    '+line).join('\n')),
          ].join('\n\n')};
        }
        const data = request.action === 'status' ? engine.snapshot(agent.id) : room.runControl(agent, request);
        if(request.action==='prompt'||request.action==='continue'){
          const item=data.room.hostPrompts.at(-1);
          return {kind:'success',text:'主持人补充 H#'+item.n+' 已排入 '+item.notified+' 名子 Agent 的收件箱，麦位和倒计时不变。'};
        }
        return { kind: 'success', text: controlResult(data.room) };
      } catch (error) { return { kind: 'error', text: error.message }; }
    },
  }), 'meeting human controls');
}
