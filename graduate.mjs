import {reminderButton,setReminder,syncBells} from './reminders.mjs';
import {pruneReminders} from './schedule.mjs';
import {$,$$,heading,route,external,esc,options,data,save,star,favorite,query,toast,url,calendarTime} from './career.mjs';
const base='https://ceep.fjut.edu.cn/',rules=base+'2026/0328/c10389a265559/page.htm';
const common={school:'福建理工大学',region:'福建',year:'2026',score:'一志愿统考普通考生按国家 A 类线',subjects:'专业知识口试、综合素质、外语等',books:'按学院当年考试大纲',source:rules};
const archive=[
 {...common,key:'085401',code:'085401',name:'新一代电子信息技术（含量子技术等）',count:'全日制 34 人，含联培 3 人',exam:'现场面试',adjust:'4 月 10 日批 · 调剂 5 人',window:'4 月 8 日 00:00–12:00',note:'A 类线，总分及单科均达线。统考政治、英语一或二、数学一或二。一志愿代码限 0854、0808、0809、0810、0811、0812、085801。',more:base+'2026/0405/c10389a266011/page.htm'},
 {...common,key:'082300',code:'082300',name:'交通运输工程（智能驾驶与交通安全）',count:'全日制 5 人',exam:'网络远程面试',adjust:'4 月 13 日批 · 调剂 2 人',window:'4 月 12 日 00:00–18:00',note:'一志愿专业为工学（08 开头）。政治、英语一、数学一。原专业与调入专业均须达到国家 A 类线，含总分及单科。',more:base+'2026/0410/c10389a266333/page.htm'},
 {...common,key:'085801',code:'085801',name:'电气工程',count:'全日制 75 人（含士兵计划 2 人），非全日制 4 人',exam:'现场面试'}
];
const fieldNames={school:'学校',name:'专业及方向',code:'专业代码',region:'地区',year:'年份',score:'复试线',count:'招生计划',exam:'复试方式',time:'复试时间',subjects:'复试科目',books:'参考书目',adjust:'调剂批次及名额',window:'调剂窗口',note:'报考条件',source:'公告网址'};
const materials=['身份证明','准考证','学籍或学历证明','本科成绩单','思想政治考核材料','个人简历与项目证明','院校要求的其他材料'];
const fid=i=>'grad-'+i.key;
const schoolRecord=i=>({id:fid(i),kind:'升学',path:'graduate?school='+encodeURIComponent(i.key),title:i.name+(i.personal?'':'（2026 往年）'),company:i.school,start:i.time||'',source:i.source});
const all=()=>[...(data().schools||[]),...archive];
const selected=new Set();
$('main').innerHTML=heading('考研复试与调剂',['exams','考研考公考编'],route('practice?mode=grad','模拟复试')+'<button id="new" class="primary">＋ 添加院校</button>')+`
 <div class="stack">
 <div class="row">${external('https://yz.chsi.com.cn/zsml/','硕士专业目录')}${external('https://yz.chsi.com.cn/yztj/','研招网调剂')}${external(base+'yjszs/list.htm','学院通知')}</div>
 <details class="card"><summary id="mat"></summary><div id="materials" class="grid"></div><small>通用准备项，具体以目标院校当年通知为准</small></details>
 <div class="row"><input class="grow" id="q" type="search" placeholder="学校、专业或代码" aria-label="搜索学校、专业或代码"><select id="region" aria-label="地区"></select><select id="view" aria-label="信息范围">${options(['全部院校','有调剂信息','收藏院校','个人记录'])}</select></div>
 <div id="compare" class="card scroll" hidden></div>
 <div id="schools" class="grid"></div>
 </div>
 <dialog aria-labelledby="editor"></dialog>`;
