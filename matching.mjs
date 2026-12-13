// Compare only stated requirements. A related discipline is not a confirmed match.
const categories={
  '电子信息工程':['电子信息类','电子类','电子信息'],
  '通信工程':['通信类','通信','电子信息类'],
  '微电子科学与工程':['微电子类','微电子','电子信息类'],
  '电气工程及其自动化':['电气类','电气工程类','电气'],
  '电气工程与智能控制':['电气类','电气工程类','电气'],
  '建筑电气与智能化':['建筑电气类','建筑电气'],
  '新一代电子信息技术（含量子技术等）':['电子信息类','电子信息'],
  '电气工程':['电气类','电气工程类','电气'],
  '交通运输工程':['交通运输类','交通运输']
};
export const grades=['明确列出','专业大类','专业不限','需核对'];
export function matchMajor(text,major){
  if(!major)return 3;
  const name=major.split('（')[0];
  let rank=3;
  for(let part of String(text||'').split(/[；。！\n]|<br\s*\/?>/)){
    if(/未(?:明|列|写|指|提|公布|包含)|不含|不招|不接受|排除|除外|仅供|不能|不等|不适用|不包括|非本|不属于|不纳入|不含本|不作为|未在|未纳入|不扩展|需.*(?:确认|核对|咨询)|须.*(?:确认|核对|咨询)|待确认|建议|宜具备|可关注|匹配|推断|按.*方向|相关性/.test(part))continue;
    if(/不限专业|专业(?:要求)?[：:]?不限|专业不限制/.test(part))rank=Math.min(rank,2);
    part=part.replace(/^\s*(?:\d+[.、]\s*)?[^：:]{1,38}[：:]/,'').replace(/[（(]含量子技术等[）)]/g,'');
    const has=s=>new RegExp('(?:^|[\\s\\d，,、/／及或与（(：:类]|要求|包括|面向|限|招收|专业|为|列|招|接受|含|优先)'+s+'(?=$|[\\s，,、/／；。)（(）等及或]|专业|优先|本科|硕士|博士)').test(part);
    if(has(name)&&!part.includes(name+'及其自动化')&&!part.includes(name+'与智能控制')&&!part.includes(name+'及自动化'))rank=0;
    else if((categories[major]||[]).some(has))rank=Math.min(rank,1);
  }
  return rank;
}
export function deadline(text=''){
  const unique=new Set();
  for(const line of text.split(/<br\s*\/?>|[；。，,\n]/)){
    if(/未(?:注明|公布|列|明确|给出)|冲突|待确认|宣讲|面试|招聘会|发布日期|入职/.test(line)||!/(截止|截至|有效期至|(?:报名|投递|网申|申请)(?:时间|日期|期|阶段)?[^；。]*(?:至|到|\d日\s*[-—~～]))/.test(line))continue;
    const all=[...line.matchAll(/(20\d{2})[年/.–-](\d{1,2})[月/.-](\d{1,2})日?/g)];
    if(!all.length)continue;
    const last=all.at(-1),tail=line.slice(last.index+last[0].length);
    if(/(?:至|到|[-—–~～])\s*\d{1,2}[月./-]/.test(tail))continue;
    const d=last[1]+'-'+last[2].padStart(2,'0')+'-'+last[3].padStart(2,'0');
    if(!Number.isNaN(Date.parse(d))&&new Date(d).toISOString().startsWith(d))unique.add(d);
  }
  return unique.size===1?[...unique][0]:'';
}
export function opening(j,today){
  const raw=j.duration||'', due=deadline(raw);
  if(j.status==='已截止仅参考')return {due,state:'已截止'};
  const uncertain=/另行公告|另待公告|另行报名|后续批次|延期另|截止.{0,6}冲突/.test(raw);
  if(uncertain)return {state:'开放待确认',due:''};
  const endMonth=raw.match(/(?:申请|网申|投递|报名)[^；。]*?(20\d\d)年\d{1,2}月至(?:(20\d\d)年)?(\d{1,2})月(?!\d)/);
  if((due&&due<today)||(endMonth&&(endMonth[2]||endMonth[1])+'-'+endMonth[3].padStart(2,'0')<today.slice(0,7)))return {state:'已截止',due};
  return {due,state:j.status==='正在投递'?'可投递':'开放待确认'};
}
export function educationText(raw=''){
  return raw.split(/<br\s*\/?>|[，,。；;\n]/).filter(s=>!/(?:不适用|未列|未明确|未公布|不含|排除|不接受|不招|未写|不面向|不收|不等于|未注明|未限定|暂不|非面向|除外|原表另列|不属于|本卡|不纳入|研究生栏为|未纳入|未涉及|不支持|不包括|不匹配|不代表)/.test(s)).join('，').replace(/研[一二三]、研[一二三]|研[一二三]在读/g,'研究生在读');
}
export function internshipInfo(j){
  const t=j.duration||'';
  const days=t.match(/(?:每周|周至少|一周|周出勤|周)\s*(?:线下)?(?:至少|到岗|工作|实习|出勤|不少于|≥)?\s*([1-7])\s*(?:[-–~至]\s*\d)?\s*天|([1-7])天\s*[/／]\s*周/);
  const months=t.match(/(\d{1,2})\s*(?:[-–~至]\s*\d+)?\s*个?月(?!\d)/);
  const money=(j.benefits||'').match(/(\d{2,4})\s*(?:[~\-–—至]\s*\d{2,4})?\s*元?\s*[/／]\s*(?:天|日)/);
  const benefits=j.benefits||'';
  const hire=!/无转正|不转正|不可转正|未.*转正|转正.*未|不提供转正|不保证转正/.test(benefits)&&/可转正|有转正|提供转正|转正机会|转正留用|留用机会|优先转正/.test(benefits);
  return {days:Number(days?.[1]||days?.[2])||0,months:Number(months?.[1])||0,money:Number(money?.[1])||0,hire};
}
export function profileMatches(j,p){
  const parts=String(j.requirements||'').split(/<br\s*\/?>/i);
  if(parts.length>1)return parts.some(requirements=>profileMatches({...j,requirements},p));
  const req=parts[0];
  if(p.major&&(!j.majors?.includes(p.major)||matchMajor(req,p.major)>2))return false;
  const degrees=educationText(req);
  if(p.degree==='本科'&&/(?:不适用(?:于)?|不面向|不招|不收|不纳入|暂不接受|不接受)本科|仅(?:限)?硕博|仅限研究生|不属于本站六个本科专业|仅(?:限)?研[一二三]/.test(req))return false;
  if((p.degree==='硕士'||p.degree==='博士')&&/(?:不适用于|不接受|不纳入)(?:研究生|硕博)/.test(req))return false;
  if(p.degree&&req.includes('不纳入'+p.degree+'筛选'))return false;
  if(p.degree&&!degrees.includes(p.degree)&&!/(学历不限|不限学历)/.test(req)&&!(p.degree==='硕士'&&/本科及以上|研究生/.test(degrees))&&!(p.degree==='博士'&&/本科及以上|硕士及以上|研究生/.test(degrees)))return false;
  if(p.english==='未过四级'&&/四级|六级|CET[ -]?[46]/i.test(req)&&!/不要求|无要求/.test(req))return false;
  if(p.english==='四级'&&/六级|CET[ -]?6/i.test(req)&&!/四级|CET[ -]?4|优先/i.test(req))return false;
  return (!p.city||j.city.includes(p.city))&&(!p.direction||j.directions?.includes(p.direction))&&(!p.nature||(j.intro||'').includes(p.nature));
}
