import { z } from "zod";
import { accessPassport } from "@/lib/access";
import { db } from "@/lib/db";
import { digest } from "@/lib/storage";
import { manifestBytes } from "@/services/exports";
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  const snapshot=z.uuid().safeParse(id).success?await db.handover.findUnique({where:{id}}):null;
  const access=snapshot&&await accessPassport(snapshot.passportId);
  if(!snapshot||!access||access.membership.role==="SUPPLIER") return Response.json({error:"UNAVAILABLE"},{status:404});
  const bytes=manifestBytes(snapshot.manifest);
  if(digest(bytes)!==snapshot.sha256) return Response.json({error:"MANIFEST_INTEGRITY_ERROR"},{status:409});
  return new Response(bytes,{headers:{"Content-Type":"application/json","Content-Disposition":`attachment; filename="${access.passport.code}-demo-pack-${snapshot.version}.json"`,"X-Manifest-SHA256":snapshot.sha256,"Cache-Control":"private, no-store"}});
}
