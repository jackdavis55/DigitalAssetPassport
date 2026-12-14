import { z } from "zod";
import { accessPassport, identity } from "@/lib/access";
import { db } from "@/lib/db";
import { data } from "@/lib/read-model";
import { storage } from "@/lib/storage";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  if (!await identity()) return Response.json({error:"UNAUTHENTICATED"},{status:401});
  const file=z.uuid().safeParse(id).success ? await db.fileObject.findUnique({where:{id}}) : null;
  const access=file&&await accessPassport(file.passportId);
  if(!file || !access || access.membership.role==="SUPPLIER"&&data(file.metadata).sensitivity==="PROJECT_RESTRICTED") return Response.json({error:"UNAVAILABLE"},{status:404});
  const inline = new URL(request.url).searchParams.has("inline") && ["image/svg+xml","image/png","image/jpeg","image/webp","text/plain"].includes(file.mime);
  try {
    return new Response(new Uint8Array(await storage.get(file.sha256)),{headers:{
      "Content-Type":file.mime,"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff",
      "Content-Disposition":(inline?"inline":"attachment")+"; filename*=UTF-8''"+encodeURIComponent(file.name),
      "Content-Security-Policy":"default-src 'none'; sandbox",
    }});
  } catch { return Response.json({error:"FILE_UNAVAILABLE"},{status:404}); }
}
