import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MeetingEngine } from '../src/engine.js';
import { exportText, parseControl } from '../src/wire.js';
const done = () => new Promise(r=>setImmediate(r));
function harness(options = {}) {
  const root = { id:'root' }, root2 = { id:'root2' }, live = new Map([[root.id,root],[root2.id,root2]]);
  const calls = [], interruptions = [], disposals = [], main = [], results = new Map();
  let now = Date.now();
  const engine = new MeetingEngine({
    runSynthesis(parent,prompt) {
      main.push({parent,prompt});
      if(options.busy && main.length===1)return null;
      const packet=JSON.parse(prompt.split('以下是已冻结的议题、原文或标明截取的发言、主持补充与参会者自写笔记：\n')[1]);
      return Promise.resolve(JSON.stringify({participants:packet.participants.filter(w=>w.posts).map(w=>({speaker:w.id,point:'定稿观点',refs:[packet.evidence.find(e=>e.by===w.id).id]})),
        consensus:[],dissent:[],open:[],actions:[]}));
    },
    capacity: () => ({ running:0, limit:options.limit ?? 10 }),
    isLive: a => live.get(a.id) === a,
    async start(parent,w,prompt,signal) {
      calls.push({kind:'start', parent, w, prompt, signal});
      if (options.fail && w.role === '反方审查') throw Error('fixture startup failure');
      if (options.gate) await options.gate;
      const child = { id:w.id };
      live.set(w.id,child);
      // Exercise auth before startActivation returns its accepted handle.
      if (!signal.aborted) engine.request(child);
      const result = new Promise((resolve,reject)=>results.set(w.id,{resolve,reject}));
      return {childId:w.id,result,async dispose(){disposals.push(w.id);}};
    },
    async send(sender, recipient, blocks) {
      calls.push({kind:'send',sender,recipient,blocks});
      if (options.sendFails) throw Error('fixture steer failure');
    },
    interrupt(sender, target) { interruptions.push([sender.id,target]); },
  }, ()=>now);
  return { root,root2,live,calls,interruptions,disposals,main,results,engine,setTime:value=>{now=value;} };
}
const cfg = { action:'start',topic:'本地创新讨论',count:2,seconds:90,warning:15 };
test('validates count, timer, action and explicit replace', () => {
  assert.throws(()=>parseControl({...cfg,count:11}),/人数/);
  assert.throws(()=>parseControl({...cfg,count:'2'}),/人数/);
  assert.throws(()=>parseControl({...cfg,warning:90}),/提醒/);
  assert.throws(()=>parseControl({...cfg,replacement:true,action:'execute'}),/未知/);
  assert.equal(parseControl({...cfg,replace:'yes'}).replace,false);
});
test('real-provider contract, FIFO floor, authentic peer reply, agent summary and UTF-8 source export', async () => {
  const { root, root2, live, engine, calls, main } = harness();
  try {
    assert.equal(engine.control(root,cfg).room.status,'starting');
    await done();
    const room = engine.snapshot(root.id).room;
    assert.equal(room.status,'running');
    const [a,b] = room.workers.map(w=>live.get(w.id));
    assert.equal(calls.filter(x=>x.kind === 'start').length,2);
    assert.equal(engine.snapshot(root2.id).room,null);
    assert.equal(room.floor.by,a.id);
    assert.equal(room.queue[0].by,b.id);
    assert.throws(()=>engine.speak(root,'伪装发言'),/不属于/);
    assert.throws(()=>engine.speak({id:a.id},'伪装发言'),/仅面向/);
    assert.throws(()=>engine.speak(b,'插队发言'),/发言权/);
    assert.throws(()=>engine.speak(a,'引用不存在',44),/独立开场/);
    assert.equal((await engine.waitForCue(a,new AbortController().signal)).kind,'floor');
    engine.speak(a,'先试离线小样');
    const awaitingReply = engine.waitForCue(a,new AbortController().signal);
    await done();
    assert.equal(engine.snapshot(root.id).room.floor.by,b.id);
    assert.equal((await engine.waitForCue(b,new AbortController().signal)).kind,'floor');
    assert.deepEqual(engine.read(b).posts,[],'later opener cannot see early opener');
    assert.throws(()=>engine.speak(b,'不能引用看不见的来源',1),/独立开场/);
    engine.speak(b,'先分别提出验收条款');
    await done();
    engine.request(b,1);await done();
    assert.equal((await engine.waitForCue(b,new AbortController().signal)).kind,'floor');
    assert.deepEqual(engine.read(b).posts.map(p=>p.n),[1,2]);
    engine.speak(b,'反对：先列出验收口径',1);
    const reply = await awaitingReply;
    assert.equal(reply.kind,'peer');
    assert.match(reply.text,new RegExp(room.workers[1].name+' 的 #3 回复你的 #1'));
    assert.ok(calls.every(c=>c.kind==='start'),'no cold resume or root delivery');
    engine.control(root,{action:'finish'});
    assert.equal(engine.snapshot(root.id).room.status,'summary');
    assert.throws(()=>engine.summarize(root,'假的总结'),/不属于/);
    assert.equal(main.length,0,'root has not been called during discussion or notes');
    assert.equal((await engine.waitForCue(a,new AbortController().signal)).kind,'summary');
    engine.summarize(a,'#1 和 #2 建议先定义验收，再做小样');
    assert.throws(()=>engine.summarize(a,'覆盖总结'),/已提交/);
    assert.equal((await engine.waitForCue(b,new AbortController().signal)).kind,'summary');
    engine.summarize(b,'#2 反方先列验收标准');
    await done(); await done();
    const final = engine.snapshot(root.id).room;
    assert.equal(final.status,'ended');
    assert.equal(final.summary.by,a.id);
    assert.equal(final.notes.length,2);
    assert.equal(main.length,1);
    assert.equal(final.synthesis.status,'done');
    assert.throws(()=>engine.control(root,{action:'retry-synthesis'}),/重复/);
    assert.doesNotMatch(exportText(final),/定稿观点/);
    assert.match(exportText(final),/反对：先列出验收口径/);
    assert.match(exportText(final),/↪ #1/);
    assert.throws(()=>engine.control(root,cfg),/上一场/);
  } finally { engine.dispose(); }
});
test('editing timer changes the authoritative deadline, skip rotates floor, abort retains commits', async () => {
  const {root,live,engine,setTime,interruptions,disposals} = harness();
  try {
    const opts = {...cfg,count:3};
    engine.control(root,opts); await done();
    const initial = engine.snapshot(root.id);
    const when = initial.serverNow + 5000; setTime(when);
    const {room} = engine.control(root,{action:'timer',seconds:180,warning:20});
    assert.equal(room.deadline,when + 180000);
    assert.equal(room.warning,20);
    const [a,b] = room.workers;
    engine.control(root,{action:'skip'}); await done();
    assert.equal(engine.snapshot(root.id).room.floor.by,b.id);
    assert.equal(interruptions.length,0,'skip revokes the floor without cold-resuming the worker');
    assert.throws(()=>engine.speak(live.get(a.id),'已跳过的麦位'),/发言权/);
    engine.speak(live.get(b.id),'支持先验收');
    engine.control(root,{action:'abort'}); await done();
    const final = engine.snapshot(root.id).room;
    assert.equal(final.posts.length,1);
    assert.equal(final.summary,null);
    assert.equal(final.status,'aborted');
    assert.equal(disposals.length,3);
  } finally {engine.dispose();}
});
test('rejects insufficient capacity before calling a model', () => {
  const {root,engine,calls} = harness({limit:1});
  assert.throws(()=>engine.control(root,cfg),/仅余 1/);
  assert.equal(calls.length,0);
  engine.dispose();
});
test('failed startup neither seats partial room nor fabricates content', async () => {
  const {root,engine,disposals} = harness({fail:true});
  engine.control(root,cfg); await done();
  const {room} = engine.snapshot(root.id);
  assert.equal(room.status,'failed');
  assert.equal(room.posts.length,0);
  assert.equal(room.floor,null);
  assert.equal(disposals.length,1);
  engine.dispose();
});
test('abort while activations are pending disposes late accepted handles', async () => {
  let resolve;
  const gate = new Promise(r=>{resolve=r;});
  const {root,engine,disposals} = harness({gate});
  engine.control(root,cfg);
  engine.control(root,{action:'abort'});
  resolve(); await done();
  assert.equal(disposals.length,2);
  assert.equal(engine.snapshot(root.id).room.status,'aborted');
  engine.dispose();
});
test('worker post waits and abort releases the authenticated mailbox without another model activation', async () => {
  const {root,live,engine,calls} = harness();
  try {
    engine.control(root,cfg); await done();
    const {room} = engine.snapshot(root.id);
    const agent = live.get(room.floor.by);
    assert.equal((await engine.waitForCue(agent,new AbortController().signal)).kind,'floor');
    engine.speak(agent,'测试发言');
    const waiting = assert.rejects(engine.waitForCue(agent,new AbortController().signal),/取消/);
    engine.control(root,{action:'abort'});
    await waiting;
    assert.equal(calls.length,2,'only the native launch for each child');
  } finally {engine.dispose();}
});

test('native worker result termination releases only that worker mailbox', async () => {
  const {root,live,engine,results,calls} = harness();
  try {
    engine.control(root,cfg); await done();
    const room = engine.snapshot(root.id).room;
    const a = live.get(room.floor.by);
    const b = room.workers.find(w=>w.id!==a.id);
    await engine.waitForCue(a,new AbortController().signal);
    engine.speak(a,'合成第一条发言');
    await done();

    // No tool abort signal yet: the native activation result is the first
    // evidence that this worker has stopped. Its parked mailbox must settle
    // promptly, without aborting an otherwise running meeting.
    let outcome = null;
    const pending = engine.waitForCue(a,new AbortController().signal).then(
      cue=>{outcome={cue};},
      err=>{outcome={error:err.message};},
    );
    assert.equal(engine.snapshot(root.id).room.workers.find(w=>w.id===a.id).waiting,true);
    results.get(a.id).resolve({stopReason:'fixture-disconnect'});
    await done();
    const after = engine.snapshot(root.id).room;
    const exited = after.workers.find(w=>w.id===a.id);
    assert.equal(exited.status,'已离开');
    assert.equal(exited.waiting,false,'a terminated activation cannot deliver another cue');
    assert.match(outcome?.error??'',/离开|取消/);
    await pending;
    assert.equal(after.status,'running','do not cancel the other worker or meeting');
    assert.equal(after.floor.by,b.id);
    const coworker=live.get(b.id);
    assert.equal((await engine.waitForCue(coworker,new AbortController().signal)).kind,'floor');
    engine.speak(coworker,'合成第二条发言');
    assert.equal(engine.snapshot(root.id).room.posts.length,2);
    assert.equal(calls.length,2,'no replacement or new model activation');
  } finally {engine.dispose();}
});

test('timer expiry requests an agent summary for real posts, no placeholder for empty transcript', async () => {
  const {root,engine,setTime} = harness();
  try {
    engine.control(root,cfg);
    await done();
    const {room,serverNow} = engine.snapshot(root.id);
    setTime(serverNow + 40000);
    engine.control(root,{ action:'timer',seconds:30,warning:29 });
    setTime(serverNow + 70000);
    await new Promise(r=>setTimeout(r,1100));
    const final = engine.snapshot(root.id).room;
    assert.equal(final.status,'ended');
    assert.equal(final.summary,null);
    assert.match(final.events.map(e=>e.text).join('\n'), /倒计时结束/);
    assert.equal(room.posts.length,0);
  } finally { engine.dispose(); }
});

test('a busy main waits for explicit retry; observer comments are not shared or exported', async()=>{
 const {root,engine,live,main}=harness({busy:true});
 try{
  engine.control(root,cfg);await done();
  const w=engine.snapshot(root.id).room.floor.by;
  const actor=live.get(w);
  engine.speak(actor,'公开发言');
  engine.control(root,{action:'comment',post:1,text:'私有观察笔记'});
  assert.doesNotMatch(JSON.stringify(engine.read(actor)),/私有观察笔记/);
  engine.control(root,{action:'finish'});
  engine.summarize(actor,'#1 小范围测试');
  await done();await done();
  assert.equal(engine.snapshot(root.id).room.synthesis.status,'busy');
  assert.equal(main.length,1);
  assert.doesNotMatch(main[0].prompt,/私有观察笔记/);
  engine.control(root,{action:'retry-synthesis'});
  await done();
  assert.equal(engine.snapshot(root.id).room.synthesis.status,'done');
  assert.equal(main.length,2);
  assert.doesNotMatch(exportText(engine.snapshot(root.id).room),/私有观察笔记/);
 } finally {engine.dispose();}
});

test('an explicit host prompt reaches every opened native worker without moving floor, timer, peer IDs or main model', async()=>{
  const {root,root2,engine,live,main}=harness();
  try{
    engine.control(root,{...cfg,count:4});await done();
    const staff=engine.snapshot(root.id).room.workers.map(w=>live.get(w.id));
    for(let i=0;i<4;i++){
      const actor=live.get(engine.snapshot(root.id).room.floor.by);
      await engine.waitForCue(actor,new AbortController().signal);
      engine.speak(actor,'独立开场 '+i);
      await done();
    }
    const holder=staff[0];
    const original=engine.snapshot(root.id).room.posts.find(p=>p.by!==holder.id);
    engine.request(holder,original.n);await done();
    const before=engine.snapshot(root.id).room;
    assert.equal((await engine.waitForCue(holder,new AbortController().signal)).kind,'floor');
    const waiting=staff.map(w=>engine.waitForCue(w,new AbortController().signal));
    const text='可再讨论渠道 B。\n保留原换行及「引号」。';
    const after=engine.control(root,{action:'prompt',text}).room;
    assert.deepEqual(after.floor,before.floor);
    assert.deepEqual(after.queue,before.queue);
    assert.equal(after.deadline,before.deadline);
    assert.equal(after.posts.length,4);
    assert.equal(after.hostPrompts[0].notified,4);
    assert.equal(after.hostPrompts[0].seen,4);
    const delivered=await Promise.all(waiting);
    assert.ok(delivered.every(c=>c.kind==='host'&&JSON.parse(c.text.split('\n')[1]).text===text));
    assert.equal(engine.read(holder).hostPrompts[0].text,text);
    assert.throws(()=>engine.speak(staff.find(w=>w!==holder),'未经授权抢麦'),/发言权/);
    assert.throws(()=>engine.control(holder,{action:'prompt',text}),/没有可主持/);
    assert.throws(()=>engine.transcript(holder,1),/没有可读/);
    assert.throws(()=>engine.transcript(root2,1),/没有可读/);
    const page=engine.transcript(root,2);
    assert.equal(page.entries[0].kind,'host');
    assert.equal(page.entries[0].authorId,root.id);
    assert.equal(page.entries[0].text,text);
    for(let i=0;i<5;i++)engine.control(root,{action:'continue'});
    assert.equal(engine.transcript(root,3).entries[0].id,'H#5');
    assert.equal(engine.snapshot(root.id).room.posts.length,4);
    assert.equal(main.length,0);
    engine.control(root,{action:'abort'});
    assert.throws(()=>engine.control(root,{action:'continue'}),/没有可主持/);
  } finally {engine.dispose();}
});
test('a late independent opener receives only shared agenda and its own role, with HOST held until opening/pass',async()=>{
 const {root,engine,live}=harness();
 try{
  engine.control(root,{...cfg,count:2});await done();
  const first=live.get(engine.snapshot(root.id).room.floor.by);
  await engine.waitForCue(first,new AbortController().signal);
  engine.speak(first,'早开场观点，仅向已完成开场者公开');
  await done();
  const late=live.get(engine.snapshot(root.id).room.floor.by);
  engine.control(root,{action:'prompt',text:'主持补充也应在开场后读取'});
  const before=engine.read(late);
  assert.equal(before.phase,'independent-opening');
  assert.equal(before.role,engine.rooms.get(root.id).workers.find(w=>w.id===late.id).role);
  assert.deepEqual(before.posts,[]);
  assert.deepEqual(before.roster,[]);
  assert.deepEqual(before.hostPrompts,[]);
  assert.equal((await engine.waitForCue(late,new AbortController().signal)).kind,'floor');
  assert.throws(()=>engine.speak(late,'开场时不允许引用',1),/独立开场/);
  engine.pass(late);
  assert.equal((await engine.waitForCue(late,new AbortController().signal)).kind,'host');
  assert.deepEqual(engine.read(late).posts.map(p=>p.n),[1]);
  assert.equal(engine.read(late).phase,'public-discussion');
 }finally{engine.dispose();}
});
test('host prompts do not seat children that already left, and pagination returns exact immutable ordered quotes', async()=>{
 const {root,engine,live}=harness();
 try {
  engine.control(root,{...cfg,count:3});await done();
  const internal=engine.rooms.get(root.id);
  const away=internal.workers.find(w=>w.id!==internal.floor.by);
  engine.workerLeft(internal,away,'test-finished');
  const remaining=internal.workers.filter(w=>w!==away);
  const active=live.get(internal.floor.by);
  await engine.waitForCue(active,new AbortController().signal);
  const quote='逐字原文 A\n保留两行，  不合并空格';
  engine.speak(active,quote);
  assert.ok(Object.isFrozen(internal.posts[0]));
  assert.equal(engine.control(root,{action:'continue'}).room.hostPrompts[0].notified,remaining.length);
  const original=engine.transcript(root,1);
  assert.equal(original.entries[0].text,quote);
  assert.equal(original.entries[0].authorId,active.id);
  original.entries[0].text='外部改写';
  assert.equal(engine.transcript(root,1).entries[0].text,quote);
  assert.equal(engine.transcript(root,1).entries[1].id,'H#1');
 }finally{engine.dispose();}
});

async function threeUnlinkedOpenings(engine,root,live,continuous=true){
  engine.control(root,{...cfg,count:3,seconds:30,continuous});
  await done();
  const room=engine.rooms.get(root.id);
  const waiting=new Map();
  for(let i=0;i<3;i++){
    const agent=live.get(room.floor.by);
    await engine.waitForCue(agent,new AbortController().signal);
    engine.speak(agent,'独立开场 '+i);
    waiting.set(agent.id,engine.waitForCue(agent,new AbortController().signal).catch(()=>null));
    await done();
  }
  assert.equal(room.floor,null);
  assert.equal(room.posts.every(p=>p.replyTo===null),true);
  return {room,waiting};
}
const clockRotation=(engine,room)=>{
 clearTimeout(room.autoTimer);room.autoTimer=null;engine.rotate(room);
};
test('continuous mode gives every ready seat a fair new floor after unlinked openings; each reply cites another real author',async()=>{
 const {root,engine,live,main}=harness();
 try{
  const {room,waiting}=await threeUnlinkedOpenings(engine,root,live);
  assert.ok(room.autoTimer);
  const order=[];
  for(let round=0;round<3;round++){
   clockRotation(engine,room);
   const id=room.floor.by;
   const actor=live.get(id);
   order.push(id);
   const cue=await waiting.get(id);
   assert.equal(cue.kind,'floor');
   assert.match(cue.text,/连续讨论/);
   const target=room.posts.find(p=>p.n===room.floor.replyTo);
   assert.ok(target&&target.by!==id);
   engine.speak(actor,'有新证据 '+round,target.n);
   waiting.set(id,engine.waitForCue(actor,new AbortController().signal).catch(()=>null));
   await done();
   for(const w of room.workers)if(!w.waiter&&w.id!==room.floor?.by)
     waiting.set(w.id,engine.waitForCue(live.get(w.id),new AbortController().signal).catch(()=>null));
  }
  assert.equal(new Set(order).size,3);
  assert.equal(room.discussion.round,2);
  assert.equal(room.discussion.autoTurns,3);
  assert.equal(room.posts.length,6);
  assert.equal(main.length,0);
  // Peer cues are real and may already have been taken. Re-park any child
  // whose fixture wait was resolved so the scheduler can observe quiescence.
  for(const w of room.workers)if(!w.waiter)waiting.set(w.id,engine.waitForCue(live.get(w.id),new AbortController().signal).catch(()=>null));
  clockRotation(engine,room);
  assert.equal(room.discussion.round,3);
  assert.ok(room.floor.automatic);
 }finally{engine.dispose();}
});
test('honest passes in a whole follow-up round continue auto-rotation without posts; opt-out stays parked',async()=>{
 const {root,root2,engine,live,main}=harness();
 try{
  const {room,waiting}=await threeUnlinkedOpenings(engine,root,live);
  for(let i=0;i<3;i++){
   clockRotation(engine,room);
   const actor=live.get(room.floor.by);
   assert.equal((await waiting.get(actor.id)).kind,'floor');
   engine.pass(actor);
   waiting.set(actor.id,engine.waitForCue(actor,new AbortController().signal).catch(()=>null));
   await done();
  }
  clockRotation(engine,room);
  assert.equal(room.posts.length,3);
  assert.equal(room.discussion.round,3);
  assert.ok(room.floor.automatic);
  assert.equal(main.length,0);
  const manual=await threeUnlinkedOpenings(engine,root2,live,false);
  assert.equal(manual.room.autoTimer,null);
  clockRotation(engine,manual.room);
  assert.equal(manual.room.discussion.autoTurns,0);
 }finally{engine.dispose();}
});

test('an older floor invitation stays readable and does not fabricate an edge if the worker omits reply_to',async()=>{
 const {root,engine,live}=harness();
 try{
  engine.control(root,{...cfg,count:3,seconds:360});await done();
  const room=engine.rooms.get(root.id);
  const seat=()=>live.get(room.floor.by);
  for(let i=0;i<3;i++){
    const w=seat();await engine.waitForCue(w,new AbortController().signal);
    engine.speak(w,'独立来源 '+i);await done();
  }
  const [a,b,c]=room.posts.map(p=>live.get(p.by));
  for(let i=0;i<14;i++){
    const w=i%2?b:c;
    engine.request(w);await done();
    await engine.waitForCue(w,new AbortController().signal);
    engine.speak(w,'长场公开原文 '+i);await done();
  }
  assert.equal(room.posts.length,17);
  assert.ok(!engine.read(b).posts.some(p=>p.n===1));
  engine.request(b,1);await done();
  await engine.waitForCue(b,new AbortController().signal);
  const pinned=engine.read(b).posts.find(p=>p.n===1);
  assert.equal(pinned.by,a.id);
  assert.equal(pinned.text,'独立来源 0');
  assert.ok(!engine.read(c).posts.some(p=>p.n===1));
  engine.speak(b,'拿到原文但选择陈述独立观点');
  assert.equal(room.posts.at(-1).replyTo,null);
 }finally{engine.dispose();}
});

test('an expired classic floor still transitions to a legitimate summary cue',async()=>{
  const {root,live,engine,main,setTime}=harness();
  try{
    engine.control(root,cfg);await done();
    const {room}=engine.snapshot(root.id);
    const actor=live.get(room.floor.by);
    engine.speak(actor,'已提交的依据');
    setTime(room.deadline);
    const cue=await engine.waitForCue(actor,new AbortController().signal);
    assert.equal(cue.kind,'summary');
    assert.equal(engine.snapshot(root.id).room.status,'summary');
    engine.summarize(actor,'#1 的参会笔记');
    await done();await done();
    const final=engine.snapshot(root.id).room;
    assert.equal(final.status,'ended');
    assert.equal(final.posts.length,1);
    assert.equal(final.notes.length,1);
    assert.equal(final.synthesis.status,'done');
    assert.equal(main.length,1);
  }finally{engine.dispose();}
});

test('normal result after a submitted note also clears a parked mailbox without marking incomplete', async () => {
  const {root,live,engine,results,main} = harness();
  try {
    engine.control(root,cfg); await done();
    const room = engine.snapshot(root.id).room;
    const a = live.get(room.floor.by);
    const b = live.get(room.workers.find(w=>w.id!==a.id).id);
    await engine.waitForCue(a,new AbortController().signal);
    engine.speak(a,'合成第一条发言'); await done();
    await engine.waitForCue(b,new AbortController().signal);
    engine.speak(b,'合成第二条发言');
    engine.control(root,{action:'finish'});
    assert.equal((await engine.waitForCue(a,new AbortController().signal)).kind,'summary');
    engine.summarize(a,'#1 合成第一份笔记');
    let outcome=null;
    const pending=engine.waitForCue(a,new AbortController().signal).then(
      cue=>{outcome={cue};},err=>{outcome={error:err.message};},
    );
    assert.equal(engine.snapshot(root.id).room.workers.find(w=>w.id===a.id).waiting,true);
    results.get(a.id).resolve({stopReason:'fixture-completed'});
    await done();
    const after=engine.snapshot(root.id).room;
    assert.equal(after.status,'summary');
    assert.equal(after.incomplete,false,'a worker that submitted its note has completed normally');
    assert.equal(after.workers.find(w=>w.id===a.id).waiting,false);
    assert.match(outcome?.error??'',/离开|取消/);
    await pending;
    assert.equal((await engine.waitForCue(b,new AbortController().signal)).kind,'summary');
    engine.summarize(b,'#2 合成第二份笔记'); await done(); await done();
    const final=engine.snapshot(root.id).room;
    assert.equal(final.notes.length,2);
    assert.equal(final.status,'ended');
    assert.equal(final.incomplete,false);
    assert.equal(main.length,1);
  } finally {engine.dispose();}
});
