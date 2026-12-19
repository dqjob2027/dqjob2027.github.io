import {$,$$,esc,external,remember,data,save,toast} from './career.mjs';
import {cards,updated} from './knowledge-bank.mjs';

const byId=new Map(cards.map(c=>[c.id,c]));
const year=updated.slice(0,4);
const months=Array.from({length:12},(_,i)=>(i+1)+' 月');
const topics=[...new Set(cards.filter(c=>!c.dated).map(c=>c.group))];
const views=$$('[data-view]');
const quiz=$('#quiz');
const find=$('#find');
const selector=$('#group');
const previous=remember('knowledge-view');
let view=views.some(b=>b.dataset.view===previous?.view)?previous.view:'news';
const groups=()=>view==='news'?months:view==='basics'?topics:[];
let group=groups().includes(previous?.group)?previous.group:'';
find.value=typeof previous?.term==='string'?previous.term:'';
let list=[];
let round=remember('knowledge-round');
const marks=()=>data().knowledgeMarks||{};
const source=c=>c.source?external(c.source[1],c.source[0],'source-link'):'';
const label=c=>c.dated?Number(c.group.slice(5,7))+' 月 '+Number(c.group.slice(-2))+' 日':c.group;
const scope=()=>JSON.stringify([view,group,find.value.trim()]);
const compact=s=>s.toLowerCase().replace(/\s/g,'');

function update(id,patch){
 const latest=marks();
 return save({knowledgeMarks:{...latest,[id]:{...latest[id],...patch}}});
}
function isHere(c,state){
 if(view==='saved')return state?.saved;
 if(view==='wrong')return state?.wrong;
 if(view==='news')return c.dated&&(!group||months[Number(c.group.slice(5,7))-1]===group);
 return !c.dated&&(!group||group===c.group);
}
function filterControls(){
 const options=groups();
 const news=view==='news';
 const all=news?'全年':'全部分类';
 selector.hidden=!options.length;
 $('#groups').hidden=!options.length;
 $('.reader').classList.toggle('collection',!options.length);
 if(!options.length)return;
 selector.innerHTML=['',...options].map(k=>`<option value="${esc(k)}">${esc(k||all)}</option>`).join('');
 selector.value=group;
 $('#groups').innerHTML=`<div class="between"><strong>${news?year+' 年':'常识分类'}</strong>
  <button class="all" data-group="" aria-pressed="${!group}">${all}</button></div>
  <div class="${news?'months':'subjects'}">${options.map(k=>`<button data-group="${k}" aria-pressed="${group===k}">${k}</button>`).join('')}</div>`;
}
const glyph=`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.8L5 21V4a1 1 0 0 1 1-1Z"/></svg>`;
function bookmark(button,c,on){
 button.setAttribute('aria-pressed',String(on));
 button.title=on?'取消收藏':'收藏考点';
 button.setAttribute('aria-label',button.title+'，'+c.title);
}
function entry(c,m){
 const context=c.dated?`<time datetime="${c.group}">${label(c)}</time>`:group?'':esc(c.group);
 return `<article class="card entry">
  <div class="meta">${context}${m?.wrong?'<span class="error">待重练</span>':m?.done?'<span class="done">已答对</span>':''}</div>
  <button class="ei-star" data-book="${c.id}">${glyph}</button>
  <h2>${esc(c.title)}</h2><p>${esc(c.note)}</p>
  <div class="bottom">${source(c)}<button class="ghost" data-one="${c.id}" aria-label="练一题，${esc(c.title)}">练一题 <span aria-hidden="true">→</span></button></div>
 </article>`;
}
function continuing(){
 return round?.scope===scope()&&Array.isArray(round.ids)&&round.ids.length&&
  round.ids.every(id=>byId.has(id))&&Array.isArray(round.picks)&&round.picks.length<round.ids.length&&
  round.ids.slice(round.picks.length).every(id=>list.some(c=>c.id===id));
}
function render(){
 const state=marks();
 const term=compact(find.value);
 remember('knowledge-view',{view,group,term:find.value});
 for(const b of views){
  const key=b.dataset.view;
  b.setAttribute('aria-pressed',String(key===view));
  if($('span',b))$('span',b).textContent=cards.filter(c=>state[c.id]?.[key]).length;
 }
 list=cards.filter(c=>isHere(c,state[c.id])&&(!term||
  [c.group,c.title,c.note,c.prompt,c.choices[0],c.why,c.source?.[0]||''].some(s=>compact(s).includes(term))));
 const done=list.filter(c=>state[c.id]?.done).length;
 $('#amount').textContent=done+' / '+list.length;
 $('#stats progress').max=list.length||1;
 $('#stats progress').value=done;
 $('#as-of').hidden=view!=='news';
 $('#as-of').textContent='截至 '+updated.replaceAll('-','.');
 $('#practice').disabled=!list.length;
 $('#practice').textContent=continuing()?'继续练习':list.length?'练 '+Math.min(10,list.length)+' 题':'开始练习';
 $('#list').innerHTML=list.map(c=>entry(c,state[c.id])).join('')||
  `<div class="card empty">${term||group?'没有匹配的考点':view==='saved'?'还没有收藏的考点':'暂无错题'}
    <div><button id="reset">${term||group?'清除筛选':'浏览时政热点'}</button></div></div>`;
 for(const b of $$('[data-book]'))bookmark(b,byId.get(b.dataset.book),!!state[b.dataset.book]?.saved);
}
function switchTo(key,filter=''){
 view=key;
 group=filter;
 find.value='';
 filterControls();
 render();
}
for(const b of views)b.onclick=()=>{if(b.dataset.view!==view)switchTo(b.dataset.view)};
$('#groups').onclick=e=>{
 const b=e.target.closest('[data-group]');
 if(!b)return;
 switchTo(view,b.dataset.group);
 $('#groups [aria-pressed="true"]').focus({preventScroll:true});
 if($('.reader').getBoundingClientRect().top<0)scrollTo({top:0,behavior:'instant'});
};
selector.onchange=()=>switchTo(view,selector.value);
find.oninput=render;
function refreshAt(id,action){
 const index=list.findIndex(c=>c.id===id);
 render();
 const row=list[Math.min(index,list.length-1)];
 const target=row&&$('[data-'+action+'="'+row.id+'"]');
 (target||$('#reset')||$('#practice')).focus();
}
$('#list').onclick=e=>{
 const b=e.target.closest('button');
 if(!b)return;
 const {book,one}=b.dataset;
 if(b.id==='reset'){
  switchTo(find.value.trim()||group?view:'news');
  find.focus();
 }else if(one)start([byId.get(one)],false);
 else if(book){
  const on=!marks()[book]?.saved;
  if(!update(book,{saved:on}))return;
  if(view==='saved')refreshAt(book,'book');
  else{
   bookmark(b,byId.get(book),on);
   const count=$('[data-view="saved"] span');
   count.textContent=Number(count.textContent)+(on?1:-1);
  }
  toast(on?'已收藏到常识积累':'已取消收藏');
 }
};

