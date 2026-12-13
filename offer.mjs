import {$,$$,heading,esc,data,save,toast} from './career.mjs';
const fields={company:'单位',city:'城市',salary:'税前月薪',months:'固定薪资月数',housing:'月租或住宿费',commute:'每月通勤费',subsidy:'固定月补贴',fund:'单位月缴公积金',bonus:'预期年终奖',pay:'浮动绩效（年）',schedule:'工作制度',living:'住宿条件'};
const names=['company','city','schedule','living'];
const start=()=>({company:'',city:'',months:12});
let offers=data().offers||[start(),start()];
const money=v=>v.toLocaleString('zh-CN',{maximumFractionDigits:2})+' 元';
$('main').innerHTML=heading('Offer 对比',['tools','求职工具'],'<button id="add">＋ 新增</button><button class="primary" id="save">保存到本机</button>')+`
 <div class="card scroll" id="totals" tabindex="0" aria-label="对比结果"></div>
 <form id="offers"></form>
 <p class="muted" style="margin:14px 0">按税前金额估算。年结余估算只扣除房租和通勤，未扣税费、社保及其他生活开支。奖金、绩效和公积金单列。</p>
 <button id="clear">清空对比</button>`;
function totals(){
 const total=offers.map((o,i)=>{
   const fixed=Number(o.salary)*Number(o.months);
   const extra=(Number(o.subsidy)||0)*12,cost=((Number(o.housing)||0)+(Number(o.commute)||0))*12;
   const enough=o.salary&&o.months&&fixed>=0;
   return [o.company||'Offer '+String.fromCharCode(i+65),enough?money(fixed):'—',money(extra-cost),enough?money(fixed+extra-cost):'—',money((+o.bonus||0)+(+o.pay||0)),money((+o.fund||0)*12),o.city||'—',o.schedule||'—',o.living||'—'];
 });
 $('#totals').innerHTML='<table>'+['对比项目','年固定薪资','年补贴减住行','年结余估算','浮动年收入','单位年缴公积金','工作城市','工作制度','住宿条件'].map((title,n)=>`<tr><th scope="row">${title}</th>${total.map(col=>`<td>${esc(col[n])}</td>`).join('')}</tr>`).join('')+'</table>';
}
function render(){
 $('#add').disabled=offers.length>=4;
 $('#offers').innerHTML=offers.map((o,i)=>`<section class="card stack" data-offer="${i}">
  <div class="between"><h2>Offer ${String.fromCharCode(65+i)}</h2>${offers.length>2?'<button type="button" class="ghost">移除</button>':''}</div>
  <div class="grid keep">${Object.entries(fields).map(([k,label])=>`<label>${label}<input name="${k}" aria-label="Offer ${String.fromCharCode(65+i)} ${label}" ${names.includes(k)?'maxlength="50"':'inputmode="decimal" type="number" min="'+(k==='months'?'1':'0')+'" step="0.01" placeholder="0"'} value="${esc(o[k])}"></label>`).join('')}</div></section>`).join('');
 totals();
}
$('#offers').onsubmit=e=>e.preventDefault();
$('#offers').oninput=e=>{
 const el=e.target,o=offers[+el.closest('section').dataset.offer];
 o[el.name]=el.validity.valid?el.value:'';
 totals();
};
$('#offers').onclick=e=>{
 if(e.target.closest('button')&&confirm('此份 Offer 的输入将被移除，确定继续？')){offers.splice(+e.target.closest('section').dataset.offer,1);render()}
};
$('#add').onclick=()=>{if(offers.length<4){offers.push(start());render();$$('[name=company]').at(-1).focus()}};
$('#save').onclick=()=>{if($('#offers').reportValidity()&&save({offers}))toast('已保存到此浏览器')};
$('#clear').onclick=()=>{if(confirm('清空本机的对比记录和当前输入，无法撤销。确定清空？')){offers=[start(),start()];save({offers});render()}};
render();
