import {calendarTime,validRange} from './career.mjs';

const fields=['start','written','interview','deadline','next'];
const hour=3600000;
export const localTime=ms=>new Date(ms+8*hour).toISOString().slice(0,16);
export const momentLabel=value=>value.length===10?value:localTime(calendarTime(value)).replace('T',' ');
function applicable(item,field){
  if(item.stage==='已结束'||!item[field]||!validRange(item[field]))return false;
  return !(field==='deadline'&&['工作','实习'].includes(item.kind)&&['已投递','笔试','面试','已获 Offer'].includes(item.stage));
}
function label(item,field){
  if(field==='start')return item.kind==='升学'?'复试':item.eventType==='双选会'?'招聘会':item.eventType||'活动';
  if(field==='deadline')return ['工作','实习'].includes(item.kind)?'投递截止':'截止';
  return {written:'笔试',interview:'面试',next:'跟进'}[field];
}
function validAlarm(item,field,r){
  return fields.includes(field)&&applicable(item,field)&&r?.target===item[field]&&
    typeof r.when==='string'&&r.when.length===16&&validRange(r.when)&&calendarTime(r.when)<calendarTime(r.target)&&
    (r.read===undefined||typeof r.read==='boolean');
}
export function validReminders(item){
  const r=item.reminders;
  return r===undefined||!!(r&&typeof r==='object'&&!Array.isArray(r)&&Object.keys(r).length&&
    Object.entries(r).every(([key,alarm])=>validAlarm(item,key,alarm)));
}
// A changed appointment needs a new time. Never carry the old alarm to the new date.
export function pruneReminders(item){
  if(!item.reminders)return item;
  const keep=Object.entries(item.reminders).filter(([key,r])=>validAlarm(item,key,r));
  if(keep.length)item.reminders=Object.fromEntries(keep);
  else delete item.reminders;
  return item;
}
export function agenda(items,now=Date.now()){
  const result=[];
  for(const item of items)for(const field of fields){
    if(!applicable(item,field))continue;
    const start=item[field],time=calendarTime(start);
    if(time<=now)continue;
    const r=item.reminders?.[field];
    const reminder=validAlarm(item,field,r)?r:undefined;
    const due=Boolean(reminder&&!reminder.read&&calendarTime(reminder.when)<=now);
    result.push({item,field,start,time,reminder,due,label:label(item,field)});
  }
  return result.sort((a,b)=>a.time-b.time);
}
export function choices(entry){
  const day=entry.start.length===10;
  const anchor=day?calendarTime(entry.start+'T09:00'):entry.time;
  return (day?[24,72,168]:[1,24,72,168]).map(hours=>({
    hours,when:localTime(anchor-hours*hour),label:hours===1?'提前 1 小时':'提前 '+hours/24+' 天'
  }));
}
export function defaultChoice(entry,now=Date.now()){
  const preferred=entry.field==='deadline'||entry.label==='复试'?72:
    entry.label==='宣讲会'||entry.field==='next'?1:24;
  const options=choices(entry).filter(o=>calendarTime(o.when)>now);
  const best=options.filter(o=>o.hours<=preferred).at(-1)||options[0];
  if(best)return best.when;
  const next=localTime(now+Math.min((entry.time-now)/2,hour));
  return calendarTime(next)>now?next:'';
}
export function refreshTime(entries){
  let time=Infinity;
  for(const e of entries){
    time=Math.min(time,e.time);
    if(e.reminder&&!e.due&&!e.reminder.read)time=Math.min(time,calendarTime(e.reminder.when));
  }
  return time;
}
