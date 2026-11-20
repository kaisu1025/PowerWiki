import type { PluginTask } from '@powerxi/sdk';
import type { Platform } from '../platform';
import { button, details, message, node } from '../ui';
import { renderApprovals } from './approvals';
import { approvePluginTask, resumePluginSop } from './plugin-actions';
import { collectForm } from './collect';
import { consumeEvents } from '../chat/sse';
export function openTaskPanel(platform: Platform, appId: string, taskId: string, readOnly: boolean, signal: AbortSignal) {
  const dialog=node('dialog'), status=node('p'), content=node('div'), events=node('pre'), toolbar=node('div');
  status.setAttribute('role','status');
  let observation:AbortController|undefined, closed=false;
  const close=()=>{if(closed)return;closed=true;observation?.abort();signal.removeEventListener('abort',close);dialog.close();dialog.remove();};
  const refresh=async()=>{const task=await platform.plugins.tasks.get(appId,taskId,{signal});if(!closed)render(task);};
  const run=async(work:()=>Promise<PluginTask>)=>{await work();await refresh();};
  function render(task:PluginTask){
    content.replaceChildren(node('p',`任务：${task.id} · ${task.status}`),node('p',task.text||'暂无结果'));
    if (task.citations.length) content.append(details('知识引用', task.citations));
    for(const native of task.runs){
      const section=node('section');section.append(node('h3',`模型运行 · ${native.status}`),node('p',native.runId));
      if(!readOnly){
        section.append(renderApprovals(native,(approval,approved)=>run(()=>approvePluginTask(platform,appId,taskId,native.runId,approval,approved)),status));
        if(native.recoverable)section.append(button('明确恢复该运行',async()=>{
          const current=await platform.plugins.tasks.get(appId,taskId,{signal}),latest=current.runs.find(item => item.runId === native.runId);
          if(latest?.runId!==native.runId||!latest.recoverable)throw new Error('恢复条件已变化，请刷新。');
          await run(()=>platform.plugins.tasks.recover(appId,taskId,native.runId,{signal}));
        },status));
      }
      if(native.recoveryBlockedReason)section.append(node('p',native.recoveryBlockedReason));content.append(section);
    }
    for(const workflow of task.sopRuns){
      const section=node('section');section.append(node('h3',`${workflow.name} · ${workflow.status}`),details('节点状态',workflow.nodes));
      const interaction=workflow.interaction;
      if(workflow.blockedReason)section.append(node('p',workflow.blockedReason));
      if(interaction){
        const payload=interaction.payload;
        if(typeof payload.instruction==='string')section.append(node('p',payload.instruction));
        if(payload.summary!==undefined)section.append(node('pre',typeof payload.summary==='string'?payload.summary:JSON.stringify(payload.summary,null,2)));
        section.append(details('本次交互要求',payload));
        if(workflow.canResume&&!readOnly){
          const presented={runId:workflow.runId,interactionId:interaction.id};
          if(payload.kind==='collect'){
            try{
              const {form,values}=collectForm(payload.fields);const submit=node('button','提交本次表单');submit.type='submit';form.append(submit);
              form.addEventListener('submit',async event=>{event.preventDefault();try{const inputs=values();form.querySelectorAll('input,select,button').forEach(item=>(item as HTMLInputElement).disabled=true);
                await run(()=>resumePluginSop(platform,appId,taskId,presented,{kind:'collect',values:inputs}));}
                catch(error){status.textContent=`${message(error)} 请点击“刷新任务”核对后再提交，未自动重试。`;}
              });section.append(form);
            }catch(error){section.append(node('p',message(error)));}
          }else if(payload.kind==='approval'){
            const fieldset=node('fieldset'),comment=node('textarea');comment.maxLength=2000;const label=node('label','确认说明（可选）');label.append(comment);fieldset.append(label);
            for(const [approved,label]of [[true,'同意继续流程'],[false,'拒绝本次流程']] as const)fieldset.append(button(label,async()=>{
              fieldset.disabled=true;await run(()=>resumePluginSop(platform,appId,taskId,presented,{kind:'approval',approved,comment:comment.value}));
            },status));section.append(fieldset);
          }else section.append(node('p','当前交互类型不在本示例支持范围，请使用对应的应用界面。'));
        }
      }content.append(section);
    }
  }
  toolbar.append(button('刷新任务',refresh,status),button('观察事件',async()=>{
    if(observation)throw new Error('请先停止当前观察。');
    const controller=new AbortController();observation=controller;
    const abort=()=>controller.abort();signal.addEventListener('abort',abort,{once:true});
    try{events.textContent='';await consumeEvents(await platform.plugins.tasks.observe(appId,taskId,{signal:controller.signal}),event=>{events.textContent=JSON.stringify(event,null,2);},controller.signal);}
    finally{signal.removeEventListener('abort',abort);observation=undefined;if(!closed)await refresh();}
  },status),button('停止观察',async()=>observation?.abort(),status));
  if(!readOnly)toolbar.append(button('取消后台任务',()=>run(()=>platform.plugins.tasks.cancel(appId,taskId,{signal})),status));
  toolbar.append(button('关闭详情',async()=>close(),status));dialog.append(node('h2','任务详情与人工交互'),toolbar,status,content,events);
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});signal.addEventListener('abort',close,{once:true});
  document.body.append(dialog);dialog.showModal();void refresh().catch(error=>status.textContent=message(error));return close;
}
