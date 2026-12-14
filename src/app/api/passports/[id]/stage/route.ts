import { z } from "zod";
import { accessPassport } from "@/lib/access";
import { stages } from "@/lib/domain";
import { mutation } from "@/services/api";
import { serial, WorkflowError } from "@/services/evidence";

const schema=z.object({stage:z.string().refine(stage=>stages.includes(stage)),reason:z.string().trim().min(3).max(1000),source:z.string().trim().min(3).max(160),version:z.coerce.number().int().positive()});
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  return mutation(request,async()=>{
    const access=await accessPassport(id);
    if(!access) throw new WorkflowError(404,"Passport unavailable.");
    if(!["ADMIN","COORDINATOR"].includes(access.membership.role)) throw new WorkflowError(403,"Lifecycle recording requires coordinator access.");
    const parsed=schema.safeParse(await request.json());
    if(!parsed.success) throw new WorkflowError(400,"Enter a lifecycle stage, reason and supporting reference.");
    const {stage,reason,source,version}=parsed.data;
    return serial(async tx=>{
      const updated=await tx.passport.updateMany({where:{id,version},data:{stage,version:{increment:1}}});
      if(updated.count!==1) throw new WorkflowError(409,"Passport revision changed. Refresh and retry.");
      const record=await tx.record.create({data:{passportId:id,kind:"configuration",reference:"STAGE-"+(version+1),revisions:{create:{version:1,actorId:access.user.id,effectiveAt:new Date(),payload:{title:"Administrative lifecycle milestone",source,reason,stage,event:true,previousStage:access.passport.stage}}}}});
      await tx.audit.create({data:{projectId:access.passport.projectId,passportId:id,actorId:access.user.id,entityId:record.id,action:"LIFECYCLE_STAGE_RECORDED",before:{stage:access.passport.stage,version},after:{stage,version:version+1,source,reason}}});
      return {stage,version:version+1};
    });
  });
}
