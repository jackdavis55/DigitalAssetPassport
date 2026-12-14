import { accessPassport } from "@/lib/access";
import { digest, storage } from "@/lib/storage";
import { parseMonitoring } from "@/lib/monitoring";
import { latestRecords } from "@/lib/read-model";
import { mutation } from "@/services/api";
import { serial, WorkflowError } from "@/services/evidence";
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  return mutation(request,async()=>{
    const access=await accessPassport(id);
    if(!access) throw new WorkflowError(404,"Passport unavailable.");
    if(!["ADMIN","COORDINATOR","REVIEWER"].includes(access.membership.role)) throw new WorkflowError(403,"Monitoring import requires logistics access.");
    const body=await request.json();
    if(typeof body.csv!=="string"||body.csv.length>250000) throw new WorkflowError(400,"Provide a CSV smaller than 250 KB.");
    let result;
    try{result=parseMonitoring(body.csv);}catch(error){throw new WorkflowError(400,(error as Error).message);}
    if(result.errors.length) throw new WorkflowError(400,result.errors[0]);
    const bytes=Buffer.from(body.csv);
    const hash=await storage.put(bytes);
    return serial(async tx=>{
      const reference="CSV-"+hash;
      const prior=await tx.record.findUnique({where:{passportId_kind_reference:{passportId:id,kind:"monitoring-import",reference}}});
      if(prior) return {rows:result.rows.length,sha256:hash,replayed:true};
      const previous=await tx.record.findMany({where:{passportId:id,kind:"monitoring"},include:{revisions:{take:1,orderBy:{version:"desc"}}}});
      const keys=new Set(previous.map(item=>{
        const revision=item.revisions[0];
        const details=revision.payload as {device?:string;metric?:string;key?:string};
        return details.key??[revision.effectiveAt?.toISOString(),details.device,details.metric].join("|");
      }));
      if(result.rows.some(row=>keys.has(row.key))) throw new WorkflowError(409,"A device, metric and timestamp already exist.");
      const file=await tx.fileObject.create({data:{passportId:id,name:"monitoring-source.csv",mime:"text/csv",sha256:hash,bytes:bytes.length,kind:"EVIDENCE",metadata:{demo:true}}});
      const batch=await tx.record.create({data:{passportId:id,kind:"monitoring-import",reference}});
      await tx.revision.create({data:{passportId:id,recordId:batch.id,version:1,actorId:access.user.id,fileId:file.id,payload:{sha256:hash,count:result.rows.length}}});
      const inserted=result.rows.map(row=>({id:crypto.randomUUID(),passportId:id,kind:"monitoring",reference:"READ-"+digest(row.key)}));
      await tx.record.createMany({data:inserted});
      await tx.revision.createMany({data:result.rows.map((row,index)=>({passportId:id,recordId:inserted[index].id,version:1,effectiveAt:new Date(row.timestamp),actorId:access.user.id,fileId:file.id,payload:{...row,title:row.metric,status:"PENDING",sha256:hash}}))});
      await tx.audit.create({data:{projectId:access.passport.projectId,passportId:id,actorId:access.user.id,entityId:batch.id,action:"MONITORING_IMPORTED",after:{count:result.rows.length,sha256:hash}}});
      return {rows:result.rows.length,sha256:hash};
    });
  });
}
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  const access=await accessPassport(id);
  if(!access||access.membership.role==="SUPPLIER") return Response.json({error:"UNAVAILABLE"},{status:404});
  return Response.json({items:(await latestRecords(id)).filter(item=>item.kind==="monitoring").map(item=>({reference:item.reference,date:item.revision.effectiveAt,payload:item.payload}))});
}
