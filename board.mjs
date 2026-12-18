import {reminderButton,setReminder,syncBells} from './reminders.mjs';
import {pruneReminders} from './schedule.mjs';
import {$,$$,esc,options,route,data,query,remember,star,favorite,chinaDay,toast,resumeScroll,add,save,external} from './career.mjs';
import {jobItem} from './new-items-core.mjs';
import {applicantCopy} from './applicant-copy.mjs';
import {matchMajor,grades,opening,educationText,internshipInfo,profileMatches} from './matching.mjs';

const kind=document.body.dataset.board, intern=kind==='internships';
let today=chinaDay();
const prefs=data().profile||{}, form=$('#filters'), detail=$('#detail'), cards=$('#cards');
const clean=t=>applicantCopy(String(t||'')).replace(/不再以旧高校页面[^。；]+。?/g,'').replace(/不改写为仅限男性。/g,'').replace(/原表另列本科专业，但不属于本站六个本科专业，本卡仅纳入交通运输工程硕士筛选。/g,'本科所列专业不含本院六个本科专业。').replace(/，本卡不纳入硕士筛选|，不按同属电气自动扩展/g,'').replace(/旧高校网址[^。]*本机访问超时[^。]*。?/g,'').replace(/(?:^|[；。])[^；。<]*(?:本机|本次(?:核查|访问|读取)|EgoLite|独立浏览器|HTTP\s*\d{3}|直接请求|自动访问|本轮检索)[^。<]*。?/g,' ').trim();
const text=t=>clean(t).replace(/<br\s*\/?>/gi,'；').replace(/<[^>]*>/g,'').replace(/&amp;/g,'&');
function rich(value){
  const raw=clean(value), template=document.createElement('template');
  template.innerHTML=raw;
  const render=n=>n.nodeName==='BR'?'<br>':n.nodeName==='A'?(external(n.getAttribute('href'),n.textContent,'inline')||esc(n.textContent)):n.nodeType===3?esc(n.textContent):[...n.childNodes].map(render).join('');
  return render(template.content);
}
function hash(key){
  let h=2166136261;
  for(const char of key)h=Math.imul(h^char.charCodeAt(0),16777619);
  return (h>>>0).toString(36);
}
const rows=jobs.map((j,index)=>{
  const id=jobItem(j).id, {due,state}=opening(j,today);
  return {...j,index,key:hash(id),id,state,due,info:intern?internshipInfo(j):{},search:[j.company,j.title,j.city,j.district,j.directions?.join(' '),j.requirements,j.content,j.intro].join(' ').toLowerCase()};
});
function syncDay(){
  const date=chinaDay();
  if(date===today)return false;
  today=date;
  for(const row of rows)Object.assign(row,opening(row,today));
  return true;
}
const select=(name,label,values)=>`<select name="${name}" aria-label="${label}"><option value="">${label}</option>${options(values)}</select>`;
const unique=vals=>[...new Set(vals.filter(Boolean))];
form.innerHTML=`<div class="search">
  <input aria-label="搜索企业、岗位或关键词" name="q" type="search" placeholder="搜索企业、岗位或关键词">
  ${select('major','全部专业',majors.map(m=>m.id))}${select('city','全部城市',unique(['福州','厦门','泉州',...rows.map(j=>j.city)]))}
  ${select('state','投递状态',['可投递','开放待确认','已截止'])}
  <button type="button" id="advanced" aria-expanded="false" aria-controls="extra">更多筛选</button>
  </div>
  <div id="extra" class="row" hidden>
    ${select('direction','全部方向',directions)}${select('level','匹配依据',grades)}
    ${select('degree','全部学历',['本科','硕士','博士'])}
    ${intern?select('days','每周能到岗',[2,3,4,5,6,7].map(n=>n+' 天'))+select('months','能实习多久',[1,2,3,4,5,6,9,12].map(n=>n+' 个月'))+select('money','最低日薪',[80,100,150,200,300].map(n=>n+' 元'))+'<label class="check"><input name="hire" type="checkbox">有转正机会</label>':''}
    <label class="check"><input type="checkbox" name="soon">7 天内截止</label>
    <label class="check"><input type="checkbox" name="saved">已收藏</label>
  </div><div id="active" class="row"></div>`;
