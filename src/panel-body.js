const h = React.createElement;
const PHASE = { starting:'启动中', running:'讨论中', summary:'阶段一总结中', ended:'讨论已结束', aborted:'已叫停', failed:'启动失败' };
const DISCUSSION = {
  opening:'首轮发言阶段', rotating:'正在分配下一轮', waiting:'等待实际发言',
  insufficient:'可用席位不足', stopped:'讨论已停止',
};
const SYNTHESIS = {
  'not-ready':['等待阶段一','讨论证据尚未就绪。'],
  busy:['主会话忙','这次没有提交综合请求，请等主会话空闲后重试。'],
  queued:['已提交','主模型 的综合请求已提交，等待结果。'],
  failed:['生成失败','原文已保留。'],
  done:['已生成','引用和发言归属已校验，可回看原文；不代表核实了外部事实。'],
  unknown:['状态未知','尚未确认主模型 的综合请求是否结束，不重复提交。'],
};
const TABS = [['discussion','发言'],['roundtable','圆桌'],['ideas','想法'],['outcome','成果']];
const SECTIONS = [['participants','各方观点'],['consensus','共识'],['dissent','分歧'],['open','待确认'],['actions','行动建议']];
const paths={
  decision:'M12 21V9m0 5-7-7m0 0v5m0-5h5M12 9l6-6m0 0h-5m5 0v5',
  brainstorm:'M9 17h6M10 21h4M8 14c-5-5-1-11 4-11s9 6 4 11M2 10h1m18 0h1M4 3l1 1m15-1-1 1',
  review:'M12 3l8 3v5q0 6-8 10-8-4-8-10V6zM8.5 11.5l2.5 2.5 5-5',
  classic:'M7 9h10M7 13h6M4 4h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-5 3v-3H3V5z',
  go:'M4 12h16m-7-7 7 7-7 7',
  done:'M5 12l5 5L20 7',
  action:'M5 5h14v16H5zM9 3h6v4H9zm0 9h6m-6 4h4',
  people:'M9 4a3 3 0 1 0 .01 0M2 20v-2a7 5 0 0 1 14 0v2m0-15a3 3 0 0 1 0 6m2 3q4 1 4 6',
  time:'M12 3a9 9 0 1 0 .01 0M12 7v5l3 2',
  copy:'M8 8h12v13H8zM4 16V3h12',
  meeting:'M4 5h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM19 9q3 0 3 3v5h-2v4l-5-3h-3M6 10h6',
};
const icon=(name,size=17)=>h('svg',{'aria-hidden':true,width:size,height:size,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.75,strokeLinecap:'round',strokeLinejoin:'round'},
  h('path',{d:paths[name]}));
