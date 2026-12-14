import { mutation } from "@/services/api";
import { submitEvidence } from "@/services/evidence";
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  return mutation(request,async()=>submitEvidence(id,(await request.formData()).get("file")));
}
