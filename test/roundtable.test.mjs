import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
const source=await readFile(new URL('../src/panel-body.js',import.meta.url),'utf8');

test('roundtable draws only exact older post references of actual roster members', ()=>{
 const fixture={React:{createElement(){}}};
 vm.runInNewContext(source+'\nthis.helpers={roundtableModel,roundtableSeats,edgeGeometry}',fixture);
 const {roundtableModel,roundtableSeats,edgeGeometry}=fixture.helpers;
 const workers=Array.from({length:10},(_,i)=>({id:'id'+i,name:'演示'+i}));
 const item=(n,i,replyTo=null)=>({n,by:'id'+i,replyTo,text:'合成测试正文 '+n,at:0});
 const posts=[item(1,0),item(2,1,1),item(3,0,2),item(4,1,1),item(5,2,999),item(6,2,6),
   item(7,0,1),item(8,3,10),item(9,20,1),item(10,1),item(11,1,9),item(12,2),item(12,3),item(13,2,12)];
 for(const n of [0,1,2,4,6,10]){
  const seats=roundtableSeats(workers.slice(0,n));
  assert.equal(seats.size,n);
  for(const x of seats.values()){
   assert.ok(x.x>=58&&x.x<=362&&x.y>=42&&x.y<=266);
   assert.ok(Number.isInteger(x.n));
  }
 }
 const model=roundtableModel({workers,posts,notes:[item(200,1,1)],hostPrompts:[item(300,1,1)],events:[item(400,1,1)]});
 assert.deepEqual(Array.from(model.opening,x=>x.n),[1,10]);
 assert.equal(model.openingBy.size,2);
 assert.equal(model.invalidReplies,6);
 assert.deepEqual(Array.from(model.edges,e=>[e.from,e.to,Array.from(e.exchanges,x=>x.reply.n)]),
  [['id1','id0',[2,4]],['id0','id1',[3]]]);
 assert.equal(model.byMember.get('id0').length,3);
 assert.equal(model.byMember.get('id9').length,0);
 assert.equal(model.posts.some(x=>[9,12,200,300,400].includes(x.n)),false);
 assert.equal(roundtableModel({workers:[],posts:[]}).edges.length,0);
 assert.equal(roundtableModel({workers:workers.slice(0,1),posts:[item(1,0)]}).opening.length,1);
 const centers=roundtableSeats(workers.slice(0,4));
 const a=centers.get('id0'),b=centers.get('id2');
 assert.notEqual(edgeGeometry(a,b,false,true),edgeGeometry(b,a,false,true));
 assert.equal(edgeGeometry(a,a,true,false),null);
});

