/* global Blob, clearTimeout, confirm, Event, localStorage, location, parent, requestAnimationFrame, scrollTo, scrollY, sessionStorage, setTimeout, TextEncoder, URL, URLSearchParams, window */
import {chinaDay} from './new-items-core.mjs';
export {chinaDay};
export const majors9 = ['电气工程及其自动化','建筑电气与智能化','电气工程与智能控制','电子信息工程','通信工程','微电子科学与工程','新一代电子信息技术（含量子技术等）','交通运输工程','电气工程'];
export const $ = (q, root=document) => root.querySelector(q);
export const $$ = (q, root=document) => [...root.querySelectorAll(q)];
export const esc = value => String(value??'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const options = (items, chosen='') => items.map(item=>`<option${chosen===item?' selected':''}>${esc(item)}</option>`).join('');
export const url = v=>/^https?:\/\/[^\s<>"']+$/i.test(v||'')?v:'';
export const external = (href,title,css='btn') => url(href)?`<a class="${css}" target="_blank" rel="noopener noreferrer" href="${esc(href)}">${esc(title)} ↗</a>`:'';
export const route = (path,label,cls='btn') => `<a href="/#${esc(path)}" target="_top" class="${cls}">${esc(label)}</a>`;
export function toast(text){
  let box=$('#ei-toast');
  if(!box){box=document.createElement('div');box.id='ei-toast';box.setAttribute('role','status');}
  ($('dialog[open]')||document.body).append(box);
  box.textContent=text;box.hidden=false;clearTimeout(box.timer);box.timer=setTimeout(()=>box.hidden=true,3000);
}
const key='ei.planner.v1';
export const stages=['已收藏','准备投递','已投递','笔试','面试','已获 Offer','已结束'];
export function data(){
  try{return JSON.parse(localStorage.getItem(key))||{items:[],profile:{}}}catch{return {items:[],profile:{}}}
}
export function save(changes) {
  try { localStorage.setItem(key,JSON.stringify({...data(),...changes})); }
  catch { toast('本机存储不可用，请检查空间或浏览器权限'); return false; }
  window.dispatchEvent(new Event('ei-change'));
  return true;
}
export const saved = id=>data().items.some(i=>i.id===id);
export function add(item){
  if(saved(item.id))return true;
  return save({items:[{stage:stages[0],...item},...data().items]});
}
export function favorite(item){
  if(saved(item.id)){
    const record=data().items.find(i=>i.id===item.id);
    if((record.stage!==stages[0]||record.notes||record.next||record.written||record.interview||record.applied)&&!confirm('取消收藏会同时移除此条进度和备注，确定移除？'))return;
    if(save({items:data().items.filter(i=>i.id!==item.id)}))toast('已移出我的清单');
  }else if(add(item))toast('已加入我的清单');
}
export const star = (id,title='',on=saved(id)) => `<button type="button" class="ei-star" data-star="${esc(id)}" aria-pressed="${on}" aria-label="${on?'取消收藏':'收藏'}${esc(title)}" title="${on?'取消收藏':'加入我的清单'}"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-linejoin="round" stroke-width="1.8"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.8L5 21V4a1 1 0 0 1 1-1Z"/></svg></button>`;
export function syncStars(){
  const ids=new Set(data().items.map(i=>i.id));
  for(const button of $$('[data-star]')){
    const on=ids.has(button.dataset.star);
    button.setAttribute('aria-pressed',String(on));
    button.title=on?'取消收藏':'加入我的清单';
    button.setAttribute('aria-label',(on?'取消收藏':'收藏')+button.getAttribute('aria-label').replace(/^(取消)?收藏/,''));
  }
}
export function download(filename,content,type){
  const a=document.createElement('a');
  a.download=filename;a.href=URL.createObjectURL(new Blob([content],{type}));a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
export function calendar({title,start,end,venue,source,id}){
  const clean=s=>String(s||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/([,;])/g,'\\$1');
  const stamp=t=>new Date(t).toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z');
  const dayOnly=start.length===10;
  const dt=t=>dayOnly?';VALUE=DATE:'+t.replaceAll('-',''):':'+stamp(t.length===16?t+':00+08:00':t);
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//EI//Career//CN','BEGIN:VEVENT','UID:'+encodeURIComponent(id||title+start)+'@dqjob2027','DTSTAMP:'+stamp(Date.now()),'DTSTART'+dt(start),...(end?['DTEND'+dt(end)]:[]),'SUMMARY:'+clean(title),'LOCATION:'+clean(venue),'DESCRIPTION:'+clean(source),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+clean(title),'TRIGGER:'+(dayOnly?'-P1D':'-PT1H'),'END:VALARM','END:VEVENT','END:VCALENDAR',''];
  const fold=line=>{let out='',len=0;for(const c of line){const n=new TextEncoder().encode(c).length;if(len+n>74){out+='\r\n ';len=1}out+=c;len+=n}return out};
  download(title.slice(0,45).replace(/[\\/:*?"<>|]/g,'')+'.ics',lines.map(fold).join('\r\n'),'text/calendar;charset=utf-8');
}
export async function excel(){
  if(!window.XLSX)await new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src='/vendor/xlsx.full.min.js';script.onload=resolve;script.onerror=reject;document.head.append(script);
  });
  return window.XLSX;
}
export function remember(name,value){
  try{if(value!==undefined)sessionStorage.setItem('ei.'+name,JSON.stringify(value));return JSON.parse(sessionStorage.getItem('ei.'+name))}catch{return null}
}
export function resumeScroll(name){
  const y=remember(name);
  if(y)requestAnimationFrame(()=>scrollTo({top:y,behavior:'instant'}));
  window.addEventListener('pagehide',()=>remember(name,scrollY));
}
export function heading(title,back='',actions=''){
  return `<header class="lead"><div>${back?route(...back,'back'):''}<h1>${esc(title)}</h1></div><div class="row">${actions}</div></header>`;
}
export const query=new URLSearchParams(location.search);
if(typeof window!=='undefined'){
  window.addEventListener('ei-change',syncStars);
  window.addEventListener('storage',syncStars);
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[target="_top"][href^="/#"]');
    if(a&&parent!==window&&!e.metaKey&&!e.ctrlKey&&parent.location.origin===location.origin){
      e.preventDefault();parent.location.hash=a.hash;
    }
  });
}
