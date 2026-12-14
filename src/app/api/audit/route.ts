import { identity } from "@/lib/access";
import { csvResponse } from "@/lib/csv";
import { db } from "@/lib/db";
export async function GET(request:Request){
  const user=await identity();
  if(!user) return Response.json({error:"UNAUTHENTICATED"},{status:401});
  const query=new URL(request.url).searchParams;
  const code=query.get("project");
  const member=code?user.memberships.find(item=>item.project.code===code):user.memberships[0];
  if(!member) return Response.json({error:"FORBIDDEN"},{status:403});
  const actor=query.get("actor");
  const date=query.get("date");
  const q=query.get("q");
  const assets=member.role==="SUPPLIER"?await db.passport.findMany({where:{projectId:member.projectId,supplierId:member.supplierId??"00000000-0000-0000-0000-000000000000"},select:{id:true}}):null;
  const rows=await db.audit.findMany({where:{projectId:member.projectId,...(assets?{passportId:{in:assets.map(item=>item.id)}}:{}),...(actor?{actor:{name:{contains:actor,mode:"insensitive"}}}:{}),...(date&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date))?{timestamp:{gte:new Date(date)}}:{})},include:{actor:true},orderBy:{timestamp:"desc"},take:1000});
  return csvResponse("assetpassport-demo-audit",[["Dataset","Date UTC","Actor","Action","Entity","Correlation","Before","After"],...rows.filter(item=>!q||[item.action,item.entityId].some(value=>value.toLowerCase().includes(q.toLowerCase()))).map(item=>["DEMONSTRATION DATA",item.timestamp.toISOString(),item.actor.name,item.action,item.entityId,item.correlationId,JSON.stringify(item.before),JSON.stringify(item.after)])]);
}
