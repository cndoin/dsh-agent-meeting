import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
test('packaged browser entry registers native slot, tab guide, owner RPC and /meeting-panel', async () => {
  const source = await readFile(new URL('../client.js',import.meta.url),'utf8');
  let module;
  vm.runInNewContext(source,{window:{__ModuleLoader__:{load(value){module=value;}}}});
  assert.equal(module.id,'dsh-agent-meeting');
  const plugin = module.factory(name=>{assert.equal(name,'react'); return {createElement(){}};});
  const registered = {};
  plugin.apply({
    remote:{async $mount(value){registered.remote=value;}},
    sidebarRightTabs:{register(value){registered.tab=value;}},
    slots:{inject(v,callback){assert.equal(v,'sidebar.right.pane.tab');return callback();},
      register(props,pane){registered.slot=props;registered.pane=pane;}},
    commandUi:{register(value){registered.command=value;}},
    sidebarRight:{openTab(kind){registered.open=kind;}},
    inject(keys,callback){assert.ok(keys.includes('remote.agentMeetingRoom'));callback({remote:{agentMeetingRoom:{}}});},
    effect(fn){return fn();},
  });
  assert.equal(registered.tab.guide[0].title(),'Agent 会议');
  assert.equal(registered.slot.key,registered.tab.id);
  assert.equal(registered.remote.descriptors[0].method,'snapshot');
  assert.equal(registered.remote.descriptors[1].method,'transcript');
  assert.equal(registered.remote.descriptors[2].method,'control');
  assert.equal(registered.remote.descriptors[1].parameters[0].lookup,'agent');
  registered.command.ui.run({sessionId:'main'});
  assert.equal(registered.open,registered.tab.kind);
});
