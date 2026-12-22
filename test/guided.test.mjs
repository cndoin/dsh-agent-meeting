import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MeetingEngine } from '../src/engine.js';
import { advanceGuided } from '../src/guided.js';
import { parseControl, exportMarkdown, exportText, resultText, handoffText, proposalThreads } from '../src/wire.js';
import { buildBrief,validateSynthesis } from '../src/synthesis.js';

const tick=()=>new Promise(resolve=>setImmediate(resolve));
const report=[
  '- 建议｜先用小样验证转化率，未过线就回退 [#1][#2]',
  '- 行动｜设计师｜给 5 人试用｜4 人完成 [#1]',
  '- 分歧｜是否需要分享 [#1][#2]',
  '- 待验证｜如何覆盖网络异常 [#1]',
  '- 观点｜甲建议先做原型 [#1]',
  '- 观点｜乙反对先开发分享 [#2]',
].join('\n');
async function setup(t,count=3,format='decision',summarize=()=>report){
  const root={id:'main'};
  const children=[],calls=[],launch=[];
  let now=10000;
  const engine=new MeetingEngine({
    capacity:()=>({limit:10,running:0}),
    isLive:a=>a===root||children.includes(a),
    async start(parent,w,prompt){
      children.push({id:w.id});
      launch.push(prompt[0].text);
      return {childId:w.id,result:new Promise(()=>{}),async dispose(){}};
    },
    interrupt(){},
    runSynthesis(parent,prompt,signal){
      calls.push({parent,prompt,signal});
      return Promise.resolve(summarize(calls.length));
    },
  },()=>now);
  t.after(()=>engine.dispose());
  engine.control(root,parseControl({action:'start',count,format,topic:'决策问题',seconds:120,warning:10}));
  await tick();
  const room=engine.rooms.get(root.id);
  const speak=(c,body,extra={})=>{
    const view=engine.read(c);
    const stage=view.stage;
    const data=stage==='revision'?{next_step:'开发先做小样',success:'4 人完成'}:{};
    return engine.speak(c,body??(stage+' '+children.indexOf(c)),view.reply_to,{stage,...data,...extra});
  };
  const wait=c=>engine.waitForCue(c,new AbortController().signal).catch(()=>null);
  return {engine,root,children,calls,room,speak,wait,launch,setNow:ms=>now=ms};
}
test('new formats are explicitly whitelisted, legacy callers keep their floor',()=>{
  const cfg={action:'start',topic:'测试',count:3,seconds:100,warning:0};
  assert.equal(parseControl(cfg).format,'classic');
  for(const format of [null,'__proto__','toString','other',0])assert.throws(()=>parseControl({...cfg,format}),/会议形式/);
});
for(const [format,count,role] of [['decision',2,'方案设计'],['brainstorm',3,'从零构想'],['review',10,'故障推演']]){
  test(format+': isolated parallel proposals, balanced blind reviews, revisions and immediate close',async t=>{
    const {engine,root,children,calls,room,speak,wait,launch}=await setup(t,count,format);
    assert.match(launch[0],new RegExp(role));
    assert.equal(room.floor,null);
    engine.control(root,{action:'prompt',text:'特别补充'});
    const pending=[];
    for(const c of [...children].reverse()){
      assert.deepEqual(engine.read(c).posts,[]);
      assert.deepEqual(engine.read(c).hostPrompts,[]);
      assert.throws(()=>engine.speak(c,'越阶段',null,{stage:'review'}),/阶段/);
      speak(c);
      assert.throws(()=>speak(c),/关闭/);
      pending.push(wait(c));
    }
    const cues=await Promise.all(pending);
    for(const [i,cue] of cues.entries()){
      assert.equal(cue.kind,'assignment');
      assert.match(cue.text,/特别补充/);
      assert.doesNotMatch(cue.text,/meet-/);
      for(const w of room.workers)if(w.id!==children[count-1-i].id)assert.ok(!cue.text.includes('"role":"'+w.role+'"'));
      for(const c of children)assert.ok(!cue.text.includes(c.id));
    }
    assert.equal(room.hostPrompts[0].seen.size,count);
    const targets=new Set();
    const next=[];
    for(const c of children){
      const v=engine.read(c);
      assert.equal(v.stage,'review');
      assert.equal(v.posts.length,count,'frozen, no in-round peer data');
      assert.ok(!v.posts.some(p=>'by' in p));
      assert.ok(!v.posts.find(p=>p.n===v.reply_to).own);
      targets.add(v.reply_to);
      assert.throws(()=>engine.speak(c,'自动邀请不是回复',undefined,{stage:'review'}),/指定原文/);
      assert.throws(()=>speak(c,'proposal '+children.indexOf(c)),/相同/);
      speak(c);
      next.push(wait(c));
    }
    assert.equal(targets.size,count);
    await Promise.all(next);
    assert.equal(calls.length,0);
    for(const c of children){
      const v=engine.read(c);
      const critique=v.posts.find(p=>p.n===v.reply_to);
      assert.equal(critique.stage,'review');
      assert.ok(v.posts.find(p=>p.n===critique.replyTo).own);
      assert.throws(()=>speak(c,'缺少验收',{success:''}),/success/);
      speak(c);
    }
    await tick();await tick();
    assert.equal(room.status,'ended');
    assert.equal(room.posts.length,count*3);
    const threads=proposalThreads(room.posts);
    assert.equal(threads.length,count);
    for(const {proposal,reviews,revision} of threads){
      assert.equal(reviews.length,1);
      assert.equal(revision.replyTo,reviews[0].n);
      assert.equal(revision.by,proposal.by);
    }
    assert.equal(room.endedAt,room.startedAt,'does not consume wall clock by padding');
    assert.equal(calls.length,1);
    assert.match(calls[0].prompt,/4 人完成/);
    if(count===2)assert.equal(room.synthesis.status,'done');
    else assert.equal(room.synthesis.status,'failed','incomplete coverage is not promoted');
  });
}
test('a stalled seat retires, cannot read later peers, and does not block surviving reviewers',async t=>{
  const {engine,room,children,speak,setNow}=await setup(t);
  const [a,b,c]=children;
  speak(a);speak(b);await tick();
  setNow(room.discussion.stageUntil);
  advanceGuided(engine,room,true);
  assert.equal(room.discussion.stage,'review');
  assert.equal(room.discussion.expected,2);
  assert.equal(room.incomplete,true);
  assert.throws(()=>engine.read(c),/关闭/);
  assert.throws(()=>engine.speak(c,'迟到',null,{stage:'proposal'}),/关闭/);
  assert.notEqual(engine.read(a).reply_to,engine.read(b).reply_to);
});
test('guided timer updates phase cutoff, explicit abort cancels waiters without a summary',async t=>{
  const {engine,children,speak,root,room,calls,wait}=await setup(t);
  engine.control(root,{action:'timer',seconds:60,warning:0});
  assert.equal(room.discussion.stageUntil,10000+60*420);
  speak(children[0]);
  const parked=wait(children[0]);
  engine.control(root,{action:'abort'});
  assert.equal(await parked,null);
  await tick();
  assert.equal(calls.length,0);
  assert.equal(room.posts.length,1);
});
test('a completely empty stage stops early without fabricated proposals or paid synthesis',async t=>{
  const {engine,children,room,calls}=await setup(t);
  children.forEach(c=>engine.pass(c));
  await tick();
  assert.equal(room.status,'ended');
  assert.equal(calls.length,0);
  assert.match(resultText(room),/暂无已提交发言/);
});
test('failed synthesis keeps exact work and private notes out of exports, permits one explicit correction',async t=>{
  const {engine,children,speak,root,room,calls}=await setup(t,2,'decision',n=>n===1?'随便总结':report);
  for(let i=0;i<3;i++){
    for(const c of children)speak(c);
    await tick();
  }
  await tick();
  engine.control(root,{action:'comment',post:1,text:'保密备注'});
  assert.equal(room.synthesis.status,'failed');
  assert.throws(()=>handoffText(room),/行动清单/);
  assert.doesNotMatch(resultText(room),/优先建议/);
  for(const format of [exportText,exportMarkdown,resultText]){
    assert.match(format(room),/4 人完成/);
    assert.doesNotMatch(format(room),/保密备注/);
  }
  engine.control(root,{action:'retry-synthesis'});await tick();
  assert.equal(room.synthesis.status,'done');
  assert.match(exportMarkdown(room),/优先建议/);
  assert.match(resultText(room),/设计师/);
  assert.match(handoffText(room),/相关原文/);
  assert.doesNotMatch(handoffText(room),/保密备注/);
  assert.doesNotMatch(exportText(room),/优先建议/);
  assert.doesNotMatch(calls[1].prompt,/保密备注/);
  assert.throws(()=>engine.control(root,{action:'retry-synthesis'}),/重复/);
});
test('reject weak or manufactured outcomes, accept equivalent Markdown punctuation',()=>{
  const brief={guided:true,evidence:[{id:1,by:'a'},{id:2,by:'b'}],speakers:new Set(['a','b'])};
  const check=s=>validateSynthesis(s,brief);
  assert.equal(check(report.replaceAll('｜','|').replaceAll('[#1][#2]','[#1, #2]')).actions[0].success,'4 人完成');
  for(const invalid of [
    report.replace(/.*行动.*\n/,''),
    report.replace('4 人完成','待定'),
    report.replace('[#1][#2]','[#1]'),
    report.replace('分享 [#2]','分享 [#1]'),
    report.replace('[#1]','[#88]'),
    report.replace(/.*待验证.*\n/,''),
    report+'\n未引用结论',
  ])assert.throws(()=>check(invalid));
});
test('budget prioritizes late revisions over expanding earlier work',()=>{
  const workers=[{id:'a',role:'A'},{id:'b',role:'B'}];
  const posts=Array.from({length:6},(_,i)=>({n:i+1,by:workers[i%2].id,text:'题'.repeat(980),
    stage:i>=4?'revision':'proposal',next_step:i>=4?'执行':undefined,success:i>=4?'完成':undefined}));
  const b=buildBrief({workers,posts,topic:'主题',format:'decision',guided:true},{bytes:9000,basis:'test'});
  assert.equal(b.coverage.mode,'partial');
  assert.ok(b.evidence.some(p=>p.id===6&&p.original));
  assert.ok(Buffer.byteLength(b.prompt)<=9000);
});