function Steps({room}){
  const isLive=['starting','running'].includes(room?.status);
  const category={proposal:1,explore:1,review:2,combine:2,revision:3};
  const step=category[room?.discussion.stage]??0;
  return h('ol',{className:'am-steps','aria-label':'讨论流程'},...['发散','互评','收束','成果'].map((title,i)=>{
    const done=i===3?room?.synthesis.status==='done':room?.posts.some(p=>category[p.stage]===i+1)&&(step>i+1||!isLive);
    const live=isLive?step===i+1:room?.synthesis.status==='queued'&&i===3;
    return h('li',{key:title,'data-state':done?'done':live?'live':'next','aria-current':live?'step':undefined},
      h('span',null,done?icon('done',13):i+1),title);
  }));
}
function CopyBrief({room,handoff=false}){
  const [message,setMessage]=React.useState('');
  async function copy(){
    try{await navigator.clipboard.writeText(handoff?handoffText(room):resultText(room));setMessage(handoff?'已复制执行任务':'已复制');}
    catch{setMessage('复制受限，请导出 MD');}
  }
  return h('button',{type:'button',className:'am-button',onClick:copy,'aria-live':'polite',
    title:handoff?'复制包含清单、验收要求和发言依据的任务，粘贴到主会话后可继续推进':'复制会议简报'},
    icon(handoff?'action':'copy',14),message||(handoff?'复制执行任务':'复制成果'));
}
function Task({p}){
  return p.next_step&&h('div',{className:'am-task'},
    h('div',null,h('b',null,'第一步'),p.next_step),
    h('div',null,h('b',null,'验收'),p.success));
}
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
function save(room,md=false) {
  const url = URL.createObjectURL(new Blob(['\ufeff', md?exportMarkdown(room):exportText(room)], { type:md?'text/markdown;charset=utf-8':'text/plain;charset=utf-8' }));
  // The native client calls the browser's download path; no workspace access.
  const a = document.createElement('a');
  a.href = url; a.download = 'DSH会议-' + room.id.slice(0,8) + (md?'.md':'.txt'); a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function textError(e) { return String(e?.message ?? e).slice(0, 350); }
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
  React.useEffect(()=>{
    top.current?.scrollIntoView({block:'start',behavior:'instant'});
  },[]);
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
    :room.discussion?.mode==='guided'&&room.status==='running'?(w.waiting?['rest','已交 '+w.posted]:['floor',stages[w.stage]??'准备中'])
    :queued.has(w.id)?['queue','候场 '+queued.get(w.id)]
    :['rest',['ended','aborted','failed'].includes(room.status)?'会议已结束':w.status||'未就绪'];
  const memberName=w=>room.format?author(w.id):w.name||author(w.id);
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
        button('缩小',()=>setZoom(z=>Math.max(75,z-25)),zoom<=75),
        button(zoom===100?'适应窗口':zoom+'% · 复位',()=>setZoom(100),zoom===100),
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
        (!room.discussion||room.endedAt)&&h(RoundtableHost,{room,send,disabled}),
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
    paragraph(room.discussion?.mode==='guided'?'下一轮和综合时可读，最后一轮提交的提示可能仅进入综合。':'补充提示将送到各席，不会改变当前发言人。','am-muted'),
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
  const [tab, setTab] = React.useState(room.endedAt?'outcome':'discussion');
  const [filter,setFilter]=React.useState('all');
  const [search,setSearch]=React.useState('');
  React.useEffect(()=>{
    if(room.endedAt) {
      setTab('outcome');
      frame.current?.closest('.am-room')?.scrollTo({top:0});
    }
  },[room.endedAt]);
  const [thread, setThread] = React.useState(null);
  const [drafts, setDrafts] = React.useState({});
  const [jump, setJump] = React.useState(null);
  const [highlight, setHighlight] = React.useState(null);
  const frame = React.useRef(null);
  const roster = new Map(room.workers.map(w => [w.id, w]));
  const author = id => roster.get(id)?.role ?? id ?? '未知成员';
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
    setSearch('');setFilter('all');setTab('discussion'); setJump({ n }); setHighlight(n);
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
    ...posts.filter(p => !postIndex.has(p.replyTo)||p.stage==='revision').map(p => ({kind:'post',p})),
    ...notes.map(p => ({kind:'note',p})),
  ];
  const threads=room.discussion.mode==='guided'?proposalThreads(posts):null;
  function topTabs() {
    const counts = {discussion:posts.length,ideas:threads?.length??ideaRows.length};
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
    const filtered=posts.filter(p=>(filter==='all'||p.stage===filter)&&
      [p.text,p.next_step,p.success,author(p.by),'#'+p.n].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
    return h(React.Fragment,null,
      posts.length>0&&h('div',{className:'am-row am-search'},
        h('input',{type:'search',value:search,placeholder:'搜索角色或内容','aria-label':'搜索发言',onChange:e=>setSearch(e.target.value)}),
        room.discussion.mode==='guided'&&h('select',{value:filter,'aria-label':'筛选阶段',onChange:e=>setFilter(e.target.value)},
          h('option',{value:'all'},'全部阶段'),...Object.entries(stages).map(([key,title])=>h('option',{key,value:key},title))),
        link(posts.at(-1).n,'最新')),
      !filtered.length && paragraph(posts.length?'没有匹配的提交。':room.endedAt?'本场没有收到发言。':'等待独立提案…','am-muted'),
      h('ol',{ className:'am-stream' }, ...filtered.map(p => {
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
            h('div',{ className:'am-row' }, h('span',{className:'am-avatar','data-index':room.workers.findIndex(w=>w.id===p.by)%4},author(p.by).slice(0,1)),
              by(p.by), h('span',{className:'am-id'},'#'+p.n),
              p.stage&&h('span',{className:'am-muted'},'第 '+p.round+' 轮 · '+stages[p.stage])),
            timestamp(p.at, room.startedAt)),
          target && link(target.n,'回复 #'+target.n+' '+author(target.by)+'：'+excerpt(target.text,48),
            { 'data-back':true,'aria-label':'定位被回复的发言 #'+target.n+' '+author(target.by) }),
          p.replyTo != null && !target && paragraph('未找到被回复的发言。','am-muted'),
          paragraph(p.text),h(Task,{p}),
          p.sourceIds?.length>0&&h(Links,{sources:room.research.sources.filter(s=>p.sourceIds.includes(s.id))}),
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
    if(threads){
      const step=(title,p)=>h('div',{className:'am-thread-step',key:p.n},
        h('div',{className:'am-row'},h('b',null,title),link(p.n)),paragraph(p.text),h(Task,{p}));
      return h(React.Fragment,null,h('h3',null,'提案如何演变'),
        !threads.length&&paragraph('收到提案后，可在这里对照原始想法与后续修订。','am-muted'),
        ...threads.map(({proposal,branch})=>
          h('section',{className:'am-card am-thread',key:proposal.n},
            h('h3',null,author(proposal.by)+' · '+(1+branch.length)+' 条'),step(stages[proposal.stage],proposal),
            branch.length>3&&h('details',{className:'am-details'},h('summary',null,'展开中间 '+(branch.length-3)+' 条演变'),
              ...branch.slice(0,-3).map(p=>step(stages[p.stage]+' · '+author(p.by),p))),
            ...branch.slice(-3).map(p=>step(stages[p.stage]+' · '+author(p.by),p)))));
    }
    return h(React.Fragment,null,
      h('div', { className:'am-controls-title' }, h('h3', null, '想法一览'), h('span',{className:'am-muted'},ideaRows.length+' 条原始记录')),
      paragraph('按提交顺序对照初始提案、修订和笔记。','am-muted'),
      !ideaRows.length && paragraph('暂无可列入的想法。','am-muted'),
      !!ideaRows.length && h('div',{className:'am-card'},h('table',{className:'am-table'},
        h('caption',{className:'am-sr'},'想法与备注索引'),
        h('thead',null,h('tr',null,h('th',{scope:'col'},'想法 / 提出人'),h('th',{scope:'col'},'来源'))),
        h('tbody',null,...ideaRows.map(({kind,p},i)=>h('tr',{key:kind==='post'?'post-'+p.n:'note-'+i},
          h('td',null,h('details',{className:'am-details'},
            h('summary',null,excerpt(p.text,85)),paragraph(p.text),h(Task,{p})),
            h('div',{className:'am-row'},h('span',{className:'am-muted'},author(p.by)+(p.stage?' · '+stages[p.stage]:'')),timestamp(p.at, room.startedAt))),
          h('td',null,kind==='post'?link(p.n,'发言 #'+p.n):h('span',{className:'am-muted'},'Agent 备注'))))))));
  }
  function outcomes() {
    const synth=room.synthesis;
    const s=synth.status==='done'?synth.sections:null;
    const retry=['busy','failed'].includes(synth.status)&&room.status==='ended'&&synth.attempts<2;
    const coverage=synth.coverage;
    const fallback=synth.status==='not-ready'?(room.endedAt?'本场没有发起综合。':'正常结束后，主会话的模型会根据本场记录生成简报。'):SYNTHESIS[synth.status]?.[1];
    const sourceList=contributions(room);
    return h(React.Fragment,null,
      h('div',{className:'am-controls-title'},
        h('h3',null,s?'会议简报':'当前成果'),
        !!posts.length&&h('div',{className:'am-row'},h(CopyBrief,{room,key:synth.status}),
          !!s?.actions.length&&h(CopyBrief,{room,handoff:true}))),
      coverage?.mode==='partial'&&h('details',{className:'am-card am-details'},
        h('summary',null,'仅综合部分材料 · '+coverage.fullPosts.length+' 条全文'),
        ...[['节选',coverage.excerptPosts],['未纳入',coverage.omittedPosts]].map(([title,ids])=>
          h('div',{key:title,className:'am-sources'},title+' '+ids.length+' 条',...ids.map(n=>link(n)))),
        !!coverage.hostPromptsOmitted.length&&paragraph('未纳入的主持补充 '+coverage.hostPromptsOmitted.join('、'))),
      s?.decision&&h('section',{className:'am-answer'},
        h('h4',null,icon('decision'),'优先建议'),paragraph(s.decision.text),refs(s.decision.refs)),
      !s&&h('div',{className:'am-card',role:'status'},
        h('h4',null,synth.status==='queued'?'正在综合…':synth.status==='not-ready'?'尚无综合结论':SYNTHESIS[synth.status]?.[0]),
        paragraph(synth.detail||fallback,'am-muted'),
        retry&&h('div',null,button('重试综合',()=>void send({action:'retry-synthesis'}),disabled))),
      !s&&!!sourceList.length&&h('section',{className:'am-outcomes'},h('h4',null,'各席最新提交'),
        ...sourceList.map(p=>h('article',{className:'am-post',key:p.n},
          h('div',{className:'am-row'},by(p.by),link(p.n)),paragraph(p.text),h(Task,{p})))),
      s&&!!s.actions.length&&h('section',{className:'am-outcomes'},
        h('h3',null,'行动清单 · '+s.actions.length),
        ...s.actions.map((item,i)=>h('article',{key:i,className:'am-action'},
          h('span',{className:'am-num'},i+1),
          h('div',null,item.owner&&h('h4',null,item.owner),paragraph(item.text),
            item.success&&h('p',{className:'am-accept'},icon('done',14),'验收 · '+item.success),refs(item.refs))))),
      s&&SECTIONS.filter(([key])=>key!=='actions'&&s[key]?.length).map(([key,title])=>
        h('details',{key,className:'am-card am-details',open:key!=='participants'},
          h('summary',null,title+' · '+s[key].length),
          ...s[key].map((item,i)=>h('div',{key:i},key==='participants'&&by(item.speaker),paragraph(item.point??item.text),refs(item.refs))))),
      s&&paragraph('已核对编号与作者。建议和验收条件仍需实际验证。','am-muted'),
      !!notes.length&&h('details',{className:'am-card am-details'},h('summary',null,'参会笔记 · '+notes.length),
        ...notes.map(n=>h('div',{key:n.by},by(n.by),paragraph(n.text)))));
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
const routeKey=route=>route?JSON.stringify([route.provider,route.model]):'';
function TeamSettings({count,team,setTeam,catalog,refresh}){
  const models=catalog.models;
  const keys=Array.from({length:Math.min(10,Math.max(0,count))},(_,i)=>i);
  const pick=(key,label)=>{
    const current=routeKey(team[key]);
    return h('label',{className:'am-pick',key},h('span',null,label),
      h('select',{'aria-label':label,value:current,onChange:e=>{
        const route=models.find(m=>routeKey(m)===e.target.value);
        setTeam({...team,[key]:route?{provider:route.provider,model:route.model}:null});
      }},
        h('option',{value:''},'跟随主会话'+(catalog.current?' · '+catalog.current.model:'')),
        current&&!models.some(m=>routeKey(m)===current)&&h('option',{value:current},team[key].model+' · 待核对'),
        ...models.map(m=>h('option',{value:routeKey(m),key:routeKey(m)},m.providerName+' / '+m.model))));
  };
  const custom=keys.filter(k=>team[k]).length;
  return h('details',{className:'am-details am-team',onToggle:e=>{if(e.target.open&&!models.length&&!catalog.busy)refresh();}},
    h('summary',null,'组队选模型 · '+(custom||team.chair?custom+' 席指定'+(team.chair?'，指定综合模型':''):'跟随主会话')),
    h('div',{className:'am-settings'},
      ...keys.map(i=>pick(i,'席位 '+(i+1))),pick('chair','会后综合'),
      catalog.error&&paragraph(catalog.error,'am-muted'),
      !!catalog.unavailable&&paragraph(catalog.unavailable+' 个供应商目录暂未返回。','am-muted'),
      h('div',{className:'am-row'},button(catalog.busy?'正在读取…':'刷新目录',refresh,catalog.busy),
        button('全部跟随',()=>setTeam({}),!custom&&!team.chair))));
}
const usageLabel=u=>!u?.reported?'未回报用量':u.total.toLocaleString('zh-CN')+' tokens'+(u.reported<u.responses?' · 部分回报':'');
function Meter({room}){
  const {usage,research}=room;
  if(!usage)return null;
  const row=(label,route,u)=>h('li',{key:label},
    h('strong',null,label),h('span',{className:'am-muted'},route?route.provider+' / '+route.model:'主会话'),
    h('span',null,usageLabel(u)));
  return h('details',{className:'am-details'},
    h('summary',null,'模型与用量 · '+usageLabel(usage)+(room.web?' · 联网 '+research.requests+' 次':'')),
    h('div',{className:'am-settings'},
      h('ul',{className:'am-log'},...room.workers.map((w,i)=>row((i+1)+' '+w.role,w.route,w.usage)),row('会后综合',room.chair,room.chairUsage)),
      paragraph('回报 '+usage.reported+'/'+usage.responses+' · 输入 '+usage.input+' · 输出 '+usage.output+' · 缓存读 / 写 '+usage.cacheRead+' / '+usage.cacheWrite+'。总数采用 DSH 回报，缓存不重复累加。未回报及搜索费用另计。','am-muted'),
      room.web&&paragraph('搜索复用 '+research.hits+' 次 · 失败 '+research.failures+' 次 · '+research.sources.length+' 个来源','am-muted'),
      room.web&&h(Links,{sources:research.sources})));
}
function Links({sources}){
  return h('div',{className:'am-links'},...sources.map(s=>h('a',{key:s.id,href:s.url,rel:'noopener noreferrer',target:'_blank',title:s.snippet},
    s.id+' · '+s.title)));
}
function LiveHUD({room,left,roundInfo,author,ticking,warningActive,pollError}){
  const workers=room.workers??[];
  const pct=ticking?Math.max(0,Math.min(100,Math.round((1-left/Math.max(1,(room.deadline-room.startedAt)/1000))*100))):100;
  const phase=room.discussion?.mode==='guided'?(stages[roundInfo?.stage]??'准备中'):(room.floor?'正在发言':'等待下一席');
  const nodes=workers.map((w,i)=>{
    const live=room.floor?.by===w.id;
    const complete=w.status==='已离开'?'离开':live?'发言中':w.completed===w.round?'已提交':w.status==='就绪'?'思考中':'启动中';
    return h('div',{key:w.id,className:'am-hud-seat','data-live':live},
      h('i',{className:'am-hud-avatar','data-index':i%4},String(w.role||'席').slice(0,1)),
      h('div',null,h('b',null,w.role||author(w.id)),h('span',null,complete+' · '+(w.posted??0)+' 条')));
  });
  return h('section',{className:'am-hud','aria-label':'会议实时态势'},
    h('div',{className:'am-hud-grid'},
      h('div',{className:'am-hud-kicker'},h('span',{className:'am-signal'}),pollError?'连接中断':'LIVE · AGENT MESH'),
      h('strong',{className:'am-hud-phase'},phase),
      h('div',{className:'am-hud-countdown','data-warn':warningActive},clock(left)),
      h('div',{className:'am-hud-label'},ticking?'时间轴推进中 · '+(roundInfo?.round?('第 '+roundInfo.round+' 轮'):'等待席位'):'会议已结束'),
      h('div',{className:'am-hud-ring','style':{background:'conic-gradient(var(--am-accent) '+pct+'%,color-mix(in srgb,var(--am-accent) 10%,transparent) 0)'}},
        h('div',{className:'am-hud-ring-core'},h('b',null,room.posts.length),h('span',null,'条发言')))),
    h('div',{className:'am-hud-seats'},...nodes),
    h('div',{className:'am-hud-foot'},
      h('span',null,'回应 '+room.metrics.replies),
      h('span',null,'活跃席位 '+room.metrics.speakers+'/'+workers.length),
      h('span',null,room.web?'联网已开':'联网关闭')));
}
function apply(ctx) {
  // The namespace only exists after $mount. Request explicit Cordis access
  // in a nested fiber instead of adding a startup-time circular injection.
  const remoteReady = ctx.remote.$mount(remoteContribution).then(
    () => new Promise(resolve => ctx.inject(['remote', 'remote.' + service], scope => {
      resolve({ api: scope.remote[service] });
    })),
  ).catch(error => ({ error }));
  function Pane(props) {return h(SessionPane,{...props,key:props.sessionId});}
  function SessionPane({ sessionId, useTabInfo }) {
    const visible = useTabInfo().tab.visible;
    const [snapshot, setSnapshot] = React.useState(null);
    const [err, setErr] = React.useState('');
    const [pollError, setPollError] = React.useState('');
    const [now, setNow] = React.useState(Date.now());
    const [pending, setPending] = React.useState(false);
    const [format,setFormat]=React.useState('decision');
    const [topic, setTopic] = React.useState('');
    const [count, setCount] = React.useState(3);
    const [seconds, setSeconds] = React.useState(300);
    const [warning, setWarning] = React.useState(30);
    const [replace, setReplace] = React.useState(false);
    const [team,setTeam]=React.useState({});
    const [web,setWeb]=React.useState(false);
    const [tempo,setTempo]=React.useState('steady');
    const [catalog,setCatalog]=React.useState({models:[]});
    const refresh=async()=>{
      setCatalog(prev=>({...prev,busy:true}));
      try{
        const {api,error}=await remoteReady;
        if(error)throw error;
        const res=await api.catalog(sessionId);
        if(!res.ok)throw Error(res.error.message);
        setCatalog(res.value);
      }catch(e){setCatalog({models:[],error:textError(e)});}
    };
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
      const ticker = setInterval(() => setNow(Date.now()), 1000);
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
    const author = id => roster.get(id)?.role ?? id;
    const floor = !pollError && room?.status==='running' && room.floor
      && room.floor.until>current.serverNow+Math.max(0,now-current.received) && left>0 ? room.floor : null;
    const number = (label, value, change, min, max) => h('label',{ className:'am-field' },
      h('span',{className:'am-muted'},label),h('input',{ type:'number',min,max,step:1,value,required:true,
        onChange:e=>change(e.target.value===''?'':e.target.valueAsNumber) }));
    const disabled = pending || Boolean(pollError);
    const synthPending = room && ['queued','unknown'].includes(room.synthesis?.status);
    const guided=roundInfo?.mode==='guided';
    const startForm = () => h('form',{
      className:'am-compose', onSubmit:e=>{
        e.preventDefault(); void send({action:'start',format,topic,count,seconds,warning,replace,continuous,tempo,web,
          team:Array.from({length:count},(_,i)=>team[i]??null),chair:team.chair??null}); },
    },
      h('div',{className:'am-intro'},
        h('div',{className:'am-row'},h('span',{className:'am-mark'},icon('meeting',23)),h('h2',null,'发起讨论')),
        paragraph('写下问题，让不同视角一起推敲。','am-muted')),
      h('div',{className:'am-modes',role:'group','aria-label':'选择讨论形式'},
        ...Object.entries(formats).map(([key,{name}])=>h('button',{key,type:'button','aria-pressed':key===format,
          onClick:()=>setFormat(key)},icon(key,20),name))),
      h('div',{className:'am-purpose',role:'status'},icon('go',15),formats[format].goal),
      h('label',{className:'am-field am-agenda'},
        h('span',{className:'am-controls-title'},h('strong',null,'讨论议题'),h('span',{className:'am-muted'},topic.length+' / 1200')),
        h('textarea',{value:topic,rows:5,maxLength:1200,required:true,placeholder:formats[format].hint,
          onKeyDown:e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.nativeEvent.isComposing){
            e.preventDefault();const form=e.currentTarget.form;
            if(!form.querySelector('button[type=submit]').disabled)form.requestSubmit();
          }},onChange:e=>setTopic(e.target.value)})),
      h('div',{className:'am-plan'},
        h('div',{className:'am-controls-title'},
          h('div',{className:'am-row'},icon('people'),h('strong',null,count+' 位 Agent'),icon('time'),h('span',null,(seconds%60===0?seconds/60+' 分钟':seconds+' 秒'))),
          h('span',{className:'am-muted'},format==='classic'&&!continuous?'手动控场':'到时收束')),
        format!=='classic'&&h(Steps,{}),
        h('details',{className:'am-details'},
          h('summary',null,'调整人数与计时'),
          h('div',{className:'am-fields'},number('Agent 人数',count,setCount,2,10),number('时长（秒）',seconds,v=>{setSeconds(v);if(v>=30&&warning>=v)setWarning(0);},30,3600),
            number('提前提醒（秒）',warning,setWarning,0,Math.max(0,Number(seconds)-1)))),
        (format!=='classic'||continuous)&&h('div',{className:'am-pace'},
          ...Object.entries(tempos).map(([k,v])=>h('button',{type:'button',key:k,'aria-pressed':tempo===k,onClick:()=>setTempo(k)},v.label))),
        (format!=='classic'||continuous)&&paragraph('目标约每 '+(format==='classic'?tempos[tempo].seconds:Math.min(tempos[tempo].seconds,Math.floor(seconds/5)))+' 秒轮转一遍，按响应速度调整。轮转越密集，用量越高。','am-muted'),
        h(TeamSettings,{count,team,setTeam,catalog,refresh}),
        h('label',{className:'am-check'},h('input',{type:'checkbox',checked:web,onChange:e=>setWeb(e.target.checked)}),'允许各席用 DSH 联网查证'),
        web&&paragraph('检索词会发送给 DSH 配置的搜索服务，可能产生额外费用。请勿输入敏感议题。','am-muted')),
      format==='classic'&&h('label',{className:'am-check'},h('input',{type:'checkbox',checked:continuous,
        onChange:e=>setContinuous(e.target.checked)}),'自动轮换发言，持续到计时结束'),
      synthPending && paragraph('上一场仍在综合，请稍候。','am-muted'),
      room && h('label',{className:'am-check'},h('input',{type:'checkbox',checked:replace,disabled:synthPending,onChange:e=>setReplace(e.target.checked)}),
        '允许覆盖上一场记录，重要内容已导出'),
      h('button',{type:'submit',className:'am-button am-start','data-tone':'primary',
        disabled:disabled || synthPending || !topic.trim() || Boolean(room && !replace)},
        pending?'正在开始…':'开始会议',icon('go',18)),
      paragraph('按各席所用模型计费。可随时结束并整理。','am-muted am-foot'));
    return h('section',{ 'aria-label':'Agent 会议',className:'am-room' },
      h('style',null,STYLE),
      room&&h('header',{className:'am-top'},
        h('div',{className:'am-top-title'},icon(room.format??'classic'),h('strong',null,formats[room.format??'classic'].name)),
        h('div',{className:'am-row'},button('导出 MD',()=>save(room,true),false),button('原文 TXT',()=>save(room),false))),
      room && paragraph(room.topic,'am-topic'),
      pollError && h('p',{role:'alert',className:'am-error'},(room?'已断开，显示最后一份快照。':'连接本机 DSH Host 失败。')+' '+pollError),
      err && h('p',{role:'alert',className:'am-error'},err),
      !current && !pollError && h('div',{className:'am-body',role:'status'},paragraph('正在连接本机 DSH Host…','am-muted')),
      current && !room && h('div',{className:'am-body'},startForm()),
      room && h(LiveHUD,{room,left,roundInfo,author,ticking,warningActive,pollError}),
      room && h('div',{className:'am-controls'},
        h('div',{className:'am-controls-title'},h('div',{className:'am-row'},
          chip((pollError?'离线':PHASE[room.status]??'状态未知')+(room.incomplete?' · 部分记录':''),Boolean(ticking && !pollError)),
          h('span',{className:'am-muted'},room.metrics.speakers+'/'+room.workers.length+' 席发言 · '+room.posts.length+' 条 · '+room.metrics.replies+' 次回应')),
          ticking&&!pollError?h('span',{className:'am-clock','data-warn':warningActive,'aria-label':'剩余时间 '+left+' 秒'},clock(left)):
            room.endedAt&&h('span',{className:'am-muted'},'用时 '+clock(Math.floor(((room.phaseAt??room.endedAt)-room.startedAt)/1000)))),
        guided&&h(Steps,{room}),
        guided&&ticking&&!pollError&&h('div',{className:'am-livepanel'},
          h('div',{className:'am-controls-title',role:'status'},
            h('strong',null,stages[roundInfo.stage]+' · '+roundInfo.submitted+'/'+roundInfo.expected),
            h('span',{className:'am-muted'},'第 '+roundInfo.round+' 轮 · '+(roundInfo.stage==='revision'?'整理行动':Math.max(0,Math.ceil((roundInfo.closeAt-room.deadline)/1000+left))+' 秒后收束'))),
          h('div',{className:'am-row'},...room.workers.map((w,i)=>h('span',{key:w.id,className:'am-person'},
            h('span',{className:'am-avatar','data-index':i%4},w.role[0]),w.role,
            w.status==='已离开'?'离开':w.round!==roundInfo.round?(w.waiting?'待轮转':'思考中'):w.completed===w.round?
              room.posts.some(p=>p.by===w.id&&p.round===w.round)?icon('done',14):'让过':'…')))),
        !guided&&ticking&&!pollError&&h('div',{className:'am-livepanel'},
          h('div',{className:'am-row'},chip(roundInfo.mode==='continuous'?'第 '+roundInfo.round+' 轮':'手动延续'),
            floor?'持麦 · '+author(floor.by):DISCUSSION[roundInfo.status]),
          !!room.queue.length&&paragraph('候场 · '+room.queue.map(q=>author(q.by)).join('、'),'am-muted'),
          h('details',{className:'am-details'},h('summary',null,'轮次与停止条件'),
            paragraph(roundInfo.reason||(roundInfo.mode==='continuous'?'按时间轮换，让麦后仍会收到下一轮邀请。':'手动控场，每席最多 3 条。'),'am-muted'))),
        h(Meter,{room}),
        active&&h('div',{className:'am-row'},
          ticking&&button('结束并整理',()=>void send({action:'finish'}),disabled,'primary'),
          !guided&&room.status==='running'&&button('继续讨论',()=>void send({action:'continue'}),disabled||room.hostPrompts.length>=8),
          !guided&&ticking&&button('跳过发言',()=>void send({action:'skip'}),disabled||!floor),
          button('叫停并保留原文',()=>void send({action:'abort'}),disabled)),
        ticking&&h(RoundtableHost,{room,send,disabled}),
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
