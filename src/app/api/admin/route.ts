import { z } from "zod";
import { identity } from "@/lib/access";
import { mutation } from "@/services/api";
import { serial, WorkflowError } from "@/services/evidence";

const emptyId=z.union([z.uuid(),z.literal("")]).optional();
const schema=z.discriminatedUnion("operation",[
  z.object({operation:z.literal("register"),project:z.string(),title:z.string().trim().min(3).max(180),code:z.string().regex(/^[A-Z0-9-]{3,40}$/),tag:z.string().trim().min(3).max(80),serial:z.string().trim().max(80),templateId:z.uuid(),supplierId:emptyId,parentId:emptyId}),
  z.object({operation:z.literal("publish"),project:z.string(),templateId:z.uuid(),field:z.string().trim().min(3).max(80),applicable:z.enum(["yes","no"])}),
  z.object({operation:z.literal("membership"),project:z.string(),email:z.email(),role:z.enum(["VIEWER","SUPPLIER","REVIEWER","COORDINATOR","ADMIN","AUDITOR"]),supplierId:emptyId}),
]);
export async function POST(request:Request){
  return mutation(request,async()=>{
    const value=schema.safeParse(await request.json());
    if(!value.success) throw new WorkflowError(400,"Check the project and form fields.");
    const input=value.data;
    const user=await identity();
    const membership=user?.memberships.find(item=>item.project.code===input.project&&item.role==="ADMIN");
    if(!user||!membership) throw new WorkflowError(403,"Project administrator access is required.");
    const projectId=membership.projectId;
    return serial(async tx=>{
      if(input.operation==="membership"){
        const member=await tx.user.findUnique({where:{email:input.email.toLowerCase()}});
        if(!member) throw new WorkflowError(404,"Account unavailable.");
        if(member.id===user.id&&input.role!=="ADMIN") throw new WorkflowError(409,"Your own administrator assignment cannot be removed here.");
        const supplierId=input.role==="SUPPLIER"?input.supplierId||null:null;
        if(input.role==="SUPPLIER"&&(!supplierId||!await tx.supplier.findFirst({where:{projectId,id:supplierId}}))) throw new WorkflowError(400,"Select a project supplier.");
        const old=await tx.membership.findUnique({where:{projectId_userId:{projectId,userId:member.id}}});
        const result=await tx.membership.upsert({where:{projectId_userId:{projectId,userId:member.id}},create:{projectId,userId:member.id,role:input.role,supplierId},update:{role:input.role,supplierId}});
        await tx.audit.create({data:{projectId,actorId:user.id,entityId:member.id,action:"MEMBERSHIP_UPDATED",before:old??undefined,after:result}});
        return result;
      }
      const template=await tx.template.findFirst({where:{id:input.templateId,projectId}});
      if(!template) throw new WorkflowError(404,"Template unavailable.");
      const definition=template.definition as {fields:{key:string;label:string;applicable?:boolean}[];requirements:string[]};
      if(input.operation==="publish"){
        const latest=await tx.template.findFirst({where:{projectId,type:template.type},orderBy:{version:"desc"}});
        if(latest?.id!==template.id) throw new WorkflowError(409,"Select the latest template version.");
        const key=input.field.toLowerCase().replace(/[^a-z0-9]+/g,"_");
        if(definition.fields.some(item=>item.key===key)) throw new WorkflowError(409,"A field with that key already exists.");
        const result=await tx.template.create({data:{projectId,type:template.type,version:template.version+1,definition:{...definition,fields:[...definition.fields,{key,label:input.field,applicable:input.applicable==="yes"}]}}});
        await tx.audit.create({data:{projectId,actorId:user.id,entityId:result.id,action:"TEMPLATE_PUBLISHED",before:{version:template.version},after:{version:result.version}}});
        return result;
      }
      if(input.supplierId&&!await tx.supplier.findFirst({where:{projectId,id:input.supplierId}})) throw new WorkflowError(400,"Supplier unavailable.");
      if(input.parentId&&!await tx.passport.findFirst({where:{projectId,id:input.parentId,type:"Module"}})) throw new WorkflowError(400,"Parent must be a module in this project.");
      const result=await tx.passport.create({data:{projectId,type:template.type,templateId:template.id,code:input.code,tag:input.tag,title:input.title,serial:input.serial||null,stage:"REGISTERED",referenceRevision:"A",parentId:input.parentId||null,supplierId:input.supplierId||null,requirements:{create:definition.requirements.map((title,index)=>({title,code:"E"+String(index+1).padStart(2,"0")}))}}});
      await tx.audit.create({data:{projectId,passportId:result.id,actorId:user.id,entityId:result.id,action:"PASSPORT_REGISTERED",after:{code:result.code,templateId:template.id}}});
      return result;
    });
  });
}
