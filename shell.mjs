import {agenda,refreshTime} from './schedule.mjs';
import {data} from './career.mjs';
const frame=document.querySelector('#content');
const tabs=[...document.querySelectorAll('[role="tab"]')];
const extra={
  plan:['','plan.html','我的清单'],profile:['','plan.html?profile=1','我的偏好'],
  grid:['exams','grid.html','国家电网笔试'],
  knowledge:['exams','knowledge.html','常识积累'],
  positions:['exams','positions.html','考公考编选岗'],graduate:['exams','graduate.html','升学准备'],
  offer:['tools','offer.html','Offer 对比'],steps:['tools','steps.html','毕业办事'],
  fair:['events','fair.html','招聘会地图'],reader:['interview','interview.html','面试 100 问'],
  practice:['interview','practice.html','面试练习'],group:['interview','interview-group.html','无领导小组面试'],
  history:['exams','postgraduate/history-timeline.html','考研时间轴']
};
const plan=document.querySelector('#my-plan');
const badge=document.querySelector('#plan-count');
let reminderTimer;
function counts(){
  const entries=agenda(data().items);
  const n=entries.filter(e=>e.due).length;
  badge.hidden=!n;
  badge.textContent=n>99?'99+':String(n);
  plan.setAttribute('aria-label',n?'我的清单，'+n+' 条到期提醒':'我的清单');
  clearTimeout(reminderTimer);
  const at=refreshTime(entries);
  if(Number.isFinite(at))reminderTimer=setTimeout(counts,Math.min(86400000,Math.max(25,at-Date.now()+10)));
}
counts();
addEventListener('storage',e=>{if(!e.key||e.key==='ei.planner.v1')counts()});
addEventListener('focus',counts);
addEventListener('pageshow',counts);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)counts()});
function select(){
  const [name,params='']=location.hash.slice(1).split('?');
  const side=Object.hasOwn(extra,name)?extra[name]:null;
  const tab=tabs.find(t=>t.id==='tab-'+(side?side[0]:name))||tabs[0];
  const primary=side?.[0]!=='';
  tabs.forEach(t=>{
    t.setAttribute('aria-selected',String(primary&&t===tab));t.tabIndex=t===tab?0:-1;
  });
  plan.setAttribute('aria-current',primary?'false':'page');
  frame.parentElement.setAttribute('aria-labelledby',primary?tab.id:plan.id);
  frame.title=side?.[2]||tab.dataset.title;
  document.title=frame.title+' · 电气学院就业日历';
  const link=new URL(side?.[1]||tab.dataset.page,location.href);
  for(const [k,v] of new URLSearchParams(params))link.searchParams.set(k,v);
  frame.dataset.page=name||'events';
  frame.setAttribute('aria-busy','true');
  frame.contentWindow.location.replace(link.href);
}
frame.addEventListener('load',()=>{frame.removeAttribute('aria-busy');counts()});
for(const t of tabs)t.addEventListener('click',()=>{
  const name=t.id.slice(4);
  if(frame.dataset.page===name)window.dispatchEvent(new CustomEvent('ei-open-unread',{detail:name}));
  else location.hash=name;
});
window.addEventListener('hashchange',select);
select();
