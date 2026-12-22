import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MeetingEngine} from '../src/engine.js';
import {parseSettings,exportText,exportMarkdown} from '../src/wire.js';
import {validateTeam,modelCatalog,createResearch,searchMeeting,citedSources,emptyUsage,recordUsage,rollup} from '../src/resources.js';

const route={provider:'a',model:'b'};
const base={count:2,topic:'test',seconds:300,warning:0,format:'decision'};
test('catalog, selected routes, inherited seat and provider receipts',async t=>{
  const llm={listProviders:()=>[{id:'a'},{id:'bad'}],
    async listModels(p){if(p==='bad')throw Error();return [{id:'b'}];},
    async isModelInCatalog(p,m){return p==='a'&&m==='b';}};
  assert.equal((await modelCatalog(llm)).unavailable,1);
  const cfg=parseSettings({...base,team:[route,null],chair:route});
  await validateTeam(llm,cfg);
  await assert.rejects(validateTeam(llm,{...cfg,chair:{provider:'bad',model:'b'}}));
  assert.throws(()=>parseSettings({...base,team:[null]}));
  assert.throws(()=>parseSettings({...base,tempo:'other'}));
  const parent={id:'host',model:{current:()=>({provider:'main',model:'main'})}};
  const engine=new MeetingEngine({capacity:()=>({limit:3,running:0}),start:async (_,w)=>({childId:w.id,result:new Promise(()=>{}),async dispose(){}})});
  t.after(()=>engine.dispose());
  const {room}=engine.start(parent,cfg);
  assert.equal(room.workers[1].route.provider,'main');
  assert.deepEqual(room.workers[0].route,route);
  const receipt={type:'assistant/message',seq:17,data:{usage:{totalTokens:100,inputTokens:60,outputTokens:40,cacheReadTokens:30}}};
  for(const id of ['other','host',room.workers[0].id,room.workers[0].id])engine.receipt(id,receipt);
  const state=engine.rooms.get('host');
  recordUsage(state.chairUsage,{totalTokens:25});
  recordUsage(state.workers[1].usage,undefined);
  assert.deepEqual(rollup(state),{...emptyUsage(),total:125,responses:3,reported:2,input:60,output:40,cacheRead:30});
  for(const format of [exportText,exportMarkdown])assert.match(format(engine.snapshot('host').room),/125 tokens/);
});
test('opt-in search isolates openings, shares cached public hits, restricts references and tolerates outages',async()=>{
  const r={status:'running',deadline:500,controller:new AbortController(),research:createResearch(),guided:true};
  const seat=id=>({id,sources:new Set(),opening:'pending',task:{round:1}});
  const a=seat('a'),b=seat('b');
  const api={async search(query){
    if(query==='offline')throw Error('private');
    return {sources:[{url:'https://example.org/'},{url:'javascript:alert(1)'},{url:'https://user:pass@example.org'}]};
  }};
  const search=(w,q='test')=>searchMeeting(api,r,w,q,r.controller.signal,()=>1);
  await assert.rejects(search(a));
  r.web=true;
  assert.equal((await search(a)).sources.length,1);
  assert.deepEqual(citedSources(a,'S1,S1'),['S1']);
  assert.throws(()=>citedSources(b,'S1'));
  await assert.rejects(search(a,'more'));
  await search(b);
  assert.equal(r.research.requests,2);
  a.opening=b.opening='published';
  a.task.round=b.task.round=2;
  await search(a);
  assert.equal(r.research.hits,1);
  const fail=await search(b,'offline');
  assert.deepEqual(fail.sources,[]);
  assert.equal(r.research.failures,1);
  assert.doesNotMatch(fail.notice,/private/);
  r.status='ended';
  await assert.rejects(search(a));
});
