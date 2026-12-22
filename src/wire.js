// Declarative Typert Remote descriptors shared by the native Host and client.
export const id = 'dsh-agent-meeting';
export const service = 'agentMeetingRoom';
export const tabKind = 'agent-meeting';
export const preset = 'dsh-meeting-worker';
export const toolNames = ['meeting_read', 'meeting_floor', 'meeting_speak', 'meeting_pass', 'meeting_wait', 'meeting_summary'];
const bounded = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
export function parseSettings(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('无效的会议设置');
  const { topic, count, seconds, warning } = value;
  if (!bounded(topic, 1200)) throw new Error('议题必须是 1–1200 字符');
  if (!Number.isInteger(count) || count < 2 || count > 10) throw new Error('人数必须是 2–10');
  if (!Number.isInteger(seconds) || seconds < 30 || seconds > 3600) throw new Error('会议时长必须是 30–3600 秒');
  if (!Number.isInteger(warning) || warning < 0 || warning >= seconds) throw new Error('提醒秒数必须是 0 或小于会议时长');
  return { topic: topic.trim(), count, seconds, warning, continuous: value.continuous !== false };
}
export function parseTimer(value) {
  const { seconds, warning } = parseSettings({ topic: '-', count: 2, ...value });
  return { seconds, warning };
}
export function parseControl(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('无效的控制命令');
  if (value.action === 'start') {
    return { action: 'start', ...parseSettings(value), replace: value.replace === true };
  }
  if (value.action === 'timer') return { action: 'timer', ...parseTimer(value) };
  if (value.action === 'continue') return {action:'continue'};
  if (value.action === 'prompt') {
    if (!bounded(value.text, 800)) throw new Error('主持补充必须是 1–800 字符');
    return { action: 'prompt', text: value.text.trim() };
  }
  if(value.action==='comment'){
    if(!Number.isInteger(value.post)||!bounded(value.text,400))throw Error('无效的人工备注');
    return {action:'comment',post:value.post,text:value.text.trim()};
  }
  if(value.action==='retry-synthesis')return {action:'retry-synthesis'};
  if (value.action === 'skip' || value.action === 'finish' || value.action === 'abort') return { action: value.action };
  throw new Error('未知的控制命令');
}
const codec = (type, parse) => ({
  mode: 'strict', typeSymbol: id + '#' + type, create: () => ({ parse }),
});
const sessionCodec = { ...codec('SessionId', value => {
  if (!bounded(value, 128) || !/^[\w-]+$/.test(value)) throw new Error('无效的会话 ID');
  return value;
}), typeSymbol: '@deepseek-ai/dsh-session/types#SessionId' };
const snapshotCodec = codec('Snapshot', value => {
  if (!value || typeof value !== 'object' || !Number.isFinite(value.serverNow) || !('room' in value)) {
    throw new Error('无效的会议状态回包');
  }
  return value;
});
const lookup = { name: 'agent', wire: 'agentId', source: 'lookup', lookup: 'agent', codec: sessionCodec, strictCodec: sessionCodec };
const remote = (method, parameters, result = snapshotCodec) => ({
  id: id + '#' + service + '/' + method, service, namespace: service, method,
  invocation: { kind: 'direct' }, description: 'Owner-only native meeting room',
  parameters: [lookup, ...parameters], result,
});
const controlCodec = codec('Control', parseControl);
export function parseTranscriptPage(page) {
  if (!Number.isSafeInteger(page) || page < 1 || page > 100) throw new Error('原文页码必须为 1–100 的整数');
  return page;
}
const pageCodec = codec('TranscriptPage', parseTranscriptPage);
const transcriptCodec = codec('Transcript', output => {
  if (!output || !Array.isArray(output.entries) || !Number.isSafeInteger(output.page)) throw new Error('无效的会议原文回包');
  return output;
});
export const remoteDescriptors = [
  remote('snapshot', []),
  remote('transcript', [{ name:'page', wire:'page', source:'json', codec:pageCodec, strictCodec:pageCodec }], transcriptCodec),
  remote('control', [{ name: 'request', wire: 'request', source: 'json', codec: controlCodec, strictCodec: controlCodec }]),
];
export const remoteContribution = { package: id, descriptors: remoteDescriptors };
export function exportText(room) {
  const clocks = [`开始：${new Date(room.startedAt).toISOString()}`, room.endedAt ? `结束：${new Date(room.endedAt).toISOString()}` : '会议未结束'];
  return [
    'DeepSeek Harness · Agent 会议', `议题：${room.topic}`, ...clocks,
    `状态：${room.status}${room.incomplete ? '（不完整）' : ''}`,
    '参与者（均为独立 DSH 子会话）：',
    ...room.workers.map(w => `- ${w.name} / ${w.role} / ${w.status} / ${w.id}`),
    '', '发言记录：',
    ...room.posts.map(p => `[#${p.n}] ${room.workers.find(w => w.id === p.by)?.name ?? p.by}${p.replyTo ? ' ↪ #' + p.replyTo : ''}：${p.text}`),
    ...(room.hostPrompts?.length ? ['', '主持人补充（HOST；不是子 Agent 发言）：',
      ...room.hostPrompts.map(p => `[H#${p.n}] HOST / ${new Date(p.at).toISOString()}：${p.text}`)] : []),
    '', '子 Agent 总结：',
    ...(room.notes?.length ? room.notes.map(n=>`${room.workers.find(w=>w.id===n.by)?.name??n.by}：${n.text}`) : ['未生成（不会用主持人内容冒充）']),
    '', '会议状态记录：', ...room.events.filter(e=>!e.text.startsWith('主 Agent')&&!e.text.startsWith('已将冻结证据')).map(e => `[${new Date(e.at).toISOString()}] ${e.text}`), '',
  ].join('\r\n');
}