function materialView(){
 const checked=data().materials||[];
 $('#mat').textContent='复试材料　'+checked.length+' / '+materials.length;
 $('#materials').innerHTML=materials.map((m,n)=>`<label class="check"><input type="checkbox" value="${n}" ${checked.includes(n)?'checked':''}>${m}</label>`).join('');
}
$('#materials').onchange=()=>{
 const ids=$$('#materials input:checked').map(i=>Number(i.value));
 if(save({materials:ids}))$('#mat').textContent='复试材料　'+ids.length+' / '+materials.length;
};
function compare(){
 const rows=all().filter(i=>selected.has(i.key));
 $('#compare').hidden=rows.length<2;
 $('#compare').innerHTML='<table>'+Object.entries(fieldNames).filter(([k])=>k!=='source').map(([k,v])=>`<tr><th>${v}</th>${rows.map(i=>`<td>${esc(i[k]||'—')}</td>`).join('')}</tr>`).join('')+'</table>';
}
function render(){
 const region=$('#region').value;
 $('#region').innerHTML='<option value="">全部地区</option>'+options([...new Set(all().map(i=>i.region).filter(Boolean))],region);
 const mode=$('#view').value,term=$('#q').value.trim();
 const rows=all().filter(i=>!term||[i.school,i.name,i.code].some(v=>v?.includes(term))).filter(i=>!region||i.region===region).filter(i=>mode==='全部院校'||(mode==='有调剂信息'&&(i.adjust||i.window))||(mode==='收藏院校'&&data().items.some(v=>v.id===fid(i)))||(mode==='个人记录'&&i.personal));
 $('#schools').innerHTML=rows.map(i=>`<article class="card stack" data-school="${esc(i.key)}">
 <div class="between top"><div><span class="pill ${i.personal?'':'warn'}">${esc(i.year)} ${i.personal?'个人记录':'往年参考 · 已结束'}</span><h3 style="margin-top:12px">${esc(i.school)}</h3></div>${star(fid(i),i.name)}</div>
 <strong>${esc(i.code+' '+i.name)}</strong>
 <dl class="facts">${['count','exam','time','adjust','window'].filter(k=>i[k]).map(k=>`<dt>${fieldNames[k]}</dt><dd>${esc(i[k])}</dd>`).join('')}</dl>
 <details><summary>复试与报考条件</summary><div class="stack">${['score','subjects','books','note'].filter(k=>i[k]).map(k=>`<p><b>${fieldNames[k]}</b>　${esc(i[k])}</p>`).join('')||'尚未填写'}<div class="row">${external(i.source,'查看公告')}${external(i.more,'调剂原文')}</div></div></details>
 <div class="between"><label class="check"><input type="checkbox" class="pick" ${selected.has(i.key)?'checked':''}>加入对比</label>${i.personal?'<button data-edit>编辑</button>':''}${i.personal&&calendarTime(i.time)>Date.now()?reminderButton(fid(i),'start'):''}</div></article>`).join('')||'<p class="card empty">暂无匹配院校</p>';
 syncBells();compare();
}
function edit(item={}){
 const dlg=$('dialog');
 dlg.innerHTML=`<form class="body stack"><div class="between"><h2 id="editor">目标院校</h2><button type="button" id="cancel">关闭</button></div><div class="grid">${Object.entries(fieldNames).map(([k,v])=>`<label>${v}<input type="${k==='time'?'datetime-local':k==='source'?'url':'text'}" name="${k}" maxlength="300" ${['school','name','year'].includes(k)?'required pattern=".*\\S.*"':''} value="${esc(item[k]??(k==='year'?'2027':''))}"></label>`).join('')}</div><div class="row"><button class="primary">保存</button>${item.key?'<button id="delete" type="button">删除记录</button>':''}</div></form>`;
 const update=row=>{
   const latest=data();
   const current=latest.schools?.find(s=>s.key===item.key);
   if(item.key&&JSON.stringify(current)!==JSON.stringify(item)){
     toast('院校记录已在其他页面更改，请关闭后重新打开');return;
   }
   const schools=(latest.schools||[]).filter(i=>i.key!==item.key);
   if(row)schools.unshift(row);
   const items=latest.items.flatMap(i=>i.id!==fid(item)?[i]:row?[pruneReminders({...i,title:row.name,company:row.school,start:row.time,source:row.source})]:[]);
   if(row&&latest.items.some(i=>i.id===fid(item)&&i.reminders?.start&&i.start!==row.time)&&!confirm('更改复试时间会移除原站内提醒，请重新设置。确定更改？'))return;
   if(save({schools,items})){dlg.close();$('#region').value='';$('#view').selectedIndex=0;$('#q').value='';render()}
 };
 $('#cancel').onclick=()=>dlg.close();
 if(item.key)$('#delete').onclick=()=>{if(confirm('将删除院校记录、对应清单备注和站内提醒，无法撤销。确定删除？'))update(null)};
 $('form',dlg).onsubmit=e=>{
   e.preventDefault();
   const o=Object.fromEntries(new FormData(e.target));
   if(o.source&&!url(o.source)){e.target.elements.source.setCustomValidity('请填写 http 或 https 网址');e.target.elements.source.reportValidity();e.target.elements.source.oninput=()=>e.target.elements.source.setCustomValidity('');return}
   update({...o,key:item.key||crypto.randomUUID(),personal:true});
 };
 dlg.showModal();
}
$('#new').onclick=()=>edit();
$('#q').oninput=$('#view').onchange=$('#region').onchange=render;
$('#schools').onclick=e=>{
 const el=e.target.closest('[data-school]');if(!el)return;
 const i=all().find(j=>j.key===el.dataset.school);
 if(!i){render();return}
 if(e.target.closest('[data-star]')){
   favorite(schoolRecord(i));
   if($('#view').value==='收藏院校')render();
 }
 if(e.target.closest('[data-edit]'))edit(i);
 if(e.target.closest('[data-remind]'))setReminder(schoolRecord(i),'start');
 if(e.target.matches('.pick')){
   if(e.target.checked)selected.add(i.key);else selected.delete(i.key);
   compare();if(selected.size===1)toast('再选一个院校或专业即可对比');
   if(selected.size>=2)$('#compare').scrollIntoView({block:'nearest'});
 }
};
window.addEventListener('storage',e=>{
 if(e.key&&e.key!=='ei.planner.v1')return;
 const keys=new Set(all().map(i=>i.key));
 for(const k of selected)if(!keys.has(k))selected.delete(k);
 materialView();render();
});
materialView();render();
if(query.get('school')){
 const target=$$('[data-school]').find(el=>el.dataset.school===query.get('school'));
 if(target)target.scrollIntoView({block:'center'});else toast('未找到该院校，请检查备份是否含院校详情');
}