const updated=$('.update-date');
updated.title=updated.textContent;
updated.textContent=updated.textContent.replace(/更新日期：\d+年(\d+)月(\d+)日/,'$1.$2 更新');
form.onsubmit=e=>e.preventDefault();
const order=$('#order'),mine=$('#mine');
let limit=18,results=[],active=null,profileOn=false;
const values=()=>Object.fromEntries(new FormData(form));
function expand(flag){
  $('#advanced').setAttribute('aria-expanded',String(flag));
  $('#extra').hidden=!flag;
}
$('#advanced').onclick=()=>expand($('#extra').hidden);
const store=()=>remember(kind,{filters:values(),order:order.value,limit,profileOn,expanded:!$('#extra').hidden});
function setFilters(f){
  form.reset();
  for(const [k,v] of Object.entries(f)){
    const el=form.elements.namedItem(k);
    if(!el)continue;
    if(el.type==='checkbox')el.checked=Boolean(v);
    else el.value=v;
  }
}
function record(j){
  return {id:kind+'-'+j.key,title:j.title,company:j.company,kind:intern?'实习':'工作',path:kind+'?id='+j.key,deadline:j.due,source:j.url,venue:j.city};
}
function flags(j,date=today){
  const badge=j.state==='可投递'?'ok':j.state==='已截止'?'ended':'warn';
  return `<span class="pill ${badge}">${j.state}</span>${j.due?`<span class="due">${esc(j.due.slice(0,4)===date.slice(0,4)?j.due.slice(5):j.due)} 截止</span>`:''}`;
}
const selectedMajor=()=>form.elements.major.value||(profileOn?prefs.major:'');
function summaryText(j,chosen){
  const r=text(j.requirements),pay=text(j.benefits);
  const salary=/冲突|不一致|未注明|历史|多岗|不作|面议|不同口径|原表|详情为|未明确|参考|曾列|时薪另|未标明/.test(pay)?'薪资见详情':
    pay.match(/(?:月薪|年薪|日薪|税前)?\s*\d+(?:\.\d+)?(?:[–—~至-]\d+(?:\.\d+)?)?\s*(?:[kK]|万元|元|万)(?:\s*[/／]\s*(?:日|天|月|年|小时))?/g)?.filter(s=>/年薪|月薪|日薪|[/／]|[Kk]/.test(s));
  const education=educationText(j.requirements).match(/(?:本科|硕士|博士|研究生)(?:及以上|以上|或硕士|在读)?|学历不限/g)||[];
  const degree=[...new Set(education)].filter(v=>!education.some(other=>other!==v&&other.startsWith(v))).slice(0,2).join('、');
  const payText=typeof salary==='string'?salary:salary?.length===1?salary[0]:salary?.length?'薪资见详情':'薪资未列明';
  const reqParts=r.split(/[。；]/).filter(p=>p.length>0);
  const direct=reqParts.find(p=>chosen&&j.grade<3&&matchMajor(p,chosen)===j.grade)||reqParts[0]||'';
  return '<div class="requirements"><b>'+esc(degree||'学历见详情')+'</b> · '+esc(payText)+'</div><div class="brief">'+esc(direct)+'</div>';
}
function card(j,marked){
  const chosen=selectedMajor(), info=j.info, slug=record(j).id;
  const summary=[j.city,...(intern?[info.days?'每周 '+info.days+' 天':'',info.months?info.months+' 个月':'',info.money?info.money+' 元/天起':'',info.hire?'可争取转正':'']:[]),...j.directions.slice(0,2)].filter(Boolean).slice(0,4);
  return `<article class="job-card card lift" id="job-${j.key}">
    <div class="between"><div class="row">${flags(j)}${chosen?`<button class="match-link" type="button" data-reason>${grades[j.grade]} ›</button>`:''}</div><div class="rem-actions">${j.due&&j.state!=='已截止'?reminderButton(slug,'deadline','indicator'):''}${star(slug,j.title,marked.has(slug))}</div></div>
    <h3><button type="button" class="job-title" data-open="${j.index}">${esc(text(j.title))}</button></h3>
    <div class="company-name">${esc(j.company)}</div>
    ${summaryText(j,chosen)}
    <div class="card-foot between"><span>${esc(summary.join(' · '))}</span><span class="go" aria-hidden="true">查看详情 ›</span></div>
  </article>`;
}
function renderCards(append=false){
  const marked=new Set(data().items.map(i=>i.id));
  if(!append)cards.replaceChildren();
  cards.insertAdjacentHTML('beforeend',results.slice(cards.children.length,limit).map(j=>card(j,marked)).join(''));
  if(!results.length)cards.innerHTML='<p class="empty card">没有符合条件的信息　<button id="clearAll">清空筛选</button></p>';
  $('#more').hidden=results.length<=limit;
  syncBells();
  store();
}
function filter(reset=true){
  syncDay();
  if(reset)limit=18;
  const f=values(),major=selectedMajor(),marked=new Set(data().items.map(i=>i.id));
  mine.setAttribute('aria-pressed',String(profileOn));
  const words=(f.q||'').trim().toLowerCase().split(/\s+/);
  $('#active').innerHTML=Object.entries(f).filter(([k,v])=>v&&!['q','major','city','state'].includes(k)).map(([k,v])=>`<button class="soft" type="button" data-remove="${k}" aria-label="移除筛选 ${esc(v==='on'?form.elements[k].parentNode.textContent:v)}">${esc(v==='on'?form.elements[k].parentNode.textContent:v)} ×</button>`).join('')+(profileOn?`<button type="button" class="soft" data-remove="mine">${esc(Object.values(prefs).filter(Boolean).join(' · '))} ×</button>`:'');
  results=rows.filter(j=>{
    if((f.city&&f.city!==j.city)||(f.state&&f.state!==j.state)||(f.major&&!j.majors.includes(f.major))||(f.direction&&!j.directions.includes(f.direction))||!words.every(w=>j.search.includes(w)))return false;
    if(!f.state&&!f.saved&&j.state==='已截止')return false;
    if(f.saved&&!marked.has(record(j).id))return false;
    if(f.soon&&(!j.due||j.due<today||Date.parse(j.due)-Date.parse(today)>7*864e5||j.state==='已截止'))return false;
    if(profileOn&&(j.state==='已截止'||!profileMatches(j,prefs)))return false;
    if(f.degree&&!profileMatches(j,{degree:f.degree,major}))return false;
    if(f.days&&(!j.info.days||j.info.days>parseInt(f.days)))return false;
    if(f.months&&(!j.info.months||j.info.months>parseInt(f.months)))return false;
    if(f.money&&(!j.info.money||j.info.money<parseInt(f.money)))return false;
    if(f.hire&&!j.info.hire)return false;
    j.grade=matchMajor(j.requirements,major);
    return !f.level||!major||grades[j.grade]===f.level;
  });
  form.elements.level.disabled=!major;
  if(!major&&f.level){form.elements.level.value='';return filter()}
  if(order.value==='匹配优先'&&!major)order.value='最新收录';
  order.querySelector('option:last-child').disabled=!major;
  const sortKey=j=>j.state==='已截止'?'z':j.due||'x';
  const ranks={'可投递':0,'开放待确认':1,'已截止':2};
  results.sort((a,b)=>(order.value==='可投递优先'?(ranks[a.state]-ranks[b.state]||(major?a.grade-b.grade:0)):order.value==='即将截止'?sortKey(a).localeCompare(sortKey(b)):order.value==='匹配优先'?(a.grade-b.grade||ranks[a.state]-ranks[b.state]):0)||(b.addedDate||'').localeCompare(a.addedDate||'')||a.index-b.index);
  $('#count').textContent=results.length+' 条招聘信息';
  renderCards();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)cards.animate([{opacity:.82,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:190});
}
function clear(){
  profileOn=false;form.reset();order.selectedIndex=0;expand(false);filter();
}
mine.onclick=()=>{
  if(!Object.values(prefs).some(Boolean)){window.top.location.hash='profile?from='+kind;return}
  profileOn=!profileOn;
  if(profileOn){form.elements.major.value='';order.value=prefs.major?'匹配优先':'可投递优先'}
  filter();
};
$('#active').onclick=e=>{
  const key=e.target.closest('button')?.dataset.remove;
  if(!key)return;
  if(key==='mine')profileOn=false;
  else if(form.elements[key].type==='checkbox')form.elements[key].checked=false;
  else form.elements[key].value='';
  filter();
};
form.oninput=()=>filter();
order.onchange=()=>filter();
$('#resetButton').onclick=clear;
$('#more').onclick=()=>{
  if(syncDay())filter(false);
  const before=limit;limit+=24;renderCards(true);
  cards.children[before]?.querySelector('button.job-title')?.focus({preventScroll:true});
};
function openJob(j,reason=false){
  if(!j)return;
  if(syncDay())filter(false);
  active=j;
  const item=record(j),major=selectedMajor();
  const target=/^(https?:\/\/|mailto:|tel:)/i.test(j.url)?j.url:'';
  const parts=String(j.requirements||'').split(/<br\s*\/?>/i);
  if(major)parts.sort((a,b)=>matchMajor(a,major)-matchMajor(b,major));
  const facts=[['工作地点',[j.city,j.district].filter(Boolean).join(' · ')],['时间',j.duration||'截止时间未公布'],['薪酬福利',j.benefits||'未公布']];
  const links=(j.eventSourceIds||[]).map((id,i)=>route('events?id='+encodeURIComponent(id),'关联活动'+(j.eventSourceIds.length>1?i+1:''),'btn soft')).join('');
  detail.innerHTML=`<div class="bar between"><div class="row" data-status-day="${today}" role="status">${flags(j)}</div><div class="row">${star(item.id,j.title)}<button aria-label="关闭详情" data-close>关闭</button></div></div>
  <section class="body stack">
   <h2 id="detail-title">${esc(text(j.title))}</h2><strong>${esc(j.company)}</strong>
   <div class="row">
    ${target?`<a class="btn primary" data-job-source href="${esc(target)}" target="_blank" rel="noopener noreferrer">${esc(j.state==='已截止'?'查看原公告':j.actionLabel||'查看招聘原文')} ↗</a>`:''}
    ${j.state==='已截止'?'':'<button data-applied>记录已投递</button>'}
    ${j.copyValue?`<button data-copy>${esc(j.copyLabel||'复制')}</button>`:''}
    ${j.due&&j.state!=='已截止'?reminderButton(item.id,'deadline'):''}${links}
   </div>
   <dl class="facts">${facts.filter(([,v])=>v).map(([k,v])=>`<dt>${k}</dt><dd>${rich(v)}</dd>`).join('')}</dl>
   <h3 id="why" tabindex="-1">岗位要求</h3><div class="rows">${parts.filter(Boolean).map(p=>`<p>${major?`<span class="pill">${esc(major)} · ${grades[matchMajor(p,major)]}</span> `:''}${rich(p)}</p>`).join('')||'未公布'}</div>
   ${j.content?`<h3>工作内容</h3><div>${rich(j.content)}</div>`:''}
   ${clean(j.note)?`<div class="notice soft">${rich(j.note)}</div>`:''}
   <details><summary>企业与信息来源</summary><p>${rich(j.intro)}</p><p class="muted">${rich(j.source)}　${esc(j.addedDate)} 收录</p></details>
  </section>`;
  syncBells();
  if(!detail.open)detail.showModal();
  detail.scrollTop=0;
  if(reason){$('#why').focus({preventScroll:true});$('#why').scrollIntoView({block:'center'})}
}
detail.onclick=async e=>{
  refreshDay();
  const b=e.target.closest('button');if(!b||b.hidden)return;
  const item=record(active);
  if(b.hasAttribute('data-close'))detail.close();
  if(b.hasAttribute('data-star'))favorite(item);
  if(b.hasAttribute('data-remind'))setReminder(item,'deadline');
  if(b.hasAttribute('data-copy')){
    try{await navigator.clipboard.writeText(active.copyValue);b.textContent='已复制'}catch{b.textContent=active.copyValue}
  }
  if(b.hasAttribute('data-applied')){
    const existing=data().items.find(i=>i.id===item.id);
    if(existing?.reminders?.deadline){
      if(!confirm('标为已投递后将移除投递截止的站内提醒，确定继续？'))return;
    }else if(existing&&!['已收藏','准备投递','已投递'].includes(existing.stage)&&!confirm('将当前进度改为已投递？'))return;
    const applied={...item,...existing,stage:'已投递',applied:existing?.applied||chinaDay()};
    pruneReminders(applied);
    if(existing?save({items:data().items.map(i=>i.id===item.id?applied:i)}):add(applied))b.textContent='已记入清单';
  }
};
detail.onclose=()=>{if(form.elements.saved.checked||chinaDay()!==today)filter(false)};
cards.onclick=e=>{
  if(e.target.closest('#clearAll'))return clear();
  const el=e.target.closest('article');if(!el)return;
  const j=rows[el.querySelector('[data-open]').dataset.open];
  if(e.target.closest('[data-remind]'))return setReminder(record(j),'deadline');
  if(e.target.closest('[data-star]')){favorite(record(j));if(form.elements.saved.checked)filter(false)}
  else if(!window.getSelection().toString())openJob(j,!!e.target.closest('[data-reason]'));
};
$('#updates').ontoggle=()=>{
  const host=$('#updates .rows');if(host.childElementCount)return;
  host.innerHTML=updateLogs.map(l=>{
    const items=l.items?.filter(i=>!i.kind||i.kind===(intern?'实习':'就业'));
    return items?.length?`<details><summary>${esc(l.date)} · ${items.length} 条</summary>${items.map(i=>`<p>${esc(i.title)}　${esc(text(i.detail))}</p>`).join('')}</details>`:'';
  }).join('');
};
const last=remember(kind);
if(last){setFilters(last.filters);order.value=last.order;profileOn=last.profileOn&&Object.values(prefs).some(Boolean);limit=last.limit;expand(last.expanded)}
if(query.has('q')){setFilters(Object.fromEntries(query));profileOn=false}
if(query.has('mine')&&Object.values(prefs).some(Boolean)){profileOn=true;setFilters({});order.value=prefs.major?'匹配优先':'可投递优先'}
if(query.has('event')){
  const index=rows.find(j=>j.eventSourceIds?.includes(query.get('event')));
  if(index)openJob(index);
}
filter(false);
if(!query.has('q'))resumeScroll(kind+'-y');
if(query.has('id')){
  const j=rows.find(j=>j.key===query.get('id'));
  if(j)openJob(j);else toast('未找到这条信息，请按企业名称搜索');
}
window.addEventListener('message',e=>{
  if(e.source===parent&&e.origin===location.origin&&e.data?.type==='ei-open-job')openJob(rows.find(j=>j.id===e.data.id));
});
function refreshDay(){
  const date=chinaDay();
  if(document.hidden||date===today)return;
  if(!detail.open){filter(false);return}
  const badge=$('[data-status-day]',detail);
  if(badge.dataset.statusDay===date)return;
  badge.dataset.statusDay=date;
  const status=opening(active,date);
  badge.innerHTML=flags(status,date);
  if(status.state==='已截止'){
    const source=$('[data-job-source]',detail);
    if(source)source.textContent='查看原公告 ↗';
    for(const button of $$('[data-applied],[data-remind]',detail)){
      if(document.activeElement===button)(source||$('[data-close]',detail)).focus({preventScroll:true});
      button.hidden=true;
      button.dataset.expired="true";
    }
  }
}
window.addEventListener('focus',refreshDay);
document.addEventListener('visibilitychange',refreshDay);
window.setInterval(refreshDay,60000);
