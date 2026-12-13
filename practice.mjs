import {$,heading,route,options,esc,save,data,query} from './career.mjs';
import general from './interview-text.json' with {type:'json'};
import {interviewSets} from './interview-sets.mjs';
const topics={
 '电气工程':[
 ['异步电机为什么需要转差？','转子与旋转磁场之间有相对运动，转子才能感应电动势并产生电磁转矩。理想同步时感应转矩为零，带载电动运行时转速低于同步转速。'],
 ['有功、无功和视在功率分别代表什么？','正弦稳态下，有功 P 表示平均做功的速率，无功 Q 描述电场或磁场的往返能量交换，视在功率 S 为电压、电流有效值之积，满足 S²=P²+Q²。'],
 ['如何解释继电保护的选择性和速动性？','选择性要求尽可能只切除故障范围，速动性要求尽快隔离故障。可结合主保护和后备保护的配合说明为什么有些动作需要延时。']],
 '自动化与智能控制':[
 ['PLC 的一次典型循环有哪些阶段？','采集输入、执行用户程序、刷新输出。结合扫描周期说明短脉冲可能漏采，并说明高速计数或中断的用途。'],
 ['PID 控制中，积分项有什么作用和副作用？','积分累积误差，可减小稳态偏差。执行器饱和时可能导致积分积累和超调，可采用积分限幅或反算抗饱和。'],
 ['闭环控制和开环控制的主要区别是什么？','闭环将输出测量结果反馈给控制器，能校正偏差，同时需要考虑稳定性与测量噪声。开环按照给定量直接控制，不依据实际输出修正。']],
 '电子信息':[
 ['负反馈对放大器增益和带宽有什么影响？','稳定的负反馈通常降低闭环增益、减小增益对器件参数的敏感度。在单主极点近似下，以降低增益换取更宽带宽，还需要考虑相位裕度。'],
 ['建立时间和保持时间分别指什么？','建立时间是时钟有效沿之前数据应保持稳定的最短时间，保持时间是之后的最短时间。违反要求可能出现亚稳态。'],
 ['为什么采样前需要抗混叠滤波？','采样会让频谱周期性复制。先衰减带外成分，再按高于两倍基带最高频率的速率采样，并为滤波器过渡带留余量。混叠后很难从样本中还原原信号。']],
 '通信工程':[
 ['如何解释带宽、信噪比和信道容量的关系？','加性白高斯噪声信道中 C=B log₂(1+S/N)，信噪比取线性值。说明公式是理论上限，实际速率还受编码、调制和协议开销影响。'],
 ['实时音视频为什么经常选择 UDP？','允许应用自行管理时延、重传与丢包补偿。TCP 提供可靠有序字节流，前序数据丢失会阻塞后续有序交付。UDP 本身不提供可靠性保证。'],
 ['QPSK 和 16QAM 如何取舍？','QPSK 每符号 2 比特，16QAM 每符号 4 比特。相同平均功率和符号率下，16QAM 频谱效率高，但通常需要更高信噪比才能达到相近误码率。']],
 '微电子':[
 ['MOS 管的阈值电压代表什么？','以增强型 NMOS 为例，阈值电压对应形成强反型沟道的栅源电压条件。低于阈值仍存在亚阈值电流，不能简单当成理想开关。'],
 ['CMOS 电路的动态功耗受什么影响？','负载充放电功耗近似 αCV²f，和翻转活动、负载电容、电源电压平方、频率有关。还应区别短路功耗和漏电功耗。'],
 ['版图验证中的 DRC 和 LVS 各查什么？','DRC 检查几何工艺规则，包括线宽、间距等。LVS 比较版图提取的器件和连接关系与设计网表是否一致。']],
 '嵌入式开发':[
 ['C 语言里 volatile 和原子操作有什么区别？','volatile 约束编译器对相应读写的优化，常用于外设寄存器。它不保证并发读改写的原子性，也不能替代锁或原子操作。'],
 ['STM32 的串口使用 DMA 接收时，怎样处理不定长数据？','可用循环缓冲区配合空闲检测及半满、满传输事件。按写指针增量取数据，考虑回绕、溢出和帧边界。不同芯片系列需核对外设手册。'],
 ['RTOS 中什么是优先级反转？','高优先级任务等待低优先级任务持有的资源，中优先级任务又抢占低优先级任务。可用支持优先级继承的互斥锁，并缩短临界区。']],
 '复试模拟':[
 ['Please introduce yourself and describe one project that led you to apply for this programme.','用英语分三步作答。简述学业背景，用一个项目说清你的任务、方法和可验证的结果，再说明研究兴趣与目标方向的联系。'],
 ['选一个毕设中的核心方法，说明为什么选择它，如何验证？','说明研究问题、备选方法和约束，给出可复现的对照实验、评价指标和结果局限。不要编造进度或数据。'],
 ['遇到导师意见与实验结果不一致，你如何处理？','先澄清假设和分歧，核查数据、代码或实验条件，补做验证。带着原始记录和替代解释沟通，并记录后续行动。']],
 '综合模拟':[
 ['请在 90 秒内介绍一个最能体现你能力的项目。','说清问题和你的职责，重点描述个人决策与动作，用能验证的结果收尾。'],
 ['如果项目延期而团队对原因有分歧，你会怎么处理？','列出事实与关键路径，明确优先级、分工和风险，给出时间节点和下一次检查安排。'],
 ['请用英语介绍自己的专业，并谈谈你适合这个岗位的原因。','先点明专业，再用一个具体任务展示与岗位相符的技能，最后简述期望贡献。']]
};
const bank=Object.entries(topics).flatMap(([topic,arr])=>arr.map(([title,answer],i)=>({topic,id:topic+i,title,answer}))).concat(general.map((q,i)=>({topic:'面试 100 问',id:'q'+(i+1),title:q.title,answer:q.body.join('\n')})));
const special=query.get('mode'),back=special==='grad'?['graduate','复试与调剂']:['interview','面试'];
const training=Object.hasOwn(interviewSets,special)?interviewSets[special]:null;
const prompts=training?training.rows.map(([group,title,method,sample,follow],i)=>({id:special+'-'+i,group,title,method,sample,follow})):bank;
const groups=training?['全部题型',...new Set(prompts.map(q=>q.group))]:['全部专业',...Object.keys(topics),'面试 100 问'];
let topic=training?groups[0]:special==='grad'?'复试模拟':special==='mock'?'综合模拟':query.has('q')?'面试 100 问':'全部专业';
$('main').innerHTML=heading(training?training.name:special?'模拟面试':'面试练习',back)+`<div class="stack">
 <div class="row"><select id="topic" aria-label="题库" class="grow">${options([...groups,'我的收藏','错题复习'],topic)}</select><select aria-label="作答时长" id="seconds"><option value="90">90 秒</option><option value="60">60 秒</option><option value="180">3 分钟</option></select></div>
 <article id="practice" class="stack card"></article></div>`;
