import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MeetingEngine } from '../src/engine.js';
import { exportText, parseControl } from '../src/wire.js';
const done = () => new Promise(r=>setImmediate(r));
function harness(options = {}) {
  const root = { id:'root' }, root2 = { id:'root2' }, live = new Map([[root.id,root],[root2.id,root2]]);
  const calls = [], interruptions = [], disposals = [], main = [];
  let now = Date.now();
  const engine = new MeetingEngine({
    runSynthesis(parent,prompt) {
      main.push({parent,prompt});
      if(options.busy && main.length===1)return null;
      const packet=JSON.parse(prompt.split('以下是已冻结的议题、可核对节选和参会者自写笔记：\n')[1]);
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
      return {childId:w.id,result: new Promise(()=>{}),async dispose(){disposals.push(w.id);}};
    },
    async send(sender, recipient, blocks) {
      calls.push({kind:'send',sender,recipient,blocks});
      if (options.sendFails) throw Error('fixture steer failure');
    },
    interrupt(sender, target) { interruptions.push([sender.id,target]); },
  }, ()=>now);
  return { root,root2,live,calls,interruptions,disposals,main,engine,setTime:value=>{now=value;} };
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
    assert.throws(()=>engine.speak(a,'引用不存在',44),/找不到/);
    assert.equal((await engine.waitForCue(a,new AbortController().signal)).kind,'floor');
    engine.speak(a,'先试离线小样');
    const awaitingReply = engine.waitForCue(a,new AbortController().signal);
    await done();
    assert.equal(engine.snapshot(root.id).room.floor.by,b.id);
    assert.equal((await engine.waitForCue(b,new AbortController().signal)).kind,'floor');
    engine.speak(b,'反对：先列出验收口径',1);
    const reply = await awaitingReply;
    assert.equal(reply.kind,'peer');
    assert.match(reply.text,new RegExp(room.workers[1].name+' 的 #2 回复你的 #1'));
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
