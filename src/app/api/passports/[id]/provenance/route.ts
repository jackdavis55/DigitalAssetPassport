import { z } from "zod";
import { accessPassport } from "@/lib/access";
import { db } from "@/lib/db";
import { createsCycle } from "@/lib/genealogy";
import { mutation } from "@/services/api";
import { serial, WorkflowError } from "@/services/evidence";

const input=z.discriminatedUnion("operation",[
  z.object({operation:z.literal("node"),reference:z.string().trim().min(2).max(80),label:z.string().trim().min(2).max(120),kind:z.enum(["SOURCE","HEAT","BATCH","ITEM","ASSET","UNKNOWN"])}),
  z.object({operation:z.literal("edge"),fromId:z.uuid(),toId:z.uuid(),sourceRevision:z.uuid(),relation:z.enum(["DOCUMENTED_ASSOCIATION","SPLIT","MERGE","INCORPORATION"]),organisation:z.string().trim().min(2).max(120),effective:z.iso.date(),status:z.enum(["PENDING","VERIFIED","DISPUTED"])}),
  z.object({operation:z.literal("impact"),edgeId:z.uuid()}),
]);
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  return mutation(request,async()=>{
    const access=await accessPassport(id);
    if(!access) throw new WorkflowError(404,"Passport unavailable.");
    if(!["ADMIN","REVIEWER"].includes(access.membership.role)) throw new WorkflowError(403,"Quality reviewer access required.");
    const parsed=input.safeParse(await request.json());
    if(!parsed.success) throw new WorkflowError(400,"Check genealogy fields and references.");
    const item=parsed.data;
    const scope={projectId:access.passport.projectId,passportId:id,actorId:access.user.id};
    return serial(async tx=>{
      if(item.operation==="node"){
        const node=await tx.genealogyNode.create({data:{passportId:id,kind:item.kind,label:item.label,reference:item.reference}});
        await tx.audit.create({data:{...scope,entityId:node.id,action:"GENEALOGY_NODE_CREATED",after:{reference:node.reference}}});
        return node;
      }
      if(item.operation==="impact"){
        const edge=await tx.genealogyEdge.findFirst({where:{id:item.edgeId,passportId:id,status:"DISPUTED"}});
        if(!edge) throw new WorkflowError(400,"Choose a disputed association.");
        const related=await tx.genealogyEdge.findMany({where:{passportId:id}});
        const nodes=await tx.genealogyNode.findMany({where:{passportId:id,kind:"ASSET"}});
        const affected=nodes.filter(node=>createsCycle(related,node.id,edge.toId)).map(node=>node.reference);
        if(!affected.length) return {affected};
        const record=await tx.record.create({data:{passportId:id,kind:"issues",reference:"IMPACT-"+edge.id.slice(0,12),revisions:{create:{version:1,effectiveAt:new Date(),actorId:access.user.id,payload:{title:"Review disputed documented association",status:"OPEN",blocking:false,edgeId:edge.id,affected}}}}});
        await tx.audit.create({data:{...scope,entityId:record.id,action:"MATERIAL_IMPACT_REVIEW_CREATED",after:{edgeId:edge.id,affected}}});
        return {affected,recordId:record.id};
      }
      const nodes=await tx.genealogyNode.count({where:{passportId:id,id:{in:[item.fromId,item.toId]}}});
      if(nodes!==2) throw new WorkflowError(400,"Choose two distinct nodes from this passport.");
      if(!await tx.revision.findFirst({where:{id:item.sourceRevision,passportId:id}})) throw new WorkflowError(400,"Source revision unavailable.");
      const prior=await tx.genealogyEdge.findMany({where:{passportId:id}});
      if(createsCycle(prior,item.fromId,item.toId)) throw new WorkflowError(409,"Association would create a genealogy cycle.");
      const edge=await tx.genealogyEdge.create({data:{passportId:id,fromId:item.fromId,toId:item.toId,relation:item.relation,organisation:item.organisation,status:item.status,effectiveAt:new Date(item.effective),sourceRevision:item.sourceRevision}});
      await tx.audit.create({data:{...scope,entityId:edge.id,action:"GENEALOGY_EDGE_CREATED",after:{fromId:item.fromId,toId:item.toId,sourceRevision:item.sourceRevision,status:item.status}}});
      return edge;
    });
  });
}
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  if(!await accessPassport(id)) return Response.json({error:"UNAVAILABLE"},{status:404});
  const [nodes,edges]=await Promise.all([db.genealogyNode.findMany({where:{passportId:id},take:250}),db.genealogyEdge.findMany({where:{passportId:id},take:500})]);
  return Response.json({nodes,edges});
}
