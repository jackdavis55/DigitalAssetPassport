import { z } from "zod";
import { accessPassport } from "@/lib/access";
import { db } from "@/lib/db";
import { serial, WorkflowError } from "./evidence";
const date=z.iso.date();
export const recordKinds=["issues","provenance","certificates","tests","manufacturing","inspection","transport","custody","storage","preservation","condition","environment","configuration","maintenance","learning"] as const;
const fields=z.object({
  kind:z.enum(recordKinds),reference:z.string().trim().min(2).max(80),title:z.string().trim().min(2).max(200),
  effective:z.union([date,z.literal("")]),end:z.union([date,z.literal("")]).optional(),due:z.union([date,z.literal("")]).optional(),
  status:z.enum(["RECORDED","OPEN","CLOSED","PENDING","VERIFIED","DISPUTED"]).default("RECORDED"),
  organisation:z.string().trim().max(160).optional(),notes:z.string().trim().max(2000).optional(),from:z.string().trim().max(80).optional(),to:z.string().trim().max(80).optional(),facility:z.string().trim().max(80).optional(),
  owner:z.string().trim().max(80).optional(),source:z.string().trim().max(160).optional(),property:z.string().trim().max(80).optional(),
  value:z.string().trim().max(80).optional(),unit:z.string().trim().max(30).optional(),sample:z.string().trim().max(80).optional(),laboratory:z.string().trim().max(120).optional(),
  fileId:z.union([z.uuid(),z.literal("")]).optional(),blocking:z.enum(["yes","no"]).optional(),expected:z.coerce.number().int().min(0).default(0),
}).refine(value=>!value.end||!!value.effective&&value.end>=value.effective,{message:"End date must be on or after the start date."});
export async function writeRecord(passportId:string,input:unknown) {
  const parsed=fields.safeParse(input);
  if(!parsed.success) throw new WorkflowError(400,parsed.error.issues[0].message);
  const access=await accessPassport(passportId);
  if(!access) throw new WorkflowError(404,"Passport unavailable.");
  if(!["ADMIN","REVIEWER","COORDINATOR"].includes(access.membership.role)) throw new WorkflowError(403,"Record editing requires authorised project access.");
  const {kind,reference,effective,end,fileId,expected,blocking,...details}=parsed.data;
  if(fileId&&!await db.fileObject.findFirst({where:{id:fileId,passportId}})) throw new WorkflowError(400,"Source file must belong to this passport.");
  if(kind==="tests"&&(!details.property||!details.source||!details.sample)) throw new WorkflowError(400,"Enter the property, sample and certificate source.");
  if(kind==="custody"&&(!details.from||!details.to)) throw new WorkflowError(400,"Enter both custody parties.");
  if(kind==="storage"&&!details.facility) throw new WorkflowError(400,"Enter a fictional facility reference.");
  return serial(async tx=>{
    const prior=await tx.record.findUnique({where:{passportId_kind_reference:{passportId,kind,reference}},include:{revisions:{take:1,orderBy:{version:"desc"}}}});
    if((prior?.version??0)!==expected) throw new WorkflowError(409,"Reference already exists or version changed.");
    const record=prior ? await tx.record.update({where:{id:prior.id},data:{version:{increment:1}}}) : await tx.record.create({data:{passportId,kind,reference}});
    const payload={...details,blocking:blocking==="yes",event:!["issues","learning","tests"].includes(kind)};
    const revision=await tx.revision.create({data:{passportId,recordId:record.id,version:record.version,effectiveAt:effective?new Date(effective):null,endAt:end?new Date(end):null,fileId:fileId||null,actorId:access.user.id,payload}});
    await tx.audit.create({data:{projectId:access.passport.projectId,passportId,actorId:access.user.id,entityId:record.id,action:prior?"RECORD_REVISED":"RECORD_CREATED",before:prior?{revisionId:prior.revisions[0].id}:undefined,after:{revisionId:revision.id,kind,reference}}});
    return revision;
  });
}
