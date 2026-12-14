import { accessPassport } from "@/lib/access";
import { coverage, dateLabel, textValue } from "@/lib/domain";
import { db } from "@/lib/db";
import { latestRecords } from "@/lib/read-model";
import { digest } from "@/lib/storage";
import { serial, WorkflowError } from "./evidence";

export async function buildManifest(id:string,cutoffs?:{effective?:Date;knowledge?:Date}){
  const access=await accessPassport(id);
  if(!access||access.membership.role==="SUPPLIER") throw new WorkflowError(404,"Export unavailable.");
  const [asset,records]=await Promise.all([
    db.passport.findUniqueOrThrow({
      where:{id},
      include:{
        template:true,
        supplier:true,
        requirements:{
          orderBy:{code:"asc"},
          include:{submissions:{orderBy:{revision:"asc"},include:{file:true,decisions:{orderBy:{decidedAt:"asc"}}}}},
        },
      },
    }),
    latestRecords(id,cutoffs),
  ]);
  const evidence=asset.requirements.map(item=>({code:item.code,title:item.title,mandatory:item.mandatory,applicability:item.applicability,revisions:item.submissions.map(submission=>({
    id:submission.id,revision:submission.revision,status:submission.status,filename:submission.file.name,fileId:submission.file.id,sha256:submission.file.sha256,decisions:submission.decisions.map(decision=>({id:decision.id,reviewerId:decision.reviewerId,outcome:decision.outcome,rationale:decision.rationale,decidedAt:decision.decidedAt.toISOString()})),
  }))}));
  const blockers=records.filter(item=>item.kind==="issues"&&item.payload.status==="OPEN");
  const missing=evidence.filter(item=>item.mandatory&&item.applicability==="APPLICABLE"&&!item.revisions.some(revision=>revision.status==="ACCEPTED")).map(item=>item.code+" · "+item.title);
  const summary=coverage(asset.requirements);
  return {access,manifest:{
    designation:"DEMONSTRATION DATA",generatedAt:new Date().toISOString(),passport:{id,code:asset.code,title:asset.title,tag:asset.tag,serial:asset.serial,stage:asset.stage,revision:asset.referenceRevision,version:asset.version,project:access.membership.project.code,supplier:asset.supplier?.name??null},
    template:{id:asset.templateId,version:asset.template.version},coverage:summary,missing,exceptions:blockers.map(item=>({reference:item.reference,title:textValue(item.payload.title),blocking:item.payload.blocking===true,revisionId:item.revision.id})),
    status:summary.required>0&&!missing.length&&!blockers.some(item=>item.payload.blocking===true)?"READY_FOR_REVIEW":"PREREQUISITES_OPEN",
    evidence,records:records.map(item=>({reference:item.reference,kind:item.kind,revisionId:item.revision.id,version:item.revision.version,fileId:item.revision.fileId,title:textValue(item.payload.title,item.reference),effective:dateLabel(item.revision.effectiveAt),recorded:item.revision.recordedAt.toISOString(),planned:item.payload.planned===true,event:item.payload.event===true})),
  }};
}
export type Manifest=Awaited<ReturnType<typeof buildManifest>>["manifest"];
export function manifestBytes(input:unknown):string{
  if(Array.isArray(input)) return "["+input.map(manifestBytes).join(",")+"]";
  if(input&&typeof input==="object") return "{"+Object.entries(input).sort(([a],[b])=>a.localeCompare(b)).map(([key,value])=>JSON.stringify(key)+":"+manifestBytes(value)).join(",")+"}";
  return JSON.stringify(input);
}
export async function generateHandover(id:string){
  const {access,manifest}=await buildManifest(id);
  if(!["ADMIN","COORDINATOR"].includes(access.membership.role)) throw new WorkflowError(403,"Handover generation requires coordinator access.");
  const sha256=digest(manifestBytes(manifest));
  return serial(async tx=>{
    const last=await tx.handover.findFirst({where:{passportId:id},orderBy:{version:"desc"}});
    const snapshot=await tx.handover.create({data:{passportId:id,version:(last?.version??0)+1,generatedBy:access.user.id,sha256,manifest,generatedAt:new Date(manifest.generatedAt)}});
    await tx.audit.create({data:{projectId:access.passport.projectId,passportId:id,actorId:access.user.id,entityId:snapshot.id,action:"HANDOVER_SNAPSHOTTED",after:{version:snapshot.version,sha256}}});
    return snapshot;
  });
}
