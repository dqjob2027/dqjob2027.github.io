/* global window, navigator, File, confirm */
import {$,$$,data,esc,save,toast,stages,calendarTime,calendarText,download} from './career.mjs';
import {agenda,choices,defaultChoice,localTime,momentLabel,pruneReminders} from './schedule.mjs';

const bell='<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8"><path d="M18 8a6 6 0 0 0-12 0c0 6-2.5 7-2.5 9h17C20.5 15 18 14 18 8Z"/><path d="M10 20a2.4 2.4 0 0 0 4 0"/></svg>';
export function reminderButton(id,field,mode='full'){
  return `<button type="button" class="rem-bell" data-remind="${esc(id)}" data-slot="${field}" data-mode="${mode}" aria-haspopup="dialog" aria-label="设置提醒" ${mode==='indicator'?'hidden':''}>${bell}${mode==='full'?'<span>设置提醒</span>':''}</button>`;
}
export function syncBells(){
  const buttons=$$('[data-remind]');
  if(!buttons.length)return;
  const map=new Map(data().items.map(i=>[i.id,i]));
  const now=Date.now();
  for(const b of buttons){
    const item=map.get(b.dataset.remind),field=b.dataset.slot;
    const r=item?.reminders?.[field];
    const on=r&&r.target===item[field]&&calendarTime(r.target)>now;
    const action=on?'修改提醒':'设置提醒';
    b.hidden=!!(b.dataset.expired||(b.dataset.mode==='indicator'&&!on)||(item?.stage==='已结束')||
      (field==='deadline'&&item&&['工作','实习'].includes(item.kind)&&!['已收藏','准备投递'].includes(item.stage)));
    b.classList.toggle('is-set',!!on);
    b.title=on?momentLabel(r.when)+' · '+action:action;
    b.setAttribute('aria-label',action+(item?' · '+item.title:''));
    if($('span',b))$('span',b).textContent=on?'已设提醒':action;
  }
}
window.addEventListener('ei-change',syncBells);
window.addEventListener('storage',syncBells);

