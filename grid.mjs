import {$,esc,route,external,heading,query,save,data,remember} from './career.mjs';
import {courses} from './grid-bank.mjs';
import {pdfs,outlines,starters} from './grid-scope.mjs';

const main=$('main');
const home=['grid','国家电网笔试'], power=['grid?type=power','电工类 · 本科七科'];
const sections=outlines.map(([key,name,summary],i)=>({key,name,summary,pdf:pdfs[i]}));
const sets=[...courses,...starters.map(s=>({...sections.find(t=>t.key===s.key),...s}))];
const questions=sets.flatMap(s=>s.questions.map(([number,prompt,answer,b,c,d,explanation],n)=>({
  id:s.key+'-'+n,course:s,lesson:s.lessons.find(t=>t[0]===number),prompt,choices:[answer,b,c,d],explanation
})));
const powerCount=courses.reduce((n,c)=>n+c.questions.length,0);
const byId=new Map(questions.map(q=>[q.id,q]));
const button=(path,label,primary=false)=>route('grid?'+path,label,primary?'btn primary':'btn');
const marks=()=>data().gridMarks||{};
const learned=s=>{
 const status=marks();
 return s.questions.filter((q,n)=>status[s.key+'-'+n]?.done).length;
};
const flag=(id,patch)=>{
  const items=marks();
  return save({gridMarks:{...items,[id]:{...items[id],...patch}}});
};
const starCount=k=>{const status=marks();return questions.filter(q=>status[q.id]?.[k]).length};
const stats=s=>learned(s)+' / '+s.questions.length+' 题已练';
const source=(key,page=1)=>{
  const s=sections.find(o=>o.key===key);
  return external(s.pdf+'#page='+page,(key==='common'?'公共题库':'考试大纲')+' · 转载 PDF','btn ghost');
};
const scope=key=>key==='common'?'综合练习 · 一般能力与电力常识':key==='other'?'公共与行业 80%　专业 20%':'公共与行业 20%　专业 80%';
function dashboard(){
 const status=marks();
 const total=questions.filter(q=>status[q.id]?.done).length;
 main.innerHTML=heading('国家电网笔试',['exams','考研考公考编'],external('https://zhaopin.sgcc.com.cn/','国网招聘平台','btn ghost'))+`
 <div class="track"><strong class="grow">2027 版<span>已练 ${total}/${questions.length} 题</span></strong>
 ${button('quiz=wrong','错题 '+starCount('wrong'))}${button('quiz=stars','收藏 '+starCount('star'))}</div>
 <div class="grid-menu">${sections.slice(0,8).map(({key,name},i)=>`<a class="card lift ${i===0?'major':''}" href="/#grid?type=${key}" target="_top">
    <div class="between"><small>0${i+1}</small><b aria-hidden="true">→</b></div>
    <div>${name}<div class="muted">${i===0?'本科七科 · '+powerCount+' 题':'复习与练习 · '+starters.find(t=>t.key===key).questions.length+' 题'}</div></div>
  </a>`).join('')}</div>
 <a class="lift" id="scope" href="/#grid?type=common" target="_top"><strong>公共与行业知识</strong><span>分章题库 · 159 页 →</span></a>
 <div class="between"><small>类别以报考通知为准 · 本站练习为原创模拟题</small>${route('practice?mode=sgcc','国家电网面试 →','btn ghost')}</div>`;
}
function undergraduate(){
 main.innerHTML=heading('电工类 · 本科七科',home,button('quiz=mixed','七科混练 · 14 题',true))+`
 <div class="between" id="topic-list"><span class="muted">${scope('power')}</span>${source('power',4)}</div>
 <div class="stack">${courses.map((c,i)=>`<div class="course card lift">
 <b>0${i+1}</b><div><h2>${c.name}</h2><span class="muted">${c.lessons.length} 个考点　${stats(c)}</span></div>
 ${button('course='+c.key,'复习')}${button('quiz='+c.key,'练题',true)}</div>`).join('')}</div>
 <div class="between source"><small>电工技术基础拆为前三科</small><div class="row">${external(pdfs[0]+'#page=2','研究生大纲','btn ghost')}${external(pdfs[0]+'#page=6','专科大纲','btn ghost')}</div></div>`;
}
function publicBank(){
 const rows=[['形势政策',1,73,126],['企业文化',10,82,131],['公司战略',18,88,135],['新型电力系统',38,102,142],['品牌建设',66,121,154]];
 const types=['单选','多选','判断'];
 const pdf=sections.find(s=>s.key==='common').pdf;
 return `<section class="card book" aria-label="公共与行业知识题库">
 <table><caption>公共与行业知识题库 · 159 页</caption>
 <thead><tr><th scope="col">专题</th>${types.map(t=>'<th scope="col">'+t+'</th>').join('')}</tr></thead>
 <tbody>${rows.map(([topic,...pages])=>`<tr><th scope="row">${topic}</th>${pages.map((page,i)=>`<td><a href="${pdf}#page=${page}" target="_blank" rel="noopener noreferrer" aria-label="${topic} · ${types[i]} · PDF 第 ${page} 页">第${page}页</a></td>`).join('')}</tr>`).join('')}</tbody></table></section>`;
}
function notes(s){
 const isPower=courses.includes(s);
 main.classList.add('center');
 main.innerHTML=heading(s.name,isPower?power:home,button('quiz='+s.key,'开始练习 · '+s.questions.length+' 题',true))+`
 <div class="between" id="topic-list"><span class="muted">${isPower?stats(s):scope(s.key)}</span>${source(isPower?'power':s.key,isPower?(s.lessons[0][0]>27?5:4):1)}</div>
 ${s.key==='common'?publicBank():''}
 ${s.example?`<details class="card example"><summary>例题 · ${esc(s.example[0])}</summary><p>${esc(s.example[1])}</p></details>`:''}
 ${s.summary&&s.key!=='common'?`<p class="notice soft" style="margin-bottom:16px">大纲范围　${s.summary}</p>`:''}
 <div class="stack">${s.lessons.map(([n,name,concept,tip])=>`<section class="card stack chapter" id="point-${n}">
 <div class="between"><h2>${String(n).padStart(2,'0')}　${name}</h2>${route('grid?quiz='+s.key+'&point='+n,'练这节','btn ghost')}</div>
 <p>${esc(concept)}</p><p class="formula">${esc(tip)}</p></section>`).join('')}</div>
 <div class="between source"><span class="muted">${isPower?'考点编号对应 2027 版电工类本科大纲':'原创模拟题'}</span>${s.url?external(s.url,(s.courseName||s.name)+' · 中国大学 MOOC','btn ghost'):route('grid','全部类别','btn ghost')}</div>`;
}
const shuffle=arr=>{
 const copy=arr.slice();
 for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}
 return copy;
};
function practice(mode){
 const course=sets.find(c=>c.key===mode);
 const point=Number(query.get('point'));
 const pointTitle=course?.lessons.find(l=>l[0]===point)?.[1];
 const label=pointTitle||course?.name||({mixed:'七科混练',wrong:'错题重练',stars:'收藏练习'})[mode];
 if(!label)return dashboard();
 const back=course?['grid?'+(courses.includes(course)?'course':'type')+'='+mode,course.name+'复习']:mode==='mixed'?power:home;
 const pool=()=>{
   if(mode==='mixed')return shuffle(courses.flatMap(c=>shuffle(questions.filter(q=>q.course===c)).slice(0,2)));
   if(course)return questions.filter(q=>q.course===course&&(!pointTitle||q.lesson[0]===point));
   const status=marks();
   return questions.filter(q=>status[q.id]?.[mode==='stars'?'star':'wrong']);
 };
 const key='grid-round-2027-'+mode+(pointTitle?'-'+point:'');
 let round=remember(key);
 if(round&&(mode==='wrong'||mode==='stars')){
   const current=pool();
   if(current.length!==round.order.length||current.some((q,i)=>q.id!==round.order[i]))round=null;
 }
 const start=()=>({order:pool().map(q=>q.id),index:0,correct:0,pick:null,options:shuffle([0,1,2,3])});
 if(!round?.order?.length||!round.order.every(id=>byId.has(id))||!round.order[round.index])round=start();
 main.classList.add('center');
 main.innerHTML=heading(label,back)+'<article class="card stack answer-area"></article>';
 const box=$('.answer-area');
 const reset=()=>{round=start();draw(true)};
 function draw(move=false){
   const {order,index,pick,options}=round;
   remember(key,round);
   if(move)window.scrollTo(0,0);
   if(!order.length){box.innerHTML=`<div class="empty">${mode==='wrong'?'还没有错题':'还没有收藏题目'}</div><div class="row">${route('grid','回到分类') }${button('quiz=mixed','七科混练',true)}</div>`;return}
   const q=byId.get(order[index]);
   const [,title,concept,tip]=q.lesson;
   const answered=pick!==null;
   const letters='ABCD';
   const attached=marks()[q.id]?.star||false;
   box.innerHTML=`<div class="between"><span class="muted">${q.course.name} · 单选　${index+1} / ${order.length}</span><button id="mark" aria-pressed="${attached}">${attached?'已收藏':'收藏题目'}</button></div>
    <progress aria-label="本轮已答" value="${index+Number(answered)}" max="${order.length}"></progress>
    <h2 tabindex="-1" id="question">${esc(q.prompt)}</h2>
    <div id="answers" class="stack">${options.map((v,i)=>{
      const hint=answered?(v===0?'正确':v===pick?'你的选择':''):'';
      return `<button data-choice="${v}" class="${!hint?'':v===0?'correct':'mistake'}" ${answered?'disabled':''}><b>${letters[i]}</b>${esc(q.choices[v])}<span class="result">${hint}</span></button>`;
    }).join('')}</div>
    <div id="feedback" role="status"></div>`;
   $('#mark').onclick=e=>{
      const on=!marks()[q.id]?.star;
      if(flag(q.id,{star:on})){e.target.setAttribute('aria-pressed',String(on));e.target.textContent=on?'已收藏':'收藏题目'}
   };
   if(move)$('#question').focus({preventScroll:true});
   if(!answered){
     $('#answers').onclick=e=>{
       const b=e.target.closest('button');
       if(!b||round.pick!==null)return;
       const value=Number(b.dataset.choice);
       round.pick=value;
       if(!value)round.correct++;
       flag(q.id,{done:true,wrong:value!==0});
       draw();
     };
     return;
   }
   $('#feedback').innerHTML=`<div class="answer-box stack">
    <div><strong>${pick?'答错了，正确答案 '+letters[options.indexOf(0)]:'回答正确'}</strong>${esc(q.explanation)}</div>
    <details><summary>复习考点 · ${esc(title)}</summary><p>${esc(concept)}</p><p>${esc(tip)}</p></details>
    <button class="primary" id="advance">${index+1<order.length?'下一题':'本轮结果'}</button></div>`;
   $('#advance').onclick=()=>{
     if(++round.index<order.length){round.pick=null;round.options=shuffle([0,1,2,3]);draw(true);return}
     remember(key,null);
     box.innerHTML=`<h2>本轮答对</h2><div class="result-number">${round.correct} / ${order.length}</div>
     <div class="row">${route('grid','返回分类')}${starCount('wrong')&&mode!=='wrong'?button('quiz=wrong','重练错题'):''}<button id="retry" class="primary">${mode==='wrong'?'刷新错题':'再练一轮'}</button></div>`;
     $('#retry').onclick=reset;
     $('#retry').focus();
   };
   $('#advance').focus({preventScroll:true});
   $('#advance').scrollIntoView({block:'nearest'});
 }
 draw();
}
const type=query.get('type'),course=sets.find(s=>s.key===(query.get('course')||type));
if(query.has('quiz'))practice(query.get('quiz'));
else if(type==='power')undergraduate();
else if(course)notes(course);
else dashboard();
