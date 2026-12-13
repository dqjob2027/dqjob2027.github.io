import {$,$$,heading,star,favorite,external,esc,majors9,options,data,query,toast} from './career.mjs';
import {pick,tableFile,importRows} from './sheets.mjs';
import archive from './positions-archive.json' with {type:'json'};
const catalogue='https://gwykl.fujian.gov.cn/portal/policy/specialtylist2026.html';
const exams=[
 {name:'事业单位',year:2026,post:'https://www.fj99.org.cn/',notice:'https://jyt.fujian.gov.cn/xxgk/rsxx/202603/t20260319_7113563.htm',title:'福建省省属事业单位公开招聘（二）',key:'fj',end:'2026-03-30'},
 {name:'国考',year:2027,post:'http://bm.scs.gov.cn/kl2027',notice:'https://www.samr.gov.cn/zw/zfxxgk/fdzdgknr/rss/art/2026/art_69d27e41d39b4186bb2b10a7dbef2a0a.html',title:'国家市场监督管理总局',key:'state',end:'2026-10-24'},
 {name:'福建省考',year:2026,post:'https://gwykl.fujian.gov.cn/portal/',notice:'https://gwykl.fujian.gov.cn/kl2026/position',title:'福建省考职位查询',key:'province'},
 {name:'选调生',year:2027,post:'http://fjrclh.fzu.edu.cn/',notice:'https://jyzx.chd.edu.cn/2026/1117/c5380a263651/page.htm',title:'福建省选调生选拔公告',key:'selection',end:'2026-11-28'}
];
function build(i){
 const entry=archive[i.key];if(!entry)return [];
 return entry.rows.map((r,n)=>Object.fromEntries([...entry.head.map((k,c)=>[k,r[c]]),['行号',n+entry.offset+2]]));
}
const files=new Map();
const keys={agency:['单位名称','招录单位','招考单位','部门名称','用人单位','单位','机关名称','招录机关'],title:['岗位名称','招考职位','职位名称','职位','岗位','岗位描述','拟招录职位'],code:['职位代码','岗位代码','职位编码','岗位编码','代码'],numbers:['招录人数','招收人数','计划招录人数','招聘人数','招考人数','计划人数'],major:['专业','专业要求','所需专业','需求专业','专业限制'],place:['工作地点','地区','所属地区','工作地区','单位地址','工作城市'],degree:['学历要求','学历'],diploma:['学位要求','学位'],party:['政治面貌要求','政治面貌'],year:['届别要求','是否应届','应届生要求','招考对象','招录对象','面向对象'],experience:['基层工作最低年限','基层工作经历','基层工作年限','基层工作经验']};
const mapRow=(row,n)=>({...Object.fromEntries(Object.entries(keys).map(([k,v])=>[k,pick(row,v)])),raw:row,index:n});
let exam,rows=[],limit=16;
const select=(name,title,values)=>`<select name="${name}" aria-label="${title}"><option value="">${title}</option>${options(values)}</select>`;
$('main').innerHTML=heading('考公考编选岗',['exams','考研考公考编'],'<button id="template">表格模板</button><button id="import" class="primary">导入职位表</button>')+`<div class="stack">
 <div class="tabs">${exams.map((e,i)=>`<button data-exam="${i}">${e.name}</button>`).join('')}</div>
 <div id="archive" class="between"></div><input id="file" type="file" accept=".xls,.xlsx,.csv" hidden>
 <form id="bar" class="row" role="search">
 <input type="search" name="keyword" placeholder="单位、职位或代码" aria-label="搜索单位、职位或代码">
 ${select('major','全部专业',majors9)}${select('degree','学历',['本科','硕士研究生','博士研究生'])}${select('diploma','学位',['学士','硕士','博士'])}
 <input name="place" type="search" aria-label="意向地区" placeholder="意向地区">
 ${select('party','政治面貌',['中共党员','共青团员','群众'])}${select('year','应届身份',['应届生','非应届'])}${select('experience','基层工作经历',['无','1 年','2 年','3 年','5 年及以上'])}
 </form>
 <div id="directory" class="muted" hidden></div>
 <div class="between"><h2 id="total" role="status"></h2><button id="reset">重置</button></div>
 </div><div id="list" class="grid"></div><button id="more" hidden style="margin-top:18px">显示更多</button>`;
