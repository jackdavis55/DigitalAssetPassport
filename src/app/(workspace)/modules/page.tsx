import Link from "next/link";
import { workspace } from "@/lib/access";
import { db } from "@/lib/db";
import { coverage } from "@/lib/domain";
import { openIssues, registerInclude } from "@/lib/read-model";
import { Shell } from "@/components/shell";
import { Crumb } from "@/components/ui";
export default async function Modules({searchParams}:{searchParams:Promise<{project?:string}>}) {
  const {project}=await searchParams;
  const {user,membership,filter}=await workspace(project);
  const rows=await db.passport.findMany({where:filter,include:registerInclude,orderBy:{code:"asc"}});
  const roots=rows.filter(asset=>!rows.some(parent=>parent.id===asset.parentId));
  const childRows=(id:string)=>rows.filter(asset=>asset.parentId===id);
  const descendants=(id:string):typeof rows=>childRows(id).flatMap(child=>[child,...descendants(child.id)]);
  const tree=(asset:typeof rows[number]):React.ReactNode=>{
    const children=childRows(asset.id);
    const assets=[asset,...descendants(asset.id)];
    const counts=coverage(assets.flatMap(item=>item.requirements));
    return <details key={asset.id} open={asset.type==="Module"}><summary><span className="mono">{asset.code}</span> · {asset.title} <small> · {counts.required?`${counts.accepted}/${counts.required}`:"N/A"} evidence · {assets.flatMap(openIssues).length} open issues</small></summary><Link className="button" href={"/passports/"+asset.id}>Open passport</Link>{children.map(tree)}</details>;
  };
  return <Shell code={membership.project.code} user={user.name} projects={user.memberships.map(item=>item.project)} current="modules"><Crumb project={membership.project.code} section="Module hierarchy"/><h1>Module hierarchy</h1><section className="panel tree"><details open><summary>{membership.project.name} · {membership.project.deployment}</summary><details open><summary className="mono">{membership.project.unit}</summary>{roots.map(tree)}</details></details></section></Shell>;
}
