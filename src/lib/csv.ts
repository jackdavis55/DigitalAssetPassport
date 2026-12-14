export function csv(rows: unknown[][]) {
  return rows.map(row=>row.map(value=>{
    const str=String(value??"");
    const safe=/^[\s]*[=+@-]/.test(str)&&typeof value!=="number"?"'"+str:str;
    return '"'+safe.replaceAll('"','""')+'"';
  }).join(",")).join("\r\n")+"\r\n";
}
export function csvResponse(name:string, rows:unknown[][]) {
  return new Response(csv(rows),{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":`attachment; filename="${name}.csv"`,"Cache-Control":"private, no-store"}});
}
