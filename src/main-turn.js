import { createUserMessage } from '@deepseek-ai/dsh-llm';
// One actual main Agent follow-up, bound to its specific claimed inbox ID.
// No fallback to reading generic transcript/latest assistant message.
export function mainTurn(ctx, parent, prompt, onUnknown) {
  if (parent.status !== 'idle' || parent.inbox.nextTurn.length || parent.inbox.nextStep.length) return null;
  const goal = ctx.get('goals')?.get(parent);
  if (goal?.phase === 'active') return null;
  let run;
  try {
    // The maintenance lease proves true idle: public 'idle' also includes other maintenance.
    const lease=parent.runMaintenance(()=>{
      run=admit(ctx,parent,prompt,onUnknown);
      return Promise.resolve();
    });
    void lease.catch(()=>{});
    return run??null;
  } catch { return null; }
}
function admit(ctx,parent,prompt,onUnknown) {
  const input=createUserMessage({
    source:{kind:'dsh-agent-meeting-synthesis',form:'notice',summary:'会后综合：仅汇总已冻结的会议证据'},
    content:[{type:'text',text:prompt}],
  });
  return new Promise((resolve,reject)=>{
    const offs=[];
    let turn, final, started = false, steps = 0, timer, done=false, settling=false, admitted=false, attempted=false;
    const settle=(error,text)=>{
      if(done||settling)return;
      settling=true;
      if(error){
        const queued=[...parent.inbox.nextTurn,...parent.inbox.nextStep].some(m=>m.id===input.id);
        if(queued){
          try {
            if(!parent.inbox.remove(input.id)) throw Error('pending removal not confirmed');
          } catch {
            settling=false;
            onUnknown('旧综合请求是否还在队列无法确认，暂不允许重试');
            return;
          }
        }
      }
      done=true;clearTimeout(timer);
      for(const off of offs.reverse()){try{off();}catch{}}
      if(error) reject(error); else resolve(text);
    };
    try {
      // Reversible, exact-root admission fence while this follow-up alone runs.
      offs.push(parent.ctx.tools.restrict({allow:[]}));
      if(ctx.tools.getAll(parent).length!==0) throw Error('当前主会话配置无法关闭所有模型工具；未提交综合请求');
      offs.push(parent.ctx.tools.guard(()=> '会后综合不允许调用任何工具'));
      offs.push(parent.ctx.on('agent/inbox/inserted', payload=>{
        if(payload.agent===parent&&payload.message.id===input.id) admitted=true;
      }));
      offs.push(parent.ctx.on('agent/inbox/claimed', payload=>{
        if(payload.agent===parent && payload.message.id===input.id) turn=payload.turn;
      }));
      offs.push(parent.ctx.on('agent/inbox/discarded', payload=>{
        if(payload.agent===parent && payload.message.id===input.id&&!started) settle(Error('主 Agent 综合请求已取消'));
      }));
      offs.push(parent.ctx.on('agent/request-error', (payload,next)=>{
        if(payload.agent===parent&&payload.turn===turn) return Promise.resolve(undefined);
        return next();
      }));
      offs.push(ctx.on('session/event',(session,event)=>{
        if(session!==parent.session || turn===undefined)return;
        const d=event.data;
        if(event.type==='user/message' && d.id===input.id) started=true;
        if(d.turn!==turn)return;
        if(event.type==='step/start') steps++;
        if(event.type==='assistant/message'&&!d.interrupted){
          const blocks=d.message.content;
          const text=blocks.filter(b=>b.type==='text').map(b=>b.text).join('');
          if(text.trim())final=text;
        }
        if(event.type==='turn/end'){
          if(started&&d.reason.kind==='completed'&&steps===1&&final?.trim()) settle(null,final);
          else settle(Error('主 Agent 未完成唯一有效综合；保留原始会议记录'));
        }
      },{global:true}));
      timer=setTimeout(()=>onUnknown('尚未观察到主 Agent 收尾；当前不可重复发送'),90_000);
      timer.unref?.();
      attempted=true;
      parent.followup(input);
      void parent.whenIdle().then(()=>{
        if(!done)settle(Error('主 Agent 未确认完成该条综合请求'));
      },()=>settle(Error('主 Agent 综合未成功')));
    }catch(err){
      if(attempted && (started||admitted) && turn!==undefined) onUnknown('综合提交可能已开始，等待主会话确认');
      else settle(err);
    }
  });
}
