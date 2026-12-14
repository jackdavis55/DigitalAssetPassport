import sharp from "sharp";
import { z } from "zod";
import { accessPassport } from "@/lib/access";
import { storage } from "@/lib/storage";
import { mutation } from "@/services/api";
import { serial, WorkflowError } from "@/services/evidence";

const description=z.object({caption:z.string().trim().min(3).max(180),alt:z.string().trim().min(3).max(180),takenAt:z.union([z.iso.date(),z.literal("")]),organisation:z.string().trim().min(2).max(120),rights:z.string().trim().min(3).max(160),hero:z.enum(["yes","no"])});
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  return mutation(request,async()=>{
    const access=await accessPassport(id);
    if(!access) throw new WorkflowError(404,"Passport unavailable.");
    if(!["ADMIN","COORDINATOR","REVIEWER"].includes(access.membership.role)) throw new WorkflowError(403,"Photo upload requires project evidence access.");
    const form=await request.formData();
    const parsed=description.safeParse(Object.fromEntries(form));
    const file=form.get("file");
    if(!parsed.success||!(file instanceof File)||file.size<1||file.size>5_000_000) throw new WorkflowError(400,"Provide photo details and an image smaller than 5 MB.");
    const original=Buffer.from(await file.arrayBuffer());
    let display:Buffer;
    let mime:string;
    try{
      const source=sharp(original,{limitInputPixels:24_000_000});
      const info=await source.metadata();
      if(!info.format||!["jpeg","png","webp"].includes(info.format)||(info.pages??1)>1) throw new Error("Invalid photo type");
      mime="image/"+info.format;
      display=await source.rotate().resize({width:1200,height:800,fit:"inside",withoutEnlargement:true}).webp({quality:80}).toBuffer();
    }catch{throw new WorkflowError(400,"Choose a valid JPEG, PNG or WebP photo.");}
    const [originalHash,sha256]=await Promise.all([storage.put(original),storage.put(display)]);
    const {hero,...details}=parsed.data;
    return serial(async tx=>{
      const fileObject=await tx.fileObject.create({data:{passportId:id,name:file.name.slice(0,160),mime,sha256:originalHash,bytes:original.length,kind:"PHOTO_ORIGINAL",metadata:{sensitivity:"PROJECT_RESTRICTED",...details}}});
      if(hero==="yes") await tx.fileObject.updateMany({where:{passportId:id,kind:"HERO"},data:{kind:"GALLERY"}});
      const derivative=await tx.fileObject.create({data:{passportId:id,name:file.name.replace(/\.[^.]+$/,"").slice(0,150)+".webp",mime:"image/webp",sha256,bytes:display.length,kind:hero==="yes"?"HERO":"GALLERY",metadata:{...details,originalId:fileObject.id,sensitivity:"PROJECT_RESTRICTED",review:"SUBMITTED"}}});
      await tx.audit.create({data:{projectId:access.passport.projectId,passportId:id,actorId:access.user.id,entityId:derivative.id,action:hero==="yes"?"PASSPORT_HERO_CHANGED":"PHOTO_UPLOADED",after:{fileId:derivative.id,originalId:fileObject.id,sha256}}});
      return derivative;
    });
  });
}
