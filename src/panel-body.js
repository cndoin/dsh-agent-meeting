const h = React.createElement;
const PHASE = { starting:'启动中', running:'讨论中', summary:'阶段一总结中', ended:'讨论已结束', aborted:'已叫停', failed:'启动失败' };
const DISCUSSION = {
  opening:'首轮发言阶段', rotating:'正在分配下一轮', waiting:'等待实际发言',
  budget:'已达讨论上限', quiet:'一轮没有新发言', insufficient:'可用席位不足', stopped:'讨论已停止',
};
const SYNTHESIS = {
  'not-ready':['等待阶段一','讨论证据尚未就绪。'],
  busy:['主会话忙','这次没有提交综合请求，请等主会话空闲后重试。'],
  queued:['已提交','主 Agent 的综合请求已提交，等待结果。'],
  failed:['生成失败','已保留阶段一记录，可以再次生成主结论。'],
  done:['已生成','引用和发言归属已校验，可回看原文；不代表核实了外部事实。'],
  unknown:['状态未知','尚未确认主 Agent 的综合请求是否结束，不重复提交。'],
};
const TABS = [['discussion','发言'],['roundtable','圆桌'],['ideas','想法'],['outcome','成果']];
const SECTIONS = [['participants','各方观点'],['consensus','共识'],['dissent','分歧'],['open','待确认'],['actions','行动建议']];
const STYLE = `

.am-room .am-round-heading{display:flex;align-items:start;justify-content:space-between;gap:6px;flex-wrap:wrap}
.am-room .am-round-scroll{overflow:auto;max-width:100%;border:1px solid var(--am-line);border-radius:10px;background:var(--am-tint)}
.am-room .am-round-board{position:relative;aspect-ratio:420/308;isolation:isolate}
.am-room .am-round-svg{display:block;position:absolute;width:100%;height:100%;inset:0;overflow:hidden}
.am-room .am-round-table{fill:var(--am-mild);stroke:var(--am-line);stroke-width:1.2}
.am-room .am-round-spoke{stroke:var(--am-muted);stroke-width:1.4;stroke-dasharray:3 4;opacity:.72;pointer-events:none}
.am-room .am-round-line{stroke:var(--am-accent);stroke-width:2.3;fill:none;pointer-events:none}
.am-room .am-round-arrow{fill:var(--am-accent)}
.am-room .am-round-hit{stroke:transparent;stroke-width:19;fill:none;pointer-events:stroke;cursor:pointer}
.am-room .am-round-edge[data-chosen=true] .am-round-line,.am-room .am-round-edge:hover .am-round-line{stroke-width:4}
.am-room .am-round-seat,.am-room .am-round-pool{position:absolute;transform:translate(-50%,-50%);z-index:1;display:grid;justify-items:center;
  align-content:center;gap:0;text-align:center;line-height:1.15;background:var(--am-bg);border:1px solid var(--am-muted);
  border-radius:9px;font-size:clamp(10px,3.2cqw,13px);min-height:29px;padding:2px 4px;cursor:pointer;white-space:nowrap}
.am-room .am-round-seat{width:clamp(33px,15.5%,70px)}
.am-room .am-round-seat span,.am-room .am-round-pool span{font-size:clamp(9px,2.8cqw,11px);font-weight:550}
.am-room .am-round-seat>span:not(.am-round-tag){max-width:100%;text-overflow:ellipsis;overflow:hidden}
.am-room .am-round-pool{top:50%;left:50%;width:clamp(59px,25%,105px);min-height:35px;border-radius:99px}
.am-room .am-round-seat[aria-pressed=true],.am-room .am-round-pool[aria-pressed=true],.am-room .am-round-seat[data-state=floor],
.am-room .am-round-seat-list button[aria-pressed=true]{border-color:var(--am-accent);box-shadow:inset 0 0 0 1px var(--am-accent);background:var(--am-mild)}
.am-room .am-round-seat[data-state=queue]{border-style:dashed}
.am-room [data-dense=true] .am-round-seat{width:clamp(24px,8.5%,38px);min-height:25px;border-radius:99px;padding-inline:1px}
.am-room .am-round-tag{position:absolute;right:-4px;top:-5px;background:var(--am-bg);border:1px solid var(--am-line);border-radius:99px;padding:1px}
.am-room .am-round-legend{display:flex;align-items:center;flex-wrap:wrap;gap:4px 10px}
.am-room .am-round-legend span{display:inline-flex;align-items:center;gap:4px}
.am-room .am-round-legend i{display:inline-block;width:16px;border-top:2px solid var(--am-accent)}
.am-room .am-round-legend [data-line=spoke]{border-top:2px dashed var(--am-muted)}
.am-room .am-round-seat-list,.am-room .am-round-exchanges{list-style:none;display:grid;gap:5px;padding:0}
.am-room .am-round-seat-list button{width:100%;display:grid;gap:2px;overflow-wrap:anywhere}
.am-room .am-round-exchanges li{display:grid;gap:5px}
.am-room .am-round-detail h3,.am-room .am-round-heading h3{scroll-margin-block:58px 12px;overflow-wrap:anywhere}
@media(forced-colors:active){
  .am-room .am-round-line{stroke:LinkText}.am-room .am-round-arrow{fill:LinkText}
  .am-room .am-round-seat[data-state=floor],.am-room .am-round-seat[aria-pressed=true]{border:2px solid Highlight}
}
.am-room {
  --am-fg:var(--dsw-alias-label-primary,CanvasText); --am-muted:var(--dsw-alias-label-secondary,GrayText);
  --am-bg:var(--dsw-alias-bg-layer-1,Canvas); --am-tint:var(--dsw-alias-bg-layer-2,Canvas);
  --am-line:var(--dsw-alias-border-l3,GrayText);
  --am-accent:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4677e8);
  --am-mild:color-mix(in srgb,var(--am-accent) 9%,var(--am-bg));
  box-sizing:border-box; width:100%; height:100%; display:flex; flex-direction:column; min-width:0; min-height:0;
  overflow:auto; overscroll-behavior:contain; container-type:inline-size;
  color:var(--am-fg); background:var(--am-bg); font-size:13px; line-height:1.46;
}
.am-room * { box-sizing:border-box; min-width:0; }
.am-room h2,.am-room h3,.am-room h4,.am-room p,.am-room ul,.am-room ol { margin:0; }
.am-room p,.am-room li,.am-room td,.am-room summary { overflow-wrap:anywhere; }
.am-room h2 {font-size:17px;line-height:1.3;font-weight:700}
.am-room h3 {font-size:14px;line-height:1.4;font-weight:650}
.am-room h4 {font-size:13px;font-weight:650}
.am-room .am-muted {color:var(--am-muted);font-size:12px}
.am-room .am-top {padding:11px 12px 7px;display:flex;align-items:center;justify-content:space-between;gap:6px 10px;flex-wrap:wrap}
.am-room .am-top-title,.am-room .am-row {display:flex;align-items:center;gap:6px 8px;flex-wrap:wrap}
.am-room .am-mark {width:24px;height:24px;display:grid;place-items:center;background:var(--am-mild);border:1px solid var(--am-line);color:var(--am-fg);border-radius:7px}
.am-room .am-chip {display:inline-flex;gap:5px;align-items:center;min-height:21px;padding:1px 6px;border:1px solid var(--am-line);border-radius:99px;font-size:11px;white-space:normal;font-weight:600}
.am-room .am-dot {width:6px;height:6px;flex:none;border-radius:100%;background:currentColor}
.am-room .am-live {background:var(--am-mild)}
.am-room .am-live .am-dot {background:var(--am-accent)}
.am-room .am-topic {padding:0 12px 8px;font-weight:600;overflow-wrap:anywhere;white-space:pre-wrap}
.am-room .am-strip {position:sticky;top:0;z-index:1;padding:4px 12px 6px;background:var(--am-bg);border-bottom:1px solid var(--am-line)}
.am-room .am-tabs {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px;padding:3px;border-radius:9px;background:var(--am-tint);border:1px solid var(--am-line)}
.am-room button:not(:disabled),.am-room summary {cursor:pointer}
.am-room button:disabled,.am-room input:disabled {opacity:.52}
.am-room button,.am-room input,.am-room textarea {font:inherit;color:inherit}
.am-room button:focus-visible,.am-room input:focus-visible,.am-room textarea:focus-visible,.am-room summary:focus-visible,.am-room [tabindex]:focus-visible {outline:2px solid var(--am-accent);outline-offset:2px}
.am-room .am-tab,.am-room .am-button,.am-room .am-link {border:1px solid transparent;border-radius:6px;background:transparent;padding:4px 7px;min-height:27px}
.am-room .am-tab {line-height:1.2;color:var(--am-muted);font-size:12px;font-weight:600}
.am-room .am-tab[aria-selected=true] {color:var(--am-fg);background:var(--am-bg);border-color:var(--am-line)}
.am-room .am-button {border-color:var(--am-line);text-align:left;font-size:12px}
.am-room .am-button[data-tone=primary] {background:var(--am-mild);border-color:var(--am-accent);font-weight:650}
.am-room .am-link {border:0;padding-inline:3px;text-decoration:underline;text-underline-offset:3px;font-size:12px;text-align:left;font-weight:600}
.am-room .am-link[data-back=true] {display:block;max-width:100%;padding:4px 7px;text-decoration:none;text-align:left;border-inline-start:2px solid var(--am-line);border-radius:0 5px 5px 0;background:var(--am-tint);margin:6px 0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.am-room .am-link[data-back=true]:hover {text-decoration:underline}
@media(hover:hover) {
  .am-room button:not(:disabled):hover,.am-room summary:hover {background:var(--dsw-alias-interactive-bg-hover,var(--am-mild))}
}
.am-room .am-body {padding:10px 12px 13px;display:grid;align-content:start;gap:10px}
.am-room .am-card {display:grid;gap:7px;padding:9px;border:1px solid var(--am-line);border-radius:9px;background:var(--am-bg)}
.am-room .am-controls {margin:0 12px 7px;display:grid;gap:7px}
.am-room .am-controls-title {display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
.am-room .am-clock {font-size:20px;line-height:1.1;letter-spacing:.025em;font-weight:650;font-variant-numeric:tabular-nums}
.am-room .am-floor {display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:4px 7px;border-radius:6px;background:var(--am-mild);font-weight:600;overflow-wrap:anywhere}
.am-room .am-live-quiet {display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--am-accent);flex:none}
.am-room .am-queue {display:flex;flex-wrap:wrap;gap:4px 7px;align-items:center}
.am-room .am-error {border-inline-start:3px solid currentColor;padding:4px 8px;margin:4px 12px;font-size:12px}
.am-room .am-fields {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,108px),1fr));gap:8px}
.am-room .am-field {display:grid;gap:3px;align-content:start}
.am-room .am-field input,.am-room .am-field textarea {width:100%;padding:4px 6px;border:1px solid var(--am-line);border-radius:5px;background:var(--am-bg)}
.am-room .am-field textarea {resize:vertical;min-height:56px}
.am-room .am-check {display:flex;gap:5px;align-items:flex-start}
.am-room .am-text {white-space:pre-wrap;overflow-wrap:anywhere}
.am-room .am-stream {list-style:none;padding:0;display:grid;gap:7px}
.am-room .am-post {border:1px solid var(--am-line);border-radius:8px;padding:7px 8px;scroll-margin-block:64px 12px}
.am-room .am-post[data-highlight=true] {border-color:var(--am-accent);background:var(--am-mild)}
.am-room .am-post-head {display:flex;justify-content:space-between;gap:4px 8px;flex-wrap:wrap;align-items:baseline;margin-bottom:4px}
.am-room .am-post-by {font-weight:650;overflow-wrap:anywhere}
.am-room .am-id {font:600 11px ui-monospace,monospace;color:var(--am-muted)}
.am-room .am-time {font-variant-numeric:tabular-nums;white-space:nowrap}
.am-room .am-discussion-list {list-style:none;padding:0;display:grid;gap:5px}
.am-room .am-discussion-list li+li {border-top:1px solid var(--am-line);padding-top:4px}
.am-room .am-comment-area {display:grid;gap:7px;border-inline-start:2px solid var(--am-line);padding:2px 0 2px 8px}
.am-room .am-comment-area form {display:grid;gap:4px}
.am-room .am-table {width:100%;table-layout:fixed;border-collapse:collapse;background:var(--am-bg)}
.am-room .am-table th,.am-room .am-table td {text-align:left;padding:6px 5px;vertical-align:top;border-bottom:1px solid var(--am-line)}
.am-room .am-table th:last-child {width:72px}
.am-room .am-table tr:last-child td {border-bottom:0}
.am-room .am-sources {display:flex;flex-wrap:wrap;gap:0 5px;align-items:center}
.am-room .am-stage {display:flex;gap:8px;align-items:baseline}
.am-room .am-stage-index {font-size:11px;font-weight:700;letter-spacing:.04em;color:var(--am-muted)}
.am-room .am-outcomes {display:grid;gap:8px}
.am-room .am-outcomes section {display:grid;gap:3px}
.am-room .am-outcomes ul {list-style:none;padding:0;display:grid;gap:5px}
.am-room .am-details summary {overflow-wrap:anywhere;font-weight:600;min-height:25px}
.am-room .am-details[open] summary {margin-bottom:4px}
.am-room .am-log {list-style:none;padding:0;display:grid;gap:4px}
.am-room .am-log li {display:flex;align-items:baseline;gap:5px;flex-wrap:wrap}
.am-room .am-sr {position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@container (max-width:280px) {.am-room .am-body,.am-room .am-strip,.am-room .am-top,.am-room .am-topic{padding-inline:8px}.am-room .am-controls{margin-inline:8px}}
`;
const stamp = value => new Date(value).toLocaleTimeString('zh-CN', { hour12:false });
const clock = value => [Math.floor(value / 60), value % 60].map(x => String(x).padStart(2, '0')).join(':');
const excerpt = (text, max = 100) => {
  const length = Array.from(String(text ?? '').replace(/\s+/gu, ' ').trim());
  return length.length > max ? length.slice(0, max).join('') + '…' : length.join('');
};
const button = (text, onClick, disabled, tone, key = text) => h('button', {
  key, type:'button', className:'am-button', 'data-tone':tone, onClick, disabled,
}, text);
const paragraph = (text, className = 'am-text') => h('p', { className }, text);
const timestamp = (value,origin) => Number.isFinite(value)
  ? h('time', { className:'am-time am-muted', dateTime:new Date(value).toISOString(), title:new Date(value).toLocaleString('zh-CN', { hour12:false }) },
    stamp(value)+(Number.isFinite(origin) ? ' · +'+clock(Math.floor(Math.max(0,value-origin)/1000)) : ''))
  : h('span', { className:'am-muted' }, '时间未记录');
