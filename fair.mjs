import {$,$$,esc,options,heading,majors9,toast,data,add,external,remember} from './career.mjs';
import {matchMajor,grades} from './matching.mjs';
import {importRows,pick,tableFile} from './sheets.mjs';
const archive=await fetch('./fair-archive.json').then(r=>r.json());
let current=archive,section=0,only=false,selected=new Set(remember('fair-route')||[]);
const layout=n=>{
  const booth=Number(n),column=8-Math.floor((booth-1)/38),pos=(booth-1)%38+1;
  const y=pos<=19?20-pos:pos-19;
  return {column,y,area:2*column-(y<=9?1:0)};
};
const projected=n=>current===archive?layout(n):current.coords.get(n);
const arrange=nums=>{
  if(current!==archive&&!current.coords)return nums.sort((a,b)=>a.localeCompare(b,'zh-CN',{numeric:true}));
  const route=[];
  let last=current===archive?{column:9,y:20}:{column:0,y:0};
  while(nums.length){
    const cost=v=>Math.abs(projected(v).column-last.column)*(current===archive?19:1)+Math.abs(projected(v).y-last.y);
    nums.sort((a,b)=>cost(a)-cost(b));
    const n=nums.shift();route.push(n);last=projected(n);
  }
  return route;
};
$('main').innerHTML=heading('招聘会地图',['events','招聘活动'],'<button id="template">下载模板</button><button id="import" class="primary">导入展位表</button>')+`
<input id="upload" hidden type="file" accept=".xls,.xlsx,.csv"><input id="image" hidden type="file" accept="image/png,image/jpeg,image/webp">
<div class="hall">
<section class="card stack" id="field">
  <div class="between"><span class="pill" id="time">历史场次 · 2026 年 10 月 14 日</span>${external(archive.source,'原公告','ghost')}</div>
  <h2 id="name">${esc(archive.title)}</h2>
  <div class="row"><input id="search" class="grow" type="search" placeholder="企业、岗位或展位" aria-label="搜索展位"><select id="major" style="max-width:50%" aria-label="专业"><option value="">全部专业</option>${options(majors9)}</select></div>
  <div id="layout" aria-label="场地分区"></div><div id="dots" class="row" aria-label="匹配展位"></div>
  <img id="plan-image" alt="本机导入的展位示意图" hidden>
  <div class="between" id="legend"><span class="muted" id="key">区号下方为匹配企业数</span><span class="gate">入口 ↖</span></div>
  <div class="between"><button id="only" aria-pressed="false">我的路线</button><button id="all">查看全部分区</button><button id="map" hidden>载入场地图</button></div>
  <div id="path"></div>
</section>
<section class="stack"><div class="between"><h2 id="count" aria-live="polite"></h2><button id="reset" class="ghost">重置筛选</button></div><div id="stands" class="stack"></div></section>
</div>`;
const keyFor=n=>'fair-'+(current===archive?'20261014':current.key)+'-'+n;
function render(){
  const major=$('#major').value,q=$('#search').value.trim().toLowerCase();
  const groups=new Map(),levels=new Map();
  for(const j of current.jobs){
    if(q&&![j.title,j.company,j.booth,...j.majors].join(' ').toLowerCase().includes(q))continue;
    const level=major?matchMajor(j.majors.join('、'),major):0;
    levels.set(j.booth,Math.min(level,levels.get(j.booth)??3));
    if(level===3)continue;
    if(!groups.has(j.booth))groups.set(j.booth,[]);
    groups.get(j.booth).push(j);
  }
  $('#key').textContent=major?'蓝色 · 专业或大类　浅蓝 · 不限　灰色 · 其他':'区号下方为匹配企业数';
  const dots=$('#dots');
  dots.hidden=!major||current!==archive;
  dots.innerHTML=dots.hidden?'':[...levels].filter(([n])=>!section||layout(n).area===section).sort(([a],[b])=>Number(a)-Number(b)).map(([n,l])=>`<button class="mark-${l}" data-jump="${esc(n)}" aria-label="展位 ${esc(n)}，${grades[l]}">${esc(n)}</button>`).join('');
  const counts=Array(17).fill(0);
  if(current===archive){
    for(const n of groups.keys())counts[layout(n).area]++;
    $('#layout').innerHTML=counts.map((n,i)=>!i?'':`<button aria-pressed="${i===section}" class="${n?'populated':''}" data-section="${i}" aria-label="第 ${i} 区，${n} 家"><span>${i}</span><small>${n}家</small></button>`).join('');
  }
  $('#only').textContent=(only?'返回列表':'我的路线')+' · '+selected.size;
  $('#only').setAttribute('aria-pressed',String(only));
  const path=arrange([...selected]);
  $('#path').innerHTML=path.length?(current===archive||current.coords?'建议顺序　':'展位顺序　')+path.map(n=>`<button data-jump="${esc(n)}">${esc(n)}</button>`).join(' › '):'';
  const list=only?path.filter(n=>groups.has(n)):[...groups.keys()].filter(n=>!section||layout(n).area===section).sort((a,b)=>a.localeCompare(b,'zh-CN',{numeric:true}));
  if(major&&!only){
    list.sort((a,b)=>levels.get(a)-levels.get(b));
    groups.forEach(jobs=>jobs.sort((a,b)=>matchMajor(a.majors.join('、'),major)-matchMajor(b.majors.join('、'),major)));
  }
  $('#count').textContent=(section?'第 '+section+' 区 · ':'')+list.length+' 个展位';
  $('#stands').innerHTML=list.map(n=>{
    const jobs=groups.get(n),checked=selected.has(n),done=data().items.find(i=>i.id===keyFor(n));
    return `<article class="stand card" data-n="${esc(n)}">
    <div><div class="between"><strong class="pill">${esc(n)} ${current===archive?'· 第 '+layout(n).area+' 区':''}</strong>
    <button class="ghost" aria-pressed="${checked}" data-route>${checked?'移出路线':'＋ 加入路线'}</button></div>
    <h3>${esc(jobs[0].company)}</h3>
    <div class="rows">${jobs.map(j=>`<details><summary>${esc(j.title)}</summary><p>${major&&matchMajor(j.majors.join('、'),major)<2?`<span class="pill">${grades[matchMajor(j.majors.join('、'),major)]}</span> `:''}${esc(j.majors.join('、')||'专业未公布')}</p><p class="muted">${esc([j.education||'学历未公布',j.salary||'薪资未公布',j.location].filter(Boolean).join(' · '))}</p></details>`).join('')}</div>
    ${current===archive?`<button data-demo aria-pressed="${!!remember('visited-'+n)}">${remember('visited-'+n)?'演练 · 已投递':'模拟投递'}</button>`:`<button data-done>${done?'已记入清单':'记录已投递'}</button>`}
    </div></article>`;
  }).join('')||'<div class="card empty">没有符合条件的展位</div>';
}
function clear(){section=0;only=false;$('#major').value='';$('#search').value='';render()}
$('#major').onchange=$('#search').oninput=()=>{section=0;render()};
$('#reset').onclick=clear;
$('#layout').onclick=e=>{const b=e.target.closest('button');if(!b)return;section=section===+b.dataset.section?0:+b.dataset.section;only=false;render();if(innerWidth<870)$('#count').scrollIntoView({block:'nearest'})};
$('#all').onclick=()=>{section=0;only=false;render()};
$('#only').onclick=()=>{only=!only;section=0;render()};
$('#dots').onclick=$('#path').onclick=e=>{
 const n=e.target.closest('button')?.dataset.jump;
 if(n){section=0;only=false;if(e.target.closest('.mark-3,#path'))$('#major').value='';$('#search').value='';render();const el=$$('[data-n]').find(el=>el.dataset.n===n);el?.scrollIntoView({block:'center'});el?.querySelector('button').focus({preventScroll:true})}
};
$('#stands').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 const n=b.closest('[data-n]').dataset.n;
 if(b.hasAttribute('data-route')){
   if(selected.has(n))selected.delete(n);else selected.add(n);
   if(current===archive)remember('fair-route',[...selected]);
   render();
 }else if(b.hasAttribute('data-demo')){
   remember('visited-'+n,!remember('visited-'+n));render();
 }else{
   const j=current.jobs.find(j=>j.booth===n);
   if(add({id:keyFor(n),title:'展位 '+n,company:j.company,kind:'工作',stage:'已投递'}))render();
 }
};
$('#import').onclick=()=>$('#upload').click();
$('#template').onclick=()=>tableFile('展位表模板',[['展位号','企业名称','招聘岗位','需求专业','学历','薪资','工作地点','距入口横向（米）','距入口纵向（米）']]);
$('#upload').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 try{
   const rows=await importRows(file,[/展位|摊位/,/企业|单位|公司/,/岗位|职位/]);
   const jobs=rows.map(i=>({company:pick(i,['企业名称','单位名称','公司名称','企业']),booth:pick(i,['展位号','展位','摊位号']),title:pick(i,['招聘岗位','岗位名称','岗位','职位名称']),majors:[pick(i,['需求专业','专业要求','招聘专业','专业'])],education:pick(i,['学历','学历要求']),salary:pick(i,['薪资','薪酬','待遇']),location:i.工作地点})).filter(j=>j.company&&j.title&&j.booth);
   if(!jobs.length)throw Error('未找到含企业、岗位及展位号的行');
   if(jobs.some((j,i)=>jobs.find(k=>k.booth===j.booth).company!==j.company))throw Error('同一展位对应多家企业，请先核对展位号');
      const coords=new Map();
   for(const row of rows){
     const x=pick(row,['距入口横向（米）']),y=pick(row,['距入口纵向（米）']);
     if(x&&y&&Number.isFinite(Number(x))&&Number.isFinite(Number(y)))coords.set(pick(row,['展位号','展位','摊位号']),{column:Number(x),y:Number(y)});
   }
   current={jobs,key:file.name+'-'+file.lastModified,coords:jobs.every(j=>coords.has(j.booth))?coords:null};selected.clear();
   $('#time').textContent='本机导入 · '+jobs.length+' 条岗位';
   $('#name').textContent=file.name;
   $$('#layout,#legend,#all,#field a,#plan-image').forEach(el=>el.hidden=true);
   $('#map').hidden=false;clear();
 }catch(err){toast(err.message)}
 e.target.value='';
};
$('#map').onclick=()=>$('#image').click();
$('#image').onchange=e=>{
 const image=$('#plan-image'),file=e.target.files[0];
 if(file&&/^image\/(png|jpeg|webp)$/.test(file.type)){
   URL.revokeObjectURL(image.src);image.src=URL.createObjectURL(file);image.hidden=false;
 }
};
render();
