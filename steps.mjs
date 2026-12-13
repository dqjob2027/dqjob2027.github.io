import {$,$$,esc,external,data,save,heading} from './career.mjs';
const sign='https://www.moe.gov.cn/jyb_xxgk/s5743/s5744/202207/t20220706_643711.html',work='https://chinajob.mohrss.gov.cn/h5/c/2026-06-12/556000.shtml',net=['https://wq.ncss.cn/','网签平台'];
const tasks=[
 ['签三方协议','教育部 · 2022 年网签公告',sign,['与单位核对签约主体、岗位、地点、待遇和报到安排','逐条确认附加条款和解约约定，空白或有疑义处先向学院核实','按学校本届要求完成签约，留存完整协议与审核记录'],net],
 ['网上签约','教育部 · 2022 年网签公告',sign,['先向学院核实本届签约平台和账号信息','查看单位发起的签约邀请，核对每一项约定','确认后在官方平台签约，跟踪审核结果并保存协议'],net,'签约可能产生履约义务，核对全部条款后再提交。'],
 ['解约与改签','教育部 · 2022 年网签公告',sign,['查阅原协议的解约条款，向学校就业部门确认办理顺序','与原单位协商，通过原签约渠道办理解约并保存凭证','确认原记录已处理，再按学校要求改签及更新毕业去向'],net,'先确认原协议责任和解约结果，避免重复签约。'],
 ['劳动合同核对','中国就业网 · 2026 年',work,['核对用人单位名称、合同期限、工作内容和工作地点','逐项确认工资构成、发放时间、试用期、工作时间及休假','核实社保约定，确认签字盖章后留存完整合同'],null,'不要签空白合同。重要口头承诺请与单位确认并写入书面文件。'],
 ['档案转递与查询','福建省人社厅 · 2026 届参考','https://rst.fujian.gov.cn/zw/ztzl/zxzt/cjgzlcfjy/jygzdt/202607/t20260707_7175019.htm',['向接收单位或公共就业人才服务机构核实接收资格及地址','按学校要求登记接收机构全称、联系人和地址','向学校查询寄递信息，再向接收机构确认是否入库'],['https://www.fjrsda.com/','福建档案查询'],'档案须按规定转递，不能由个人自带或保管。'],
 ['毕业去向登记','教育部 · 2023 年登记制度','https://www.moe.gov.cn/srcsite/A15/s3265/202306/t20230621_1065229.html',['查看学校当届登记通知，按本人实际情况选择去向','核对单位或录取院校信息，在规定平台提交相应材料','查看审核结果，去向变化及时联系学院更新'],['https://dj.ncss.cn/','去向登记系统']],
 ['入职材料','中国就业网 · 2026 年参考',work,['确认报到时间、地点、联系人及单位书面材料清单','按需准备身份证明、学历学位证明、照片及入职表格','核对劳动合同和入职回执，妥善保管个人证件'],null,'仅向核实过的接收方提供必要材料。本页只记录勾选状态。'],
 ['一次性求职补贴','福建省人社厅 · 2027 届','https://rst.fujian.gov.cn/zw/zfxxgk/zfxxgkml/zyywgz/jycj/202611/t20261119_7252619.htm?iszzb=1',['对照通知中的申请对象和条件，确认本人是否符合','福建就业网 → 毕业生就业专区 → 一次性求职补贴，查看申请状态','系统校验未通过但符合条件或新增符合条件的同学，按后续通知准备佐证材料'],['https://www.fj99.org.cn/bys/','福建就业网'],'首轮申请已于 2026 年 12 月 4 日 17:00 截止。第二轮安排在 2027 年 4 至 6 月，具体通知另发。']
];
const checked=new Set(data().steps||[]);
$('main').innerHTML=heading('签约与毕业手续',['tools','求职工具'])+'<div class="grid" style="align-items:start">'+tasks.map(([name,authority,source,steps,link,alert],i)=>`<details class="card"><summary>${name}　<small data-count="${i}"></small></summary><div class="stack">
${alert?`<p class="notice warn">${esc(alert)}</p>`:''}
${steps.map((s,j)=>`<label class="check"><input type="checkbox" value="${i}-${j}" ${checked.has(i+'-'+j)?'checked':''}>${esc(s)}</label>`).join('')}
<div class="row">${link?external(...link):''}${external(source,authority,'btn ghost')}</div></div></details>`).join('')+'</div>';
function update(){
 $$('[data-count]').forEach(el=>el.textContent=$$('input:checked',el.closest('details')).length+' / 3');
}
$('main').onchange=()=>{save({steps:$$('input:checked').map(el=>el.value)});update()};
update();