const chip = (label, live = false) => h('span', { className:'am-chip' + (live ? ' am-live' : '') },
  h('span', { className:'am-dot', 'aria-hidden':true }), label);
function save(room) {
  const url = URL.createObjectURL(new Blob(['\ufeff', exportText(room)], { type:'text/plain;charset=utf-8' }));
  // The native client calls the browser's download path; no workspace access.
  const a = document.createElement('a');
  a.href = url; a.download = 'DSH会议-' + room.id.slice(0,8) + '.txt'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function textError(e) { return String(e?.message ?? e).slice(0, 350); }
function glyph() {
  return h('span', { className:'am-mark', 'aria-hidden':true },
    h('svg', { width:16, height:16, viewBox:'0 0 24 24', fill:'none', stroke:'currentColor', strokeWidth:1.6, strokeLinecap:'round', strokeLinejoin:'round' },
      h('path', { d:'M21 11.5a7.5 7.5 0 0 1-7.5 7.5H10l-4 2v-3.2a7.5 7.5 0 0 1 3.5-13.8h4a7.5 7.5 0 0 1 7.5 7.5Z' }),
      h('path', { d:'M9 10h6M9 13h4' })));
}
// A read-only projection of accepted Host posts. Artifacts, thoughts, notes and
// prompts cannot create an edge. A reply can only point backward in this room.
function roundtableModel(room) {
  const members = [...new Map((room.workers ?? []).filter(w => typeof w.id==='string' && w.id).map(w=>[w.id,w])).values()];
  const byMember = new Map(members.map(w=>[w.id,[]]));
  const ids = new Map();
  for (const p of room.posts ?? []) {
    if (Number.isSafeInteger(p.n) && p.n>0) ids.set(p.n,(ids.get(p.n)??0)+1);
  }
  const posts = (room.posts ?? []).filter(p=>ids.get(p.n)===1 && byMember.has(p.by) && typeof p.text==='string')
    .slice().sort((a,b)=>a.n-b.n);
  const accepted = new Map(posts.map(p=>[p.n,p]));
  const opening = [], links = new Map();
  const openingBy = new Set();
  let invalidReplies = 0;
  for (const p of posts) {
    byMember.get(p.by).push(p);
    if (p.replyTo==null) { opening.push(p); openingBy.add(p.by); continue; }
    const to=accepted.get(p.replyTo);
    if (!to || to.n>=p.n || to.by===p.by) { ++invalidReplies; continue; }
    const key=JSON.stringify([p.by,to.by]);
    if (!links.has(key)) links.set(key,{key,from:p.by,to:to.by,exchanges:[]});
    links.get(key).exchanges.push({reply:p,origin:to});
  }
  const edges=[...links.values()].sort((a,b)=>b.exchanges.at(-1).reply.n-a.exchanges.at(-1).reply.n);
  return {members,byMember,posts,opening,openingBy,edges,invalidReplies};
}
function roundtableSeats(members) {
  const n=members.length;
  return new Map(members.map((w,i)=>{
    const angle=-Math.PI/2 + (n===4 ? Math.PI/4 : n===2 ? Math.PI/2 : 0) + 2*Math.PI*i/n;
    return [w.id,{x:210+151*Math.cos(angle),y:154+111*Math.sin(angle),n:i+1}];
  }));
}
function edgeGeometry(a,b,dense,opposite) {
  const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
  if (!len) return null;
  const ux=dx/len,uy=dy/len;
  const pad=Math.min(dense?23:35,len*.31);
  const middle=Math.hypot((a.x+b.x)/2-210,(a.y+b.y)/2-154);
  const bend=middle<50?Math.min(76,len*.4):opposite?Math.min(31,len*.23):Math.min(16,len*.17);
  const x1=a.x+ux*pad,y1=a.y+uy*pad,x2=b.x-ux*(pad+3),y2=b.y-uy*(pad+3);
  const cx=(x1+x2)/2-uy*bend,cy=(y1+y2)/2+ux*bend;
  return 'M '+x1+' '+y1+' Q '+cx+' '+cy+' '+x2+' '+y2;
}
function Roundtable({ room, floor, stale, uid, visit, author, send, disabled }) {
  const model=roundtableModel(room);
  const {members,byMember,posts,opening,openingBy,edges,invalidReplies}=model;
  const [selected,setSelected]=React.useState({kind:'pool'});
  const [zoom,setZoom]=React.useState(100);
  const detail=React.useRef(null);
  const top=React.useRef(null);
  const moveFocus=React.useRef(false);
  const points=roundtableSeats(members);
  const dense=members.length>5;
  const queued=new Map(stale?[]:(room.queue??[]).map((q,i)=>[q.by,i+1]));
  const detailId=uid+'-round-detail';
  function select(kind,key) { moveFocus.current=true; setSelected({kind,key}); }
  React.useEffect(()=>{
    if (!moveFocus.current) return;
    moveFocus.current=false;
    detail.current?.focus({preventScroll:true});
    detail.current?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  },[selected]);
  const edge=selected.kind==='edge'?edges.find(e=>e.key===selected.key):null;
  const member=selected.kind==='member'?members.find(w=>w.id===selected.key):null;
  const relevant=member?edges.filter(e=>e.from===member.id||e.to===member.id):edges;
  // Keep the drawn view legible without silently dropping any listed edge.
  const drawCount=dense?6:10;
  const drawn=relevant.slice(0,drawCount);
  if (edge && !drawn.includes(edge)) drawn[drawn.length===drawCount?drawCount-1:drawn.length]=edge;
  const status = w=>stale?['unknown','未核对']:['已离开','启动失败'].includes(w.status)?['rest',w.status]
    :floor?.by===w.id?['floor','持麦']
    :queued.has(w.id)?['queue','候场 '+queued.get(w.id)]
    :['rest',['ended','aborted','failed'].includes(room.status)?'会议已结束':w.status||'未就绪'];
  const memberName=w=>w.name||author(w.id);
  const isChosen=(kind,key)=>selected.kind===kind && (key===undefined||key===selected.key);
  const edgeName=e=>author(e.from)+' → '+author(e.to);
  const seatLabel=w=>{
    const mark=points.get(w.id).n;
    return '席位 '+mark+'：'+memberName(w)+(w.role?'，'+w.role:'')+'，'+status(w)[1];
  };
  const postCard=(p,heading)=>h('article',{key:p.n,className:'am-post am-round-post','aria-label':heading+' #'+p.n},
    h('div',{className:'am-post-head'},h('div',{className:'am-row'},
      h('span',{className:'am-id'},'#'+p.n),h('strong',{className:'am-post-by'},author(p.by)),
      h('span',{className:'am-muted'},heading)),timestamp(p.at,room.startedAt)),
    paragraph(p.text),
    h('button',{type:'button',className:'am-link',onClick:()=>visit(p.n),'aria-label':'回到发言 #'+p.n},'回到发言 #'+p.n));
  const detailTitle = edge ? '实际往来：'+edgeName(edge) : member ? memberName(member)+'的发言' : '中央讨论池';
  const goMap = ()=>{top.current?.focus({preventScroll:true});top.current?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});};
  const marker = 'am-arrow-'+uid.replace(/[^a-zA-Z0-9_-]/g,'');
  const drawnEdge = (e) => {
    const path=edgeGeometry(points.get(e.from),points.get(e.to),dense,
      edges.some(other=>other.from===e.to&&other.to===e.from));
    return h('g',{key:e.key,'data-round-edge':true,'data-chosen':isChosen('edge',e.key),className:'am-round-edge',
      onClick:()=>select('edge',e.key)},
      h('title',null,edgeName(e)+'（'+e.exchanges.length+' 条真实回复）'),
      h('path',{d:path,className:'am-round-line',markerEnd:'url(#'+marker+')'}),
      h('path',{d:path,className:'am-round-hit'}));
  };
  return h(React.Fragment,null,
    h('div',{className:'am-round-heading'},
      h('div',null,h('h3',{tabIndex:-1,ref:top},'会议圆桌'),
        paragraph(members.length+' 位参会者 · '+posts.length+' 条已提交发言','am-muted')),
      members.length>0 && h('div',{className:'am-row','aria-label':'圆桌缩放'},
        button('缩小',()=>setZoom(z=>Math.max(100,z-25)),zoom<=100),
        button('放大',()=>setZoom(z=>Math.min(175,z+25)),zoom>=175))),
    stale && paragraph('当前连接中断；席位状态未核对，发言依据上次记录。','am-muted'),
    !members.length ? paragraph('暂无参会者，会议开始后将自动布置席位。','am-muted') :
      h(React.Fragment,null,
        h('div',{className:'am-round-scroll','aria-label':'圆桌图，可缩放',tabIndex:zoom>100?0:undefined},
          h('div',{className:'am-round-board','data-dense':dense,style:{width:zoom+'%'}},
            h('svg',{className:'am-round-svg',viewBox:'0 0 420 308','aria-hidden':true},
              h('defs',null,h('marker',{id:marker,viewBox:'0 0 10 10',refX:8,refY:5,markerWidth:7,markerHeight:7,orient:'auto'},
                h('path',{d:'M 1 0 L 9 5 L 1 10 Z',className:'am-round-arrow'}))),
              h('ellipse',{cx:210,cy:154,rx:142,ry:102,className:'am-round-table'}),
              ...members.filter(w=>openingBy.has(w.id)).map(w=>{
                const p=points.get(w.id);
                const dx=210-p.x,dy=154-p.y,L=Math.hypot(dx,dy),pad=dense?21:31;
                return h('line',{key:w.id,'data-round-spoke':true,className:'am-round-spoke',
                  x1:p.x+dx/L*pad,y1:p.y+dy/L*pad,x2:210-dx/L*50,y2:154-dy/L*34});
              }),
              ...drawn.map(drawnEdge)),
            h('button',{type:'button',className:'am-round-pool','aria-pressed':isChosen('pool'),'aria-controls':detailId,
              onClick:()=>select('pool')},h('strong',null,'讨论池'),h('span',null,opening.length+' 条独立发言')),
            ...members.map(w=>{
              const p=points.get(w.id),[state,text]=status(w);
              return h('button',{key:w.id,type:'button',className:'am-round-seat','data-state':state,'aria-label':seatLabel(w),
                title:seatLabel(w),'aria-pressed':isChosen('member',w.id),'aria-controls':detailId,
                style:{left:(p.x/4.2)+'%',top:(p.y/3.08)+'%'},onClick:()=>select('member',w.id)},
                h('strong',null,p.n+'号'),!dense&&h('span',null,state==='floor'?'持麦':state==='queue'?text:w.role||'席位'),
                dense&&['floor','queue'].includes(state)&&h('span',{className:'am-round-tag','aria-hidden':true},state==='floor'?'麦':'候'));
            }))),
        h('div',{className:'am-round-legend am-muted'},
          h('span',null,h('i',{'aria-hidden':true,'data-line':'spoke'}),'虚线：独立发言'),
          h('span',null,h('i',{'aria-hidden':true,'data-line':'reply'}),'实线箭头：回复者 → 被回复者')),
        relevant.length>drawCount && paragraph('图上只画 '+drawCount+' 条近期关系以免拥挤，文字列表可查看全部 '+relevant.length+' 条。','am-muted'),
        invalidReplies>0 && paragraph('有 '+invalidReplies+' 条找不到有效关系的回复未画线；仍可查看已提交原文。','am-muted'),
        h('details',{className:'am-card am-details'},h('summary',null,'席位与状态（'+members.length+'）'),
          h('ul',{className:'am-round-seat-list'},...members.map(w=>h('li',{key:w.id},
            h('button',{type:'button',className:'am-button','aria-pressed':isChosen('member',w.id),'aria-controls':detailId,
              onClick:()=>select('member',w.id)},
              points.get(w.id).n+'号 '+memberName(w),h('span',{className:'am-muted'},[w.role,status(w)[1]].filter(Boolean).join(' · '))))))),
        h('details',{className:'am-card am-details'},
          h('summary',null,'真实回复关系（'+edges.length+'）'),
          !edges.length&&paragraph('还没有已接受的回复。','am-muted'),
          !!edges.length&&h('ul',{className:'am-round-seat-list'},...edges.map(e=>h('li',{key:e.key},
            h('button',{type:'button',className:'am-button','aria-pressed':isChosen('edge',e.key),'aria-controls':detailId,
              onClick:()=>select('edge',e.key)},
              edgeName(e),h('span',{className:'am-muted'},e.exchanges.length+' 条 · 最新 #'+e.exchanges.at(-1).reply.n)))))),
        h(RoundtableHost,{room,send,disabled}),
        h('section',{id:detailId,className:'am-card am-round-detail','aria-labelledby':detailId+'-title'},
          h('div',{className:'am-controls-title'},h('h3',{id:detailId+'-title',ref:detail,tabIndex:-1},detailTitle),
            h('button',{type:'button',className:'am-link',onClick:goMap},'返回圆桌图')),
          edge ? h('ol',{className:'am-round-exchanges'},...edge.exchanges.map(({origin,reply})=>h('li',{key:reply.n},
            h('p',{className:'am-muted'},'#'+reply.n+' 回复 #'+origin.n),
            postCard(origin,'原发言'),postCard(reply,'回复'))))
          : (member?byMember.get(member.id):opening).length
            ? h('div',{className:'am-round-exchanges'},...(member?byMember.get(member.id):opening).map(p=>postCard(p,member?'发言':'独立发言')))
            : paragraph(member?'这位参会者尚未提交发言。':'暂无独立发言。','am-muted'))));
}
function RoundtableHost({room,send,disabled}) {
  const [draft,setDraft]=React.useState('');
  const [status,setStatus]=React.useState('');
  const prompts=room.hostPrompts??[];
  async function submit(e) {
    e.preventDefault();
    const text=draft.trim();
    if (room.status!=='running'||disabled||prompts.length>=8||!text||text.length>800) return;
    if (await send({action:'prompt',text})) {
      setDraft(prev=>prev===draft?'':prev);
      setStatus('已记录主持提示。领取情况见该条记录；不会代替任何人发言。');
    }
  }
  return h('details',{className:'am-card am-details'},
    h('summary',null,'主持人提示（'+prompts.length+'）'),
    paragraph('提示和发言分开记录，不生成回复连线。主对话要读取逐字记录，可使用 /meeting transcript。','am-muted'),
    !!prompts.length&&h('ol',{className:'am-round-exchanges'},...prompts.map(p=>h('li',{key:p.n,className:'am-post'},
      h('div',{className:'am-post-head'},h('strong',null,'主持人提示 H'+p.n),timestamp(p.at,room.startedAt)),
      paragraph(p.text),
      Number.isSafeInteger(p.notified)&&paragraph('已投递 '+p.notified+' 位'
        +(Number.isSafeInteger(p.seen)?' · Agent 工具已领取 '+p.seen+' 位':'')
        +'；投递或领取都不等于已回应。','am-muted')))),
    room.status==='running'&&prompts.length>=8&&paragraph('本场已达到 8 条主持提示上限。','am-muted'),
    room.status==='running'&&prompts.length<8&&h('form',{className:'am-comment-area',onSubmit:submit},
      h('label',{className:'am-field'},h('span',null,'新增主持提示'),h('textarea',{value:draft,maxLength:800,rows:2,required:true,
        placeholder:'例如：再比较一下两种方案的成本。',onChange:e=>{setDraft(e.target.value);setStatus('');}})),
      h('div',null,h('button',{type:'submit',className:'am-button','data-tone':'primary',disabled:disabled || !draft.trim()},'发送主持提示')),
      status&&h('p',{role:'status',className:'am-muted'},status)));
}
function EvidenceViews({ room, send, disabled, floor, stale }) {
  const uid = React.useId();
  const [tab, setTab] = React.useState('discussion');
  const [thread, setThread] = React.useState(null);
  const [drafts, setDrafts] = React.useState({});
  const [jump, setJump] = React.useState(null);
  const [highlight, setHighlight] = React.useState(null);
  const frame = React.useRef(null);
  const roster = new Map(room.workers.map(w => [w.id, w]));
  const author = id => roster.get(id)?.name ?? id ?? '未知成员';
  const postIndex = new Map(room.posts.filter(p => Number.isSafeInteger(p.n) && p.n > 0).map(p => [p.n,p]));
  const posts = [...postIndex.values()];
  const notes = room.notes ?? [];
  const comments = room.comments ?? [];
  const replies = new Map();
  for (const p of posts) {
    if (!postIndex.has(p.replyTo) || p.replyTo >= p.n) continue;
    if (!replies.has(p.replyTo)) replies.set(p.replyTo, []);
    replies.get(p.replyTo).push(p);
  }
  // Every jump and reply resolves against the current room's actual Host IDs.
  function visit(n) {
    if (!postIndex.has(n)) return;
    setTab('discussion'); setJump({ n }); setHighlight(n);
  }
  React.useEffect(() => {
    if (!jump || tab !== 'discussion') return;
    const node = frame.current?.querySelector('[data-post-id="' + jump.n + '"]');
    if (!node) return;
    node.scrollIntoView({ block:'nearest', inline:'nearest', behavior:'instant' });
    node.focus({ preventScroll:true });
  }, [tab, jump]);
  const link = (n, label = '#' + n, props = {}) => h('button', {
    key:n, type:'button', className:'am-link', onClick:()=>visit(n), ...props,
  }, label);
  const refs = (numbers = []) => {
    const valid = [...new Set(numbers.filter(n => postIndex.has(n)))];
    return valid.length
      ? h('div',{ className:'am-sources' }, h('span',{ className:'am-muted' }, '依据'), ...valid.map(n=>link(n, '#'+n, { 'aria-label':'定位发言 #'+n })))
      : paragraph('未提供有效发言引用','am-muted');
  };
  const by = id => h('strong',{ className:'am-post-by' },author(id));
  // The compact idea table is an index to raw evidence, not an inferred vote.
  const ideaRows = [
    ...posts.filter(p => !postIndex.has(p.replyTo)).map(p => ({kind:'post',p})),
    ...notes.map(p => ({kind:'note',p})),
  ];
  function topTabs() {
    const counts = {discussion:posts.length,ideas:ideaRows.length};
    return h('div', { className:'am-strip' }, h('div', { className:'am-tabs', role:'tablist', 'aria-label':'会议内容' },
      ...TABS.map(([name,title], index) => h('button', {
        key:name, id:uid+'-tab-'+name, type:'button', role:'tab', className:'am-tab',
        'aria-selected':tab===name, 'aria-controls':uid+'-content-'+name, tabIndex:tab===name?0:-1,
        onClick:()=>setTab(name),
        onKeyDown:e=>{
          const next = e.key==='ArrowLeft' ? (index+TABS.length-1)%TABS.length : e.key==='ArrowRight' ? (index+1)%TABS.length
            : e.key==='Home' ? 0 : e.key==='End' ? TABS.length-1 : -1;
          if (next<0) return;
          e.preventDefault(); e.stopPropagation(); setTab(TABS[next][0]);
          e.currentTarget.parentElement.children[next]?.focus();
        },
      }, title + (counts[name]>0 ? ' '+counts[name] : '')))));
  }
  function discussion() {
    return h(React.Fragment,null,
      h('div', { className:'am-controls-title' }, h('h3',null,'发言记录（'+posts.length+'）'),
        posts.length>1 && link(posts.at(-1).n,'定位最新')),
      !posts.length && paragraph('暂无实际发言。获得发言权不等于已提交发言。','am-muted'),
      h('ol',{ className:'am-stream' }, ...posts.map(p => {
        const target=p.replyTo<p.n ? postIndex.get(p.replyTo) : undefined;
        const same = replies.get(p.n) ?? [];
        const observer = comments.filter(n=>n.post===p.n);
        const isOpen = thread===p.n;
        const draft = drafts[p.n] ?? '';
        const saveComment = async e=>{
          e.preventDefault();
          if (!draft.trim() || disabled || comments.length>=30) return;
          if (await send({action:'comment',post:p.n,text:draft.trim()})) {
            setDrafts(prev=>prev[p.n]===draft?{...prev,[p.n]:''}:prev);
          }
        };
        return h('li',{key:p.n},h('article',{
          'data-post-id':p.n, 'data-highlight':highlight===p.n,
          tabIndex:-1,className:'am-post','aria-label':'发言 #'+p.n+' '+author(p.by),
        },
          h('div',{ className:'am-post-head' },
            h('div',{ className:'am-row' }, h('span',{className:'am-id'},'#'+p.n), by(p.by),
              !!roster.get(p.by)?.role && h('span',{className:'am-muted'},roster.get(p.by).role)),
            timestamp(p.at, room.startedAt)),
          target && link(target.n,'回复 #'+target.n+' '+author(target.by)+'：'+excerpt(target.text,48),
            { 'data-back':true,'aria-label':'定位被回复的发言 #'+target.n+' '+author(target.by) }),
          p.replyTo != null && !target && paragraph('未找到被回复的发言。','am-muted'),
          paragraph(p.text),
          h('button', {
            type:'button', className:'am-link', 'aria-expanded':isOpen, 'aria-controls':uid+'-thread-'+p.n,
            onClick:()=>setThread(isOpen?null:p.n),
          }, (isOpen?'收起':'展开')+'回复与评论'+(same.length+observer.length>0?'（'+(same.length+observer.length)+'）':'')),
          h('div',{
            className:'am-comment-area',id:uid+'-thread-'+p.n,hidden:!isOpen,style:!isOpen?{display:'none'}:undefined,
          },isOpen && h(React.Fragment,null,
            h('h4',null,'子 Agent 回复（'+same.length+'）'),
            !same.length && paragraph('暂无回复','am-muted'),
            same.length>0 && h('ul',{className:'am-discussion-list'},...same.map(reply=>h('li',{key:reply.n},
              h('div',{className:'am-post-head'},h('span',null,by(reply.by),' 回复 ',author(p.by)),timestamp(reply.at, room.startedAt)),
              paragraph(excerpt(reply.text,150)),
              link(reply.n,'定位回复 #'+reply.n)))),
            h('h4',null,'人工评论（'+observer.length+'）'),
            observer.length>0 && h('ul',{className:'am-discussion-list'},...observer.map((note,i)=>h('li',{key:i},
              h('div',{className:'am-post-head'},h('strong',{className:'am-post-by'},'主持人'),timestamp(note.at, room.startedAt)),
              paragraph(note.text)))),
            paragraph('评论只留在本场，不发送给 Agent，也不进入综合或 TXT。','am-muted'),
            comments.length>=30
              ? paragraph('本场已达 30 条人工评论的上限。','am-muted')
              : h('form',{onSubmit:saveComment},h('label',{className:'am-field'},
                h('span',{className:'am-sr'},'给发言 #'+p.n+' 留评论'),h('textarea',{
                  value:draft,rows:2,maxLength:400,required:true,placeholder:'写一条仅主持人可见的评论',
                  onChange:e=>{const value=e.target.value;setDrafts(prev=>({...prev,[p.n]:value}));},
                })),
              h('div',null,h('button',{className:'am-button',type:'submit',disabled:disabled || !draft.trim()},'添加评论')))))));
      })));
  }
  function ideas() {
    return h(React.Fragment,null,
      h('div', { className:'am-controls-title' }, h('h3', null, '想法一览'), h('span',{className:'am-muted'},ideaRows.length+' 条原始记录')),
      paragraph('列出独立发言和子 Agent 备注。回复留在原发言下；这里不推断投票或采纳。','am-muted'),
      !ideaRows.length && paragraph('暂无可列入的想法。','am-muted'),
      !!ideaRows.length && h('div',{className:'am-card'},h('table',{className:'am-table'},
        h('caption',{className:'am-sr'},'想法与备注索引'),
        h('thead',null,h('tr',null,h('th',{scope:'col'},'想法 / 提出人'),h('th',{scope:'col'},'来源'))),
        h('tbody',null,...ideaRows.map(({kind,p},i)=>h('tr',{key:kind==='post'?'post-'+p.n:'note-'+i},
          h('td',null,h('details',{className:'am-details'},
            h('summary',null,excerpt(p.text,85)),paragraph(p.text)),
            h('div',{className:'am-row'},h('span',{className:'am-muted'},author(p.by)),timestamp(p.at, room.startedAt))),
          h('td',null,kind==='post'?link(p.n,'发言 #'+p.n):h('span',{className:'am-muted'},'Agent 备注'))))))));
  }
  function outcomes() {
    const synthesis = room.synthesis ?? {status:'not-ready'};
    const sections = synthesis.status==='done' ? synthesis.sections : null;
    const rawStatus = synthesis.status==='done' && !sections ? 'unknown' : synthesis.status;
    const [label, fallback] = SYNTHESIS[rawStatus] ?? SYNTHESIS.unknown;
    const canRetry = ['busy','failed'].includes(rawStatus) && room.status==='ended' && (synthesis.attempts??0)<2;
    const summary = room.summary;
    return h(React.Fragment,null,
      h('section',{ className:'am-card' },
        h('div',{ className:'am-stage' },h('span',{className:'am-stage-index','aria-hidden':true},'01'),h('h3',null,'阶段一 · 讨论证据')),
        h('div',{className:'am-row'},
          chip((PHASE[room.status] ?? '状态未知')+(room.incomplete?' · 记录不完整':''),room.status==='running'),
          h('span',{className:'am-muted'},posts.length+' 条发言 · '+notes.length+' 条备注')),
        posts.length>0 && h('div',{className:'am-sources'},h('span',{className:'am-muted'},'查看原文'),...posts.map(p=>link(p.n,'#'+p.n,{ 'aria-label':'定位发言 #'+p.n }))),
        summary && !notes.some(n=>n.by===summary.by && n.text===summary.text) && h('div', null,
          h('h4',null,'参会笔记 · '+author(summary.by)), 'at' in summary && timestamp(summary.at, room.startedAt), paragraph(summary.text)),
        !summary && !notes.length && paragraph(room.status==='summary'?'阶段一总结正在整理。':'没有阶段一文字总结；保留现有原始记录。','am-muted'),
        notes.length>0 && h('details',{className:'am-details'}, h('summary',null,'Agent 备注（'+notes.length+'）'),
          h('ul',{className:'am-discussion-list'}, ...notes.map((n,i)=>h('li',{key:i},
            h('div',{className:'am-post-head'},by(n.by),timestamp(n.at, room.startedAt)),paragraph(n.text)))))),
      h('section',{ className:'am-card' },
        h('div',{ className:'am-stage' },h('span',{className:'am-stage-index','aria-hidden':true},'02'),h('h3',null,'阶段二 · 主 Agent 综合')),
        h('div',{className:'am-row','aria-live':'polite'},chip(label,rawStatus==='queued'),
          rawStatus==='done' && Number.isFinite(synthesis.at) && timestamp(synthesis.at, room.startedAt)),
        paragraph(synthesis.detail || fallback,'am-muted'),
        synthesis.coverage?.mode==='partial' && paragraph('综合未收到全部逐字原文：完整 '+(synthesis.coverage.fullPosts?.length??0)
          +' 条，节选 '+(synthesis.coverage.excerptPosts?.length??0)+' 条，未纳入 '+(synthesis.coverage.omittedPosts?.length??0)
          +' 条。请在发言页或用 /meeting transcript 核对。','am-muted'),
        canRetry && h('div',null,button('重试阶段二',()=>void send({action:'retry-synthesis'}),disabled)),
        sections && h('div',{className:'am-outcomes'},...SECTIONS.map(([name,title])=>{
          const items=sections[name] ?? [];
          return h('section',{key:name},
            h('h4',null,title),
            !items.length && paragraph('未记录','am-muted'),
            !!items.length && h('ul',null,...items.map((item,i)=>h('li',{key:i},
              paragraph(name==='participants'?author(item.speaker)+'：'+item.point:item.text), refs(item.refs)))));
        }))));
  }
  function tabPanel(name,body) {
    const visible=tab===name;
    return h('div',{
      id:uid+'-content-'+name,role:'tabpanel','aria-labelledby':uid+'-tab-'+name,
      tabIndex:visible?0:-1,hidden:!visible,className:'am-body',
      style:!visible?{display:'none'}:undefined,
    },visible?body():null);
  }
  return h('div',{ref:frame},topTabs(),tabPanel('discussion',discussion),tabPanel('roundtable',()=>h(Roundtable,{room,floor,stale,uid,visit,author,send,disabled})),tabPanel('ideas',ideas),tabPanel('outcome',outcomes));
}
function apply(ctx) {
  // The namespace only exists after $mount. Request explicit Cordis access
  // in a nested fiber instead of adding a startup-time circular injection.
  const remoteReady = ctx.remote.$mount(remoteContribution).then(
    () => new Promise(resolve => ctx.inject(['remote', 'remote.' + service], scope => {
      resolve({ api: scope.remote[service] });
    })),
  ).catch(error => ({ error }));
  function Pane({ sessionId, useTabInfo }) {
    const visible = useTabInfo().tab.visible;
    const [snapshot, setSnapshot] = React.useState(null);
    const [err, setErr] = React.useState('');
    const [pollError, setPollError] = React.useState('');
    const [now, setNow] = React.useState(Date.now());
    const [pending, setPending] = React.useState(false);
    const [topic, setTopic] = React.useState('');
    const [count, setCount] = React.useState(3);
    const [seconds, setSeconds] = React.useState(300);
    const [warning, setWarning] = React.useState(30);
    const [replace, setReplace] = React.useState(false);
    const [continuous, setContinuous] = React.useState(true);
    const [adjustSeconds, setAdjustSeconds] = React.useState(300);
    const [adjustWarning, setAdjustWarning] = React.useState(30);
    const revision = React.useRef(0);
    const inflight = React.useRef(false);
    React.useEffect(() => {
      if (!visible) return;
      let live = true; let next;
      const poll = async () => {
        const seq = revision.current;
        try {
          const { api, error } = await remoteReady;
          if (error) throw error;
          if (!live) return;
          const res = await api.snapshot(sessionId);
          if (!res.ok) throw new Error(res.error.message);
          if (live && revision.current === seq) {
            setSnapshot({ ...res.value, received:Date.now(), forSession:sessionId }); setPollError('');
          }
        } catch (e) {
          if (live && revision.current === seq) setPollError(textError(e));
        } finally { if (live) next = setTimeout(poll, 1000); }
      };
      void poll();
      const ticker = setInterval(() => setNow(Date.now()), 250);
      return () => { live = false; clearTimeout(next); clearInterval(ticker); };
    }, [sessionId, visible]);
    const send = async action => {
      if (inflight.current) return;
      inflight.current = true;
      ++revision.current;
      setPending(true); setErr('');
      try {
        const { api, error } = await remoteReady;
        if (error) throw error;
        const res = await api.control(sessionId, action);
        if (!res.ok) throw new Error(res.error.message);
        ++revision.current;
        setSnapshot({ ...res.value, received:Date.now(), forSession:sessionId });
        setPollError(''); if (action.action==='start') setReplace(false);
        return true;
      } catch (e) { setErr(textError(e)); return false; }
      finally { inflight.current = false; setPending(false); }
    };
    const current = snapshot?.forSession===sessionId ? snapshot:null;
    const room = current?.room ?? null;
    const roundInfo = room?.discussion;
    const active = room && ['starting','running','summary'].includes(room.status);
    const ticking = room && ['starting','running'].includes(room.status);
    const left = ticking ? Math.max(0,Math.ceil((room.deadline-current.serverNow-Math.max(0,now-current.received))/1000)) : 0;
    const warningActive = Boolean(ticking && room.warning>0 && left<=room.warning);
    const roster = new Map(room?.workers.map(w=>[w.id,w]));
    const author = id => roster.get(id)?.name ?? id;
    const floor = !pollError && room?.status==='running' && room.floor
      && room.floor.until>current.serverNow+Math.max(0,now-current.received) && left>0 ? room.floor : null;
    const number = (label, value, change, min, max) => h('label',{ className:'am-field' },
      h('span',{className:'am-muted'},label),h('input',{ type:'number',min,max,step:1,value,required:true,
        onChange:e=>change(e.target.value===''?'':e.target.valueAsNumber) }));
    const disabled = pending || Boolean(pollError);
    const synthPending = room && ['queued','unknown'].includes(room.synthesis?.status);
    const startForm = () => h('form',{
      className:'am-card', onSubmit:e=>{
        e.preventDefault(); void send({action:'start',topic,count,seconds,warning,replace,continuous}); },
    },
      !room && h('h3',null,'新会议'),
      paragraph('独立 DSH 子 Agent 讨论，主 Agent 不参与发言。正常结束会交主 Agent 综合一次。开会和综合使用当前会话的模型配置。','am-muted'),
      h('label',{className:'am-field'}, h('span',{className:'am-muted'},'议题'), h('textarea',{
        value:topic,rows:3,maxLength:1200,required:true,placeholder:'例如：先上线哪一种方案？',onChange:e=>setTopic(e.target.value),
      })),
      h('div',{className:'am-fields'},number('子 Agent 数',count,setCount,2,10),number('时长（秒）',seconds,setSeconds,30,3600),
        number('提前提醒（秒，0 为关闭）',warning,setWarning,0,Math.max(0,Number(seconds)-1))),
      h('label',{className:'am-check'},h('input',{type:'checkbox',checked:continuous,
        onChange:e=>setContinuous(e.target.checked)}),
        h('span',null,'连续讨论',h('br'),h('span',{className:'am-muted'},
          '有空闲席位时自动继续多轮，会增加模型调用；仍受倒计时和讨论上限限制。'))),
      synthPending && paragraph('上一场的综合尚未确认结束，暂不能覆盖。','am-muted'),
      room && h('label',{className:'am-check'},h('input',{type:'checkbox',checked:replace,disabled:synthPending,onChange:e=>setReplace(e.target.checked)}),
        '已导出上一场，允许覆盖'),
      h('div',null,h('button',{
        type:'submit',className:'am-button','data-tone':'primary',disabled:disabled || synthPending || !topic.trim() || Boolean(room && !replace),
      },pending?'正在开始…':'开始会议')));
    return h('section',{ 'aria-label':'Agent 会议',className:'am-room' },
      h('style',null,STYLE),
      h('header',{className:'am-top'},h('div',{className:'am-top-title'},glyph(),h('h2',null,'Agent 会议')),
        room && button('导出 TXT',()=>save(room),false)),
      room && paragraph(room.topic,'am-topic'),
      pollError && h('p',{role:'alert',className:'am-error'},(room?'已断开；以下为最后一份快照，实时状态未知。':'无法连接本机 DSH Host。')+' '+pollError),
      err && h('p',{role:'alert',className:'am-error'},err),
      !current && !pollError && h('div',{className:'am-body',role:'status'},paragraph('正在连接本机 DSH Host…','am-muted')),
      current && !room && h('div',{className:'am-body'},startForm()),
      room && h('div',{className:'am-controls'},
        h('div',{className:'am-controls-title'},h('div',{className:'am-row'},
          chip((PHASE[room.status] ?? '状态未知')+(room.incomplete?' · 不完整':''),Boolean(ticking && !pollError)),
          ticking && !pollError && h('span',{className:'am-clock','aria-label':'剩余时间 '+left+' 秒'},clock(left))),
          warningActive && !pollError && h('span',{role:'status',className:'am-muted'},'即将到时')),
        roundInfo && !pollError && h('div',{className:'am-row','aria-live':'polite'},
          chip(roundInfo.mode==='continuous'?'连续讨论':'手动延续'),
          roundInfo.mode==='continuous' && Number.isSafeInteger(roundInfo.round) && roundInfo.round>0 && h('span',{className:'am-muted'},
            '第 '+roundInfo.round+' / '+roundInfo.maxRounds+' 轮'),
          h('span',{className:'am-muted'},DISCUSSION[roundInfo.status]??'讨论状态未知')),
        roundInfo && !pollError && h('details',{className:'am-details'},
          h('summary',null,'轮次与停止条件'),
          roundInfo.reason && paragraph(roundInfo.reason,'am-muted'),
          roundInfo.mode==='continuous' && paragraph('每席最多 '+roundInfo.maxPerAgent+' 条，整场最多 '+roundInfo.maxPosts+' 条；'
            +'自动延续 '+roundInfo.autoTurns+' 次（不等于已提交发言）。','am-muted'),
          roundInfo.mode==='manual' && paragraph('不会自动续轮，可以手动「继续讨论」或发送主持提示。','am-muted')),
        !pollError && paragraph('已用 '+clock(Math.floor(Math.max(0,(room.phaseAt??room.endedAt??(current.serverNow+Math.max(0,now-current.received)))-room.startedAt)/1000)),'am-muted'),
        active && h('div',{className:'am-floor','aria-live':'polite'},
          floor && h('span',{className:'am-live-quiet','aria-hidden':true}),
          pollError?'当前发言人：状态未知':floor
            ? '当前发言：'+author(floor.by)+' · 已获发言权'
            : room.status==='summary'?'发言已停止，正在整理记录':'当前无人持有发言权'),
        ticking && h('div',{className:'am-queue', 'aria-label':'候场队列'},
          h('span',{className:'am-muted'},'举手队列'),
          ...(!pollError?room.queue:[]).map((q,i)=>h('span',{className:'am-muted',key:q.by},(i+1)+'. '+author(q.by)+(q.replyTo != null&&room.posts.some(p=>p.n===q.replyTo)?' 回复 #'+q.replyTo:''))),
          pollError?h('span',{className:'am-muted'},'状态未知'):room.queue.length===0&&h('span',{className:'am-muted'},
            floor?'无人排队；仍有席位持麦':room.status==='running'
              ? roundInfo?.mode==='continuous'&&['opening','rotating','waiting'].includes(roundInfo.status)
                ? '无人排队，等待下一次真实发言' : '无人排队，等待回复或主持提示'
              : '暂无')),
        active && h('div',{className:'am-row'},
          ticking && button('结束并整理总结',()=>void send({action:'finish'}),disabled,'primary'),
          room.status==='running' && button('继续讨论',()=>void send({action:'continue'}),disabled||(room.hostPrompts?.length??0)>=8),
          ticking && button('跳过当前发言',()=>void send({action:'skip'}),disabled || !floor),
          button('叫停（不生成总结）',()=>void send({action:'abort'}),disabled)),
        ticking && h('details',{className:'am-details'},h('summary',{
          onClick:e=>{if (!e.currentTarget.parentElement.open) {setAdjustSeconds(Math.max(30,left));setAdjustWarning(Math.min(room.warning,Math.max(30,left)-1));}},
        },'调整倒计时'),
          h('form',{className:'am-card',onSubmit:e=>{e.preventDefault();void send({action:'timer',seconds:adjustSeconds,warning:adjustWarning});}},
            h('div',{className:'am-fields'},number('从现在起剩余秒数',adjustSeconds,setAdjustSeconds,30,3600),
              number('提前提醒秒数',adjustWarning,setAdjustWarning,0,Math.max(0,Number(adjustSeconds)-1))),
            h('div',null,h('button',{type:'submit',className:'am-button',disabled},'应用倒计时'))))),
      room && h(EvidenceViews,{key:room.id,room,send,disabled,floor,stale:Boolean(pollError)}),
      room && h('div',{className:'am-body'},
        h('details',{className:'am-card am-details'},h('summary',null,'参会名单（'+room.workers.length+'）'),
          h('ul',{className:'am-log'},...room.workers.map(w=>h('li',{key:w.id},
            h('strong',{title:w.id},w.name),h('span',{className:'am-muted'},w.role+' · '+w.status))))),
        h('details',{className:'am-card am-details'},h('summary',null,'会议状态记录'),
          h('ol',{className:'am-log'},...room.events.map((e,i)=>h('li',{key:i},timestamp(e.at, room.startedAt),e.text)))),
        !active && h('details',{className:'am-card am-details'},h('summary',null,'新开会议'),startForm())));
  }
  ctx.effect(() => ctx.sidebarRightTabs.register({
    id, kind:tabKind, title:()=>'Agent 会议',
    guide:[{ id:'open', order:80, title:()=>'Agent 会议', description:()=>'打开主持控制、发言、圆桌、想法和成果' }],
  }), 'meeting tab');
  ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
    name:'sidebar.right.pane.tab',key:id,
  },Pane)), 'meeting pane');
  ctx.effect(() => ctx.commandUi.register({
    name:'meeting-panel',label:()=>'Agent 会议面板',description:()=>'在右栏打开 Agent 会议',
    available:() => true, ui:{kind:'action',run:()=>ctx.sidebarRight.openTab(tabKind)},
  }), 'meeting opener');
}