function exportCalendar(dlg,entry,at){
  const {item,field,label,start}=entry;
  const subject=[item.company,item.title].filter(Boolean).join(' · ');
  const title=label+' · '+subject;
  const id=item.id+'-'+field;
  const text=calendarText({id,title,start,end:field==='start'?item.end:null,at,venue:item.venue,source:item.source});
  const name=title.slice(0,56).replace(/[\\/:*?"<>|\r\n]/g,'')+'.ics',type='text/calendar';
  dlg.innerHTML=`<div class="rem-body"><h2 id="rem-title">站内提醒已保存</h2>
    <p class="rem-status" role="status"></p><div class="rem-foot">
    <button type="button" data-download>下载日历文件</button><button type="button" class="rem-primary">完成</button></div></div>`;
  const status=$('.rem-status',dlg);
  $('.rem-primary',dlg).onclick=()=>dlg.close();
  $('.rem-primary',dlg).focus();
  if(!text){status.textContent='日程起止时间有误，未导出。';$('[data-download]',dlg).hidden=true;return}
  const fallback=()=>{
    download(name,text,type+';charset=utf-8');
    status.textContent='请用日历应用打开 .ics 文件并确认导入。';
    $('[data-download]',dlg).textContent='重新下载';
  };
  $('[data-download]',dlg).onclick=fallback;
  // Share only on supported touch devices. Opening the share sheet never proves an import.
  if(navigator.maxTouchPoints>0&&navigator.canShare&&navigator.share&&typeof File!=='undefined'){
    try{
      const files=[new File([text],name,{type})];
      if(navigator.canShare({files})){
        status.textContent='请在系统菜单选择日历应用并确认导入。';
        navigator.share({files}).catch(err=>{
          status.textContent=err.name==='AbortError'?'已取消分享，仍可下载日历文件。':'系统未能打开分享菜单，请下载日历文件。';
        });
        return;
      }
    }catch{ /* File sharing can be unavailable in embedded browsers. */ }
  }
  fallback();
}
export function setReminder(record,field,useSource=false){
  if($('.remind-dialog[open]'))return;
  const original=data().items.find(i=>i.id===record.id);
  const item={stage:stages[0],...record,...original};
  if(field==='start'&&record.eventType)item.eventType=record.eventType;
  const changed=original?.[field]&&record[field]&&calendarTime(original[field])!==calendarTime(record[field]);
  const useSaved=changed&&!useSource&&calendarTime(original[field])>Date.now();
  if(!useSaved&&(!original?.[field]||changed)){
    item[field]=record[field];
    if(field==='start'){item.end=record.end;item.venue=record.venue}
  }
  const schoolKey=record.kind==='升学'&&record.id.startsWith('grad-')?record.id.slice(5):null;
  const schoolTime=()=>data().schools?.find(i=>i.key===schoolKey)?.time;
  const openedTime=schoolKey?schoolTime():null;
  const entry=agenda([item]).find(e=>e.field===field);
  if(!entry){toast('该日程已过期或已完成');return}
  const {start,time,label,reminder}=entry;
  const now=Date.now(),options=choices(entry),selected=reminder?.when||defaultChoice(entry,now);
  const custom=!options.some(o=>o.when===selected&&calendarTime(o.when)>now);
  const dlg=document.createElement('dialog');
  dlg.className='remind-dialog';
  dlg.setAttribute('aria-labelledby','rem-title');
  dlg.innerHTML=`<form class="rem-body">
   <div class="rem-head"><h2 id="rem-title">${bell}${reminder?'修改提醒':'设置提醒'}</h2><button type="button" data-dismiss aria-label="关闭提醒设置">×</button></div>
   <div class="rem-subject"><strong>${esc(item.company||item.title)}</strong>
    ${item.company&&item.title!==item.company?'<span>'+esc(item.title)+'</span>':''}
    <div>${useSaved?'清单 · ':''}${esc(label)} &nbsp; ${esc(momentLabel(start))}</div>
    ${useSaved?'<button type="button" data-switch-date>改用页面日期 '+esc(momentLabel(record[field]))+'</button>':''}</div>
   <fieldset><legend>提醒时间<span>北京时间</span></legend>
    <div class="rem-options">${options.map(o=>`<button type="button" data-when="${o.when}" aria-pressed="${!custom&&selected===o.when}" ${calendarTime(o.when)<=now?'disabled':''}>${o.label}</button>`).join('')}<button type="button" data-when="" aria-pressed="${custom}">自定义</button></div>
    <input name="at" type="datetime-local" aria-label="自定义提醒时间（北京时间）" min="${localTime(now+60000)}" max="${localTime(time-1)}" value="${esc(selected)}" ${custom?'':'hidden'}>
    <output aria-live="polite"></output>
   </fieldset>
   <label class="rem-copy"><input name="export" type="checkbox">同时添加到系统日历</label>
   <p class="rem-hint"></p><p class="rem-error" role="alert"></p>
   <div class="rem-foot">${reminder?'<button type="button" class="rem-remove">取消提醒</button>':''}
   <button type="submit" class="rem-primary">${reminder?'保存修改':'确认设置提醒'}</button></div>
  </form>`;
  const form=$('form',dlg),input=form.elements.at,copy=form.elements.export,error=$('.rem-error',dlg);
  const close=()=>dlg.close();
  dlg.onclose=()=>dlg.remove();
  $('[data-dismiss]',dlg).onclick=close;
  if(useSaved)$('[data-switch-date]',dlg).onclick=()=>{
    close();dlg.remove();setReminder(record,field,true);
  };
  const explain=()=>{
    $('.rem-hint',dlg).textContent=copy.checked?'保存后，请在日历应用中确认导入。':'站内提醒仅在本机打开网站时显示。';
  };
  copy.onchange=explain;explain();
  const preview=()=>{
    error.textContent='';
    $('output',dlg).textContent=input.hidden?momentLabel(input.value)+' 提醒':'';
    if(!input.hidden&&input.value&&calendarTime(input.value)<=Date.now())error.textContent='原提醒时间已过，请选择新的时间。';
  };
  for(const button of $$('[data-when]',dlg))button.onclick=()=>{
    for(const b of $$('[data-when]',dlg))b.setAttribute('aria-pressed',String(b===button));
    input.hidden=!!button.dataset.when;
    if(input.hidden)input.value=button.dataset.when;else input.focus();
    preview();
  };
  input.oninput=preview;
  function write(value){
    const items=data().items,index=items.findIndex(i=>i.id===item.id);
    if((schoolKey&&schoolTime()!==openedTime)||JSON.stringify(items[index])!==JSON.stringify(original)){
      error.textContent='清单已在其他窗口更新，请关闭后重新设置。';return false;
    }
    const updated={...item,reminders:{...item.reminders}};
    if(value)updated.reminders[field]={when:value,target:start};
    else delete updated.reminders[field];
    pruneReminders(updated);
    if(index<0)items.unshift(updated);else items[index]=updated;
    if(!save({items})){error.textContent='未能保存，请检查浏览器存储权限。';return false}
    return true;
  }
  if(reminder)$('.rem-remove',dlg).onclick=()=>{
    if(confirm('取消这条站内提醒？清单记录会保留，已导入的系统日程需在日历中单独删除。')&&write('')){
      close();toast('已取消站内提醒');
    }
  };
  form.noValidate=true;
  form.onsubmit=e=>{
    e.preventDefault();
    const at=input.value,stamp=calendarTime(at);
    if(!Number.isFinite(stamp)||stamp<=Date.now()||stamp>=time||!input.validity.valid){
      error.textContent='请选择当前时间之后、日程到来之前的时间。';return;
    }
    if(changed&&!useSaved&&!confirm('此日期与清单中保存的日期不同。按当前页面更新日期和提醒？'))return;
    if(!write(at))return;
    if(copy.checked)exportCalendar(dlg,entry,at);
    else {close();toast(original?'已保存站内提醒':'已设置提醒并加入我的清单')}
  };
  document.body.append(dlg);
  preview();dlg.showModal();
}
