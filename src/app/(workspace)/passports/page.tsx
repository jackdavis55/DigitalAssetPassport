import Link from "next/link";
import { Fingerprint, LayoutGrid, List, Search } from "lucide-react";
import { workspace } from "@/lib/access";
import { register } from "@/services/register";
import { coverage, dateLabel, label, stages } from "@/lib/domain";
import { data, openIssues } from "@/lib/read-model";
import { Shell } from "@/components/shell";
import { Crumb, Empty, FileImage, Status } from "@/components/ui";

export default async function Passports({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}) {
  const query=await searchParams;
  const {user,membership,filter}=await workspace(query.project);
  const code=membership.project.code;
  const q=typeof query.q==="string"?query.q.trim().slice(0,100):"";
  const rows=await register(filter,query);
  const perPage=9;
  const page=Math.min(Math.max(1,Math.floor(Number(query.page)||1)),Math.max(1,Math.ceil(rows.length/perPage)));
  const visible=rows.slice((page-1)*perPage,page*perPage);
  const href=(changes:Record<string,string>)=>"/passports?"+new URLSearchParams({...Object.fromEntries(Object.entries(query).filter((entry):entry is [string,string]=>typeof entry[1]==="string")),project:code,...changes});
  const counts=(asset:typeof visible[number])=>{const item=coverage(asset.requirements);return item.required?`${item.accepted}/${item.required}`:"N/A";};
  return <Shell code={code} user={user.name} projects={user.memberships.map(item=>item.project)} current="passports">
    <Crumb project={code} section="Passports"/>
    <div className="heading"><div><p className="eyebrow"><span className="inline-icon"><Fingerprint size={14}/> Asset identity register</span></p><h1>Digital asset passports</h1><p>Find an asset by passport number, tag, serial or supplier.</p></div><div className="row"><Link className="button" href={href({view:"cards"})}><LayoutGrid size={15}/> Cards</Link><Link className="button" href={href({view:"table"})}><List size={15}/> Table</Link>{membership.role==="ADMIN"&&<Link className="button primary" href={"/templates?project="+code}>Register asset</Link>}</div></div>
    <form className="panel filters">
      <input type="hidden" name="project" value={code}/><input type="hidden" name="view" value={query.view??"cards"}/>
      <label>Search<input name="q" defaultValue={q} placeholder="e.g. NG-RPV-001"/></label>
      <label>Lifecycle<select name="stage" defaultValue={query.stage??""}><option value="">All stages</option>{stages.map(stage=><option key={stage} value={stage}>{label(stage)}</option>)}</select></label>
      <label>Supplier<input name="supplier" defaultValue={query.supplier} placeholder="S01"/></label><label>Parent module<input name="parent" defaultValue={query.parent} placeholder="NG-M01"/></label>
      <label>Evidence<select name="coverage" defaultValue={query.coverage??""}><option value="">Any coverage</option><option value="complete">Complete</option><option value="incomplete">Incomplete</option><option value="na">N/A</option></select></label>
      <label>Exceptions<select name="issues" defaultValue={query.issues??""}><option value="">All records</option><option value="1">Open issues</option></select></label>
      <button><span className="inline-icon"><Search size={14}/> Filter</span></button><Link className="button" href={"/passports?project="+code}>Reset</Link>
    </form>
    <div className="heading"><span className="muted">{rows.length} matching passports</span><div className="row"><Link href={href({sort:"title",direction:query.direction==="asc"?"desc":"asc"})}>Sort by title</Link><Link href={href({sort:"updatedAt",direction:query.direction==="desc"?"asc":"desc"})}>Sort by updated</Link><a className="button" href={href({}).replace("/passports?","/api/passports?format=csv&")}>CSV</a></div></div>
    {!visible.length?<Empty>No passports match the current filters.</Empty>:query.view==="table"?<div className="table-wrap"><table><thead><tr>{["Passport","Asset","Tag","Supplier","Rev","Stage","Evidence","Issues","Updated"].map(name=><th key={name}>{name}</th>)}</tr></thead><tbody>{visible.map(asset=><tr key={asset.id}><td><Link className="mono" href={"/passports/"+asset.id}>{asset.code}</Link></td><td>{asset.title}</td><td className="mono">{asset.tag}</td><td>{asset.supplier?.code??"N/A"}</td><td>{asset.referenceRevision}</td><td><Status value={asset.stage}/></td><td className="mono">{counts(asset)}</td><td>{openIssues(asset).length}</td><td className="mono">{dateLabel(asset.updatedAt)}</td></tr>)}</tbody></table></div>:
    <div className="grid cards">{visible.map(asset=><Link key={asset.id} className="panel card-link" href={"/passports/"+asset.id}><FileImage id={asset.files[0]?.id} className={data(asset.files[0]?.metadata??null).generated===true?"generated-cover":undefined} alt={"Synthetic illustration of "+asset.title}/><div className="card-body"><div className="heading"><span className="eyebrow">{asset.code}</span><Status value={asset.stage}/></div><h3>{asset.title}</h3>{data(asset.files[0]?.metadata??null).generated===true&&<small>AI-generated illustration</small>}<div className="heading muted"><span>{asset.supplier?.name??"Module record"}</span><span className="mono">{counts(asset)} evidence</span></div>{openIssues(asset).length>0&&<span className="warn">{openIssues(asset).length} open issue</span>}</div></Link>)}</div>}
    <div className="row pagination">{page>1&&<Link className="button" href={href({page:String(page-1)})}>Previous</Link>}<span>Page {page} of {Math.max(1,Math.ceil(rows.length/perPage))}</span>{page*perPage<rows.length&&<Link className="button" href={href({page:String(page+1)})}>Next</Link>}</div>
  </Shell>;
}