const imports=()=>files.get(exam.key);
function choose(e){
 exam=e;limit=16;
 const custom=imports();
 rows=(custom?.rows||build(e)).map(mapRow).filter(v=>v.agency&&v.title);
 $$('[data-exam]').forEach(b=>b.setAttribute('aria-pressed',String(exams[b.dataset.exam]===exam)));
 $('#archive').innerHTML=`<strong>${custom?esc(custom.name)+' · 本机导入':e.year+' 年 '+e.title} ${custom?'':e.end?`<span class="pill warn">报名已截止 · ${e.end}</span>`:''}</strong><div class="row">${!custom?external(e.notice,e.key==='province'?'官方职位表':'查看公告','btn ghost'):'<button id="original">返回官方资料</button>'}${external(e.post,'报名平台','btn ghost')}${!custom&&['province','fj'].includes(e.key)?external(catalogue,'2026 专业目录','btn ghost'):''}</div>`;
 if(custom)$('#original').onclick=()=>{files.delete(e.key);choose(e)};
 filter();
}
function grade(j,major){
 if(!major)return '';
 const s=j.major.trim();
 if(!s)return '专业未列';
 if(/^(专业不限|不限专业|不限|不限制|无专业限制)$/.test(s))return '专业不限';
 const words=s.split(/[，,、；;\/\n]/).map(w=>w.replace(/^\s*\d{4,6}\s*/,'').trim());
 if(words.includes(major)||words.includes(major.split('（')[0]))return '列出专业';
 if(!imports()&&['fj','province'].includes(exam.key)&&archive.list[major]?.some(k=>words.includes(k)))return '目录大类';
 if(s.includes(major.split('（')[0])||/不限/.test(s))return '需核对';
 return null;
}
function eligibility(j,f){
 const open=t=>!t||/^(不限|无限制|无要求|不限制)$/.test(t);
 if(f.place&&![j.place,j.raw.单位地址,j.raw.所属地区].some(x=>x?.includes(f.place)))return false;
 if(f.party&&!open(j.party)&&!j.party.includes(f.party))return false;
 if(f.degree&&!open(j.degree)){
   const rank=['本科','硕士研究生','博士研究生'].indexOf(f.degree);
   if(!j.degree.includes(f.degree.slice(0,2))&&!(rank>0&&/^研究生/.test(j.degree))&&!(rank>0&&/本科(及)?以上/.test(j.degree))&&!(rank===2&&/硕士(研究生)?及以上/.test(j.degree)))return false;
 }
 if(f.diploma&&!open(j.diploma)&&!j.diploma.includes(f.diploma)&&!/相对应/.test(j.diploma)&&!(/学士及以上/.test(j.diploma)||f.diploma==='博士'&&/硕士及以上/.test(j.diploma)))return false;
 if(f.year==='非应届'&&/应届|届毕业生/.test(j.year)&&!/非应届|不限/.test(j.year))return false;
 if(f.year==='应届生'&&/非应届/.test(j.year))return false;
 if(f.experience&&!open(j.experience)){
   const n=Number(j.experience.replace(/[一二三四五]/g,c=>'一二三四五'.indexOf(c)+1).match(/\d+/)?.[0]);
   if(n>(parseInt(f.experience)||0))return false;
 }
 return true;
}
const fields=()=>Object.fromEntries(new FormData($('#bar')));
function record(j){
 const id='pos-'+exam.key+'-'+(imports()?JSON.stringify([imports().name,j.raw.工作表,j.agency,j.code,j.title,j.major]):'archive-'+j.index);
 return {id,title:j.title,kind:'考公考编',company:j.agency,deadline:imports()?'':exam.end||'',source:imports()?'':exam.notice,venue:j.place,notes:`${exam.name}　${j.code}　${j.major}${imports()?'　来自本机文件 '+imports().name:'　历史职位'}`,...(!imports()?{path:'positions?type='+exam.key+'&row='+j.index}:{})};
}
function filter(reset=true){
 if(reset)limit=16;
 const f=fields();
 const items=rows.filter(j=>[j.agency,j.title,j.code,j.raw.用人司局].join(' ').includes(f.keyword.trim())&&eligibility(j,f)&&grade(j,f.major)!==null);
 const dir=f.major&&!imports()&&['fj','province'].includes(exam.key)?archive.list[f.major]:null;
 $('#directory').hidden=!dir;
 $('#directory').textContent=dir?'2026 福建目录参考　'+dir.join('、'):'';
 $('#total').textContent=rows.length?items.length+' 条初筛结果':'使用官方职位表';
 $('#list').innerHTML=items.slice(0,limit).map(j=>{
  const g=grade(j,f.major);
  return `<article class="card stack" data-id="${j.index}">
  <div class="between"><strong>${esc(j.agency)}</strong>${star(record(j).id,j.title)}</div>
  <h3>${esc(j.title)}</h3>
  <div class="row">${g?`<span class="pill">${g}</span>`:''}<span class="muted">${esc([j.code,j.numbers?j.numbers+' 人':'',j.place].filter(Boolean).join(' · '))}</span></div>
  <p>${esc(j.major||'专业未公布，需核对')}</p>
  <p class="muted">${esc([j.degree,j.diploma,j.party,j.experience&&'基层经历 '+j.experience,j.year].filter(Boolean).join(' · '))}</p>
  <details><summary>职位原文与全部限制</summary><dl class="facts">${Object.entries(j.raw).filter(([,v])=>v).map(([k,v])=>`<dt style="max-width:7em">${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></details>
  </article>`;
 }).join('')||(rows.length?'<p class="card empty">暂无匹配职位</p>':'<div class="card stack"><h3>导入本年度职位表</h3><p>本页未内置该批次的逐岗数据。文件仅在当前页面读取，按表中专业原文筛选。</p><button id="pickFile">选择文件</button></div>');
 $('#more').hidden=items.length<=limit;
}
$('#list').onclick=e=>{
 if(e.target.closest('#pickFile'))$('#file').click();
 const el=e.target.closest('[data-star]');
 if(el)favorite(record(rows.find(j=>j.index===Number(el.closest('article').dataset.id))));
};
$$('[data-exam]').forEach(b=>b.onclick=()=>choose(exams[+b.dataset.exam]));
$('#bar').onsubmit=e=>e.preventDefault();$('#bar').oninput=()=>filter();
$('#reset').onclick=()=>{$('#bar').reset();filter()};
$('#more').onclick=()=>{limit+=30;filter(false)};
$('#import').onclick=()=>$('#file').click();
$('#template').onclick=()=>tableFile('职位表模板',[['单位名称','岗位名称','岗位代码','招收人数','专业要求','学历要求','学位要求','政治面貌','届别要求','工作地点','基层工作年限','其他要求']]);
$('#file').onchange=async e=>{
 const file=e.target.files[0],target=exam;if(!file)return;
 try{
  const table=await importRows(file,[/单位|机关|部门/,/职位|岗位/,/专业/]);
  if(!table.map(mapRow).some(r=>r.agency&&r.title))throw Error('请按模板填写单位和岗位');
  files.set(target.key,{name:file.name,rows:table});
  $('#bar').reset();choose(target);
 }catch(e){toast(e.message)}
 e.target.value='';
};
choose(exams.find(e=>e.key===query.get('type'))||exams[0]);
if(query.has('row')){
 const n=Number(query.get('row'));
 if(rows.some(j=>j.index===n)){limit=n+1;filter(false);const el=$('[data-id="'+n+'"]');if(el){$('details',el).open=true;el.scrollIntoView()}}
}
