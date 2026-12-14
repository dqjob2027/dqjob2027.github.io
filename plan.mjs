import {$,$$,esc,options,route,heading,data,save,query,majors9,stages,calendar,excel,download,toast,chinaDay} from './career.mjs';
const host=$('main');
const directions='嵌入式 C/C++ 电路设计 硬件测试 软件测试 无线通信 通信网络 数据处理 IC设计 芯片验证 版图 EDA 半导体工艺 电气控制 PLC/自动化 电力电子 供配电 建筑智能化 楼宇自控 弱电系统 电气调试 量子技术 交通规划 智能交通 轨道交通'.split(' ');
const fields={major:['专业',majors9],degree:['学历',['本科','硕士','博士']],city:['意向城市'],direction:['方向',directions],english:['英语',['未过四级','四级','六级']],nature:['企业性质',['国企','央企','民营','外资','事业单位']]};
function preferences(){
  const p=data().profile||{},back=['jobs','internships','events'].includes(query.get('from'))?query.get('from'):'plan';
  host.innerHTML=heading('我的偏好',[back,'返回'])+`<form class="card stack" id="preferences">
  <div class="grid">${Object.entries(fields).map(([k,[label,vals]])=>`<label>${label}${vals?`<select name="${k}"><option value="">不限</option>${options(vals,p[k])}</select>`:`<input name="${k}" maxlength="20" value="${esc(p[k])}" placeholder="不限">`}</label>`).join('')}</div>
  <div class="row"><button class="primary">保存偏好</button><button type="button" id="clear">清空条件</button><small>只保存在此浏览器，岗位资格以原公告为准</small></div></form>`;
  $('#clear').onclick=()=>$$('select,input').forEach(el=>el.value='');
  $('#preferences').onsubmit=e=>{
    e.preventDefault();
    const profile=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,v.trim()]));
    if(save({profile}))top.location.hash=back+(back==='plan'?'':'?mine=1');
  };
}
const types=['工作','实习','活动','考公考编','升学','其他'];
const keyDate=(i,today)=>{
  const dates=[i.next,i.written,i.interview,i.start,i.deadline].filter(Boolean).sort();
  return dates.find(t=>t.slice(0,10)>=today)||dates.at(-1)||'';
};
const format=str=>str?.slice(0,16).replace('T',' ')||'';
let kind='',stage='',q='',renderedDay='';
function list(){
  const today=chinaDay();
  renderedDay=today;
  const items=data().items;
  const dateOf=i=>keyDate(i,today);
  const upcoming=items.filter(i=>i.stage!=='已结束'&&dateOf(i)&&dateOf(i).slice(0,10)>=today).sort((a,b)=>dateOf(a).localeCompare(dateOf(b)));
  $('#upcoming').innerHTML=upcoming.slice(0,5).map((item,n)=>{
    const start=dateOf(item);
    const conflict=upcoming.some((i,k)=>n!==k&&start.length>10&&dateOf(i).length>10&&(start===dateOf(i)||(!item.next&&!i.next&&item.end&&i.end&&i.start<item.end&&item.start<i.end)));
    return `<button data-edit="${esc(item.id)}"><span>${format(start).slice(5)}</span>${esc(item.company||item.title)}${conflict?'<b class="pill warn">时间重叠</b>':''}</button>`;
  }).join('');
  const picked=items.map((item,index)=>({item,index})).filter(({item:i})=>(!kind||i.kind===kind)&&(!stage||i.stage===stage)&&[i.title,i.company,i.notes].join(' ').toLowerCase().includes(q.toLowerCase()));
  $('#list').innerHTML=picked.map(({item:i,index})=>`<article class="progress-row">
    <div>${i.path?route(i.path,i.title,''):`<strong>${esc(i.title)}</strong>`}<p class="muted">${esc([i.kind,i.company,i.venue].filter(Boolean).join(' · '))}</p></div>
    <select data-record="${esc(i.id)}" aria-label="${esc(i.title)}进度">${options(stages,i.stage)}</select>
    <span class="muted">${esc(format(dateOf(i)))||'—'}</span>
    <button data-edit="${esc(i.id)}">编辑</button></article>`).join('')||`<div class="empty">${items.length?'没有符合条件的记录':'还没有收藏'}<div class="row" style="justify-content:center;margin-top:14px">${route('jobs','找工作')}${route('events','看活动')}${route('positions','选岗位')}</div></div>`;
}
function edit(id){
  const item=id?data().items.find(i=>i.id===id):{stage:stages[0]},dlg=$('dialog');
  if(!item){list();return}
  function current(){
    const items=data().items;
    if(id&&JSON.stringify(items.find(i=>i.id===id))!==JSON.stringify(item)){
      $('#feedback').textContent='此记录已在其他窗口更改，关闭后重新打开可查看最新内容。';return;
    }
    return items;
  }
  dlg.innerHTML=`<form class="body stack"><div class="between"><h2 id="edit-title">${!id?'添加记录':'编辑记录'}</h2><button type="button" data-close>关闭</button></div>
  <label>岗位或事项<input required name="title" value="${esc(item.title)}" maxlength="1500"></label>
  <div class="grid keep">
   <label>类别<select name="kind">${options(types,item.kind)}</select></label><label>进度<select name="stage">${options(stages,item.stage)}</select></label>
   <label>企业或院校<input name="company" value="${esc(item.company)}"></label>
   <label>投递日期<input name="applied" type="date" value="${esc(item.applied)}"></label>
  </div>
  <div class="grid"><label>笔试时间<input type="datetime-local" name="written" value="${esc(item.written)}"></label>
   <label>面试时间<input type="datetime-local" name="interview" value="${esc(item.interview)}"></label></div>
  <label>截止日期<input type="date" name="deadline" value="${esc(item.deadline?.slice(0,10))}"></label>
  <label>下次跟进（北京时间）<input name="next" type="datetime-local" value="${esc(item.next)}"></label>
  <label>备注<textarea name="notes" rows="3" maxlength="5000">${esc(item.notes)}</textarea></label>
  <div class="row"><button class="primary">保存</button><button type="button" id="ics">加入日历</button>${!id?'':'<button type="button" class="danger" id="remove">移除记录</button>'}</div>
  <p id="feedback" role="status"></p></form>`;
  const form=$('form',dlg);
  const read=()=>({...item,id:item.id||crypto.randomUUID(),...Object.fromEntries(new FormData(form))});
  $('[data-close]',dlg).onclick=()=>dlg.close();
  $('#ics').onclick=()=>{
    const i=read(),start=keyDate(i,chinaDay());
    if(!start||!i.title.trim()){$('#feedback').textContent='请填写标题和提醒日期';return}
    calendar({...i,start,end:start===i.start?i.end:null,id:i.id+'-'+start});
  };
  if(id)$('#remove').onclick=()=>{
    const items=current();if(!items)return;
    if(confirm('将从本机移除这条记录及备注，确认删除？')&&save({items:items.filter(i=>i.id!==item.id)})){dlg.close();list()}
  };
  form.onsubmit=e=>{
    e.preventDefault();
    if(!form.elements.title.value.trim())return;
    const items=current();if(!items)return;
    const updated=read();
    if(updated.stage==='已投递'&&!updated.applied)updated.applied=chinaDay();
    if(!id)items.unshift(updated);else items[items.findIndex(i=>i.id===id)]=updated;
    if(save({items})){dlg.close();list()}
  };
  dlg.showModal();
}
async function exportTable(){
  const x=await excel(),book=x.utils.book_new();
  const rows=data().items.map(i=>[i.kind,i.company,i.title,i.stage,i.applied,i.deadline,format(i.start),format(i.written),format(i.interview),i.next,i.venue,i.notes,i.source]);
  const sheet=x.utils.aoa_to_sheet([['类型','单位','岗位或事项','进度','投递日期','截止日期','活动开始','笔试','面试','下次跟进','地点','备注','来源'],...rows]);
  sheet['!cols']=[12,30,42,14,15,15,22,22,22,22,30,40,48].map(wch=>({wch}));
  x.utils.book_append_sheet(book,sheet,'我的清单');
  x.writeFile(book,'我的清单-'+chinaDay()+'.xlsx');
}
async function restore(file){
  if(!file)return;
  try{
    if(file.size>5e6)throw Error();
    const v=JSON.parse(await file.text());
    const strings=obj=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.values(obj).every(x=>typeof x==='string'||x==null);
    if(v.format!=='ei-plan-1'||!Array.isArray(v.items)||!strings(v.profile)||!v.items.every(i=>strings(i)&&i.id&&i.title&&types.includes(i.kind)&&stages.includes(i.stage)&&(!i.path||/^(jobs|internships|events|graduate|positions|fair|steps|practice)(\?[^#]*)?$/.test(i.path))&&[i.next,i.start,i.end,i.applied,i.deadline,i.written,i.interview].every(x=>!x||(/^\d{4}-\d\d-\d\d/.test(x)&&!isNaN(Date.parse(x))))))throw Error();
    const schools=v.schools??data().schools??[],materials=v.materials??data().materials??[];
    if(!Array.isArray(schools)||!schools.every(({personal,...s})=>personal===true&&strings(s)&&s.key&&s.school&&s.name&&(!s.time||!isNaN(Date.parse(s.time))))||new Set(schools.map(i=>i.key)).size!==schools.length||new Set(v.items.map(i=>i.id)).size!==v.items.length)throw Error();
    if(!Array.isArray(materials)||!materials.every(n=>Number.isInteger(n)&&n>=0&&n<7))throw Error();
    if(!confirm('将恢复 '+v.items.length+' 条记录并替换本机清单、偏好'+(v.schools?'、个人院校和复试材料进度':'')+'。此操作无法撤销，建议先备份。'))return;
    if(save({items:v.items,profile:v.profile,schools,materials})){list();toast('恢复完成')}
  }catch{toast('备份内容无效，原清单已保留')}
}
function planner(){
  host.innerHTML=heading('我的清单','',route('profile','我的偏好')+'<button class="primary" data-edit="">＋ 添加记录</button>')+`
  <div class="stack">
   <div class="stack" id="upcoming" aria-label="近期安排"></div>
   <section class="card stack">
    <div class="row"><input class="grow" type="search" placeholder="搜索记录" aria-label="搜索记录" id="q"><select id="kind" aria-label="类别"><option value="">全部类别</option>${options(types)}</select><select id="stage" aria-label="进度"><option value="">全部进度</option>${options(stages)}</select></div>
    <div id="list" class="rows"></div>
   </section>
   <div class="between"><small>清单和偏好仅保存在此浏览器</small><div class="row"><button id="xlsx">导出 Excel</button><button id="backup">备份清单</button><button id="restore">恢复清单</button><input id="file" type="file" accept=".json" hidden></div></div>
  </div><dialog aria-labelledby="edit-title"></dialog>`;
  host.onclick=e=>{const btn=e.target.closest('[data-edit]');if(btn)edit(btn.dataset.edit)};
  window.addEventListener('storage',list);
  const refreshDay=()=>{if(!document.hidden&&chinaDay()!==renderedDay)list()};
  window.addEventListener('focus',refreshDay);
  document.addEventListener('visibilitychange',refreshDay);
  window.setInterval(refreshDay,60000);
  $('#kind').onchange=e=>{kind=e.target.value;list()};
  $('#stage').onchange=e=>{stage=e.target.value;list()};
  $('#q').oninput=e=>{q=e.target.value;list()};
  $('#list').onchange=e=>{
    const items=data().items,i=items.find(v=>v.id===e.target.dataset.record);
    if(!i){list();return}
    i.stage=e.target.value;if(i.stage==='已投递'&&!i.applied)i.applied=chinaDay();
    save({items});list();
  };
  $('#backup').onclick=()=>download('我的清单-'+chinaDay()+'.json',JSON.stringify({format:'ei-plan-1',items:data().items,profile:data().profile,schools:data().schools||[],materials:data().materials||[]}),'application/json');
  $('#xlsx').onclick=()=>exportTable().catch(()=>toast('无法导出，请先备份清单'));
  $('#restore').onclick=()=>$('#file').click();
  $('#file').onchange=e=>{restore(e.target.files[0]);e.target.value=''};
  list();
}
if(query.has('profile'))preferences();else planner();
