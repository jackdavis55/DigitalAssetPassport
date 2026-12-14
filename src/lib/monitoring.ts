const header="timestamp,device,metric,value,unit";
export function parseMonitoring(csv:string){
  const lines=csv.trim().split(/\r?\n/);
  if(lines.shift()?.trim().toLowerCase()!==header) throw new Error("Expected columns: "+header);
  if(!lines.length||lines.length>2000) throw new Error("Provide 1–2,000 readings.");
  const keys=new Set<string>();
  const errors:string[]=[];
  const rows=lines.flatMap((line,index)=>{
    const columns=line.split(",").map(value=>value.trim());
    const [timestamp,device,metric,value,unit]=columns;
    const time=Date.parse(timestamp);
    if(columns.length!==5||!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}Z)?$/.test(timestamp)||!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==timestamp.slice(0,10)||!device||!metric||!["%RH","°C","degC","arb"].includes(unit)||value!==""&&!/^-?\d+(?:\.\d+)?$/.test(value)){
      errors.push("Row "+(index+2)+": invalid timestamp, device, metric, value or unit.");
      return [];
    }
    const iso=new Date(time).toISOString();
    const key=[iso,device,metric].join("|");
    if(keys.has(key)){errors.push("Row "+(index+2)+": duplicate reading.");return [];}
    keys.add(key);
    return [{timestamp:iso,device,metric,value:value||null,unit,key}];
  });
  return {rows,errors};
}
