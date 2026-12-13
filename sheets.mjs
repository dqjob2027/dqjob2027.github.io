import {excel} from './career.mjs';
export function readTables(book,x,headings){
  const rows=[];
  for(const name of book.SheetNames){
    const sheet=book.Sheets[name];
    if(!sheet['!ref'])continue;
    const range=x.utils.decode_range(sheet['!ref']);
    if(range.e.r>100000||range.e.c>256)throw Error('表格范围过大，请先删除空白行列');
    const table=x.utils.sheet_to_json(sheet,{header:1,defval:'',raw:false,blankrows:true});
    const header=table.slice(0,18).findIndex(row=>headings.every(pattern=>row.some(cell=>pattern.test(String(cell).replace(/\s+/g,'')))));
    if(header===-1)continue;
    const cols=table[header].map(s=>String(s).replace(/\s+/g,''));
    table.slice(header+1).forEach((cells,i)=>{
      if(!cells.some(Boolean))return;
      const obj={};
      cols.forEach((key,n)=>{if(key&&cells[n]&&key!=='__proto__')obj[key]=[obj[key],String(cells[n]).trim()].filter(Boolean).join('、')});
      rows.push({...obj,工作表:name,行号:String(range.s.r+header+i+2)});
    });
  }
  if(!rows.length)throw Error('未找到对应表头或有效数据，请对照模板检查');
  return rows;
}
export async function importRows(file,headings){
  if(file.size>20*1024*1024)throw Error('请选择小于 20 MB 的表格');
  const x=await excel();
  const b=x.read(await file.arrayBuffer(),{type:'array',codepage:65001});
  return readTables(b,x,headings);
}
export function pick(row,names){
  return names.map(k=>row[k]).find(Boolean)||'';
}
export async function tableFile(name,rows){
  const x=await excel(),book=x.utils.book_new();
  const sheet=x.utils.aoa_to_sheet(rows);
  sheet['!cols']=rows[0].map(()=>({wch:25}));
  x.utils.book_append_sheet(book,sheet,'数据');
  x.writeFile(book,name+'.xlsx');
}
