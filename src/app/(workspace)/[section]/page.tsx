import Link from "next/link";
import { notFound } from "next/navigation";
import { workspace } from "@/lib/access";
import { db } from "@/lib/db";
import { coverage, dateLabel, demoDate, label, supplierScope, textValue } from "@/lib/domain";
import { data, registerInclude } from "@/lib/read-model";
import { FileImage, Crumb, Empty, Status } from "@/components/ui";
import { Shell } from "@/components/shell";
import { MutationForm } from "@/components/mutation-form";

const titles:Record<string,string>={provenance:"Material genealogy",certificates:"Certificates and tests",manufacturing:"Manufacturing records",inspection:"Inspection records",transport:"Historical transport",custody:"Custody transfers",storage:"Storage periods",preservation:"Preservation tasks",monitoring:"Environmental monitoring",timeline:"Lifetime timeline",gallery:"Asset gallery",evidence:"Evidence / LTQR",issues:"Administrative issues",handover:"Handover packs",learning:"Fleet learning",comparison:"Fleet comparison",suppliers:"Suppliers",templates:"Passport templates",users:"Project users",audit:"Audit history"};
const kindAliases:Record<string,string[]>={certificates:["certificates","tests"],preservation:["preservation","condition"],custody:["custody","transport"]};
const target:Record<string,string>={certificates:"quality",inspection:"quality",preservation:"storage",monitoring:"environment",learning:"related-assets",comparison:"related-assets"};
export default async function Section({params,searchParams}:{params:Promise<{section:string}>;searchParams:Promise<{project?:string;q?:string;status?:string;date?:string;actor?:string}>}){
  const [{section},query]=await Promise.all([params,searchParams]);
  if(!titles[section]) notFound();
  const {user,membership,filter}=await workspace(query.project);
  const code=membership.project.code;
  const admin=membership.role==="ADMIN";
  const supplier=membership.role==="SUPPLIER";
  const projectId=membership.projectId;
  const assets=await db.passport.findMany({where:filter,include:registerInclude,orderBy:{code:"asc"}});
  const ids=assets.map(item=>item.id);
  const map=new Map(assets.map(item=>[item.id,item]));
  const link=(id:string,tab=target[section]??section)=><Link href={"/passports/"+id+"?tab="+tab}>{map.get(id)?.code??"Open passport"}</Link>;
  const match=(...values:unknown[])=>!query.q||values.some(value=>typeof value==="string"&&value.toLowerCase().includes(query.q!.toLowerCase()));
  const status=(value:unknown)=>!query.status||query.status===value;
  const projectInput=<input type="hidden" name="project" value={code}/>;
  let content:React.ReactNode;
  if(section==="audit"){
    const audit=await db.audit.findMany({where:{projectId,...(supplier?{passportId:{in:ids}}:{}),...(query.actor?{actor:{name:{contains:query.actor,mode:"insensitive"}}}:{}),...(query.date&&/^\d{4}-\d{2}-\d{2}$/.test(query.date)&&Number.isFinite(Date.parse(query.date))?{timestamp:{gte:new Date(query.date)}}:{})},include:{actor:true},orderBy:{timestamp:"desc"},take:200});
    content=<><form className="panel filters">{projectInput}<label>Actor<input name="actor" defaultValue={query.actor}/></label><label>From UTC date<input type="date" name="date" defaultValue={query.date}/></label><label>Action or entity<input name="q" defaultValue={query.q}/></label><button>Filter audit</button><a className="button" href={"/api/audit?"+new URLSearchParams({project:code,actor:query.actor??"",date:query.date??"",q:query.q??""})}>Export CSV</a></form><Table heads={["Timestamp UTC","Actor","Action","Entity","Correlation ID"]} rows={audit.filter(event=>match(event.action,event.entityId)).map(event=>[event.timestamp.toISOString(),event.actor.name,label(event.action),event.passportId&&map.has(event.passportId)?link(event.passportId,"audit"):event.entityId,event.correlationId])}/></>;
  }else if(section==="templates"){
    const [templates,suppliers]=await Promise.all([db.template.findMany({where:{projectId},orderBy:[{type:"asc"},{version:"desc"}]}),db.supplier.findMany({where:{projectId},orderBy:{code:"asc"}})]);
    const latest=templates.filter((item,index)=>templates.findIndex(other=>other.type===item.type)===index);
    content=<><Table heads={["Type","Version","Fields","Assigned passports"]} rows={templates.map(item=>[item.type,item.version,Array.isArray(data(item.definition).fields)?(data(item.definition).fields as unknown[]).length:0,assets.filter(asset=>asset.templateId===item.id).length])}/>
    {admin&&<div className="grid pair"><section className="panel stack"><h2>Register asset passport</h2><MutationForm url="/api/admin" submit="Register passport">{projectInput}<input type="hidden" name="operation" value="register"/><label>Passport code<input name="code" required pattern="[A-Z0-9-]{3,40}"/></label><label>Asset title<input name="title" required/></label><label>Asset tag<input name="tag" required/></label><label>Serial<input name="serial"/></label><label>Template<select name="templateId">{latest.map(item=><option value={item.id} key={item.id}>{item.type} · v{item.version}</option>)}</select></label><label>Supplier<select name="supplierId"><option value="">N/A</option>{suppliers.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>Parent module<select name="parentId"><option value="">N/A</option>{assets.filter(asset=>asset.type==="Module").map(asset=><option value={asset.id} key={asset.id}>{asset.code}</option>)}</select></label></MutationForm></section>
    <section className="panel stack"><h2>Publish template version</h2><MutationForm url="/api/admin" submit="Publish version">{projectInput}<input type="hidden" name="operation" value="publish"/><label>Current template<select name="templateId">{latest.map(item=><option value={item.id} key={item.id}>{item.type} · v{item.version}</option>)}</select></label><label>New field label<input name="field" required/></label><label>Applicability<select name="applicable"><option value="yes">Applicable</option><option value="no">N/A</option></select></label></MutationForm></section></div>}</>;
  }else if(section==="users"){
    const members=await db.membership.findMany({where:{projectId,...(admin?{}:{userId:user.id})},include:{user:true,supplier:true},orderBy:{user:{name:"asc"}}});
    const suppliers=admin?await db.supplier.findMany({where:{projectId},orderBy:{code:"asc"}}):[];
    content=<><Table heads={["Name","Email","Role","Supplier"]} rows={members.map(item=>[item.user.name,item.user.email,label(item.role),item.supplier?.name??"N/A"])}/>{admin&&<section className="panel stack"><h2>Assign existing account</h2><MutationForm url="/api/admin" submit="Save assignment">{projectInput}<input type="hidden" name="operation" value="membership"/><label>Account email<input type="email" name="email" required/></label><label>Role<select name="role">{["VIEWER","SUPPLIER","REVIEWER","COORDINATOR","ADMIN","AUDITOR"].map(role=><option key={role} value={role}>{label(role)}</option>)}</select></label><label>Supplier<select name="supplierId"><option value="">N/A</option>{suppliers.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label></MutationForm></section>}</>;
  }else if(section==="suppliers"){
    const suppliers=await db.supplier.findMany({where:{projectId,...(supplier?{id:membership.supplierId??"00000000-0000-0000-0000-000000000000"}:{})},orderBy:{code:"asc"}});
    content=<Table heads={["Code","Fictional supplier","Assigned passports","Submitted records"]} rows={suppliers.filter(item=>match(item.code,item.name)).map(item=>[item.code,item.name,<Link key={item.id} href={"/passports?project="+code+"&supplier="+item.code}>{assets.filter(asset=>asset.supplierId===item.id).length}</Link>,assets.filter(asset=>asset.supplierId===item.id).flatMap(asset=>asset.requirements.flatMap(req=>req.submissions)).filter(sub=>sub.status==="SUBMITTED").length])}/>;
  }else if(section==="gallery"){
    content=<div className="grid cards">{assets.filter(asset=>match(asset.code,asset.title)).map(asset=><Link className="panel card-link" key={asset.id} href={"/passports/"+asset.id+"?tab=gallery"}><FileImage id={asset.files[0]?.id} alt={"Illustration of "+asset.title}/><div className="card-body"><span className="eyebrow">{asset.code}</span><h3>{asset.title}</h3></div></Link>)}</div>;
  }else if(section==="evidence"){
    const rows=assets.flatMap(asset=>asset.requirements.flatMap(req=>req.submissions.map(sub=>({asset,req,sub}))));
    content=<Table heads={["Passport","Requirement","Revision","Status","Submitted"]} rows={rows.filter(({asset,req,sub})=>match(asset.code,req.title,req.code)&&status(sub.status)).map(({asset,req,sub})=>[link(asset.id),req.code+" · "+req.title,sub.revision,<Status key={sub.id} value={sub.status}/>,dateLabel(sub.submittedAt)])}/>;
  }else if(section==="comparison"){
    const scope=user.memberships.map(item=>({projectId:item.projectId,...supplierScope(item.role,item.supplierId)}));
    const matches=await db.passport.findMany({where:{OR:scope,AND:[{OR:[{equivalentId:{in:ids}},{id:{in:assets.flatMap(asset=>asset.equivalentId?[asset.equivalentId]:[])}}]}]},include:{...registerInclude,template:true,project:true}});
    content=<Table heads={["Project","Equivalent passport","Asset","Template version","Evidence coverage","Stage"]} rows={[...assets.filter(asset=>asset.equivalentId||matches.some(item=>item.equivalentId===asset.id)),...matches].filter(asset=>match(asset.code,asset.title)).map(asset=>{const c=coverage(asset.requirements);return ["project" in asset?textValue((asset.project as {code:string}).code):code,<Link key={asset.id} href={"/passports/"+asset.id}>{asset.code}</Link>,asset.title,"template" in asset?String((asset.template as {version:number}).version):asset.templateId,c.required?`${c.accepted}/${c.required}`:"N/A",label(asset.stage)];})}/>;
  }else if(section==="handover"){
    const snapshots=supplier?[]:await db.handover.findMany({where:{passportId:{in:ids}},orderBy:{generatedAt:"desc"}});
    content=<><Table heads={["Passport","Asset","Administrative prerequisites","Packs"]} rows={assets.filter(asset=>asset.type!=="Module"&&match(asset.code,asset.title)).map(asset=>{const c=coverage(asset.requirements);const blockers=asset.records.some(record=>data(record.revisions[0]?.payload).status==="OPEN"&&data(record.revisions[0]?.payload).blocking===true);return [link(asset.id),asset.title,<Status key={asset.id} value={c.required>0&&c.accepted===c.required&&!blockers?"READY_FOR_REVIEW":"PREREQUISITES_OPEN"}/>,snapshots.filter(item=>item.passportId===asset.id).length];})}/>{snapshots.length>0&&<Table heads={["Passport","Pack revision","Generated","Manifest"]} rows={snapshots.map(item=>[link(item.passportId),item.version,dateLabel(item.generatedAt),<a key={item.id} href={"/api/handover/"+item.id+"/export"}>Download pinned manifest</a>])}/>}</>;
  }else if(section==="provenance"){
    const nodes=await db.genealogyNode.findMany({where:{passportId:{in:ids}},orderBy:{reference:"asc"}});
    content=<Table heads={["Reference","Type","Declared identity","Passport"]} rows={nodes.filter(item=>match(item.reference,item.label,map.get(item.passportId)?.code)).map(item=>[item.reference,label(item.kind),item.label,link(item.passportId)])}/>;
  }else{
    const records=supplier&&section==="monitoring"?[]:await db.record.findMany({where:{passportId:{in:ids},...(section==="timeline"?{}:{kind:{in:kindAliases[section]??[section]}})},include:{revisions:{take:1,orderBy:{version:"desc"}}}});
    content=<Table heads={["Passport","Reference","Recorded entry","Effective UTC","Status"]} rows={records.flatMap(record=>{const revision=record.revisions[0];if(!revision||revision.tombstone)return [];const payload=data(revision.payload);if(section==="timeline"&&payload.event!==true||!match(record.reference,payload.title,map.get(record.passportId)?.code)||!status(payload.status))return [];const overdue=section==="preservation"&&payload.status==="OPEN"&&typeof payload.due==="string"&&payload.due<demoDate;return [[link(record.passportId),record.reference,textValue(payload.title),dateLabel(revision.effectiveAt),<Status key={record.id} value={overdue?"OVERDUE":textValue(payload.status,"RECORDED")}/>]];})}/>;
  }
  return <Shell code={code} user={user.name} projects={user.memberships.map(item=>item.project)} current={section}><Crumb project={code} section={titles[section]}/><div className="heading"><div><p className="eyebrow">{code} · {membership.project.unit}</p><h1>{titles[section]}</h1></div></div>{!["audit","templates","users"].includes(section)&&<form className="panel filters">{projectInput}<label>Search this workspace<input name="q" defaultValue={query.q}/></label>{["evidence","issues","preservation"].includes(section)&&<label>Status<select name="status" defaultValue={query.status??""}><option value="">All statuses</option>{(section==="evidence"?["SUBMITTED","UNDER_REVIEW","CORRECTION_REQUESTED","ACCEPTED","SUPERSEDED"]:["OPEN","CLOSED","PENDING","VERIFIED"]).map(value=><option key={value} value={value}>{label(value)}</option>)}</select></label>}<button>Filter</button></form>}{content}</Shell>;
}
function Table({heads,rows}:{heads:string[];rows:React.ReactNode[][]}){
  return rows.length?<div className="table-wrap"><table><thead><tr>{heads.map(head=><th key={head}>{head}</th>)}</tr></thead><tbody>{rows.map((row,index)=><tr key={index}>{row.map((cell,cellIndex)=><td key={cellIndex}>{cell}</td>)}</tr>)}</tbody></table></div>:<Empty>No records match this project and filter.</Empty>;
}