// Synthetic isolated Host and minimal hook harness. Browser integration is tested separately.
test('roundtable selection, evidence focus, zoom and authenticated host prompt controls', async()=>{
 const memo=new Map(),FRAG=Symbol();
 let hooks,idx,fx,focus=0,scroll=0,lastPost,lastControl;
 const globals={React:{
   Fragment:FRAG,createElement:(tag,props,...kids)=>({tag,props:props??{},kids:kids.flat(Infinity).filter(x=>x!==null&&x!==false&&x!==undefined)}),
   useState(v){const h=hooks[idx++]??={v};return [h.v,f=>h.v=typeof f==='function'?f(h.v):f]},
   useEffect(f,d){const h=hooks[idx++]??={};if(!h.d||d?.some((x,i)=>x!==h.d[i])){h.d=d;fx.push(f)}},
   useRef(initial){return hooks[idx++]??={current:initial}},
 }};
 vm.runInNewContext(source+'\nthis.Round=Roundtable;',globals);
 const t=Date.now();
 const room={status:'running',startedAt:t-1000,workers:[{id:'a',name:'甲',role:'出题',status:'就绪'},{id:'b',name:'乙',role:'测试',status:'就绪'}],
  posts:[{n:1,by:'a',text:'原发言逐字记录',replyTo:null,at:t-500},{n:2,by:'b',text:'实边回复正文',replyTo:1,at:t-200},{n:3,by:'b',text:'无效边不显示',replyTo:900,at:t}],
  floor:{by:'b',until:t+5000},queue:[{by:'a',replyTo:2}],hostPrompts:[]};
 const state={room,floor:room.floor,stale:false,uid:'mock',author:x=>x==='a'?'甲':'乙',visit:n=>{lastPost=n},
  send:async x=>{lastControl=x;room.hostPrompts.push({n:1,text:x.text,notified:2,seen:1,at:t});return true},disabled:false};
 function render(n){if(!n||typeof n!=='object')return n;if(typeof n.tag==='function'){
  const c=n.tag; hooks=memo.get(c)??[];memo.set(c,hooks);idx=0;return render(c(n.props));
 }
 if(n.props.ref)n.props.ref.current={focus(){++focus},scrollIntoView(){++scroll}};
 return {...n,kids:n.kids.map(render)};}
 function tree(){fx=[];const r=render(globals.React.createElement(globals.Round,state));fx.forEach(f=>f());return r}
 function list(n,match){return typeof n==='object'&&n?[...(match(n)?[n]:[]),...n.kids.flatMap(x=>list(x,match))]:[]}
 function label(n){return typeof n==='string'||typeof n==='number'?String(n):n?n.kids.map(label).join(''):''}
 let root=tree();
 assert.equal(scroll,1,'bring the board into view on entry');
 const find=(tag,cond)=>list(root,x=>x.tag===tag&&cond(x))[0];
 const text=(tag,l)=>find(tag,x=>label(x).includes(l));
 assert.match(label(root),/1 条独立发言/);
 assert.match(label(root),/找不到有效关系的回复未画线/);
 assert.match(find('button',x=>x.props['aria-label']?.includes('席位 1')).props['aria-label'],/候场 1/);
 assert.match(find('button',x=>x.props['aria-label']?.includes('席位 2')).props['aria-label'],/持麦/);
 assert.equal(list(root,x=>x.props['data-round-spoke']).length,1);
 assert.equal(list(root,x=>x.props['data-round-edge']).length,1);
 find('g',x=>x.props['data-round-edge']).props.onClick();root=tree();
 assert.ok(text('h3','实际往来：乙 → 甲'));
 assert.ok(text('article','实边回复正文'));
 assert.ok(text('article','原发言逐字记录'));
 assert.equal(focus,1);assert.equal(scroll,2);
 text('button','回到发言 #2').props.onClick();assert.equal(lastPost,2);
 find('button',x=>x.props['aria-label']?.includes('席位 2')).props.onClick();root=tree();
 assert.ok(text('h3','乙的发言'));assert.ok(text('article','无效边不显示'));
 assert.equal(list(root,x=>x.props['data-round-edge']).length,1);
 text('button','放大').props.onClick();root=tree();
 assert.equal(find('div',x=>x.props.className==='am-round-board').props.style.width,'125%');
 text('button','复位').props.onClick();root=tree();
 text('button','缩小').props.onClick();root=tree();
 assert.equal(find('div',x=>x.props.className==='am-round-board').props.style.width,'75%');
 find('textarea',()=>true).props.onChange({target:{value:'请再核对证据'}});root=tree();
 await find('form',()=>true).props.onSubmit({preventDefault(){}});
 root=tree();
 assert.equal(lastControl.action,'prompt');
 assert.equal(lastControl.text,'请再核对证据');
 assert.ok(text('strong','主持人提示 H1'));assert.match(label(root),/已投递 2 位 · Agent 工具已领取 1 位/);
 assert.equal(list(root,x=>x.props['data-round-edge']).length,1);
 state.stale=true;root=tree();
 assert.match(label(root),/当前连接中断/);
 assert.match(find('button',x=>x.props['aria-label']?.includes('席位 2')).props['aria-label'],/未核对/);
});