function shuffle(items){
 const copy=items.slice();
 for(let i=copy.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [copy[i],copy[j]]=[copy[j],copy[i]];
 }
 return copy;
}
function start(items,keep,picks=[]){
 const ids=items.map(c=>c.id);
 const box=$('#round');
 const persist=()=>{
  if(!keep)return;
  round=picks.length<ids.length?{scope:scope(),ids,picks}:null;
  remember('knowledge-round',round);
 };
 persist();
 if(!quiz.open)quiz.showModal();
 function focusTitle(){
  $('#question').focus({preventScroll:true});
  quiz.scrollTop=0;
 }
 function finish(){
  const missed=items.filter((_,i)=>!picks[i]);
  $('#step').textContent='本轮结果';
  box.innerHTML=`<h2 tabindex="-1" id="question">答对 ${items.length-missed.length} / ${items.length} 题</h2>
   <div class="row"><button id="review" class="primary">${missed.length?'重练错题':'再练一遍'}</button>
   <button id="return">回到积累</button></div>`;
  $('#review').onclick=()=>start(missed.length?missed:items,keep);
  $('#return').onclick=()=>quiz.close();
  focusTitle();
 }
 function draw(){
  const c=items[picks.length];
  const order=shuffle([0,1,2,3]);
  const letter=i=>'ABCD'[order.indexOf(i)];
  $('#step').textContent=(c.dated?'时政热点':c.group)+' · 单选　'+(picks.length+1)+' / '+items.length;
  box.innerHTML=`<progress aria-label="本轮已答" max="${items.length}" value="${picks.length}"></progress>
   <h2 tabindex="-1" id="question">${esc(c.prompt)}</h2>
   <div class="stack" id="answers">${order.map(i=>`<button data-choice="${i}"><b>${letter(i)}</b><span>${esc(c.choices[i])}</span></button>`).join('')}</div>
   <div id="feedback" role="status"></div>`;
  focusTitle();
  $('#answers').onclick=e=>{
   const target=e.target.closest('button');
   if(!target||target.disabled)return;
   const choice=Number(target.dataset.choice);
   const right=choice===0;
   picks.push(right);
   persist();
   update(c.id,{done:true,wrong:!right});
   $('progress',box).value=picks.length;
   for(const b of $$('button[data-choice]',box)){
    b.disabled=true;
    const correct=b.dataset.choice==='0';
    if(correct||b===target){
     b.className=correct?'correct':'mistake';
     b.insertAdjacentHTML('beforeend',`<span class="result">${correct?'正确':'误选'}</span>`);
    }
   }
   const last=picks.length===items.length;
   const next=last?(items.length===1?'完成':'查看结果'):'下一题';
   $('#feedback').innerHTML=`<strong>${right?'回答正确':'正确答案 '+letter(0)+' · '+esc(c.choices[0])}</strong>
    <p>${esc(c.why)}</p><div class="bottom">${source(c)}<button class="primary" id="next">${next}</button></div>`;
   $('#next').onclick=last?(items.length===1?()=>quiz.close():finish):draw;
   $('#next').focus({preventScroll:true});
   $('#feedback').scrollIntoView({block:'nearest'});
  };
 }
 draw();
}
$('#practice').onclick=()=>{
 if(!list.length)return;
 if(continuing())return start(round.ids.map(id=>byId.get(id)),true,round.picks);
 const state=marks();
 const pool=shuffle(list).sort((a,b)=>Number(!!state[a.id]?.done)-Number(!!state[b.id]?.done));
 start(pool.slice(0,10),true);
};
$('#close').onclick=()=>quiz.close();
quiz.onclose=()=>{
 const one=document.activeElement?.dataset.one;
 if(one)refreshAt(one,'one');
 else {
  render();
  if(!list.length)$('#reset').focus();
 }
};
addEventListener('storage',e=>{
 if(e.key&&e.key!=='ei.planner.v1')return;
 if(!quiz.open)render();
});
filterControls();
render();
