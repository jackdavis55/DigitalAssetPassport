"use client";
import { useId, useState } from "react";
import { History, Network, Truck } from "lucide-react";
type Event={id:string;title:string;category:string;start:string|null;end:string|null;planned:boolean;reference:string;organisation:string;status:string;open:boolean;from:string;to:string};
const day=86_400_000;
export function TimelineViews({events,asOf}:{events:Event[];asOf:string}){
  const [view,setView]=useState("gantt");
  const [zoom,setZoom]=useState(1);
  const group=useId();
  const dated=events.filter(item=>item.start);
  const minimum=Math.min(...dated.map(item=>Date.parse(item.start!)));
  const maximum=Math.max(...dated.map(item=>Date.parse(item.open?asOf:item.end??item.start!)),minimum+day);
  const duration=maximum-minimum;
  const percent=(date:string)=>100*(Date.parse(date)-minimum)/duration;
  return <section className="panel stack"><div className="heading"><h2>Lifetime views</h2><div role="group" aria-label="Timeline view" className="row">{[["gantt","Gantt",History],["genealogy","Source sequence",Network],["custody","Custody journey",Truck]].map(([value,title,Icon])=>{const Element=Icon as typeof History;return <button key={String(value)} type="button" className="button" aria-pressed={view===value} onClick={()=>setView(String(value))}><Element size={15}/>{String(title)}</button>;})}</div></div>
  {view==="gantt"&&<><label htmlFor={group}>Zoom ({zoom}×)</label><input id={group} type="range" min={1} max={4} value={zoom} onChange={event=>setZoom(Number(event.target.value))}/>
  {dated.length>0&&<div className="gantt-scroll"><div className="gantt" style={{minWidth:zoom*550}}><div className="gantt-axis"><span>{new Date(minimum).toISOString().slice(0,10)}</span><span>{new Date(maximum).toISOString().slice(0,10)}</span></div>{dated.map(item=><div className="gantt-row" key={item.id}><a href={"#record-"+item.id}>{item.title}</a><div className="gantt-track"><div className={item.planned?"gantt-bar planned":"gantt-bar"} style={{left:percent(item.start!)+"%",width:`max(4px,${Math.max(0,percent(item.open?asOf:item.end??item.start!)-percent(item.start!))}%)`}}/></div></div>)}</div></div>}
  <details><summary>Accessible date and duration table</summary><div className="table-wrap"><table><thead><tr><th>Source</th><th>Lane</th><th>Start</th><th>End</th><th>Duration</th></tr></thead><tbody>{events.map(item=><tr key={item.id}><td><a href={"#record-"+item.id}>{item.reference}</a></td><td>{item.planned?"Planned":"Actual"}</td><td>{item.start??"Unknown"}</td><td>{item.open?asOf+" (as-of)":item.end??"—"}</td><td>{item.start&&(item.open||item.end)?Math.max(0,Math.round((Date.parse(item.open?asOf:item.end!)-Date.parse(item.start))/day))+" days":"—"}</td></tr>)}</tbody></table></div></details></>}
  {view!=="gantt"&&<ol className="journey">{events.filter(item=>view==="custody"?["transport","custody","storage","condition"].includes(item.category):["provenance","certificates","manufacturing","inspection"].includes(item.category)).sort((a,b)=>(a.start??"").localeCompare(b.start??"")).map(item=><li key={item.id}><small className="mono">{item.start??"Unknown date"} · {item.reference}</small><h3><a href={"#record-"+item.id}>{item.title}</a></h3><span className="muted">{item.from&&item.to?item.from+" → "+item.to:item.organisation}</span></li>)}</ol>}
  </section>;
}
