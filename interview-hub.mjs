import {$,heading,route,data} from './career.mjs';
let unread=true;
try{unread=localStorage.getItem('eiCalendarInterviewRead.groupGuide.v1')!=='1'}catch{}
const last=data().lastQuestion;
const cards=[['reader','面试 100 问','文字阅读 · PDF 原文'],['group','无领导小组面试','个人陈述、自由讨论与汇报'],['practice?mode=sgcc','国家电网面试','岗位认知、专业问答与服务场景'],['practice?mode=structured','结构化面试','综合分析、组织协调与应急应变'],['practice','专业面试题库','电气、控制、电子、通信、微电子、嵌入式'],['practice?mode=mock','模拟面试','英文自我介绍、项目追问与综合面试']];
$('main').innerHTML=heading('面试','',last?route('reader?n='+Number(last),'继续第 '+Number(last)+' 题','btn soft'):'')+'<div class="grid">'+cards.map(([path,label,sub])=>`<a class="card lift stack" href="/#${path}" target="_top" style="text-decoration:none;color:inherit"><h2 class="between"><span>${label} ${path==='group'&&unread?'<span aria-label="一条未读" style="font-size:13px;color:white;background:#c42c40;padding:2px 7px;border-radius:20px">1</span>':''}</span><span style="color:var(--blue)">→</span></h2><span class="muted">${sub}</span></a>`).join('')+'</div>';
