import { TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol';
import { modelCatalog, validateTeam, routeOf } from './resources.js';
import { mainTurn } from './main-turn.js';
import { MeetingEngine } from './engine.js';
import { id, service, preset, parseControl, parseTranscriptPage, remoteDescriptors, toolNames, resultText, stages } from './wire.js';
export const name = id;
export const inject = ['agents', 'subagents', 'agentPresets', 'commands', 'typert', 'tools','llm','web'];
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
  async catalog(agent) {
    this.assertOwner(); this.assertRoot(agent);
    return {...await modelCatalog(this.ctx.llm),current:routeOf(agent.model.current())};
  }
  async control(agent, request) {
    this.assertOwner(); this.assertRoot(agent);
    const cfg=parseControl(request);
    if(cfg.action==='start')await validateTeam(this.ctx.llm,cfg);
    return this.runControl(agent,cfg);
  }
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
  const left = room.phaseAt||room.endedAt?0:Math.max(0, Math.ceil((room.deadline - Date.now()) / 1000));
  if(room.discussion.mode==='guided')return [
    room.endedAt?'会议已结束':stages[room.discussion.stage]+' · '+room.discussion.submitted+'/'+room.discussion.expected+' 席完成',
    room.posts.length+' 条发言',left+' 秒剩余','/meeting result 查看成果',
  ].join(' · ');
  const phase=room.discussion?.mode==='guided'?(stages[room.discussion.stage]??'阶段推进'):(room.floor?'当前有 Agent 发言':'等待下一席');
  const latest=room.posts.slice(-3).map(p=>'#'+p.n+' '+(room.workers.find(w=>w.id===p.by)?.role??'Agent')+'：'+p.text.slice(0,90));
  return ['会议状态：'+room.status+' · '+phase,'剩余 '+left+' 秒 · '+room.posts.length+' 条发言 · '+room.metrics.replies+' 次回应',
    latest.length?'最新交锋：\n'+latest.join('\n'):'暂无已提交发言','侧栏仅用于观察；继续用 /meeting prompt、/meeting status 或 /meeting result 主持。'].join('\n');;
};
function parseLine(raw) {
  const input = raw.trim();
  if (!input || input === 'status') return { action: 'status' };
  if(input==='result')return {action:'result'};
  const quick=/^(decide|brainstorm|review)\s+([\s\S]+)$/.exec(input);
  if(quick)return {action:'start',format:quick[1]==='decide'?'decision':quick[1],topic:quick[2],count:3,seconds:300,warning:30,replace:false};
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
    synthesisBudget: () => ({bytes:64_000,basis:'isolated-packet'}),
    runSynthesis: (...args) => mainTurn(ctx,...args),
    search:(query,llmProvider,signal)=>ctx.web.search({query,llmProvider,maxResults:3},signal),
    capacity: agent => ctx.subagents.capacityOf(agent),
    start: (parent, w, prompt, signal) => ctx.subagents.startActivation({
      parent, provider: 'spawn', childId: w.id, name: w.name, label: w.role,
      prompt, signal, delivery: 'caller', agentPreset: preset, maxDepth: 1,
      agentOptions: { maxTokens: 1800, ...w.route },
    }),
    interrupt: (parent, target) => ctx.subagents.interrupt(target, { kind: 'ancestor', agent: parent }),
  });
  ctx.on('session/event',(session,event)=>engine.receipt(session.id,event),{global:true});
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
    name: 'meeting', description: '主对话主持 Agent 会议，侧栏只看实时态势',
    input: { hint: 'brainstorm / decide / review 议题 | status | result | start 人数 时长秒 提醒秒 议题 | transcript [页码] | prompt 补充议题 | continue | timer 剩余秒 提醒秒 | skip | finish | abort | retry-synthesis' },
    recordInput: false,
    handler: ({ agent, rawInput, signal }) => {
      try {
        signal.throwIfAborted();
        room.assertRoot(agent);
        const request = parseLine(rawInput);
        if(request.action==='result'){
          const data=engine.snapshot(agent.id);
          return {kind:'success',text:data.room?resultText(data.room):controlResult(null)};
        }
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
