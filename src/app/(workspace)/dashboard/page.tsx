import Link from "next/link";
import { Archive, ClipboardCheck, Fingerprint, ShieldCheck } from "lucide-react";
import { workspace } from "@/lib/access";
import { db } from "@/lib/db";
import { coverage, label } from "@/lib/domain";
import { registerInclude, openIssues } from "@/lib/read-model";
import { Shell } from "@/components/shell";
import { Crumb, Empty, Status } from "@/components/ui";

export default async function Dashboard({searchParams}:{searchParams:Promise<{project?:string}>}) {
  const {project}=await searchParams;
  const {user,membership,filter}=await workspace(project);
  const code=membership.project.code;
  const assets=await db.passport.findMany({where:{...filter,type:{not:"Module"}},include:registerInclude,orderBy:{code:"asc"}});
  const totals=coverage(assets.flatMap(asset=>asset.requirements));
  const issues=assets.flatMap(asset=>openIssues(asset).map(issue=>({asset,issue})));
  const ready=assets.filter(asset=>{
    const c=coverage(asset.requirements);
    return c.required>0&&c.required===c.accepted&&openIssues(asset).length===0;
  }).length;
  const buckets=Object.entries(assets.reduce<Record<string,number>>((result,asset)=>({...result,[asset.stage]:(result[asset.stage]??0)+1}),{}));
  const metrics=[
    ["Registered assets",String(assets.length),"Component passports","passports",Fingerprint],
    ["Required evidence",totals.required?`${totals.accepted}/${totals.required}`:"N/A",totals.required?`${(totals.accepted/totals.required*100).toFixed(1)}% accepted administrative evidence`:"No applicable requirements","passports&coverage=incomplete",Archive],
    ["Unresolved issues",String(issues.length),"Open administrative exceptions","issues",ShieldCheck],
    ["Ready for review",String(ready),"Administrative handover candidates","handover",ClipboardCheck],
  ] as const;
  return <Shell code={code} user={user.name} projects={user.memberships.map(item=>item.project)} current="dashboard">
    <Crumb project={code} section="Overview"/><div className="heading"><div><p className="eyebrow">{code} · {membership.project.unit}</p><h1>Project overview</h1><p>Every asset. Every origin. Every event.</p></div><Link className="button primary" href={"/passports?project="+code}>Browse passports</Link></div>
    <div className="grid metrics">{metrics.map(([title,value,description,path,Icon])=><Link key={title} className="panel metric" href={"/"+path.split("&")[0]+"?project="+code+(path.includes("&")?"&"+path.split("&")[1]:"")}><div className="heading"><span>{title}</span><Icon size={18}/></div><strong>{value}</strong><small>{description}</small></Link>)}</div>
    <div className="grid pair"><section className="panel stack"><h2>Recorded lifecycle stages</h2>{buckets.map(([key,count])=><Link className="stack" key={key} href={"/passports?project="+code+"&stage="+key}><div className="heading"><span>{label(key)}</span><span className="mono">{count}</span></div><div className="progress-track"><div style={{width:count/assets.length*100+"%"}}/></div></Link>)}</section>
    <section className="panel stack"><h2>Featured passport</h2>{assets.find(asset=>asset.code==="NG-RPV-001") ? <Link className="card-link" href={"/passports/"+assets.find(asset=>asset.code==="NG-RPV-001")!.id}><div className="asset-image" role="img" aria-label="Synthetic asset identity illustration" style={{backgroundImage:`url("/api/files/${assets.find(asset=>asset.code==="NG-RPV-001")?.files[0]?.id}/download?inline=1")`}}/><div className="card-body"><span className="eyebrow">NG-RPV-001</span><h3>Reactor pressure vessel</h3><Status value="STORAGE"/></div></Link>:<Empty>Explore the project register for accessible asset passports.</Empty>}</section></div>
    <section className="stack"><h2>Open exceptions</h2>{issues.length?<div className="table-wrap"><table><thead><tr><th>Passport</th><th>Reference</th><th>Administrative issue</th><th>Status</th></tr></thead><tbody>{issues.map(({asset,issue})=><tr key={issue.id}><td><Link href={"/passports/"+asset.id+"?tab=issues"}>{asset.code}</Link></td><td className="mono">{issue.reference}</td><td>{String((issue.revisions[0]?.payload as {title?:string})?.title??issue.reference)}</td><td><Status value="OPEN"/></td></tr>)}</tbody></table></div>:<Empty>No open exceptions in your project scope.</Empty>}</section>
  </Shell>;
}
