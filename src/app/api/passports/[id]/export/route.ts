import sharp from "sharp";
import { accessPassport } from "@/lib/access";
import { csvResponse } from "@/lib/csv";
import { db } from "@/lib/db";
import { digest, storage } from "@/lib/storage";
import { WorkflowError } from "@/services/evidence";
import { buildManifest, manifestBytes } from "@/services/exports";
import { renderPassportPdf } from "@/services/pdf";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  const url=new URL(request.url);
  const format=url.searchParams.get("format")??"summary";
  if(!["identity","summary","timeline","timeline-csv","ltqr","manifest"].includes(format)) return Response.json({error:"INVALID_FORMAT"},{status:400});
  if(!await accessPassport(id)) return Response.json({error:"UNAVAILABLE"},{status:404});
  const category=url.searchParams.get("category");
  const query=url.searchParams.get("q")?.toLowerCase();
  const asOf=url.searchParams.get("asOf");
  const knowledge=url.searchParams.get("knowledge")||asOf;
  const cutoff=(value:string|null)=>value&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))?new Date(value+"T23:59:59.999Z"):undefined;
  let manifest;
  try { ({manifest}=await buildManifest(id,format.startsWith("timeline")?{effective:cutoff(asOf),knowledge:cutoff(knowledge)}:undefined)); }
  catch(error){ if(error instanceof WorkflowError) return Response.json({error:error.message},{status:error.status}); throw error; }
  const filename=manifest.passport.code+"-demo-"+format;
  if(format.startsWith("timeline")) manifest.records=manifest.records.filter(item=>(!category||item.kind===category)&&(!query||[item.reference,item.kind,item.title].some(value=>value.toLowerCase().includes(query)))&&(!asOf||item.effective==="Not recorded"||item.effective<=asOf)&&(!knowledge||item.recorded.slice(0,10)<=knowledge));
  if(format==="manifest"){
    const bytes=manifestBytes(manifest);
    return new Response(bytes,{headers:{"Content-Type":"application/json","Content-Disposition":`attachment; filename="${filename}.json"`,"X-Manifest-SHA256":digest(bytes),"Cache-Control":"private, no-store"}});
  }
  if(format==="timeline-csv") return csvResponse(filename,[["Dataset","Reference","Category","Title","Effective","Recorded UTC","Planned","Revision ID"],...manifest.records.filter(item=>item.event).map(item=>["DEMONSTRATION DATA",item.reference,item.kind,item.title,item.effective,item.recorded,item.planned,item.revisionId])]);
  if(format==="ltqr") return csvResponse(filename,[["Dataset","Requirement","Title","Revision","Status","File","SHA-256","Submission ID"],...manifest.evidence.flatMap(item=>item.revisions.length?item.revisions.map(revision=>["DEMONSTRATION DATA",item.code,item.title,revision.revision,revision.status,revision.filename,revision.sha256,revision.id]):[["DEMONSTRATION DATA",item.code,item.title,"","MISSING","","",""]])]);
  const image=await db.fileObject.findFirst({where:{passportId:id,kind:"HERO"},orderBy:{createdAt:"desc"}});
  const hero=image?"data:image/png;base64,"+(await sharp(await storage.get(image.sha256)).resize(480).png().toBuffer()).toString("base64"):undefined;
  const bytes=await renderPassportPdf(manifest,format,new URL("/passports/"+id,process.env.APP_URL??request.url).toString(),hero);
  return new Response(new Uint8Array(bytes),{headers:{"Content-Type":"application/pdf","Content-Disposition":`attachment; filename="${filename}.pdf"`,"Cache-Control":"private, no-store"}});
}