let timer,end,remaining,active;
function pool(){
  if(topic==='我的收藏'||topic==='错题复习'){
    const saved=data()[topic==='我的收藏'?'practiceStars':'practiceWrong']||[];
    return prompts.filter(q=>saved.includes(q.id));
  }
  if(training)return prompts.filter(q=>topic===groups[0]||topic===q.group);
  return bank.filter(q=>topic==='全部专业'?Object.keys(topics).slice(0,6).includes(q.topic):q.topic===topic);
}
function stop(){clearInterval(timer);timer=null}
function clock(){
  const left=timer?Math.max(0,Math.ceil((end-Date.now())/1000)):remaining;
  $('#clock').textContent=String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0');
  $('#clock').classList.toggle('end',left===0);
  if(!left){stop();remaining=0;$('#start').textContent='重新计时';$('#hint').textContent='时间到'}
}
function draw(id){
  stop();
  const list=pool(), choices=list.length>1?list.filter(i=>i!==active):list;
  const position=training?Math.max(0,list.findIndex(q=>prompts.indexOf(q)>prompts.indexOf(active))):0;
  active=training?list[position]:list.find(x=>x.id===id)||choices[Math.floor(Math.random()*choices.length)];
  if(!active){$('#practice').innerHTML='<p class="empty">当前题集还没有题目</p><button id="all">浏览全部题目</button>';$('#all').onclick=()=>{$('#topic').value=groups[0];$('#topic').dispatchEvent(new Event('change'));$('#prompt')?.focus()};return}
  $('#practice').innerHTML=`<div class="between"><b>${training?`原创模拟 · ${esc(active.group)}　${position+1} / ${list.length}`:esc(active.topic)+' · '+list.length+' 题'}</b><button id="collect"></button></div><h2 id="prompt" tabindex="-1">${esc(active.title)}</h2>
  <div class="row"><output id="clock" aria-live="off"></output><button class="primary" id="start">开始计时</button><span role="status" id="hint"></span></div>
  <textarea aria-label="作答草稿" rows="4" placeholder="写下答题要点，或直接口述"></textarea>
  <div class="row"><button id="reveal" aria-expanded="false" aria-controls="solution">参考回答</button><button id="wrong"></button><button id="next" class="primary">${training?(position===list.length-1?'重新练习':'下一题'):'随机抽题'}</button></div>
  <div id="solution" hidden>${training?`<strong>答题思路</strong>${esc(active.method)}<strong>口述示例</strong>${esc(active.sample)}<strong>追问</strong>${esc(active.follow)}`:esc(active.answer)}</div>`;
  const attach=(sel,key,no,yes)=>{
    const b=$(sel);
    function refresh(){
      const checked=data()[key]?.includes(active.id);
      b.setAttribute('aria-pressed',String(!!checked));b.textContent=checked?yes:no;
    }
    b.onclick=()=>{
      const s=new Set(data()[key]||[]);
      if(s.has(active.id))s.delete(active.id);else s.add(active.id);
      if(save({[key]:[...s]}))refresh();
    };
    refresh();
  };
  attach('#collect','practiceStars','收藏题目','已收藏');
  attach('#wrong','practiceWrong','加入错题','移出错题');
  remaining=Number($('#seconds').value);clock();
  $('#start').onclick=()=>{
    if(timer){remaining=Math.ceil((end-Date.now())/1000);stop();$('#start').textContent='继续计时'}
    else{end=Date.now()+(remaining||+$('#seconds').value)*1000;timer=setInterval(clock,200);$('#start').textContent='暂停';$('#hint').textContent='';clock()}
  };
  $('#reveal').onclick=()=>{
    const el=$('#solution');el.hidden=!el.hidden;
    $('#reveal').setAttribute('aria-expanded',String(!el.hidden));$('#reveal').textContent=el.hidden?'参考回答':'收起回答';
    if(!el.hidden&&timer)$('#start').click();
    if(training&&!el.hidden)el.scrollIntoView({block:'nearest'});
  };
  $('#next').onclick=()=>{
    draw();
    const prompt=$('#prompt')||$('#all');
    prompt?.focus({preventScroll:true});
    prompt?.scrollIntoView({block:'nearest'});
  };
}
$('#topic').onchange=e=>{topic=e.target.value;active=null;draw()};
$('#seconds').onchange=()=>{if(active){stop();remaining=Number($('#seconds').value);clock();$('#start').textContent='开始计时';$('#hint').textContent=''}};
draw('q'+query.get('q'));
