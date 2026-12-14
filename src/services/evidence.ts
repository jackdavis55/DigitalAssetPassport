import { Prisma, type EvidenceStatus } from "@prisma/client";
import { z } from "zod";
import { accessPassport } from "@/lib/access";
import { db } from "@/lib/db";
import { storage } from "@/lib/storage";

export class WorkflowError extends Error {
  constructor(readonly status:number,message:string){super(message);}
}
export async function serial<T>(work:(tx:Prisma.TransactionClient)=>Promise<T>) {
  try { return await db.$transaction(work,{isolationLevel:"Serializable"}); }
  catch(error) {
    if(error instanceof Prisma.PrismaClientKnownRequestError&&["P2002","P2034"].includes(error.code)) throw new WorkflowError(409,"The record changed. Refresh and retry.");
    throw error;
  }
}
export async function submitEvidence(requirementId:string,file:FormDataEntryValue|null) {
  if(!z.uuid().safeParse(requirementId).success) throw new WorkflowError(400,"Invalid requirement.");
  const requirement=await db.requirement.findUnique({where:{id:requirementId}});
  const access=requirement&&await accessPassport(requirement.passportId);
  if(!requirement||!access) throw new WorkflowError(404,"Requirement unavailable.");
  if(!["SUPPLIER","ADMIN","COORDINATOR"].includes(access.membership.role)) throw new WorkflowError(403,"Evidence submission requires contributor access.");
  if(!(file instanceof File)||file.size<1||file.size>1_000_000||!["text/plain","application/pdf"].includes(file.type)) throw new WorkflowError(400,"Choose a text or PDF file smaller than 1 MB.");
  const bytes=Buffer.from(await file.arrayBuffer());
  if(file.type==="application/pdf"&&!bytes.subarray(0,5).equals(Buffer.from("%PDF-"))) throw new WorkflowError(400,"Invalid PDF content.");
  if(file.type==="text/plain"){
    try { new TextDecoder("utf-8",{fatal:true}).decode(bytes); }
    catch { throw new WorkflowError(400,"Text evidence must use UTF-8."); }
    if(bytes.includes(0)) throw new WorkflowError(400,"Text evidence contains invalid bytes.");
  }
  const sha256=await storage.put(bytes);
  return serial(async tx=>{
    const last=await tx.submission.findFirst({where:{requirementId},orderBy:{revision:"desc"}});
    if(last&&["SUBMITTED","UNDER_REVIEW","DRAFT"].includes(last.status)) throw new WorkflowError(409,"A revision is already awaiting review.");
    const object=await tx.fileObject.create({data:{passportId:requirement.passportId,name:file.name.slice(0,200),mime:file.type,sha256,bytes:bytes.length,kind:"EVIDENCE",metadata:{scan:"DEMO_UNSCANNED"}}});
    const submission=await tx.submission.create({data:{requirementId,fileId:object.id,revision:(last?.revision??0)+1,status:"SUBMITTED",authorId:access.user.id}});
    await tx.audit.create({data:{projectId:access.passport.projectId,passportId:requirement.passportId,actorId:access.user.id,entityId:submission.id,action:"EVIDENCE_SUBMITTED",after:{status:submission.status,sha256,revision:submission.revision,supersedesId:last?.id??null}}});
    return submission;
  });
}
export function canReview(from:EvidenceStatus,to:EvidenceStatus,author:string,reviewer:string) {
  return author!==reviewer&&(from==="SUBMITTED"&&to==="UNDER_REVIEW"||from==="UNDER_REVIEW"&&["ACCEPTED","CORRECTION_REQUESTED"].includes(to));
}
export async function reviewEvidence(id:string,body:unknown) {
  const values=z.object({outcome:z.enum(["UNDER_REVIEW","ACCEPTED","CORRECTION_REQUESTED"]),expected:z.enum(["SUBMITTED","UNDER_REVIEW"]),rationale:z.string().trim().min(3).max(2000)}).safeParse(body);
  if(!values.success||!z.uuid().safeParse(id).success) throw new WorkflowError(400,"Choose an outcome and enter a rationale.");
  const {outcome,expected,rationale}=values.data;
  const submission=await db.submission.findUnique({where:{id},include:{requirement:true}});
  const access=submission&&await accessPassport(submission.requirement.passportId);
  if(!submission||!access) throw new WorkflowError(404,"Submission unavailable.");
  if(!["ADMIN","REVIEWER"].includes(access.membership.role)||submission.authorId===access.user.id) throw new WorkflowError(403,"An independent reviewer is required.");
  if(!canReview(expected,outcome,submission.authorId,access.user.id)) throw new WorkflowError(409,"Invalid evidence transition.");
  return serial(async tx=>{
    const updated=await tx.submission.updateMany({where:{id,status:expected},data:{status:outcome}});
    if(updated.count!==1) throw new WorkflowError(409,"Evidence changed. Refresh and retry.");
    const scope={projectId:access.passport.projectId,passportId:access.passport.id,actorId:access.user.id};
    if(outcome==="ACCEPTED"){
      const previous=await tx.submission.findMany({where:{requirementId:submission.requirementId,status:"ACCEPTED",id:{not:id}}});
      await tx.submission.updateMany({where:{id:{in:previous.map(item=>item.id)}},data:{status:"SUPERSEDED"}});
      await tx.audit.createMany({data:previous.map(item=>({...scope,entityId:item.id,action:"EVIDENCE_SUPERSEDED",before:{status:"ACCEPTED"},after:{status:"SUPERSEDED",replacementId:id}}))});
    }
    const decision=await tx.decision.create({data:{submissionId:id,reviewerId:access.user.id,outcome,rationale}});
    await tx.audit.create({data:{...scope,entityId:id,action:"EVIDENCE_REVIEWED",before:{status:expected},after:{status:outcome,decisionId:decision.id,rationale}}});
    return decision;
  });
}
