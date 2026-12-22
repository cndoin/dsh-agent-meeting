import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildBrief, validateSynthesis } from '../src/synthesis.js';
const room={id:'x',topic:'主题',workers:[{id:'w1',role:'甲'},{id:'w2',role:'乙'},{id:'w3',role:'丙'}],posts:[
 {n:1,by:'w1',replyTo:null,text:'原文主张一'},
 {n:2,by:'w2',replyTo:1,text:'原文反驳二'},
],notes:[{by:'w1',text:'本人笔记'}],comments:[{text:'观察评论不应外泄'}]};
const valid={participants:[{speaker:'w1',point:'有人提出一种方案',refs:[1]},{speaker:'w2',point:'反方提了风险',refs:[2]}],
 consensus:[],dissent:[{text:'对方案不同意',refs:[1,2]}],open:[],actions:[]};
test('synthesis prompt uses own-source evidence and notes and never observer comments',()=>{
 const brief=buildBrief(room);
 assert.equal(brief.speakers.size,2);
 assert.match(brief.prompt,/原文主张一/);
 assert.match(brief.prompt,/本人笔记/);
 assert.doesNotMatch(brief.prompt,/观察评论不应外泄/);
 assert.deepEqual(validateSynthesis(JSON.stringify(valid),brief),valid);
});
test('synthesis cannot invent refs, misattribute an author, skip a speaker, or assert one-author consensus',()=>{
 const brief=buildBrief(room);
 const check=value=>validateSynthesis(JSON.stringify(value),brief);
 assert.throws(()=>check({...valid,participants:[valid.participants[0]]}),/覆盖/);
 assert.throws(()=>check({...valid,open:[{text:'unknown',refs:[99]}]}),/不存在/);
 assert.throws(()=>check({...valid,consensus:[{text:'not a consensus',refs:[1]}]}),/两位/);
 assert.throws(()=>check({...valid,participants:[{...valid.participants[0],refs:[2]},valid.participants[1]]}),/本人/);
});
test('bounded packet preserves at least one authoritative clip per speaker under a full room',()=>{
 const workers=Array.from({length:10},(_,i)=>({id:'worker-'+i,role:'独立意见'}));
 const posts=Array.from({length:30},(_,i)=>({n:i+1,by:workers[i%10].id,replyTo:i>1?i:null,text:'多'.repeat(1000)}));
 const notes=workers.map(w=>({by:w.id,text:'支'.repeat(900)}));
 const brief=buildBrief({id:'test',topic:'测'.repeat(1200),workers,posts,notes});
 assert.equal(brief.speakers.size,10);
 for(const w of workers) assert.ok(brief.evidence.some(p=>p.by===w.id));
 assert.equal(brief.coverage.mode,'partial');
 assert.equal(brief.coverage.totalPosts,30);
 assert.equal(new Set([...brief.coverage.fullPosts,...brief.coverage.excerptPosts,...brief.coverage.omittedPosts]).size,30);
 assert.ok(Buffer.byteLength(brief.prompt,'utf8')<=24000);
 assert.throws(()=>buildBrief({id:'test',topic:'x',workers,posts,notes},{bytes:300,basis:'test'}),/不足/);
});

test('a sufficient budget hands the main model complete exact dialogue, not only clipped excerpts',()=>{
 const exact={...room,posts:room.posts.map(p=>({...p,at:13,text:p.text+'\n'+p.text.repeat(120)})),
   hostPrompts:[{n:1,text:'追加议题\n仍保留换行',at:22}]};
 const packet=buildBrief(exact);
 assert.equal(packet.coverage.mode,'complete');
 assert.deepEqual(packet.coverage.fullPosts,[1,2]);
 assert.deepEqual(packet.coverage.hostPromptsIncluded,['H#1']);
 assert.deepEqual(packet.evidence.map(p=>p.text),exact.posts.map(p=>p.text));
 assert.ok(packet.prompt.includes(JSON.stringify(exact.hostPrompts[0].text)));
});
