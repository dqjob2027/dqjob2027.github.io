import {$,$$,esc,data,save,route,query,heading} from './career.mjs';
import questions from './interview-text.json' with {type:'json'};
const last=Number(data().lastQuestion),groups={1:'关于自己',11:'能力与经历',26:'公司与职位',34:'高频拓展'};
const fmt=s=>esc(s).replace(/^(答题思路|参考范例|参考回答|回答思路|回答示例|参考答案)[：:]/,'<strong>$1</strong>　');
$('main').innerHTML=heading('面试 100 问',['interview','面试'],`${last?`<button class="primary" id="continue">继续第 ${last} 题</button>`:''}<a class="btn" target="_blank" rel="noopener" href="./interview-100-questions.pdf">PDF 原文 ↗</a>`)+`
<details class="toc card" open><summary>题目目录</summary>
  <input type="search" aria-label="搜索题目和回答" placeholder="搜索题目、回答或题号" style="width:100%">
  <p class="muted" role="status" id="hits"></p><div id="toc-groups">${questions.map(({title},i)=>`${groups[i+1]?`<h3>${groups[i+1]}</h3>`:''}<a href="#q-${i+1}">${i+1}. ${esc(title)}</a>`).join('')}</div>
</details>
<section id="pages" class="card">${questions.map(({title,page,body},i)=>`<article class="question-anchor" id="q-${i+1}" tabindex="-1"><h2>${i+1}. ${esc(title)}</h2><div class="between">${route('practice?q='+(i+1),'限时练习','btn soft')}<a class="btn ghost" href="./interview-100-questions.pdf#page=${page}" target="_blank" rel="noopener">第 ${page} 页原文 ↗</a></div>${body.map(p=>`<p>${fmt(p)}</p>`).join('')}</article>`).join('')}</section>`;
const anchors=$$('.question-anchor'),links=$$('#toc-groups a');
let current=0;
function jump(n){
  const a=anchors[n-1];if(!a)return;
  $('.toc').open=false;
  a.focus({preventScroll:true});a.scrollIntoView({block:'start',behavior:'instant'});
  current=n;save({lastQuestion:n});
}
links.forEach((link,i)=>link.onclick=e=>{e.preventDefault();jump(i+1)});
if(last)$('#continue').onclick=()=>jump(last);
$('input').oninput=e=>{
 const term=e.target.value.toLowerCase().trim();
 let count=0;
 links.forEach((a,i)=>{
   a.hidden=!!term&&!(String(i+1)===term||[questions[i].title,...questions[i].body].join('').toLowerCase().includes(term));
   if(!a.hidden)count++;
 });
 $$('#toc-groups h3').forEach(h=>h.hidden=!!term);
 $('#hits').textContent=term?'找到 '+count+' 道题':'';
};
let timer;
addEventListener('scroll',()=>{
 clearTimeout(timer);timer=setTimeout(()=>{
  const n=anchors.filter(a=>a.getBoundingClientRect().top<65).length;
  if(n&&current!==n){current=n;save({lastQuestion:n})}
 },180);
},{passive:true});
if(query.has('n')||location.hash)requestAnimationFrame(()=>jump(Number(query.get('n')||location.hash.slice(3))));
