import type { PluginLaunch } from '@powerxi/sdk';
import type { Platform } from '../platform';
import { createAdapters, object, text, uuid } from './adapters';
import { createAudioOpen } from './audio';
import { openTaskPanel } from '../interactions/task-panel';
import { message } from '../ui';
export function checkedUiUrl(launch:PluginLaunch,origin:string){
  const url=new URL(launch.uiUrl,origin);
  if(url.origin!==origin||url.pathname!==`/platform/v2/plugins/${encodeURIComponent(launch.appId)}/ui`||url.searchParams.get('releaseId')!==launch.releaseId)throw new Error('插件页面地址与本次发布不匹配。');
  return url.href;
}
export function mountPlugin(platform:Platform,launch:PluginLaunch,container:HTMLElement,status:HTMLElement){
  const frame=document.createElement('iframe'),controller=new AbortController();let port:MessagePort|undefined,closed=false;
  const ids=new Set<number>(),cleanupPanels=new Set<()=>void>();
  const supported=['resource-bindings-v1','tasks-v1','skill-task-v1','knowledge-v1','sop-v1','audio-v1','ocr-v1'];
  const features=(launch.features??[]).filter(feature=>supported.includes(feature));
  const adapters=createAdapters(platform,launch.appId,launch.releaseId,launch.readOnly===true,controller.signal);
  const audio=createAudioOpen(platform,{appId:launch.appId,releaseId:launch.releaseId,readOnly:launch.readOnly===true,signal:controller.signal});
  async function dispatch(method:string,value:unknown){
    controller.signal.throwIfAborted();
    if(method==='actions.call'){const input=object(value),action=text(input.action,64);if(!/^[a-z][a-zA-Z0-9]{0,63}$/.test(action))throw new Error('动作名无效。');return(await platform.plugins.action(launch.appId,launch.releaseId,action,input.input,{signal:controller.signal})).result;}
    if(method==='files.upload')return adapters.upload(value);
    if(method==='files.download')return adapters.download(value);
    if(method==='attachments.download')return adapters.attachment(value);
    if(method==='knowledge.open')return adapters.knowledge(value);
    if(method==='audio.open')return audio();
    if(method==='tasks.open'){
      if (!features.includes('tasks-v1')) throw new Error('此发布未声明任务详情能力。');
      const taskId = uuid(object(value).taskId);
      cleanupPanels.add(openTaskPanel(platform,launch.appId,taskId,launch.readOnly===true,controller.signal));return{opened:true};
    }throw new Error('父容器不支持此页面方法。');
  }
  function ready(event:MessageEvent){
    // The iframe has an opaque sandbox origin. Verify the exact Window source, then use a private MessagePort.
    if(closed||event.source!==frame.contentWindow||event.data?.type!=='powerxi:ready')return;
    port?.close();ids.clear();const channel=new MessageChannel();port=channel.port1;const current=port;
    current.onmessage=event=>{
      const {id,method,input}=event.data??{};
      if(!Number.isSafeInteger(id)||id<1||typeof method!=='string'||ids.has(id)||ids.size>=10_000)return;ids.add(id);
      void dispatch(method,input).then(result=>{if(!closed&&port===current)current.postMessage({id,result});},error=>{
        const explanation=message(error);status.textContent=explanation+(String(error?.code)==='PLUGIN_RELEASE_CHANGED'?' 请关闭并重新打开插件。':'');
        if(!closed&&port===current)current.postMessage({id,error:explanation});
      });
    };
    frame.contentWindow!.postMessage({type:'powerxi:connect',readOnly:launch.readOnly===true,features},'*',[channel.port2]);
  }
  frame.title=launch.name;frame.setAttribute('sandbox','allow-scripts allow-downloads');frame.referrerPolicy='no-referrer';
  frame.src=checkedUiUrl(launch,location.origin);window.addEventListener('message',ready);container.replaceChildren(frame);
  const close=()=>{if(closed)return;closed=true;controller.abort();port?.close();window.removeEventListener('message',ready);cleanupPanels.forEach(dispose=>dispose());frame.remove();};
  window.addEventListener('pagehide',close,{once:true});return()=>{window.removeEventListener('pagehide',close);close();};
}
