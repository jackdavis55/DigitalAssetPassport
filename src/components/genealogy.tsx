"use client";
import { useState } from "react";
import { ReactFlow, Background, Controls, type Node, type Edge } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
type Source={id:string;reference:string;label:string;kind:string};
type Relationship={id:string;fromId:string;toId:string;status:string;relation:string;organisation:string;date:string;sourceRevision:string};
export function Genealogy({sources,relationships}:{sources:Source[];relationships:Relationship[]}) {
  const [selected,setSelected]=useState("");
  const [direction,setDirection]=useState("both");
  const scope=new Set<string>(selected?[selected]:sources.map(source=>source.id));
  function traverse(start:string,reverse:boolean){
    const seen=new Set([start]);
    const pending=[start];
    while(pending.length){
      const next=pending.shift();
      for(const edge of relationships){
        if((reverse?edge.toId:edge.fromId)!==next) continue;
        const candidate=reverse?edge.fromId:edge.toId;
        if(seen.has(candidate)) continue;
        seen.add(candidate);scope.add(candidate);pending.push(candidate);
      }
    }
  }
  if(selected&&direction!=="upstream") traverse(selected,false);
  if(selected&&direction!=="downstream") traverse(selected,true);
  const visible=sources.filter(source=>scope.has(source.id));
  const links=relationships.filter(edge=>scope.has(edge.fromId)&&scope.has(edge.toId));
  const nodes:Node[]=visible.map((source,index)=>({id:source.id,position:{x:index*195,y:index%2?75:25},data:{label:source.reference+" · "+source.label}}));
  const edges:Edge[]=links.map(edge=>({id:edge.id,source:edge.fromId,target:edge.toId,animated:false,label:edge.status==="DISPUTED"?"Disputed":undefined}));
  const ref=(id:string)=>sources.find(source=>source.id===id)?.reference;
  if(!sources.length) return <div className="empty">No genealogy associations recorded.</div>;
  return <div className="stack"><div className="filters"><label>Focus node<select value={selected} onChange={event=>setSelected(event.target.value)}><option value="">All nodes</option>{sources.map(source=><option key={source.id} value={source.id}>{source.reference} · {source.kind}</option>)}</select></label><label>Direction<select value={direction} onChange={event=>setDirection(event.target.value)}><option value="both">Both directions</option><option value="upstream">Upstream</option><option value="downstream">Downstream</option></select></label></div>
  <div className="genealogy-canvas"><ReactFlow key={selected+direction} nodes={nodes} edges={edges} fitView nodesDraggable={false} onNodeClick={(_,node)=>setSelected(node.id)}><Background/><Controls showInteractive={false}/></ReactFlow></div>
  <div className="table-wrap"><table><thead><tr><th>From</th><th>To</th><th>Association</th><th>Organisation</th><th>Effective</th><th>Status</th><th>Source revision</th></tr></thead><tbody>{links.map(edge=><tr key={edge.id}><td>{ref(edge.fromId)}</td><td>{ref(edge.toId)}</td><td>{edge.relation.replaceAll("_"," ").toLowerCase()}</td><td>{edge.organisation}</td><td>{edge.date}</td><td>{edge.status}</td><td className="mono">{edge.sourceRevision}</td></tr>)}</tbody></table></div></div>;
}
