"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { parseMonitoring } from "@/lib/monitoring";
type Reading={date:string;device:string;metric:string;value:string|null;unit:string;exception:boolean};
export function Monitoring({id,readings,canImport}:{id:string;readings:Reading[];canImport:boolean}){
  const series=[...new Set(readings.map(row=>row.device+" · "+row.metric+" · "+row.unit))];
  const [selected,setSelected]=useState("");
  const [source,setSource]=useState("");
  const [preview,setPreview]=useState<ReturnType<typeof parseMonitoring>|null>(null);
  const [message,setMessage]=useState("");
  const [saving,setSaving]=useState(false);
  const router=useRouter();
  const rows=readings.filter(row=>row.device+" · "+row.metric+" · "+row.unit===(selected||series[0])).sort((a,b)=>a.date.localeCompare(b.date));
  const chart=rows.map(row=>({...row,reading:row.value===null?null:Number(row.value)}));
  return <div className="stack"><section className="panel stack"><div className="heading"><h2>Reported monitoring readings</h2>{series.length>0&&<label>Series<select value={selected||series[0]} onChange={event=>setSelected(event.target.value)}>{series.map(item=><option key={item}>{item}</option>)}</select></label>}</div>
  {rows.length?<><div className="chart"><ResponsiveContainer><LineChart data={chart}><CartesianGrid stroke="var(--border)" strokeDasharray="3 3"/><XAxis dataKey="date" tick={{fill:"var(--muted)",fontSize:11}}/><YAxis tick={{fill:"var(--muted)",fontSize:11}}/><Tooltip contentStyle={{background:"var(--surface)",color:"var(--text)"}}/><Line dataKey="reading" name="Reported value" stroke="var(--accent)" strokeWidth={2} connectNulls={false} isAnimationActive={false}/></LineChart></ResponsiveContainer></div>
  <div className="table-wrap"><table><thead><tr><th>UTC date</th><th>Device</th><th>Reported value</th><th>Unit</th><th>Exception</th></tr></thead><tbody>{rows.map((row,index)=><tr key={index}><td>{row.date}</td><td>{row.device}</td><td>{row.value??"Missing reading"}</td><td>{row.unit}</td><td>{row.exception?"Reported exception":"—"}</td></tr>)}</tbody></table></div></>:<p>No readings recorded.</p>}</section>
  {canImport&&<section className="panel stack"><h2>Import monitoring CSV</h2><p className="mono">timestamp,device,metric,value,unit</p><label>Select CSV<input type="file" accept=".csv,text/csv" onChange={async event=>{const file=event.target.files?.[0];if(file&&file.size<=250000){setSource(await file.text());setPreview(null);setMessage("");}else if(file){setMessage("Choose a CSV smaller than 250 KB.");}}}/></label><label>CSV data<textarea rows={4} value={source} onChange={event=>{setSource(event.target.value);setPreview(null);}}/></label><div className="row"><button onClick={()=>{try{setPreview(parseMonitoring(source));setMessage("");}catch(error){setMessage((error as Error).message);}}}>Preview</button>{preview&&preview.errors.length===0&&<button className="primary" disabled={saving} onClick={async()=>{setSaving(true);try{const result=await fetch("/api/passports/"+id+"/monitoring",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({csv:source})});const body=await result.json();setMessage(result.ok?`Imported ${body.rows} readings · SHA-256 ${body.sha256}`:body.error);if(result.ok){setSource("");setPreview(null);router.refresh();}}catch{setMessage("Import failed. Try again.");}finally{setSaving(false);}}}>Commit preview</button>}</div>
  {preview&&<><p>{preview.rows.length} valid rows · {preview.errors.length} errors</p>{preview.errors.slice(0,10).map(error=><p key={error} className="warn">{error}</p>)}<div className="table-wrap"><table><thead><tr><th>Timestamp UTC</th><th>Device</th><th>Metric</th><th>Value</th><th>Unit</th></tr></thead><tbody>{preview.rows.slice(0,10).map(row=><tr key={row.key}><td>{row.timestamp}</td><td>{row.device}</td><td>{row.metric}</td><td>{row.value??"Missing reading"}</td><td>{row.unit}</td></tr>)}</tbody></table></div></>}<p role="status">{message}</p></section>}</div>;
}
