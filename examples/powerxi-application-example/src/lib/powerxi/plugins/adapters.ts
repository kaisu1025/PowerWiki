import type { Platform } from '../platform';
import { details, node } from '../ui';
export const object=(value:unknown):Record<string,unknown>=>{if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('请求参数无效。');return value as Record<string,unknown>;};
export const text=(value:unknown,max=240)=>{if(typeof value!=='string'||!value||value.length>max)throw new Error('请求字段无效。');return value;};
export const uuid=(value:unknown)=>{const id=text(value,36);if(!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id))throw new Error('标识无效。');return id;};
export function createAdapters(platform:Platform,appId:string,releaseId:string,readOnly:boolean,signal:AbortSignal){
  const threadId=crypto.randomUUID(), urls=new Set<string>(), dialogs=new Set<HTMLDialogElement>();
  signal.addEventListener('abort',()=>{urls.forEach(url=>URL.revokeObjectURL(url));dialogs.forEach(dialog=>{dialog.close();dialog.remove();});},{once:true});
  return{
    async upload(value:unknown){
      if(readOnly)throw new Error('只读页面不能上传文件。');const input=object(value),name=text(input.name,255);
      let file:File;
      if(input.bytes instanceof ArrayBuffer){
        const mediaType=text(input.mediaType,120);if(!['image/png','image/jpeg','application/pdf'].includes(mediaType)||!input.bytes.byteLength||input.bytes.byteLength>(mediaType==='application/pdf'?8:7)*1024*1024)throw new Error('请选择大小符合要求的图片或 PDF。');
        file=new File([input.bytes],name,{type:mediaType});
      }else{if(typeof input.text!=='string'||new Blob([input.text]).size>1024*1024)throw new Error('文本上限为 1 MiB。');file=new File([input.text],name,{type:'text/plain'});}
      return(await platform.plugins.upload(appId,releaseId,threadId,file,{signal})).file;
    },
    async download(value:unknown){const input=object(value);const response=await platform.plugins.download(appId,releaseId,{threadId:uuid(input.threadId),id:uuid(input.id)},{signal});return{text:await response.text()};},
    async attachment(value:unknown){const response=await platform.plugins.attachments.download(appId,uuid(object(value).id),{signal});return{bytes:await response.arrayBuffer(),mediaType:response.headers.get('content-type')??'application/octet-stream'};},
    async knowledge(value:unknown){
      const input=object(value),binding=text(input.binding,64),documentId=text(input.documentId,120),taskId=input.taskId===undefined?undefined:uuid(input.taskId);
      const response=await platform.plugins.knowledge.source(appId,releaseId,{binding,documentId,taskId},{signal});const url=URL.createObjectURL(await response.blob());urls.add(url);
      const dialog=node('dialog'),link=node('a','下载已授权原文'),close=node('button','关闭');link.href=url;link.download='knowledge-source';close.type='button';
      close.addEventListener('click',()=>{dialog.close();dialog.remove();dialogs.delete(dialog);URL.revokeObjectURL(url);urls.delete(url);});dialog.append(node('h2','知识来源'),details('引用定位',{binding,documentId,taskId}),link,close);dialogs.add(dialog);document.body.append(dialog);dialog.showModal();return{opened:true};
    },
  };
}
